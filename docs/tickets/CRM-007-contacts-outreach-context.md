# CRM-007 — Outreach context and follow-up views

- Status: IN_PROGRESS
- Feature/spec: [Contacts listing](../contacts-list-redesign.md)
- Blocked by: None (CRM-006 accepted; task scope traced to existing routes/controllers)
- Owner/session: Contacts redesign implementation session
- Branch/base revision: feat/contacts-redesign / ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Risk: high

Ticket identity: formerly CRM-005 on the listing branch; renumbered after upstream PR #10 allocated CRM-003/004 to readable links and email attachments. Historical CI links retain their original meaning.

## Objective
Outreach context and follow-up views for BDEs managing customer outreach.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Contacts listing specification](../contacts-list-redesign.md)
- [Contact acceptance](../../log/contact-workspace-bde-acceptance.md)

## Scope
Add bounded permission-aware last interaction and next follow-up summaries using existing records; avoid per-row fetches.

## Out of scope
Global shell, contact details redesign, role-policy changes, new dependencies and production deployment.

## Acceptance criteria
- [ ] No restricted task or activity disclosure.
- [ ] Unknown or inaccessible information is not shown as no activity.
- [ ] Due-contact view uses correct task and time semantics.

## Verification plan
Run frontend npm run lint:contact, npm run build, npm run test:contact-workspace, npm run test:contact-preview, npm run test:contact-motion and npm run test:contact-browser. Run relevant new tests and backend tests for API changes. Inspect isolated synthetic records at 360/768/1440px, keyboard navigation, reduced motion and denied actions.

## Scope and contract review

CONTACTS VIEW gates existing call and activity routes. TASKS VIEW gates task routes; getTasks uses tenant scope and forces employee assignee to req.user.id. Mirror that exact visibility, with explicit same-tenant checks for all linked records. Organization admins/owners use existing tenant-wide visibility. Platform-wide list remains unchanged and outreach enrichment unavailable without an organization context. No new authorization policy or task writes.

Add opt-in `outreach=1` projection and `followup=due` filter. A due contact has at least one visible, non-deleted TODO/IN_PROGRESS/BLOCKED task with non-null due timestamp at or before server now. Last interaction is latest non-deleted recorded call or EMAIL/MEETING/LINKEDIN entry, excluding notes and future dates. Next is earliest visible open scheduled task (including overdue); no scheduled task is distinct from restricted/unavailable data. Do not infer outbound email from unrelated delivery records. Return dates/status only, not subjects, assignees or counts. Three batched groupBy queries max per page; dataset filter applied before pagination. No schema changes. Existing detail write confirmations invalidate list summaries.

## Evidence and review
- Baseline: ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Checks: NOT RUN — remote connector only; local git cannot resolve github.com in this environment.
- Acceptance evidence: User approved the outreach preview on 2026-11-30. CI [46361113657](https://github.com/ThunderKhan/crm-vsph/actions/runs/46361113657) at 94f5b03: frontend Node 41/41, browser 25/25, frontend build/lint PASS. Backend HTTP failed at final due count assertion: existing Manager task fixture omitted due date and schema defaults to now(), so another visible open task was due. Set that fixture explicitly to null to test unscheduled exclusion; assertion remains intact. Upstream PR #10 merged into branch with canonical code routes, attachments and both test suites retained; full integrated CI pending.
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work/blockers: Initial implementation and new unit/HTTP/browser tests authored; CI and runtime review pending. No full local clone. Manual role and viewport verification plus independent review required before release. No database migration or production changes.
- Next authorized action: Verify integrated CI and review permission-sensitive negative cases before accepting; user preview approval recorded.
- Updated: 2026-11-30
