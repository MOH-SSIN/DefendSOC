*This project has been created as part of the 42 curriculum by bchafi, idahhan, mez-zahi, manter, ielouarr.*

# DefendSOC

## Description

**DefendSOC** is a collaborative Security Operations Center (SOC) platform built to give security teams one shared place to monitor activity and work through incidents together. Its goal is to connect security monitoring with the people responding to it, so analysts and administrators can review events, share context, and coordinate their work without splitting the investigation across separate tools.

The application organizes teams into workspaces where members can review Wazuh logs and alerts through dashboards, manage incidents, and communicate through chat, direct messages, and notifications. DefendSOC brings these monitoring and collaboration workflows into a single web console, with workspace roles supporting how teams work together.

## Instructions

### Prerequisites

- Docker Engine with Docker Compose v2.
- For host-based JavaScript development: Node.js 22 or later and pnpm 12.23.0.
- Python 3.11 or later only when running the Python services outside Docker.
- SMTP and Google OAuth credentials only if you want to use email delivery or Google sign-in.

### Configure and run the complete stack

Run these commands from the repository root. Create the environment files from the examples if they do not already exist:

```sh
cp .env.example .env
cp packages/database-nest/.env.example packages/database-nest/.env
```

Edit `.env` before starting. Replace sample database passwords and the `change_me` values for `JWT_SECRET`, `INTERNAL_WEBHOOK_SECRET`, and `TWO_FACTOR_ENCRYPTION_KEY` with strong, unique values. Add valid SMTP and Google OAuth settings if those features are needed. Do not commit either `.env` file.

The database package's `.env` supplies `DATABASE_URL` to Prisma during client generation. Keep that value non-production; the running NestJS container receives its database URL from Docker Compose.

Build and start all services:

```sh
docker compose up --build -d
docker compose ps
```

Open **https://localhost:4433**. The local Nginx container generates a self-signed certificate, so the browser may display a certificate warning. **http://localhost:8080** redirects to HTTPS.

View logs and stop the stack:

```sh
docker compose logs -f
docker compose down
```

`docker compose down` preserves named database volumes. Use `docker compose down -v` only when intentionally deleting persisted data. The NestJS container applies Prisma migrations during startup; the correlation service creates the SIEM tables when it starts.

### Host development and checks

Install the JavaScript workspace dependencies:

```sh
pnpm install
```

The root package provides `pnpm run dev:backend` and `pnpm run dev:frontend`. Configure the database and environment first. The complete SIEM data flow also needs FastAPI, the correlation worker, and Wazuh; use Docker Compose when developing that flow.

Available checks:

```sh
pnpm --filter frontend run lint
pnpm --filter frontend run build
pnpm --filter backend-nest run lint
pnpm --filter backend-nest test
```

Prisma commands for the NestJS database:

```sh
pnpm run db:validate
pnpm run db:generate
pnpm run db:migrate
pnpm run db:studio
```

`db:migrate` is for development migrations. `db:push` is available for schema prototyping; it is not interchangeable with a production migration workflow.

## Team Information

The team divided implementation into five workstreams. The assignments below combine the proposal's work breakdown with ownership visible in the project history.

| 42 login | Project responsibility | Main areas |
|---|---|---|
| `bchafi` | Real-time collaboration developer | Socket.IO chat, direct messages, friendships, presence, and notifications |
| `idahhan` | Workspace and access developer | Workspaces, memberships, invitations, role-based access, and related frontend flows |
| `mez-zahi` | Identity and authentication developer | Signup/login, email verification and recovery, Google OAuth, sessions, profile, and two-factor authentication |
| `manter` | Telemetry and deployment developer | Wazuh integration, telemetry pipeline configuration, and container/deployment work |
| `ielouarr` | SIEM and backend developer | FastAPI/SIEM services, telemetry data handling, and shared backend components |

These are feature ownership areas; the team collaborated across integration and review. The repository and proposal notes do not assign separate formal Product Owner, Project Manager, or Technical Lead titles, so no such title is attributed to an individual here.

## Project Management

The team organized implementation around feature workstreams and Git branches, then integrated changes through GitHub pull requests. The repository includes a pull request template at `.github/pull_request_template.md`. The checked-in project material does not establish a separate issue tracker, recurring meeting schedule, or communication platform, so this README does not claim a specific tool or cadence for those activities.

## Technical Stack

| Area | Technologies | Reason for the choice |
|---|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS | Component-based UI, typed application code, fast development/build workflow, and a shared styling system |
| Core backend | NestJS, TypeScript, Prisma 6, Socket.IO | Modular API for identity/workspaces/collaboration, relational data access, and real-time communication |
| SIEM API and worker | FastAPI, Python, SQLModel | Separate Python services for workspace-scoped telemetry queries and Wazuh file processing |
| Databases | PostgreSQL 16; Prisma for core data and SQLModel for telemetry | Relational constraints and transactions fit users, memberships, invitations, and messages; separate databases keep telemetry records apart from core application data |
| Security-event source | Wazuh Manager | Produces the alert and archive records consumed by the correlation worker |
| Gateway/deployment | Nginx, Docker Compose, pnpm workspaces | One local entry point for frontend/API/WebSocket traffic and reproducible multi-service development |

The stack is a separation of responsibilities, not a claim of measured throughput or high availability. The current schema uses Prisma 6; its datasource URL in `packages/database-nest/prisma/schema.prisma` is intentional for that version. A Prisma 7 upgrade requires client connection changes as well as schema/configuration changes.

## Database Schemas

DefendSOC stores core account and collaboration data separately from security telemetry. The two PostgreSQL databases have independent schemas; workspace access is associated with SIEM records through workspace tokens, not cross-database foreign keys.

### NestJS core database - PostgreSQL / Prisma

The NestJS service stores identity, authentication, workspaces, membership, invitations, collaboration, and notifications. The schema has 11 tables. Primary keys are UUID strings unless noted, and Prisma relations define cascading deletes.

[View the NestJS schema diagram](docs/nest-database-schema.svg)

![NestJS core database schema](docs/nest-database-schema.svg)

| Table | Key fields and relationships |
|---|---|
| `users` | UUID `id`; unique email and username; optional password, profile, OAuth, email OTP, password-reset, and 2FA fields; timestamps. Parent for user-owned records and workspace ownership. |
| `revoked_tokens` | UUID `id`; `user_id` FK; unique JWT `jti`; expiry and creation timestamps. |
| `two_factor_backup_codes` | UUID `id`; `user_id` FK; hashed code and creation timestamp. |
| `workspaces` | UUID `id`; name, unique slug and auth token; `owner_id` FK; optional description and timestamps. |
| `workspace_members` | UUID `id`; `user_id` and `workspace_id` FKs; role/status enums; membership timestamps; unique user/workspace pair. |
| `invitations` | UUID `id`; workspace, invited-user, and sender FKs; invitation-role enum; optional message and timestamps; unique workspace/invited-user pair. |
| `friendships` | UUID `id`; sender and receiver FKs; status enum; optional message and timestamps. |
| `channels` | UUID `id`; optional workspace FK and name; channel type and privacy flag; parent to channel members and messages. Direct-message channels may have no workspace. |
| `channel_members` | UUID `id`; channel and user FKs; read cursor, mute/ban flags; unique channel/user pair. |
| `messages` | UUID `id`; channel and sender FKs; text content and timestamps. |
| `notifications` | UUID `id`; user FK; optional workspace and invitation FKs; type, title, message, read state, and timestamps. |

### FastAPI telemetry database - PostgreSQL / SQLModel

FastAPI and the correlation worker store Wazuh credentials, log events, alerts, and file-reading cursors. IDs are `BIGINT` where shown; event payloads use PostgreSQL `JSONB`.

[View the FastAPI schema diagram](docs/fastapi-database-schema.svg)

![FastAPI telemetry database schema](docs/fastapi-database-schema.svg)

| Table | Key fields and relationships |
|---|---|
| `auth_tokens` | `BIGINT` id PK; unique `token_hash`; optional bound-agent ID/time; creation timestamp. The binding fields must both be null or both be set. |
| `logs` | `BIGINT` id PK; `token_id` FK to `auth_tokens`; agent/time/decoder/location/log fields; promoted source, event type, IP, and username fields; JSONB event; receive timestamp. |
| `alerts` | `BIGINT` id PK; unique Wazuh alert ID; `token_id` FK to `auth_tokens`; agent, rule, severity, event, source, and workflow status fields; JSONB alert; receive timestamp. Rule level is constrained to 0-15. |
| `file_cursor` | Text `name` PK; file inode and byte offset; update timestamp. Tracks Wazuh alert/archive reader progress and has no foreign-key relationship. |

Each `auth_tokens` row can be associated with many `logs` and `alerts`; deleting a token cascades to those records. `file_cursor` is independent. Workspace authorization is checked by the NestJS service, and there are no cross-database foreign keys.

## Features List

These features are present in the current source. The contributor column names the primary workstream owner; team members also collaborated on integration and review. A listed implementation still needs to be demonstrated against the evaluation criteria.

| Feature | Functionality in the current source | Contributor information |
|---|---|---|
| Authentication and accounts | Email/password signup and login, email OTP verification/resend, password reset, Google OAuth, logout/token revocation, profile/bio/email/password changes, avatar upload, TOTP 2FA, and backup codes | Primary: `mez-zahi` |
| Workspaces and access | Create/list/update/delete workspaces; search/filter workspaces; workspace details; membership; invitation send/respond/cancel; member role/status management; role-aware navigation and API checks for `OWNER`, `SOC_ADMIN`, and `ANALYST` | Primary: `idahhan` |
| Workspace dashboard and documentation | Workspace dashboard with alert summaries and timeline; workspace documentation pages | Primary: `ielouarr` (SIEM); workspace documentation UI is shared with `idahhan` |
| Workspace collaboration | Workspace channels, member presence, channel messages, typing state, and persisted chat history | Primary: `bchafi` |
| Friends and direct messages | User/friend lookup, friend request/respond/remove, online status, direct conversations, and message history | Primary: `bchafi` |
| Notifications | Persisted notification feed, unread/read state, and Socket.IO delivery for supported invitation, membership, friendship, and chat events | Primary: `bchafi` |
| Wazuh correlation | Polls Wazuh alert/archive JSON files, keeps file cursors, associates records with telemetry tokens, and stores logs/alerts in the SIEM database | Primary: `manter` (telemetry integration) and `ielouarr` (SIEM processing) |
| SIEM logs and alerts | Workspace-scoped search/filtering and pagination for logs and alerts; alert details, status counts, and SOC Admin status changes | Primary: `ielouarr` |
| SIEM dashboard | Alert summaries, date/severity filters, alert type summaries, and a timeline | Primary: `ielouarr` |
| Landing and workspace UI | Public landing pages, workspace discovery/create/edit/delete UI, workspace docs and shared UI components | Shared frontend/platform work; primary ownership varies by feature area |

## Modules in the Project Proposal

The table follows the proposal's module list, grouped by subject domain. It does not treat every role or feature in the application as a separate module. A module's points count only after the full subject criteria are demonstrated; the total below is the proposal's planned score, not an evaluator-validated result. Major modules are worth 2 points and minor modules 1 point.

| Category | Module | Level | Points | DefendSOC implementation and evaluation focus | Primary workstream |
|---|---|---:|---:|---|---|
| Web | Frontend and backend frameworks | Major | 2 | React/Vite frontend and NestJS backend; demonstrate the full application running end to end. | Shared |
| Web | Real-time features | Major | 2 | Socket.IO messaging, presence, and notifications; demonstrate cross-client updates and reconnect behavior. | `bchafi` |
| Web | User interaction | Major | 2 | Profiles, friend requests, online status, and direct messaging; demonstrate the complete flows. | `bchafi`, `mez-zahi` |
| Web | Custom design system | Minor | 1 | Shared Tailwind theme and reusable UI components; show the design system across the application. | Shared frontend work |
| User management | Standard management and authentication | Major | 2 | Account signup/login, profile updates, avatar, friends, and online status; demonstrate the relevant account flows. | `mez-zahi`, `bchafi` |
| User management | Organization system | Major | 2 | Workspace lifecycle, membership, invitations, and workspace-scoped access. | `idahhan` |
| User management | Remote OAuth 2.0 | Minor | 1 | Google OAuth strategy and callback; demonstrate with configured provider credentials. | `mez-zahi` |
| User management | Two-factor authentication | Minor | 1 | TOTP enrollment and login with backup-code support; demonstrate enrollment, verification, and recovery. | `mez-zahi` |
| Data and analytics | Advanced analytics dashboard | Major | 2 | SIEM dashboards with alert summaries, charts, and filters; demonstrate the subject's required refresh, date-range, and export behavior. | `ielouarr`, `manter` |
| DevOps | Backend microservices | Major | 2 | NestJS core API, FastAPI SIEM API, and separate correlation worker; explain service boundaries and demonstrate their operation. | `ielouarr`, `manter` |
| **Planned total** | **7 major + 3 minor** |  | **17** | **Planned score only; evaluation awards points for complete, demonstrated modules.** |  |

Workspace roles and role-based authorization are application features documented in the feature list; they are not presented here as a separate advanced-permissions module. The avatar upload is not counted as file upload/management because the broader file-management criteria are not established. No game-dependent modules or separate module of choice are claimed.

## Individual Contributions

| Login | Contribution and engineering challenge addressed |
|---|---|
| `bchafi` | Built the real-time collaboration workstream: chat, friendships/direct messages, presence, and notifications. A key integration challenge was keeping persisted conversations and live Socket.IO updates consistent across workspace and personal rooms. |
| `idahhan` | Built workspace and membership flows, invitations, and role-aware screens. A key challenge was enforcing workspace membership and role restrictions consistently across API and UI. |
| `mez-zahi` | Built identity and account flows, including email OTP, password recovery, OAuth, sessions, profile management, and 2FA. A key challenge was coordinating verification, session security, and multi-step authentication flows. |
| `manter` | Contributed telemetry and deployment integration around Wazuh and the containerized services. A key challenge was connecting services and log sources while keeping configuration and credentials externalized. |
| `ielouarr` | Built SIEM/backend components for telemetry queries and processing. A key challenge was separating telemetry storage and processing from core application data while preserving workspace authorization. |

At the system level, the team kept core application records and SIEM telemetry in separate PostgreSQL databases, used workspace credentials to associate telemetry with tenants, and tracked Wazuh file offsets to avoid rereading already processed input. These describe project-level approaches, not exclusive credit for a single member.

## Known Limitations and Evaluation Notes

- Google OAuth is present; 42 Intra OAuth is not implemented in the current auth module.
- The SIEM pipeline reads Wazuh JSON files; the public ingestion endpoint described in older proposal documents is not present.
- Wazuh indexer/dashboard services are not active in the current Compose stack.
- SIEM alerts are not currently a notification type in the core Prisma schema.
- Demonstrate every proposed module against the complete subject criteria before treating its points as earned.
- Check routes and page content for terms/privacy links and verify the full stack in a clean environment before evaluation.

## Resources

- [42 `ft_transcendence` subject and evaluation requirements](https://github.com/42School/ft_transcendence)
- [React documentation](https://react.dev/learn)
- [TypeScript documentation](https://www.typescriptlang.org/docs/)
- [Vite documentation](https://vite.dev/guide/)
- [Tailwind CSS documentation](https://tailwindcss.com/docs)
- [NestJS documentation](https://docs.nestjs.com/)
- [FastAPI documentation](https://fastapi.tiangolo.com/)
- [Prisma documentation](https://www.prisma.io/docs)
- [SQLModel documentation](https://sqlmodel.tiangolo.com/)
- [PostgreSQL documentation](https://www.postgresql.org/docs/)
- [Docker Compose documentation](https://docs.docker.com/compose/)
- [Wazuh documentation](https://documentation.wazuh.com/)
- [Socket.IO documentation](https://socket.io/docs/v4/)

### Use of AI

AI assistance was used to investigate Prisma datasource/configuration behavior in `packages/database-nest`, review package usage across workspace manifests and source references, and review/draft this README. These were troubleshooting and documentation tasks; AI suggestions do not replace the team's responsibility to review the code, test the application, and explain its implementation.
