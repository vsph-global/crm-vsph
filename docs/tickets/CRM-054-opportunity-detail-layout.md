# CRM-054 — Opportunity detail and shared layout

- Status: IN_REVIEW
- Feature/spec: [record-detail-redesign.md](../record-detail-redesign.md)
- Blocked by: None
- Owner/session: ChatGPT
- Branch/base revision: feat/unified-record-detail-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: Standard

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, DESIGN.md, frontend/DESIGN.md, feature specification, relevant module preview and tests.

## Scope and acceptance
- [ ] Match Contact Details with shared presentation, preserve all fields, permissions, relations, next step, activity, edit/create/delete and return paths. Add focused preview/browser geometry and interaction regression.
- [ ] Applicable checks executed with evidence; no permission or behavior regressions.

## Out of scope
Backend, schema, dependencies, auth policy, unrelated modules and production deployment.

## Verification plan
Opportunity preview, existing opportunity browser suite, scoped lint/build; shared layout gate. No production writes. Rollback: revert scoped commits.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: PASS (automated checkpoint; see below)
- Independent review: Pending

## Handoff
Next: Final integrated review and maintainer visual acceptance.
Updated 2026-12-03.

## Implementation checkpoint
Opportunity presentation and shared primitives authored; route host and V2 shell scoped to opportunity detail, existing handlers retained. Added four-width browser geometry, disclosure and keyboard tests using existing isolated preview; branch CI trigger and focused lint/unit gate enabled. Local checkout unavailable (GitHub DNS); baseline/red-green, build, lint, browser and visual checks NOT RUN locally. CI pending; dependent tickets remain blocked until verified. Explicit edit button replaces redundant edit menu item; delete stays in overflow. No backend or dependency changes.

## CI failure correction — 2026-12-03
Run [47050560691](https://github.com/ThunderKhan/crm-vsph/actions/runs/47050560691) at `ac8875b`: backend job, locked frontend install, 70 contact unit/preview/motion tests (32+28+10), production build, contact preview isolation, contact scoped lint, and 88 Contact Chromium tests passed. Unified detail strict lint and full lint regression failed from one new exhaustive-deps warning in dashboardLayout.jsx line 22. Opportunity-specific unit commands were not reached because strict lint failed. Root cause: effect reads flatRecordDetail (Boolean(opportunityId)) while its dependency array already tracks opportunityId. Use opportunityId directly in the scroll-reset condition; behavior is equivalent including ID changes. No suppression or weakened gates. Also identified verification gap: playwright.config.mjs matches only contact-motion.browser.spec.mjs; add the existing dedicated Opportunities Playwright config as a branch-scoped step, preserving the full contact suite. Fresh push-triggered CI required; local lint and browser execution not available, no new PASS claimed. CRM-055/056 remain blocked pending CRM-054 evidence.

## Automated checkpoint verified
Run [47052108692](https://github.com/ThunderKhan/crm-vsph/actions/runs/47052108692) SUCCESS at `3be43341a797d97a1153219a57dab319f1a7bdb2`: 85 frontend unit tests (70 contact + 4 opportunity creation + 11 opportunity list/export), 88 contact + 13 opportunity Chromium tests, 147 backend/DB checks (1+146), total 333 passed; no skips in these unit suites. Locked build, scoped lint, full lint regression and contact fixture marker isolation passed. User authorized progression to CRM-055. Keep IN_REVIEW until integrated visual/independent approval. No release authorization.
