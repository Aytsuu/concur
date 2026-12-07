use rustls_platform_verifier::BuilderVerifierExt;
use std::{fs, io::ErrorKind, sync::Arc, time::Duration};
use tauri::Manager;
use tauri_plugin_better_auth::BetterAuthExt;
use url::Url;

const CLIENT_ID: &str = "com.concur.desktop";

fn validate_cloud_origin(value: &str, allow_local_http: bool) -> Result<String, &'static str> {
    let url = Url::parse(value).map_err(|_| "CONCUR_CLOUD_URL must be a valid origin")?;
    if !url.username().is_empty()
        || url.password().is_some()
        || url.path() != "/"
        || url.query().is_some()
        || url.fragment().is_some()
    {
        return Err("CONCUR_CLOUD_URL must contain only an origin");
    }
    let local = matches!(url.host_str(), Some("localhost" | "127.0.0.1" | "[::1]"));
    if url.scheme() != "https" && !(allow_local_http && url.scheme() == "http" && local) {
        return Err("CONCUR_CLOUD_URL must use HTTPS (HTTP is allowed only for local development)");
    }
    if url.host_str().is_none() {
        return Err("CONCUR_CLOUD_URL must include a host");
    }
    Ok(url.origin().ascii_serialization())
}

fn cloud_origin() -> String {
    #[cfg(debug_assertions)]
    let value =
        std::env::var("CONCUR_CLOUD_URL").unwrap_or_else(|_| "http://localhost:3001".to_owned());
    #[cfg(not(debug_assertions))]
    let value = option_env!("CONCUR_CLOUD_URL")
        .expect("Set CONCUR_CLOUD_URL when building the production desktop app")
        .to_owned();
    validate_cloud_origin(&value, cfg!(debug_assertions)).expect("Invalid desktop cloud origin")
}

#[tauri::command]
fn get_onboarding_complete(app: tauri::AppHandle) -> Result<bool, String> {
    let path = app
        .path()
        .app_data_dir()
        .map_err(|_| "Unable to access app data")?
        .join("onboarding-complete");
    match fs::read(path) {
        Ok(contents) => Ok(contents == b"1"),
        Err(error) if error.kind() == ErrorKind::NotFound => Ok(false),
        Err(_) => Err("Unable to read onboarding state".into()),
    }
}

#[tauri::command]
fn complete_onboarding(app: tauri::AppHandle) -> Result<(), String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|_| "Unable to access app data")?;
    fs::create_dir_all(&dir).map_err(|_| "Unable to save onboarding state")?;
    fs::write(dir.join("onboarding-complete"), b"1")
        .map_err(|_| "Unable to save onboarding state".into())
}

#[tauri::command]
fn get_cloud_origin() -> String {
    cloud_origin()
}

async fn revoke_session(token: &str, origin: &str) -> bool {
    // Match the pinned authentication plugin's TLS provider and platform roots.
    #[allow(deprecated)]
    let provider = Arc::new(rustls::crypto::ring::default_provider());
    let Ok(builder) =
        rustls::ClientConfig::builder_with_provider(provider).with_safe_default_protocol_versions()
    else {
        return false;
    };
    let Ok(builder) = builder.with_platform_verifier() else {
        return false;
    };
    let tls = builder.with_no_client_auth();
    let Ok(client) = reqwest::Client::builder()
        .tls_backend_preconfigured(tls)
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(5))
        .build()
    else {
        return false;
    };
    let response = client
        .post(format!("{origin}/api/auth/sign-out"))
        .bearer_auth(token)
        .header(reqwest::header::CONTENT_TYPE, "application/json")
        .body("{}")
        .send()
        .await;
    response.is_ok_and(|response| {
        response.status().is_success()
    })
}

/// Clears the local session even if server revocation is unavailable.
#[tauri::command]
async fn logout(app: tauri::AppHandle) -> Result<bool, String> {
    let auth = app.better_auth();
    let remote_revoked = match auth.bearer_token().await {
        Some(token) => revoke_session(&token, &cloud_origin()).await,
        None => false,
    };
    auth.sign_out()
        .await
        .map_err(|_| "Unable to clear the local session".to_owned())?;
    Ok(remote_revoked)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let origin = cloud_origin();
    tauri::Builder::default()
        .plugin(
            tauri_plugin_better_auth::Builder::new()
                .base_url(format!("{origin}/api/auth"))
                .sign_in_url(format!("{origin}/auth/authorize"))
                .scheme(CLIENT_ID)
                .client_id(CLIENT_ID)
                .transport(tauri_plugin_better_auth::Transport::Loopback)
                .api_routes(origin, ["/api/chat/"])
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            get_onboarding_complete,
            complete_onboarding,
            get_cloud_origin,
            logout
        ])
        .run(tauri::generate_context!())
        .expect("error while running Concur");
}

#[cfg(test)]
mod tests {
    use super::{revoke_session, validate_cloud_origin};
    use std::{
        io::{Read, Write},
        net::TcpListener,
        thread,
    };

    #[test]
    fn accepts_https_and_local_development_origins() {
        assert_eq!(
            validate_cloud_origin("https://example.com/", false),
            Ok("https://example.com".into())
        );
        assert_eq!(
            validate_cloud_origin("http://localhost:3001", true),
            Ok("http://localhost:3001".into())
        );
        assert!(validate_cloud_origin("http://127.0.0.1:3001", true).is_ok());
    }

    #[test]
    fn rejects_untrusted_or_non_origin_urls() {
        for origin in [
            "http://example.com",
            "http://localhost.evil.example",
            "https://user@example.com",
            "https://example.com/path",
            "https://example.com/?q=1",
            "https://example.com/#fragment",
            "file:///tmp",
        ] {
            assert!(
                validate_cloud_origin(origin, true).is_err(),
                "accepted {origin}"
            );
        }
        assert!(validate_cloud_origin("http://localhost:3001", false).is_err());
    }

    #[test]
    fn revoke_reports_server_response_without_following_redirects() {
        for (status, expected) in [
            ("200 OK", true),
            ("401 Unauthorized", false),
            ("500 Internal Server Error", false),
            ("307 Temporary Redirect", false),
        ] {
            let listener = TcpListener::bind("127.0.0.1:0").unwrap();
            let address = listener.local_addr().unwrap();
            let server = thread::spawn(move || {
                let (mut stream, _) = listener.accept().unwrap();
                let mut bytes = [0; 4096];
                let count = stream.read(&mut bytes).unwrap();
                let request = String::from_utf8_lossy(&bytes[..count]).to_lowercase();
                assert!(request.starts_with("post /api/auth/sign-out "));
                assert!(request.contains("authorization: bearer test-token"));
                write!(stream, "HTTP/1.1 {status}\r\nContent-Length: 0\r\nLocation: http://example.com\r\nConnection: close\r\n\r\n").unwrap();
            });
            assert_eq!(
                tauri::async_runtime::block_on(revoke_session(
                    "test-token",
                    &format!("http://{address}")
                )),
                expected
            );
            server.join().unwrap();
        }
    }
}
