import { invoke, isTauri } from "@tauri-apps/api/core";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  cancelAuth,
  getSession,
  onAuthenticated,
  onAuthError,
  onSignedOut,
  requestAuth,
} from "tauri-plugin-better-auth/client";

type Screen = "loading" | "welcome" | "signin" | "waiting" | "home" | "offline" | "error" | "unsupported";

type View = { screen: Screen; message?: string };

export function useDesktopAuth() {
  const [view, setView] = useState<View>({ screen: "loading" });
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const generation = useRef(0);
  const mounted = useRef(false);

  const refreshSession = useCallback(async () => {
    const current = ++generation.current;
    setView({ screen: "loading" });
    try {
      const session = await getSession();
      if (!mounted.current || current !== generation.current) return;
      setView({ screen: session?.offline ? "offline" : session ? "home" : "signin" });
    } catch {
      if (mounted.current && current === generation.current) setView({ screen: "error" });
    }
  }, []);

  useEffect(() => {
    let active = true;
    const dispose: Array<() => void> = [];
    mounted.current = true;

    async function subscribe(register: Promise<() => void>) {
      const unlisten = await register;
      if (active) dispose.push(unlisten);
      else unlisten();
    }

    async function initialize() {
      if (!isTauri()) {
        setView({ screen: "unsupported" });
        return;
      }
      setView({ screen: "loading" });
      try {
        await subscribe(onAuthenticated(() => {
          if (active) void refreshSession();
        }));
        await subscribe(onSignedOut(({ reason }) => {
          if (active) {
            // The logout command reports whether remote revocation succeeded.
            // Its own event must not replace that result.
            if (reason === "user") return;
            ++generation.current;
            setView({ screen: "signin" });
          }
        }));
        await subscribe(onAuthError(() => {
          if (active) {
            ++generation.current;
            setView({ screen: "signin", message: "Sign-in could not be completed. Please try again." });
          }
        }));
        if (!active) return;
        const complete = await invoke<boolean>("get_onboarding_complete");
        if (!active) return;
        if (complete) await refreshSession();
        else setView({ screen: "welcome" });
      } catch {
        if (active) setView({ screen: "error" });
      }
    }

    void initialize();
    return () => {
      active = false;
      mounted.current = false;
      ++generation.current;
      dispose.forEach((unlisten) => unlisten());
    };
  }, [attempt, refreshSession]);

  async function completeOnboarding() {
    setBusy(true);
    try {
      await invoke("complete_onboarding");
      await refreshSession();
    } catch {
      setView({ screen: "welcome", message: "Unable to save your progress. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function startSignIn() {
    setView({ screen: "waiting" });
    try {
      const result = await requestAuth({ provider: "google", transport: "loopback" });
      if (!result.opened) {
        setView((current) => current.screen === "waiting"
          ? { screen: "signin", message: "Unable to open your browser. Please try again." }
          : current);
      }
    } catch {
      setView((current) => current.screen === "waiting"
        ? { screen: "signin", message: "Unable to start sign-in. Please try again." }
        : current);
    }
  }

  async function cancelSignIn() {
    setBusy(true);
    try {
      await cancelAuth();
      setView((current) => current.screen === "waiting" ? { screen: "signin" } : current);
    } catch {
      setView({ screen: "signin", message: "Unable to cancel sign-in. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function logOut() {
    setBusy(true);
    try {
      const revoked = await invoke<boolean>("logout");
      ++generation.current;
      setView({ screen: "signin", message: revoked
        ? "Signed out."
        : "Signed out on this device. Server sign-out could not be confirmed." });
    } catch {
      setView({ screen: "home", message: "Unable to sign out. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return { view, busy, completeOnboarding, startSignIn, cancelSignIn, logOut, retry: () => setAttempt((value) => value + 1) };
}

