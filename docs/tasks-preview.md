# Tasks local preview

CRM-039 and CRM-040. On the feature branch, from frontend run npm ci and npm run dev. Open http://localhost:5173/dev/tasks-preview for manager or append ?role=employee. Options ?readonly=1, ?empty=1, ?error=1, ?failWrite=1, ?clean=1. The actual Tasks component uses a development-only synthetic identity and in-memory API adapter; no token, real customer data or network fallback. Preview role checks do not replace isolated server authorization tests. Append ?view=board&clean=1 for the board, or ?view=board&role=employee for employee mode. Deep link with &task_id=preview-task-1; board has bounded per-lane pages and accessible Move to controls. &failWrite=1 exercises rollback. Templates and manager workload remain deferred.

## CRM-041 preview
Open /dev/tasks-preview?clean=1 as manager; choose Templates → New template, edit or deactivate a custom template. In ?role=employee&clean=1 use Outreach 20, create the task, open its inspector, record 12 then 25 messages, and explicitly complete. Synthetic template state resets on full reload. Starter presets are immutable; custom templates are manager-only. No production requests.

## CRM-042 preview
Open /dev/tasks-preview?clean=1&view=workload as manager. Team workload uses all synthetic records, not the first task page; search team names, click a member or status/overdue count to open the filtered list, then switch to Board. Export workload page downloads the displayed members. In List select up to 20 eligible tasks, choose Reassign, Change priority or Change status, and Apply to selected. Use ?failWrite=1 to simulate a failed first mutation and check the retained failure report and selection. Employee deep links to workload fall back to list. No live API or production data.
