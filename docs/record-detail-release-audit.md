# Unified record details — integrated release audit (CRM-058)

Date: 2026-12-03. Branch: `feat/unified-record-detail-redesign`. Reviewed application revision: `2a97f7a9206d5f91b54c2561a803ca74569331b0`. Official upstream and fork main both `cdbaca158ff28deaaf966a86395e29d501f4a55d`. Maintainer authorized moving to CRM-058 after green integrated CI; that is not explicit visual acceptance, independent approval, or merge/deploy authorization.

## Verified integrated checkpoint

[CI run 47068948695](https://github.com/ThunderKhan/crm-vsph/actions/runs/47068948695) SUCCESS at reviewed revision; frontend job 144125751430, backend job 144125751840. Inspected job conclusions and logs, not merely the workflow badge.

| Gate | Result |
| --- | --- |
| Contact workspace, preview, motion | 32 + 28 + 10 = 70 passed |
| Opportunity creation/list/export | 4 + 11 = 15 passed |
| Project creation/list/export | 4 + 9 = 13 passed |
| Accounts unit/preview/export | 11 passed |
| Campaign creation/list/export/email history | 3 + 14 = 17 passed |
| Chromium Contacts / Opportunities / Projects / Campaigns / Accounts | 88 + 13 + 18 + 24 + 15 = 158 passed |
| Integrated record stress | 21 passed |
| Disposable MySQL and full backend | 1 + 146 = 147 passed |
| Total | **452 passed (126 frontend unit, 179 browser, 147 backend)** |
| Locked npm installs, production build, strict module/contact lint | PASS |
| Full lint regression | PASS: 51 baseline findings, 44 current, no new per-file/rule/severity findings |
| Production preview fixture marker scans (contact + three record modules) | PASS |
| Prisma validation/generation, isolated DB bootstrap and repeat-bootstrap rejection | PASS |
| Screenshot artifact | PASS: downloaded ZIP; 15 PNG entries verified and inspected |

No failed or skipped tests counted as passed; failure-only artifact step was skipped as expected. This is targeted CI coverage, not exhaustive security, accessibility or browser certification. Existing Playwright runner installation is isolated and pins its direct runner version; transitive resolution is not asserted fully locked.

## Complete source scope

Non-truncated recursive tree comparison by blob SHA: upstream 4,935 blobs, reviewed tree 4,947 blobs; 27 changed paths; 9 commits ahead, 0 behind. Categorization: 9 production presentation/navigation files (three detail components, shared RecordDetailLayout and CSS, dashboardLayout, three parent pages); 4 DEV preview files; 4 browser spec files; 1 Playwright config; 1 workflow; 8 documentation/ledger files. No backend, Prisma, schema, migration, manifests/lockfiles, auth/session/module guards, API client, deployment configuration, or Contact/Account component changes. The release-audit commit only adds documentation and an audit-path CI trigger to the already existing feature-branch validation workflow. No production runtime changes.

## Acceptance and behavior audit

| Criterion | Evidence/status |
| --- | --- |
| Shared visual language | PASS (automated + implementer screenshot review): flat #F8FAFC, common breadcrumb, identity, highlights, tabs, collapsible details, context sidebar and consistent actions. |
| Opportunity parity | Original/current source comparison: same GET and DELETE endpoints, permission-gated account/contact relationships, edit/create and Activity, existing date/value/close helpers; existing failure/retry and unknown-delete-receipt behavior retained. |
| Project parity | Same GET and POST /api/projects/delete contract, edit/task and Activity permissions, UTC project date helper. Keyed mount, response ID guard and cleanup address stale responses and synchronous-effect lint. |
| Campaign parity | Same GET, deleteCampaignIds helper and confirmed DELETE, edit/contact modal, Details/Contacts/Opportunities/Activity and original count helper; restricted/unavailable/zero remain distinct. Local selection preserved; no new status or per-campaign email attribution. |
| Shell/routes | Existing opportunity_id and project_id navigation retained. Campaign local detail host only activates scoped shell. Existing Contact/Account shell unchanged; their regression suites passed. |
| Permission boundaries | Original/current guard expressions compared for each detail view. Existing server auth/tenant/entitlement contracts and shared API/session code unchanged. Restricted browser cases and full backend regression passed; no new security policy. |
| Responsive and interaction | PASS: 360/768/1440/1920; long/minimal/read-only; fixed navigation, document/main/workspace overflow, scrolling, loading, request failure/recovery, focus-visible, reduced motion, tabs and return navigation. |
| Preview safety | Unchanged DEV-gated entrypoint, explicit preview session/API gates and no real backend fallback. Production marker scans passed; targeted check, not exhaustive byte audit. |
| Independent reviewer | PENDING: implementer performed this source and visual review; no separate reviewer invoked. |
| Maintainer visual acceptance | PENDING: user has not explicitly approved normal-record visuals or authorized merge. |

## Visual evidence inspected

[Artifact 15702355006](https://github.com/ThunderKhan/crm-vsph/actions/runs/47068948695/artifacts/15702355006), 1,163,029 bytes, expires 2026-12-10 08:57 UTC. Downloaded archive contains 15 PNGs: three modules × (360×560, 768×900, 1440×900, 1920×900 long states and 360×900 minimal states). Opened contact sheets of all 15 images. Desktop layouts show flat canvas, aligned action groups, divider hierarchy and sidebar; tablet and mobile show wrapped headings and fields. Minimal states visibly distinguish unset/zero/not linked. Extreme unbroken synthetic names repeat in breadcrumb/title, consume significant vertical space (especially at 360 and 768), and push actions/details below the initial viewport on the shortest mobile capture. Menu wraps onto its own row for Opportunity/Campaign in minimal mobile screenshots. No horizontal overflow was observed in assertions; vertical scrolling is intentional and tested. These are stress fixtures, not normal-record screenshots or evidence of pixel-perfect match. Sidebar/below-fold content in short viewport screenshots is verified by browser assertions rather than fully visible in the captures. No global navigation redesign. Recommend normal-data visual spot check and user approval; do not silently truncate actual names or change mobile navigation in this milestone.

## Remaining release gates and rollback

1. Verify the fresh CI at the final audit commit (workflow includes this audit path). Confirm both jobs and artifact upload; compare final head against upstream again before merge.
2. Maintainer: inspect [preview instructions](record-detail-preview.md), normal and edge records at mobile/desktop, all tabs, actions and permissions. Approve visual appearance explicitly or document requested fixes.
3. Separate reviewer: review diff, permission guard parity, shell scope, tests and residual risks; record approval or findings. No self-approval.
4. Obtain explicit authorization to create the PR. Merge/deploy require separate approval; merging may trigger production deployment per existing repository configuration. Re-check base and required checks before integrating.
5. After authorized release only: sign in with approved test account(s), open existing Opportunity/Project/Campaign details from lists, verify direct opportunity/project links and campaign return, correct values/relationships, Activity and visible actions, modal open/cancel, narrow screen scroll and Contact/Account regression. Test restricted account visibility where approved. Do not delete production records, send mail, or create real data as smoke tests. Inspect browser console/network for errors, no credentials/customer content in evidence. Stop release and escalate unexpected permission/data behavior.
6. Rollback: before merge, abandon the feature branch or revert scoped commits with authorization. After squash merge, revert the specific merge result via a reviewed rollback PR, rerun appropriate checks and redeploy through the existing approved process; do not reset shared main. No schema/data migration, no database rollback required for this change. Any real user mutations are separate from code rollback.

Residual limitations: 44 inherited lint findings remain, testing is Chromium with synthetic fixtures and isolated DB; not all devices, screen readers, live tenant records, extensions or production network conditions are covered. No authenticated production smoke or independent reviewer available in this session. No deployment or PR performed. Status: IN_REVIEW, not DONE. See linked tickets and STATE.md.

## Subsequent CI incident (2026-12-03)
Final audit run [47073707386](https://github.com/ThunderKhan/crm-vsph/actions/runs/47073707386) failed backend full regression (145/146) on invitation creation transaction deadlock; frontend passed. At that SHA the backend was unchanged versus upstream. User authorized a separately scoped invitation-creation retry correction; see CRM-058 for exact change and fresh verification requirement. The original scope statement above describes the audited UI revision, not the subsequent backend fix. Backend reviewer required; no schema/dependency/authorization policy change. Prior green test evidence is historical, not proof the corrective head passes.

## Fresh differential self-review and corrective checkpoint
User authorized a complete review of this redesign branch, justified corrections in one commit and fresh CI; explicitly deferred dependency remediation and local DB testing. No separate reviewer/subagent is available in this connector session; this is a fresh implementer self-review, not independent approval.

Reviewed baseline `cdbaca158ff28deaaf966a86395e29d501f4a55d` and head `9dc8122cb57f93009d810b736884ae3708e02948`: 11 commits ahead, 0 behind, 31 paths changed. Prior verified run [47075735788](https://github.com/ThunderKhan/crm-vsph/actions/runs/47075735788) SUCCESS (455 tests: 126 frontend unit, 179 Chromium, 150 backend; invitation concurrency and retry tests passed). User-supplied Windows logs at that revision: 126 frontend unit, 179 browser, 136 backend non-DB = 441 executed passing checks; 13 DB tests intentionally skipped in final local run. Local bootstrap previously failed on npm argument forwarding; no local DB pass claimed. CI is authoritative for DB testing. Strict scoped lint, production build, marker scan locally passed; full lint regression CI 51 -> 44 with no new findings. Browser runner install resolves transitive packages separately from locked production build. npm audit findings recorded in conversation and deferred by user, not resolved or declared safe.

Findings addressed:
- Medium (all three): overflow menu was positioned relative to its 44px trigger. On wrapped mobile rows at the left edge, right-aligned 192px dropdown can extend beyond the viewport. Position it against the full action group, constrain viewport width, retain focus/dismissal and 44px target. Add 9 browser tests across 360/768/1440, including hit-testing the actual button rather than only visibility.
- Medium (all three): async delete success invokes a stale parent close callback after record-local component unmount, potentially closing a newly selected record. Use synchronous layout-effect lifetime tracking; preserve truthful mutation toast but suppress obsolete navigation and unmounted state updates. Project menu closes/restores trigger before confirm to match other modules. Add 3 controlled delayed-receipt tests: delete first record, return, open another, release confirmed response and preserve second record. No server mutation/receipt policy changes; no automatic retry. Existing tests for cancellation/unknown results retained. Leaving during a real pending write may still require list refresh; no cancellation of committed mutation is implied.
- Low (Campaign): a non-array relationship response with a truthy length can crash on .map. Gate mapping with Array.isArray and preserve explicit unavailable state; add malformed collections regression.

Reviewed permission guard parity, existing route/deep link and edit/create callbacks, record fetch cleanup and ID guards, shared CSS scope, DEV-only adapter/production marker scans, and prior P2034 fix. Retry helper is opt-in for standalone invitation creation only; entire DB-only transaction reacquires tenant lock and revalidates issuer; no delivery within retry, no retries on ambiguous connection or authorization failures, bounded attempts; original caller-owned transactions remain unchanged. No additional backend changes in this checkpoint. Full application security review beyond changed scope is not claimed. No dependencies, schema, API contracts, permission policy or production configuration changed. New cases authored but not executed locally; connector-only, final CI required. Independent approval and explicit maintainer visual acceptance remain pending; no PR/merge/deploy authorized. Rollback by reverting this single corrective commit, then existing scoped rollback plan.
