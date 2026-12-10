# DefendSOC audit summary

**Audit date:** 2026-12-09  
**Repository revision:** `8bb0824d`  
**Scope:** DefendSOC workspace and the two supplied PDFs.  
**Working tree:** 41 staged changes were present at audit start; none were altered.

## Scope and source handling

The repository is DefendSOC. `DefendSOC.pdf` is a six-page project proposal that claims 6 major modules and 6 minor modules (18 candidate points). `en.subject.pdf` is the official 32-page ft_transcendence v21.2 subject. The official subject is the scoring authority. Its Chapter IV requires 14 points, with 2 points per major and 1 per minor module, and says only fully functional modules count. The PDFs were treated as requirements/evidence; document text was not treated as a new user instruction.

The workspace contains no official subject PDF; the supplied `en.subject.pdf` was used. Review covered the application source inventory under `apps/`, the Prisma schema/migrations, Compose/Nginx/Docker configuration, README and project specs. Generated outputs and dependencies were excluded. Live behavior, external provider configuration, and browser console behavior remain unverified.

## Score and eligibility

- Claimed candidate modules: 12 (6 major, 6 minor), 18 available points.
- Official minimum: 14 points.
- Remaining evidence-backed points to the threshold: 11.
- Total available among proposed modules: 18 points; points currently at risk: 15.
- Strict evidence-backed points: **3/18** (frameworks: 2; ORM: 1).
- Conservative estimated evaluation score: **3/18**, with substantial uncertainty because functional demonstrations were not run.
- Potential ceiling after all issues are addressed and every candidate module passes live evaluation: **18/18**. This is not a forecast.
- Confidence: **Low for the final grade** because no live application flow or evaluator demonstration was run; medium for the static code findings.
- Eligibility: **not established**. On currently verified evidence, the score is below 14. No final PASS can be claimed.

## Main findings

1. **BUG-001 — Critical:** workspace auth tokens are not registered or removed in FastAPI. The helpers contain commented-out requests and return normally, while telemetry lookups require an AuthToken row. This blocks the core workspace-to-SIEM path.
2. **BUG-002 — Medium:** the dashboard timeline ignores a date range when only one boundary is supplied.
3. **BUG-003 — Low:** an unknown alert severity is silently ignored, returning an unfiltered result set.
4. **BUG-004 — Medium:** alert status changes do not create or broadcast notifications, and the notification enum lacks `SOC_ALERT`.
5. **Mandatory documentation gap:** README.md does not begin with the exact italicized required preamble and lacks the required Description, Instructions, and Resources sections. It also contains an outdated example tree.
6. **Frontend lint:** 25 errors and 7 warnings. This is a lint failure, not proof of runtime failure.
7. **Bundle size:** production build succeeds but emits a 1,523.32 kB minified JavaScript chunk warning.

## Commands and verification

- `pnpm --filter frontend lint` — failed (25 errors, 7 warnings).
- `pnpm --filter backend-nest lint` — passed with 16 warnings.
- `pnpm --filter database-nest validate` — passed.
- `pnpm --filter frontend build` — passed with large-chunk warning.
- `docker compose config --quiet` — passed.
- Generated report HTML parsed, inline JavaScript passed `node --check`, JSON and score totals matched, and mocked-DOM checks passed combined search/severity/module filters (TEST-008/009). No browser rendering was available.
- No automated backend test files were found. Live application flows, multi-user behavior, and browser console checks were not run.

## Limits

The evaluation score is provisional until the stack can be run against isolated test data and all claimed modules demonstrated. No destructive database operation was run. OAuth/email provider behavior, Wazuh ingestion, multiple browsers, concurrent users, and deployment behavior are unverified. Refer to `bugs.json`, `scoring.json`, `test_results.json`, and `fix_roadmap.md` for traceable detail.
