# Prioritized fix roadmap

## P0 — Restore core telemetry provisioning

- **Related finding:** BUG-001
- **Files:** `apps/backend-nest/src/modules/workspaces/workspaces.service.ts`; `apps/backend-fastapi/app/routes/internal.py`
- **Fix:** Restore authenticated POST/DELETE calls to FastAPI token endpoints. Check response status, use idempotent behavior, and avoid reporting workspace creation/deletion as complete if token provisioning fails. Consider an outbox/retry strategy for cross-database consistency.
- **Difficulty:** Medium
- **Potential score recovered:** Up to 4 candidate points at risk across Organization system and Analytics dashboard; official partial credit is not defined, so recoverable points are not guaranteed.
- **Dependencies:** FastAPI and both databases available; isolated integration environment.
- **Validation:** Create an isolated workspace; confirm token row exists; query dashboard/log/alert endpoints; delete workspace; confirm token revocation and dependent telemetry cleanup.

## P0 — Repair required README structure

- **Related requirement:** Official subject VI, pages 27–29
- **Files:** `Readme.md`
- **Fix:** Add the exact italicized first-line preamble and clear Description, Instructions, and Resources sections. Include prerequisites, `.env` setup, exact run steps, team roles, project management, technical stack, schema, features, claimed modules and points, and individual contributions. Remove outdated scaffold instructions and stale folder paths.
- **Difficulty:** Low
- **Potential score recovered:** Protects mandatory evaluation readiness; no separate module points.
- **Validation:** Compare README against every bullet in subject VI and run the documented setup steps in a clean environment.

## P1 — Connect alert triage to notifications

- **Related finding:** BUG-004
- **Files:** `apps/backend-fastapi/app/routes/workspace/alerts.py`; `packages/database-nest/prisma/schema.prisma`; notification service/gateway
- **Fix:** Define alert status notification semantics and send a workspace-scoped event to the notification service after a successful status change.
- **Difficulty:** Medium
- **Potential score recovered:** Part of the Notification system minor module (1 point), conditional on all required events working.
- **Dependencies:** Cross-service auth and recipient rules.
- **Validation:** Change a test alert as SOC Admin; verify persistence, live delivery, authorization scoping, and no delivery to unrelated workspaces.

## P1 — Correct timeline range handling

- **Related finding:** BUG-002
- **Files:** `apps/backend-fastapi/app/routes/workspace/dashboard.py`
- **Fix:** Apply start and end bounds independently, define defaults, and reject an inverted range.
- **Difficulty:** Low
- **Potential score recovered:** Part of Analytics dashboard module (2 points), conditional on full module validation.
- **Dependencies:** None.
- **Validation:** Check start-only, end-only, both-bound, default, and inverted ranges against known fixture data.

## P1 — Validate alert severity query values

- **Related finding:** BUG-003
- **Files:** `apps/backend-fastapi/app/routes/workspace/alerts.py`
- **Fix:** Reject unsupported severity strings with HTTP 422 or use a typed enum.
- **Difficulty:** Low
- **Potential score recovered:** Part of Advanced search module (1 point), conditional on full module validation.
- **Dependencies:** None.
- **Validation:** Test every supported value and one unsupported value; verify results and status code.

## P1 — Demonstrate mandatory behavior on an isolated stack

- **Related requirements:** Official subject III.2–III.3, pages 8–9
- **Files:** Compose services, frontend and backend flows
- **Fix:** Prepare isolated databases and provider test credentials; avoid production or personal data.
- **Difficulty:** Medium
- **Potential score recovered:** Establishes whether mandatory project requirements and the claimed modules pass; no points can be assigned before evidence exists.
- **Dependencies:** Safe test environment and required provider configuration.
- **Validation:** Record browser console, startup, HTTPS, privacy/terms access, auth, role scoping, two-user concurrency, WebSocket reconnect, and persistence results.

## P2 — Clear the frontend lint gate

- **Related observation:** OBS-001
- **Files:** ESLint-reported frontend files listed in test output; 25 errors and 7 warnings
- **Fix:** Resolve React effect state updates and dependency/memoization findings; rerun lint and review warnings.
- **Difficulty:** Medium
- **Potential score recovered:** No direct points; reduces implementation risk and improves maintainability.
- **Dependencies:** None.
- **Validation:** `pnpm --filter frontend lint` exits 0; manually verify changed state flows.

## P3 — Split the frontend bundle

- **Related observation:** OBS-002
- **Files:** frontend route/build configuration
- **Fix:** Consider route-level lazy loading and inspect large chart/editor dependencies before changing chunk policy.
- **Difficulty:** Medium
- **Potential score recovered:** No direct points.
- **Dependencies:** Performance profiling on representative devices.
- **Validation:** Compare initial bundle transfer and load behavior; keep the production build clean.
