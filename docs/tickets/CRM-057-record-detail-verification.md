# CRM-057 — Integrated responsive and interaction verification

- Status: IN_PROGRESS
- Feature/spec: [record-detail-redesign.md](../record-detail-redesign.md)
- Blocked by: None — all three implementation checkpoints verified at 8026ee9
- Owner/session: ChatGPT
- Branch/base revision: feat/unified-record-detail-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: Standard

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, DESIGN.md, frontend/DESIGN.md, feature specification, relevant module preview and tests.

## Scope and acceptance
- [ ] Verify all three at 360/768/1440/1920, long/minimal/failed/permission states, keyboard, reduced motion, scrolling, no overflow, preview isolation and existing Contacts/Accounts regressions.
- [ ] Applicable checks executed with evidence; no permission or behavior regressions.

## Out of scope
Backend, schema, dependencies, auth policy, unrelated modules and production deployment.

## Verification plan
Locked build, lint regression, full browser and applicable unit/backend CI; visual evidence. No production writes. Rollback: revert scoped commits.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: NOT RUN
- Independent review: Pending

## Handoff
Next: Verify fresh integrated CI, inspect captured evidence, record outstanding manual acceptance.
Updated 2026-12-03.

## Integrated verification implementation
Existing 405-test checkpoint verified. Added a development-only wrapper for each existing preview with long, minimal, recoverable-error and controlled loading states for record 1; no API contract or production writes. Added 21 integrated browser cases (4 widths + minimal/restricted + error recovery + controlled loading, per module); assert wrapping, document/main/workspace overflow, single workspace scrolling, fixed shell, focus-visible/reduced-motion, tabs, back navigation and failure recovery. Screenshot evidence for 12 long and 3 minimal states is captured via test output and uploaded on CI; not yet visually inspected. Extend existing workflow with Accounts unit and browser regressions and production marker exclusions for all three previews. Frontend time budget increased from 15 to 25 minutes to accommodate expanded tests; no gates removed. Local execution unavailable; new CI pending. Browser screenshots do not replace independent or maintainer visual acceptance; no production smoke/deploy authorization.

Preflight hardening: explicitly wait for the development adapter hold listener before releasing a request; enter keyboard modality before verifying focus-visible; retain original backend timeout. These are test determinism and scope corrections, not weakened assertions.
