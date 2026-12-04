# Concur

Concur is a pnpm workspace containing the Next.js web app, the Tauri desktop app, and shared packages.

## Getting started

Use Node.js 22.13 or newer and pnpm 11.24.0 (`corepack enable`). Run `pnpm install`, then `pnpm dev:web` and open http://localhost:3000. The shared component preview is available at http://localhost:3000/design-system only while the web app runs in development mode. It follows the operating system's color scheme.

Run `pnpm dev:desktop` to launch the desktop app. Tauri requires the platform prerequisites, including Rust and the Windows C++ build tools and WebView2 on Windows. `pnpm --filter @concur/desktop build` builds the desktop frontend without creating a native installer.

## Local authentication foundation

Copy `apps/web/.env.example` to `apps/web/.env.local` and set a unique `BETTER_AUTH_SECRET` of at least 32 characters. Start MongoDB with `docker compose up -d`, then initialize the local replica set once:

```sh
docker compose exec mongodb mongosh --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017"}]})'
```

The Better Auth endpoint and MongoDB adapter are a foundation; sign-in screens, email verification delivery, and the desktop authentication exchange are not implemented. Do not treat the scaffold as production-ready authentication.

## Shared UI

`packages/ui` owns the tokens and reusable components for both applications. Import components from `@concur/ui` and styles from `@concur/ui/globals.css`. Its shadcn configuration follows the Base UI / Nova b48 preset in `DESIGN.md`, with shared project customizations and pointer cursors on enabled buttons. The preview renders examples from that package.

Useful checks: `pnpm typecheck`, `pnpm build:web`, and `pnpm --filter @concur/desktop build`.
