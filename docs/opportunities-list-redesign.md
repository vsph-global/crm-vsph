# Opportunities listing — commercial workspace

Approved 2026-11-30. Branch feat/opportunities-redesign; upstream base 3cc49c0521ad023ab7527ff6b73ef17f01f50433. Visual reference: merged Contacts PR #11 and Accounts PR #15. Scope /v2/opportunities; preserve existing shell, permissions, detail design, opportunity_id links, forms (concurrent CRM-013), shared clients and stage semantics. No migrations, new dependencies, production access or deployment.

## Delivery
- CRM-026: native flat responsive list; current API name search/stage filter, pagination, existing CSV and actions; request freshness, loading/error/empty, synthetic preview and microinteractions. Keep existing delete-gated selection until CRM-029.
- CRM-027: server-side discovery, personal views, stage/owner/account/date filtering, stable sorting and bounded inputs; inspect all callers before contract changes.
- CRM-028: actual deal value/currency, permission-aware linked account/contact, close date and next step; no fabricated values or cross-currency totals. Verify related-record tenant scope and detail authorization. No enforced stage transitions.
- CRM-029: VIEW-based page-local selection, CSV and correctly branded XLSX, confirmed deletion and failure handling; retain hard-delete semantics and investigate relation constraints.

Final integration: isolated MySQL, backend regressions, strict scoped lint and legacy lint comparison, Contacts/Accounts browser regressions, responsive and keyboard/motion checks, local visual acceptance, independent review, upstream sync and approved PR. No Kanban, dashboard, forecasting or form redesign.
