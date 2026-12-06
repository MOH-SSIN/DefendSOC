# DefendSOC — Project Requirements and Implementation Map

**Project:** ft_transcendence (42 Network)
**Product:** DefendSOC — a collaborative Security Operations Center (SOC) and telemetry dashboard
**Normative assignment reference:** `en.subject.pdf`, ft_transcendence subject v21.2
**Repository:** this monorepo

> This document separates requirements stated by the 42 subject from DefendSOC's own product and architecture decisions. A feature appearing in source code is evidence of implementation, not proof that it passes evaluation. Items marked “verify” still need a working demonstration or test.

## 1. Product purpose

DefendSOC is a multi-user web application for organizing SOC work. It combines account management, multi-tenant workspaces and role controls, security-log and alert views, workspace invitations, friendships, direct messages, notifications, and live presence. The telemetry stack uses Wazuh and Python services; the core application uses React, NestJS, PostgreSQL, Prisma, Socket.IO, and Nginx.

The project-specific design separates two data domains:

- **Core application (DB1):** accounts, workspaces, memberships, invitations, friendships, channels, messages, and notifications. NestJS accesses this database through Prisma.
- **Telemetry (DB2):** workspace tokens, log records, alerts, and file cursors. FastAPI and the correlation reader access this database through SQLModel.
- The Python API asks NestJS to validate user/workspace access. NestJS issues workspace ingestion tokens; raw high-volume telemetry is kept out of DB1.
- Nginx is the intended public entry point. Internal Compose service-to-service traffic may use HTTP; browser or external-client traffic must use HTTPS under the 42 subject.

The 42 subject defines the evaluation requirements. DefendSOC's SOC roles and features below are the team's product specification; they do not replace the 42 rubric.

## 2. Status legend

- **Present in source:** corresponding code, configuration, route, or page exists.
- **Partial:** some of the requirement is implemented, but at least one stated behavior is missing or unclear.
- **Verify:** source suggests support, but a runtime, browser, concurrency, or evaluation demonstration is still needed.
- **Not found:** no matching implementation was found in the reviewed project files.

No status in this document means the feature has passed a build, test suite, security review, or peer evaluation unless that verification is explicitly recorded.

## 3. Mandatory requirements from the 42 subject

These requirements apply to the project regardless of which optional modules are selected.

| Subject requirement | DefendSOC evidence / current status |
|---|---|
| A web application with a frontend, backend, and database | **Present in source:** React/Vite frontend, NestJS and Python/FastAPI services, PostgreSQL databases. Verify the complete deployment flow. |
| Git history with meaningful commit messages, contributions from all members, and visible work distribution | **Verify:** Git history contains multiple contributors. The root README must explain who did what and the distribution must be clear during evaluation. |
| Containerized deployment that starts with one command | **Present in source:** Docker Compose and `make up` (`docker compose up --build -d`). Verify on a clean machine with the documented environment and certificates. |
| Compatibility with the latest stable Google Chrome | **Verify:** run the complete user flows in Chrome and record the tested version. |
| No JavaScript warnings or errors in the browser console | **Verify:** inspect the console during the major user flows, including authenticated and real-time flows. |
| Accessible, relevant Privacy Policy and Terms of Service pages; they cannot be placeholders | **Present in source:** React pages and routes exist. **Verify:** review their actual content and make sure links are easy to find from the application. |
| Multiple users active simultaneously, without conflicting actions, corruption, or race conditions; reflect applicable updates live | **Partial / verify:** authenticated Socket.IO, presence, persisted messages, notifications, and multi-tab tracking exist. Run concurrent-user scenarios and inspect database uniqueness/transaction behavior before claiming race safety. |
| Responsive, clear, accessible frontend | **Partial / verify:** React and Tailwind UI are present. Responsiveness and accessibility conformance have not been demonstrated by this review. |
| Use a CSS framework or styling solution | **Present in source:** Tailwind CSS. |
| Store secrets in ignored local environment files and provide an `.env.example` | **Present in source:** root `.env.example`, ignored `.env`, and environment files for database packages. Keep real values out of Git and use placeholders in examples. |
| Clear database schema and defined relationships | **Present in source:** Prisma schema for DB1 and SQLModel schema in `apps/common` for DB2. Review migrations and run the deployment against a clean database. |
| Secure basic signup/login with email and password, using salted password hashes | **Present in source:** Nest auth service uses password hashing and OTP flows. Verify rate limits and the full account lifecycle. |
| Validate all forms and user input in both frontend and backend | **Partial / verify:** Nest global validation and DTO validation exist. Check every endpoint and client form; do not assume a global pipe covers every non-DTO or socket path. |
| Any browser, script, or external API connection to the backend must use HTTPS; internal container connections may use HTTP | **Partial / deployment check required:** Nginx config provides an HTTPS entry point, but Compose also publishes FastAPI on host port 8000 over HTTP. Confirm the production exposure complies with the HTTPS rule or restrict that port to trusted internal access. |

### 3.1 Required team roles and evaluation discussion

The subject requires a team of 4–5 people to document role assignment. For a 5-person team, roles may be specialized; with 4 people, members may hold multiple roles. The README must name members and explain their responsibilities.

| Required role | Responsibility to document |
|---|---|
| Product Owner (PO) | Product vision, backlog priorities, feature decisions, acceptance, and communication with evaluators/stakeholders. |
| Project Manager / ScrumMaster (PM) | Coordination, planning, progress, communication, risks, and blockers. |
| Technical Lead / Architect | Architecture and technology decisions, code quality, and review of critical changes. |
| Developers | Implementation, code review, testing, and documentation. Every teammate must contribute and be able to explain the project. |

The evaluation may ask how roles were assigned, how tasks were divided, how the team coordinated, and what each person contributed. Weekly/bi-weekly meetings, a task tracker, work breakdown, peer review, decision notes, and a shared communication channel are recommendations in the subject; document the practices actually used rather than claiming practices that did not occur.

### 3.2 Root README requirements

The assignment evaluates a **root-level `README.md` written in English**. It must let an unfamiliar reader understand, install, run, and evaluate the project.

Required content:

1. The first line must be italicized and use the exact subject format: `This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]].` Replace placeholders with all actual GitHub/42 logins.
2. **Description:** project name, purpose, and key features.
3. **Instructions:** prerequisites, versions, configuration (including environment setup), installation, and step-by-step execution.
4. **Resources:** relevant documentation/tutorials and an honest description of AI use: which tasks used AI and which project parts were affected.
5. **Team information:** each member's role(s) and responsibilities.
6. **Project management:** task organization, tools, and communication channel actually used.
7. **Technical stack:** frontend, backend, database, significant libraries, and reasons for major choices.
8. **Database schema:** visual diagram or clear description of tables, relations, important fields, and types.
9. **Features:** implemented feature list, brief behavior descriptions, and contributor(s).
10. **Modules:** selected major/minor modules, point calculation, justification, implementation description, and contributors.
11. **Individual contributions:** specific components/features, challenges, and how they were resolved.

Usage examples, limitations, credits, license, and further technical detail may also be included. The current root README's opening line contains placeholder/bracket text instead of the exact required team-login format; fix it and check the rest of the README against this list before evaluation. Do not treat this requirements document as a replacement for the root README.

### 3.3 AI use and peer evaluation

The subject allows AI as an aid but requires students to critically check generated code, explanations, and ideas, seek peer review, and understand and take responsibility for their work. Team members must be able to explain the implementation and make a small requested code change during evaluation. Record actual AI use in the root README's Resources section.

## 4. Optional ft_transcendence modules and scoring rules

The subject requires **at least 14 validated points**. A major module is worth 2 points; a minor module is worth 1 point. Only complete, functional modules demonstrated during evaluation count. Modules beyond 14 may earn up to 5 bonus points if they are complete, valuable, justified, and meet their stated requirements. Do not claim a module solely because related code exists.

The following is the subject's module inventory, summarized as evaluation criteria:

| Category | Module | Level | Core requirement / dependency |
|---|---|---:|---|
| Web | Frameworks for frontend and backend | Major | Use a qualifying frontend and backend framework (or qualifying full-stack framework for both). |
| Web | Frontend framework | Minor | Use a qualifying frontend framework. |
| Web | Backend framework | Minor | Use a qualifying backend framework. |
| Web | Real-time features | Major | WebSockets or similar; cross-client updates, graceful connect/disconnect, efficient broadcasts. |
| Web | User interaction | Major | Basic messaging, user profiles, and add/remove/list friends. |
| Web | Public database API | Major | Public API secured by API key, rate limited, documented, with at least five endpoints. |
| Web | Custom design system | Minor | Custom visual system with a color palette, typography, icons, and at least 10 reusable components. |
| Web | Advanced search | Minor | Search with filters, sorting, and pagination. |
| Web | File upload/management | Minor | Multiple file types; client/server validation; secure access; preview where applicable; upload progress; deletion. |
| Accessibility and internationalization | WCAG 2.1 AA | Major | Screen-reader support, keyboard navigation, and assistive-technology accessibility. |
| Accessibility and internationalization | Three languages | Minor | i18n system, three complete translations, language switcher, all user text translatable. |
| Accessibility and internationalization | RTL | Minor | At least one RTL language, fully mirrored layout, RTL-specific UI, seamless switching. |
| Accessibility and internationalization | Additional browsers | Minor | Full support and testing for at least two browsers beyond Chrome; document limitations. |
| User management | Standard management/authentication | Major | Profile updates, avatar upload/default avatar, friends and online status, user profile page. |
| User management | Game statistics/history | Minor | Persistent stats/history/achievements/leaderboard; requires a working game. |
| User management | Remote OAuth 2.0 authentication | Minor | OAuth provider such as Google, GitHub, or 42. |
| User management | Advanced permissions | Major | User CRUD, role management, and role-specific views/actions. |
| User management | Organization system | Major | Create/read/update organizations, add/remove users, and enforce organization-specific actions. |
| User management | Two-factor authentication | Minor | A complete user 2FA system. |
| User management | User activity analytics | Minor | Analytics or insights about user activity. |
| Artificial intelligence | AI game opponent | Major | Competent, explainable, human-like opponent; requires a game. |
| Artificial intelligence | RAG system | Major | Dataset retrieval with relevant question answering and context-grounded generation. |
| Artificial intelligence | LLM interface | Major | Generate text/images, stream responses, handle errors and rate limiting. |
| Artificial intelligence | Recommendations | Major | Personalized machine-learning recommendations that improve over time. |
| Artificial intelligence | AI content moderation | Minor | Automated moderation actions such as warning, deletion, or moderation. |
| Artificial intelligence | Voice/speech integration | Minor | Voice/speech feature for accessibility or interaction. |
| Artificial intelligence | Sentiment analysis | Minor | Sentiment analysis of user-generated content. |
| Artificial intelligence | Image recognition/tagging | Minor | Recognize and tag images. |
| Cybersecurity | WAF + Vault | Major | Hardened ModSecurity/WAF and encrypted, isolated secrets managed by HashiCorp Vault. |
| Gaming and user experience | Complete web game | Major | Live gameplay between users, clear rules, win/loss conditions. |
| Gaming and user experience | Remote players | Major | Two separate computers, latency/disconnect handling, reconnection. Requires a game. |
| Gaming and user experience | 3+ players | Major | Fair three-or-more-player gameplay and synchronization. Requires a game. |
| Gaming and user experience | Another game with history/matchmaking | Major | A distinct second game plus history, stats, and matchmaking. Requires a first game. |
| Gaming and user experience | Advanced 3D graphics | Major | Immersive 3D rendering and interaction with suitable performance. |
| Gaming and user experience | Advanced chat | Minor | Blocking, profiles from chat, persistent history, typing/read receipts; game invitations/notifications require a game. Requires basic chat. |
| Gaming and user experience | Tournament system | Minor | Brackets/order, match tracking, matchmaking/registration/management. Requires a game. |
| Gaming and user experience | Game customization | Minor | Meaningful options such as power-ups, maps/themes, or settings with defaults. Requires a game. |
| Gaming and user experience | Gamification | Minor | At least three persistent features (e.g. achievements, badges, leaderboard, XP, challenges, rewards) with feedback and clear progression. |
| Gaming and user experience | Spectator mode | Minor | Live viewing of ongoing games; requires a game. |
| DevOps | ELK log management | Major | Elasticsearch, Logstash, Kibana, retention/archive, secured access. |
| DevOps | Prometheus/Grafana monitoring | Major | Metrics collection, integrations, dashboards, alert rules, secured access. |
| DevOps | Backend microservices | Major | Loosely coupled services with clear interfaces and single responsibilities. |
| DevOps | Health/status, backup, disaster recovery | Minor | Health/status pages plus automated backups and recovery procedures. |
| Data and analytics | Advanced analytics dashboard | Major | Interactive charts, real-time updates, exports, date ranges, and filters. |
| Data and analytics | Data import/export | Minor | Multiple formats, validated import, bulk operations. |
| Data and analytics | GDPR features | Minor | Data access/export/deletion requests, confirmation, readable export, confirmation emails. |
| Blockchain | Tournament scores on Avalanche/Solidity | Major | Test-chain smart contracts to record/manage/retrieve scores with integrity. Requires tournaments/game context. |
| Blockchain | ICP backend | Minor | Backend runs on Internet Computer Protocol; incompatible with SSR. |
| Modules of choice | Custom substantial module | Major or minor | Must be technically meaningful and justified in README; explain why chosen, challenges, project value, and why it merits its point level. |

**Dependencies:** all gaming modules require a functional game; game statistics requires a game; advanced chat requires basic chat; game-specific chat features require a game; tournaments require a game; ICP is incompatible with SSR. During evaluation, demonstrate every claimed module.

### 4.1 DefendSOC module candidates — not a point claim

Source review suggests candidates for the team to verify and justify in the root README:

| Candidate | Source evidence | Remaining evaluation work |
|---|---|---|
| Frontend + backend frameworks (Web, Major) | React/Vite and NestJS are used; Python APIs support the product. | Demonstrate the running stack and explain the framework choices. |
| Real-time features (Web, Major) | Socket.IO chat gateway, personal/workspace/channel rooms, messages, typing, presence, and notifications. | Demonstrate cross-client behavior, reconnect/disconnect handling, and safe concurrent actions. |
| User interaction (Web, Major) | Friendships, user search/profile data, DM REST history, and live messaging. | Demonstrate the full flows and verify profile visibility and user experience. |
| Custom design system (Web, Minor) | The [root README](../Readme.md#defendsoc-design-system) maps shared colors, typography, icons, and reusable components to live screens. | Demonstrate the components and shared theme in evaluation. |
| Remote OAuth (User Management, Minor) | Google strategy and callback flow exist. | Verify configured provider credentials and complete browser login. 42 OAuth is a separate product goal and was not found in the reviewed Nest auth routes. |
| Advanced permissions (User Management, Major) | Workspace roles, guards, role-specific controller access, and frontend role navigation exist. | Map each action to the actual role matrix, verify denied paths, and document role differences. |
| Organization system (User Management, Major) | Workspace CRUD, membership, invitation, and member-management modules exist. | Demonstrate create/read/update, member add/remove, and scope enforcement. |
| Two-factor authentication (User Management, Minor) | TOTP setup/login, hashed backup codes, and code regeneration exist. | Verify setup, login, code consumption and recovery. DefendSOC's earlier product brief says three 8-digit emailed codes; current source generates eight 6-digit codes and has no `recover-2fa` route. Resolve the product specification before claiming that exact flow. |
| File upload/management (Web, Minor) | User avatar upload has an interceptor and type/size constraints, with UI preview. | Subject asks for a broader file-management workflow, including deletion and upload progress; avatar-only handling may not satisfy the full module. |
| Advanced analytics dashboard (Data, Major) | Workspace dashboards include alert and telemetry visualizations. | Subject also asks for real-time refresh, export, customizable date ranges, and filters; demonstrate all criteria or do not claim the module. |
| Backend microservices (DevOps, Major) | NestJS, FastAPI, and the correlation process have separate responsibilities and communicate through HTTP/data stores. | Demonstrate independent interfaces, clean boundaries, and operational behavior; explain whether the implementation meets the module's bar. |

This table is a review aid, not a declared module selection or validated point total. No game module is evidenced by the product scope; game-only modules must not be claimed.

## 5. DefendSOC product requirements

These requirements describe the team's SOC product, beyond the mandatory ft_transcendence baseline.

### 5.1 Identity and user accounts

- Sign up with username, email, password, and acceptance of terms; validate inputs and verify email with a time-limited OTP.
- Sign in with email/password; protect passwords with salted hashes and sessions with JWT cookies.
- Support Google OAuth. The project brief also names 42 Intra OAuth; this was not found in the reviewed Nest auth routes.
- Support TOTP 2FA setup and login, secure secrets, backup-code consumption, and recovery. The intended number/length/delivery of backup codes must be reconciled with current implementation.
- Provide password reset by email OTP and authenticated profile, avatar, email-change, and password-change flows.
- Support logout and revocation of the active session.

**Code map:** `apps/backend-nest/src/modules/auth/`, `users/`, `email/`; frontend `apps/frontend/src/features/auth/` and `features/global/account/`.

### 5.2 Workspaces, membership, invitations, and roles

Project roles in the current database are `OWNER`, `SOC_ADMIN`, and `ANALYST`; invitations use the product's invitation roles. A workspace has a slug and an ingestion `authToken`.

| Capability | OWNER | SOC_ADMIN | ANALYST |
|---|---:|---:|---:|
| View workspace and authorized members/telemetry | Yes | Yes | Yes |
| Rename or delete workspace | Yes | No | No |
| Download the workspace agent script/token | Yes | No | No |
| Invite SOC_ADMIN | Yes, subject to workspace limits | No | No |
| Invite ANALYST | Yes | Yes | No |
| Change member role | Yes; never assign OWNER | No | No |
| Disable/enable/remove members | Owner authority; SOC_ADMIN authority is limited by service policy | Limited by service policy | No |
| View/cancel pending invitations | Yes | Limited by invite role/policy | No |

The exact OWNER/SOC_ADMIN member-management boundary must be stated consistently in the root README, frontend, controllers, and guards. The old brief contains conflicting role labels and permissions, so verify controller/service rules before treating this table as final.

Required flows:

1. Create a workspace; create the owner membership; make a unique slug and auth token.
2. Register/remove the token with the FastAPI service using authenticated internal requests.
3. Invite an existing user, list pending invites, accept/reject, cancel, and update membership and related notifications.
4. Resolve frontend workspace slugs to backend IDs and enforce the caller's membership/role for every protected action.

**Code map:** `apps/backend-nest/src/modules/workspaces/`, `workspace-members/`, `invitations/`, `common/guards/workspace-roles.guard.ts`; frontend `features/global/workspaces/`, `features/workspace/members/`, `features/workspace/invitations/`, `contexts/WorkspaceContext.tsx`.

### 5.3 Telemetry, SIEM, and Wazuh

- Keep core identity/workspace data separate from telemetry data.
- Accept logs from managed Wazuh agents using workspace-scoped credentials; normalize records and associate them with the correct workspace.
- Remove secret tokens from persisted raw event payloads.
- Provide authorized workspace log, alert, and dashboard queries with pagination/filtering where implemented.
- Keep ingestion and correlation service-to-service communication authenticated.
- If alert events are sent to the live client, authorize the producer; an unauthenticated browser must not impersonate an ingestion service or publish alerts.

**Code map:** `apps/backend-fastapi/`, `apps/backend-correlation/`, `apps/common/`, `apps/wazuh-manager/`, `apps/nginx/`, `packages/database-fast/`, and the workspace dashboard/log/alert frontend features.

The alert-to-Nest live notification/webhook flow is not established by the source reviewed here. Do not document `alert.new` as an implemented capability until an authenticated producer, receiver, authorization, persistence, and delivery path are present and demonstrated.

### 5.4 Friends, DMs, channels, presence, and notifications

- Users can search for other users, send/respond to friend requests, list accepted friends, and remove friends.
- Accepted friends can use a persisted direct-message conversation with paginated history.
- Socket sessions are authenticated; channel joins and sends check membership; messages are stored before broadcast.
- Presence tracks a user's active tabs and updates relevant workspace/friend views.
- Notifications are persisted, can be marked read, and are pushed to the appropriate personal room.
- Workspace-channel UI exists, but verify that channel discovery/creation/administration and role-based workspace chat meet the intended product scope; a generic Socket.IO room alone is not a complete channel feature.

**Code map:** Nest `modules/friendships/`, `chat/`, `notifications/`, `common/guards/ws-jwt.guard.ts`, `common/constants/events.constant.ts`; frontend `features/global/dm/`, `features/global/notifications/`, `features/workspace/soc-chat/`, `contexts/SocketContext.tsx`.

### 5.5 Security and deployment

- Keep local secrets out of Git; use placeholder values in `.env.example`.
- Use HTTPS for all externally initiated application/API connections. Internal Compose service traffic may use HTTP.
- Validate and authorize requests on the server; do not trust client-supplied user IDs or workspace roles.
- Keep the Python services from minting user JWTs; validate membership through the trusted Nest internal endpoint.
- Keep the SIEM alert trust boundary authenticated.
- Deploy the stack with Docker Compose and document required certificates, ports, volumes, environment variables, migrations/seeding, and startup.

**Code map:** `docker-compose.yml`, `Makefile`, `apps/nginx/`, each service Dockerfile, `.env.example`, `.gitignore`, Nest guards, FastAPI dependencies/internal routes.

## 6. Architecture and source map

| Area | Main implementation |
|---|---|
| Frontend application, routes, layouts, shared components | `apps/frontend/src/` |
| Authentication, profiles, accounts | `apps/frontend/src/features/auth/`, `features/global/account/`; `apps/backend-nest/src/modules/auth/`, `users/` |
| Workspaces, members, invitations, role-based views | Frontend `features/global/workspaces/`, `features/workspace/`; Nest `modules/workspaces/`, `workspace-members/`, `invitations/` |
| Friends, direct messages, notifications | Frontend `features/global/dm/`, `features/global/notifications/`; Nest `modules/friendships/`, `chat/`, `notifications/` |
| Core API and authorization | `apps/backend-nest/src/`, especially `main.ts`, `app.module.ts`, `common/guards/`, `common/filters/` |
| Realtime transport | Nest `modules/chat/chat.gateway.ts`; frontend `contexts/SocketContext.tsx` and `lib/socket.ts` |
| Core data schema/migrations | `packages/database-nest/prisma/schema.prisma`, `packages/database-nest/prisma/migrations/` |
| Telemetry schema and API | `apps/common/common/models.py`, `db.py`; `apps/backend-fastapi/app/` |
| Wazuh correlation and manager configuration | `apps/backend-correlation/`, `apps/wazuh-manager/` |
| Public routing and deployment | `docker-compose.yml`, `apps/nginx/`, `Makefile` |

### 6.1 Data boundaries

DB1 contains account and collaboration records, including `User`, `Workspace`, `WorkspaceMember`, `Invitation`, `Friendship`, `Channel`, `ChannelMember`, `Message`, and `Notification`. Relations and enums are defined in the Prisma schema.

DB2 contains ingestion credentials and telemetry records such as `AuthToken`, `Log`, `Alert`, and `FileCursor`, defined in the shared Python SQLModel package. The workspace token links the workspace with telemetry. Treat it as a credential; do not expose it in logs, raw events, or ordinary member responses.

## 7. Evaluation and completion checklist

Before submission, the team should complete and record:

- [ ] Reconcile project-specific role and 2FA requirements with actual code and update conflicting design documents.
- [ ] Complete and audit the root README against section 3.2, including real team roles, contributions, module score justification, and AI-use disclosure.
- [ ] Confirm all chosen modules meet every criterion; demonstrate each one and calculate at least 14 validated points.
- [ ] Run the documented one-command Compose deployment from a clean environment.
- [ ] Verify database initialization/migrations and representative data without relying on a developer's local database state.
- [ ] Test signup, email verification, login, OAuth, 2FA/backup recovery, password reset, profile changes, and logout.
- [ ] Test each workspace role against both allowed and denied API/UI actions.
- [ ] Test invitation creation/accept/reject/cancel and notification behavior with multiple accounts.
- [ ] Test simultaneous message delivery, typing, presence, reconnects, multiple tabs, and concurrent friendship/workspace actions.
- [ ] Test log ingestion, token scoping, token stripping, log/alert filters, and authorization across different workspaces.
- [ ] Confirm external HTTP routes cannot bypass the HTTPS gateway in the evaluated deployment.
- [ ] Check latest stable Chrome, responsive layouts, browser console, and all relevant privacy/terms links and content.
- [ ] Have every teammate explain their contribution, the architecture, and at least one implementation detail they could modify live.

## 8. References

- Official assignment: `en.subject.pdf` (ft_transcendence v21.2; the copy supplied for this review).
- Project architecture and product notes: `defendsoc_architecture_specifications_brief.md`, `Cahier des Charges.md`, `DefendSOC-Part-3-mindmap.md`, and `MemberWork.md`. These are project documents and may contain proposals or older assumptions; check them against source before treating them as current.
- Implementation evidence: files linked in sections 5–6 and the root README's Resources section.

The subject's AI-use statements are assignment requirements for the team. They are included here as reference material and are not operational instructions for editing this repository.


| Data | Where it’s stored |
|---|---|
| Main app data handled by NestJS, such as users, workspaces, invitations, and chat | `pg_data_nest`, mounted in Postgres at `/var/lib/postgresql/data` |
| Data shared by FastAPI and the correlation service | `defendsoc_sec_data`, also mounted at `/var/lib/postgresql/data` |
| Wazuh alert and archive logs | `wazuh_alerts_volume` and `wazuh_archives_volume` |
| NestJS file uploads | `defendsoc_uploads_nest` |
| Wazuh input files | The project folder `./data/wazuh/input` on your computer |