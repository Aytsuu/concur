import { Button } from "@concur/ui";
import { ChatHome } from "./chat-home";
import { useDesktopAuth } from "./use-desktop-auth";

export function App() {
  const { view, busy, completeOnboarding, startSignIn, cancelSignIn, logOut, retry } = useDesktopAuth();

  if (view.screen === "home") {
    return <ChatHome onLogOut={logOut} signingOut={busy} error={view.message} />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm space-y-6">
        <p className="text-sm font-medium text-muted-foreground">Concur</p>
        {view.screen === "loading" && <p role="status" className="text-muted-foreground">Loading your workspace...</p>}
        {view.screen === "welcome" && (
          <>
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold tracking-tight">A shared space for your assistants.</h1>
              <p className="text-muted-foreground">Welcome to Concur, your personal AI workspace.</p>
            </div>
            <Button onClick={completeOnboarding} disabled={busy}>{busy ? "Saving..." : "Continue"}</Button>
          </>
        )}
        {view.screen === "signin" && (
          <>
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold tracking-tight">Welcome to Concur</h1>
              <p className="text-muted-foreground">Sign in to continue to your workspace.</p>
            </div>
            <Button onClick={startSignIn} disabled={busy}>Continue with Google</Button>
          </>
        )}
        {view.screen === "waiting" && (
          <>
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold tracking-tight">Continue in your browser</h1>
              <p role="status" className="text-muted-foreground">Complete Google sign-in in your browser, then return to Concur.</p>
            </div>
            <Button variant="outline" onClick={cancelSignIn} disabled={busy}>Cancel</Button>
          </>
        )}
        {view.screen === "offline" && (
          <>
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold tracking-tight">Connection needed</h1>
              <p className="text-muted-foreground">Connect to the internet to verify your session. Your sign-in is still saved on this device.</p>
            </div>
            <Button onClick={retry}>Try again</Button>
          </>
        )}
        {view.screen === "error" && (
          <>
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold tracking-tight">Unable to open your workspace</h1>
              <p className="text-muted-foreground">Please check your connection and try again.</p>
            </div>
            <Button onClick={retry}>Try again</Button>
          </>
        )}
        {view.screen === "unsupported" && (
          <div className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight">Open the desktop app</h1>
            <p className="text-muted-foreground">Concur sign-in is available in the desktop app.</p>
          </div>
        )}
        {view.message && <p role="status" className="text-sm text-muted-foreground">{view.message}</p>}
      </div>
    </main>
  );
}
