# Email Template Studio redesign — approved 2026-12-03

Maintainer approved the proposed eight-slice plan and authorized the first ticket on a new fork branch. Parallel record detail redesign already reserves CRM-054–058; this milestone uses CRM-059–066. Preserve the same approved scopes. Branch `feat/email-templates-redesign`, base `cdbaca158ff28deaaf966a86395e29d501f4a55d`.

## Requirements
- R1: Exact #F8FAFC via crm-flat-workspace, no enclosing content cards/borders/shadows; existing V2 shell, Inter, navy/core blue, transparent groups and separators. Match Contacts and Contact Detail. Inputs, menus and actual email document may retain functional surfaces. No artificial metrics.
- R2.01–05: Full-width directory, list/split modes, name and subject search, sorting/filtering/categories, preview every saved template.
- R2.06–10: Blank/scaffold/partial and unsaved preview; full-screen desktop/mobile, raw/sample personalization, searchable on-demand variables and cursor insertion.
- R2.11–16: Full-screen studio, HTML source and controlled visual blocks, duplicate, draft lifecycle, atomic default, import/export HTML.
- R2.17–23: Redesign all 15 existing built-ins, intent-specific CTAs only when valid, fluid full-width email, DEV-only populated preview, deliberate micro-interactions, preserve contact/campaign delivery and safe explicit upgrades.
- R3: Delivered emails use conservative responsive tables, inline critical CSS, semantic headings, readable text, alt text, actual valid links and meaningful plain-text alternatives; no animation dependency or claims of exact Gmail/Outlook rendering. No generic CTA everywhere. Reset links require real secure token workflow; no fabricated links. Existing custom HTML never silently rewritten.
- R4: Existing tenant and CONTACTS grants, transactional defaults, existing route, schema/API compatibility; drafts cannot be delivered or default. Isolated DB tests only; no actual email send.
- R5: Reuse existing motion tokens (0/100/160/200/250ms, cubic-bezier(.23,1,.32,1)); hover, press, focus, selection, copy, save, errors, reduced motion; no transition: all in new CSS. No decorative motion.
- R6: DEV fixture route /dev/email-templates-preview, clean view, populated, empty/error, restricted, failure/long examples, actual UI, synthetic identity and in-memory adapter fail closed; no production bundle marker. Expand each ticket's fixtures as capabilities land. Initial fixtures contain representative HTML for all 15 named built-ins, not production content. Draft cases only when draft semantics exist; blank unsaved preview in CRM-060/061.

## Scope and progression
- [CRM-059](tickets/CRM-059-email-template-library.md): Flat template library and DEV preview. Flat #F8FAFC library; name and subject search, name/date sorting, default filter, compact permission-aware actions, existing create/edit/delete and variable reference. Mount real UI on isolated populated DEV route.
- [CRM-060](tickets/CRM-060-email-template-preview.md): Interactive recipient preview. List and split views, safe full-screen HTML/text preview, desktop/mobile, raw/sample values and blank/scaffold states. Reuse sandbox and verify no network, navigation or send.
- [CRM-061](tickets/CRM-061-email-template-studio.md): Template studio and personalization. Full-screen editor, live preview, variable reference and cursor insertion into subject/HTML/text, preserve custom HTML and default.
- [CRM-062](tickets/CRM-062-email-template-drafts.md): Draft lifecycle and delivery protection. Additive draft status, legacy records ready by default, saved blank/scaffold drafts, transition validation, prevent default/send selection and server-side delivery for incomplete drafts.
- [CRM-063](tickets/CRM-063-email-template-organization.md): Template organization and reuse. Persistent predefined categories, filters, duplication (new non-default ID), HTML import/export and contextual management.
- [CRM-064](tickets/CRM-064-html-email-redesign.md): Professional HTML email redesign. Redesign all 15 built-ins plus proposed employee/organization starter examples; fluid outer width, readable content, meaningful CTA with valid destinations only, HTML and plain-text parity; secure reset only if real workflow exists.
- [CRM-065](tickets/CRM-065-visual-email-editor.md): Controlled visual editor and safe upgrades. Controlled headings, paragraphs, images, CTA, divider, signature, header/footer; HTML fallback, explicit before/after upgrade and recoverable original.
- [CRM-066](tickets/CRM-066-email-template-release-review.md): Integrated QA and release review. Verify requirements, responsive/accessibility/motion, email renderer, security, migrations, existing consumers, production fixture exclusion, independent and maintainer review.

## Verification and changes
Each slice needs focused tests, scoped lint, build, relevant existing browser regressions, CI at exact revision and recorded review; no weakening existing tests. Verify 360/768/1440/1920 and reduced motion. Full backend and isolated DB gate where applicable. Record changes here by requirement/date/affected tickets/approval/evidence. No PR, merge, deployment or production data mutation authorized.

Design decisions: directory default, optional split view, source-first until controlled editor, predefined categories, deliberate draft status, explicit layout upgrade with backup. Defer analytics, history, AI copy, drag-drop builder.
