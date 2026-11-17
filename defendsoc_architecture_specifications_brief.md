# DefendSOC — Master Specifications & System Architecture Brief

**Project:** `ft_transcendence` (42 Network)

**Platform:** DefendSOC — Enterprise Security Operations Center (SOC) & Telemetry Dashboard

**Domain / Entry Point:** `https://www.defendsoc.com/`

**Deployment Target:** Docker Compose (Single-command deployment: `make up`)

## 1. Executive Summary & Vision

In enterprise IT environments, firewalls control and filter network traffic, while Intrusion Detection Systems (IDS) act as security cameras detecting anomalous or malicious behavior. **DefendSOC** is a centralized, multi-tenant web platform designed as a **"Single Pane of Glass"** dashboard. It aggregates real-time security logs, system events, intrusion alerts, and collaborative operational tools for three distinct user roles: SOC Admins, Security Analysts, and Device Owners / Viewers.

Beyond security telemetry, DefendSOC features an integrated, real-time social and communication suite (direct messaging, workspace channels, presence detection, and notifications) powered by WebSockets, alongside an interactive landing page and secure authentication mechanisms.

## 2. Infrastructure & System Architecture

DefendSOC follows a decoupled monorepo architecture managed via `pnpm` workspaces, utilizing an Nginx API Gateway with SSL termination to orchestrate communications across four containerized planes.

```
                         [ USER / AGENTS / INTERNET ]
                                      │
                                      ▼
                        ┌───────────────────────────┐
                        │   Nginx API Gateway       │
                        │   (SSL: Port 80 / 443)    │
                        └─────────────┬─────────────┘
                                      │
          ┌───────────────────────────┼───────────────────────────┐
          │                           │                           │
          ▼                           ▼                           ▼
┌───────────────────┐       ┌───────────────────┐       ┌───────────────────┐
│   apps/frontend   │       │ apps/backend-nest │       │ /outbound/logs    │
│  (React + Vite)   │       │   (NestJS API &   │       │ (Ingestion Gate)  │
│    Port 5173      │       │  WebSocket Gateway│       └─────────┬─────────┘
└───────────────────┘       │    Port 3166)     │                 │
                            └─────────┬─────────┘                 ▼
                                      │                 ┌───────────────────┐
                                      │                 │backend-correlation│
                                      │                 │(FastAPI / Python) │
                                      │                 │    Port 8001      │
                                      │                 └─────────┬─────────┘
                                      │                           │
                                      │                 ┌─────────┴─────────┐
                                      │                 │   wazuh-manager   │
                                      │                 │  (Syslog/Alerts)  │
                                      │                 └─────────┬─────────┘
                                      │                           │
                                      ▼                           ▼
                        ┌───────────────────┐       ┌───────────────────┐
                        │   database-nest   │       │  database-fastapi │
                        │  (PostgreSQL 16)  │       │  (PostgreSQL 16)  │
                        │    Port 5432      │       │    Port 5433      │
                        └───────────────────┘       └───────────────────┘


```

### 2.1 Microservices & Isolation Summary

1. **API Gateway (`nginx`):** Handles HTTPS encryption, routes `/api/v1/` REST traffic, proxies `/socket.io/` WSS connections, forwards log streams to `/outbound/logs`, and serves static React frontend assets.

2. **Core Engine (`backend-nest`):** NestJS application handling Identity, User Profiles, Workspaces, RBAC, WebSockets, Channel Chat, Direct Messaging, and Real-time Notifications. Connected exclusively to `database-nest`.

3. **Telemetry & Ingestion Service (`backend-correlation`):** Python/FastAPI service absorbing high-throughput agent logs, validating IP token bindings (`AgentAuthGuard`), parsing raw events, and feeding logs to the local `wazuh-manager`.

4. **SIEM Analytics Engine (`backend-fastapi`):** Serves analytical chart data, incident metrics, and rule evaluation back to the frontend. Connected exclusively to `database-fastapi`.

5. **Database Isolation:**

   * `database-nest` (Port 5432): Core relational schema (Users, Workspaces, Channels, Messages, Notifications, Friendships).

   * `database-fastapi` (Port 5433): High-volume log and threat schema (`AuthToken`, `RawEvent`, `Alert`, `SocIncident`).

## 3. Monorepo Repository Structure

```
DefendSOC/
├── apps/
│   ├── frontend/                       # React + Tailwind CSS Application
│   │   ├── package.json
│   │   └── src/
│   ├── backend-nest/                   # Core API & WebSockets (NestJS)
│   │   ├── package.json
│   │   └── src/
│   │       ├── common/                 # Guards, Filters, Decorators, Interceptors, Pipes
│   │       ├── prisma/                 # Prisma Client & Connection Module
│   │       └── modules/
│   │           ├── auth/               # Identity, Signup OTP, OAuth2, 2FA & Recovery
│   │           ├── users/              # Profile Management & User Settings
│   │           ├── workspaces/         # Multi-tenant Workspaces & RBAC
│   │           ├── workspace-members/  # Member Roles & Promotions
│   │           ├── invitations/        # Workspace Invites Pipeline
│   │           ├── chat/               # WSS Gateway, DMs, Channels & Typing Indicators
│   │           ├── friendships/        # External Roster & Friend Requests
│   │           └── notifications/      # Real-time WSS & DB Notification Persistence
│   ├── backend-fastapi/                # SIEM Analytics API (Python / SQLModel)
│   ├── backend-correlation/            # Log Ingestion & Wazuh Alert Forwarder
│   ├── wazuh-manager/                  # Containerized Threat Detection Engine
│   └── nginx/                          # Gateway Configuration & SSL Certificates
├── packages/
│   ├── database-nest/                  # Prisma Schema for database-nest
│   └── database-fast/                  # Shared Schema definitions for database-fastapi
├── docker-compose.yml                  # Unified Production Stack Orchestrator
├── Makefile                            # Single-command dev ops execution (`make up`)
└── package.json                        # Monorepo root (pnpm workspace)


```

## 4. Feature Specifications by Domain

### 4.1 Landing Page & Landing UX

* **Public URL:** `https://www.defendsoc.com/`

* **Hero & Marketing:** Interactive SOC dashboard visual previews, threat metric carousels, feature summary cards, and team information.

* **Header Actions:** Quick navigation buttons for `Login` and `Register`.

### 4.
### 4.3 Part 2: Workspaces & Multi-Tenancy (Dev 2 Workload)

DefendSOC segregates analytical data into isolated **Workspaces**. Each workspace contains its own security devices, telemetry logs, channels, and member permissions.

#### Role-Based Access Control (RBAC) Matrix

| Feature / Action | Owner / Viewer | SOC Admin | Security Analyst | 
| ----- | ----- | ----- | ----- | 
| View Simplified Overview Dashboard | ✅ | ✅ | ✅ | 
| View Deep-Dive Security Logs & Telemetry | ❌ | ✅ | ✅ | 
| Claim / Update Incident States (`SocIncident`) | ❌ | ✅ | ✅ | 
| Generate Device Ingestion API Keys (`WorkspaceApiKey`) | ❌ | ✅ | ❌ | 
| Manage Workspace Settings & Slugs | ❌ | ✅ | ❌ | 
| Invite Members (Analysts / Viewers) | ❌ | ✅ | ❌ | 
| Promote / Demote Member Roles | ❌ | ✅ | ❌ | 
| Delete Workspace | ❌ | ✅ (Owner Only) | ❌ | 

#### Key Workflows:

1. **Device Linking:** SOC Admins generate SHA-256 `WorkspaceApiKey` credentials to pair raw servers/scripts/agents with the workspace.

2. **Member Invitations:** SOC Admins send invitation requests to target emails/usernames. Invitations transition through state steps (`PENDING` $\rightarrow$ `ACCEPTED` / `REJECTED`).


### 4.5 Part 4 & 5: Telemetry Ingestion, SIEM Analytics & Wazuh Correlation (Dev 4 & 5 Workload)

1. **Log Ingestion Gate (`/outbound/logs`):** Accepts raw JSON log payloads via HTTPS `POST`.

2. **IP Locking Security:** On first submission using a generated token, `AgentAuthGuard` binds the source IP address (`firstMachineIpSends`). Submissions from unauthorized external IPs are rejected with HTTP 403.

3. **Correlation Loop:** Background worker daemons read raw events, format normalized line objects, and feed them into `wazuh-manager` (`/var/log/defendsoc/events.json`).

4. **Wazuh Alerts & SIEM Storage:** Alerts triggered by Wazuh rule matches are tail-read by `backend-correlation` and persisted into the `Alert` model in `database-fastapi`.

## 5. Team Backend Workload Distribution Summary

| Pillar | Domain | Responsible Developer | Core Scope & Deliverables | 
| ----- | ----- | ----- | ----- | 
| **Part 1** | Identity & Auth | **Dev 1** | Sigdnup OTP, OAuth2 (42/Google), Login, 2FA Secret + 3 Backup Codes, Password Reset, Profile CRUD. | 
| **Part 2** | Workspaces & RBAC | **Dev 2** | Multi-tenant scoping, Workspace CRUD, Role Guards (Admin/Analyst/Viewer), Invitations API, API Key generation. | 
| **Part 3** | Real-Time & Chat | **Dev 3 (Bader)** | Socket.IO Gateway (`/chat`), Dynamic Rooms, Typing Indicators, DMs/Channels, Presence Tracking, Notification Persistence. | 
| **Part 4/5** | SIEM & Ingestion | **Dev 4 & Dev 5** | Telemetry ingestion endpoint (`/outbound/logs`), Agent Auth IP locking, Wazuh Manager integration, SIEM Dashboard API. | 

## 6. Execution & Verification Guide

### Quick Start (Production Docker Stack)

```
# 1. Boot up all unified microservices and databases
make up

# 2. Run Database Migrations & Seeds
pnpm --filter database-nest run push
pnpm --filter database-nest run seed

# 3. Verify Health Checks
curl -k https://localhost/api/v1/health
curl -k https://localhost/outbound/logs/health


```