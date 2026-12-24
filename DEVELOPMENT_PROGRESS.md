# Development Progress — Spec1al Infra Backend

Project: **Spec1al Infra** (mini cloud infrastructure management platform)
Academic year: 2026–2027
Stack: NestJS 11, TypeScript, MySQL 8.4 LTS, TypeORM, mysql2, JWT/Passport, RBAC, Swagger, Jest, Docker.

All phases are implemented and verified. Details of what was built, files touched and verification evidence are recorded below.

---

## Phase 1 — Repository Analysis and Plan ✅

### Findings
- The working directory `/home/kali/SemProject` was empty; no existing code or `package.json` existed.
- Environment: Node.js v22.22.0, Docker 27.5.1, Docker Compose 2.32.4, MySQL image `mysql:8.4` available and pulled (server version 8.4.13 used for verification).
- System `/usr/bin/npm` was broken in this sandbox; a working npm 11.6.2 CLI was used for dependency installation and scripts. Project scripts themselves are standard npm scripts.

### Plan presented
1. Foundation: NestJS scaffold, MySQL/TypeORM configuration, entities, initial migration, validation and exception filter.
2. Authentication: bcrypt, JWT, Passport strategy, roles guard, users module.
3. Core modules: teams, projects, environments, servers, applications (CRUD + pagination/filter/search + integrity rules).
4. Monitoring and alerts: provider abstraction, simulated provider, scheduler, alert rules, alert generation/deduplication, incident workflow.
5. Dashboard: aggregated summary and trends.
6. Production readiness: Swagger, Dockerfile, Compose (MySQL 8.4 + volume + health checks), env example, tests, README.

### Naming
- Application branded as **Spec1al Infra** in package metadata, Swagger title, JWT issuer (`spec1al-infra`), Docker image name (`spec1al-infra-backend`), database name (`spec1al_infra`) and documentation.

### Files created (Phase 1)
`package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.build.json`, `nest-cli.json`, `eslint.config.mjs`, `.prettierrc`, `.gitignore`, `.env.example`, directory scaffold under `src/`.

---

## Phase 2 — Foundation ✅

### Implemented
- `TypeOrmModule.forRootAsync` using `type: 'mysql'` + `mysql2`, `charset: 'utf8mb4'`, `timezone: 'Z'`, `synchronize: false`, connection retries via configuration, optional `allowPublicKeyRetrieval` for local non-TLS MySQL 8.
- All entities with relations, indexes, unique constraints and FK delete rules:
  - `User`, `Team`, `Project`, `Environment`, `Server`, `Application`, `Metric`, `AlertRule`, `Alert`.
- Initial migration `src/database/migrations/1798132030340-InitialSchema.ts` with InnoDB + `utf8mb4_unicode_ci`, enums, decimal(5,2) metrics, datetime(6), composite unique `(project_id, name)` for environments, indexes for FKs, statuses and `metrics(timestamp)`.
- FK behaviour: team_members CASCADE, project→team RESTRICT, environment→project CASCADE, server→project CASCADE, application→server CASCADE, application→environment SET NULL, metric→server CASCADE, alert_rule→server CASCADE, alert→alert_rule CASCADE.
- Shared enums, pagination DTOs/utilities, `DecimalTransformer`, `Roles`/`Public`/`CurrentUser` decorators, `JwtAuthGuard`, `RolesGuard`, global exception filter, environment validation, JWT config.
- `DataSource` for TypeORM CLI (`src/database/data-source.ts`).

### Files created
`src/database/typeorm.config.ts`, `src/database/data-source.ts`, `src/database/migrations/1798132030340-InitialSchema.ts`, all `**/entities/*.entity.ts`, `src/common/**`, `src/config/**`.

### Verification
- `npm run migration:run` succeeded against a clean MySQL 8.4.13 database (all tables, FKs and indexes created).
- `npm run build` succeeded.

---

## Phase 3 — Authentication, JWT and RBAC ✅

### Implemented
- Initial admin bootstrap (`POST /auth/register`) allowed only while no users exist.
- Login with email/password, bcrypt hashing (configurable rounds), generic invalid-credential errors.
- JWT access tokens with expiry and issuer; Passport JWT strategy reloads the current user from DB on every request (role changes take effect immediately, deleted users rejected).
- Global JWT guard with `@Public()` support and global `RolesGuard` with `@Roles()`.
- Profile read/update, password change with current-password verification and reuse prevention.
- Users CRUD (ADMIN only): pagination, role filter, search, update role, protect last admin and self-delete.
- Password columns `select: false`; create returns a sanitized user; no password leaks via relations.
- Rate limiting: auth throttler (10/min by default) plus general throttler; `@SkipThrottle({ auth: true })` on non-auth controllers.

### Files created
`src/auth/**`, `src/users/**`, `src/common/guards/jwt-auth.guard.ts`, `src/common/guards/roles.guard.ts`, `src/common/decorators/{roles,public,current-user}.decorator.ts`.

### Tests added
`auth.service.spec.ts`, `jwt.strategy.spec.ts`, `roles.guard.spec.ts` (includes JwtAuthGuard public route and missing-user tests), `users.service.spec.ts`.

---

## Phase 4 — Core CRUD Modules ✅

### Implemented modules
| Module | Endpoints | Notes |
| --- | --- | --- |
| Teams | CRUD + add/remove member | Unique name; blocks delete when projects exist; members validated via UsersModule |
| Projects | CRUD | Requires existing team; blocks delete when servers exist; environments cleaned up |
| Environments | CRUD | Requires project; unique name per project; type enum |
| Servers | CRUD | Admin/Devops manage; validates IPs, CPU/RAM/storage bounds; generates `agentIdentifier`; blocks delete when applications exist; no SSH secrets |
| Applications | CRUD | Server required; optional environment must belong to the server's project; enum status |

All list endpoints support pagination, filters, whitelisted sorting and search by name where relevant. Mutations are role-protected. Unknown fields are rejected by global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`).

### Files created
`src/teams/**`, `src/projects/**`, `src/environments/**`, `src/servers/**`, `src/applications/**`, related DTOs and controllers; `src/servers/servers.service.spec.ts`.

### Verification
- Build and lint pass.
- Smoke-tested via HTTP against MySQL: CRUD flows, invalid IP rejected (400), env/project mismatch rejected (400), delete constraints return 409, VIEWER gets 403 on writes, missing token gets 401.

---

## Phase 5 — Monitoring, Alert Rules, Alerts and Incidents ✅

### Implemented
- `MonitoringProvider` interface + `MONITORING_PROVIDER` injection token.
- `SimulatedMonitoringProvider`: realistic CPU/RAM ranges, occasional spikes and outages, small-server load adjustment, bounded 2-decimal values.
- `AgentMonitoringProvider`: documented extension point for future agent ingestion; no SSH/provisioning.
- `MonitoringService`:
  - shared `processSample(server, sample)` pipeline: clamp/round → insert metric → update `lastSeenAt`, `connectionStatus`, `status` → evaluate alerts;
  - scheduler registered via `SchedulerRegistry` on bootstrap, configurable interval/enablement, overlap lock, per-server error isolation, `MAINTENANCE` servers skipped, cleanup on shutdown;
  - endpoints: latest metric, paginated metrics with date range, CPU/RAM/availability history, manual collection (`ADMIN`, `DEVOPS`).
- Alert rules CRUD: per-server metric type (`CPU`/`RAM`/`AVAILABILITY`), threshold, severity, enabled; duplicate-rule protection; filters and search.
- Alerts:
  - automatic generation on threshold violation with rule severity;
  - deduplication: skips creation when an `ACTIVE` or `ACKNOWLEDGED` alert exists for the same rule; new alert allowed after resolution;
  - listing with filters (status, severity, server, rule, createdAt range), detail, acknowledge (`ACTIVE→ACKNOWLEDGED`), resolve (`→RESOLVED`), history endpoint;
  - state-transition conflicts return 409.

### Files created
`src/monitoring/**`, `src/alert-rules/**`, `src/alerts/**`.

### Tests added
`monitoring.service.spec.ts` (processing, statuses, clamping, scheduled cycle, maintenance skip, failure isolation, overlap lock, scheduler lifecycle), `simulated-monitoring.provider.spec.ts`, `alerts.service.spec.ts` (generation, no-alert below threshold, availability, duplicate prevention for ACTIVE/ACKNOWLEDGED, acknowledge/resolve transitions, not found).

### Verification
- Smoke test generated 3 metrics; first cycle created 2 alerts (CPU+RAM above threshold), subsequent cycles created 0 alerts despite ongoing threshold breaches; acknowledge and resolve worked; history showed resolved incident.

---

## Phase 6 — Dashboard ✅

### Implemented
- `GET /dashboard/summary`: totals (teams, projects, servers, applications), online/offline/other servers, active/critical alerts, average CPU/RAM across the latest metric of each server (single aggregate SQL with join on `MAX(id)`), 10 recent incidents, 24h hourly trends.
- `GET /dashboard/trends?hours=&bucketMinutes=`: time-bucketed averages and uptime percentage with parameterized raw SQL; indexes on `metrics(timestamp)` and `(server_id, timestamp)`.
- Read access for all authenticated roles.

### Files created
`src/dashboard/**`.

### Verification
- Smoke test returned expected counts, averages and trend points on live MySQL data.

---

## Phase 7 — Production Readiness ✅

### Implemented
- Swagger/OpenAPI with bearer auth, tags per module, documented endpoints and DTOs; available at `/api/docs`, JSON at `/api/docs-json`.
- Global prefix `/api/v1`, Helmet, env-driven CORS, global validation, global exception filter, graceful shutdown hooks.
- `/health` endpoint checking DB connectivity.
- Multi-stage `Dockerfile` (deps → build+prune → non-root runtime with tini and health check).
- `docker-entrypoint.sh` running migrations against compiled DataSource before startup.
- `docker-compose.yml`: MySQL 8.4 LTS, utf8mb4 config, healthcheck, named persistent volume `mysql_data`, backend waiting on healthy MySQL, parameterized image name/tag for ECR, healthcheck, all config via environment, `JWT_SECRET` required.
- `.dockerignore`, `.env.example` (no secrets committed; `.env` gitignored), comprehensive `README.md`.

### Verification
- `npm run typecheck` — passed.
- `npm run lint` — passed (0 errors, 0 warnings).
- `npm test` — 8 suites, **56 tests passed**.
- `npm run build` — passed.
- `docker compose config` — valid.
- `docker build -t spec1al-infra-backend:test .` — succeeded.
- `docker compose up -d --build` (with `MYSQL_PORT=3308` because host port 3306 was occupied) — MySQL 8.4 became healthy, entrypoint ran migration `InitialSchema1798132030340` on a clean volume, backend started and became healthy, `/api/v1/health` returned `{"status":"ok",...}`.
- Rate limiting verified: 11th login attempt in the window returned `429`.

### Files created
`Dockerfile`, `docker-compose.yml`, `docker-entrypoint.sh`, `.dockerignore`, `README.md`, `DEVELOPMENT_PROGRESS.md`.

---

## Phase 8 — Local Launch & Postman Validation ✅

### Implemented
- Local `.env` created (gitignored, `chmod 600`) and Compose stack launched locally: MySQL 8.4 on host port `3308` (host `3306` was occupied), backend on `3000`.
- `postman/Spec1al-Infra.postman_collection.json` (7 folders, 74 requests, assertion scripts, variable extraction).
- `postman/Spec1al-Infra-Local.postman_environment.json` (local base URL, credentials, tokens/IDs).
- README updated with `Docker Compose` quick start, `MYSQL_PORT`/`DB_PORT` note, `MONITORING_INTERVAL_SECONDS` determinism note and a Postman/Newman section.

### Verification
- `docker compose up -d --build` → `semproject-mysql-1` healthy, migration `InitialSchema1798132030340` applied on a clean volume, `semproject-backend-1` healthy, `GET /api/v1/health` → `{"status":"ok",...}`.
- Newman run 1: **74 requests, 82 assertions, 0 failures**, 7.7s.
- Newman run 2 (rerunnability): **74 requests, 79 assertions, 0 failures**, 6.9s.

---

## Final verification summary

| Check | Result |
| --- | --- |
| MySQL version used | 8.4.13 (image `mysql:8.4`) |
| Migration from clean DB | ✅ |
| `npm run build` | ✅ |
| `npm run typecheck` | ✅ |
| `npm run lint` | ✅ |
| `npm test` | ✅ 8 suites / 56 tests |
| End-to-end HTTP smoke test (auth, RBAC, CRUD, monitoring, alerts, dashboard, Swagger, validation, conflict rules) | ✅ |
| Auth rate limiting (`429`) | ✅ |
| Docker build | ✅ |
| Docker Compose stack + migration entrypoint + health checks | ✅ |
| Local launch via Docker Compose (MySQL `3308`, API `3000`) | ✅ |
| Postman collection via Newman (2 consecutive runs) | ✅ 74 requests / 0 failures |

## Notes / intentional MVP limitations

- No real server provisioning, SSH execution or SSH credential storage (explicitly out of scope).
- Metrics are simulated by default; real agent ingestion is the planned extension.
- Deduplication of active alerts is enforced in application logic with a single non-overlapping scheduler per instance. A DB-level guarantee (e.g. generated column unique index) can be added later for multi-instance schedulers.
- Rate limiting is in-memory via `@nestjs/throttler`; use a shared store for multi-instance deployments.
- AWS deployment and GitHub Actions workflows are not created/deployed (per instructions); the project is prepared for that pipeline.
