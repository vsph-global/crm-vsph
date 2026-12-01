# Tasks local preview

CRM-039 only. On the feature branch, from frontend run npm ci and npm run dev. Open http://localhost:5173/dev/tasks-preview for manager or append ?role=employee. Options ?readonly=1, ?empty=1, ?error=1, ?failWrite=1, ?clean=1. The actual Tasks component uses a development-only synthetic identity and in-memory API adapter; no token, real customer data or network fallback. Preview role checks do not replace isolated server authorization tests. Board, templates and manager workload are not implemented in this slice.
