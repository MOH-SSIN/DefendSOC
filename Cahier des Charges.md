# 🛡️ DefendSOC — Cahier des Charges & System Architecture Specification  
****Project:**** 1337/42 Network `ft_transcendence`    
****Platform DNS:**** `https://www.defendsoc.com/`    
****Team Size:**** 5 Core Developers

---

## 1. Executive Summary & Vision  
In modern cybersecurity environments, network firewalls control traffic and Intrusion Detection Systems (IDS/EDR) act as security cameras flagging suspicious activity. However, security teams often suffer from "alert fatigue" across disconnected tools.

****DefendSOC**** is a centralized, multi-tenant ****Security Operations Center (SOC) "Single Pane of Glass"**** web application. It aggregates, normalizes, and visualizes live security telemetry while providing a real-time collaborative environment (Workspace Channels, Incident Rooms, and Direct Messaging) for SOC Admins, Threat Analysts, and Viewers/Clients.

---

## 2. Global System & Container Architecture (DevOps Blueprint)

To guarantee stability, high throughput, and zero-crash resilience during the 42 evaluation, the system is split into two primary planes orchestrated via a single `docker-compose.yml` file:

### Plane A: The Core Web Platform (Devs 1, 2, 3)  
1. ****`frontend` Container:**** React + TailwindCSS + Vite (Client UI & Real-Time Dashboard).  
2. ****`backend` Container:**** NestJS Monolithic Core API + Socket.IO Real-Time Engine.  
3. ****`database` Container:**** PostgreSQL managed via Prisma ORM (`packages/database` shared workspace) storing Users, RBAC Workspaces, Chat History, Friendships, and Triaged Incident Metadata.

### Plane B: Telemetry Ingestion & SIEM Microservice (Devs 4 & 5)  
4. ****`ingestion-service` Container:**** Receives raw logs from client devices/firewalls (authenticated via Workspace API Keys), normalizes the data, and forwards structured logs to the SIEM engine.  
5. ****`siem-engine / log-db` Container:**** Open-source SIEM / Time-series store that analyzes high-volume logs, detects anomalies, and fires HTTP Webhook alerts to the NestJS `backend` container (`POST /api/v1/internal/alerts`) to trigger real-time WebSocket broadcasts to online analysts.

```text  
[Client Device / Firewall]   
       │ (Ships Raw Logs + Workspace API Key)  
       ▼  
┌─────────────────────────┐      ┌─────────────────────────┐  
│   Ingestion & Norm.     │─────▶│   SIEM / Log Database   │  
│  Microservice (Dev 4/5) │      │     Engine (Dev 4/5)    │  
└─────────────────────────┘      └────────────┬────────────┘  
                                              │ (REST Webhook: Triggered Alert)  
                                              ▼  
┌─────────────────────────┐      ┌─────────────────────────┐  
│   React Frontend UI     │◀────▶│   NestJS Core Backend   │  
│  [https://defendsoc.com](https://defendsoc.com)  │ WSS  │  (Devs 1, 2, 3 Shared)  │  
└─────────────────────────┘ HTTP └────────────┬────────────┘  
                                              │ (Prisma ORM)  
                                              ▼  
                                 ┌─────────────────────────┐  
                                 │  PostgreSQL Core DB     │  
                                 │  (Users, RBAC, Chat)    │  
                                 └─────────────────────────┘
```
## 3. End-to-End User Journey & Functional Mind Map (Frontend ➔ Backend)

### **Phase A: Public Entry (https://www.defendsoc.com/)**

* **Landing Page:** Visitors view an interactive showcase of the DefendSOC platform (feature cards, interactive dashboard previews, architecture slides, and security metrics) with two primary Call-To-Action buttons: **Register** and **Login**.

### **Phase B: Identity, Onboarding & Account Recovery (Dev 1 Domain)**

#### **1. User Registration Flow (/signup)**

* **Input Fields:** username, email, password, and acceptTerms (mandatory checkbox).  
* **Pre-Database Email & Avatar Validation:**  
  * If an optional avatar is uploaded during/after signup, the backend validates the MIME type and magic bytes (strictly real .jpg/.png images under 2MB; fake renamed executables or corrupted files are rejected).  
  * **6-Digit Email OTP Verification:** Before activating the user account in PostgreSQL, the backend generates a 6-digit verification code (otpCode), sends it to the user's email via SMTP (nodemailer), and prompts the frontend to display the **OTP Verification Screen**.  
  * Once the user submits the matching 6-digit code, the account is marked verified and persisted as active.  
* **Direct OAuth 2.0 Authentication:**  
  * Users can bypass manual registration by clicking **"Continue with 42 Intra"** or **"Continue with Google"**.  
  * Handled via Passport.js OAuth strategies (GET /api/v1/auth/oauth/42 & /google). Automatically provisions or links the User record.

#### **2. Login, Custom 8-Digit 2FA & Backup Codes Flow (/login)**

* **Step 1 (Standard Login):** User submits email and password.  
  * **First-Time Login (2FA Disabled):** If isTwoFactorEnabled === false, the user logs in directly, receives a signed JWT session, and is redirected to their dashboard where they can toggle 2FA on or off in Profile Settings.  
* **Step 2 (Activating 2FA in Settings):**  
  * When the user clicks **"Enable 2FA"**, the backend generates an **8-digit 2FA verification code** displayed on the interface to confirm activation, alongside **3 single-use 8-digit Recovery Backup Codes**.  
  * **Security Rule:** The 3 backup codes are hashed using bcrypt before being stored in the TwoFactorBackupCode table (userId, codeHash).  
  * **Email Dispatch:** The raw 3 backup codes are emailed immediately to the user's verified email address for safekeeping.  
* **Step 3 (Logging in with 2FA Active):**  
  * If isTwoFactorEnabled === true, standard login returns { requires2FA: true, tempTicket }. The user must enter their active 2FA code to receive their final JWT token.

#### **3. Account Recovery & Forgot Password Endpoints**

* **Endpoint 1: Forgot Password (POST /api/v1/auth/forgot-password):**  
  * User enters their email. Backend generates a 6-digit OTP (forgetPassToken), emails it to the user, and allows them to authenticate and reset their password upon verification.  
* **Endpoint 2: Recovery via Backup Code (POST /api/v1/auth/recover-2fa):**  
  * If a user loses access to their 2FA device or password, they can submit one of their **3 single-use 8-digit Backup Codes**.  
  * **Burn-on-Use Mechanism:** The backend verifies the submitted code against the hashed records in TwoFactorBackupCode. Once matched, that specific backup code record is **permanently deleted ("fired")** from the database so it can never be reused, and the user is granted a temporary session strictly forcing a password reset and 2FA reconfiguration.

### **Phase C: Authenticated User Shell & Profile Settings (Dev 1 Domain)**

Upon successful login, the user lands on the authenticated application shell featuring:

1. **Profile Settings View (/settings/profile):**  
   * Update username, password (requires current password or recovery token), avatar (validated image upload), and bio (short operator description).  
   * Manage 2FA activation status and regenerate backup codes.  
2. **Global Navigation Bar:**  
   * **Workspaces Switcher:** Navigate between joined SOC organizations.  
   * **Chat & Friends Drawer:** Access internal workspace channels and external 1-on-1 friend DMs.  
   * **Top-Right Notification Bell Icon:** Displays real-time unread badges for Workspace Invites, Friend Requests, Chat Mentions, and Critical SOC Alerts.

### **Phase D: Multi-Tenant Workspaces & The 3 RBAC Roles (Dev 2 Domain)**

Inside DefendSOC, every organization is an isolated **Workspace** (Workspace model). A user's capabilities inside a workspace are strictly governed by WorkspaceRolesGuard and the @Roles() decorator across three tiers:

#### **1. ADMIN (SOC Admin)**

* **Workspace Lifecycle:** Creates the workspace (POST /api/v1/workspaces), updates workspace branding/settings, or deletes the tenant.  
* **RBAC & Team Invitations:** Invites users via email/username as either an ANALYST or VIEWER (POST /api/v1/workspaces/:id/invites), promotes/demotes members, or revokes access (DELETE /api/v1/workspaces/:id/members/:userId).  
* **Device/Server Linker (Ingestion API Key Generator):**  
  * Generates unique cryptographic API Keys (POST /api/v1/workspaces/:id/api-keys).  
  * Provides the installation snippet/script that links external client servers, firewalls, or endpoints (belonging to the Viewer/Client) to the Ingestion Microservice.

#### **2. ANALYST (SOC Threat Analyst)**

* **Deep Telemetry & Triage:** Has full access to the detailed SIEM logs, raw packet/event payloads, and real-time alert streams inside the workspace.  
* **Incident Locking & Investigation:** Can claim an active alert ("Claim & Investigate"), change alert severity/status, add investigation notes, and collaborate in dedicated #incident-response chat channels.  
* **Restrictions:** Cannot delete the workspace, manage billing/tenant settings, or revoke Admin permissions.

#### **3. VIEWER (Client / Monitored Asset Owner)**

* **Monitored Target:** Represents the client or infrastructure owner whose devices/servers are shipping logs into the workspace via the Admin's API linker.  
* **Simplified Interactive Dashboard:** Sees a clean, high-level executive dashboard showing their device health status ("Healthy", "Under Investigation", "Critical"), 24-hour traffic charts, and resolved incident summaries—without exposing overwhelming raw SIEM rules or internal analyst configurations.  
* **Read-Only Enforcement:** Strictly blocked by WorkspaceRolesGuard from mutating workspace settings, generating API keys, or altering alert statuses.

### **Phase E: Real-Time Engine, Chat & Social Graph (Dev 3 / Bader's Domain)**

Powered by NestJS @WebSocketGateway and Socket.IO, providing a persistent WSS:// connection authenticated via WsJwtGuard.

#### **1. Internal Workspace Channels (ChannelType.PUBLIC)**

* When a user opens a workspace, their socket joins isolated rooms (workspace_${workspaceId} and channel_${channelId}).  
* Supports channels like #general-ops, #critical-alerts, and #incident-response.  
* Features live message broadcasting (send_message ➔ new_message), sender role badges (ADMIN, ANALYST, VIEWER), UTC timestamps, and real-time typing_indicator events.

#### **2. External Friendships & Direct Messages (ChannelType.DIRECT)**

* **Outside Workspace Context:** Operators can network across the platform regardless of shared workspaces.  
* **Friend Roster Flow:** Send friend request (POST /api/v1/friends/request), accept/reject (POST /api/v1/friends/respond), list friends (GET /api/v1/friends), or remove friend (DELETE /api/v1/friends/:id).  
* **1-on-1 DMs:** Private Socket.IO rooms connecting two accepted friends with full paginated message history (GET /api/v1/chat/channels/:id/messages).

#### **3. Top-Right Notification Center & Live SIEM Feed (NotificationsGateway)**

* **Personal Notification Room (user_${userId}):** Instantly pushes unread notifications to the top-right bell icon when the user receives a WORKSPACE_INVITE, FRIEND_REQUEST, or @mention.  
* **Live Telemetry Broadcast (alert.new & incident.update):** When Devs 4 & 5's SIEM container detects an intrusion and calls the backend webhook, Bader's gateway immediately broadcasts alert.new to the workspace room so all connected Analysts and Viewers see the dashboard update in real time without refreshing the page.
## 4. Complete 5-Member Team Workload Distribution Matrix

| Engineer | Role & Domain | Container / Directory | Core Deliverables |
| :---- | :---- | :---- | :---- |
| **Dev 1** | **Identity & Security** | apps/backend/src/modules/auth & users | Signup + 6-digit Email OTP, Login, 8-digit 2FA + 3 Burnable Backup Codes, Forgot Pass, 42/Google OAuth, Profile CRUD (Avatar/Bio). |
| **Dev 2** | **Multi-Tenancy & RBAC** | apps/backend/src/modules/workspaces, invitations, workspace-members | Workspace CRUD, ADMIN/ANALYST/VIEWER Guards, Email/User Invitations, Device Linker API Key generation. |
| **Dev 3 (Bader)** | **Tech Lead, DevOps & Real-Time Engine** | apps/backend/src/modules/chat, friendships, notifications + Docker/Git | WsJwtGuard, Workspace Chat Channels, External Friendships & DMs, Top-Right Live Notification Bell, SIEM Webhook-to-Socket broadcaster. |
| **Dev 4** | **Log Ingestion & Normalization** | apps/ingestion-service (Microservice Container) | Validates Workspace API Key from Viewer devices, parses raw firewall/server logs, normalizes schemas into unified JSON. |
| **Dev 5** | **SIEM Engine & Alerting Pipeline** | apps/siem-engine + Log DB Container | Indexes normalized logs, runs threat detection rules, serves Analyst log queries, and triggers POST /api/v1/internal/alerts on the NestJS backend. |
## 5. Prisma Database Schema Adjustments Needed (packages/database)

To support the exact features you specified above (Bio field, Email Verification status, 8-digit Backup Codes, and Workspace API Keys), make sure your shared schema.prisma includes these fields on User and Workspace:

```prisma
generator client {
  provider = "prisma-client-js"
  output   = "../generated/client"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ==============================
// ENUMS
// ==============================

enum WorkspaceRole {
  ADMIN
  ANALYST
  VIEWER
}

enum WorkspaceMemberStatus {
  ACTIVE
  DISABLED
}

enum InvitationRole {
  ANALYST
  VIEWER
}

enum InvitationStatus {
  PENDING
  ACCEPTED
  REJECTED
}

enum FriendshipStatus {
  PENDING
  ACCEPTED
  REJECTED
}

enum ChannelType {
  PUBLIC
  DIRECT
}

enum NotificationType {
  WORKSPACE_INVITE
  FRIEND_REQUEST
  SOC_ALERT
  CHAT_MENTION
}

enum IncidentSeverity {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}

enum IncidentStatus {
  OPEN
  INVESTIGATING // Locked by an Analyst ("Claim & Investigate")
  RESOLVED
  FALSE_POSITIVE
}

// ==============================
// MODELS: IDENTITY & AUTH (Dev 1)
// ==============================

model User {
  id           String  @id @default(uuid())
  email        String  @unique
  pendingEmail String? @map("pending_email")
  username     String  @unique
  passwordHash String? @map("password_hash")
  avatarUrl    String? @map("avatar_url")
  bio          String? @db.Text // Added: User bio in Profile Settings

  // Email OTP Verification (6 digits on Register)
  isEmailVerified Boolean   @default(false) @map("is_email_verified")
  otpCode         String?   @map("otp_code")
  otpExpiresAt    DateTime? @map("otp_expires_at")
  otpLastSentAt   DateTime? @map("otp_last_sent_at")
  otpFailedAttempts Int       @default(0) @map("otp_failed_attempts")
  otpBlockedUntil   DateTime? @map("otp_blocked_until")
  otpResendCount Int @default(0) @map("otp_resend_count")

  // OAuth Providers (42 Intra & Google)
  oauthProvider String? @map("oauth_provider") // e.g., "42", "google"
  oauthId       String? @map("oauth_id")

  @@unique([oauthProvider, oauthId])

  // 2FA (6-digit TOTP + 8 burnable 6-digit backup codes)
  isTwoFactorEnabled Boolean @default(false) @map("is_two_factor_enabled")
  twoFactorSecret    String? @map("two_factor_secret")
  twoFactorTempSecret String? @map("two_factor_temp_secret")

  // Forgot Password (6 digits to email)
  resetPasswordCode     String?   @map("reset_password_code")
  resetPasswordExpiresAt DateTime? @map("reset_password_expires_at")
  resetPasswordAttempts Int       @default(0) @map("reset_password_attempts")
  resetPasswordLastSentAt             DateTime? @map("reset_password_last_sent_at")
  resetPasswordRequestCount          Int       @default(0) @map("reset_password_request_count")
  resetPasswordRequestWindowStartedAt DateTime? @map("reset_password_request_window_started_at")

  lastPasswordUpdate DateTime? @map("last_password_update")

  lastLoginAt DateTime? @map("last_login_at")
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")

  // Relations - Auth & Workspaces
  backupCodes      TwoFactorBackupCode[]
  ownedWorkspaces  Workspace[]
  workspaceMembers WorkspaceMember[]
  invitations     Invitation[] @relation("InvitationReceiver")
  sentInvitations Invitation[] @relation("InvitationSender")
  notifications    Notification[]
  claimedIncidents SocIncident[]         @relation("ClaimedIncidents")

  // Relations - Chat & Social
  sentFriendships     Friendship[]    @relation("SentFriendships")
  receivedFriendships Friendship[]    @relation("ReceivedFriendships")
  channelMembers      ChannelMember[]
  messages            Message[]
  revokedTokens       RevokedToken[]
  @@map("users")
}

model TwoFactorBackupCode {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  codeHash  String   @map("code_hash") // Hashed 8-digit backup code (deleted immediately when used)
  createdAt DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("two_factor_backup_codes")
}

// ==============================
// MODELS: WORKSPACES & RBAC (Dev 2)
// ==============================

model Workspace {
  id          String   @id @default(uuid())
  name        String
  slug        String   @unique
  ownerId     String   @map("owner_id")
  description String?  @db.Text
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  owner         User              @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  members       WorkspaceMember[]
  invitations   Invitation[]
  notifications Notification[]
  channels      Channel[]         // Links chat channels to this workspace
  apiKeys       WorkspaceApiKey[] // SOC Admin API keys for Viewer device log shipping
  incidents     SocIncident[]     // Live SIEM alerts & incidents in this workspace

  @@map("workspaces")
}

model WorkspaceMember {
  id          String                @id @default(uuid())
  userId      String                @map("user_id")
  workspaceId String                @map("workspace_id")
  role        WorkspaceRole
  status      WorkspaceMemberStatus @default(ACTIVE)
  joinedAt    DateTime              @default(now()) @map("joined_at")
  createdAt   DateTime              @default(now()) @map("created_at")
  updatedAt   DateTime              @updatedAt @map("updated_at")

  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  workspace Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)

  @@unique([userId, workspaceId])
  @@map("workspace_members")
}

model Invitation {
  id            String           @id @default(uuid())
  workspaceId   String           @map("workspace_id")
  invitedUserId String           @map("invited_user_id")
  role          InvitationRole
  status        InvitationStatus @default(PENDING)
  message       String?          @db.Text
  createdAt     DateTime         @default(now()) @map("created_at")
  updatedAt     DateTime         @updatedAt @map("updated_at")

  workspace   Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  invitedUser User      @relation(fields: [invitedUserId], references: [id], onDelete: Cascade)

  @@map("invitations")
}

// Added: Allows SOC Admin to generate API Linker keys for Viewer servers/firewalls
model WorkspaceApiKey {
  id          String    @id @default(uuid())
  workspaceId String    @map("workspace_id")
  name        String    // e.g., "Production Firewall Node 01"
  keyPrefix   String    @map("key_prefix") // First 8 chars for UI display (e.g., "dsoc_live_...")
  keyHash     String    @unique @map("key_hash") // SHA-256 hash verified by Ingestion Microservice
  isActive    Boolean   @default(true) @map("is_active")
  lastUsedAt  DateTime? @map("last_used_at")
  createdAt   DateTime  @default(now()) @map("created_at")

  workspace   Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)

  @@map("workspace_api_keys")
}

// ==============================
// MODELS: SOCIAL, CHAT & REALTIME (Dev 3 - Bader)
// ==============================

model Friendship {
  id         String           @id @default(uuid())
  senderId   String           @map("sender_id")
  receiverId String           @map("receiver_id")
  status     FriendshipStatus @default(PENDING)
  createdAt  DateTime         @default(now()) @map("created_at")
  updatedAt  DateTime         @updatedAt @map("updated_at")

  sender     User @relation("SentFriendships", fields: [senderId], references: [id], onDelete: Cascade)
  receiver   User @relation("ReceivedFriendships", fields: [receiverId], references: [id], onDelete: Cascade)

  // Prevent sending multiple friend requests to the same person
  @@unique([senderId, receiverId])
  @@map("friendships")
}

model Channel {
  id          String      @id @default(uuid())
  workspaceId String?     @map("workspace_id") // Nullable: DMs don't belong to a workspace
  name        String?     // Nullable: DMs don't have titles, only Workspace channels do
  type        ChannelType
  createdAt   DateTime    @default(now()) @map("created_at")
  updatedAt   DateTime    @updatedAt @map("updated_at")

  workspace   Workspace?      @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  members     ChannelMember[]
  messages    Message[]

  @@map("channels")
}

model ChannelMember {
  id        String   @id @default(uuid())
  channelId String   @map("channel_id")
  userId    String   @map("user_id")
  joinedAt  DateTime @default(now()) @map("joined_at")

  channel   Channel  @relation(fields: [channelId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  // A user can only join a specific channel once
  @@unique([channelId, userId])
  @@map("channel_members")
}

model Message {
  id        String   @id @default(uuid())
  content   String   @db.Text
  channelId String   @map("channel_id")
  senderId  String   @map("sender_id")
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  channel   Channel  @relation(fields: [channelId], references: [id], onDelete: Cascade)
  sender    User     @relation(fields: [senderId], references: [id], onDelete: Cascade)

  @@map("messages")
}

model Notification {
  id          String           @id @default(uuid())
  userId      String           @map("user_id")
  workspaceId String?          @map("workspace_id")
  type        NotificationType
  title       String
  message     String           @db.Text
  isRead      Boolean          @default(false) @map("is_read")
  createdAt   DateTime         @default(now()) @map("created_at")
  updatedAt   DateTime         @updatedAt @map("updated_at")

  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  workspace Workspace? @relation(fields: [workspaceId], references: [id], onDelete: Cascade)

  @@map("notifications")
}
```



