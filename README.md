# Concur

Concur is a desktop-first workspace in a pnpm monorepo. Its applications have separate responsibilities and deployment lifecycles:

- `apps/web`: static public website, including the development-only design-system preview.
- `apps/desktop`: Tauri application with a React and Vite frontend.
- `apps/cloud`: Next.js serverless backend for cloud APIs, MongoDB, and the existing authentication foundation.

The product architecture and phased roadmap are in [CONCEPT.md](CONCEPT.md).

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

For assistant integrations, install and authenticate the ngrok CLI, then configure `CONCUR_PUBLIC_URL` in `apps/cloud/.env.local` to that worktree's stable ngrok HTTPS origin. Set `CONCUR_WEBHOOK_ENCRYPTION_KEY` to a unique base64-encoded 32-byte random key. For Dot, also set `MCP_DOT_CLIENT_ID` to the verified OpenAI client ID. A key can be generated locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`; keep it private and stable across restarts so stored connection credentials remain decryptable. The configured key enables the delivery worker even without ngrok; the public URL additionally enables MCP and starts the tunnel. Without these settings the normal local stack remains private and usable.

Register `https://<your-ngrok-host>/api/auth/callback/google` and `https://<your-ngrok-host>/api/grok-auth/callback/google` with the Google OAuth web client, and register `https://<your-ngrok-host>/mcp` in the developer-owned Dot plugin. The developer registers the integration; users authorize access and configure monitoring through the provider. Restart the worktree stack after changing its public origin. ngrok's free dev domain can only point to one worktree at a time; use a different hostname for each simultaneous public stack. The tunnel and worker are stopped with the worktree stack. Their logs are in `.stack`; treat those logs as private.

For Grok Bot, set `GROK_MCP_REDIRECT_URI` in `apps/cloud/.env.local` to the exact HTTPS OAuth redirect URI supplied by the Grok Bot connector. This callback must be verified against the actual provider; the current Grok Bot setup has not yet been verified end to end. Restart the stack after setting it. Use Concur's guided setup to enter the webhook routine URL and key provided by Grok. The setup also supplies a separate MCP server URL and one-time OAuth client credentials for Grok's custom connector; complete Google sign-in and consent to authorize replies. Grok's webhook response acknowledges receipt, not a completed reply, and a connection test can start a real Bot run. If a delivery result is uncertain, review it before retrying because Grok may have started the run. Routine credentials and OAuth client secrets are per user and should not be put into environment files or shared in chat.

To connect OpenBot, register `https://<your-ngrok-host>/api/openbot-auth/callback/google` with the same Google OAuth web client, then restart the stack. In Concur, open OpenBot's setup and add the displayed MCP server to OpenBot. Sign in to Concur, approve access, and make the server available to the chosen agent. Create the short-lived setup instruction in Concur and send it to that agent in a new OpenBot chat. The agent opens the confirmation dialog titled **Give a new signing secret to** the agent. Press **Give secret**. A chat-drawer button does not send the secret. After that confirmation, the agent registers the routine directly with Concur. Share the instruction only with the chosen agent, and do not paste the routine's signing secret into chat. See [OpenBot webhook routines](https://github.com/nightly-labs/openbot/blob/main/docs/webhooks.md) for the host-side flow.

Keep the OpenBot host online and the routine active. Concur's Configured status confirms saved setup, not host availability or an unexpired OpenBot token. OpenBot can acknowledge an event that a paused routine or filter ignored, so acceptance does not guarantee a run or a reply; check the routine history if needed. Regenerating its signing secret, changing the trigger, or switching OpenBot accounts can require updating the routine setup. If authorization is revoked or refresh cannot be recovered, sign in to Concur again from OpenBot; the saved routine remains available. Disconnecting in Concur revokes the integration; requests already in flight cannot be recalled.

The stack disables ngrok's HTTP request inspection so the local inspector does not retain OAuth credentials or webhook setup requests. This change applies when the tunnel is restarted.

Assistant access tokens are short-lived and can be renewed automatically using rotating refresh tokens. Concur's refresh grants have no inactivity expiration and remain valid until disconnect or revocation. Existing Grok and Dot authorizations that were issued without refresh tokens need a one-time sign-in to obtain one; Grok's saved routine and connector credentials remain in place. If ChatGPT cached older authorization metadata, its app may need to be recreated to request refresh access. Provider-side revocation, a lost refresh response, or changes to a routine's webhook credentials can still require attention. Dot must also renew its own event subscription; authorization alone does not resume a paused task.

Persistent refresh grants use the pinned pnpm patch in `patches/`; run `pnpm install` after pulling these changes, then restart the local stack so the cloud and delivery worker load the updated provider and migrate eligible OpenBot grants. Expired or revoked authorizations are not restored by migration.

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

To test the assistant flow, use a separate cloud server and a dedicated database with the same `concur_auth_test_` naming pattern. Configure its MongoDB URI, database name, local `BETTER_AUTH_URL`, test-only `BETTER_AUTH_SECRET`, synthetic Google credentials, `MCP_AUTH_ENABLED=true`, and a synthetic `MCP_DOT_CLIENT_ID`. Set `MCP_TEST_URL`, `MCP_TEST_MONGODB_URI`, `MCP_TEST_DATABASE`, `MCP_TEST_SECRET`, and `MCP_TEST_CLIENT_ID` to the matching values, then run `node --test tests/mcp.integration.test.mjs`. The suite uses a generated signing key and a test-only assistant transport; it does not connect to Dot or exercise external webhook TLS.

## Shared packages

`packages/ui` owns the shared components and tokens used by the website and desktop app. Import components from `@concur/ui` and styles from `@concur/ui/globals.css`. `packages/contracts` and `packages/api-client` are initial boundaries for cloud contracts and desktop API access.
