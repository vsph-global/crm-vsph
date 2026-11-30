# CRM-003 — Readable contact links

- Status: IN_PROGRESS
- Feature/spec: user-approved contact permalink improvement (2026-11-30)
- Blocked by: None
- Owner/session: ChatGPT implementation session
- Branch/base revision: feat/contact-links-email-attachments / b375a2974224c9e492bac54fbbd9f09ec0e6de2d
- Risk: High (tenant-scoped record lookup)

## Objective
Open a contact by its existing human-readable contact_code, while retaining UUID-backed relationships and existing links.

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, PRODUCT.md, design guidance, contact routes/controllers, preview fixtures, contact release records and tests. Skills: to-tickets, React best practices, API design principles, verification-before-completion.

## Scope
Canonical /v2/contacts/CON-000008 route; resolve exact unique contact code using existing authenticated VIEW and tenant/soft-delete filters. Preserve UUID-based writes, navigation, list pagination, opportunity tab query and old UUID links. No schema change.

## Out of scope
Other module URLs, identifier generation, authorization policy changes, contacts-list redesign, deployment.

## Acceptance criteria
- [ ] Contact list and adjacent record navigation use readable links; direct/reloaded URL resolves the correct contact.
- [ ] Existing UUID deep links still work and canonicalize; tab changes and unsaved-draft protections remain intact.
- [ ] Unknown, deleted, unauthorized or cross-tenant code cannot disclose a contact.
- [ ] Existing contact tests and focused route regressions pass.

## Verification plan
Frontend build, scoped lint, contact workspace/preview/motion/browser tests; isolated backend contact DB tests including cross-tenant and deleted code lookup. Review source and diff. Rollback by reverting the scoped changes; old UUID links remain supported.

## Evidence and review
- Baseline: b375a2974224c9e492bac54fbbd9f09ec0e6de2d
- Checks: NOT RUN
- Independent review: Pending

## Handoff
Next authorized action: implement and verify the route and scoped lookup. Updated: 2026-11-30.
