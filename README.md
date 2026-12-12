*This project has been created as part of the 42 curriculum by manter, bchafi, ielouarr, idahhan, mez-zahi.*

# DefendSOC

**A collaborative Security Operations Center platform for real-time threat monitoring, incident triage, and team communication.**

[![42 project](https://img.shields.io/badge/42-ft__transcendence-161616)](https://42.fr/)
[![Stack](https://img.shields.io/badge/stack-React%20%7C%20NestJS%20%7C%20FastAPI-3558c8)](#technical-stack)
[![Database](https://img.shields.io/badge/database-PostgreSQL-336791)](#database-schema)
[![Deployment](https://img.shields.io/badge/deployment-Docker%20Compose-2496ED)](#instructions)

> **Project context:** DefendSOC is our team's implementation of the 42 **ft_transcendence** web application project. The selected module plan targets **14 mandatory points + 6 bonus points = 20 proposed points**. The subject requires at least **14 validated points**; each module must meet its criteria and be demonstrated during peer evaluation. This is a plan, not an official evaluation result.

![DefendSOC workspace dashboard](apps/frontend/public/Dashboard.png)

## Contents

- [Description](#description)
- [Features List](#features)
- [Architecture](#architecture)
- [Technical stack](#technical-stack)
- [Instructions](#instructions)
- [Database schema](#database-schema)
- [Modules](#modules)
- [Team information](#team-information)
- [Project management](#project-management)
- [Individual contributions](#individual-contributions)
- [Security, limitations and evaluation](#security-limitations-and-evaluation)
- [Resources and AI usage](#resources-and-ai-usage)
- [License](#license)

## Description

**DefendSOC** is a web-based **Security Information and Event Management (SIEM)** and collaboration platform built for **Security Operations Center (SOC)** teams. In conventional security operations, an analyst may have to jump between a Wazuh console, a log search tool, a database, and a separate messaging application to investigate one incident. DefendSOC consolidates those tasks behind a single HTTPS interface.

Each team works inside an isolated **workspace** with role-based permissions. Wazuh agents send security events from authorized machines to the Wazuh Manager; a separate correlation worker ingests and normalizes those events. Analysts explore logs and alerts, investigate severity and trends, update triage status, and discuss findings using built-in channels and direct messages.

**Objectives**

1. **Centralize visibility:** aggregate events, alerts, and dashboard metrics from monitored hosts.
2. **Preserve tenancy:** scope users, workspaces, agents, logs, and alerts to the correct organization.
3. **Shorten investigation time:** put alert triage, historical search, and team communication together.
4. **Support live teamwork:** deliver messages, presence, membership updates, and notifications using Socket.IO.
5. **Demonstrate full-stack engineering:** secure authentication, database modeling, typed APIs, Docker deployment, and multi-user operation.

### Typical incident workflow

1. A Wazuh agent forwards endpoint events to the Wazuh Manager.
2. The correlation service reads the manager's alert and archive files, tracks file offsets/rotation, and writes normalized records to the SIEM database.
3. A user signs in and opens an authorized workspace dashboard.
4. The analyst filters alerts by time, severity, rule group, and investigation status.
5. The team discusses the finding in a workspace channel or direct message and updates the alert's triage status.
6. Other authorized users see the updated state through refreshed dashboard data and relevant live notifications.

## Features List

| Area | Capabilities | Primary contributors |
| --- | --- | --- |
| Identity and profile | Registration, email OTP verification, login, password reset, Google OAuth 2.0, TOTP 2FA and backup codes, avatar and profile management | `mez-zahi`, `bchafi` |
| Workspaces and RBAC | Workspace create/update/delete, invitations, member management, roles (`OWNER`, `SOC_ADMIN`, `SOC_ANALYST`), permission-driven views | `idahhan` |
| Real-time collaboration | Workspace channels, workspace DMs, global friend DMs, typing indicators, online presence, unread counts, Socket.IO membership-aware rooms | `bchafi` |
| Friends and notifications | Friend request/accept/reject/remove, friends roster, persisted notifications, actionable links, socket delivery | `bchafi` |
| Alerts and incident triage | Rule-group classification, severity filtering, new/investigating/resolved/false-positive triage workflow | `manter`, `ielouarr` |
| Logs and analytics | Dashboard metrics, timeline/charts, full-text and advanced filters, pagination, CSV export, periodic refresh | `ielouarr`, `manter` |
| Ingestion | Wazuh agent collection, correlation worker, inode/offset tracking and workspace token mapping | `manter`, `ielouarr` |
| UI | Responsive SPA, reusable component system, stateful views, role-aware navigation | `idahhan`, other frontend contributors |

The table describes the capabilities documented in the DefendSOC project brief. For evaluation, each function must be demonstrated against the submitted code and deployment.

### Design system

The application uses Tailwind CSS, a shared color palette, severity colors, Lucide icons, and reusable interface components including Button, Input, Select, Checkbox, Modal, Card, Badge, Table, Tabs, Toast, Avatar, StatCard, Pagination, SidebarNav, DatePicker, and DonutChart. The profile avatar supports a default image when the user has not uploaded one, and the avatar image component supports a fallback when loading fails.

## Architecture

DefendSOC separates the **core collaboration API** from the **security telemetry API**, avoiding coupling normal user activity to the Wazuh ingestion pipeline.

```mermaid
flowchart TB
    Client["Browser · React SPA"] -->|HTTPS / Socket.IO| Nginx["nginx · TLS gateway"]
    Nginx -->|Core API + Socket.IO| Nest["NestJS · Identity / Workspaces / Chat"]
    Nginx -->|SIEM endpoints| Fast["FastAPI · Logs / Alerts / Dashboard"]
    Nest --> CoreDB[("PostgreSQL · Core")]
    Fast --> SiemDB[("PostgreSQL · SIEM")]
    Nest <-->|"Internal secured REST"| Fast
    Agents["Authorized machines · Wazuh agents"] --> Manager["Wazuh Manager"]
    Manager -->|"archives.json / alerts.json"| Worker["Python correlation worker"]
    Worker --> SiemDB
```

**Responsibilities:**

- **nginx:** serves one HTTPS entry point and routes browser traffic to the frontend and the relevant APIs.
- **NestJS:** owns users, sessions, workspace membership, invitations, friendships, chat, Socket.IO rooms, and notifications.
- **FastAPI:** serves workspace-scoped SIEM queries, alert triage, and dashboard aggregates.
- **Correlation worker:** incrementally reads Wazuh output, handles file rotation, maps agent labels/tokens to workspaces, and persists telemetry.
- **Separate PostgreSQL databases:** keep core account/collaboration records separate from higher-volume log and alert records.

## Technical stack

| Layer | Main technologies | Why we use them |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, TanStack Query, Recharts, Socket.IO Client | Responsive SPA, typed features, cached server state, interactive metrics, real-time client updates |
| Core backend | NestJS, TypeScript, Passport/JWT, Socket.IO | Structured modules and dependency injection for secure user and collaboration workflows |
| SIEM backend | Python, FastAPI, Pydantic, SQLModel/SQLAlchemy | Dedicated typed endpoints and queries for security events and analytics |
| Log processing | Wazuh Manager, Python correlation worker | Host event collection, continuous normalization, file cursor tracking |
| Data | PostgreSQL 16, Prisma ORM, SQLModel | Relational integrity, migrations, JSONB/array telemetry support |
| Infrastructure | Docker Compose, nginx, TLS/HTTPS | Reproducible multi-service deployment behind a single gateway |

The project brief mentions React 18; the supplied working README describes a newer React-based checkout. Refer to the active `apps/frontend/package.json` and the lockfile for exact installed versions.

## Instructions

### Prerequisites

- Git and OpenSSL.
- Docker Desktop or Docker Engine with the Compose v2 plugin; enough RAM/disk for the full Wazuh stack.
- A recent Chrome browser for evaluation.
- **Optional for native hot-reload:** Node.js and the pnpm version pinned by the root `package.json` (the provided backend Dockerfile uses Node.js 22 and pnpm 12.23.0).
- Valid SMTP credentials (required for e-mail sign-up: the verification code is sent by e-mail; port 465) and Google OAuth credentials (only for Google sign-in).

> **Never commit `.env`, tokens, passwords, private keys, or exported user/security data.** Start only the services needed for your development task, and use disposable test accounts and data.

### 1. Get the source

```bash
git clone https://github.com/bchafi/DefendSOC.git
cd DefendSOC
```

If the repository is already cloned, open its existing directory in VS Code. Run `git status` before switching branches or pulling updates; do not discard uncommitted work.

### 2. Configure environment variables

Run these commands from the repository root. Create the environment files from the examples if they do not already exist:

```sh
cp .env.example .env
cp packages/database-nest/.env.example packages/database-nest/.env
```

Review `.env.example` and populate the local `.env` file. The relevant configuration groups are:

| Variable(s) | Purpose |
| --- | --- |
| `UPG_1`, `PG1_PASS`, `PG1_DB`, `PG1_PORT` | Core PostgreSQL credentials and host port |
| `UPG_2`, `PG2_PASS`, `PG2_DB`, `PG2_PORT` | SIEM PostgreSQL credentials and host port |
| `JWT_SECRET` | Auth token signing secret |
| `INTERNAL_API_SECRET` | Authenticated internal service communication |
| `TWO_FACTOR_ENCRYPTION_KEY` | Encryption material for 2FA secrets |
| `NODE_ENV`, `FRONTEND_URL`, `ALLOWED_ORIGINS` | Runtime configuration and accepted browser origins |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_APP_PASSWORD` | Email OTP, password reset and account mail |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `VITE_GOOGLE_AUTH_URL` | Google OAuth provider and redirect settings |

Generate separate local development secrets as needed:

```bash
openssl rand -hex 32  # JWT_SECRET
openssl rand -hex 32  # INTERNAL_API_SECRET
openssl rand -hex 32  # TWO_FACTOR_ENCRYPTION_KEY
openssl rand -hex 24  # One database password
```

For a local HTTPS Compose deployment, the supplied README documents the frontend at `https://localhost:4433`, with the corresponding exact origin in `ALLOWED_ORIGINS`. Obtain or generate the local TLS certificates required by the project's nginx configuration before starting the complete stack. Review the actual nginx/Docker configuration if your checkout differs.

### 3. Check configuration before running

The Makefile loads the root `.env` file and provides the project commands used below. Confirm that required variables are set and that the configured PostgreSQL host ports do not conflict before starting the stack. Avoid sharing secrets from `.env`.

### 4. Start the application

Use the Makefile target to build and start the full stack in the background:

```bash
make up
```

The supplied project README documents these local HTTPS health checks:

```bash
curl -kfsS https://localhost:4433/api/v1/health
curl -kfsS https://localhost:4433/api/v1/workspace/health
```

Then open **https://localhost:4433**. The `-k` flag is for a local self-signed certificate only; do not disable TLS certificate verification in production. Running the full stack requires Wazuh, database, gateway, and application services to be configured correctly. The core backend's Docker start command applies Prisma migrations before serving requests.

Stop the containers while retaining named data volumes:

```bash
make down
```

**Do not run `make fclean` if you need to preserve database data.** That target removes containers, volumes, images, and also runs `docker system prune --volumes`.

### 5. Core-only / hot-reload development

For frontend or NestJS work, you can start only the core database and run the application directly on your machine after setting the host-oriented database URL. The repository's root scripts include `dev:backend`, `dev:frontend` and `db:generate`.

```bash
make up-database
pnpm install --frozen-lockfile
pnpm db:generate
```

Set up `DATABASE_URL` for the host-side Prisma client using `localhost` and the configured `PG1_PORT`; the Docker network hostname `database-nest` works **inside containers**, not directly on macOS. Set local `NODE_ENV`, `FRONTEND_URL` and `ALLOWED_ORIGINS` accordingly. Review existing Prisma migrations before applying them to your own database.

Run in **two terminals**:

```bash
pnpm dev:backend
```

```bash
pnpm dev:frontend
```

The supplied README documents the Vite development app at `http://localhost:5173` and NestJS on port `3166`. Telemetry screens also need the SIEM API and an appropriately provisioned Wazuh data source.

### 6. Basic verification and demonstration

1. Register and verify a user, log in, edit a profile, and test avatar fallback.
2. Enable TOTP, review backup-code recovery, and test Google OAuth only with configured credentials.
3. Create a workspace, invite another account, change a member role, and verify tenant isolation.
4. Open two browser sessions and test workspace channel chat, DMs, typing, presence, and unread notifications.
5. Use a test Wazuh agent to populate a workspace's authorized security logs and investigate an alert.
6. Test log filters, pagination, dashboard date ranges, and CSV export.
7. Verify accessible **Privacy Policy** and **Terms of Service** pages and inspect the browser console for warnings/errors.

### Troubleshooting

| Symptom | Check |
| --- | --- |
| Docker daemon unavailable | Start Docker Desktop, then run `make up`. |
| PostgreSQL host-port conflict | Check `PG1_PORT`/`PG2_PORT` and stop any host service already using those ports. |
| NestJS health route fails | Run `make logs` to inspect service output, or `make show-nestDB-logs` to inspect core database logs; check Prisma migrations and environment. |
| Browser sees `502` | Run `make logs` to inspect the gateway and backend service output. |
| WebSocket connection blocked | Check Socket.IO route, browser origin in `ALLOWED_ORIGINS`, authentication, and gateway logs. |
| Empty dashboard | Confirm Wazuh agent reachability, workspace token mapping, and correlation/FastAPI logs. |
| OAuth/OTP fails | Check provider redirect settings and SMTP configuration without printing sensitive values. |

## Database schema

DefendSOC uses **two PostgreSQL databases** with ORM-managed models. The overview below describes the architecture and relationships rather than reproducing every migration.

### Core database — Prisma

```mermaid
erDiagram
    User ||--o{ WorkspaceMember : joins
    Workspace ||--o{ WorkspaceMember : contains
    Workspace ||--o{ Invitation : invites
    User ||--o{ Invitation : receives
    Workspace ||--o{ Channel : owns
    Channel ||--o{ ChannelMember : includes
    User ||--o{ ChannelMember : participates
    Channel ||--o{ Message : stores
    User ||--o{ Message : sends
    User ||--o{ Notification : receives
    User ||--o{ Friendship : requests_or_receives
    User ||--o{ RevokedToken : owns
    User ||--o{ TwoFactorBackupCode : owns
```

| Model | Representative fields and purpose |
| --- | --- |
| `User` | UUID identifier, unique email/username, profile and authentication attributes |
| `Workspace` | UUID, unique slug, workspace configuration, telemetry/agent linkage |
| `WorkspaceMember` | User + workspace references, role, membership status; uniqueness per membership |
| `Invitation` | Workspace, sender/recipient, status and timestamps |
| `Channel` / `ChannelMember` | Workspace or direct conversation context, membership and read progress |
| `Message` | Sender, channel, content, creation timestamp; chronological history |
| `Friendship` | Requester, recipient, request state |
| `Notification` | Recipient, notification type, linked context, read state |
| `RevokedToken` / `TwoFactorBackupCode` | Session revocation and one-time account recovery data |

See [`packages/database-nest/prisma/schema.prisma`](packages/database-nest/prisma/schema.prisma) and the migration directory for exact current keys, types, constraints, and indexes.

### SIEM database - SQLModel / SQLAlchemy

```mermaid
erDiagram
    AuthToken ||--o{ Log : scopes
    AuthToken ||--o{ Alert : scopes

    AuthToken {
        BIGINT id PK
        TEXT token UK
        TIMESTAMPTZ created_at
    }
    Log {
        BIGINT id PK
        BIGINT token_id FK
        TEXT agent_id
        TIMESTAMPTZ event_time
        TEXT decoder
        TEXT location
        TEXT full_log
        TEXT source
        TEXT event_type
        TEXT src_ip
        TEXT dst_ip
        TEXT username
        JSONB event
        TIMESTAMPTZ received_at
    }
    Alert {
        BIGINT id PK
        TEXT wazuh_alert_id UK
        BIGINT token_id FK
        TEXT agent_id
        TEXT rule_id
        SMALLINT rule_level
        TEXT rule_description
        TEXT_ARRAY rule_groups
        TIMESTAMPTZ event_time
        TEXT full_log
        TEXT src_ip
        TEXT event_type
        TEXT status
        JSONB alert
        TIMESTAMPTZ received_at
    }
    FileCursor {
        TEXT name PK
        BIGINT file_inode
        BIGINT file_offset
        TIMESTAMPTZ updated_at
    }
```

`AuthToken` has a one-to-many relationship with `Log` and `Alert` through their `token_id` foreign keys; deleting a token cascades to its logs and alerts. `FileCursor` is an independent table with no foreign key to `AuthToken` or the event tables. It records the source file position used by the Wazuh reader.

| Model | Key fields and types |
| --- | --- |
| `AuthToken` | `id` BIGINT primary key; `token` unique TEXT; `created_at` timezone-aware timestamp. |
| `Log` | `id` BIGINT primary key; `token_id` BIGINT foreign key; `agent_id` TEXT; optional event time, decoder, location, full log, source, event type, IP addresses, and username; `event` JSONB; `received_at` timezone-aware timestamp. |
| `Alert` | `id` BIGINT primary key; `wazuh_alert_id` unique TEXT; `token_id` BIGINT foreign key; `agent_id` TEXT; optional rule ID, SMALLINT rule level, rule description, TEXT array of rule groups, event time, full log, source IP, and event type; status TEXT; `alert` JSONB; `received_at` timezone-aware timestamp. |
| `FileCursor` | `name` TEXT primary key; `file_inode` and `file_offset` BIGINT; `updated_at` timezone-aware timestamp. No foreign keys. |

See the current models in [`packages/database-fastapi/common/models.py`](packages/database-fastapi/common/models.py). The NestJS core database and this SIEM database are separate; workspace authorization is validated through the NestJS service rather than a cross-database foreign key.

## Modules

This module plan separates the selected modules used to target the subject's 14-point minimum from six additional modules proposed for bonus points. Major modules are worth 2 points and minor modules are worth 1 point. Points count only when the full module criteria are met and demonstrated during evaluation.

### Mandatory module plan - 14 points

| Category | Module | Level | Points | Why we chose it and implementation evidence | Contributors |
| --- | --- | ---: | ---: | --- | --- |
| Web | Framework for frontend and backend | Major | 2 | Provides the full-stack foundation: React/Vite frontend, NestJS core API, and FastAPI SIEM API. | All five |
| Web | Real-time features | Major | 2 | Lets SOC members coordinate as events happen through Socket.IO chat, presence, typing, unread notifications, and membership updates. | `bchafi` |
| Web | User interaction | Major | 2 | Supports analyst collaboration with profiles, friend requests, online status, and direct messaging. | `bchafi`, `mez-zahi` |
| User Management | Standard user management and authentication | Major | 2 | Provides signup/login, profile and avatar management, account recovery, and online friend features. | `mez-zahi`, `bchafi` |
| User Management | Organization system | Major | 2 | Organizes teams into isolated workspaces with members, invitations, roles, and workspace-scoped access. | `idahhan` |
| Data and Analytics | Advanced analytics dashboard | Major | 2 | Helps analysts review alert trends using dashboard metrics, charts, date filters, and exports. Demonstrate the full subject criteria. | `ielouarr`, |
| Web | ORM for the database | Minor | 1 | Uses Prisma for core relational data and SQLModel for SIEM telemetry models, supporting structured queries and schema management. | All five |
| User Management | OAuth 2.0 | Minor | 1 | Offers delegated Google sign-in through Passport and the configured OAuth callback. | `mez-zahi` |
| **Mandatory subtotal** | **6 major + 2 minor** |  | **14** | **Target for the subject's minimum; evaluator validation is required.** |  |

### Bonus module plan - 6 points

| Category | Module | Level | Points | Why we chose it and implementation / evaluation evidence | Contributors |
| --- | --- | ---: | ---: | --- | --- |
| Web | Notification system for creation/update/deletion actions | Minor | 1 | Toasts give the acting user immediate feedback for create, update, and delete actions. When an action affects another user, the app also creates and delivers a persisted, real-time notification (for example, workspace invitations, membership changes, or friend requests) | `bchafi` |
| Web | Custom-made design system | Minor | 1 | Gives the product a consistent visual language through its palette, typography, Lucide icons, and reusable UI components. | `idahhan`, frontend contributors |
| Web | Advanced search, sorting, filtering and pagination | Minor | 1 | Helps users narrow and navigate workspace, member, log, and alert data. Demonstrate the complete filter, sort, and pagination criteria. | `idahhan`, `ielouarr`, `manter` |
| User Management | Complete 2FA | Minor | 1 | Adds a second sign-in factor through TOTP enrollment, login verification, and backup-code recovery. Demonstrate the full recovery flow. | `mez-zahi` |
| Accessibility and Internationalization | Support for additional browsers | Minor | 1 | Target browsers: Firefox and Brave, in addition to Chrome. Test all features in both, fix browser-specific issues, document limitations, and confirm a consistent UI/UX before claiming the point. | All five |
| Modules of choice | Automated Wazuh Agent Provisioning and Configuration | Minor | 1 | Workspace-personalized Bash setup script detects APT, DNF, or YUM, installs the Wazuh agent, applies the workspace auth token and agent configuration, safely backs up changed configuration, and avoids unnecessary service restarts. See the justification below. | `idahhan`, `ielouarr`, `manter` |
| **Bonus subtotal** | **6 minor** |  | **6** | **Bonus target; browser compatibility remains subject to testing and demonstration.** |  |

### Module of choice: Automated Wazuh Agent Provisioning and Configuration

**Why we chose it:** DefendSOC needs a practical way to connect the servers monitored by a workspace to its Wazuh Manager. Manual installation and configuration are repetitive and can lead to inconsistent agent settings or a missing workspace credential. Automating this step makes telemetry onboarding a usable part of the SOC workflow.

**Technical challenge and implementation:** Linux servers use different package managers, while an existing Wazuh configuration must not be overwritten unnecessarily. The Bash script detects APT, DNF, or YUM, installs the Wazuh repository key and agent package, and writes the manager/enrollment addresses, ports, TCP protocol, and workspace-specific `auth_token` label. It compares the proposed configuration with the existing file, creates a timestamped backup before changing an existing configuration, and only restarts the agent when a change is needed. The workspace API supplies the script with that workspace's token, connecting agent provisioning to the correct tenant. The checked-in template currently defaults both manager addresses to `127.0.0.1`; remote monitored servers need a reachable Wazuh Manager address configured before the script is distributed.

**Project value and Minor-level justification:** This module reduces setup effort and configuration mistakes while linking installed agents to the correct workspace for log and alert attribution. It demonstrates meaningful automation across Linux package managers, safe configuration replacement, service management, and workspace-specific credential handling. Its scope is focused on Wazuh agent provisioning and configuration, so it is substantial enough for a Minor module without claiming a full multi-platform deployment-orchestration system.

**Contributors:** `ielouarr` created the Bash Wazuh agent provisioning script. `idahhan` generated a unique auth token for each workspace, and personalized the downloadable script, `manter` contributed to the Wazuh collection workflow.

**Planned total: 14 mandatory points + 6 bonus points = 20 proposed points.** This is a target score, not a claim that all 20 points have been validated. In particular, listing Firefox and Brave does not complete the additional-browser module without testing the application in both browsers and documenting the results.


## Team information

Roles are those recorded in the team's DefendSOC brief; all five members contribute as developers.

| 42 login | Assigned role(s) | Responsibilities |
| --- | --- | --- |
| `manter` | **Product Owner**, Developer | Alert pipeline and triage, Wazuh Manager deployment/maintenance, correlation processing |
| `bchafi` | **Product Manager**, Developer | Team coordination/integration, Socket.IO, channels, DMs, friends, presence and notifications |
| `ielouarr` | **Technical Lead**, Developer | FastAPI SIEM, analytics UI, agent provisioning, security reviews and integration decisions |
| `idahhan` | Developer | UI/design system, workspace CRUD, role-based access, invitations and member management |
| `mez-zahi` | Developer | Signup/login, verification and recovery, Google OAuth, 2FA, JWT sessions and throttling |

## Project management

The work is split by responsibility boundaries and integrated through shared contracts and feature branches:

- **Planning:** feature-based task distribution, issue/backlog tracking, coordination on dependencies (auth → workspace access → collaboration → telemetry display).
- **Team communication:** Discord and live coordination sessions, with GitHub discussions and pull requests for code-level feedback.
- **Development workflow:** short-lived feature branches, meaningful Git commits, PR review, testing and integration into `main`.
- **Integration points:** JWT/session contracts between auth and Socket.IO; membership events between workspace management and room authorization; workspace-scoped telemetry tokens across NestJS, FastAPI and ingestion.
- **Quality gates:** run lint/build/tests, exercise role/tenant boundaries, test multi-user concurrency, and review Docker/HTTPS behavior before defense.

## Individual contributions

The team divided implementation into focused work areas and integrated them through shared APIs, events, and database contracts. The contributions below include concrete engineering problems the team encountered and the approaches used to address them.

### `manter` - Wazuh collection and alert processing

**Contributions:** Wazuh Manager deployment, event collection, correlation processing, alert categorization, and triage workflows.

**Challenge and solution:** The initial Fluent Bit collector delivered events to Wazuh, but the expected Wazuh rules did not fire because the events did not match the formats its decoders expected. Instead of rewriting many built-in decoders around Fluent Bit's output, the team switched to the native Wazuh agent. This supplied events in the format the existing decoder and rule pipeline expects, enabling the built-in detections used by the project.

### `bchafi` - Real-time chat and social features

**Contributions:** Socket.IO chat, workspace channels, direct messages, friendships, presence, typing indicators, notifications, unread counts, and shared avatar handling.

**Challenges and solutions:** Switching conversations or reconnecting could leave stale typing indicators, duplicate listeners, or messages displayed in the wrong conversation. The client filters events by conversation, avoids duplicate messages, cleans up listeners and timers, and rejoins rooms after reconnecting. To keep unread badges consistent, it tracks unread counts per conversation and updates read state when a conversation is viewed. Avatar rendering was centralized with a default fallback so a missing avatar for one member does not display another user's image. The initial frontend bundle was also reduced from about 1,526 kB to 477 kB by lazy-loading pages with React `lazy()` and `Suspense`.

### `ielouarr` - SIEM API and analytics

**Contributions:** FastAPI SIEM endpoints, workspace-scoped log and alert queries, dashboard charts and statistics, search and date filters, CSV export, agent provisioning, and security review.

**Challenge and solution:** FastAPI needs NestJS to validate user tokens, workspace membership, and permissions before returning protected telemetry. Repeating that internal request for frequent dashboard refreshes and concurrent queries added service traffic and latency. An in-memory authentication cache in FastAPI reuses recent validation results and reduces repeated calls to NestJS.

### `idahhan` - Workspaces, invitations, and membership

**Contributions:** Workspace creation and management, invitation flows, role and membership management, related frontend pages and components, and synchronization between NestJS workspace state and FastAPI telemetry access.

**Challenge and solution:** NestJS and FastAPI keep their data in separate databases, so workspace creation, deletion, or membership changes could leave FastAPI with a stale ingestion token or cached membership. Authenticated internal requests register and remove workspace tokens and evict cached membership after access changes or member removal. Workspace creation also uses a Prisma transaction for the workspace, owner membership, and default channel, with token cleanup retries if that transaction fails.

### `mez-zahi` - Authentication and account security

**Contributions:** Email OTP verification, password recovery, JWT sessions, Google OAuth, TOTP two-factor authentication, backup codes, and account security controls.

**Challenges and solutions:** Google OAuth needed protection from forged callback requests. The OAuth guard creates a random state value, stores it in a five-minute HttpOnly cookie, and checks the returned state before continuing. Two-factor login also needed a way to identify the user between password verification and final session creation. The server issues a signed five-minute temporary token after the password step, verifies that token with the submitted TOTP code, and issues the regular session only after the second factor succeeds.

## Resources and AI usage

### Official documentation and learning references

- [42 School](https://42.fr/) — curriculum context; see the provided **ft_transcendence, version 21.2** subject for grading and README rules.
- [React](https://react.dev/learn), [Vite](https://vite.dev/guide/), [Tailwind CSS](https://tailwindcss.com/docs) — frontend architecture and styling.
- [NestJS](https://docs.nestjs.com/), [Socket.IO](https://socket.io/docs/v4/), [Passport](https://www.passportjs.org/) — core API, authentication and real-time collaboration.
- [FastAPI](https://fastapi.tiangolo.com/), [SQLModel](https://sqlmodel.tiangolo.com/), [SQLAlchemy](https://docs.sqlalchemy.org/) — SIEM endpoints and data modeling.
- [Prisma ORM](https://www.prisma.io/docs/orm), [PostgreSQL](https://www.postgresql.org/docs/) — relational schemas, migrations and queries.
- [Docker Compose](https://docs.docker.com/compose/), [nginx](https://nginx.org/en/docs/), [Wazuh](https://documentation.wazuh.com/current/) — deployment, proxying and threat collection.

### Use of AI tools

AI tools supported design exploration, technical investigation, and documentation. They were used as assistants; the team reviewed suggestions and decided what to adapt or use.

| Task | How AI was used | Project areas affected |
|---|---|---|
| UI design exploration | Generated interface mockups and layout ideas to explore information hierarchy, dashboard cards, navigation, and reusable visual patterns. The team treated these as references and adapted the chosen ideas into the implemented interface. | Landing page, workspace views, SOC dashboard, and the shared React/Tailwind visual system. |
| Technical investigation | Helped explain architecture and investigate configuration or integration questions, including Prisma setup and how frontend features connect to backend services. It also suggested debugging approaches and review points. | NestJS authentication and workspace APIs, Prisma/database configuration, FastAPI/SQLModel telemetry services, Wazuh processing, and Socket.IO collaboration. |
| Review and verification planning | Suggested potential edge cases and manual scenarios for reviewing behavior. These suggestions were used as prompts for the team, not as evidence that a feature works. | Authentication and recovery flows, workspace membership and roles, multi-user chat, and SIEM log/alert views. |
| Documentation | Helped organize and edit project explanations and compare README content with the subject's documentation requirements. | Root README, setup guidance, architecture overview, and database documentation. |

AI-generated mockups and technical suggestions were not treated as final implementation. The team reviewed the material against the project, chose what was useful, and remains responsible for validating the resulting UI and behavior.

## License

DefendSOC is provided under the repository's [MIT License](LICENSE).

---

**DefendSOC** · 42 School · `ft_transcendence` · *Monitor together. Investigate faster.*
