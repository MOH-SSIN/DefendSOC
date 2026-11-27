# DefendSOC — Master Specifications & System Architecture Brief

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

---

### 2. ⚡ `ft_transcendence` — Part 3: Real-Time Engine, Chat & Social (WebSockets / Bader)
* **Goal:** A3raf ach khddam ou ach ba9i f l-party dyalek.
* **Milestone 1: Code Audit & Socket Architecture Check**
  * Audit l-WebSocket Gateway (NestJS / Fastify / Django Channels): check JWT authentication f l-handshake.
  * Check l-Presence System (Online / Offline / In-Game status broadcasting).
* **Milestone 2: Real-Time Chat & Social Modules**
  * **Channels:** Public / Private / DM messaging via WebSockets.
  * **Social Actions:** Block user, mute/ban f channel, invite user to game directly from chat.
  * **Data Persistence:** Store chat logs & friend relationships f PostgreSQL/Prisma.
* **Milestone 3: Real-Time Game State Sync & Matchmaking**
  * Real-time game engine synchronization (60 FPS paddle/ball coordinates transmission via Sockets).
  * Room management & Matchmaking queue integration.

---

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
