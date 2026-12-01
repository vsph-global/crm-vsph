# Campaigns — outreach workspace
Approved 2026-12-01. Target /v2/campaigns. Base dfa9e1fd10198f8c66944957721c22fb028d61aa; branch feat/campaigns-redesign. Follow merged Contacts PR #11, Accounts #15, Opportunities #17, Projects #18 and creation PR #19. Preserve CRM-015 form, V2 shell, existing tenant and action permissions and email delivery contracts.

## Design and delivery
Flat compact responsive native workspace, campaign identity, owner, created date, accessible actions, restrained motion, search, pagination and clear states. Use existing Contacts styling, VSPH tokens and Inter. No fake metrics, campaign lifecycle statuses, or per-campaign email attribution: campaign_email has no campaign FK. Relationship counts are deliberately withheld in foundation until independently scoped in CRM-036; do not export unscoped counts. Existing detail retained pending CRM-036 security hardening. Email history remains existing component until CRM-038; header export applies to campaigns tab only.

- CRM-034 foundation: existing API, search, page-local DELETE-gated selection, safe current-page CSV (name/owner/created), native entry points, synthetic isolated preview, error/empty and request freshness. No claim of numeric deletion receipts.
- CRM-035 discovery: All/My campaigns, owner/date filters, bounded server queries and stable sorting.
- CRM-036 context: live same-tenant permission-aware relationship counts, open opportunity semantics, direct detail/update soft-delete guards and related VIEW enforcement.
- CRM-037 selection/export: VIEW-based selection, explicit selected/current-page CSV/XLSX, actual deletion confirmations, partial failure recovery.
- CRM-038 email history: responsive history, subject/sender/status/date discovery, detail and correct export; no change to sending logic.

No schema migrations, new runtime dependencies, delivery engine changes, production tests, PR, merge or deployment. All slices require scoped regression checks; independent review and real isolated smoke/visual acceptance before release. Normal revert by authorized maintainer.
