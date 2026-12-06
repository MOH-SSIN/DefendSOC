# DefendSOC — Cahier des Charges and As-Built Specification

- **Project:** `ft_transcendence` (42 Network)
- **Product:** DefendSOC — Security Operations Center workspace and telemetry platform
- **Project domain:** `https://www.defendsoc.com/`
- **Deployment target:** Docker Compose (`make up`)

> This document describes the repository as it is currently implemented. Items under **Known gaps and follow-up** are not presented as finished features. Source links point to the implementation and should be treated as the detailed technical reference.

## 1. Product purpose

DefendSOC gives security teams one application for workspace administration, operational collaboration, and security-event review. It combines a React frontend, a NestJS core API, Python services for telemetry and reporting, PostgreSQL storage, and Wazuh log processing.

The application is multi-workspace. Workspace membership and role checks scope access to workspace pages and telemetry. Operators can also manage friends and direct messages outside a single workspace.

## 2. Users and access control

The current Prisma schema defines three workspace roles: `OWNER`, `SOC_ADMIN`, and `ANALYST`. There is no `VIEWER` role in the current schema.

| Capability | Owner | SOC Admin | Analyst |
|---|---:|---:|---:|
| Workspace dashboard | Yes | Yes | Yes |
| Logs and alerts | No | Yes | Yes |
| Change alert status | No | Yes | No |
| Workspace channels and SOC chat | Yes | Yes | Yes |
| Members and invitations pages | Yes | Yes | No |
| Manage workspace settings or delete workspace | Yes | No | No |
| Manage members and send/cancel invitations | Yes | Yes | No |
| Workspace documentation page | Yes | No | No |

The frontend navigation rules are in [`role-permissions.ts`](apps/frontend/src/features/workspace/navigation/role-permissions.ts). The API also enforces workspace membership and role checks in NestJS guards and the FastAPI workspace-access dependency; hiding a page in the frontend is not the only access control.

Workspace invitations can grant `SOC_ADMIN` or `ANALYST`. The invited user can review pending invitations and accept or reject them.

## 3. Implemented product requirements

### 3.1 Public entry and account security

- Public landing page.
- Email/password signup and login, email OTP verification, OTP resend, forgot-password and reset-password flows.
- Google OAuth sign-in.
- Optional TOTP-based two-factor authentication, with eight single-use six-digit backup codes stored as hashes.
- Authenticated profile, password, and email updates; profile editing supports an avatar and bio.
- JWT-authenticated API access, workspace-role guards, request throttling on sensitive account operations, and an authenticated Socket.IO connection.

The current auth controller exposes these flows in [`auth.controller.ts`](apps/backend-nest/src/modules/auth/auth.controller.ts). **42 Intra OAuth is not currently implemented in this branch.**

### 3.2 Workspaces and membership

- Create and list workspaces; view workspace details.
- Workspace owners can update or delete their workspace and download its agent setup script.
- Workspace owners and SOC Admins can invite users, search users to invite, review workspace invitations, cancel invitations, and manage eligible member roles or membership.
- The current invitation roles are `SOC_ADMIN` and `ANALYST`.

Core data is defined in [`schema.prisma`](packages/database-nest/prisma/schema.prisma); workspace and membership APIs live in `apps/backend-nest/src/modules/workspaces`, `workspace-members`, and `invitations`.

### 3.3 Security dashboard, alerts, and logs

- The workspace dashboard displays alert summaries and a time-based alert timeline.
- SOC Admins and Analysts can view workspace-scoped logs and alerts.
- Logs support text search, event-type/source filters, time-range filtering, and pagination.
- Alerts support status counts, detail views, search, severity and time filters, and pagination. SOC Admins can change alert status; Analysts have read access.
- Alert statuses currently used by the API are `new`, `acknowledged`, `investigating`, `resolved`, and `false_positive`.

These views use the Python FastAPI service and the shared SQLModel definitions in [`models.py`](apps/common/common/models.py). Workspace access is validated through the NestJS service using the workspace access token.

### 3.4 Collaboration and notifications

- Workspace SOC Chat provides public workspace channels, member presence, and conversations with workspace members.
- Global Friends & DMs supports friend requests, accepting or rejecting requests, removing friends, online presence, and private messages between accepted friends.
- Workspace invitations and friend/chat events are persisted as notifications and delivered to connected users through Socket.IO.
- The notification bell and notification pages provide unread notifications and a full notification feed; selecting a notification routes to the related workspace, invitation, or conversation when its type provides that context.

The database notification types include workspace invitation and membership events, friend events, and chat mentions. **SOC alerts are not currently a notification type in the core Prisma schema.**

## 4. Application routes

| Area | Frontend routes |
|---|---|
| Public | `/`, `/login`, `/signup`, `/forgot-password`, `/reset-password` |
| Global authenticated | `/workspaces`, `/account`, `/invitations`, `/notifications`, `/all-notifications`, `/friends-dms` |
| Workspace | `/workspaces/:workspaceSlug/dashboard`, `/alerts`, `/logs`, `/members`, `/soc-chat`, `/docs`, `/invitations` |

The route definitions and role guards are in [`AppRoutes.tsx`](apps/frontend/src/routes/AppRoutes.tsx).

## 5. System architecture

| Service | Implementation | Responsibility |
|---|---|---|
| `nginx` | Nginx container | Public gateway; exposes HTTP/HTTPS on ports 80 and 443 and routes traffic to application services. |
| `frontend` | React, TypeScript, Vite, Tailwind CSS | Public pages, authenticated application, dashboards, workspaces, chat, and notifications. |
| `backend-nest` | NestJS, Prisma, Socket.IO | Authentication, profiles, workspaces, membership, invitations, friendships, chat, and notifications. |
| `database-nest` | PostgreSQL 16 | Core application data, defined by `packages/database-nest/prisma/schema.prisma`. |
| `backend-fastapi` | FastAPI, SQLModel | Workspace dashboard, log, and alert APIs. |
| `backend-correlation` | Python log reader | Tails Wazuh alert/archive files, associates records with workspace tokens, and stores logs and alerts in the telemetry database. |
| `database-fastapi` | PostgreSQL 16 | Telemetry tokens, logs, alerts, and file-reader cursors, defined by `apps/common/common/models.py`. |
| `wazuh-manager` | Wazuh | Produces alert and archive JSON files consumed by the correlation reader. |

The active Compose services and mounts are defined in [`docker-compose.yml`](docker-compose.yml). The Wazuh indexer and dashboard service definitions are currently commented out in that file.

### Data persistence

- Core application database: Docker volume `pg_data_nest`.
- Telemetry database: Docker volume `defendsoc_sec_data`.
- Wazuh alert and archive files: Docker volumes `wazuh_alerts_volume` and `wazuh_archives_volume`.
- NestJS uploads: Docker volume `defendsoc_uploads_nest`.
- Wazuh input files: project bind mount `./data/wazuh/input`.

`make down` stops the stack without deleting these volumes. `make fclean` removes Compose volumes and Docker volumes, so it deletes persisted data.

## 6. Security and operational requirements

- Keep secrets and database credentials in the local `.env` file; do not commit it.
- Scope workspace operations to an active workspace membership and enforce role permissions in the API.
- Keep the internal FastAPI-to-NestJS validation secret private to the service network.
- Persist databases, uploaded files, and Wazuh logs in the configured volumes rather than relying on container writable layers.
- Start the stack with `make up`. Root database commands are defined in `package.json`; Compose and helper targets are defined in [`Makefile`](Makefile).

## 7. Known gaps and follow-up

These points distinguish the current implementation from earlier design notes:

1. **No Viewer role:** the current roles and invitation roles are `OWNER`, `SOC_ADMIN`, and `ANALYST`.
2. **No 42 OAuth flow:** Google OAuth is present; a 42 OAuth strategy is not present in the current auth module.
3. **Workspace token provisioning needs verification:** the workspace service contains a FastAPI token-registration helper, but the call during workspace creation is currently commented out. Verify this integration before treating new-workspace log ingestion as fully provisioned.
4. **No SIEM alert notification type:** dashboard/alert APIs exist, but `SOC_ALERT` is not defined in the core notification enum.
5. **No active Wazuh indexer/dashboard containers:** their Compose definitions are commented out; the active logging service is `wazuh-manager` plus the correlation reader.
6. **Production guarantees are not claimed here:** throughput, high availability, uptime, and external deployment behavior require separate operational testing.

## 8. Release acceptance criteria

- A new operator can register, verify an email address, sign in, and recover account access.
- Workspace access is limited to active members and role-appropriate pages and API actions.
- Workspace invitations can be sent and resolved by the recipient.
- SOC Admins and Analysts can query workspace-scoped logs and alerts; only SOC Admins can update alert status.
- Workspace chat, global friend requests, and accepted-friend DMs work through the authenticated application.
- Notifications persist, show unread state, and navigate to their associated application area.
- `make up` starts the Compose stack while persistent data remains in named volumes across ordinary `make down` / `make up` cycles.

Before release, also verify that the footer's `/terms` and `/privacy` links resolve. Their page components and footer links exist, but those routes are not currently registered in `AppRoutes.tsx`.
