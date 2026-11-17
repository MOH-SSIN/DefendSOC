# DefendSOC — Master Specifications & System Architecture Brief

<<<<<<< Updated upstream
ok i think that right but i will tell you all what i know about that project.
in Ft_trancendence project 42 CC me and 4 member work on that project.
the idea of the project is creating a centralized web application. In the real world, firewalls control network traffic, and an IDS acts like a security camera detecting suspicious activity. Our dashboard will be the single "pane of glass" that aggregates and visualizes all this security data for our user (soc admin, analyst, viewer).
the system designe (e.g with what we work?):  this is the first structure 

**DefendSOC/**
```sh
  ├── .github/
  │   └── pull_request_template.md
  ├── apps/
  │   ├── frontend/                 # React + Tailwind CSS SPA
  │   ├── backend-nest/             # NestJS Core (Auth, RBAC, WebSockets, Chat)
  │   ├── backend-fastapi/          # Python SIEM Analytics & Log Queries
  │   ├── backend-correlation/      # Ingestion & Wazuh log shipper daemon
  │   ├── wazuh-manager/            # Isolated Threat Detection & OSSEC engine
  │   └── nginx/                    # Reverse Proxy & SSL Termination Gateway
  ├── packages/
  │   ├── database-nest/            # PostgreSQL Schema & Prisma ORM (Core)
  │   └── database-fast/            # PostgreSQL Schema & SQLModel (SIEM/Logs)
  ├── docker-compose.yml            # Single-command orchestration
  └── pnpm-workspace.yaml           # Monorepo configuration
```
**apps/backend-nest/src/**
```sh
  ├── common/
  │   ├── constants/
  │   │   ├── events.constant.ts          # WebSocket event strings ('chat.message', 'alert.new')
  │   │   └── regex.constant.ts           # Slug and password validation regexes
  │   ├── decorators/
  │   │   ├── current-user.decorator.ts   # @CurrentUser() extracts authenticated User payload
  │   │   ├── roles.decorator.ts          # @Roles(WorkspaceRole.ADMIN) sets RBAC metadata
  │   │   └── public.decorator.ts         # @Public() bypasses global JWT guard
  │   ├── filters/
  │   │   ├── all-exceptions.filter.ts    # Centralized catch-all HTTP error logger
  │   │   └── prisma-client-exception.filter.ts # Maps Prisma P2002/P2025 to 409/404 HTTP codes
  │   ├── guards/
  │   │   ├── jwt-auth.guard.ts           # Global guard validating Bearer JWT tokens
  │   │   ├── workspace-roles.guard.ts    # RBAC guard: checks user role inside workspace
  │   │   └── ws-jwt.guard.ts             # Gateway guard validating WebSocket handshakes
  │   ├── interceptors/
  │   │   ├── logging.interceptor.ts      # Measures request-response execution latency
  │   │   └── transform.interceptor.ts    # Wraps payloads into uniform { data, success } format
  │   └── pipes/
  │       └── parse-uuid.pipe.ts          # Validates incoming param UUID formats
  ├── prisma/
  │   ├── prisma.module.ts                # @Global() module exporting PrismaService
  │   └── prisma.service.ts               # Database connection lifecycle management
  ├── modules/
  │   ├── auth/
  │   │   ├── dto/
  │   │   │   ├── login.dto.ts
  │   │   │   ├── signup.dto.ts
  │   │   │   └── verify-2fa.dto.ts
  │   │   ├── strategies/
  │   │   │   └── jwt.strategy.ts         # Passport JWT extraction and validation
  │   │   ├── auth.controller.ts          # /auth/signup, /auth/login, /auth/2fa/verify
  │   │   ├── auth.module.ts
  │   │   └── auth.service.ts             # Password hashing (argon2/bcrypt), JWT signing, TOTP generation
  │   ├── users/
  │   │   ├── dto/
  │   │   │   ├── update-profile.dto.ts
  │   │   │   └── change-password.dto.ts
  │   │   ├── users.controller.ts         # /users/me, /users/avatar
  │   │   ├── users.module.ts
  │   │   └── users.service.ts            # CRUD operations against User table
  │   ├── workspaces/
  │   │   ├── dto/
  │   │   │   ├── create-workspace.dto.ts
  │   │   │   └── update-workspace.dto.ts
  │   │   ├── workspaces.controller.ts    # /workspaces, /workspaces/:slug
  │   │   ├── workspaces.module.ts
  │   │   └── workspaces.service.ts       # Workspace CRUD, multi-tenant scoping
  │   ├── workspace-members/
  │   │   ├── dto/
  │   │   │   └── update-member-role.dto.ts
  │   │   ├── workspace-members.controller.ts # /workspaces/:id/members
  │   │   ├── workspace-members.module.ts
  │   │   └── workspace-members.service.ts    # Role promotions (Admin/Analyst/Viewer), removals
  │   ├── invitations/
  │   │   ├── dto/
  │   │   │   ├── send-invitation.dto.ts
  │   │   │   └── respond-invitation.dto.ts
  │   │   ├── invitations.controller.ts   # /invitations, /workspaces/:id/invites
  │   │   ├── invitations.module.ts
  │   │   └── invitations.service.ts      # Invitation state transitions (PENDING/ACCEPTED/REJECTED)
  │   ├── chat/
  │   │   ├── dto/
  │   │   │   ├── send-message.dto.ts
  │   │   │   └── create-channel.dto.ts
  │   │   ├── chat.gateway.ts             # WebSocket gateway: room joins, socket emission
  │   │   ├── chat.controller.ts          # HTTP fallback: message history pagination
  │   │   ├── chat.module.ts
  │   │   └── chat.service.ts             # Message persistence, DM room routing
  │   ├── friendships/
  │   │   ├── dto/
  │   │   │   └── friend-request.dto.ts
  │   │   ├── friendships.controller.ts   # /friends, /friends/requests
  │   │   ├── friendships.module.ts
  │   │   └── friendships.service.ts      # Friend requests outside workspace context
  │   └── notifications/
  │       ├── notifications.gateway.ts    # Real-time alert notifications over WebSocket
  │       ├── notifications.controller.ts # /notifications/unread, /notifications/:id/read
  │       ├── notifications.module.ts
  │       └── notifications.service.ts    # Triggers on workspace invites, alerts, and mentions
  ├── app.controller.ts                   # GET /api/v1/health endpoint
  ├── app.module.ts                       # Root module combining Config, Prisma, and features
  └── main.ts                             # NestJS application bootstrap & global pipes/filters
```

----

#

- 🏗️ PART 1: User Management & Authentication (Identity - Dev 1)
- 🏢 PART 2: Workspace & Multi-Tenancy (Workflows & RBAC - Dev 2)
- ⚡ PART 3: Real-Time Engine, Chat & Social (WebSockets - Dev 3 / Bader)

and the auther member comes with this idea for there parts:
the ingestion and the normalization happend in a space and the seim part they do it with  open source softwear with rest api or somthing like that. then send them to the nest js backand container then can push this to the database and can send them to the database container and i tell them we can take eveything (in the first 3 part in two containers backend and frontend and about the code of the ingestion and normalization in a micro servece and the part of the database of the logs in another mecrocervice i dont sure but i wil go deeply on that to we can do the right thing and good work and professionnel so we can defende about our project ou hna 3arfin 3lach.
now lets scal that and do full cahier des charge proffesionnel as md file for all things and featchers about this project (website).

The 3 first developer they have the same arch of development the code project?
am with you but i want to do the fulle correct mind map for that project from zero .but just on the backend part but that comes from the frontend and am will give the core features must have in web application .
- the user type our DNS: https://www.defendsoc.com/
- see out landing page see how we do that work of our dashboard, cards, text, iinteractiove slides, images ......
- see two btn (login  / register ) and must do that:
  - register:
    - fields: userName, email, pass, accept terms.
    - verify the email, check is real and work or fake image befor adding data to the database.
      - we verify them with send a sex digit to email of the user, and shot otp interface to print this code.
    - or can login with 42 or Google. direct  0pen authentication.
  - login:
    - fields: email, pass.
    - if thats user login the first time can login succuse witout 2FA. and we give them the access to can active or desactive the 2FA and when click to get them work we generate a 8 code digits and will show them in the interface, and at the same time when we create the 2fa code we creat the code backupt 3 version of 8 digits and can recovery there account  with one of that codes and each one used like fired not work again but he must work first. and then we send this codes (just of the bacup code) to the email of that user.
    - 2 endpoints:
      - forgite pass.
        - send a 6 digits to the email and can login.
        - can login with a recovery code 
      -  recovery account by one of the Recovery codes. 
        - in this case we must give them the ability to change the password again.
- when the user login success we take them to the profile setting he can:
  - update username, password, avatar, bio.
  - and have another interface for the workspaces and another for chat and an icon of the notification on the top right of the page.
    - workspace:
      - .....
    - chats:
      - ......
- now that user can have tree rules:
  - owner: can see a simple dashboard interactive parts and that viewer is the person who we can get from them the logs and check their device, server ...
  - soc admine the persone who generat the api of the linker between that device program or scripte or server i dont know but we descuse on it mnba3d ok. and can invite analysts or viewer to the workspace  and rbac and managment of the workspace, feature of the soc admine ....
  - the analyst: the persen whe can see the detaile of the logs alerts ... tahowa mn ba3d ou nhado lih dakchy li khaso
give everything i tell you about this project as a project preif in md file in proffessionnel mettode and more detaile.

---

lets do the mindmap with my style of texting and mind map a concept or a project.
now i want to do it for my ⚡ PART 3: Real-Time Engine, Chat & Social (WebSockets - Dev 3 / Bader). 
i want from the user is login to go through our website, i know everything about my project defendsoc,
now i want to do it for them a project brief and brain storming part 3, and that what i think about it; 
when
```sh
[ USER LOGS IN SUCCESSFULLY ] ──► (JWT Access Token Issued by Dev 1)
│
⚡ STEP 1: WSS HANDSHAKE & PRESENCE (The Bouncer)
  ├──► Open persistent Socket.IO connection (`wss://defendsoc.com/socket.io`)
  ├──► Pass JWT Token in handshake (`authorization: { token }`)
  ├──► Backend `WsJwtGuard` intercepts and decodes JWT to extract the `userId` before upgrading the connection
  ├──► Session Mapping: Map `userId` -> `Set<socketId>` in RAM (Handles multi-tab gracefully)
  └──► Status Broadcast: Mark User status as `ONLINE` (Green indicator sent to friends & team)
│
🏠 STEP 2: AUTOMATIC ROOM SUBSCRIPTIONS (The Traffic Router)
  ├──► Room A: Personal Notification Room (`user_${userId}`)
  │       └──► Listens for 1-on-1 notifications, friend requests, and workspace invites
  ├──► Room B: Workspace Telemetry Rooms (`workspace_${workspaceId}`)
  │       └──► Queries active Workspaces from DB -> Auto-joins live alert rooms for SIEM data
  └──► Room C: Active Channel Rooms (`channel_${channelId}`)
          └──► Auto-subscribes to default workspace public channels # (e.g., #general-ops, #incident-response)
│
💬 STEP 3: DUAL-CONTEXT CHAT & SOCIAL ENGINE
  ├──► OUTSIDE WORKSPACE (Global DMs & Friend Roster)
  │       ├── Status: `workspaceId = null`, `ChannelType.DIRECT`
  │       ├── Roster Check: Requires `Friendship` relation with status = `ACCEPTED`
  │       ├── Events: `send_message`, `typing_indicator` (`typing_start`, `typing_stop`
  │       └── Endpoints: HTTP endpoints for `POST /api/v1/friends/request` (creates `PENDING` status) and `POST /api/v1/friends/respond`
  │
  └XX► INSIDE WORKSPACE (Team Collaboration & Audit DMs)
          ├── Public Channels: `ChannelType.PUBLIC`, linked to a specific `workspaceId`
          ├── Workspace DMs: `ChannelType.DIRECT`, scoped to `workspaceId` (Private case discussion)
          ├── Security Gatekeeper: `ChatService` verifies active `WorkspaceMember` status before broadcasting any event
          └── Hard Eviction: If Dev 2's Admin guard disables or kicks a member, the socket is forced out of the room instantly (`socketsLeave`)
│
🔔 STEP 4: REAL-TIME NOTIFICATIONS & ALERTING (The Dispatcher)
  ├──► Handled via `notifications.gateway.ts` and `notifications.service.ts`
  ├──► Emits `alert.new` events dynamically over WebSockets
  ├──► Trigger A: Social Alerts (Pushes `FRIEND_REQUEST` to receiver's personal room)
  ├──► Trigger B: Tenant Alerts (Pushes `WORKSPACE_INVITE` to receiver)
  └──► Endpoints: REST endpoints for `/notifications/unread` and `/notifications/:id/read` for users logging in after being offline
│
💾 STEP 5: PERSISTENCE & REST HISTORY FALLBACK
  ├──► Live Messaging: `send_message` payload is saved to the PostgreSQL `Message` table before being broadcasted via `new_message`
  └──► REST Fallback: When a user scrolls up in the frontend, it hits `GET /api/v1/chat/channels/:id/messages` for paginated REST logs
```
Project Brief & Brainstorming for full our rest api and socket envets
```
┌──────────────────────────────────────────────┐
                                 │     [ FRONTEND / CLIENT HANDSHAKE ]          │
                                 │   wss://defendsoc.com/socket.io + JWT Token  │
                                 └──────────────────────┬───────────────────────┘
                                                        │
                                                        ▼
                                 ┌──────────────────────────────────────────────┐
                                 │         ⚡ STEP 1: WsJwtGuard                │
                                 │  • Intercepts Handshake & Decodes JWT│
                                 │  • Session: userId -> Set<socketId> (RAM)    │
                                 │  • Status Broadcast: USER_ONLINE             │
                                 └──────────────────────┬───────────────────────┘
                                                        │
                                                        ▼
                                 ┌──────────────────────────────────────────────┐
                                 │     🏠 STEP 2: AUTOMATIC ROOM ROUTER        │
                                 │  ├── Personal Room: user_${userId}           │
                                 │  ├── Workspace Rooms: workspace_${wsId}      │
                                 │  └── Channel Rooms: channel_${channelId}     │
                                 └──────────┬────────────────────────┬──────────┘
                                            │                        │
                    ┌───────────────────────┴──────┐          ┌──────┴──────────────────────┐
                    ▼                              ▼          ▼                             ▼
   ┌──────────────────────────────────┐  ┌───────────────────────────────┐  ┌───────────────────────────────┐
   │ 💬 CHAT: OUTSIDE WORKSPACE        │  │ 💬 CHAT: INSIDE WORKSPACE     │  │ 🔔 REAL-TIME DISPATCHER       │
   │ • Status: workspaceId = null     │  │ • Scope: workspaceId linked   │  │ • Room: user_${userId}        │
   │ • Type: ChannelType.DIRECT       │  │ • Gatekeeper: WorkspaceMember │  │ • Events: alert.new           │
   │ • Verification: Friendship ACCEPTED │  │ • Action: Instant Kick Evict  │  │ • Triggers: Friend Req, Invite│
   └────────────────┬─────────────────┘  └──────────────┬────────────────┘  └──────────────┬────────────────┘
                    │                                   │                                  │
                    └─────────────────┬─────────────────┘                                  │
                                      ▼                                                    ▼
   ┌──────────────────────────────────────────────────────────────────┐   ┌────────────────────────────────┐
   │              💾 STEP 5: PERSISTENCE & REST FALLBACK              │   │   REST API BACKUP & HISTORY    │
   │  • Live Event: send_message ──► DB Save ──► new_message Broadcast│   │  • GET /api/v1/chat/messages   │
   │  • Infinite Scroll: Paginated REST fallback logs                 │   │  • GET /api/v1/notifications   │
   └──────────────────────────────────────────────────────────────────┘   └────────────────────────────────┘
```∏
=======
**Project:** `ft_transcendence` (42 Network)

**Platform:** DefendSOC — Enterprise Security Operations Center (SOC) & Telemetry Dashboard

**Domain / Entry Point:** `https://www.defendsoc.com/`

**Deployment Target:** Docker Compose (Single-command deployment: `make up`)

In enterprise IT environments, firewalls control and filter network traffic, while Intrusion Detection Systems (IDS) act as security cameras detecting anomalous or malicious behavior. **DefendSOC** is a centralized, multi-tenant web platform designed as a **"Single Pane of Glass"** dashboard. It aggregates real-time security logs, system events, intrusion alerts, and collaborative operational tools for three distinct user roles: SOC Admins, Security Analysts, and Device Owners / Viewers.

Beyond security telemetry, DefendSOC features an integrated, real-time social and communication suite (direct messaging, workspace channels, presence detection, and notifications) powered by WebSockets, alongside an interactive landing page and secure authentication mechanisms.

---

### Scope and owners

- **Dev 1 — Identity:** registration, email OTP, login, 42/Google OAuth, JWT, 2FA and recovery codes, profile.
- **Dev 2 — Tenancy:** workspaces, membership, invitations, RBAC, API linker keys.
- **Dev 3 — Real-Time (Bader):** Socket.IO gateway, session/presence, room authorization, channels, DMs, friendships, notifications, alert delivery, history REST APIs.
- **Dev 4 — Telemetry:** ingest/ship firewall and IDS logs, authenticate collectors, normalize events.
- **Dev 5 — SIEM:** correlation, Wazuh integration, detections/alerts, query endpoints.

**Design choice:** Dev 1/2/3 modules run in a *single NestJS deployment*, with clear module boundaries. SIEM ingestion/correlation run as separately deployable Python processes. Do **not** force all raw high-volume logs through NestJS or duplicate SIEM data into the core Postgres database. Only share normalized alert references/summary payloads as needed by the UI and notification system.

**Trust boundary:** the alert integration must be authenticated; a public client cannot publish `alert.new` or impersonate the ingestion service.

```sh
DefendSOC/
├── apps/
│   ├── frontend/                           # React + Vite + Tailwind + Zustand
│   │   ├── public/
│   │   │   └── Shield.png
│   │   ├── src/
│   │   │   ├── main.tsx
│   │   │   ├── App.tsx
│   │   │   ├── index.css
│   │   │   ├── routes/
│   │   │   ├── layouts/
│   │   │   ├── pages/
│   │   │   ├── features/                   # auth/, workspaces/, chat/, alerts/ ...
│   │   │   ├── components/                 # shared UI only
│   │   │   ├── contexts/
│   │   │   ├── hooks/
│   │   │   └── lib/                        # axios instance, socket.io client
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   ├── backend-nest/                       # Auth, workspaces, chat, realtime
│   │   ├── src/
│   │   │   ├── common/
│   │   │   │   ├── constants/
│   │   │   │   │   ├── events.constant.ts          # WebSocket event strings ('chat.message', 'alert.new')
│   │   │   │   │   └── regex.constant.ts           # Slug and password validation regexes
│   │   │   │   ├── decorators/
│   │   │   │   │   ├── current-user.decorator.ts   # @CurrentUser() extracts authenticated User payload
│   │   │   │   │   ├── roles.decorator.ts          # @Roles(WorkspaceRole.ADMIN) sets RBAC metadata
│   │   │   │   │   └── public.decorator.ts         # @Public() bypasses global JWT guard
│   │   │   │   ├── filters/
│   │   │   │   │   ├── all-exceptions.filter.ts    # Centralized catch-all HTTP error logger
│   │   │   │   │   └── prisma-client-exception.filter.ts  # Maps Prisma P2002/P2025 to 409/404
│   │   │   │   ├── guards/
│   │   │   │   │   ├── jwt-auth.guard.ts           # Global guard validating Bearer JWT tokens
│   │   │   │   │   ├── workspace-roles.guard.ts    # RBAC guard: checks user role inside workspace
│   │   │   │   │   └── ws-jwt.guard.ts             # Gateway guard validating WebSocket handshakes
│   │   │   │   ├── interceptors/
│   │   │   │   │   ├── logging.interceptor.ts      # Measures request-response latency
│   │   │   │   │   └── transform.interceptor.ts    # Wraps payloads into { data, success }
│   │   │   │   └── pipes/
│   │   │   │       └── parse-uuid.pipe.ts          # Validates incoming param UUID formats
│   │   │   └── modules/
│   │   │   │   ├── auth/                           # ✅ signup, OTP, login, 2FA (TOTP), forgot/reset, logout, Google OAuth, internal/validate
│   │   │   │   ├── users/                          # ✅ me, profile, password, email change (OTP), search
│   │   │   │   ├── email/                          # ✅ nodemailer service  ⚠️ + open test endpoint
│   │   │   │   ├── workspaces/                     # ✅ CRUD, slug, authToken, download-script
│   │   │   │   ├── workspace-members/              # ✅ list / update / remove / checkMembership
│   │   │   │   ├── invitations/                    # ✅ create, list, cancel, accept, reject
│   │   │   │   ├── notifications/                  # 🟡 service+controller ✅ · gateway ❌ (empty)
│   │   │   │   ├── friendships/                    # ✅ request / respond / delete / list
│   │   │   │   └── chat/                           # 🟡 DM channels + gateway ✅ · workspace channels ❌
│   │   │   ├── app.controller.ts                   # GET /api/health
│   │   │   ├── app.module.ts                       # Root module: Config, Prisma, features
│   │   │   └── main.ts
│   │   ├── test/
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── backend-fastapi/                    # Python API
│   │   ├── app/
│   │   │   ├── main.py
│   │   │   ├── routers/
│   │   │   ├── services/
│   │   │   └── schemas/
│   │   ├── database/                       # db.py, models.py
│   │   ├── tests/
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   │
│   ├── backend-correlation/                # Correlation / detection engine
│   │   ├── app/
│   │   │   ├── main.py
│   │   │   ├── db.py
│   │   │   ├── models.py
│   │   │   ├── wazuh_middleware.py         # renamed from wazuh_midlware.py
│   │   │   └── rules/                      # correlation rules
│   │   ├── tests/
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   │
│   └── wazuh-manager/
│       ├── config/etc/
│       │   ├── ossec.conf
│       │   └── rules/
│       └── Dockerfile
│
├── packages/
│   ├── database-nest/                      #Prisma schema + 18 migrations + seeds (BaderSeeding ✅, IkramSeeding ⚠️ stale)
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seeds/
│   │   │       ├── index.ts
│   │   │       ├── users.seed.ts
│   │   │       └── alerts.seed.ts
│   │   └── package.json
│   └── database-fast/             # models.py · db.py  (+ dead prisma-style scripts in root package.json)
│
├── data/
│   └── wazuh/
│       └── input/                          # runtime data (gitignored, keep .gitkeep)
│
├── infra/
│   ├── docker-compose.yml
│   ├── docker-compose.dev.yml
│   └── nginx/
│
├── docs/                                   # architecture, API docs, runbooks
├── scripts/                                # setup, seed, backup helpers
├── .github/workflows/
├── .env.example
├── .gitignore
├── package.json                            # root: workspaces + scripts only
├── pnpm-workspace.yaml                     # apps/*, packages/*
└── README.md
```
 
## 1. Big picture (3 planes)

```text
                       https://www.defendsoc.com  (nginx :443, self-signed)
                                      │
        ┌─────────────────────────────┼──────────────────────────────┐
        │ /                           │ /api/v1/*  + /socket.io      │ /api/v1/workspace/*
        ▼                             ▼                              ▼
  ┌────────────┐              ┌───────────────┐              ┌────────────────┐
  │  frontend  │              │ backend-nest  │◀──validate──▶│ backend-fastapi│
  │ React/Vite │              │ :3166         │  (internal)  │ :8000 (logs,   │
  └────────────┘              │ auth·users·   │──auth-token─▶│ alerts read)   │
                              │ workspaces·   │              └───────┬────────┘
   PLANE A (core)             │ chat·friends· │                      │
                              │ notifications │              PLANE B │ (SIEM)
                              └──────┬────────┘                      ▼
                                     ▼                       ┌────────────────┐
                              ┌─────────────┐                │ database-fastapi│ DB2
                              │ database-nest│ DB1           │ auth_tokens,    │
                              │ (Prisma)     │               │ logs, alerts    │
                              └─────────────┘                └───────▲────────┘
                                                                     │ writes
   PLANE C (collection)                                    ┌─────────┴────────┐
   client machine ──Wazuh agent (label auth_token)──▶ wazuh-manager ──▶ backend-correlation
                                  alerts.json / archives.json (shared volumes)   (tails files)
```
**Rules that stay true (keep them for the defense):**
1. DB1 (Nest/Prisma) and DB2 (Python/SQLModel) are separate. They link only through the workspace `authToken`.
2. The Python side never mints JWTs. It asks Nest "is this cookie a member of this workspace?".
3. Wazuh never talks to users. Everything user-facing goes through nginx.

---

## 3. User journey (frontend → backend)

### Phase A — Public entry `https://www.defendsoc.com/`
- Landing page: feature cards, dashboard preview, **Login / Register** buttons. Frontend 🟡 (placeholder).

### 2 Part 1: Identity & User Authentication (Dev 1 Workload)

#### A. User Registration & Email OTP Verification

* **Form Fields:** `username`, `email`, `password`, `acceptTerms`.

* **Pre-Validation:** Regex checks for password complexity and valid email formats; duplicate checks for username/email.

* **OTP Verification Flow:**

  1. Data is not fully committed to active status until email validity is proven.

  2. System dispatches a 6-digit One-Time Password (OTP) to the specified user email.

  3. User is directed to an OTP interface to input the code within an expiration window.

#### B. Direct OAuth2 Integration

* Native zero-password login via **42 Intra OAuth2** (`/api/v1/auth/oauth/42`) and **Google OAuth2** (`/api/v1/auth/oauth/google`).

#### C. Login & Multi-Factor Authentication (2FA)

* **Primary Auth:** Fields: `email`, `password`.

* **Initial Login State:** New accounts log in directly without mandatory 2FA.

* **2FA Activation (Settings):**

  * User can toggle 2FA on/off inside their account profile.

  * Enabling 2FA generates an **8-digit TOTP secret** and displays a QR code / numeric key.

  * Simultaneously generates **3 single-use 8-digit Backup Recovery Codes**.

  * The 3 backup codes are emailed directly to the user for off-platform recovery.

* **Account Recovery Flow:**

  * If a user loses their 2FA device, they can invoke the `/auth/recover-2fa` endpoint using one of their 8-digit backup codes.

  * Using a backup code consumes ("burns") it permanently.

  * Upon successful recovery login, the user is required to reset their password immediately.

#### D. Password Management & Self-Service Recovery

* **Forgot Password Endpoint:** Dispatches a 6-digit password reset OTP to the registered email address.

* **Profile Management Settings:**

  * Update `username`, `bio`, and `avatarUrl`.

  * Update `password` (requires current password verification).


### Phase C — Authenticated shell
- `GlobalLayout` (sidebar: Workspaces, Direct messages, Account, Logout · topbar: user search, 🔔, profile dropdown) ✅ UI.
- Session: `GET /users/me` on app start (`AuthProvider`). Logout revokes `jti` and clears cookie ✅.
- Profile: username, bio, avatar, password, email (OTP-verified change) — backend ✅, pages 🟡.

### Phase D — Workspaces & RBAC (Part 2, Dev 2)
- Create workspace → creator becomes **OWNER**; slug = `name-<hex>`; `authToken` generated; token pushed to FastAPI (`POST /api/internal/auth-token`).
- Frontend routes use **slug** (`/my-workspace/:workspaceSlug`); backend guards use **UUID id**. A slug→id resolution step is needed (this is what `WorkspaceContext` should do).

| Action | OWNER | SOC_ADMIN | ANALYST |
|---|:-:|:-:|:-:|
| See workspace / members / logs / alerts | ✅ | ✅ | ✅ (members: ACTIVE only) |
| Rename / delete workspace | ✅ | ❌ | ❌ |
| Download agent script (`authToken`) | ✅ | ❌ | ❌ |
| Invite SOC_ADMIN | ✅ (max 1 active or pending) | ❌ | ❌ |
| Invite ANALYST | ✅ | ✅ | ❌ |
| Change member **role** | ✅ (never to OWNER) | ❌ | ❌ |
| Disable / enable / remove member | ✅ | only ANALYSTs | ❌ |
| View / cancel pending invitations | ✅ | ✅ (ANALYST ones only for cancel) | ❌ |

- Invitation flow: `POST /workspaces/:id/invitations` → notification `WORKSPACE_INVITE` → invitee `GET /users/me/invitations` → `POST /invitations/:id/accept|reject` → notifies the sender (`WORKSPACE_INVITE_RESPONSE`).
- DB guarantees: one OWNER per workspace, one active SOC_ADMIN, one pending SOC_ADMIN invite (partial unique indexes).

### Phase E — Real-time, chat, social (Part 3, Dev 3)
- Socket.IO namespace **`/chat`**, handshake auth, personal room `user_<id>`, one room `channel_<id>` per channel membership.
- Events: `send_message` → `message.sent` · `typing.start` → `typing_indicator` · `online_users_list` · `presence.update` · `new.notification` · `new.error`.
- Friends (global, outside workspaces): `POST /friends/friend-request-send` · `…-respond` (ACCEPTED creates the DIRECT channel + joins both sockets live) · `…-delete/:id` · `GET /friends/requests[/status]`.
- DM history: `GET /chat/dm-chat-channel?targetId=` (returns channel + last 10 messages).
- Notifications: `GET /notifications/unread` · `PATCH /notifications/:id/read`.
- **Not built yet:** workspace channels (`#general-ops`, `#incident-response`), workspace rooms (`workspace_<id>`), live SIEM alert push, `SocIncident` workflow (claim / investigate).
 ##### 4 Part 3: Real-Time Engine, Chat & Social Suite (Dev 3 Workload — Bader)

The real-time layer operates over WebSockets (`/chat` namespace) using Socket.IO with strict room naming conventions.

#### A. Socket Room Naming Standard

* **Personal Notification Rooms:** `user_${userId}`

* **Channel Rooms:** `channel_${channelId}`

* **Workspace Telemetry Rooms:** `workspace_${workspaceId}`

#### B. Direct Messaging (DMs) & Workspace Channels

* **1-on-1 DMs:** Automatically provisions a `DIRECT` type channel upon accepted external friendship.

* **Public Workspace Channels:** Workspace members can communicate in `#general-ops` or targeted incident channels.

* **Dynamic Mid-Session Joining:** When a friend request is accepted online, both sockets dynamically join `channel_${channelId}` without requiring a page refresh via `@OnEvent(WS_EVENTS.CHANNEL_DYNAMIC_JOIN)`.

#### C. Real-Time Features

* **Presence Engine:** Tracks multi-tab socket connections (`activeSessions` RAM Map). Emits `PRESENCE_UPDATE` (`online`/`offline`) to workspace colleagues and global roster friends.

* **Typing Indicators (`typing_start`):** Emits bouncing dots to room members (`client.to(channelRoom).emit('typing_indicator')`), omitting the sender.

* **Notification Persistence Architecture:** Dual-listener Pub/Sub model. `ChatGateway` pushes live Socket.IO events to online users, while `NotificationsService` persists unread alerts to PostgreSQL so offline users receive them upon logging back in (`GET /api/v1/notifications/unread`).

---

## 4. Data flows (corrected)

### Flow 1 — Workspace created → SIEM learns the token (Nest → FastAPI)
`WorkspacesService.create` → DB transaction → `POST {BACKEND_FASTAPI_URL}/api/internal/auth-token { authToken }` → FastAPI inserts into `auth_tokens`. Delete does the reverse (`DELETE`, cascades logs/alerts).

### Flow 2 — Logs arrive (client → Wazuh → DB2)
1. OWNER downloads `defendsoc-agent.sh` (token injected from `templates/script.sh`).
2. Script installs the Wazuh agent with label `auth_token`.
3. Agent → wazuh-manager (host ports 1517/1518, not Wazuh defaults).
4. Manager writes `alerts.json` / `archives.json` (shared volumes).
5. `backend-correlation` tails both files, reads the label, finds `auth_tokens` row, **strips the token**, stores into `logs` / `alerts`.

### Flow 3 — Analyst opens Logs / Alerts (React → FastAPI)
React `GET /api/v1/workspace/logs?…` → nginx → FastAPI `require_workspace_access` → `POST NEST/internal/validate { access_token, workspace_slug }` → Nest verifies JWT + membership (ACTIVE) → returns `{ role, authToken }` → FastAPI filters DB2 by that token.

### Flow 4 — Alert → live notification (planned, ❌)
Correlation/FastAPI detects → `POST /api/v1/internal/alerts` on Nest (secret header) → save `SocIncident` → emit `alert.new` to `workspace_<id>`.

---

## 5. Data model cheat-sheet

---

## 6. Ports & env map (currently inconsistent)


---

## 7. Gaps & bugs found while checking the repo (ordered by defense risk)

**Security — fix first**
1. ⚠️ `POST /api/v1/email/test` is **unauthenticated** and sends mail through your SMTP. Remove it or guard it.
2. ⚠️ WS dev bypass (`x-mock-user-id`) is active whenever `NODE_ENV !== 'production'`, and compose never sets `NODE_ENV`. Anyone can open a socket as any user id. Also gateway CORS is `origin: '*'`.
3. ⚠️ `JWT_SECRET` is passed to `backend-fastapi` and `backend-correlation` in compose. They don't need it (validation goes through Nest). Remove it.
4. ⚠️ `InternalAuthController` (`/internal/validate`) ignores the internal secret; FastAPI sends `Authorization: Bearer <secret>` and Nest never checks it. Add a guard, and don't expose `/api/v1/internal/*` through nginx.
5. ⚠️ `.env.example` contains what looks like a real `JWT_SECRET` and DB passwords. Replace with placeholders and rotate.
6. `GET /users` returns every user's email to any logged-in user. Limit it to the search endpoint (id, username, avatar).

**Broken integrations (nothing will work in Docker until fixed)**
7. ⚠️ Nest → FastAPI auth: Nest sends header `X-Internal-Secret`, FastAPI expects `Authorization: Bearer`. And compose never sets `BACKEND_FASTAPI_URL` for `backend-nest`, so it falls back to `localhost:8000` inside the container.
8. ⚠️ FastAPI → Nest validate: FastAPI calls `/api/internal/validate`, but Nest's real path is `/api/v1/internal/validate` (global prefix).
9. ⚠️ WS auth: `ChatModule` uses `JwtModule.register({})` with **no secret**, and the middleware reads `Authorization: Bearer`, while the app uses an httpOnly cookie. Real sockets will always be rejected. Read the cookie from `handshake.headers.cookie` and give the module the same secret as `AuthModule`.
10. ⚠️ Correlation reads `/wazuh-logs/archives/archives.json` but compose only mounts the **alerts** volume there. The archives volume is not mounted into the correlation container, so it silently stores nothing.
11. ⚠️ Compose mounts `./wazuh/config/etc/...` but the files live in `apps/wazuh-manager/config/etc/...`. Also `./data/wazuh/input` is mounted in correlation, not in wazuh-manager, so `events.json` is never seen by Wazuh.
12. ⚠️ `templates/script.sh` (used by `generatePersonalizedScript`) isn't in the repo.
13. ⚠️ nginx `/api/v1/correlation/health` is POST-only but FastAPI exposes `GET /health`.
14. Workspace create: if the FastAPI call fails *after* the DB commit, the workspace exists without a token (500 to user). Add a retry or compensation step.

**2FA / auth logic**
15. ⚠️ Backup codes are generated with **6 digits**, but `verifySecondFactor` treats only **8-digit** input as a backup code, and `VerifyLogin2faDto` only accepts `^\d{6}$`. So backup codes can never be used at login. Fix: generate 8 digits, accept `^(\d{6}|\d{8})$`.
16. 42 Intra OAuth, backup-code email, backup-code recovery endpoint, avatar upload validation: not implemented.

**Notifications**
17. ⚠️ Double persistence: `FriendshipsService` creates the notification in a transaction **and** emits `NOTIFICATION_DISPATCH`, which `NotificationsService` persists again (duplicates). Then it re-emits `NEW_NOTIFICATION` on the event bus, which nobody listens to (the live push is done by `ChatGateway` on the first event). Choose one path: persist once, then emit to the socket.
18. Invitation notifications are persisted but never pushed live.

**Frontend**
19. `WorkspaceSidebar` has a hard-coded name ("Atlas Bank SOC"), the topbar role is hard-coded "Role", `useWorkspaceRole` and `WorkspaceContext` are empty.
20. `vite.config.ts`: `envDir: '../../.env'` should be a directory (`'../../'`).
21. `zustand` and `axios` are installed but unused (you use `fetch` + context). Either use them or remove them.

**Repo hygiene**
22. `IkramSeeding.ts` is stale (uses role `ADMIN`/`VIEWER`, wrong client import, no `authToken`). `BaderSeeding.ts` is the one that works.
23. Root `package.json` has `db:*-fastapi` scripts for a Python package that has no such scripts.
24. `README`, `Cahier des Charges.md` and `pull_request_template.md` still describe VIEWER, API keys, and 8-digit 2FA. Update them to this document.
25. Many empty stub files (`regex.constant`, `public.decorator`, interceptors, parse-uuid pipe, notifications.gateway, most `components/ui/*`). Either fill or delete before evaluation.

---

## 9. Defense talking points (why this architecture)
- **Two databases, one link (`authToken`)** → tenants are isolated and the SIEM keeps ingesting even if Nest restarts.
- **Python never signs tokens** → a bug in the SIEM side can't forge admin sessions.
- **Cookie JWT + revocation table** → logout is real (token is rejected before expiry), and JS can't read the token.
- **Wazuh instead of a custom ingester** → proven decoders/rules; we only build correlation + UI.
- **Single entry point (nginx, HTTPS)** → one origin for cookies, no CORS issues in production.
>>>>>>> Stashed changes
