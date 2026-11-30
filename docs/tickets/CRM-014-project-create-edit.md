# CRM-014 — Project compact panel

- Status: IN_REVIEW
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) accepted foundation, verified bae73e5; independent review pending
- Owner/session: Creation experience implementation session
- Branch/base revision: feat/creation-experience / bae73e5f5c446a8f451bb22f244b0a90c125c097
- Risk: standard

## Objective
Replace project creation and ordinary edit presentation with a concise panel for its existing fields.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Replace project creation and ordinary edit presentation with a concise panel for its existing fields.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Preserve location validation, name/date/type/status and API payload.
- [ ] create/edit refresh and errors verified.
- [ ] Verify relevant success/failure, keyboard, responsive and restricted-role cases; record actual evidence and review.

## Verification plan
Frontend npm ci, npm run build, npm run lint (compare inherited findings), npm run lint:contact where affected, relevant Node tests and isolated Playwright browser tests using synthetic data. Backend npm test and isolated DB/negative authorization tests where risk or affected contract warrants. Inspect 360/768/1440px and reduced motion. Preserve existing API; rollback by reverting isolated slice. 

## Evidence and review
- Baseline/implementation revision: bae73e5f5c446a8f451bb22f244b0a90c125c097
- Checks: Isolated Node v22.16.0 project helper suite 3/3 PASS. Reconstructed helper and test files verified against committed blobs 3264677ca335f2e3aa4bb1c32e714ca5d809ba04 and 05f54dddf9381f7d8532ea6987fc86b9c3175d38. New fixture and browser cases, full build/lint NOT RUN. Fresh git ls-remote failed GitHub DNS resolution; integrated checkout unavailable.
- Acceptance evidence: Source checkpoint: compact native creation panel, existing five fields, location-only required validation, backend-provided enum options and retry, nullable type/status serialization per Prisma schema, active default for new projects only, exact field payload, dirty draft protection, in-flight lock and visible errors. List header now honors existing CREATE grant; detail edit path unchanged. Opt-in isolated project preview exercises real module. Backend unchanged.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Run focused project checks, full regression and review; validate project detail edit entry manually.
- Next authorized action: Verify CRM-014 before next campaign slice.
- Updated: 2026-11-30

Maintainer approved visual direction and requested next slice. No new project test logs supplied; retain IN_PROGRESS pending full runtime checks.

## Maintainer verification — d731377
User local output: build PASS (846.26 kB warning), project/campaign scoped lint PASS, project 3/3, campaign 3/3, fixture 24/24 PASS. Full browser 61/62; all six project/campaign cases PASS. Contact quick-create case timed out before opening dialog; focused repeat 5/5 PASS, original trace cleared by rerun. Root cause unconfirmed; full regression required at release. Independent review pending.
