*This project has been created as part of the 42 curriculum by manter, bchafi, ielouarr, idahhan, mez-zahi.*

# DefendSOC

## Description

DefendSOC is a Security Information and Event Management (SIEM) web application for the 42 `ft_transcendence` project. It brings Wazuh telemetry, alert triage, and team communication into a shared Security Operations Center (SOC) workspace.

- **Security operations** with alert dashboards, searchable logs, severity and time filters, pagination, triage statuses, and CSV export.
- **Workspace administration** with owners, SOC admins, analysts, invitations, membership management, and an agent setup script.
- **Collaboration** with real-time channels, private messages, friends, presence, typing, conversation unread counts, and notification history.
- **Account security** with email verification, password recovery, Google OAuth, and optional TOTP two-factor authentication.

![Example workspace dashboard with alert counts and triage metrics](apps/frontend/public/Dashbord.png)

## Instructions

### Prerequisites

Install Git, OpenSSL, and Docker Engine or Docker Desktop with a Compose plugin that supports `docker compose up --wait`. The images provide Node.js 22, pnpm 12.23.0, Python 3.12, and PostgreSQL 16. Install Node.js and pnpm on the host for hot-reload development.

### 1. Configure the environment

```sh
git clone https://github.com/bchafi/DefendSOC.git
cd DefendSOC
test -f .env || cp .env.example .env
```

Edit the root `.env` before starting Compose. Keep populated environment files local. [Example environment](.env.example)

| Settings | Local values and purpose |
| --- | --- |
| `PG1_PASS` and `PG2_PASS` | Generate a different password for each database with `openssl rand -hex 24`. The example publishes the core and telemetry databases on host ports `5432` and `5433`. |
| `JWT_SECRET`, `INTERNAL_WEBHOOK_SECRET`, and `TWO_FACTOR_ENCRYPTION_KEY` | Use a distinct `openssl rand -hex 32` value for each. The 2FA key requires 64 hexadecimal characters. |
| `NODE_ENV`, `FRONTEND_URL`, and `ALLOWED_ORIGINS` | Use `NODE_ENV=production` and `FRONTEND_URL=https://localhost:4433` for local Compose. Include the exact browser origin, with its scheme and port, in the comma-separated allowlist. The HTTP API and Socket.IO share this list. |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, and `EMAIL_APP_PASSWORD` | SMTP credentials for signup verification, password recovery, and email changes. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, and `VITE_GOOGLE_AUTH_URL` | Keep the Google variables populated for NestJS startup. The template values support a password-only local demo. For Google sign-in, supply valid credentials and register the exact callback `https://localhost:4433/api/v1/auth/google/callback`. Rebuild the frontend after changing `VITE_GOOGLE_AUTH_URL`. |

### 2. Start the production-mode stack

```sh
docker compose up --build --wait
docker compose ps
curl -kfsS https://localhost:4433/api/v1/health
curl -kfsS https://localhost:4433/api/v1/workspace/health
```

Open [DefendSOC on localhost](https://localhost:4433) once Compose reports the services ready. The local gateway uses a self-signed TLS certificate. Port `8080` redirects HTTP to `4433`. NestJS applies Prisma migrations before listening, and the correlation worker initializes the telemetry database. The gateway waits for the frontend and both APIs.

Run `docker compose down` to stop the stack while preserving databases, uploads, and Wazuh data in named volumes.

### 3. Set up demo accounts

With SMTP configured, register and verify two accounts in separate browser profiles. For a local demo without SMTP, run the seed once on a fresh disposable database. It creates four verified accounts and prints their demo credentials. [Seed implementation](packages/database-nest/prisma/BaderSeeding.ts)

```sh
docker compose exec -w /app/packages/database-nest backend-nest pnpm exec tsx prisma/BaderSeeding.ts
```

### Evaluation walkthrough

1. **Account security.** Log in, change the profile or avatar, and enable TOTP. Use the configured SMTP and Google OAuth providers to demonstrate email verification, password recovery, and Google sign-in.
2. **Workspaces.** Create a workspace with the first account, invite the second account as an Analyst, and accept the invitation. Compare the role-specific screens and check that removing a membership revokes access.
3. **Real-time collaboration.** Send messages in `#general-ops` and a workspace DM. Check typing, presence, unread badges, and message history after refreshing. In **Friends & DMs**, accept a friend request and exchange a global DM.
4. **Telemetry.** Use a workspace with a registered telemetry token and data from an authorized test agent. As a SOC Admin, open an Alerts sidebar badge to see new alerts of that severity. Triage one and check the updated badge. Search and page through logs, filter the dashboard by time and severity, and export a CSV.
5. **Public pages.** Follow the **Privacy Policy** and **Terms of Service** links in the landing page footer.

### Connect a Wazuh agent

The owner downloads `defendsoc-agent.sh` from the workspace dashboard. The current template includes a fixed manager address. Review the downloaded script and set both manager address fields to the reachable Wazuh deployment before running it on an authorized Linux host with `systemd`. The script installs the agent and backs up its existing configuration before replacing it. It uses host port `1517` for agent traffic and `1518` for enrollment. [Agent template](apps/backend-nest/templates/script.sh) · [Compose ports](docker-compose.yml)

FastAPI exposes token-management endpoints. The calls that invoke them during workspace creation and deletion are commented out in NestJS. Core workspace and chat features work independently of telemetry. For the analytics demo, use an already provisioned workspace. [Workspace service](apps/backend-nest/src/modules/workspaces/workspaces.service.ts) · [Telemetry access checks](apps/backend-fastapi/app/dependencies.py)

### Troubleshooting

| Symptom | What to check |
| --- | --- |
| Sign-in returns `502` | Run `docker compose ps` and `docker compose logs --tail=100 backend-nest nginx`. If Prisma reports `P3015`, inspect the migration directories for missing `migration.sql` files. Restore required SQL from version control and clear any empty leftover directory before rebuilding. Keep applied migrations and database volumes intact. |
| Login works but chat cannot connect | Match `ALLOWED_ORIGINS` to the browser origin, including the scheme and port. Check the `/socket.io/` request and the NestJS logs. |
| Google rejects the callback | Match `GOOGLE_CALLBACK_URL` to the provider’s authorized redirect URI. Rebuild the frontend if `VITE_GOOGLE_AUTH_URL` changed. |
| Logs or dashboard data fail to load | Run `docker compose logs --tail=100 backend-fastapi backend-correlation`. Check workspace telemetry registration, agent reachability, and the signed-in user's role. |

### Verification

Production checks exercised both HTTPS health routes and the Google redirect. An isolated Compose run also verified a successful password login, a `Secure` and `HttpOnly` session cookie, access to the authenticated profile and Socket.IO, and continued access after replacing the NestJS container. Complete provider-dependent and telemetry demonstrations in the configured evaluation environment.

### Additional browser support

Firefox and Safari are the two browsers selected for this optional one-point minor. The checks below ran against a production build over HTTPS with disposable users and synthetic telemetry on December 11, 2026.

| Browser | Platform | Evidence |
| --- | --- | --- |
| Chrome 158.0.8127.108 | macOS, baseline | Password login and session after reload, workspace search, dashboard and alert details, log search and CSV download, two-session live channel delivery, and desktop and compact navigation. |
| Firefox ESR 153.9.0 | Debian ARM64 | Password login and session after reload, profile avatar, workspace search, dashboard and alert details, log search and CSV download, channel sending and history after reload, and desktop and compact navigation. |
| Safari 27.2 | macOS | Native Safari verification is pending. Safari WebDriver requires the local **Allow remote automation** setting. |
| Playwright WebKit 27.2 | macOS, Safari engine coverage | Passed the same checks as Chrome, including live channel delivery and CSV download. |

For the live evaluation, open the same HTTPS origin in Chrome, Firefox, and Safari. Use an owner account and a SOC Admin account in a workspace with a public channel and registered telemetry. Use the same viewport sizes and data in each browser.

1. Sign in, reload, and verify the default avatar on a nested workspace route. Search for the workspace and open its dashboard.
2. Send a message from Firefox and confirm it arrives in Safari without a refresh. Reply in Safari and check that both messages remain after a reload.
3. Open the Critical badge, use the alert title to inspect its details, and change the status. Confirm the count of new alerts updates. Search Logs and open the exported CSV in both browsers.
4. Repeat the account security, workspace and invitation actions, private messaging, and notification actions in the [evaluation walkthrough](#evaluation-walkthrough). Run signup, recovery, and Google sign-in with configured providers.
5. Compare navigation, table scrolling, keyboard focus, and the chat composer at regular and compact widths. The Chrome and WebKit runs used widths of 1,360 and 720 CSS pixels.

Tailwind CSS v4 sets a baseline of Firefox 128 and Safari 16.4. These versions are framework requirements. The table lists the versions actually exercised. The test stack used a self-signed certificate accepted by the isolated test clients. Use a trusted HTTPS certificate for a deployment demo. [Tailwind browser requirements](https://tailwindcss.com/docs/compatibility) · [Safari WebDriver setup](https://developer.apple.com/documentation/safari-developer-tools/macos-enabling-webdriver) · [Playwright browser builds](https://playwright.dev/docs/browsers)

### Hot-reload development

Set `NODE_ENV=development` and `FRONTEND_URL=http://localhost:5173` in the root `.env`, and include `http://localhost:5173` in `ALLOWED_ORIGINS`. Set `DATABASE_URL` to the core database's host connection string in both the root `.env` and `packages/database-nest/.env`. Use your configured `PG1_PORT` and PostgreSQL credentials. [Prisma environment example](packages/database-nest/.env.example)

```sh
docker compose up -d database-nest
pnpm install --frozen-lockfile
pnpm db:generate
pnpm --filter database-nest exec prisma migrate deploy
```

Run `pnpm dev:backend` and `pnpm dev:frontend` in separate terminals and open [http://localhost:5173](http://localhost:5173). Vite proxies core API requests and Socket.IO to port `3166` and analytics requests to port `8000`. Use the full Compose setup for the Wazuh telemetry workflow.

```sh
pnpm --filter frontend lint
pnpm --filter backend-nest lint
pnpm --filter frontend build
pnpm --filter backend-nest build
```

## Technical stack

| Layer | Technology and purpose |
| --- | --- |
| Web application | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, and Recharts for responsive screens, cached requests, and interactive charts |
| Core API | NestJS 12, Passport, Prisma 6, and Socket.IO for accounts, workspace permissions, collaboration, and real-time rooms |
| Telemetry API | Python 3.12, FastAPI, SQLModel, and SQLAlchemy for workspace-scoped logs, alerts, and dashboard statistics |
| Collection | Wazuh Manager collects events. A separate Python worker reads archives and alerts incrementally using persisted file offsets. |
| Storage | Two PostgreSQL 16 databases keep account and workspace data separate from indexed telemetry and JSONB events. |
| Gateway | Nginx and TLS provide one browser origin for the SPA, both REST APIs, and Socket.IO. Docker Compose starts the stack. |

```mermaid
flowchart LR
    Browser --> Gateway["Nginx HTTPS gateway"]
    Gateway --> Web["React frontend"]
    Gateway --> Core["NestJS core"]
    Gateway --> Telemetry["FastAPI telemetry"]
    Core --> CoreDB[("Core PostgreSQL")]
    Telemetry -->|Validate session and workspace access| Core
    Telemetry --> DataDB[("Telemetry PostgreSQL")]
    Wazuh["Wazuh Manager"] --> Reader["Correlation worker"]
    Reader --> DataDB
```

Nginx routes core requests under `/api/v1/` and `/socket.io/` to NestJS. The more specific `/api/v1/workspace/` prefix goes to FastAPI. Docker DNS lets the gateway refresh a service address after a container replacement. FastAPI asks NestJS to verify workspace access before querying telemetry. The correlation worker reads Wazuh archives and alerts and stores events associated with registered tokens. [Gateway routes](apps/nginx/nginx.conf) · [Compose services](docker-compose.yml) · [Correlation worker](apps/backend-correlation/app/wazuh_midlware.py)

## Database schema

| Database | Models and relationships |
| --- | --- |
| Core | `User` has unique email and username. `RevokedToken` and `TwoFactorBackupCode` reference users. |
| Core | `Workspace` stores a unique slug and telemetry token. `WorkspaceMember` is unique per user and workspace and stores role and status. `Invitation` links a workspace, sender, and invited user. |
| Core | `Friendship` links a sender and receiver and stores the request status. `Channel` can belong to a workspace. `ChannelMember` links users and channels with read cursors. `Message` links sender and channel and is indexed for chronological history. |
| Core | `Notification` stores the recipient, event type, message, read status, and optional workspace or invitation relationships. |
| Telemetry | `AuthToken` scopes `Log` and `Alert` records. Telemetry rows use numeric IDs, timestamps, indexed normalized fields, and JSONB payloads. `FileCursor` stores the file inode and byte offset. |

Core application records use UUID strings for primary keys. [Prisma schema](packages/database-nest/prisma/schema.prisma) · [Prisma migrations](packages/database-nest/prisma/migrations) · [Telemetry models](apps/common/common/models.py)

## Features

| Feature | Behavior | Contributors |
| --- | --- | --- |
| Accounts | Signup, login, email verification and recovery, Google OAuth, 2FA, editable profiles, and avatars | mez-zahi, bchafi |
| Workspaces | Workspace lifecycle, invitations, role management, member status, and agent setup | idahhan, ielouarr, bchafi |
| SOC chat | Public workspace channels, workspace DMs, paginated history, presence, typing, and unread counts | bchafi |
| Friends and DMs | User search and profiles, friend request lifecycle, accepted-friend direct messages, and previews | bchafi, mez-zahi |
| Notifications | Live delivery, history, unread state, deep links, and single or batch actions for workspace and social events | bchafi, idahhan |
| Wazuh and alerts | Workspace-scoped collection, triage, false-positive handling, and sidebar counts for new alerts by rule level | manter, ielouarr, bchafi |
| Analytics and search | Dashboard timeline, severity and date filters, log search, server-side pagination, and CSV exports | ielouarr, manter |
| Request protection | Per-route HTTP rate limits, session validation, authenticated WebSocket rooms, and workspace membership checks | mez-zahi, idahhan, bchafi |

Owners manage workspace settings and agent setup. Owners and SOC Admins manage eligible members, invitations, and public chat channels. SOC Admins and Analysts can read logs and alerts. SOC Admins can also change an alert's status. [Workspace role permissions](apps/frontend/src/features/workspace/navigation/role-permissions.ts)

### DefendSOC design system

The frontend uses Inter Variable, Lucide icons, and a shared Tailwind palette with dark workspace surfaces, role colors, and severity colors. SOC Chat, Members, Invitations, and Notifications reuse buttons, badges, avatars, user avatars, dialogs, filter dropdowns, search bars, loaders, error states, and typing indicators. [Theme](apps/frontend/src/index.css) · [Shared UI](apps/frontend/src/components/ui)

## Modules

The full bonus target is **19 points** under the v21.2 subject. This submission plan lists **7 majors (14 points) and 5 minors (5 points)**. Peer evaluation awards points based on each working demonstration. The table identifies the known gaps to address before presenting those modules.

**Additional browser support** is a one-point alternative to a planned minor once the complete Firefox and native Safari walkthrough passes. [Browser evidence and demo steps](#additional-browser-support)

| Category | Module | Points | Implementation and demo | Contributors |
| --- | --- | ---: | --- | --- |
| Web | Frontend and backend frameworks | 2 | React/Vite application, NestJS core API, and FastAPI telemetry API | All five |
| Web | Real-time features | 2 | Two-browser chat, presence, typing, room updates, and reconnection over Socket.IO | bchafi |
| Web | User interaction | 2 | Directory profiles, friend lifecycle, and live DMs | bchafi, mez-zahi |
| User Management | Standard accounts and authentication | 2 | Account lifecycle, profile updates, avatars, and friend presence | mez-zahi, bchafi |
| User Management | Organization system | 2 | Create, edit, delete, and work within workspaces with role-based membership | idahhan, bchafi |
| DevOps | Backend microservices | 2 | Separate NestJS, FastAPI, and correlation processes with independent responsibilities, private REST contracts, and two databases | All five |
| Data and Analytics | Analytics dashboard | 2 | Interactive charts, date and severity filters, periodic queries, and CSV export. The live-update demonstration still needs a rolling time window and a provisioned telemetry workspace. | ielouarr, manter |
| Web | ORM | 1 | Prisma and SQLModel map the two databases and their relationships | All five |
| Web | Custom design system | 1 | Shared palette, typography, icons, and at least ten reusable UI components | idahhan, bchafi, mez-zahi, ielouarr |
| Web | Advanced search | 1 | Search, filters, and pagination on Logs. Results have a fixed order in this checkout. The sorting criterion remains pending. | ielouarr, manter |
| User Management | Remote OAuth 2.0 | 1 | Google login using Passport and a configured OAuth provider | mez-zahi |
| User Management | 2FA | 1 | TOTP enrollment and login with eight single-use backup codes | mez-zahi |

## Team information

| 42 login | Role | Responsibilities |
| --- | --- | --- |
| manter | Product Owner and Developer | Alert workflow, Wazuh deployment, and correlation |
| bchafi | Product Manager and Developer | Feature integration and reviews, chat, friends, and notifications |
| ielouarr | Technical Lead and Developer | SIEM API and analytics, agent setup, and security reviews |
| idahhan | Developer | Visual identity, workspace administration, invitations, and role-based pages |
| mez-zahi | Developer | Identity, authentication, profiles, and account security |

## Project management

The team split implementation by feature area, used Discord for everyday coordination, and met live to track progress and resolve blockers. Feature branches and pull requests documented changes, testing, and integration into `main`. [PR template](.github/pull_request_template.md)

## Individual contributions

| Member | Contributions and challenges |
| --- | --- |
| manter | Configured Wazuh Manager and developed the Wazuh event reader and alerts pipeline. Implemented alert listing, triage, status tracking, and false-positive handling. [Telemetry PR](https://github.com/bchafi/DefendSOC/pull/71) |
| bchafi | Built room-based Socket.IO chat, workspace channels and DMs, global friends and DMs, presence, unread badges, and notifications. Coordinated integration and used persisted history and authenticated rooms for recovery and access control. [Collaboration PR](https://github.com/bchafi/DefendSOC/pull/74) |
| ielouarr | Built FastAPI dashboard and log endpoints, Recharts, date filters, exports, and agent provisioning. Stabilized dashboard query inputs and reviewed role enforcement across merged changes. [Analytics PR](https://github.com/bchafi/DefendSOC/pull/76) |
| idahhan | Designed the shared visual identity and built workspace CRUD, invitations, and member management. Added permission-driven navigation and handled access being revoked during a session. [Workspace PR](https://github.com/bchafi/DefendSOC/pull/68) |
| mez-zahi | Built registration, email OTP, password recovery, Google OAuth, TOTP, backup codes, and JWT session revocation. Aligned client and API validation and added throttling for sensitive authentication endpoints. [Auth PR](https://github.com/bchafi/DefendSOC/pull/75) |

## Resources

- Application frameworks and real-time transport. [React](https://react.dev/learn) · [NestJS](https://docs.nestjs.com/) · [FastAPI](https://fastapi.tiangolo.com/) · [Socket.IO](https://socket.io/docs/v4/)
- Storage, deployment, and collection. [Prisma ORM](https://www.prisma.io/docs/orm) · [Docker Compose](https://docs.docker.com/compose/) · [Wazuh](https://documentation.wazuh.com/current/)
- Project and evaluation references. The team brief `DefendSOC.pdf` provides the product scope. The 42 subject `en.subject.pdf` v21.2 defines the evaluation criteria. [42 subject checklist](Readme_img/Projet.md) · [Collaboration flows](Readme_img/Readme.md)

AI assistance was used to compare the implementation with the 42 subject, draft and check documentation, debug frontend builds and route loading, and assist with collaboration UI, API rate limiting, session hardening, telemetry provisioning, and verification across the React, NestJS, and FastAPI code.

## License

DefendSOC is available under the [MIT License](LICENSE).
