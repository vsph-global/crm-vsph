# Projects listing — delivery workspace

Approved 2026-11-30. Target /v2/projects. Base 3cc49c0521ad023ab7527ff6b73ef17f01f50433; branch feat/projects-redesign. Contacts PR #11 and Accounts PR #15 are the visual/engineering reference. Keep existing V2 navigation, real APIs, permissions and project create/edit form; coordinate with CRM-014 on feat/creation-experience and reserve CRM-026–029 for Opportunities. Recheck IDs before integration.

## Design and boundaries
Compact flat list; project identity, type, location, project date, status. Existing enum ACTIVE/INACTIVE and INBOUND/OUTBOUND; null values display Not set. Dates shown in UTC calendar-date format, no inferred deadlines. No owner or My Projects view; no invented progress, revenue, KPIs, new packages, migration or production deployment. Existing project_id query links preserved. Keyboard-accessible row action menu, focus restoration, selection feedback, skeletons, hover and button press, reduced motion reuse established Contacts CSS. Existing detail form not redesigned; return path for unavailable detail. Foundation preserves legacy delete endpoint without reporting a numeric deletion count; accurate affected counts and partial recovery belong to CRM-033. CSV current page only until CRM-033. Relationship context deferred; do not render legacy unscoped counts. Review current API consumers before changing contracts.

## Delivery
- [CRM-030](tickets/CRM-030-projects-workspace-foundation.md): Projects workspace foundation. Flat native-shell list, real existing API, search, pagination, accessible actions, page-local selection and current-page safe CSV. Existing form/detail entry, isolated synthetic preview, retry, responsive states and motion.
- [CRM-031](tickets/CRM-031-projects-discovery.md): Project discovery. All/Active/Inactive views, type/status/location/date filters, stable sorting, bounded query inputs, existing client compatibility.
- [CRM-032](tickets/CRM-032-projects-relationship-context.md): Project relationship context. Page-bounded permission-aware contact and open opportunity counts; live same-tenant predicates; direct detail/update soft-delete guards; preserve legacy consumers without leaking counts.
- [CRM-033](tickets/CRM-033-projects-selection-export.md): Selection and safe exports. Selected/current-page CSV and branded XLSX, explicit scope, safe spreadsheet data, actual deletion counts, partial failures and retry.

Final integration gate: independent review, green branch CI, actual local application smoke test, isolated DB/permission tests, Contacts/Accounts regressions, no production mutation. Rollback through normal revert/redeploy by authorized maintainer. No PR/merge authorized yet.

## CRM-031 discovery contract
Server-side combined type/status/location/UTC date bounds, stable sorting and validated bounded pagination; preserve existing list response and picker limits. Nullable enum filters explicitly use `unset`. Active/Inactive views share the status predicate. Invalid date ranges suppress requests and display corrective feedback. Relationship counts remain legacy and undisplayed pending CRM-032.

## CRM-032 relationship contract
Opt-in permission-aware counts, direct same-tenant links, live contacts and open stages, explicit unavailable/restricted states; legacy total counts only when independently permitted and available. Live-only detail/update. Platform-wide context unavailable (Accounts parity).

## CRM-033 selection/export contract
Page-local selection, selected/current-page CSV and branded XLSX, five project fields; server-validated live tenant soft deletion with affected counts, per-ID confirmation and visible retry selection. Shared export components require integration reconciliation with concurrent redesigns.
