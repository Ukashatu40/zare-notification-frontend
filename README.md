# Zare: notification console

The web console for the [event-driven notification engine](../README.md) (a separate repository that lives in this folder).
*Zare* is Hausa for "thread": a notification is a thread pulled through cloth, and the console shows where each one stopped.

**Two audiences, one app**

- **Ops console** (Admin / Operator): live feed of every state change, failed-delivery triage, delivery performance, compliance evidence, system health.
- **User workspace** (any role, for a chosen user): inbox, notification preferences, consent (append-only), data erasure.

Also: send a real event, and preview exactly what a person would receive in any language.

Languages: **English, Hausa, Pidgin** (`src/i18n/locales`). The Hausa and Pidgin strings are drafts awaiting review by native speakers.

## Run it

```bash
# 1. the backend (from the parent folder)
docker compose up -d          # Postgres, Redis, Kafka, RabbitMQ, the API on :3000

# 2. the console
npm install
npm run dev                   # http://localhost:5173
```

Sign in with the API key for a role. The backend has one key per role (`ADMIN_API_KEY`, `OPERATOR_API_KEY`, `SERVICE_API_KEY` in its `.env`).
The live feed needs `ENABLE_WEBSOCKET_DASHBOARD=true` on the backend and an Admin or Operator session.

In development Vite proxies `/api`, `/health` and `/socket.io` to the backend and presents the origin the backend already allows, so its
`CORS_ORIGINS` does not need to change. See `.env.example`.

## Scripts

| | |
|---|---|
| `npm run dev` | dev server |
| `npm run build` | typecheck + production build in `dist/` |
| `npm run check` | typecheck, lint (oxlint), tests |
| `npm test` | Vitest |

TypeScript 7, React 19, Vite, Tailwind 4, TanStack Query, React Router, socket.io-client, Zod, i18next. Linting is oxlint because
`typescript-eslint` does not support TypeScript 7 yet.

## How it is put together

```
src/api/         client (auth, single-flight token refresh, error mapping), Zod schemas, typed endpoints
src/auth/        session store (access token in memory), provider, role permissions
src/realtime/    one shared Socket.io connection; refreshes the token on reconnect; gives up if the server keeps refusing
src/features/    users (inbox, preferences, consent, privacy) and events (catalogue + payload form)
src/components/  design system: Thread, StateBadge, charts (hand-built SVG), primitives
src/i18n/        catalogs, typed keys (a wrong key is a compile error)
```

Decisions worth knowing

- **Tokens.** The access token lives in memory only. The refresh token is in `sessionStorage`, so it survives a reload but not closing the tab. The backend has no cookie flow. Refreshes are **single-flight**: the backend rotates refresh tokens and treats reuse as theft.
- **Responses are validated** with Zod. If the backend changes shape, the app says so instead of rendering blanks.
- **Roles.** The UI hides what a role cannot do (`src/auth/AuthProvider.tsx`, mirroring the backend's `@Roles`). The server still enforces it.
- **Privacy.** No third-party requests: fonts are self-hosted. Only user IDs are shown, never phone numbers or emails (the API does not return them). Recently opened users are kept per tab in `sessionStorage`.
- **Colour** is never the only signal: every state carries an icon and a label. Held (Do Not Disturb, quiet hours, missing consent) is deliberate, so it is amber, not red.
- **Charts** follow thin-mark rules (bars ≤ 14px, 2px lines, no dual axis) and every chart has a table view.

## Backend gaps this console works around

- There is **no user search** and **no global notification list**, so users and notifications are opened by ID.
- There is **no end-user login**; the workspace is "view as user" from a role session.
- Live updates only show a full lifecycle since the backend now announces delivery-side states (`SENT`, `DELIVERED`, ...) to the dashboard stream too.
