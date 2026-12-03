# Email template release review — CRM-066

## Scope and baseline
Approved CRM-059–066; baseline cdbaca158ff28deaaf966a86395e29d501f4a55d. Pre-review head 0bd322e227728c571aaf41aceead314d8d3ea5a4. Source review by the implementation assistant, not an independent reviewer. Connector-only; no local checkout/DB execution. Skills consulted: spec-to-code-compliance and verification-before-completion (the multi-agent compliance workflow is unavailable here). No PR, merge into main, deployment, real email, production reseed or database write. Maintainer subsequently authorized merging main into this feature branch only.

At audit start fork and official main both pointed to 89aea604ab2572c6e6ab891d74082fa4684a0dc9 (one commit ahead of the feature's baseline); feature 16 commits ahead of baseline, 62 changed files. Overlap: STATE.md and frontend/src/components/v2/dashboardLayout.jsx. Main reconciliation required before release: preserve newly merged opportunity/project flat layout, campaigns shell and email-template flat layout, merge both ledgers. Do not overwrite main or claim combined-tree CI. Maintainer to authorize integration and rerun exact-head gates. 

## Observed pre-review evidence
[CI 47129087861](https://github.com/ThunderKhan/crm-vsph/actions/runs/47129087861) at 0bd322e: backend 156/156, frontend focused 12/12, full frontend 196/196 (includes focused tests), email-template browser 21/21, contact browser 88/88. Both jobs success, lint/build and production fixture exclusion passed, Prisma validate/generate, empty DB bootstrap/refusal guards and populated pre-draft migration verified. Failure artifact skipped normally. All results refer to that revision only.

## Requirement audit
| Requirement | Evidence / status |
| --- | --- |
| R1 | Flat library and studio styling, shared shell; responsive browser tests at 360/768/1440/1920 passed at previous head. Actual screenshots pending inspection. |
| R2.01–10 | List/split, filters and sorting, full screen/partial/unsaved preview, raw/sample variables and insertion covered in library/recipient tests. |
| R2.11–16 | Source/visual modes, exact block round trip, draft lifecycle, default lock, duplicate and import/export tested; empty visual READY guard added during review. |
| R2.17–23 | Fifteen canonical built-ins plus two unseeded onboarding examples, source-parity tests, explicit non-default draft upgrades; consumer issue fixed during review. Existing tenant records remain unchanged. |
| R3 | Fluid table layouts, inline CSS, alt text, fixed HTTPS CTAs for built-ins, no fabricated reset flow; controlled HTML personalization escaped; legacy/custom HTML retains legacy interpolation behavior. No Gmail/Outlook certification or external image delivery guarantee. |
| R4 | Tenant/CONTACTS guards, draft delivery rejection, transactional default and upgrade snapshot checks, no new migration in review. Existing custom campaign messages without template ID remain allowed. |
| R5 | Existing motion tokens and reduced-motion rules; keyboard close/focus restoration covered; manual accessibility review pending (not a WCAG certification). |
| R6 | DEV-only fixture route, fail-closed adapters, production bundle exclusion; new campaign consumer fixture is opt-in and cannot send. |

## Review findings and remediation
1. Campaign composer dropped body_text for selected templates in preview, test and send. Preserve authored text only when a ready selected template's HTML remains unchanged; edited custom body gets fallback rather than stale text. Canonical controlled HTML is detected independently of plain-text alternative; missing text recovered from model, escaped personalization preserved. Remove reserved editor metadata on delivery, even after source edits. Arbitrary edited HTML remains source mode, not silently converted.
2. Campaign preview previously used sandbox without the shared deny-by-default document sanitizer. Reuse detached parser, CSP, blocked links/images, bundled logo and no-referrer; bound preview to 1 MiB.
3. Empty controlled HTML wrapper could be marked READY via API or source mode. Check canonical content at server lifecycle and studio save; empty drafts still permitted.
4. Release workflow captured failures only. Add screenshots for library, recipient and visual studio at four viewports (12 expected images) and upload artifact independently of test result; add actual campaign composer browser regression and marker exclusion.

## Final gates and rollout
[CI 47132536900](https://github.com/ThunderKhan/crm-vsph/actions/runs/47132536900) SUCCESS at 0fc11ec: backend 157/157, full frontend 197/197, template browser 26/26, contact browser 88/88 (468 total). The visual artifact was missing: later contact Playwright execution cleared the shared test-results directory before upload. Integration moves upload immediately after email tests and makes missing screenshots fail the job. Fresh integrated CI pending. Visual artifact review, independent reviewer approval and maintainer acceptance pending; do not mark DONE or release-ready. Local Windows/browser tests not run. No live email client testing. Verify the integrated revision against current upstream; use the existing isolated MySQL workflow, never point CI/local bootstrap at production. No automatic upgrade of existing tenants: the seed guard skips populated tenants; controlled upgrades remain opt-in separate drafts.

Rollback before release: revert scoped feature commits or discard feature branch changes with maintainer approval. After release, revert application code only with verified schema compatibility; additive status/category migrations may remain, but reverting to an older delivery implementation that ignores DRAFT is unsafe while drafts exist. Disable delivery/maintenance or resolve draft eligibility before such rollback, back up and verify migration state, and avoid destructive schema rollback. No execution authorized here.

## Main reconciliation — 2026-12-03
Maintainer authorized a real two-parent merge of fork/upstream main 89aea604ab2572c6e6ab891d74082fa4684a0dc9 into feature head 0fc11ec4dcd7c066a0d0c890a3bdf2b5a84e8dec. Exact three-way tree comparison from cdbaca1: 31 upstream paths changed; 28 nonoverlapping paths imported verbatim, three overlaps resolved (STATE.md preserves both ledgers; dashboardLayout preserves upstream record detail and campaigns shell plus template canvas; CampaignsPreview preserves record-detail scenarios and templateReview opt-in). No change to either main ref. Integrated CI additionally executes upstream record-detail browser suite and checks its fixture markers, with frontend timeout extended to accommodate both suites. Screenshot uploads precede other browser suites and missing artifacts now fail the gate. Local runtime, screenshot inspection and separate reviewer approval remain pending.
