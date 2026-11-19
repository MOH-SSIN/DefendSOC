# DefendSOC — Master Specifications & System Architecture Brief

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
