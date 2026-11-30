# Contacts listing — BDE outreach workspace

Approved 2026-11-30. Target /v2/contacts; base ee9acfaa78c38a218c47c9b30b69916b7d8140d4 (upstream main including login and dashboard merges).

## Product intent
A BDE registers prospective customers, finds and prioritizes relationships, and opens the existing contact details workspace to log outreach and follow-ups. This is a working directory, not an analytics dashboard. Preserve the V2 shell, contact detail UI, routes, tenant and module permissions, existing CRUD and real data.

## Design
Compact brand-consistent header, search and record count; responsive table with identity, account, email, relationship stage, owner, call outcome and accessible overflow actions. Contact code remains visible beneath the name. Show unset stage explicitly, never infer a call from the legacy call-status default. Use subtle hover, button press, copy confirmation, keyboard focus, skeletons, explicit error/empty states and reduced motion. Use the existing brand tokens, Inter and no new dependencies.

## Delivery
Ticket numbers updated after upstream PR #10; listing slices previously CRM-003–006 are now CRM-005–008.
- CRM-005: listing foundation, existing API, responsive layout and interactions.
- CRM-006: dataset-level views, filters and sorting with bounded server-side queries.
- CRM-007: permission-aware last interaction and follow-up summaries; no per-row request waterfall. Review task visibility and semantics before implementation.
- CRM-008: selection and export semantics, safe bulk operation behavior.

The existing list API supports pagination/search only. Do not fake global filters or due-contact metrics. No new migration is proposed for the foundation. Future slices must validate contracts and authorization before implementation.

## Verification
Use synthetic records only; existing contact model/motion/browser tests, focused listing regression, strict contact lint, build, 360/768/1440px visual and keyboard checks, denied action and failure scenarios. Independent review pending. No production mutation, PR, merge or deployment authorized by this specification.
