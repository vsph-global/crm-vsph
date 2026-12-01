# CRM-034 — Campaigns workspace foundation

- Status: IN_REVIEW
- Feature/spec: [Campaigns redesign](../campaigns-list-redesign.md)
- Blocked by: None
- Owner/session: Campaigns redesign implementation session
- Branch/base revision: feat/campaigns-redesign / dfa9e1fd10198f8c66944957721c22fb028d61aa
- Risk: standard

## Objective
Campaigns workspace foundation for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Campaigns specification](../campaigns-list-redesign.md)
- [Projects reference](../projects-list-redesign.md)
- [CRM-015](CRM-015-campaign-create-edit.md)

## Scope
Flat native-shell listing with existing API, search, paging, safe current-page CSV, accessible actions, existing form/detail/composer/history entry points, synthetic preview, retry and responsive motion.

## Out of scope
Global shell, creation form redesign, delivery engine changes, schema migrations, new dependencies, unapproved permission-policy changes, production deployment and unrelated refactors.

## Acceptance criteria
- [ ] Search resets page and selection.
- [ ] stale responses ignored.
- [ ] restricted CREATE/EDIT/DELETE hidden.
- [ ] preview fails closed.
- [ ] existing entry points and viewport/keyboard checks.
- [ ] unscoped relationship counts withheld.

## Verification plan
Node 22; npm ci, frontend build, scoped lint and full lint regression, focused Node and Playwright tests, responsive/keyboard/reduced motion checks, existing module regressions, backend npm test and isolated MySQL where applicable. No production data or email delivery.

## Evidence and review
- Baseline: dfa9e1fd10198f8c66944957721c22fb028d61aa
- Checks: Isolated Node 22.16.0 `node --test tests/campaign-list.test.mjs`: 5/5 PASS, zero failures/skips. The three local source/test blobs exactly match Git at 0d0fb93 (verified with git hash-object). Integrated application build/lint/browser/backend NOT RUN locally because GitHub DNS is unavailable. [CI run 46573440787](https://github.com/ThunderKhan/crm-vsph/actions/runs/46573440787) for 0d0fb93 was pending at handoff. Independent review and maintainer visual/real smoke pending.
- Acceptance evidence: helper and fixture tests passed (UTC date formatting, page-local selection, invalid response rejection, deletion failure handling, isolated preview pagination/search/retry and blocked delivery writes). Seven browser cases authored, not yet verified. Detail return path and DEV-only preference guard source-reviewed; no full runtime acceptance.
- PR/integration: Pending.

## Handoff
- Next authorized action: User approved progression to CRM-035, but dependency regression failed. Verify remediation CI before claiming CRM-035.
- Updated: 2026-12-01

## 2026-12-01 regression remediation
CI [46573440787](https://github.com/ThunderKhan/crm-vsph/actions/runs/46573440787) on 0d0fb93 completed FAILURE: backend job SUCCESS; frontend build, lint, campaign browser and Projects/Opportunities/Accounts browser gates SUCCESS; shared Contacts/creation browser suite 75/76 PASS, one timeout at contact-motion.browser.spec.mjs:1530 waiting for obsolete inline Edit Preview campaign button. Source review confirms new row overflow menu replaces this locator. Corrected both create/edit test locators to open named campaign action menu, then select Edit campaign; preserved form validation, retry, persistence and owner/name assertions. Strengthened read-only check to open the menu and assert Edit and Delete absent. Fresh CI required; no production behavior changed in this remediation.

## Verified progression
CRM-034 remediation [CI 46575340878](https://github.com/ThunderKhan/crm-vsph/actions/runs/46575340878) completed SUCCESS on exact branch head 2dc40e5. User accepted preview and authorized CRM-035. Independent final review remains pending.
