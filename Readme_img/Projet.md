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
- **Dev 3 — Real-Time (Bader):** Socket.IO gateway, session/presence, room authorization, channels, DMs, friendships, notifications, alert-delivery integration (planned), and history REST APIs.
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
│   │   │   ├── features/                   # auth/, global/dm/, global/notifications/, workspace/soc-chat/, alerts ...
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
│   │   │   │   │   ├── events.constant.ts          # Socket events (send_message, new_message, notification.new, presence.update; alert.new is not enabled)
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
│   │   │   │   ├── notifications/                  # Persistence + REST; live push bridged by ChatGateway (notifications.gateway.ts is empty)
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

### Phase E — Real-time, chat, social (Part 3, Dev 3 — Bader)

#### E.1 Scope and ownership

Part 3 owns the NestJS Socket.IO real-time layer and the connected social/chat workflows: authenticated socket sessions, presence, channel-room authorization, direct messages, friend requests, notification delivery, and REST history APIs. It does not own raw telemetry ingestion or SIEM correlation; those remain separate Python services.

#### E.2 Runtime architecture

- NestJS <code>ChatGateway</code> serves the Socket.IO namespace **<code>/chat</code>** through the shared <code>/socket.io</code> path.
- The frontend connects same-origin with credentials. The gateway JWT middleware accepts the <code>access_token</code> cookie, a Socket.IO <code>auth.token</code>, or a Bearer authorization header, then attaches the authenticated user ID to the socket.
- Each process tracks active tabs in an in-memory <code>Map&lt;userId, Set&lt;socketId&gt;&gt;</code>. The first tab marks a user online; the last disconnect marks them offline.
- On connect, each socket joins <code>user_{userId}</code>, the user's <code>workspace_{workspaceId}</code> rooms, and <code>channel_{channelId}</code> rooms for its channel memberships.
- <code>workspace_{workspaceId}</code> currently supports room membership and presence broadcasts. On the first tab connection and final tab disconnection, the gateway sends <code>presence.update</code> to workspace rooms and accepted friends' personal rooms. The SIEM alert stream is not connected to it yet.

| Room | Purpose | Join behavior |
|---|---|---|
| <code>user_{userId}</code> | Personal notification, roster, and DM-ping delivery across all open tabs | Joined automatically after authentication |
| <code>channel_{channelId}</code> | Live messages and typing state for a conversation | Joined from persisted membership on connect, or after an authorized join request |
| <code>workspace_{workspaceId}</code> | Workspace-level presence audience | Joined from workspace membership on connect |

#### E.3 Friendship REST API

All routes below use the <code>/api/v1</code> prefix and require <code>JwtAuthGuard</code>. The caller identity comes from the authenticated JWT, not from a client-supplied user ID.

| Method and path | Purpose |
|---|---|
| <code>GET /friends</code> | List accepted friends |
| <code>GET /friends/requests</code> | List inbound and outbound pending requests |
| <code>GET /friends/requests/status?status=PENDING or ACCEPTED</code> | Compatibility filter for pending requests or accepted friends |
| <code>POST /friends/requests</code> | Send a friend request |
| <code>POST /friends/friend-request-send</code> | Alias for sending a friend request |
| <code>POST /friends/friend-request-respond</code> | Accept or reject a request |
| <code>PATCH /friends/requests/respond</code> | Alias for responding |
| <code>DELETE /friends/:friendshipId</code> | Cancel a sent pending request or remove an accepted friend |
| <code>POST /friends/friend-request-delete/:friendshipId</code> | Alias for cancel/remove |

A request stores the sender, receiver, pending status, and timestamps. The endpoint accepts an optional message (maximum 250 characters) and uses it as the recipient notification text; the current service does not copy it into <code>Friendship.message</code>. The database prevents duplicate directed sender/receiver pairs. The service rejects self-requests and duplicate or conflicting requests. Only the original sender may cancel a pending request; either participant may remove an accepted friendship.

#### E.4 Chat and history REST API

All routes require authentication.

| Method and path | Purpose |
|---|---|
| <code>GET /chat/dm-chat-channel?targetId=&lt;uuid&gt;&amp;workspaceId=&lt;optional-uuid&gt;</code> | Resolve or create a direct channel and return its latest 30 messages |
| <code>GET /chat/channels/:channelId/messages?limit=30&amp;cursor=&lt;messageId&gt;</code> | Return authorized, cursor-paginated history; limit is clamped to 1–100 |

Global DMs require an accepted friendship. If <code>workspaceId</code> is supplied, both participants must be active members of that workspace. Message history and sends re-check channel membership; global DM access also re-checks the accepted friendship. Messages are persisted in PostgreSQL before being broadcast.

#### E.5 Socket.IO event contract

| Direction | Event | Purpose |
|---|---|---|
| Client → server | <code>get_online_users</code> | Request online status for a list of user IDs |
| Client → server | <code>join_dm</code>, <code>join_channel</code> | Join a channel after membership verification |
| Client → server | <code>leave_channel</code> | Leave a channel room |
| Client → server | <code>send_message</code> | Persist and broadcast a channel message |
| Client → server | <code>typing_start</code>, <code>typing_stop</code> | Publish typing state to other sockets in the room |
| Server → client | <code>online_users_list</code>, <code>presence.update</code> | Return roster status and online/offline transitions |
| Server → client | <code>new_message</code>, <code>message.sent</code> | Deliver persisted chat messages to channel-room sockets |
| Server → client | <code>dm.incoming</code> | Send a lightweight DM ping to the recipient's personal room |
| Server → client | <code>typing_indicator</code> | Update typing UI for the other room members |
| Server → client | <code>notification.new</code>, <code>notification.removed</code> | Add or remove a live notification |
| Server → client | <code>friendship.changed</code>, <code>friendship.removed</code> | Refresh roster, pending requests, or active DM state |
| Server → client | <code>new.error</code> | Return a chat authorization or send failure |

The client join/send handlers validate DTOs. Joining and sending verify persisted channel membership. Typing is broadcast only when the sending socket is already in the channel room. The event names above reflect the current constants; older draft names such as <code>typing.start</code> and <code>new.notification</code> should use <code>typing_start</code> and <code>notification.new</code>. The server error event is <code>new.error</code>.

#### E.6 EventEmitter2 → Socket.IO bridge

Domain services emit internal Nest events. <code>ChatGateway</code> listens and translates them into Socket.IO room actions:

| Internal event | Producer and gateway action | Client-visible result |
|---|---|---|
| <code>notification.created</code> | Friendship flows or <code>NotificationsService</code> emit a saved notification; gateway targets <code>user_{targetUserId}</code> | <code>notification.new</code> |
| <code>notification.removed</code> | Cancelling a pending request removes the invite from the recipient's personal room | <code>notification.removed</code> |
| <code>friendship.changed</code> | Request sent, accepted, or rejected; gateway emits to both users' personal rooms | <code>friendship.changed</code>; frontend dispatches <code>defendsoc:friends-updated</code> |
| <code>friendship.removed</code> | Pending request cancelled or accepted friend removed; gateway evicts sockets from the deleted DM room when a channel ID exists, then emits to both users | <code>friendship.removed</code>; frontend refreshes the roster and DM view |
| <code>channel.created</code> | After request acceptance, <code>FriendshipsService</code> emits the DM channel ID and both member IDs; gateway joins every currently connected tab in each <code>user_{userId}</code> room to <code>channel_{channelId}</code> | No separate client event; both users can chat without reconnecting |
| <code>notification.dispatch</code> | <code>ChatService</code> requests a persisted DM notification; <code>NotificationsService</code> writes it and then emits <code>notification.created</code> | <code>notification.new</code> after persistence |

The accepted-friend workflow uses the internal <code>channel.created</code> event for dynamic room joins; it does not use a <code>WS_EVENTS.CHANNEL_DYNAMIC_JOIN</code> event.

#### E.7 Friendship acceptance and removal flows

**Accept:** the authenticated receiver accepts a pending request → one database transaction changes friendship status, finds or creates the global <code>DIRECT</code> channel with both members, updates the incoming request notification, and stores the sender's acceptance notification → <code>channel.created</code> joins all connected tabs to the DM room → <code>notification.created</code> pushes the saved notification → <code>friendship.changed</code> refreshes both users' rosters.

**Reject:** the authenticated receiver rejects a pending request → the service deletes the pending friendship row, marks the incoming request notification read, creates a decline notification for the sender, and emits <code>notification.created</code> plus <code>friendship.changed</code>. A rejected friendship row is not retained.

**Cancel/remove:** the authenticated participant deletes the relationship → the transaction deletes the friendship; for a pending request it also deletes the recipient's request notification, while for an accepted friendship it deletes the global direct channel and its dependent messages → the gateway emits <code>notification.removed</code> for a cancelled request and <code>friendship.removed</code> to both users; active sockets are removed from the deleted channel room.

#### E.8 Notification persistence and frontend behavior

- Friendship request and acceptance notifications are persisted by <code>FriendshipsService</code> in the same transaction as the related state change, then pushed through <code>notification.created</code>.
- DM notifications use <code>notification.dispatch</code>; <code>NotificationsService</code> persists the record before emitting <code>notification.created</code>.
- <code>GET /api/v1/notifications/unread</code> hydrates up to 50 unread items; <code>PATCH /api/v1/notifications/:id/read</code> marks one item read. Both are authenticated.
- <code>NotificationsService</code> has a mark-all method, but there is no controller route for it at present.
- The notification module has no active notification gateway; live pushes are handled by <code>ChatGateway</code> through EventEmitter2 listeners.
- The frontend <code>SocketContext</code> listens for notification, friendship, presence, online-list, and DM-incoming events. It updates the bell/unread count, online roster, and dispatches <code>defendsoc:friends-updated</code> for the Friends/DM page to refresh.

#### E.9 Data model and source map

Part 3 uses the core Prisma/PostgreSQL models <code>Friendship</code>, <code>Channel</code>, <code>ChannelMember</code>, <code>Message</code>, and <code>Notification</code>, with <code>FriendshipStatus</code> and <code>ChannelType</code> enums. <code>ChannelMember</code> stores membership and mute/ban flags; current send authorization checks <code>isMuted</code>.

- **NestJS:** <code>apps/backend-nest/src/modules/chat/</code> (<code>ChatGateway</code>, <code>ChatService</code>, <code>ChatController</code>, DTOs)
- **NestJS:** <code>apps/backend-nest/src/modules/friendships/</code> (REST controller, friendship lifecycle, DTOs)
- **NestJS:** <code>apps/backend-nest/src/modules/notifications/</code> (persistence service and REST controller; live push is bridged by <code>ChatGateway</code>)
- **Socket contract and auth:** <code>apps/backend-nest/src/common/constants/events.constant.ts</code>, <code>apps/backend-nest/src/common/guards/ws-jwt.guard.ts</code>
- **Frontend socket state:** <code>apps/frontend/src/contexts/SocketContext.tsx</code>, <code>apps/frontend/src/lib/socket.ts</code>
- **Frontend Friends/DM:** <code>apps/frontend/src/features/global/dm/</code>
- **Frontend notifications:** <code>apps/frontend/src/features/global/notifications/</code>
- **Database schema and migrations:** <code>packages/database-nest/prisma/</code>

#### E.10 Current implementation gaps and boundaries

- Public or private workspace-channel creation, listing, and administration are not exposed as a completed workflow. The current REST/controller flow resolves direct-message channels; generic channel rooms do not by themselves implement <code>#general-ops</code> or incident channels.
- The authenticated SIEM-to-Nest alert ingestion endpoint and live <code>alert.new</code> delivery are not wired. <code>ALERT_NEW</code> is commented out in the event constants, and the trust-boundary requirement remains open.
- <code>ChannelMember.isBanned</code> is present in the schema, but a ban-management flow and send-time ban check are not implemented. Mute state is checked when sending, but no Part 3 API for managing it is exposed.
- Presence state is process-local memory; it is not shared between multiple NestJS replicas or persisted.
- Game-state synchronization and matchmaking are not part of DefendSOC Part 3.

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
- Flow 1: User A Sends a Friend Request to User B
  ![alt text](addFriendPipeline.png)

- User B Responds to Friend Request (Accept or Reject)
  ![alt text](respondToFriend.png)

- Flow 3: Cancel Outbound Request or Remove Accepted Friend
  ![alt text](cancelOrRemove.png)

- Flow 3: Cancel Outbound Request or Remove Accepted Friend
  ![alt text](cancelOrRemove.png)

---

## 6. Ports & environment map (current Compose wiring)

### 6.1 Ports and network entry points

| Service | Container port(s) | Host mapping / exposure | Purpose and status |
|---|---:|---|---|
| Nginx gateway | 80/tcp, 443/tcp | 80:80, 443:443 | Public entry point; port 80 redirects to HTTPS on 443 |
| Frontend container | 80/tcp | Internal Compose network only | Production static React site behind Nginx |
| Frontend Vite dev server | 5173/tcp | Host development only | Vite proxy targets Nest on 3166 and FastAPI workspace routes on 8000 |
| NestJS backend | 3166/tcp | Internal Compose network only | Nginx proxies REST and Socket.IO traffic here; Dockerfile exposes 3166 |
| database-nest | 5432/tcp | Host PG1_PORT to container 5432; example uses 5432 | Core users, workspaces, friendships, chat, and notifications database |
| FastAPI analytics API | 8000/tcp | 8000:8000 | SIEM workspace API; also published directly on the host |
| database-fastapi | 5432/tcp | Host PG2_PORT to container 5432; example uses 5433 | Logs, alerts, and ingestion-token database |
| Correlation reader/API | 8001/tcp | Compose-internal expose only | Nginx proxies the correlation ingestion route here; not published on the host |
| Wazuh manager agent traffic | 1514/tcp+udp, 1515/tcp, 514/udp | 1517 to 1514/tcp+udp; 1518 to 1515/tcp; 5514 to 514/udp | Agent connection, enrollment, and syslog ingress |
| Wazuh manager API | 55000/tcp | Dockerfile EXPOSE only; no Compose host mapping | Not published by the current Compose file |
| Wazuh indexer | 9200–9299/tcp, transport 9300–9399/tcp | Not active | Indexer service block is commented out in Compose |
| Wazuh dashboard | 5601/tcp | Not active | Dashboard service block is commented out in Compose |

In the Compose deployment, browsers enter through Nginx at HTTPS port 443. Nginx sends <code>/api/v1/</code> to Nest, <code>/api/v1/workspace/</code> to FastAPI, <code>/socket.io/</code> to Nest, and the frontend paths to the static frontend container. Socket.IO uses the <code>/chat</code> namespace over the <code>/socket.io</code> transport path.

For host development, Vite listens on port 5173 and its proxy uses localhost ports 3166 (Nest) and 8000 (FastAPI). These host-development addresses differ from Compose DNS names.

**Port caveats:** Compose defaults both PostgreSQL host ports to 5432 if PG1_PORT or PG2_PORT is unset. The example environment assigns 5432 to PG1 and 5433 to PG2. FastAPI is directly published as <code>8000:8000</code>; correlation is only exposed inside the Compose network. SMTP port 587 is an outbound mail connection, not an application listener.

### 6.2 Environment variable map

Secret values are intentionally omitted. Use the root <code>.env.example</code> as the variable-name inventory and keep actual credentials in the local <code>.env</code> file.

| Area | Variables | Use and current wiring |
|---|---|---|
| Nest database | <code>UPG_1</code>, <code>PG1_PASS</code>, <code>PG1_DB</code>, <code>PG1_PORT</code>, <code>DATABASE_NESTJS_URL</code> | Compose creates PostgreSQL credentials and builds the Nest container's <code>DATABASE_URL</code> using <code>database-nest:5432</code>. The sample <code>DATABASE_NESTJS_URL</code> is for host-side tools and uses localhost. |
| SIEM database | <code>UPG_2</code>, <code>PG2_PASS</code>, <code>PG2_DB</code>, <code>PG2_PORT</code>, <code>DATABASE_FASTAPI_URL</code> | Compose builds the API and correlation <code>DATABASE_URL</code> values using <code>database-fastapi:5432</code>. The sample host-side DSN uses localhost. |
| Core Nest runtime | <code>DATABASE_URL</code>, <code>JWT_SECRET</code>, <code>INTERNAL_WEBHOOK_SECRET</code>, <code>BACKEND_NEST_PORT</code>, <code>BACKEND_FASTAPI_URL</code>, <code>VITE_FRONTEND_URL</code>, <code>NODE_ENV</code> | Nest uses <code>DATABASE_URL</code>, the JWT secret, the webhook secret, and <code>BACKEND_FASTAPI_URL</code> for workspace-token registration. The Nest port defaults to 3166. <code>NODE_ENV</code> controls secure-cookie behavior; Nest CORS uses <code>VITE_FRONTEND_URL</code>. |
| FastAPI runtime | <code>DATABASE_URL</code>, <code>NESTJS_BACKEND_URL</code>, <code>INTERNAL_API_SECRET</code>, <code>DEV_MODE</code>, <code>DEV_TOKEN_HASH</code>, <code>AUTH_CACHE_TTL</code>, <code>AUTH_CACHE_MAX_SIZE</code>, <code>CORS_ORIGINS</code> | FastAPI uses the service URL and internal bearer secret to validate workspace access through Nest. Compose maps <code>INTERNAL_WEBHOOK_SECRET</code> to <code>INTERNAL_API_SECRET</code>. Cache/CORS values have code defaults unless explicitly supplied. |
| Correlation reader | <code>DATABASE_URL</code>, <code>ARCHIVES_FILE</code>, <code>ALERTS_FILE</code> | Database URL is set in Compose. File variables are optional and default to the mounted <code>/wazuh-logs/archives/archives.json</code> and <code>/wazuh-logs/alerts/alerts.json</code> paths. |
| Frontend and host development | <code>FRONTEND_REACT_PORT</code>, <code>VITE_FRONTEND_URL</code>, <code>FRONTEND_REACT_WS_URL</code>, <code>NESTJS_BACKEND_URL</code>, <code>BACKEND_NEST_WS_URL</code>, <code>BACKEND_NEST_PORT</code>, <code>BACKEND_FASTAPI_URL</code>, <code>BACKEND_FASTAPI_WS_URL</code>, <code>BACKEND_FASTAPI_PORT</code>, <code>VITE_BACKEND_URL</code>, <code>VITE_WS_URL</code> | The example file documents localhost development URLs. Current Vite proxy targets and Socket.IO path are hard-coded in <code>vite.config.ts</code> and <code>lib/socket.ts</code>; several URL aliases are not read by the current frontend. |
| Email and Google OAuth | <code>EMAIL_HOST</code>, <code>EMAIL_PORT</code>, <code>EMAIL_USER</code>, <code>EMAIL_APP_PASSWORD</code>, <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>, <code>GOOGLE_CALLBACK_URL</code>, <code>FRONTEND_URL</code> | Passed to Nest for SMTP delivery, OAuth callback setup, and post-auth redirects. The example SMTP port is 587. |
| Wazuh indexer credentials | <code>INDEXER_USERNAME</code>, <code>INDEXER_PASSWORD</code> | Present in the example environment, but the indexer/dashboard Compose services are currently commented out. |
| Mode and secrets | <code>MODE_ENV</code>, <code>JWT_SECRET</code>, <code>INTERNAL_WEBHOOK_SECRET</code> | <code>MODE_ENV</code> is in the sample file, but current Nest code checks <code>NODE_ENV</code>. Compose passes <code>JWT_SECRET</code> to the Python services too, though their current code does not read it. |

### 6.3 Wiring notes to keep aligned

1. <code>BACKEND_FASTAPI_URL</code> is present in the host-development sample but is not set in the current <code>backend-nest</code> Compose environment. Nest therefore falls back to <code>http://localhost:8000</code>, which points back into the Nest container. For Compose, set it to <code>http://backend-fastapi:8000</code>.
2. Compose sets <code>NESTJS_BACKEND_URL</code> to the Docker service address <code>http://backend-nest:3166</code> and maps the shared webhook secret to FastAPI's <code>INTERNAL_API_SECRET</code>.
3. Compose currently sets <code>DEV_MODE</code> to <code>1</code> for FastAPI. That activates its development workspace-access shortcut; it must be disabled for a production deployment.
4. The sample uses <code>MODE_ENV</code>, while Nest cookie code reads <code>NODE_ENV</code>. Set <code>NODE_ENV</code> explicitly for the intended deployment mode.
5. The sample's localhost database URLs are for processes running on the host. Containers must use Compose service DNS names and port 5432 inside the network.


---

## 7. Gaps & bugs found while checking the repo (ordered by defense risk)

**Security — fix first**
1. ⚠️ `POST /api/v1/email/test` is **unauthenticated** and sends mail through your SMTP. Remove it or guard it. `@Post('test')`
2. The previous WebSocket bypass/CORS warning is stale for the current source: <code>MockAuthGuard</code> is not wired into <code>ChatGateway</code>, and the gateway uses <code>cors: { origin: true, credentials: true }</code>, not <code>origin: &quot;*&quot;</code>. Review the allowed-origin policy before production deployment.

3. ⚠️ `JWT_SECRET` is passed to `backend-fastapi` and `backend-correlation` in compose. They don't need it (validation goes through Nest). Remove it.
4. ⚠️ `InternalAuthController` (`/internal/validate`) ignores the internal secret; FastAPI sends `Authorization: Bearer <secret>` and Nest never checks it. Add a guard, and don't expose `/api/v1/internal/*` through nginx.
5. ⚠️ `.env.example` contains what looks like a real `JWT_SECRET` and DB passwords. Replace with placeholders and rotate.
6. `GET /users` returns every user's email to any logged-in user. Limit it to the search endpoint (id, username, avatar).

**Broken integrations (nothing will work in Docker until fixed)**
7. ⚠️ Nest → FastAPI auth: Nest sends header `X-Internal-Secret`, FastAPI expects `Authorization: Bearer`. And compose never sets `BACKEND_FASTAPI_URL` for `backend-nest`, so it falls back to `localhost:8000` inside the container.
8. ⚠️ FastAPI → Nest validate: FastAPI calls `/api/internal/validate`, but Nest's real path is `/api/v1/internal/validate` (global prefix).
9. The prior WebSocket JWT warning is stale for the current source: <code>ChatModule</code> registers <code>JWT_SECRET</code> through <code>ConfigService</code>, and <code>ws-jwt.guard.ts</code> accepts the <code>access_token</code> cookie (as well as <code>auth.token</code> or Bearer). Confirm the runtime secret is configured consistently; deployment behavior was not verified here.
10. ⚠️ Correlation reads `/wazuh-logs/archives/archives.json` but compose only mounts the **alerts** volume there. The archives volume is not mounted into the correlation container, so it silently stores nothing.
11. ⚠️ Compose mounts `./wazuh/config/etc/...` but the files live in `apps/wazuh-manager/config/etc/...`. Also `./data/wazuh/input` is mounted in correlation, not in wazuh-manager, so `events.json` is never seen by Wazuh.
12. ⚠️ `templates/script.sh` (used by `generatePersonalizedScript`) isn't in the repo.
13. ⚠️ nginx `/api/v1/correlation/health` is POST-only but FastAPI exposes `GET /health`.
14. Workspace create: if the FastAPI call fails *after* the DB commit, the workspace exists without a token (500 to user). Add a retry or compensation step.

**2FA / auth logic**
15. ⚠️ Backup codes are generated with **6 digits**, but `verifySecondFactor` treats only **8-digit** input as a backup code, and `VerifyLogin2faDto` only accepts `^\d{6}$`. So backup codes can never be used at login. Fix: generate 8 digits, accept `^(\d{6}|\d{8})$`.
16. 42 Intra OAuth, backup-code email, backup-code recovery endpoint, avatar upload validation: not implemented.

**Notifications**
17. The earlier duplicate-notification report is stale for the current source. <code>FriendshipsService</code> persists request/acceptance notifications in its transaction and then emits <code>notification.created</code>; it does not emit <code>notification.dispatch</code>. DM notifications use the separate <code>notification.dispatch</code> → persist once → <code>notification.created</code> path.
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












feat: enhance notifications handling and add CORS origin management

- Improved notifications page to group notifications and handle marking all as read with loading state.
- Added CORS origin management utility to validate allowed origins from environment variables.
- Updated Docker Compose to include ALLOWED_ORIGINS environment variable for frontend access.
- Created project documentation detailing architecture, user journey, and data flows for DefendSOC.