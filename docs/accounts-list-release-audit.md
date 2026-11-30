# Accounts redesign integration audit (Phase 05)

Date: 2026-11-30. Branch: feat/accounts-redesign. Base: f59a9ff5c10d73a7d230f1d9863e48e76d613a59. Audited tip: 00bf6dedcc45b7906cbcf46de99b3e9f8deb484f. No extra ticket allocated; integration gate covers CRM-022–025.

## Verified baseline
[Combined CI 46398703555](https://github.com/ThunderKhan/crm-vsph/actions/runs/46398703555) SUCCESS, both jobs. Accounts list, fixture, workbook integrity, frontend build, scoped lint, Accounts/Contacts Chromium, isolated MySQL bootstrap, Prisma validation/migration parity, account HTTP authorization and deletion, and backend regressions all passed according to job step conclusions. Fork/main and upstream/main identical at base. Diff before hardening contained 30 paths, no manifests/lockfiles/schema/migrations or generated files.

## Integration findings and remediation
- High: inherited account-detail endpoint returned related contacts and opportunities without matching module VIEW permissions; foreign/deleted links could bypass list count scope. Restrict relation queries to parent account tenant and permissions, omit denied fields, filter deleted contacts/children, sanitize owner/industry projections. Guard detail tabs/sidebar accordingly. Test HTTP and browser negative cases.
- Medium: list industry projection exposed a malformed cross-tenant industry reference; scope label to parent tenant without changing valid response shape. Test deliberately invalid relation in isolated DB.
- Medium: detail overlay left background listing interactive and inherited failure state offered no return. Render detail as separate document content, retain existing component design, breadcrumb/deep-link behavior, and back action for unavailable record. Confirm actual detail deletion count.
- Medium: branch workflow lacked repository-wide lint regression comparison required by ENGINEERING.md. Add baseline worktree comparison; retain strict scoped lint and all browser/database tests.
- Existing detail Recent card displayed hardcoded names as though recent activity. Replace static names with honest unavailable text; no new activity feature.
- Inherited AddAccountModal resets owner to signed-in localStorage identity when editing; separate CRM-010–021 creation experience owns form behavior. Not modified here. Maintainer must verify owner preservation and create/edit save in integrated application before release; synthetic adapter intentionally blocks form writes. Account write relation validation is outside this listing ticket scope.

## Verification status at handoff
New regression tests authored; red/green local execution not observed (previous local Git DNS blocker); fresh CI required. Independent reviewer not available in this session; self-audit is not independent review. Maintainer visual smoke test pending. Keep tickets IN_REVIEW until acceptance/integration. Skills consulted: verification-before-completion, spec-to-code-compliance; prior code-review-excellence guidance. No deployment, migration, dependency changes or upstream PR creation authorized.

## Release handoff
- Confirm latest combined CI passes, including full lint regression and new detail authorization/return tests.
- Run Accounts preview at 360, 768 and 1440px; review full and read-only views, CSV/XLSX downloads, search/filter/sort, detail return, partial deletion retry. Open workbook in desktop Excel; verify real create/edit owner preservation in isolated environment after coordinating creation-experience changes.
- Recheck upstream/fork main and ticket/state conflict before PR. No migration required. Release rollback via revert of squash commit and normal approved redeploy; soft-deleted records are not automatically restored by code rollback.
- Proposed title: feat(crm): redesign Accounts workspace with discovery and safe exports
