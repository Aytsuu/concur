# Concur

Concur is a pnpm workspace containing the Next.js web app, the Tauri desktop app, and shared packages.

## Getting started

Use Node.js 22.13 or newer and pnpm 11.24.0 (`corepack enable`). Run `pnpm install`, then `pnpm dev:web` and open http://localhost:3000. The shared component preview is available at http://localhost:3000/design-system only while the web app runs in development mode. It follows the operating system's color scheme.

Run `pnpm dev:desktop` to launch the desktop app. Tauri requires the platform prerequisites, including Rust and the Windows C++ build tools and WebView2 on Windows. `pnpm --filter @concur/desktop build` builds the desktop frontend without creating a native installer.

## Local development stack

On Windows, install Docker Desktop and its Compose plugin, Node.js 22.13 or newer, pnpm 11.24.0, and GNU Make. Run `pnpm install` once per worktree. Then use:

```powershell
make stack run          # Start MongoDB, the web server, and the desktop app
make stack stop         # Stop this worktree's desktop, web server, and MongoDB
make stack stop docker  # Also stop Docker Desktop
```

The last command stops Docker Desktop for **all** projects, including other worktrees. The regular stop command preserves MongoDB data in a worktree-specific Docker volume. The scripts use a project name derived from the checkout path, separate local ports, and tracked web and desktop processes per worktree. The selected URLs, process state, and logs are in the ignored `.stack` directory. Desktop startup requires Rust and the platform's Tauri build prerequisites; the first native build can take several minutes. The scripts initialize a single-node MongoDB replica set and wait for a writable primary. The MongoDB port binds to localhost; its local development database has no authentication and must not be exposed publicly.

For Better Auth, copy `apps/web/.env.example` to `apps/web/.env.local` and set a unique `BETTER_AUTH_SECRET` of at least 32 characters. The stack supplies the MongoDB URI and Better Auth URL to the web process for the selected worktree ports; it does not overwrite the env file. The Better Auth endpoint and MongoDB adapter are a foundation; sign-in screens, email verification delivery, and the desktop authentication exchange are not implemented. Do not treat the scaffold as production-ready authentication.

Run `pnpm dev:desktop` to launch just the Tauri desktop app outside the stack. `pnpm test` runs the tests in `tests/` and any workspace tests.

The MongoDB integration test is opt-in. With the stack running, point it at that worktree's MongoDB port (shown by `make stack run`):

```powershell
$env:MONGODB_TEST_URI = 'mongodb://127.0.0.1:<port>/?replicaSet=rs0&directConnection=true'
node --test tests/mongodb.integration.test.mjs
```

The test creates and removes a uniquely named temporary database.

## Shared UI

`packages/ui` owns the tokens and reusable components for both applications. Import components from `@concur/ui` and styles from `@concur/ui/globals.css`. Its shadcn configuration follows the Base UI / Nova b48 preset in `DESIGN.md`, with shared project customizations and pointer cursors on enabled buttons. The preview renders examples from that package.

Useful checks: `pnpm typecheck`, `pnpm build:web`, and `pnpm --filter @concur/desktop build`.
