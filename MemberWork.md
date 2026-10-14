**PART 1: User Management & Authentication (Identity - Dev 1)**
Hadi hiya l'partie li katsécuriser chkoun kaydkhol l'system. It forms the foundation because every other module depends on the JWT tokens generated here.

**Features & Functions:**

1. **Standard Credentials Auth:**
* `POST /api/v1/auth/signup`: Validation dyal Email, Username, Password (hashed via `bcrypt`), creating the `User` record.
* `POST /api/v1/auth/login`: Credential verification. If `isTwoFactorEnabled` is true, return a temporary 2FA ticket; else issue the final JWT Access Token.


2. **Two-Factor Authentication (2FA / TOTP):**
* `POST /api/v1/auth/2fa/generate`: Generation dyal secret key + QR Code Data URL (using `otplib` and `qrcode`).
* `POST /api/v1/auth/2fa/enable`: Verification dyal 1st 6-digit code bach y'activa 2FA f DB, plus generating `TwoFactorBackupCode` records.
* `POST /api/v1/auth/2fa/verify`: Step 2 f Login. Validating the TOTP code and issuing the final JWT session.


3. **OAuth 2.0 Integration (42 Intra):**
* `GET /api/v1/auth/oauth/42` & `GET /api/v1/auth/oauth/42/callback`: Authenticate manually b 42 API using Passport.js, matching or creating the user in your DB.


4. **Profile Management:**
* `GET /api/v1/users/me`: Fetch current logged-in user profile (excluding sensitive fields like `passwordHash`).
* `PATCH /api/v1/users/me`: Update `avatarUrl`, `username`, or change password.



---

**PART 2: Workspace & Multi-Tenancy (Workflows & RBAC - Dev 2)**
Had l'partie kat'gérer l'isolation dyal data (Tenants) w chkoun 3ndo l7e9 ydir chno wste l'workspace (RBAC).

**Features & Functions:**

1. **Role-Based Access Control (RBAC Guards):**
* Enforcement dyal roles matching your Prisma enums: `ADMIN`, `ANALYST`, `VIEWER`.
* Custom Decorators/Guards (`@Roles(WorkspaceRole.ADMIN)`) to protect specific routes.


2. **Workspace Management:**
* `POST /api/v1/workspaces`: Create new Workspace (Current user automatically gets injected into `WorkspaceMember` as `ADMIN`).
* `GET /api/v1/workspaces`: List all workspaces where the current user is an `ACTIVE` member.
* `PATCH /api/v1/workspaces/:slug`: Update workspace name or description (Protected by `ADMIN` guard).


3. **Invitations Workflow:**
* `POST /api/v1/workspaces/:id/invites`: `ADMIN` invites a user by email, creating an `Invitation` record with `PENDING` status.
* `POST /api/v1/invitations/:id/respond`: The invited user accepts or rejects. If accepted, status changes to `ACCEPTED` and they are added to `WorkspaceMember`.


4. **Member Management:**
* `GET /api/v1/workspaces/:id/members`: List all analysts/users inside a specific workspace.
* `PATCH /api/v1/workspaces/:id/members/:userId`: Promote an `ANALYST` to `ADMIN` (Protected by `ADMIN` guard).
* `DELETE /api/v1/workspaces/:id/members/:userId`: Kick a user out or update status to `DISABLED`.



---

**PART 3: Real-Time Engine, Chat & Social (WebSockets - Bader's Domain)**
Had l'partie kat'htam b communication instantanée, notifications, wel networking bin l'analysts.

**Features & Functions:**

1. **WebSocket Gateway & Security (`WsJwtGuard`):**
* Socket.io server initialization.
* Handshake authentication intercepting the JWT token before allowing the connection to upgrade.
* Connection/Disconnection lifecycle mapping (`socket.id` linked to Prisma `userId`).


2. **Channel Routing & Room Management:**
* `join_channel`: Users subscribe to a Socket.io room (e.g., `room_channelId`).
* Distinguishing between `ChannelType.PUBLIC` (linked to a `Workspace`) and `ChannelType.DIRECT` (1-on-1 DMs with no workspace link).


3. **Real-Time Messaging Events:**
* `send_message`: Client emits payload (text, channelId). Gateway saves to `Message` table, then broadcasts.
* `new_message`: Gateway emits the saved message strictly to the analysts inside that specific channel room.


4. **Friendships (Outside Workspaces):**
* `POST /api/v1/friends/request`: Send a friend request (Creates `Friendship` with `PENDING`).
* `POST /api/v1/friends/respond`: Accept/Reject (Updates to `ACCEPTED`).
* `GET /api/v1/friends`: List all accepted friends for DM routing.


5. **Real-Time Notifications:**
* `alert.new`: Emitting live notifications when a user receives a `FRIEND_REQUEST` or a `WORKSPACE_INVITE`.


6. **Chat Persistence (REST Fallback):**
* `GET /api/v1/chat/channels/:id/messages`: Paginated REST endpoint to fetch older chat history when a user scrolls up.



---

### The Workload Distribution Strategy

Hadi hiya l'division l'ideal bach kol wahd f l'équipe yakhod des modules mfar9in bla mayw9e3 conflict f Git, w yvalidé les points dyal checklist d 42:

| Dev 1: Auth & Identity | Dev 2: Workspaces & RBAC | Dev 3 (Bader): Real-Time & Chat |
| --- | --- | --- |
| **Primary Domain:** `modules/auth`, `modules/users` | **Primary Domain:** `modules/workspaces`, `modules/workspace-members`, `modules/invitations` | **Primary Domain:** `modules/chat`, `modules/friendships`, `modules/notifications` |
| **Core Task:** JWT strategy, Passport.js 42 OAuth, Password Hashing. | **Core Task:** REST APIs for creating workspaces, assigning roles, and managing invites. | **Core Task:** Socket.io Gateway, WsJwtGuard, Message Broadcasting. |
| **Security Task:** 2FA TOTP setup and verification flow. | **Security Task:** RBAC Guards ensuring `VIEWER`s cannot perform `ADMIN` actions. | **Data Task:** Saving messages, paginating chat history, managing `Friendship` relations. |
| **Output:** Global `@CurrentUser()` decorator. | **Output:** Tenant-isolated queries (always filtering by `workspaceId`). | **Output:** Live Notification engine and isolated Socket.io rooms. |



---


# Part 3 (Real-Time Engine, Chat, Friendships & Notifications)
we will use Database Seeding + Mock Auth Bypass. This allows you to inject realistic test users and workspaces into PostgreSQL right now, simulate authenticated requests via a simple header (x-mock-user-id), and swap in Dev 1's real JWT token later with a single line change.

