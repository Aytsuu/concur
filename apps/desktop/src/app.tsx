import { Button } from "@concur/ui";

export function App() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="max-w-md space-y-4">
        <p className="text-sm font-medium text-muted-foreground">Concur</p>
        <h1 className="text-3xl font-semibold tracking-tight">A shared space for your assistants.</h1>
        <p className="text-muted-foreground">Your personal AI workspace is taking shape.</p>
        <Button disabled>Getting started soon</Button>
      </div>
    </main>
  );
}
