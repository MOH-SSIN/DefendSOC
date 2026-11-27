# DefendSOC — Scaled Backend Mind Map & Implementation Blueprint

> ft_transcendence · 42 Network · Five developers  
> Version: 2.0 · 2026-11-10  
> Status: **Proposed architecture and implementation plan**, not a claim that code already exists.

---

### Phase E — Real-time, chat, social (Part 3, Dev 3)
- Socket.IO namespace **`/chat`**, handshake auth, personal room `user_<id>`, one room `channel_<id>` per channel membership.
- Events: `send_message` → `message.sent` · `typing.start` → `typing_indicator` · `online_users_list` · `presence.update` · `new.notification` · `new.error`.
- Friends (global, outside workspaces): `POST /friends/friend-request-send` · `…-respond` (ACCEPTED creates the DIRECT channel + joins both sockets live) · `…-delete/:id` · `GET /friends/requests[/status]`.
- DM history: `GET /chat/dm-chat-channel?targetId=` (returns channel + last 10 messages).
- Notifications: `GET /notifications/unread` · `PATCH /notifications/:id/read`.
- **Not built yet:** workspace channels (`#general-ops`, `#incident-response`), workspace rooms (`workspace_<id>`), live SIEM alert push, `SocIncident` workflow (claim / investigate).
 ##### 4 Part 3: Real-Time Engine, Chat & Social Suite (Dev 3 Workload — Bader)

The real-time layer operates over WebSockets (`/chat` namespace) using Socket.IO with strict room naming conventions.


#### B. Direct Messaging (DMs) & Workspace Channels

* **1-on-1 DMs:** Automatically provisions a `DIRECT` type channel upon accepted external friendship.

* **Public Workspace Channels:** Workspace members can communicate in `#general-ops` or targeted incident channels.

* **Dynamic Mid-Session Joining:** When a friend request is accepted online, both sockets dynamically join `channel_${channelId}` without requiring a page refresh via `@OnEvent(WS_EVENTS.CHANNEL_DYNAMIC_JOIN)`.

#### C. Real-Time Features

* **Presence Engine:** Tracks multi-tab socket connections (`activeSessions` RAM Map). Emits `PRESENCE_UPDATE` (`online`/`offline`) to workspace colleagues and global roster friends.

* **Typing Indicators (`typing_start`):** Emits bouncing dots to room members (`client.to(channelRoom).emit('typing_indicator')`), omitting the sender.

* **Notification Persistence Architecture:** Dual-listener Pub/Sub model. `ChatGateway` pushes live Socket.IO events to online users, while `NotificationsService` persists unread alerts to PostgreSQL so offline users receive them upon logging back in (`GET /api/v1/notifications/unread`).

---

## 0. Project objective

A centralized multi-tenant Security Operations Center dashboard (“single pane of glass”) for security telemetry, intrusion alerts, triage, workspace collaboration, and real-time notifications.

## 1. Top-level architecture mind map

```mermaid
flowchart TB
    %% ==========================================
    %% 1. CLIENT & CONNECTION HANDSHAKE
    %% ==========================================
    Client((Client\nReact App)) -- "1. WSS Handshake\n+ Bearer JWT" --> Bouncer{createWsJwtMiddleware}
    
    Bouncer -- "2a. Invalid/Missing Token" --> Disconnect[Drop Connection]
    Bouncer -- "2b. Valid Token" --> RAM[(Socket RAM\nclient.data.userId)]
    
    RAM -- "3. Auto-Join" --> PersRoom(["user_{userId}\nPersonal Notification Room"])
    RAM -- "3. Auto-Join" --> SubbedRooms(["channel_{id}\nAuthorized Channel Rooms"])

    %% ==========================================
    %% 2. CHAT & ROOM ROUTING (Gateway)
    %% ==========================================
    subgraph ChatGateway [Chat Gateway & Rooms Engine]
        direction TB
        EvJoin[join_channel / join_dm]
        EvSend[send_message]
        EvType[typing_start]
    end

    Client -- "4. Emit WSS Events" --> ChatGateway

    %% Room Joining Logic
    EvJoin --> AuthCheck{ChatService.verifyAndJoinChannel\nor findOrCreateDm}
    AuthCheck -- "Valid" --> RoomJoin(["Join channel_{id} & workspace_{id}"])
    AuthCheck -- "Invalid" --> WsErr[Throw WsException]

    %% Messaging Logic
    EvSend --> SaveMsg[ChatService.saveMessage]
    SaveMsg --> DB[(PostgreSQL\nMessage Table)]
    SaveMsg -- "Return formatting" --> BroadcastMsg((Broadcast\nnew_message))
    BroadcastMsg -.-> RoomJoin
    RoomJoin -.-> Client

    %% Typing Logic
    EvType --> BroadcastType((Broadcast\ntyping_indicator))
    BroadcastType -.-> RoomJoin

    %% ==========================================
    %% 3. FRIENDSHIPS & NOTIFICATIONS (REST + Event Emitter)
    %% ==========================================
    subgraph REST_API [HTTP / REST Layer]
        ReqFriend[POST /api/v1/friends/request\nor /respond]
    end

    Client -- "HTTP POST" --> ReqFriend
    ReqFriend --> FriendSvc[FriendshipsService]
    FriendSvc -- "Atomic Transaction ($transaction)" --> DB_Notif[(PostgreSQL\nFriendship, Channel & Notification Tables)]
    FriendSvc -- "Fire Event" --> Emitter((EventEmitter2\n'notification.dispatch'))

    %% Bridge to WebSockets
    Emitter -- "@OnEvent" --> NotifListener[ChatGateway.handleNotificationDispatch]
    NotifListener -- "Broadcast to recipient tabs" --> PersRoom
    PersRoom -.-> Client

    %% ==========================================
    %% 4. STYLING
    %% ==========================================
    classDef auth fill:#e8f5e9,stroke:#4caf50,stroke-width:2px;
    classDef gateway fill:#e3f2fd,stroke:#2196f3,stroke-width:2px;
    classDef rest fill:#fff3e0,stroke:#ff9800,stroke-width:2px;
    classDef db fill:#f3e5f5,stroke:#9c27b0,stroke-width:2px;
    classDef alert fill:#ffebee,stroke:#f44336,stroke-width:2px;
    classDef room fill:#e0f7fa,stroke:#00bcd4,stroke-width:2px,stroke-dasharray: 5 5;

    class Bouncer,AuthCheck auth;
    class ChatGateway,EvJoin,EvSend,EvType,NotifListener gateway;
    class REST_API,ReqFriend,FriendSvc rest;
    class DB,DB_Notif,RAM db;
    class Disconnect,WsErr alert;
    class PersRoom,RoomJoin,SubbedRooms room;
```

**Design choice:** Dev 1/2/3 modules run in a *single NestJS deployment*, with clear module boundaries. SIEM ingestion/correlation run as separately deployable Python processes. Do **not** force all raw high-volume logs through NestJS or duplicate SIEM data into the core Postgres database. Only share normalized alert references/summary payloads as needed by the UI and notification system.

**Trust boundary:** the alert integration must be authenticated; a public client cannot publish `alert.new` or impersonate the ingestion service.

## 3. Dev 3 — expanded real-time engine

### 3.1 Gateway authentication + handshake

```mermaid
sequenceDiagram
    participant UI as React SPA
    participant IO as Socket.IO namespace /ws
    participant AUTH as JWT verification service
    participant PR as PresenceService
    participant DB as Prisma
    UI->>IO: connect auth:{token}
    IO->>AUTH: Verify signature, exp, issuer, audience
    alt token invalid
      AUTH-->>IO: deny
      IO-->>UI: connect_error (unauthorized)
    else valid token
      AUTH-->>IO: authenticated userId
      IO->>PR: register socketId for userId
      IO->>DB: load active memberships
      IO->>IO: join user_<id> and authorized workspace_<id>
      IO-->>UI: connection.ready
      IO-->>UI: current presence snapshot (authorized only)
    end
```

- Use Socket.IO **`auth: { token }`** in browser clients; custom headers are not dependable with browser-only WebSocket transport.
- Validate JWT **before room join** with Socket.IO middleware or a connection-time authentication service; Nest `@UseGuards(WsJwtGuard)` guards **message handlers**, not the Socket.IO handshake by themselves. Verify signatures, expiry, and relevant claims; never trust mere JWT decoding.
- Assign `socket.data.userId` after verification; do not accept userId from client-supplied event payloads.
- Namespace `'/ws'` is conceptually separate from Engine.IO transport path `'/socket.io'`. Actual URL/client configuration must match Nginx and Socket.IO settings.
- Validate token expiration / revocation strategy for long-running sockets (disconnect or require re-authentication on expiration and security changes).
- Bound handshake and event rates; configure strict allowed origins at ingress + socket layer. CORS is not an authentication mechanism.

### 3.2 Presence across tabs

```text
PresenceService
  Map<userId, Set<socketId>>
    ├─ first connection 0 → 1: emit presence.online
    ├─ another tab 1 → 2: no redundant online event
    ├─ one tab closes 2 → 1: remain online
    └─ final tab closes 1 → 0: emit presence.offline, remove map entry
```

- Disconnect handling is idempotent; remove stale socket IDs and map entries.
- Visibility is restricted by friendships/workspace authorization; presence is not globally enumerable.
- **Limit:** in-memory maps work for *one NestJS instance only*. For horizontal scaling use a shared presence store (e.g., Redis with TTL) and Socket.IO Redis adapter; sticky-session behavior must be addressed when long-polling is enabled. On restart, transient presence resets.

### 3.3 Room router and authorization

| Room | Purpose | Entry condition | Revocation |
|---|---|---|---|
| `user_${userId}` | Personal notifications / events | Authenticated socket owns userId | Disconnect, account/session revocation |
| `workspace_${workspaceId}` | Tenant-scoped alert updates | Current active workspace membership | Revoke membership, evict sockets, refuse later events |
| `channel_${channelId}` | Channel messages / typing | Current channel permission and membership | Remove room access immediately after role/channel changes |

- Clients **request** channel joins with `channel.join`; do not auto-join every potentially large channel without a product need. Room membership is a convenience, **not** a security permission.
- Every protected message send, history read, and channel join must independently authorize against durable policy.
- On removal: commit membership change → publish member-revoked domain event → evict all relevant sockets (`socketsLeave`) and re-check for race conditions. In multi-instance deployments propagate revocation via the Socket.IO adapter/event bus.

### 3.4 Chat contexts and policies

```text
CHAT
  ├─ Workspace channels
  │   ├─ PUBLIC (visible to workspace members under policy)
  │   ├─ history with cursor pagination
  │   └─ message.send, message.new, typing.start, typing.stop
  ├─ Workspace direct messages
  │   ├─ tied to workspaceId
  │   ├─ both participants authorized members
  │   ├─ audit/retention policy (document who can access retained data)
  │   └─ membership revocation changes read/send privileges
  └─ Global direct messages
      ├─ workspaceId = null
      ├─ both users in ACCEPTED friendship at send time
      ├─ deterministic conversation identity for user pair
      └─ friendship removal blocks new messages; retention policy decides history
```

**Security mechanics:** `ChatGateway -> ChatService -> ChatRepository/Prisma`; validate payloads with DTOs + `ValidationPipe`, sanitize display, limit message size/attachments, apply rate limits, and enforce distinct read/send permissions. Store first, then broadcast; a durable outbox is preferable if loss between commit and emit is unacceptable. Acknowledgments include request ID and persisted message ID for retry deduplication.

**Encryption clarification:** TLS protects transport and PostgreSQL encryption-at-rest can protect stored data. Do not claim end-to-end encrypted messages without a separate key-management and client-side cryptography design, particularly if workspace DMs are audit-retained.

### 3.5 Friendships

```text
NONE --request--> PENDING
PENDING --accept (recipient only)--> ACCEPTED
PENDING --reject (recipient only)--> REJECTED
PENDING --cancel (sender only)--> CANCELLED
ACCEPTED --remove (either user)--> NONE/REMOVED
```

Prevent self-friendships, duplicate or inverse requests, unauthorized response actions, and request spam. Use database constraints/transactions to keep pair state consistent even under races. Friendships are **global**, not bound to a workspace.

### 3.6 Notifications and SIEM alert delivery

```mermaid
sequenceDiagram
    participant EVT as Domain event / verified SIEM integration
    participant SVC as NotificationsService
    participant PG as Core PostgreSQL
    participant WS as Socket.IO Server
    participant UI as React bell / alert panels
    EVT->>SVC: FRIEND_REQUEST / WORKSPACE_INVITE / ALERT_CREATED
    SVC->>PG: persist notification (and delivery metadata)
    PG-->>SVC: notificationId
    SVC->>WS: emit notification.new to user room
    WS-->>UI: update unread badge
    opt workspace alert authorized
      SVC->>WS: emit alert.new to workspace room
      WS-->>UI: update live alert feed
    end
    UI->>PG: (via HTTP) GET /api/v1/notifications/unread
```

- Source of truth = DB, not socket delivery; REST catch-up is required after offline periods.
- Notification writes and emitted payloads must have stable IDs and support deduplication/idempotency.
- Workspace alert broadcasts contain only safe fields, and tenant filtering happens before emission.
- Design schema for `readAt`, `createdAt`, recipient ID, type, stable resource reference; unread count query should be indexed.
- A read receipt updates only a notification owned by the current authenticated user.

## 4. Suggested Dev 3 API contract (to align with frontend)

These are **proposed routes/events**; freeze names together with teammates before implementation. All REST routes begin with `/api/v1`. Protected routes require JWT except explicitly approved test-only bypasses.

| HTTP | Route | Responsibility |
|---|---|---|
| GET | `/friends` | Accepted roster (pagination) |
| GET | `/friends/requests` | Incoming/outgoing pending requests |
| POST | `/friends/requests` | Send friend request |
| POST | `/friends/requests/:id/accept` | Recipient accepts |
| POST | `/friends/requests/:id/reject` | Recipient rejects |
| DELETE | `/friends/:friendId` | Remove friend |
| GET | `/chat/conversations` | Authorized workspace/global conversation roster |
| POST | `/workspaces/:workspaceId/channels` | Create workspace channel if permitted |
| GET | `/chat/channels/:channelId/messages?cursor=...&limit=...` | Paginated history |
| GET | `/notifications/unread` | Unread rows + count |
| PATCH | `/notifications/:id/read` | Mark recipient's notification read |

| Direction | Socket.IO event | Request / delivery semantics |
|---|---|---|
| client → server | `channel.join` | Authorize membership, join room, ack |
| client → server | `channel.leave` | Leave room, ack |
| client → server | `message.send` | Validate, authorize, persist, ack |
| server → client | `message.new` | Persisted message, stable ID |
| client → server | `typing.start` / `typing.stop` | Ephemeral, rate-limited |
| server → client | `presence.changed` | Allowed audience only |
| server → client | `notification.new` | Personal-room notification |
| server → client | `alert.new` | Authorized workspace alert |
| server → client | `session.revoked` | Client must disconnect/re-auth |

**Canonical event naming:** choose dotted event names here or legacy underscore names in the old brainstorming, but don't ship both without a compatibility policy.

## 5. Cross-developer integration contracts

| Producer | Consumer (Dev 3) | Shared contract |
|---|---|---|
| Dev 1 Auth | Socket authentication | User ID claim, JWT signing/verifying keys, issuer/audience, token expiry, revocation, auth errors |
| Dev 2 Workspaces | Room joining, chat | Membership status, workspaceId, permission policy, membership-changed events, invite domain event |
| Dev 4/5 SIEM | Notification/alert gateway | Signed/authenticated alert envelope with id, workspaceId, severity, timestamp, safe summary, correlation ID |
| Dev 3 | Frontend | REST schemas, Socket.IO event DTOs, ack/error shapes, reconnect & catch-up semantics |

Avoid circular NestJS module imports. Prefer exported facade services, domain events, or narrowly scoped integration adapters.

## 6. Proposed DB entities (not final Prisma schema)

```text
User (Dev 1)
Workspace, WorkspaceMember, Invitation (Dev 2)
Friendship (requesterId, addresseeId, status, timestamps)
Conversation (id, workspaceId nullable, kind)
ConversationParticipant (conversationId, userId)
Channel (id, workspaceId, type, name)
Message (id, conversationId OR channelId, senderId, body, createdAt, editedAt)
Notification (id, recipientId, type, resourceType, resourceId, readAt, createdAt)
OutboxEvent (optional reliability mechanism)
```

Decide whether DMs and channels share a unified `Conversation` model before implementing. Avoid having both disconnected `ChannelType.DIRECT` and a separate DM model accidentally represent the same conversation. Use unique indexes, foreign keys, and tenant-aware authorization predicates. Log storage remains in the SIEM data store; core notifications can refer to alert IDs.

## 7. Dev 3 NestJS module structure

```text
apps/backend-nest/src/
  common/
    constants/ws-events.constants.ts
    guards/ws-jwt.guard.ts
    filters/ws-exception.filter.ts
  modules/
    realtime/
      realtime.gateway.ts          # /ws namespace, connection auth, room events
      realtime.module.ts
      presence.service.ts
      room-access.service.ts
      realtime-emitter.service.ts   # single emitter facade shared by modules
    chat/
      dto/send-message.dto.ts
      dto/join-channel.dto.ts
      chat.controller.ts
      chat.service.ts
      chat.repository.ts
      chat.module.ts
    friendships/
      dto/create-friend-request.dto.ts
      friendships.controller.ts
      friendships.service.ts
      friendships.repository.ts
      friendships.module.ts
    notifications/
      notifications.controller.ts
      notifications.service.ts
      notifications.repository.ts
      notifications.module.ts
    integrations/
      siem-alerts.controller.ts     # authenticated service-to-service webhook, optional
      siem-alerts.service.ts
```

One gateway is a sensible starting point to avoid duplicate connection lifecycle handling. Distinct feature services can still emit through the shared emitter facade. Separate gateways only when they have explicitly coordinated namespace/lifecycle ownership.

## 8. Development-independent bypass (local/test only)

- Seed users A/B/C, two workspaces, memberships with OWNER/SOC_ADMIN/ANALYST/VIEWER, friend requests, channels, messages, sample alerts and notifications.
- Support `x-dev-user-id` (or `x-mock-user-id`) only when `NODE_ENV` is `development` or `test` **and** `ENABLE_DEV_AUTH=true` and traffic is confined to a trusted local/test environment. Do not deploy this bypass to public environments.
- A local-only socket token minting helper is safer for testing actual handshake validation than trusting arbitrary socket handshake user IDs.
- Provide Postman HTTP collections and `socket.io-client` integration tests; a plain raw WebSocket client does not implement the Socket.IO protocol.

## 9. Reliability, security and observability

- **Authorization:** server-side membership checks on connect/join/send/history; revocation; tenant-bound SQL queries.
- **Input safety:** `class-validator` + `class-transformer`, size constraints, profanity/content policy if product requires; prevent XSS in rendered messages.
- **Secrets:** environment-based secrets, minimal log data, no JWTs/passwords in logs.
- **Messaging:** durable writes, ack IDs, idempotent retries, stable error envelopes, cursor pagination.
- **Abuse:** REST & websocket rate limits, friend-request throttling, per-room event permissions.
- **Availability:** reconnect backoff, delta catch-up via REST, bounded per-connection state, clean disconnects.
- **Multi-instance:** introduce shared Socket.IO adapter and distributed presence when scaling beyond one NestJS replica.
- **Operations:** healthcheck, structured trace/correlation IDs, metrics for connections/events/errors/latency, log rotation, Docker healthchecks.
- **Testing:** unit, integration (Prisma), WS e2e, tenant isolation, unauthorized join, expired token, removal race, multi-tab disconnect, offline fallback.

## 10. Incremental milestones with exit criteria

| Phase | Deliverable | Minimum acceptance criteria |
|---|---|---|
| 0 | Contracts & schema | Dev 1 JWT and Dev 2 membership contract agreed; event names frozen |
| 1 | Local infra + seeds | NestJS/Prisma/Postgres up; seeded users; test helpers restricted to dev |
| 2 | Handshake + presence | Invalid tokens denied before joining; multi-tab first/last socket behavior tested |
| 3 | Room authorization | No cross-tenant room joins; member removal evicts live sockets |
| 4 | Friendships | End-to-end request/accept/reject/remove; race/duplicate cases tested |
| 5 | Chat persistence | Workspace/public/DM policy enforced; persist→broadcast→ack; cursor history |
| 6 | Notification center | Persisted unread count; targeted live emission; mark-read ownership checks |
| 7 | SIEM bridge | Authenticated service event→workspace alert / personal notification; dedup tested |
| 8 | Hardening | rate limiting, revoked sessions, reconnect/catch-up, Docker/Nginx WSS e2e |

## 11. Important decision log (still open)

1. One unified conversation schema vs channel-based direct messages?
2. Which roles may read or send to each workspace channel?
3. How long should global DMs, workspace DMs, notifications, and audit logs be retained?
4. Do all workspace members see the same alert stream, or are there per-role restrictions?
5. How will JWT revocation and refresh affect existing sockets?
6. Does Dev 4/5 push alerts to NestJS via authenticated webhook, broker, or internal queue?
7. Will production run a single NestJS instance initially? (Current in-memory presence assumes yes.)
8. Which user states (disabled/suspended/removed) force disconnects and history loss?

## 12. First implementation slice

**Start with `realtime` foundation before ChatGateway:**

1. Confirm `JwtPayload` and `WorkspaceMember` contracts.
2. Create `RealtimeModule`, `RealtimeGateway` (`/ws`), `PresenceService`, and connection-time JWT verifier.
3. Add local seed and test-only token generation.
4. Test valid token / missing token / invalid signature / expired token / two tabs / one tab closes / last tab closes.
5. Only then add workspace room joins and member eviction.

This order minimizes security rework and allows Dev 3 to develop independently while Dev 1/2 integrations mature.

---

### Source and reconciliation notes

The scope, services, features, file naming, original five-step user flow and developer ownership originate from the provided `brain-storming-project.md`. This version deliberately **adds proposed implementation decisions** and corrects WebSocket security subtleties (particularly the distinction between handshake authentication and `WsJwtGuard` message guards). It is a planning document, not an audit of the actual Git repository.
