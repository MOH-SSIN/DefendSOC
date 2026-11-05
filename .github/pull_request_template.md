## 🎯 Objective
<!-- What does this PR do? Why is it needed? Include issue numbers if applicable. -->
*Brief summary of the feature, bug fix, or architectural change.*

## 🏗️ Domain
- [ ] 🔐 Auth & Users (Dev 1)
- [ ] 🏢 Workspaces & RBAC (Dev 2)
- [ ] 💬 Chat, Real-Time & Notifications (Dev 3)
- [ ] 📡 Ingestion & SIEM Engine (Dev 4 & 5)
- [ ] ⚙️ Core / Infrastructure (Docker, Prisma, Config)

## 🔄 Type of Change
- [ ] 🚀 New feature (`feat: ...`)
- [ ] 🐛 Bug fix (`fix: ...`)
- [ ] 🛠️ Refactor (code improvement without behavioral change)
- [ ] 📦 Chore / Build (Dependencies, Docker, Prisma schema adjustments)

## 🛡️ Developer Quality Checklist
*Before requesting a review, verify all of the following:*
- [ ] My commit messages follow **Conventional Commits** (e.g., `feat(chat): add DM channel routing`).
- [ ] The monorepo compiles locally without errors via `pnpm run build`[cite: 10].
- [ ] If I modified `schema.prisma`, I successfully tested `pnpm run db:push` and `pnpm run db:generate`.
- [ ] I have verified this change does not break the mandatory `docker compose up --build` deployment.
- [ ] No sensitive credentials (JWT secrets, database passwords) are hardcoded in the source code[cite: 10].
- [ ] I have implemented/tested both the **Frontend** and **Backend** components of this feature.

## 👁️ Tech Lead / Peer Reviewer Checklist
*To be filled by the designated reviewer before hitting Merge:*
- [ ] The code avoids race conditions and handles concurrency safely.
- [ ] Unnecessary `console.log` statements and debugging junk are removed.
- [ ] The PR is tightly scoped, safely isolated, and ready for the `main` branch.