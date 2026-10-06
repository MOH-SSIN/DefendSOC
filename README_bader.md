# DefendSOC

creating a centralized web application. In the real world, firewalls control network traffic, and an IDS acts like a security camera detecting suspicious activity. Our dashboard will be the single "pane of glass" that aggregates and visualizes all this security data for an analyst.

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

# Step 1: Initialize the Root Workspace

- mkdir -p apps packages/database .github/workflows
  . The -p (Parents) Flag: instructs the terminal to create the entire nested directory
  path at once with a check.
  . Directory: This is a strictly reserved folder path that GitHub actively monitors.
  is the location for CI/CD & automation scripts.
- git init -> Initialize repo directories.
- bun init -y -> |-y = yes: skips interactive terminal questionnaire `name, version`|
  . Generates the foundational files needed for a JavaScript/TypeScript
  project, most importantly creating the base package.json file.
  , bunx: which is an independent alternative to Node.js and npm, but it still
  downloads and runs packages from the public npm registry.

  ````json
  // workspaces array so Bun knows how to link your folders
  "workspaces": [
    "apps/*",
    "packages/*"
  ],```

  ````

- bun create vite frontend --template react-ts -> React frontend.
  . Bun runtime, which acts as a high-speed workspace orchestrator
  instead of traditional npm.
  . Uses Vite, a modern and ultra-fast build tool, to automatically
  scaffold the boilerplate code for your project.
  . Configures the new project right out of the box to use React as
  the UI framework and TypeScript as the programming language.
- bunx @nestjs/cli new backend --strict --skip-git --package-manager npm
  . bunx: It lets you run command-line tools from the npm registry without
  installing them globally on your computer first.
  . || checks local package & downloads it temporarily\caches if it is missing ||
  .
- mkdir apps packages packages/database
  . cd database && bun init -y
- .env.example: file acts safe template containing empty keys, fulfilling mandatory
  project for credential management.
- .gitignore: Excludes node_modules/, dist/, .next/, .env\* and container caches to
  guarantee repository security.
- docker-compose.yml: Binds the postgres database container to internal networks while
  exposing frontend (port 80/443 via reverse proxy) and backend gateway endpoints.
  . can execute docker compose up --build with zero manual environment preparation.

# Step 2: Database Schema & Docker Orchestration

we must configure the shared packages/database & write the docker-compose.yml file to
boot up PostgreSQL, NestJS, and React simultaneously.

## 1. Initialize Prisma in the Shared Database Package

use Prisma as the ORM to define the tables.

-

```zsh
mkdir -p packages/database
# installs the Prisma CLI (Command Line Interface) as a development dependency (-d).
# This is the engine that reads your schema file, checks it for errors, and translates
#  it into the raw SQL commands that will eventually create your PostgreSQL tables.
# You only use this tool while coding, not in production.
bun add -d prisma
# installs the actual query library that your NestJS backend will use while the server
# is running. When you eventually run prisma generate, Prisma will read your schema and
#  write custom, strictly-typed TypeScript code into this client.
bun add @prisma/client
# The bunx prefix tells Bun to execute the CLI tool you just installed. This specific
# command generates two things in your current folder: a prisma/schema.prisma file
# (which is the empty blueprint we will paste our tables into) and an .env file
# for your database connection string.
bunx prisma init
```

```json
{
  "name": "database",
  "version": "1.0.0",
  "private": true,
  "main": "index.ts",
  "types": "index.ts",
  "exports": {
    ".": "./index.ts",
    "./prisma": "./prisma"
  },
  "scripts": {
    "generate": "prisma generate",
    "push": "prisma db push",
    "migrate": "prisma migrate dev",
    "seed": "bun run prisma/seed.ts"
  },
  "dependencies": {
    "@prisma/client": "^6.4.1"
  },
  "devDependencies": {
    "prisma": "^6.4.1"
  },
  "prisma": {
    "seed": "bun run prisma/seed.ts"
  }
}
```

```sh
# 1. Install pinned Prisma dependencies
cd packages/database
bun install

# 2. Push schema tables to your running PostgreSQL container
DATABASE_URL="postgresql://bader:bader_secure_password@localhost:5432/bader_db?schema=public" bun run push

# 3. Generate the TypeScript PrismaClient
bun run generate

# 4. Link workspace globally from root
cd ../..
bun install
```

**WHY**:

- schema.prisma file is incredibly easy for pedagogical staff to read during a defense, acting almost like a living Entity-Relationship Diagram. Drizzle's TypeScript-heavy schema declarations are powerful but harder to parse visually under pressure.
- NestJS has massive, officially documented, first-class support for Prisma. Integrating Drizzle with NestJS requires writing more manual boilerplate for dependency injection and module scoping.
- Prisma instantly generates a unified TypeScript client. You define your models once in packages/database, run prisma generate, and both your NestJS backend and React frontend can instantly import those exact relational types.
- Drizzle is objectively faster at runtime, doesn't rely on an underlying Rust engine, and gives you exact SQL control.
- proving concurrency and Role-Based Access Control (RBAC) without data corruption is the primary goal.

![alt text](Information/prisma.drizzle.png)

The Three Core Parts of Prisma

- schema.prisma: A custom, declarative language where you define your database tables, columns, and relationships in a single, highly readable file.
- Prisma Client: An auto-generated, type-safe query builder. Whenever you update your schema, Prisma generates a customized TypeScript client tailored exactly to your database structure.
- Prisma Migrate: A command-line tool that reads your schema and automatically generates the necessary SQL migration files to update your actual database.
  Note: Prisma Studio, a built-in GUI that opens in your browser to let you view and edit your database rows manually.

_packages/database folder already contains a prisma.config.ts file and several hidden directories (.agents, .claude, .cursor, .devin). These specific folders indicate that an AI coding assistant (like Cursor or Devin) has automatically scaffolded custom "skills" or context rules to help it write and understand Prisma code within your workspace._

2. Draft the Root docker-compose.yml

# Node Js:

Node.js is a server-side runtime environment that allows you to write backend applications using JavaScript.

Before Node.js was created in 2009, JavaScript could only run inside a web browser (like Chrome or Firefox) to make websites interactive. Node.js took the ultra-fast JavaScript engine out of Google Chrome (the V8 engine) and bundled it with some C++ libraries so it could run directly on your computer's operating system.

This meant developers could finally use JavaScript to build web servers, read files, and connect to databases—just like they could with Python, PHP, or Java.

![alt text](Information/nodejs.png)

**What is it used for?**

- REST APIs and Web Servers: (Like the backend for your SOC dashboard or a SaaS application).
- Real-time Applications: Chat applications, multiplayer games, and live data streaming (using WebSockets).
- Command Line Tools & Tooling: Things like npm, Webpack, or Vite are all powered by Node.js.

**Node.js Event Loop Execution Phases**
![alt text](Information/node_architecture.png)

### 1. The Containerized Database Engine:

Here is how professional development teams solve this exact problem:

- **Isolated Sandboxes**: Every developer on your team runs their own separate database container. This is an intentional security and workflow design so developers do not overwrite or break each other's active tests.

- **Sharing the Blueprint (Git)**: Instead of sharing the physical data, share the database structure (the schema.prisma and SQL migration files). When pull main branch, their local Docker containers instantly read the migrations and build the exact same empty tables from the them.

- **Database Seeding (The Solution)**: To ensure everyone has the exact same dummy data, write a Seed Script (seed.ts). simple TypeScript file that automatically injects identical fake data into the database. When a teammate boots up their empty container, they run bunx prisma db seed, and their local database is instantly populated with the exact same test data you are using.

#### Step 1: The Container Definition

- define the isolated PostgreSQL engine.
- The healthcheck block is a critical DevOps safeguard; it forces your future NestJS backend to wait until the database is fully ready to accept connections before booting, preventing crash loops.

```yml
database:
  image: postgres:16-alpine # lightweight and fast to boot.
  container_name: defendsoc-db
  restart: unless-stopped # stay off if you explicitly type docker compose down
  environment: # pulls .env datato automatically create root administrator and generate
    # the blank bader_db database.
    POSTGRES_USER: ${POSTGRES_USER}
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    POSTGRES_DB: ${POSTGRES_DB}
  ports:
    # The :-5432 syntax means "use the variable from the .env file, but if it is missing, default to 5432."
    - "${POSTGRES_PORT:-5432}:5432" # Because of this port mapping, you can run Prisma commands on your host machine targeting
    # localhost:5432, and the traffic goes straight into the container.
  volumes:
    - defendsoc_pg_data:/var/lib/postgresql/data
  # This is a safeguard for passing single-command deployment.
  # - When run docker compose up to launch the whole project.
  # - NestJS backend will boot in milliseconds, but Postgres takes a few seconds to initialize its files.
  # - If NestJS tries to connect before Postgres is ready, the backend will crash.
  # - This block executes the native pg_isready command inside the container every 5 seconds.
  # - Later, we will configure your backend container to "wait" until this specific health check passes before it turns on.
  healthcheck:
    test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
    interval: 5s
    timeout: 5s
    retries: 5
```

#### Step 2: Link the Database Package to the Backend

- tell the NestJS backend that it is allowed to import code from your packages/database folder.

```json
"dependencies": {
    ...
    "database": "workspace:*"
  },
```

- Because you added "database": "workspace:\*" to the backend's dependencies, Bun knows not to search the public npm registry for this package. Instead, it wires your local folders together automatically without requiring you to publish anything to the internet.
- You do not need to constantly reinstall or rebuild the database package while developing; the backend simply reads the live files directly from your workspace.

```sh
packages/database/
├── .gitignore
├── index.ts
├── package.json
└── prisma/
    ├── schema.prisma
    └── seed.ts
```

# jwt Token:

```bash
# generate generate a cryptographically strong JWT secret key directly from your terminal
python3 -c "import secrets; print(secrets.token_hex(64))"
```

# PostgreSQL

often called Postgres is a free, open-source relational database management system used to store, manage, and query data.

- **Object-Relational**: It combines traditional relational tables (rows and columns) with object-oriented features like custom data types and inheritance.
- **SQL Compliant**: It uses and extends the standard Structured Query Language (SQL).
- **ACID Compliant**: It ensures reliable transactions with Atomicity, Consistency, Isolation, and Durability.

# Docker:

- docker images =
- docker image prune -a =
- docker ps =
- docker compose logs database / docker logs defendsoc-db
- asking the Compose orchestrator / bypassing Compose ask Docker engine
- bun pm cache rm = Destroy the Corrupted Cache: Clear Bun's global package manager cache to eliminate any broken v8 ghost files.
- rm -rf node_modules bun.lockb = Delete the broken local installation state.
```
# Ensure you are inside the database package
cd packages/database

# 1. Destroy any corrupted modules and lockfiles
rm -rf node_modules bun.lockb

# 2. Clear Bun's global cache to kill the v8 release candidate ghost
bun pm cache rm

# 3. Reinstall the locked 7.10.0 dependencies
bun install

# 4. Generate the TypeScript client
bun generate

# 5. push the tables to the client
bun push

#6. Prisma 7 Driver Requirement: You are using Prisma version 7.10.0. Starting in Prisma v7, they made a massive architectural change: Prisma no longer includes a built-in database driver. It strictly requires you to install a separate "Driver Adapter" (like the pg library) to connect to PostgreSQL. That is why your seed.ts is crashing with 'A driver adapter is required'.
bun add pg @prisma/adapter-pg
bun add -d @types/pg

installed @prisma/client-runtime-utils@7.10.0
bun add @prisma/client@7.10.0 @prisma/client-runtime-utils@7.10.0

it physically deletes the saved PostgreSQL volume so it forgets the old passwords
docker compose down -v

docker exec -it defendsoc-db = the container
var/lib/postgresql/
psql -U defendsoc_admin -d defendsoc_db = the database with the env root.
bader_db=# SELECT * FROM "User";
bader_db=# SELECT * FROM "Organization";
```









# Prisma 6
Prisma 6 is the battle-tested, undisputed standard used across enterprise monorepos from 2023 through 2025. It requires zero messy driver adapters, zero experimental prisma.config.ts files, and runs perfectly on a standard schema.prisma file.
```bash
# 1. Clear Bun's global package cache
bun pm cache rm

# 2. Create the entire database folder.
rm -rf packages/database
mkdir -p packages/database/prisma

cd packages/database
touch package.json index.ts prisma/schema.prisma prisma/seed.ts

# This single line allows your NestJS backend and React frontend to globally import the database types:
export * from '@prisma/client';
```






1. Node.js (The Engine)
JavaScript was originally designed to run only inside web browsers. Node.js took the V8 JavaScript engine out of Google Chrome and wrapped it in a C++ server environment so it could interact with your operating system, file system, and network.

How it works: Node.js operates on a single-threaded "Event Loop." Instead of spawning a heavy, memory-consuming OS thread for every user (like traditional Java or PHP servers), Node delegates heavy I/O tasks (like database queries) to the background and keeps the main thread free to handle new events.

DefendSoc Context: This event-driven, non-blocking architecture is exactly why Node is the industry standard for real-time applications. When 50 students are spamming your global chat channel and two are playing a 60-FPS Pong match, Node.js can easily multiplex those thousands of WebSocket events on a single thread without memory leaks.

2. pnpm (The Supply Chain)
To build this project, you will download thousands of pre-written code packages (dependencies) from the internet. Traditional package managers (npm or yarn) copy every downloaded package directly into your project folder. If you have a monorepo with a frontend, backend, and database package, npm will duplicate the same dependencies three times, bloating your disk and slowing down builds.

How it works: pnpm uses a global store on your machine and creates strict, hard-linked symlinks to your project.

DefendSoc Context: Because pnpm uses strict dependency resolution (preventing "phantom dependencies" where code accidentally relies on unlisted packages), it guarantees that when a 42 evaluator runs docker-compose up --build, your containers will compile flawlessly without random "module not found" crashes.

3. NestJS (The Architecture)
Node.js is powerful but chaotic. It gives you a raw HTTP server and walks away, offering zero opinions on how to organize your files. Left unchecked, developers write "spaghetti code" where database logic, security validation, and WebSocket broadcasts are all jammed into a single file.

How it works: NestJS is a framework built on top of Node.js that enforces a strict, modular, enterprise-grade architecture inspired by Angular. It forces you to write code using Dependency Injection (DI) and heavily utilizes TypeScript decorators (@Get(), @Injectable()).

DefendSoc Context: To pass the strict 42 defense, your app cannot crash if a user sends bad data. NestJS allows us to isolate our AuthModule, ChatModule, and GameModule. If the chat system encounters an error, the modular boundary ensures the live Pong game continues unaffected. 


<!-- Nest js -->
## 1. Scaffold the NestJS Backend:
```sh
npx @nestjs/cli new backend --strict --skip-git --package-manager pnpm
```
# The 3 Building Blocks of Any Feature in NestJS
```sh
HTTP Request ---> Controller ---> Service ---> PrismaService ---> PostgreSQL
                      |                |
                Routing & DTO    Business Logic
                (@Get, @Post)    (Validation, hashing...)
```
## The Technical Machinery
F C++ ola Express, nta li kat-manage lifecycles o instances.
```ts
const app = express();
const prisma = new PrismaClient(); // Nta li kat-instancier
app.get('/users', async (req, res) => { ... });
```
NestJS do that with 3 mechanisms:
- **Decorators & Reflection (reflect-metadata):**
in TypeScript, decorators b7al @Injectable(), @Controller(), @Module() machi ghir decoration.
....
....
....
....
#### Kifach import { PrismaClient } from 'database' khddama f l-Monorepo
3lach khddama bla matkoun f npm registry?pnpm workspaces:
- In *pnpm-workspace.yaml*, tell pnpm bli packages/database in package in workspace.
- In apps/backend/package.json, 3ndek "database": "workspace:*". pnpm kaydir symlink (hardlink / OS filesystem link):
  - apps/backend/node_modules/database kat-pointer direct 3la packages/database/.
  - In packages/database/index.ts:
  ```ts
    export * from './generated/client/client';
  ```
  hadchy 3lach mli kadir *import { PrismaClient } from 'database'*, Node.js o TypeScript kay9raw direct l-types o engine li t-generaw b *prisma generate* f *packages/database*!  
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

### command to start you own Version of DefendSOC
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

```bash
# generate generate a cryptographically strong JWT secret key directly from your terminal
python3 -c "import secrets; print(secrets.token_hex(64))"
```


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


***Why Teams Do This***

- **Dramatically Smaller Image Size:** A single-stage container with all dev tools, source code, and caches can easily weigh 1.2 GB to 2 GB. A multi-stage container is typically around 150 MB to 250 MB.
- **Security:** If an attacker breaches the running backend container, they find only compiled JavaScript files. They do not find compilers, development tools, or raw source code.
- **Fast Startup:** Lightweight images start faster and consume less RAM on the host machine.






Prisma 6 remains the battle-tested enterprise standard that every evaluator recognizes, integrating seamlessly with standard NestJS classes and allowing your docker-compose.yml to remain the single source of truth.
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




# .gitignore :
a .gitignore is a preventative blacklist, not an inventory of files that currently exist on your computer.
protects your repository from three critical failures:
- **Security Leaks:** It strictly blocks all .env and local variable files from being committed, preventing your JWT_SECRET and DATABASE_URL from leaking.
- **Monorepo Bloat:** It prevents the custom-generated Prisma client (packages/database/generated/client/) and redundant nested node_modules/ from being pushed to Git, which would otherwise cause massive merge conflicts and slow repository cloning.
- **Cross-Platform Clutter:** It strips out operating system artifacts (.DS_Store) and IDE settings (.vscode/), ensuring that developers on macOS, Linux, and Windows don't accidentally overwrite each other's local workspace preferences.  

### how Git interprets the dist/ rule:
- **dist/ (Without a slash at the start):** This tells Git to ignore any folder named dist anywhere in your entire monorepo.
It will automatically ignore apps/backend/dist, apps/frontend/dist, packages/database/dist, and any other nested folder with that exact name.
- **/dist/ (With a slash at the start):** If you added a slash at the beginning, it would mean "strictly ignore the dist folder at the very root of the project, but allow apps/backend/dist to be committed."
> *Note: writing just dist/ is the perfect way to blanket-ban all compiled outputs across the entire workspace with a single line.*

```ts
node_modules/
.pnpm-store/
dist/
build/
.env
# ==========================================
# 4. Prisma Generated Client
# ==========================================
# If pushed, it causes OS-mismatch errors during docker-compose up
packages/database/generated/
# ==========================================
# 5. OS & Editor Junk (Common in 1337 iMacs)
# ==========================================
.DS_Store
.vscode/
*.swp
*~
# ==========================================
# 6. Logs & Debugging
# ==========================================
*.log
coverage/
```