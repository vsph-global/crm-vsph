# CRM-020 — Platform administration creation and editing

- Status: IN_REVIEW
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) accepted foundation; independent review pending
- Owner/session: Creation experience implementation session
- Branch/base revision: feat/creation-experience / 8043ec14babb30e3d7cac242bd6c4fc95f95bb83
- Risk: high

## Objective
Audit and adapt superadmin employee and organization forms without conflating platform and tenant administration.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Audit and adapt superadmin employee and organization forms without conflating platform and tenant administration.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Existing provisioning, tenant plan/status, password validation, role controls and tenant isolation maintained.
- [ ] no real provisioning.
- [ ] negative authorization checks and separate reviewer.
- [ ] Verify relevant success/failure, keyboard, responsive and restricted-role cases; record actual evidence and review.

## Verification plan
Frontend npm ci, npm run build, npm run lint (compare inherited findings), npm run lint:contact where affected, relevant Node tests and isolated Playwright browser tests using synthetic data. Backend npm test and isolated DB/negative authorization tests where risk or affected contract warrants. Inspect 360/768/1440px and reduced motion. Preserve existing API; rollback by reverting isolated slice. Independent security/authorization review required; never use live invitations/provisioning.

## Evidence and review
- Baseline/implementation revision: 8043ec14babb30e3d7cac242bd6c4fc95f95bb83
- Checks: Isolated Node v22.16.0 helper suite 3/3 PASS. Exact source and test matched committed blobs 7e404fa23b4ea9166cd16af74bb39112a81491ab and 2d7675296eb708db96df07672503d83a46a05348. No red baseline run. GitHub DNS resolution prevents local checkout; full lint/build/browser/backend NOT RUN.
- Acceptance evidence: Shared native employee and internal organization forms, platform-only UI guards, visible errors, draft dismissal, busy lock, support context and preserved defaults. Existing tenant creation starts ACTIVE with active entitlement; status read-only at create, editable on update. Existing custom plans retained. Employee edit targets original tenant, omits blank password, never preloads a password. Normal central onboarding and all backend routes unchanged.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Verify helpers, runtime, existing backend role/auth checks and separate authorization review.
- Next authorized action: Verify CRM-020 before CRM-021.
- Updated: 2026-11-30

## Contract and security review
- /api/tenants routes use authMiddleware and superadminOnly. User update checks user_id + tenant_fk. Platform support is separate from tenant admin invitations; no new grants or entitlement policy.
- Direct employee creation currently emails the supplied password and create/update return the full Prisma user (potential password hash exposure). This is existing behavior, not introduced by this UI slice; recommend separate credential-delivery and response-minimization remediation before release. No live calls made. Existing platform owner demotion/deactivation policy differs from tenant-level policy; independent review required, no silent policy changes.
- Direct employee API requires a password for creation but does not apply the invitation acceptance minimum-length validator; this form preserves existing direct-account requirements rather than silently inventing a new password policy. Backend remains authoritative.

Preview evidence: opt-in synthetic platform support harness renders actual TenantManagement, TenantUsers and UsersManagement pages, without modifying real platform layout or using real browser credentials. Three browser regressions and fixture test authored; denied platform role, cross-tenant update and invalid client role covered synthetically. Actual auth HTTP DB test remains gated; independent review pending. Passwords never stored in preview fixture. No real provisioning or email.

## Maintainer verification — c8fe875
Local production build, all ten scoped lint suites, 115 frontend unit tests, 76 browser tests including all three platform cases, and 86 backend non-DB tests passed. Six DB tests skipped by explicit RUN_DB_TESTS=0. Integrated main regression and independent review remain pending.
