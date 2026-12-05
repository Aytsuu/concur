# Concur

Concur is a desktop-first workspace in a pnpm monorepo. Its applications have separate responsibilities and deployment lifecycles:

- `apps/web`: static public website, including the development-only design-system preview.
- `apps/desktop`: Tauri application with a React and Vite frontend.
- `apps/cloud`: Next.js serverless backend for cloud APIs, MongoDB, and the existing authentication foundation.

The product architecture and phased roadmap are in [CONCEPT.md](CONCEPT.md). Provider integrations remain future work.

## Getting started

Use Node.js 22.13 or newer and pnpm 11.24.0 (`corepack enable`), then run `pnpm install` in each worktree. The website can run without cloud services or MongoDB:

```powershell
pnpm dev:web           # website at http://localhost:3000
pnpm dev:cloud         # cloud backend at http://localhost:3001
pnpm dev:desktop:ui    # desktop frontend only at http://localhost:1420
pnpm dev:desktop       # native Tauri app
```

The design-system preview is available at `/design-system` only during web development. It uses the shared UI package and follows the operating system's color scheme. The production website is statically exported to `apps/web/out`.

Native desktop development requires Rust, Cargo, Tauri's platform prerequisites, and on Windows the Microsoft C++ Build Tools and WebView2.

## Local development stack

On Windows, install Docker Desktop, its Compose plugin, and GNU Make. After `pnpm install`, use:

```powershell
make stack run          # Start MongoDB, cloud, and desktop
make stack stop         # Stop this worktree's processes and MongoDB
make stack stop docker  # Also quit Docker Desktop
```

The optional Docker shutdown affects **all** projects and worktrees. A normal stop preserves the worktree's MongoDB volume. Each worktree gets a separate Compose project, MongoDB volume, application ports, and tracked process records. Selected ports and logs are in its ignored `.stack` directory. The MongoDB replica set is initialized automatically; its localhost-only development container does not require authentication and must not be exposed publicly. Run `pnpm dev:web` separately when you need the website; it is not managed by the stack.

The cloud `WEBSITE_URL` and desktop `VITE_CONCUR_WEBSITE_URL` default to `http://localhost:3000`; set them in the respective app's `.env.local` or process environment if your standalone website runs elsewhere. The stack does not start or stop the website.

For cloud configuration, copy `apps/cloud/.env.example` to `apps/cloud/.env.local`. Set a unique `BETTER_AUTH_SECRET` of at least 32 characters and the `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` of a Google OAuth web application. In Google Cloud Console, register the exact cloud callback URI: `http://localhost:<cloud-port>/api/auth/callback/google` for the port printed by `make stack run`, or `http://localhost:3001/api/auth/callback/google` for standalone cloud development. Register the HTTPS cloud callback for deployed environments. If the Google consent screen is in testing, add the account as a test user.

The stack supplies the worktree-specific MongoDB URI and cloud URL to the cloud and desktop processes. The website does not need database or auth secrets. Desktop sign-in opens the system browser for Google sign-in and a confirmation before returning to the app. Sessions are stored in the operating system's credential store and refreshed during use; they have a finite lifetime and can require sign-in after extended inactivity or revocation. Signing out removes the local credential; server-side revocation requires a successful cloud connection.

For production desktop builds, set `CONCUR_CLOUD_URL` to the deployed cloud service's HTTPS origin before running `pnpm build:desktop`. The origin is embedded in the application at build time.

If you previously configured MongoDB or Better Auth in `apps/web/.env.local`, move those private settings to `apps/cloud/.env.local`; keep only public website settings in the web app's env file. If an older stack is running, run `make stack stop` before starting the split stack.

## Checks

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build:web
pnpm build:cloud
pnpm --filter @concur/desktop build
```

The MongoDB transaction test is opt-in. With the stack running, use the MongoDB port printed by `make stack run`:

```powershell
$env:MONGODB_TEST_URI = 'mongodb://127.0.0.1:<port>/?replicaSet=rs0&directConnection=true'
node --test tests/mongodb.integration.test.mjs
```

The test creates and removes a uniquely named temporary database. `pnpm build:desktop` builds the native desktop application using Tauri.

The authentication integration test is also opt-in and must use an isolated local cloud server and database. Start a separate cloud server with `MONGODB_URI`, a dedicated `MONGODB_DATABASE` matching `concur_auth_test_[a-z0-9]+`, a unique `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` set to its exact local origin, and synthetic Google client credentials. Set `AUTH_TEST_URL`, `AUTH_TEST_SECRET`, `AUTH_TEST_MONGODB_URI`, and `AUTH_TEST_DATABASE` to the corresponding values, then run `node --test tests/auth.integration.test.mjs`. The test modifies records in that dedicated database; it does not perform a real Google login.

## Shared packages

`packages/ui` owns the shared components and tokens used by the website and desktop app. Import components from `@concur/ui` and styles from `@concur/ui/globals.css`. `packages/contracts` and `packages/api-client` are initial boundaries for cloud contracts and desktop API access.
