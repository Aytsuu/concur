"use client";

import { createAuthClient } from "better-auth/client";
import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { useState } from "react";
import styles from "../../authorize/page.module.css";

const auth = createAuthClient({ basePath: "/api/openbot-auth", plugins: [oauthProviderClient()] });

export default function OpenBotLogin() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function signIn() {
    setBusy(true);
    setError("");
    try {
      const result = await auth.signIn.social({ provider: "google", callbackURL: "/auth/openbot/consent" });
      if (result.error) setError("Unable to start Google sign-in. Please try again.");
    } catch { setError("Unable to start Google sign-in. Please try again."); }
    finally { setBusy(false); }
  }
  return (
    <main className={styles.main}>
      <section className={styles.panel} aria-labelledby="title">
        <p className={styles.brand}>Concur</p>
        <h1 id="title">Connect OpenBot</h1>
        <p>Sign in to authorize OpenBot.</p>
        <button type="button" disabled={busy} onClick={signIn}>
          {busy ? "Connecting to Googleâ€¦" : "Continue with Google"}
        </button>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </section>
    </main>
  );
}

