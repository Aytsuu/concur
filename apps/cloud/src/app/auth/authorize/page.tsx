"use client";

import { createAuthClient } from "better-auth/client";
import { useEffect, useState } from "react";
import { tauriProxyClient } from "tauri-plugin-better-auth/proxy";
import styles from "./page.module.css";

const auth = createAuthClient({
  plugins: [tauriProxyClient({ scheme: "com.concur.desktop", clientID: "com.concur.desktop" })],
});

type Screen = "loading" | "invalid" | "sign-in" | "confirm" | "complete";

export default function AuthorizePage() {
  const [screen, setScreen] = useState<Screen>("loading");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (auth.tauri.getRequest().status !== "ok") {
        if (active) setScreen("invalid");
        return;
      }
      try {
        const result = await auth.getSession();
        if (!active) return;
        if (result.error) {
          setError("Unable to check your session. Please try again from the app.");
          setScreen("invalid");
        } else if (result.data?.user) {
          setEmail(result.data.user.email);
          setScreen("confirm");
        } else {
          setScreen("sign-in");
        }
      } catch {
        if (active) {
          setError("Unable to connect. Please try again from the app.");
          setScreen("invalid");
        }
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  async function signIn() {
    setBusy(true);
    setError("");
    try {
      const callback = `${window.location.origin}/auth/authorize`;
      const result = await auth.signIn.social({
        provider: "google",
        callbackURL: callback,
        newUserCallbackURL: callback,
        errorCallbackURL: callback,
      });
      if (result.error) setError("Google sign-in could not be started. Please try again.");
    } catch {
      setError("Google sign-in could not be started. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function continueToApp() {
    setBusy(true);
    setError("");
    try {
      const { data, error: handoffError } = await auth.tauri.handoff();
      if (handoffError || !data) {
        setError("Could not return to Concur. Please start sign-in again in the app.");
      } else {
        auth.tauri.openApp(data.redirectTo);
        setScreen("complete");
      }
    } catch {
      setError("Could not return to Concur. Please start sign-in again in the app.");
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    const link = auth.tauri.cancelLink();
    if (link) auth.tauri.openApp(link);
    auth.tauri.clear();
    setScreen("complete");
  }

  return (
    <main className={styles.main}>
      <section className={styles.panel} aria-labelledby="title">
        <p className={styles.brand}>Concur</p>
        <h1 id="title">{screen === "complete" ? "Return to Concur" : "Sign in to Concur"}</h1>
        {screen === "loading" && <p>Checking your sign-in request…</p>}
        {screen === "invalid" && <p>Open Concur and start sign-in again to continue.</p>}
        {screen === "sign-in" && <><p>Continue with your Google account to sign in or create your account.</p><button type="button" disabled={busy} onClick={signIn}>Continue with Google</button></>}
        {screen === "confirm" && <><p>Continue to the desktop app as <strong>{email}</strong>?</p><button type="button" disabled={busy} onClick={continueToApp}>Continue to Concur</button><button className={styles.secondary} type="button" disabled={busy} onClick={cancel}>Cancel</button></>}
        {screen === "complete" && <p>You can close this browser tab and return to the app.</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </section>
    </main>
  );
}
