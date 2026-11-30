# Opportunities redesign — final integration audit

Date: 2026-11-30. Branch: feat/opportunities-redesign. Upstream main and base: 3cc49c0521ad023ab7527ff6b73ef17f01f50433. Audited tip: 1a4104636b41afd5f88a253252fc8a3ac15aad12. Scope CRM-026–029; no new ticket.

## Observed evidence
[CI 46426863574](https://github.com/ThunderKhan/crm-vsph/actions/runs/46426863574) SUCCESS on the audited tip, both jobs. Frontend unit/workbook tests, production build, strict scoped and full lint regression, Opportunities/Accounts/Contacts Chromium; isolated MySQL bootstrap guard, Prisma migration parity and backend regressions passed by job step conclusions. Branch diff 31 paths, five commits ahead of unchanged upstream; no manifests, lockfiles, schema or migrations. Shared export and preview files require coordination with parallel Projects/creation work before integration.

## Findings
- High — inherited activity endpoint for opportunity accepted module membership instead of VIEW, then fetched calls/tasks through raw contact FK, bypassing contact VIEW and employee own-task restriction. Restrict opportunity activity to parent tenant, valid live linked contact, independent CONTACTS VIEW and TASKS VIEW; employees see only their assigned tasks. Suppress corrupt foreign user labels. Validate scalar entity/id, hide unavailable Activity tab, add HTTP negative tests. Other entity activity paths retain existing policy; broader activity review belongs in a separate coordinated change.
- Medium — detail deletion bypassed exact deletedCount verification, had no rejected-response recovery or duplicate guard, and nested buttons inside button. Replace with sibling menu, focus/Escape/outside handling, explicit permanent confirmation, single-flight guard, strict success receipt, and reload on uncertain result. Add browser coverage for cancel, confirmed delete and response loss.
- Low — page-clamp after deletion could retain off-page selection; clear selection on automatic page change. Failure message previously stated refresh was complete before result arrived; use present-progress wording.
- Existing creation form uses all-or-nothing relation fetch and default values on edits; concurrent CRM-013 owns the form. No changes to form here. Verify restricted edit and owner preservation with isolated real backend after coordination. Legacy global platform view cannot offer tenant-specific linked options; document limitation rather than expose global lookup.
- Read projection reviewed: related account/contact names require independent VIEW; same-tenant valid FK retained for authorized editors for legacy form compatibility; no raw relation names in export. Existing project/campaign scalar FK contract unchanged. No cross-currency aggregation, no dependency added. CSV formula neutralization and text-only XLSX tested on audited tip.
- Deletion is irreversible hard delete, no auto-replay after lost response; reverting code cannot restore data. No deployment or production writes.

## Release evidence and remaining gates
Audit changes authored remotely; fresh full CI required. No local runtime or independent reviewer available; maintainer visual acceptance pending. Verify 360/768/1440, keyboard, reduced motion, page/selected CSV and desktop Excel, detail back/delete, isolated real create/edit. Recheck upstream and reconcile shared files/STATE with concurrent branches immediately before PR. Do not mark tickets DONE until acceptance and integration.

Proposed PR title: feat(crm): redesign Opportunities workspace with discovery and safe exports.
