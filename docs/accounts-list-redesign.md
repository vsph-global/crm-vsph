# Accounts listing — company relationship workspace

Approved 2026-11-30. Target /v2/accounts; base f59a9ff5c10d73a7d230f1d9863e48e76d613a59. Use the merged Contacts listing (upstream PR #11) as the visual and behavioral reference. Keep V2 navigation, existing account detail, existing create/edit form and tenant/action policy. Coordinate with feat/creation-experience (CRM-010–021); do not edit its form components or tickets.

## Intent and design
A BDE or organization administrator finds, reviews and manages companies. Flat compact layout, count, account name/code, type, industry, location, owner and actual ACTIVE/INACTIVE status; overflow actions, predictable paging, clear loading/error/empty states. Use existing VSPH tokens, native keyboard controls, reduced motion and responsive record layouts. No KPI cards or invented metrics.

## Delivery
- [CRM-022](tickets/CRM-022-accounts-workspace-foundation.md): Accounts workspace foundation. Flat native-shell list with existing data; compact identity/code, type, industry, location, status, search, pagination, permission-aware actions, existing detail and form entry, error/retry and loading states. Development-only isolated preview with synthetic records.
- [CRM-023](tickets/CRM-023-accounts-discovery.md): Account discovery and personal views. Add bounded server-side search, type/status/industry/owner filters, personal views and deterministic sorting; preserve existing list consumers and tenant scope.
- [CRM-024](tickets/CRM-024-accounts-relationship-context.md): Account relationship context. Add owner display and permission-scoped counts of live related contacts/open opportunities only after confirming authoritative predicates. No row-by-row requests.
- [CRM-025](tickets/CRM-025-accounts-selection-export.md): Account selection, export and bulk operations. Page-local selection, accessible animated controls, CSV and branded XLSX with explicit scope and spreadsheet safety; accurate deletion results and partial failure recovery. Reuse stable Contacts primitives only with regression coverage.
Final integration gate: all slice checks, independent review, local visual acceptance, CI and existing Contacts regressions. No migration, new runtime dependency, production data access, merge or deployment authorized.

## Contract boundaries
Existing account endpoint accepts page/limit/search; account owner is required, type optional, legacy COMPETITER spelling retained at persistence boundary. Account detail and account_id query links remain intact. Search expansion and owner/context enrichment belong to later tickets; selection/export and deletion accuracy belong to CRM-025. Preserve shared consumers. Related counts require both module and tenant scope; verify open-stage semantics before exposing them.

## CRM-024 relationship context
Opt-in context=1 enriches only the returned page, with tenant-scoped owner name and independently authorized contact/open opportunity counts. Open stages: PITCH_DONE, FOLLOW_UP, CONTRACT_OUT; exclude null and terminal stages. Contact counts exclude soft-deleted rows. Restricted/unavailable metrics carry no count. Existing account detail, legacy list consumers and form contracts remain unchanged.

## CRM-025 selection and export
VIEW allows current-page selection and CSV/XLSX downloads; DELETE separately gates destructive actions. Export selected visible rows (otherwise current page) only. Nine fixed account fields; no relationship counts in exports. Shared branded OOXML writer retains the Contacts wrapper. Listing delete confirms actual affected rows and retains failed visible selections after reload. No new packages.

Final integration audit: [accounts-list-release-audit.md](accounts-list-release-audit.md). Existing detail design is retained; relation authorization and safe return navigation hardened so detail cannot bypass listing restrictions.
