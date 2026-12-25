# Frontend Progress — CloudOps Manager

Project: **Spec1al Infra / CloudOps Manager**
Academic year: 2026–2027
Stack: Next.js 15.5 (App Router), React 19, TypeScript 5, Tailwind CSS 3.4, Radix UI, TanStack Query 5, React Hook Form + Zod, Recharts, Lucide, Sonner.

The complete web frontend is implemented in `frontend/` and integrated with the NestJS API. It provides authenticated infrastructure management, role-aware actions, monitoring visualizations, incident response and responsive layouts from mobile through desktop.

---

## Highlights

- Production-ready Next.js App Router application with server-side cookie sessions.
- JWT stored only in an HttpOnly, SameSite=Lax cookie; browser requests go through a same-origin Next.js proxy that injects the bearer token server-side.
- Protected dashboard routes via middleware with safe `next` redirect handling; automatic logout and cache clearing on `401`.
- Role-aware UI for `ADMIN`, `DEVOPS` and `VIEWER`; backend RBAC remains the source of truth.
- Full CRUD forms and confirmation flows with validation, loading states, inline/toast errors and optimistic-feeling query invalidation.
- Dashboard summary and trends, monitoring charts, alert rule switches, alert incident detail and acknowledge/resolve workflow.
- Responsive shell with sidebar/sheet navigation, topbar breadcrumbs, theme switcher, global search and active-alert notification feed.
- Mobile card layouts for every wide primary table, with progressive table columns and scroll-safe dialogs.
- Accessible UI primitives built on Radix UI (dialogs, dropdown menus, selects, switches, tabs, tooltips, popovers).

---

## Architecture

### Directory layout

```
frontend/
├── app/
│   ├── (auth)/                  # Login and initial-admin registration
│   ├── (dashboard)/             # Protected pages (all domain screens)
│   ├── api/auth/                # Login/logout/register route handlers (sets HttpOnly cookie)
│   ├── api/backend/[...path]/   # Authenticated proxy to NestJS API
│   ├── layout.tsx               # Root layout, fonts and providers
│   ├── globals.css              # Tailwind layers and design tokens
│   ├── error.tsx / not-found.tsx
├── components/
│   ├── layout/                  # App shell, sidebar, topbar, search, notifications, theme
│   ├── shared/                  # Page header, empty/error states, badges, pagination, dialogs
│   ├── charts/                  # Fleet health donut and trend area chart
│   ├── monitoring/              # Server monitoring panel
│   ├── servers/                 # Server form dialog
│   ├── settings/                # User form dialog
│   ├── teams/                   # Team form dialog
│   └── ui/                      # Radix + Tailwind primitives (button, dialog, select, etc.)
├── hooks/                       # Debounced value and active-alert polling
├── lib/                         # Auth cookie helpers, permissions, formatting, errors, query keys
├── providers/                   # Auth, React Query and theme providers
├── services/                    # Typed API clients per domain
├── types/                       # Shared API DTO and query types
├── middleware.ts                # Route protection
├── next.config.ts
├── tailwind.config.ts
└── .env.example
```

### Session and authentication flow

1. `POST /api/auth/login` validates the request body, calls `POST /api/v1/auth/login` on the NestJS API and stores `accessToken` in the `cloudops_session` cookie.
2. Cookie options: `httpOnly`, `sameSite: 'lax'`, `secure` in production, `path: '/'`, max age derived from backend `expiresIn` (fallback `SESSION_COOKIE_MAX_AGE`, default 3600 seconds).
3. `middleware.ts` redirects unauthenticated page requests to `/login?next=...`. `sanitizeNextPath` only accepts same-origin paths and rejects auth routes/protocol-relative paths.
4. Browser API clients call `/api/backend/...`. The route handler:
   - rejects path segments containing traversal/invalid separators;
   - reads the session cookie;
   - forwards the HTTP method, content type, query string and body to `BACKEND_API_URL`;
   - injects `Authorization: Bearer <token>`;
   - converts upstream/network failures into consistent JSON errors.
5. `AuthProvider` loads `/auth/me`, exposes user/role/permissions/logout, and listens for `cloudops:unauthorized`. On `401` it posts `/api/auth/logout`, clears cached queries and redirects to `/login?expired=1&next=...`.
6. `/api/auth/register` mirrors the bootstrap endpoint: it only succeeds while the backend has no users. Additional users are created by an ADMIN in Settings → Users.

The token is never placed in `localStorage`, `sessionStorage` or rendered into the page.

### Permissions in the UI

`lib/permissions.ts` maps backend roles to UI capabilities:

| Capability | ADMIN | DEVOPS | VIEWER |
| --- | --- | --- | --- |
| Manage users, teams, projects, environments | ✅ | — | — |
| Manage servers, applications | ✅ | ✅ | — |
| Manage alert rules, acknowledge/resolve alerts | ✅ | ✅ | — |
| Trigger on-demand metric collection | ✅ | ✅ | — |
| View all domain pages and monitoring | ✅ | ✅ | ✅ |

Hidden action buttons are only a UX measure; all authorization is enforced by NestJS guards.

### Data layer

- One typed service module per domain under `services/` using a shared `apiRequest` helper.
- TanStack Query keys centralized in `lib/query-keys.ts`.
- Queries pass `AbortSignal` to cancel stale requests on navigation/filter changes.
- Mutations invalidate the relevant list/detail/dashboard keys so totals and relation summaries stay fresh.
- API validation and conflict errors (400/403/404/409/429/502) are mapped to readable messages via `lib/errors.ts` and displayed inline and/or as toasts.
- Search inputs are debounced before querying; server-side filters map to backend query parameters.

### API views

- Current time display uses relative timestamps with exact datetime tooltips/formatting.
- Server badges distinguish operational status and agent connection status.
- Alert rules show metric type, condition (`≥ threshold%` or “Server is down”), severity, enabled state and current update date.
- Monitoring shows latest metric values, CPU/RAM history charts and availability history.

---

## Implemented screens

| Route | Purpose / implemented behavior |
| --- | --- |
| `/login` | Email/password sign-in, expired-session message, redirect to sanitized `next` |
| `/register` | Initial administrator bootstrap form; clear messaging once registration is closed |
| `/` | Overview dashboard: KPI cards, fleet health donut, CPU/RAM trend chart, recent incidents, quick actions; responsive incident cards |
| `/projects` | Project list, search, team filter, create/edit/delete dialogs, mobile cards/desktop table |
| `/projects/[id]` | Project summary, environments and servers with actions; mobile sections at `md` |
| `/teams` | Team list, search, counts, create/edit/delete dialogs, mobile cards/desktop table |
| `/teams/[id]` | Team detail with member add/remove and team actions |
| `/environments` | Environment CRUD with project/type filters, search and responsive cards/table |
| `/applications` | Application CRUD with server/environment/status filters and responsive cards/table |
| `/servers` | Server inventory CRUD with project/status filters; mobile cards include both status badges, specs and relative last-seen time |
| `/servers/[id]` | Server overview and `?tab=monitoring`; alert-rule mobile cards on small screens |
| `/monitoring` | Server selector, latest metrics and history panel, on-demand collection (permission-gated), fleet snapshot cards and table |
| `/alerts` | Current alerts and incident history tabs, filters, detail dialog, acknowledge/resolve with confirmation; mobile action cards |
| `/alert-rules` | Rule CRUD, inline enable/disable switch with pending loader, metric/severity/state/server filters; mobile cards and desktop table |
| `/settings` | Profile, password change, appearance/theme, and ADMIN-only users tab with create/edit/delete and role filters |

Global shell features:

- Responsive sidebar (drawer/sheet on mobile) and collapsible desktop navigation.
- Breadcrumbs derived from the current route.
- Global search dialog using per-resource backend search for projects, teams, servers and applications, plus quick navigation links.
- Notifications popover polling active alerts every 30 seconds, with badge count and links to alert detail.
- Light/dark/system theme persisted by `next-themes`.
- Loading skeletons, empty states, route loading and error boundaries, and not-found page.

---

## Responsive implementation

Primary list pages use a shared pattern:

- `xl:hidden` mobile/tablet card list with all key entity fields and actions.
- `hidden xl:block` desktop table.
- Secondary columns (for example Updated/Last seen/Specs) appear only at `2xl` to prevent table crowding.
- Pagination is shared under both presentations.

Project and server detail sections switch between cards and tables at `md` (`md:hidden` / `hidden md:block`).

Other responsive fixes:

- `DialogContent` / `AlertDialogContent` default to `max-h-[92vh]` with `overflow-y-auto`, making long create/edit forms and confirmations scrollable within small viewports.
- Alert detail dialog keeps actions accessible and scroll-safe on mobile.
- Recharts trend chart y-axis width is constrained and chart containers use responsive widths.
- Overview incident feed, monitoring fleet snapshot and rule/member/server panels adapt from stacked cards to multi-column layouts.
- Mobile action menus and inline switches are sized for touch targets.

---

## Validation and evidence

### Static checks and build

Run from `frontend/` using the local Next/TypeScript binaries:

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `./node_modules/.bin/tsc --noEmit` | ✅ passed |
| Lint | `./node_modules/.bin/eslint .` | ✅ passed (0 errors) |
| Production build | `./node_modules/.bin/next build` | ✅ passed; all app routes compiled |

The production server was started with `next start -p 3001` and served pages successfully on `http://localhost:3001`.

### Backend and end-to-end validation (before final responsive polish)

- 62 live API checks passed against the NestJS/MySQL stack.
- 32 Playwright checks passed covering authentication, navigation, global search, CRUD, monitoring, alerts/rules, settings, notifications, mobile overflow, logout, RBAC and viewer denied-access behavior.

### Responsive audits

Browser automation captured and checked primary routes at multiple viewport sizes:

| Viewport | Scope | Result |
| --- | --- | --- |
| `390×844` | 15 primary and detail routes | No horizontal overflow (`scrollWidth = 390`), no page errors |
| `1440×950` | All primary and detail routes | No horizontal overflow, no page errors |
| `768`, `1024`, `1280` widths | Projects, servers, alerts, alert rules, applications, monitoring, settings/users | No horizontal overflow, no page errors |

Screenshots were generated under `/tmp/cloudops-shots/` during verification and key mobile/desktop screens were inspected for clipping, crowded tables and dialog overflow.

### Final interaction regression

A targeted Playwright regression passed on the production build for mobile admin (`390×844`) and desktop admin (`1440×950`):

- Alert rule enable/disable switches (mobile and desktop) persist and update visible state.
- Rule actions menu includes Server monitoring / Edit / Delete; edit dialog opens in-viewport; delete confirmation opens and cancels safely.
- New alert rule dialog opens on mobile, stays inside the viewport and is scrollable.
- Project, team, environment, application, server and user card/table action menus open and launch edit dialogs.
- Monitoring fleet renders selected server state (`Viewing`) without overflow.
- Alert workflow passes on both layouts: open detail, acknowledge, resolve with confirmation, status badges update.
- Viewer mobile checks: no manage buttons; rule switches disabled; menus omit Edit/Delete; alerts have no acknowledge/resolve actions.
- Test data was cleaned up afterward; demo state has alert rule #1 enabled at CPU threshold 90 and one resolved incident (#1) with a consistent message. No uncaught page errors were reported.

After the final label clarification (“Current rule threshold” / “Current rule state”) and rebuild, a final smoke test confirmed the alert detail dialog on both mobile and desktop, consistent threshold text, no page errors and no horizontal overflow.

> The browser validation was performed with temporary Python Playwright scripts under `/tmp`; they are not committed as a permanent frontend test suite.

---

## Environment variables

Copy `frontend/.env.example` to `frontend/.env.local` and adjust if needed:

| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_PATH` | `/api/backend` | Browser-facing same-origin proxy prefix |
| `BACKEND_API_URL` | `http://localhost:3000/api/v1` | Server-only NestJS API base URL |
| `SESSION_COOKIE_MAX_AGE` | `3600` | Fallback cookie lifetime in seconds |

Run locally:

```bash
cd frontend
npm install
npm run dev          # http://localhost:3001
# or
npm run build && npm start
```

> In this sandbox, system `/usr/bin/npm` was unavailable; scripts were run through `./node_modules/.bin/*` while the project keeps standard npm scripts in `package.json`.

---

## Current limitations and backend boundaries

1. **No password recovery, remember-me or refresh-token flow** — the backend exposes no corresponding endpoints; session lifetime equals the backend JWT expiry.
2. **Registration is bootstrap-only** — only the initial administrator can self-register; additional users are admin-created.
3. **Search scope** — global search combines per-resource search endpoints for projects, teams, servers and applications. There is no unified search endpoint and alerts do not support text search.
4. **Notifications are polling-based** — active alerts are fetched every 30 seconds; no push/event stream or dedicated notification model exists.
5. **Monitoring is per server** — no aggregate per-project monitoring endpoint exists, so project dashboards summarize inventory/status rather than combined metrics.
6. **Alert rule configuration is live** — alert messages capture the triggering condition at creation time, while alert detail’s rule threshold/state are labeled as current values because alerts do not store a rule snapshot.
7. **Demo/account management** — avatar uploads, multi-factor auth, audit log UI and saved custom report views are not part of the current API/spec.
8. **Frontend test suite** — the durable automated tests in this repository are backend Jest tests; frontend checks are lint/typecheck/build plus the temporary browser validation described above. A committed Playwright test suite and a frontend Docker image would be natural next steps for CI/CD.
