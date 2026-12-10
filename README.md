*This project has been created as part of the 42 curriculum by manter, bchafi, ielouarr, idahhan, mez-zahi.*

# DefendSOC

## Description

DefendSOC is a collaborative Security Information and Event Management (SIEM) web application for the 42 `ft_transcendence` project. Security Operations Center teams use it to review Wazuh telemetry, triage alerts, and coordinate investigations in the same workspace.

- **Security operations** with alert dashboards, search and filters, sorted and paginated logs, triage statuses, and CSV export.
- **Workspace administration** with owners, SOC admins, analysts, invitations, membership management, and an agent setup script.
- **Collaboration** with real-time channels, private messages, friends, presence, typing, conversation unread counts, and notification history.
- **Account security** with email verification, password recovery, Google OAuth, and optional TOTP two-factor authentication.

![Example workspace dashboard with alert counts and triage metrics](apps/frontend/public/Dashbord.png)

## Instructions

### Prerequisites

Use Git, Docker Engine or Docker Desktop, Docker Compose v2 or later, and OpenSSL. The containers use Node.js 22, pnpm 12.23.0, Python 3.12, and PostgreSQL 16. To develop with hot reload, also install Node.js 22 and pnpm 12.23.0 on the host.

### Configure and start

```sh
git clone https://github.com/bchafi/DefendSOC.git
cd DefendSOC
test -f .env || cp .env.example .env
```

Fill in the root `.env`. [Example environment](.env.example)

| Settings | Local values and purpose |
| --- | --- |
| `PG1_PASS` and `PG2_PASS` | Generate a different password for each database with `openssl rand -hex 24`. The default host ports are `5432` and `5433`, both bound to loopback. |
| `JWT_SECRET`, `INTERNAL_WEBHOOK_SECRET`, and `TWO_FACTOR_ENCRYPTION_KEY` | Use a distinct `openssl rand -hex 32` value for each. The 2FA key requires 64 hexadecimal characters. |
| `NODE_ENV`, `FRONTEND_URL`, and `ALLOWED_ORIGINS` | Use `production` for Compose and include `https://localhost:4433` as the local frontend URL and allowed origin. |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, and `EMAIL_APP_PASSWORD` | SMTP credentials for signup verification, password recovery, and email changes. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, and `VITE_GOOGLE_AUTH_URL` | For Google sign-in, register `https://localhost:4433/api/v1/auth/google/callback` with the provider. Set the start URL to `https://localhost:4433/api/v1/auth/google` and rebuild the frontend after changing it. |

```sh
docker compose up --build -d
docker compose ps
curl -kfsS https://localhost:4433/api/v1/health
curl -kfsS https://localhost:4433/api/v1/workspace/health
```

Open [https://localhost:4433](https://localhost:4433). The local gateway image generates a self-signed TLS certificate, and port `8080` redirects HTTP to HTTPS. NestJS applies Prisma migrations on startup. FastAPI and the correlation process initialize the telemetry schema.

Use `docker compose logs --tail=100 backend-nest backend-fastapi backend-correlation` to review startup. Use `docker compose down` to stop the stack while keeping database, upload, and Wazuh data in named volumes.

### Evaluation walkthrough

1. Sign up in two browser profiles, verify both email addresses, and log in. Try profile editing, a default or uploaded avatar, password recovery, Google login, and TOTP with a backup code.
2. With the first account, create a workspace. Invite the second account as an Analyst and accept the invitation from its session. Compare the role-specific screens, then test revoking access.
3. Open **SOC chat** in both sessions. Send messages in `#general-ops` and in a workspace DM. Confirm presence, typing, unread badges, and history after a reload or reconnect. Repeat with a global friend request and DM.
4. With a workspace owner, open the workspace's **Docs** page and download the agent script. On an authorized Linux test host, run `sudo bash defendsoc-agent.sh <manager-host>` with the reachable Wazuh manager hostname or IP. With a SOC Admin, search and page through logs, switch the sort order, change an alert status, filter the dashboard by time and severity, and export CSV.
5. Verify the **Privacy Policy** and **Terms of Service** from the landing page footer.

For a fresh local demo without SMTP, the seed creates four verified test accounts and prints their credentials. Use the seed once per fresh demo database. [Seed implementation](packages/database-nest/prisma/BaderSeeding.ts)

```sh
docker compose exec -w /app/packages/database-nest backend-nest pnpm exec tsx prisma/BaderSeeding.ts
```

### Verification

A fresh Compose stack with disposable databases passed the HTTPS health checks, email signup and verification with a test SMTP server, workspace invitations and role checks, friendships, notification reads, Socket.IO message delivery and logout, and TOTP enrollment with a backup code. Synthetic Wazuh log and alert records verified downstream ingestion, sorting, pagination, triage, timeline filtering, and telemetry cleanup when a workspace was deleted. Registration also recovered after a FastAPI outage.

Headless Chrome rendered the landing, Privacy Policy, and Terms of Service pages without JavaScript warnings or errors. The evaluation walkthrough also requires Google sign-in with the team's configured OAuth client and Wazuh enrollment from an authorized agent host.

### Hot-reload development

Set `NODE_ENV=development` and `FRONTEND_URL=http://localhost:5173` in the root `.env`. Set `DATABASE_URL` in both the root environment and `packages/database-nest/.env` to the core database's host URL, using the actual `PG1_PORT` and credentials. [Prisma environment example](packages/database-nest/.env.example)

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
    Gateway --> Core["NestJS core"]
    Gateway --> Telemetry["FastAPI telemetry"]
    Core --> CoreDB[("Core PostgreSQL")]
    Core -->|Register or revoke telemetry token| Telemetry
    Telemetry -->|Validate session and workspace access| Core
    Telemetry --> DataDB[("Telemetry PostgreSQL")]
    Wazuh["Wazuh Manager"] --> Reader["Correlation worker"]
    Reader --> DataDB
```

Workspace creation and deletion queue telemetry registration or revocation in the same core transaction. NestJS sends authenticated requests to FastAPI and retries pending changes after outages. FastAPI scopes queries to an authorized workspace and excludes revoked tokens from ingestion. [Workspace telemetry sync](apps/backend-nest/src/modules/workspaces/workspace-telemetry.service.ts) · [Gateway routes](apps/nginx/nginx.conf) · [Compose services](docker-compose.yml)

## Database schema

| Database | Models and relationships |
| --- | --- |
| Core | `User` has unique email and username. `RevokedToken` and `TwoFactorBackupCode` reference users. |
| Core | `Workspace` stores a unique slug and telemetry token. `WorkspaceMember` is unique per user and workspace and stores role and status. `Invitation` links a workspace, sender, and invited user. |
| Core | `Friendship` links a sender and receiver and stores the request status. `Channel` can belong to a workspace. `ChannelMember` links users and channels with read cursors. `Message` links sender and channel and is indexed for chronological history. |
| Core | `Notification` stores recipient, type, and read status. `WorkspaceTelemetrySync` records pending token operations for retry. |
| Telemetry | `AuthToken` scopes `Log` and `Alert` records. Telemetry rows use numeric IDs, timestamps, indexed normalized fields, and JSONB payloads. `FileCursor` stores inode and byte offset. `RevokedWorkspaceToken` stores revocation digests. |

Core application records use UUID strings for primary keys, with the telemetry sync queue keyed by token. [Prisma schema](packages/database-nest/prisma/schema.prisma) · [Prisma migrations](packages/database-nest/prisma/migrations) · [Telemetry models](apps/common/common/models.py)

## Features

| Feature | Behavior | Contributors |
| --- | --- | --- |
| Accounts | Signup, login, email verification and recovery, Google OAuth, 2FA, editable profiles, and avatars | mez-zahi, bchafi |
| Workspaces | Workspace lifecycle, invitations, role management, member status, and agent setup | idahhan, ielouarr, bchafi |
| SOC chat | Public workspace channels, workspace DMs, paginated history, presence, typing, and unread counts | bchafi |
| Friends and DMs | User search and profiles, friend request lifecycle, accepted-friend direct messages, and previews | bchafi, mez-zahi |
| Notifications | Live delivery, history, unread state, deep links, and single or batch actions for workspace and social events | bchafi, idahhan |
| Wazuh and alerts | Workspace-scoped collection, alert listing, triage and false-positive handling | manter, ielouarr |
| Analytics and search | Dashboard timeline, severity and date filters, log search, sorting, server-side pagination, and CSV exports | ielouarr, manter |
| Request protection | Per-route HTTP rate limits, session validation, authenticated WebSocket rooms, and workspace membership checks | mez-zahi, idahhan, bchafi |

Owners manage workspace settings and agent setup. Owners and SOC Admins manage eligible members, invitations, and public chat channels. SOC Admins and Analysts can read logs and alerts. SOC Admins can also change an alert's status. [Workspace role permissions](apps/frontend/src/features/workspace/navigation/role-permissions.ts)

### DefendSOC design system

The frontend uses Inter Variable, Lucide icons, and a shared Tailwind palette with dark workspace surfaces, role colors, and severity colors. SOC Chat, Members, Invitations, and Notifications reuse buttons, badges, avatars, user avatars, dialogs, filter dropdowns, search bars, loaders, error states, and typing indicators. [Theme](apps/frontend/src/index.css) · [Shared UI](apps/frontend/src/components/ui)

## Modules

The full bonus target is **19 validated points** under the v21.2 subject. The selection below covers **7 majors (14 points) and 5 minors (5 points)**. Points depend on a successful demonstration during evaluation.

| Category | Module | Points | Implementation and demo | Contributors |
| --- | --- | ---: | --- | --- |
| Web | Frontend and backend frameworks | 2 | React/Vite application, NestJS core API, and FastAPI telemetry API | All five |
| Web | Real-time features | 2 | Two-browser chat, presence, typing, room updates, and reconnection over Socket.IO | bchafi |
| Web | User interaction | 2 | Directory profiles, friend lifecycle, and live DMs | bchafi, mez-zahi |
| User Management | Standard accounts and authentication | 2 | Account lifecycle, profile updates, avatars, and friend presence | mez-zahi, bchafi |
| User Management | Organization system | 2 | Create, edit, delete, and work within workspaces with role-based membership | idahhan, bchafi |
| DevOps | Backend microservices | 2 | Separate NestJS, FastAPI, and correlation processes with independent responsibilities, private REST contracts, and two databases | All five |
| Data and Analytics | Analytics dashboard | 2 | Interactive charts, polling that includes new events, date/severity filters, and CSV export | ielouarr, manter |
| Web | ORM | 1 | Prisma and SQLModel map the two databases and their relationships | All five |
| Web | Custom design system | 1 | Shared palette, typography, icons, and at least ten reusable UI components | idahhan, bchafi, mez-zahi, ielouarr |
| Web | Advanced search | 1 | Search, filters, sort controls, and pagination on the Logs screen | ielouarr, manter |
| User Management | Remote OAuth 2.0 | 1 | Google login using Passport and a configured OAuth provider | mez-zahi |
| User Management | 2FA | 1 | TOTP enrollment and login with eight single-use backup codes | mez-zahi |

The application also includes notifications for supported workspace and social events. The selection above excludes a separate point for the notification module, whose subject criteria cover all create, update, and delete actions.

## Team information

| 42 login | Role | Responsibilities |
| --- | --- | --- |
| manter | Product Owner and Developer | Alert workflow, Wazuh deployment, and correlation |
| bchafi | Product Manager and Developer | Feature integration and reviews, chat, friends, and notifications |
| ielouarr | Technical Lead and Developer | SIEM API and analytics, agent setup, and security reviews |
| idahhan | Developer | Visual identity, workspace administration, invitations, and role-based pages |
| mez-zahi | Developer | Identity, authentication, profiles, and account security |

## Project management

The team split implementation by feature area, used Discord for everyday coordination, and met live to track progress and resolve blockers. Feature branches and pull requests documented changes, testing, and integration into `main`. [Work breakdown](MemberWork.md) · [PR template](.github/pull_request_template.md)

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
- Product and evaluation context. [Product specification](Cahier%20des%20Charges.md) · [42 subject checklist](Readme_img/Projet.md) · [Collaboration flows](Readme_img/Readme.md)

AI assistance was used to compare the implementation with the 42 subject, draft and check documentation, debug frontend builds and route loading, and assist with collaboration UI, API rate limiting, session hardening, telemetry provisioning, and verification across the React, NestJS, and FastAPI code.

## License

DefendSOC is available under the [MIT License](LICENSE).
