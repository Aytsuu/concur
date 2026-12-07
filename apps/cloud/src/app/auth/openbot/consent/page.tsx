"use client";

import { createAuthClient } from "better-auth/client";
import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { useEffect, useState } from "react";
import styles from "../../authorize/page.module.css";

const auth = createAuthClient({ basePath: "/api/openbot-auth", plugins: [oauthProviderClient()] });

export default function OpenBotConsent() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  useEffect(() => {
    let active = true;
    void auth.getSession().then((result) => {
      if (active && result.data?.user.email) setEmail(result.data.user.email);
    }).catch(() => {
      if (active) setError("Unable to check your session. Please try again.");
    });
    return () => { active = false; };
  }, []);
  async function consent(accept: boolean) {
    setBusy(true);
    setError("");
    try {
      const result = await auth.oauth2.consent({ accept });
      if (result.error) setError("Unable to complete the connection. Please try again.");
    } catch { setError("Unable to complete the connection. Please try again."); }
    finally { setBusy(false); }
  }
  return (
    <main className={styles.main}>
      <section className={styles.panel} aria-labelledby="title">
        <p className={styles.brand}>Concur</p>
        <h1 id="title">Connect OpenBot</h1>
        {email && <p>Signed in as <strong>{email}</strong>.</p>}
        <p>Allow OpenBot to receive your chat messages and send replies to your Concur conversation?</p>
        <button type="button" disabled={busy} onClick={() => void consent(true)}>
          {busy ? "Connectingâ€¦" : "Allow"}
        </button>
        <button className={styles.secondary} type="button" disabled={busy} onClick={() => void consent(false)}>Cancel</button>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </section>
    </main>
  );
}

