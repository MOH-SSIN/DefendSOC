This project has been created as part of the 42 curriculum by bcahfi [, manter[, <login3>[, manter[, <login3>[...]]]]].

# DefendSOC

creating a centralized web application. In the real world, firewalls control network traffic, and an IDS acts like a security camera detecting suspicious activity. Our dashboard will be the single "pane of glass" that aggregates and visualizes all this security data for an analyst.

## DefendSOC design system

The custom design system is a Web minor candidate worth one point under §IV.1 of the ft_transcendence v21.2 subject. Its shared UI gives SOC Chat, Members, Invitations, and the other DefendSOC screens a consistent visual language.

- [Tailwind theme](apps/frontend/src/index.css) defines the dark workspace surfaces, muted and primary text, blue actions, and success, warning, and danger colors. Role indicators use amber for Owner, violet for SOC Admin, and cyan for Analyst. Connection and role badges also show text labels.
- Inter Variable is the application font. Lucide supplies the common icon style. Keep visible labels or accessible names on actions and hide decorative icons from assistive technology.
- Reuse the [shared UI components](apps/frontend/src/components/ui/) for common controls and states, and use the theme tokens when styling a new screen.

| Reusable component | Example screens |
|---|---|
| Button | SOC Chat composer, workspace invitations, member role dialog |
| Badge | SOC Chat connection status and Members status and role cells |
| Avatar | Workspace top bar and account profile |
| UserAvatar | SOC Chat messages and Friends & DMs |
| ConfirmDialog | Workspaces and Members |
| DataError | Workspace dashboard and log details |
| DataLoader | Workspace dashboard and log details |
| FilterDropdown | Workspaces and workspace logs |
| Logo | Public landing page and global sidebar |
| SearchBar | Workspaces, Members, and workspace logs |
| TypingIndicator | SOC Chat and Friends & DMs |

For the evaluation, open SOC Chat, Members, and Invitations to show the same controls and role colors in use. The module point is subject to evaluator validation.

```text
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
├── package.json # Root Bun workspace configuration
└── README.md # Mandatory: Project docs and 1337 team preamble
```

# Prisma 6:
remains the battle-tested enterprise standard that every evaluator recognizes, integrating seamlessly with standard NestJS classes and allowing your docker-compose.yml to remain the single source of truth.
```sh
cd packages/database
pnpm init
```
```json
// package.json
{
  "name": "database",
  "version": "1.0.0",
  "description": "",
  "main": "index.js",
  "scripts": {
    "test": "echo \"Error: no test specified\" && exit 1"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "type": "module"
}
```
```zsh
pnpm add @prisma/client@6
pnpm add -D prisma@6
npx prisma init = intialise prisma FD
pnpm run generate = client
pnpm run push = tables to DB
pnpm run studio = show UI DB
pnpm run seed = Post to DB data
```
✅ Full database seed finished successfully.

# Node.js

is a free, open-source runtime environment that allows developers to run JavaScript code outside of a web browser. It uses Google's ultra-fast V8 engine to execute JavaScript directly on a computer or server.

Before Node.js came along in 2009, building a web project felt like operating a team where the left hand and the right hand literally spoke entirely different languages.

## _why it was so frustrating:_

### **1. Two Different Types of Programmers**
Because JavaScript only worked inside the web browser (the client side), you could not use it to talk to a database or handle security.
A software team was strictly divided into two worlds:

- **The Frontend Developer:** Wrote JavaScript, HTML, and CSS. Their job making things look good and adding button animations in the browser.
- **The Backend Developer:** Wrote PHP, Java, Python, or Ruby. Their job managing the server and databases.

### **2. Sharing Code Was Impossible**
Imagine you are building an online store. Both the backend server and the frontend browser need to check if a user typed a valid email address.
- **Before Node.js:** The frontend developer would write a validation rule in JavaScript. Then, the backend developer write the exact rule in PHP or Java.
- **The Nightmare:** If the email rule changed later, you had to remember to update it in two different files, written in two different languages.

### **3. The "Brick Wall" Communication Gap**
Frontend developers had to bundle up their data:
- transform it into a universal format (like XML or text).
- throw it over a "brick wall" to the server.
- The backend developer write heavy code to catch that data, unpack it, translate it into PHP/Java, and process it.

**How Node.js Fixed All of This**
In short: Before Node.js, working on a web project was slow and fragmented because the browser and the server lived in entirely separate universes. Node.js united them under one single language: JavaScript.


---


# V8 Engine in Node.js

The V8 engine is a core component of Node.js that executes JavaScript code. It compiles JavaScript directly into machine code to improve performance and execution speed. While Node.js provides the runtime environment and APIs, the actual execution of JavaScript is handled by the V8 engine.

- written in C++, designed to efficiently execute JavaScript code.
- Used in both Google Chrome and Node.js, enabling JavaScript to run in browsers and on the server side.
- Compiles JavaScript directly into machine code, which improves execution speed compared to traditional interpretation.

![alt text](Readme_img/V8_work.png)

The V8 engine enables fast and efficient execution of JavaScript in Node.js by compiling code directly into machine code.

- Compiles JavaScript into machine code at runtime using **Just-In-Time (JIT) compilation** for faster execution.
- Optimizes frequently executed code to improve performance.
- Automatically manages memory through **garbage collection**, reducing memory leaks.
- Supports modern JavaScript (ES6+) features such as classes, promises, template literals, and async functions.
- Works with Node.js's non-blocking architecture to handle multiple operations efficiently.
- Enables high-performance execution for applications handling large numbers of requests.

## **V8 Optimization Techniques**

V8 uses a variety of optimization techniques to improve the performance of JavaScript execution in Node.js:

- **JIT Compilation:** V8 compiles JavaScript into machine code at runtime to improve execution speed.
- **In-place Updates:** Updates memory objects directly, reducing memory allocation overhead.
- **Inline Caching:** Optimizes property lookups by caching frequently accessed object properties.

### Version Control System (VCS)

A Version Control System (VCS) is a tool used in software development and collaborative projects to track and manage changes to source code.

- Tracks and records changes to the codebase, maintaining a structured project history.
- Allows multiple developers to collaborate on the same project without overwriting each other's work.
- Developers access and update a central repository, where project files are stored.
- Enables teams to share updates and revert to earlier versions of the project when needed.

---


# PostgreSQL

often called Postgres is a free, open-source relational database management system used to store, manage, and query data.

- **Object-Relational**: It combines traditional relational tables (rows and columns) with object-oriented features like custom data types and inheritance.
- **SQL Compliant**: It uses and extends the standard Structured Query Language (SQL).
- **ACID Compliant**: It ensures reliable transactions with Atomicity, Consistency, Isolation, and Durability.

---


# Scaffold the NestJS Backend:

```sh
npx @nestjs/cli new backend --strict --skip-git --package-manager pnpm
```

## The 3 Building Blocks of Any Feature in NestJS

```sh
HTTP Request ---> Controller ---> Service ---> PrismaService ---> PostgreSQL
                      |                |
                Routing & DTO    Business Logic
                (@Get, @Post)    (Validation, hashing...)
```

## The Technical Machinery

....
....
....
....

## Kifach import { PrismaClient } from 'database-nest' khddama f l-Monorepo

3lach khddama bla matkoun f npm registry?pnpm workspaces:

- In _pnpm-workspace.yaml_, tell pnpm bli packages/database in package in workspace.
- In apps/backend/package.json, 3ndek "database": "workspace:\*". pnpm kaydir symlink (hardlink / OS filesystem link):
  - apps/backend/node_modules/database kat-pointer direct 3la packages/database/.
  - In packages/database/index.ts:
  ```ts
  export * from "./generated/client/client";
  ```
  hadchy 3lach mli kadir _import { PrismaClient } from 'database-nest'_, Node.js o TypeScript kay9raw direct l-types o engine li t-generaw b _prisma generate_ f _packages/database_!

```ts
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
└── main.ts                             # Global pipes, CORS, shutdown hooks, port setup
```

---


## Command to start New DefendSoc:

1. Ensure you have Docker and Docker Compose installed.
2. Clone the DefendSOC repository to your local machine.
3. Navigate to the root directory of the cloned repository.
4. Run the following command to start the entire environment:

```zsh
pnpm install # confirm all dependencies are installed
make up-database # Start the PostgreSQL database container.
make show-database-logs # View the logs of the PostgreSQL database container.
make exec-database # Access the PostgreSQL database container for direct interaction.

pnpm run db:generate # Generate the Prisma client based on the schema.
pnpm run (db:push || db:migrate) # Push the schema changes to the database or apply migrations.
pnpm run db:seed     # Seed the database with initial data.
pnpm run db:studio   # Open Prisma Studio to view and manage your database.
pnpm run backend:dev # Start the backend service in development mode.
```

---


## Json Web Token;

```bash
# generate generate a cryptographically strong JWT secret key directly from your terminal
python3 -c "import secrets; print(secrets.token_hex(64))"
```

---


## Create the Backend Dockerfile

To containerize your NestJS API within your pnpm monorepo, you must create a multi-stage Dockerfile. This builds the TypeScript code and Prisma client in a temporary environment, then copies only the necessary execution files to a lightweight production image.

### Stage 1: The Builder Stage (The "Factory")

This stage exists only during docker compose build and is thrown away when done.

**Loads all heavy tools**: Compilers, pnpm, TypeScript, Prisma CLI, and full development packages (devDependencies).

**Does the heavy compilation:**

- Installs all packages across your monorepo workspace.
- Generates the Prisma Client (pnpm --filter database run generate).
- Compiles raw NestJS TypeScript into pure JavaScript (dist/).

**The result:** a working dist/ folder & compiled Prisma modules, & hundreds of megabytes of caches, source files, and tools you will never need at runtime.

### Stage 2: The Runner Stage (The Production Container)

This is the only container that actually gets saved as an image and started by Docker Compose.

- **Starts fresh:** Takes a clean, minimal Linux image (node:22-alpine).
- **Grabs only finished artifacts:** Using COPY --from=builder /app ./, it takes the compiled code and runtime dependencies from Stage 1.
- **Runs the server:** It executes node dist/main.js (or pnpm run start:prod).
- **Discards the rest:** The compiler, raw TypeScript files, and builder environment disappear completely.

**_Why Teams Do This_**

- **Dramatically Smaller Image Size:** A single-stage container with all dev tools, source code, and caches can easily weigh 1.2 GB to 2 GB. A multi-stage container is typically around 150 MB to 250 MB.
- **Security:** If an attacker breaches the running backend container, they find only compiled JavaScript files. They do not find compilers, development tools, or raw source code.
- **Fast Startup:** Lightweight images start faster and consume less RAM on the host machine.

---

# Conventional Commits:

It is a strict rulebook for writing commit messages that makes your Git history readable, searchable, and professional.

- often popularized by the Angular framework team.
- When look at your _git log_, seeing this format signals like a real engineering team, not just a group of students pushing chaotic code.

---

## the anatomy of that commit message:

_type(scope): description_

**1. The type (feat)**
what kind of work was done at a :

- **feat:** A new feature (e.g., feat: add Google OAuth login).
- **fix:** A bug fix (e.g., fix: resolve JWT expiration crash).
- **chore:** Maintenance, dependencies, or configuration changes that don't touch production code (e.g., chore: update Prisma to version 6).
- **build:** Changes to the build system, Docker, or Makefiles (e.g., build: update docker-compose healthchecks).
- **docs:** Documentation updates like README changes (e.g., docs: add API endpoints to readme).
- **refactor:** Rewriting code without changing its external behavior (e.g., refactor: clean up user service logic).

- **2. The (scope):**
  This highly recommended for a monorepo. It tells your team where the change happened.
  - If Dev 1 fixes a login issue, they write: fix(auth): ...
  - If Dev 3 adds direct messaging, they write: feat(chat): ...
  - Because your push set up the entire foundation, we used (core) or (root).

- **3. The description:**
  Imperative summary of what the commit does.
  - Rule: Always write it as a command. Use "add route".
  - Rule: Keep it lowercase and do not put a period at the end.

---

# follows this exact daily cycle:
- git **clone** the repository.
- **Update Local:** git checkout main -> git pull origin main.
- **Branch Out:** Create a specific branch for the task (e.g., git checkout -b feat/jwt-auth).
- **Code & Commit:** Write code and commit using *Conventional Commits*.
- **Push Branch:** git push origin feat/jwt-auth.
- **Open PR:** Go to GitHub and open a Pull Request against main.
- **Review:** Bader & (...) review the PR. If it looks good, we merge it.
- **Sync:** Everyone pulls the updated main to get the new code.

---

# .gitignore :

a .gitignore is a preventative blacklist, not an inventory of files that currently exist on your computer.
protects your repository from three critical failures:

- **Security Leaks:** It strictly blocks all .env and local variable files from being committed, preventing your JWT_SECRET and DATABASE_URL from leaking.
- **Monorepo Bloat:** It prevents the custom-generated Prisma client (packages/database/generated/client/) and redundant nested node_modules/ from being pushed to Git, which would otherwise cause massive merge conflicts and slow repository cloning.
- **Cross-Platform Clutter:** It strips out operating system artifacts (.DS_Store) and IDE settings (.vscode/), ensuring that developers on macOS, Linux, and Windows don't accidentally overwrite each other's local workspace preferences.

## how Git interprets the dist/ rule:

- **dist/ (Without a slash at the start):** This tells Git to ignore any folder named dist anywhere in your entire monorepo.
  It will automatically ignore apps/backend/dist, apps/frontend/dist, packages/database/dist, and any other nested folder with that exact name.
- **/dist/ (With a slash at the start):** If you added a slash at the beginning, it would mean "strictly ignore the dist folder at the very root of the project, but allow apps/backend/dist to be committed."
  > _Note: writing just dist/ is the perfect way to blanket-ban all compiled outputs across the entire workspace with a single line._


---









## 1. Monorepo Folder Structure (Polyglot Monorepo)
Keeping a Monorepo (DefendSOC/) does not break microservice rules. Google, Uber, and Netflix keep hundreds of microservices in a single repository so the whole stack boots with a single docker compose up --build command (mandatory for 42 ft_transcendence).

What makes them microservices is runtime and data isolation, not separate Git repos:
```sh
DefendSOC/
├── apps/
│   ├── frontend/            # React + Tailwind (Devs 1, 2, 3)
│   ├── backend/             # NestJS Core Service: Auth, RBAC, Chat, WebSockets (Devs 1, 2, 3)
│   └── siem-service/        # FastAPI Service: Log Ingestion, SIEM Engine (Mohcine & Ismail)[cite: 2, 8]
│       ├── app/
│       ├── requirements.txt
│       └── Dockerfile
├── packages/
│   └── database/            # Prisma Schema ONLY for NestJS Core DB (database-core)
├── nginx/
│   └── nginx.conf           # API Gateway routing /api/v1/core vs /api/v1/siem
└── docker-compose.yml       # Orchestrates all containers & separate DBs
```

## 2. Rule #1: Strict Database Isolation (No Shared DB)
FastAPI must NEVER connect to the NestJS PostgreSQL database (defendsoc-db), and NestJS must never query FastAPI's database.

- NestJS (backend) postgres-core (Prisma)
  - User, Workspace, WorkspaceMember, Channel, Message, Friendship, Notification, SocIncident (Triaged Alerts)
- FastAPI (siem-service) siem-db (Separate Postgres or Elasticsearch/SQLite)
  - RawLogs, NormalizedEvents, DetectionRules, ActiveApiKeys

> How they link data without Foreign Keys: FastAPI stores workspace_id as a plain UUID string on every log. It does not need a SQL foreign key to the workspaces table in NestJS.

## 3. Rule #2: Solving the "Shared JWT Secret"
If FastAPI has the JWT_SECRET, a vulnerability in FastAPI could allow someone to forge Admin JWT tokens for NestJS.

- Option A: Asymmetric Key Pair (RS256 — Public / Private Key) ⭐ RecommendedInstead of a single shared JWT_SECRET string, Dev 1 configures NestJS JwtModule to use an RSA Key Pair:

  - NestJS (Identity Provider): Holds the PRIVATE_KEY. Only NestJS can sign and issue JWT tokens when a user logs in.
  - FastAPI (Resource Server): Only holds the PUBLIC_KEY (or fetches it from NestJS via GET /api/v1/auth/.well-known/jwks.json).
  - Why this is true Microservices: FastAPI can mathematically verify that a token was signed by NestJS and read the payload (user_id, workspaces: [{ id, role }]), without ever knowing the private secret or being able to mint tokens.
  
- Option B: API Gateway Auth (auth_request via Nginx)
  When the React frontend requests SIEM analytics (GET /api/v1/siem/logs?workspaceId=123), Nginx intercepts the call, asks NestJS (GET /api/v1/auth/validate) if the user's token and workspace role are valid, and then forwards the request to FastAPI with trusted headers (X-User-Id, X-Workspace-Role: ANALYST). FastAPI doesn't touch JWTs at all!


## 4. Rule #3: How the Two Services Communicate (The 3 Data Flows)

In your DefendSOC architecture, NestJS and FastAPI only need to talk in **three specific moments**. We use **Event-Driven / Webhook / Broker** patterns so neither service blocks the other:

### Flow 1: Admin Generates a Device API Key (NestJS $\rightarrow$ FastAPI)

When a SOC Admin creates a `WorkspaceApiKey` in NestJS to link a client firewall:

* **How it works:** NestJS saves the key metadata in its DB and sends an internal event (via **Redis Pub/Sub** or an internal REST webhook `POST http://siem-service:8000/internal/api-keys` authenticated with a `SERVICE_TO_SERVICE_TOKEN` header) containing `{ workspace_id, key_hash, is_active: true }`.


* **Result:** When a client firewall ships raw logs to FastAPI (`POST /api/v1/siem/ingest`), FastAPI checks its **own local database** for `key_hash`. It works at 10,000 logs/sec even if NestJS is temporarily restarting!

### Flow 2: SIEM Detects an Intrusion / Alert (FastAPI $\rightarrow$ NestJS)

When Mohcine & Ismail's FastAPI engine analyzes logs and detects an attack (e.g., SSH Brute Force):

* **How it works:** FastAPI fires an asynchronous HTTP Webhook (`POST http://backend:3166/api/v1/internal/alerts`) or publishes to a **Redis Pub/Sub** channel (`soc.alerts.new`).


* **Payload Contract:**
```json
{
  "workspaceId": "uuid-of-workspace",
  "title": "SSH Brute Force Detected",
  "severity": "CRITICAL",
  "sourceIp": "192.168.1.50",
  "rawLogReferenceId": "fast_api_log_id_999"
}

```


* **Result:** Bader's NestJS backend catches this webhook, saves the `SocIncident` in `postgres-core`, and immediately broadcasts `alert.new` over Socket.IO to the online Analysts in `workspace_${workspaceId}`.



### Flow 3: Analyst Views Raw SIEM Logs & Charts on React (React $\rightarrow$ FastAPI)

When an Analyst opens the SIEM Analytics page in React:

* React does **not** ask NestJS for raw logs.
* React calls `GET https://localhost/api/v1/siem/logs?workspaceId=...`.


* **Nginx** routes `/api/v1/siem/*` directly to `http://siem-service:8000`.
* FastAPI verifies the user's Public Key JWT (checking they belong to `workspaceId`), queries its own `siem-db`, and returns the charts/logs directly to React.


app = FastAPI(title="DefendSOC Logs API")

@app.get("/health")
def health():
    return {"status": "ok"}
---
