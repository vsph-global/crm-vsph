# Dashboard enhancement — proposed extension of flat-interface milestone

Date: 2026-12-02. Status: APPROVED (user authorized implementation 2026-12-02; CRM-048 first). Branch: feat/flat-interface-redesign. Reviewed baseline: 91505f0d832d8672a4b81a6a9299d3aff242091d. Parent [flat interface redesign](flat-interface-redesign.md). Preserve approved #F8FAFC single canvas, flat sections, shell, Inter, VSPH palette, existing table styling and contact detail behavior.

## Outcome and audience

Turn the dashboard from a passive report into a compact daily decision workspace: what happened in the selected period, what needs action now, and which opportunities need attention. Organization admin/owner remains tenant-wide and employee remains personal, with module VIEW/CREATE/EDIT and record-level edit restrictions unchanged. No per-employee leaderboard or change to ownership policy. Keep greeting, quick actions, refresh and personal call target. Separate reporting period from current snapshots in labels and layout.

## Verified baseline

- Active /v2/dashboard renders DashboardLive and DashboardView. dashboardPeriod already receives 180 days of calls, pitches, completed tasks and created opportunities, calculates all four totals and prior comparisons, but series aggregates calls only. OutreachChart hardcodes call wording in its axis, SVG accessible label, point labels and peak summary. KPI clicks currently open daily detail dialogs; retain that contract.
- WorkQueue offers All, Overdue, High priority and Completed filters. Backend queue contains open tasks due today or earlier or high priority, plus tasks completed today (up to 1,000; explicit failure if exceeded). It is sorted by due date and ID. No raw task due-date field in overview response; do not parse localized due labels. Attention counts for overdue and high priority derive from queue; they overlap. Upcoming deadlines indicator is not interactive.
- Pipeline counts all open opportunities in authorized scope, including unassigned stage. Upcoming opportunity list is only the earliest five open records closing today or later; stage selection filters that subset, not the whole pipeline. Server urgentCount is exact for today through the next three calendar days; returned records have urgent boolean. Recent activity contains latest five events. Do not conflate these scopes.
- Existing access gates, routes and preview/live actions are in dashboardModel, DashboardLive and dashboardOverview.js. Use existing data only; restricted values must not appear as zero or unauthorized selectable metrics.

## Proposed slices

### CRM-048 — Multi-metric performance explorer

Keep four KPI summaries and their drill-down actions. Make the existing chart a single selectable performance explorer with Calls logged (default), Pitches completed, Tasks completed, Opportunities created; only permitted choices. Reuse daily rows, grouping, equal preceding ranges and custom date validation; chart labels, values, peak, accessible data table, legend and comparison selection must follow selected metric. Reset chart selection when metric or range changes, avoid stale or restricted series, deterministic permitted fallback if access changes, restricted state if none permitted. Preserve existing initial calls view and 7/30/90/custom controls. No new KPI, denominator, query, API, dependency or graph library. Preview and production share components.

### CRM-049 — Action-first current work

Introduce a compact flat current-work/attention strip near top, before historical charts; replace rather than duplicate existing Needs attention section. Keep historical controls scoped to reporting. Expose current overdue and high-priority counts as separate overlapping filters (not summed); current work queue remains labeled as due/urgent work, not all tasks or exclusively due today. Order open overdue first, then other open high priority, then remaining open, then completed; preserve original order within buckets (no localized due string parsing). Show count and an initial bounded visible list (proposed 5 rows), with accessible Show more/Show all and existing filters; never imply hidden rows don't exist. Preserve task write confirmation, undo/reopen, edit restrictions, error recovery and focus restoration. Add generic Open Tasks navigation via existing module path, with no claim it reproduces dashboard cohort. No new task status, policy or server query. Preview cases: overdue+high overlap, high due later, no due date, completed/read-only/restricted, large list, no work.

### CRM-050 — Honest pipeline and closing-soon workflow

Keep donut and existing authorized stage counts, with selected stage and clear state, exact total and explicit current snapshot label. Distinguish full open pipeline from the five-record upcoming preview; no filtered count implies all opportunities in stage. Show closing-soon cue using urgent flags; make upcoming deadlines attention control switch to closing-soon preview and focus its heading (coordinate CRM-049 strip integration after its gate). Preserve exact urgentCount from server, including if greater than preview rows; preview fixture fallback must be labeled limited if exact count unavailable (prefer add synthetic exact count with coherent records). Stage filter and closing-soon filter compose with clear controls; empty copy distinguishes no records in preview from no records in tenant. Generic Open Opportunities link uses existing authorized route; no invented filtered deep link or promise of cohort parity. Preserve table columns, actions, permissions and role scope. No new API or query; if exact full-stage/urgent list is later requested, a separately approved bounded server contract is required.

## Layout and interaction

Welcome and quick actions -> current work attention strip -> reporting controls + existing four KPIs -> single metric explorer and pipeline -> work queue/upcoming and activity. On desktop use existing two-column reading structure; on mobile stack with reachable controls, no horizontal page overflow. Work queue stays readily reachable from attention strip; do not move keyboard/DOM order out of sync. Current snapshot labels remain independent of selected historical range. No cards or new dashboard surfaces. Do not alter approved Contact Detail.

## Verification and release

Each ticket must have synthetic populated, empty and permission cases and relevant unit/preview/live mocked browser assertions. Run existing dashboard-release-validation workflow (Node 22, build, scoped lint, model tests, dashboard/contact/login browser suites, isolated backend regressions) and compare at 360/768/1440/1920. Maintain DEV-only preview fixtures and no real writes. Explicitly test restricted metric switching, date range/metric totals, queue sorting and disclosure, task action confirmation, stage/urgency/preview-limit behavior, and snapshot independence. Keep historical green evidence at 6c01461; after these slices are approved, implemented and verified, refresh CRM-047 integrated audit on final revision and obtain separate reviewer and visual acceptance before PR/merge. No new release ticket necessary. Revert individual enhancement commits for rollback, no migration expected.

## Approved decisions

Proposed chart metric switcher, action-first layout and five-row initial queue; scope remains frontend-only including preview/test changes. Boss's specific requirements were not provided beyond improving dashboard; these are recommendations, not represented as boss-approved. Maintainer approved the proposed breakdown and authorized implementation on 2026-12-02; verify each slice before advancing. No revenue forecasting, conversion rates (not linked cohorts), employee rankings, new data sources, campaigns/project dashboards, auto-refresh, global filter, customization or production deployment.
