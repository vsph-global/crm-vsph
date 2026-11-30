# Dashboard metric and workflow contract — integration readiness

Source audit against 954be4d: backend/src/controllers/dashboard.controller.js, backend/prisma/schema.prisma, backend/src/lib/modules.js, frontend/src/utils/modules.js, frontend/src/App.jsx, frontend/src/pages/{Contacts,Tasks,Opportunities}.jsx and contact workspace/creation modals. This is proposed metric semantics, not a deployed API contract.

| KPI | Proposed count | Actual backend support / gap |
|---|---|---|
| Calls logged | Non-deleted call records created during inclusive selected dates, by employee call_user_fk or tenant for organization roles | callsToday and callsByDay (7 days, capped fetch at 2000); needs bounded aggregate for arbitrary range and equal prior range. |
| Pitches completed | Distinct opportunities with opportunity_pitched_at in range, ownership scope, subject to confirmation of pitch business rules | Schema has pitched_at; controller has no historical pitch aggregate. Do not count current PITCH_DONE stage as historical completions. |
| Tasks completed | Distinct tasks transitioning to COMPLETED in range, deduplicated within range; decide re-open/re-completion semantics and assignee versus actor attribution | Task updates record status transitions, current work counts exist; historical metric and attribution need approval. |
| Opportunities created | Opportunities with opportunity_created_at in range, ownership scope | Schema timestamp exists, controller returns latest 5, not period aggregate. |

Employee dashboard controller applies ownership filters; organization roles use tenant-wide counts. Some module lists have tenant-wide visibility. Do not claim a module list equals a personal dashboard cohort until scope/filter contract is implemented. Confirm timezone (currently controller local-day semantics), date bounds, deleted records, attribution, reopened task rules, pitch semantics, and closing-stage policy. Restricted/unavailable metrics are not zero. No live targets exist in the verified controller; preview target is user-entered, non-persistent. Do not derive conversion from unrelated period counts.

## Routes / permission mapping

- CONTACTS VIEW: /v2/contacts; contact_id supported. Call activity belongs to a contact; Log a call requires CONTACTS CREATE in the contact workspace. Calls/pitches historical record filtering is not implemented in production dashboard.
- OPPORTUNITIES VIEW: /v2/opportunities; opportunity_id supported. New opportunity modal requires CREATE, name and close date. Pitch and creation KPI drill-downs use daily aggregates in preview, not an invented filtered list.
- TASKS VIEW: /v2/tasks; task_id and assigned_to supported. CREATE opens existing task modal from page; EDIT is needed for state change. No verified completed-period URL filter.
- Contacts/Tasks/Opportunities creation modals are triggered by page controls; no verified create query parameter. Preview memory-router state carries intent only, and isolated forms exercise local writes; real page/modal navigation needs integration.
- VIEW plus respective CREATE/EDIT checked for preview affordances; existing backend auth/tenant/action enforcement must remain authoritative. Server tests needed for denial, cross-tenant and employee ownership.

Pipeline is an open snapshot, exclude closed won/lost; controller stageGroups currently includes all stages. Upcoming opportunities in preview are a sample of current open snapshot, not exhaustive. Current controller recent opportunities sorted by creation time, not upcoming close date. Activity feed IDs may not identify the parent contact for calls; integration must provide parent contact ID rather than guess.

Deferred: export, configurable widgets. Live data integration and verified production routing are not part of this preview change.

## Implemented integration decisions
See [INTEGRATION.md](INTEGRATION.md). The live source now uses a separate overview endpoint with a 180-day IST window and exact parameterized database counts. Task KPI means currently completed tasks by latest completion timestamp, not historical transition events; reopening removes it from the current count but retains the task audit trail. This is an explicit implementation decision awaiting business validation. Target is persisted by tenant and signed-in user. No tenant-wide list policy was changed.
