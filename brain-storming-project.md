
ok i think that right but i will tell you all what i know about that project.
in Ft_trancendence project 42 CC me and 4 member work on that project.
the idea of the project is creating a centralized web application. In the real world, firewalls control network traffic, and an IDS acts like a security camera detecting suspicious activity. Our dashboard will be the single "pane of glass" that aggregates and visualizes all this security data for our user (soc admin, analyst, viewer).
the system designe (e.g with what we work?):  this is the first structure 
DefendSOC/
├── .git/
├── .github/
│ └── pull_request_template.md # Enforces your review rules before merging to main
├── apps/
│ ├── frontend/ # React + Tailwind application
│ │ ├── package.json
│ │ └── src/
│ └── backend/ # NestJS + WebSockets API
│ ├── package.json
│ └── src/
├── packages/
│ └── database/ # Shared PostgreSQL schema (Prisma/TypeORM)
│    ├── package.json
│    └── schema.sql
├── docker-compose.yml # Mandatory: Deploys all apps via a single command
├── package.json # Root pnpm workspace configuration
└── README.md # Mandatory: Project docs and 1337 team preamble
and about what we create for the intialisation of the folder backend structure designe  :
apps/backend/src/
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
│
├── prisma/
│   ├── prisma.module.ts                # @Global() module exporting PrismaService
│   └── prisma.service.ts               # Database connection lifecycle management
│
├── modules/
│   │   # ==========================================
│   │   # PART 1: AUTH & USER MANAGEMENT (Dev 1)
│   │   # ==========================================
│   ├── auth/
│   │   ├── dto/
│   │   │   ├── login.dto.ts
│   │   │   ├── signup.dto.ts
│   │   │   └── verify-2fa.dto.ts
│   │   ├── strategies/
│   │   │   └── jwt.strategy.ts         # Passport JWT extraction and validation
│   │   ├── auth.controller.ts          # /auth/signup, /auth/login, /auth/2fa/verify
│   │   ├── auth.module.ts
│   │   └── auth.service.ts             # Password hashing, JWT signing, 2FA secret generation
│   ├── users/
│   │   ├── dto/
│   │   │   ├── update-profile.dto.ts
│   │   │   └── change-password.dto.ts
│   │   ├── users.controller.ts         # /users/me, /users/:id/avatar
│   │   ├── users.module.ts
│   │   └── users.service.ts            # CRUD operations against User table
│   │
│   │   # ==========================================
│   │   # PART 2: WORKSPACE & RBAC WORKFLOW (Dev 2)
│   │   # ==========================================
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
│   │   └── workspace-members.service.ts    # Role promotions, removals, status changes
│   ├── invitations/
│   │   ├── dto/
│   │   │   ├── send-invitation.dto.ts
│   │   │   └── respond-invitation.dto.ts
│   │   ├── invitations.controller.ts   # /invitations, /workspaces/:id/invites
│   │   ├── invitations.module.ts
│   │   └── invitations.service.ts      # Invitation state transitions (PENDING/ACCEPTED)
│   │
│   │   # ==========================================
│   │   # PART 3: CHAT, DMS & REALTIME (Dev 3)
│   │   # ==========================================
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
│       └── notifications.service.ts    # Triggers on workspace invites and alert mentions
│
├── app.controller.ts                   # GET /api/health endpoint
├── app.module.ts                       # Root module combining Config, Prisma, and features
└── main.ts    
----
the full files in the src folder of the backend/  is empty and when we talk about the first separation that is :
🏗️ PART 1: User Management & Authentication (Identity - Dev 1)
🏢 PART 2: Workspace & Multi-Tenancy (Workflows & RBAC - Dev 2)
⚡ PART 3: Real-Time Engine, Chat & Social (WebSockets - Dev 3 / Bader)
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
  - viewer: can see a simple dashboard interactive parts and that viewer is the person who we can get from them the logs and check their device, server ...
  - soc admine the persone who generat the api of the linker between that device program or scripte or server i dont know but we descuse on it mnba3d ok. and can invite analysts or viewer to the workspace  and rbac and managment of the workspace, feature of the soc admine ....
  - the analyst: the persen whe can see the detaile of the logs alerts ... tahowa mn ba3d ou nhado lih dakchy li khaso
give everything i tell you about this project as a project preif in md file in proffessionnel mettode and more detaile.

---

