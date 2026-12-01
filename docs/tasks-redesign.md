# Tasks workspace — Release I

Approved 2026-12-01 by maintainer. Target /v2/tasks; fork ThunderKhan/crm-vsph, branch feat/tasks-redesign, synchronized base dfa9e1fd10198f8c66944957721c22fb028d61aa. CRM-039–042 checked against existing fork branch registries, including Campaigns CRM-034–038. CRM-043 calendar/contact scheduling deferred, not authorized.

## Product decisions

- Use existing organization admin/owner and employee roles, not a new manager role. Admin assigns eligible employees; owner retains existing assignment hierarchy; employee-created tasks are self-assigned by server; employees see only their work. Existing action grants, tenant, active membership and entitlement remain authoritative.
- Default employee personal list, manager organization list, alternate My tasks; hybrid List and Board share task state, filters and inspector. Use existing four statuses and three priorities. Agenda-like deadline groups in List; no separate Agenda page.
- Accurate open, due today, overdue, completed today summaries scoped to authorized filtered records, not a page. Due-date semantics: local calendar day using explicit UTC boundaries; overdue before server evaluation time; due today may overlap overdue today, group overdue takes precedence. Null deadlines remain unscheduled. Completed group takes precedence. Stable sorting, bounded queries, explicit current-page export, safe selection and failure recovery.
- Keep existing composer, contact/dashboard/project entry points, task_id/assigned_to links and work history. Quick completion of ordinary tasks sets 100% and explicit completed status; preserve historical records, no silent backfill; completion remains explicit. Existing restricted transitions enforced.
- Managers only create, edit and deactivate tenant templates; employees may view active templates and create self-assigned tasks from them. Admin/owner may assign eligible users. Seed or expose idempotent starter templates (outreach 10 and 20 required; other initial templates as proposed). Templates support ordinary or measurable tasks, default subject, description, category, priority, relative deadline, optional positive integer target and unit. Copy values into task snapshots, never retroactively change tasks. Manual nonnegative integer quantity, allow overachievement, derived capped percent, explicit completion after target, audit quantity changes and prevent lost updates. Additive migration only; validate legacy rows and rollback. No recurrence or automatic activity counting.
- Manager workload: open/status/overdue counts and drilldown, assignment oversight, permission-aware bulk operations and safe explicit exports; counts not productivity scores.
- Retain V2 shell, brand tokens, React/Vite/JSX/Tailwind and Express/Prisma/MySQL. Compact native workspace; no gradients, fake data in production, global restyle, new framework or decorative motion. Keyboard/focus, reduced motion, mobile/tablet/desktop, error/empty/loading/retry states. Preview only in Vite DEV with synthetic identity and isolated API; no actual auth bypass or customer data.
- Calendar/contact scheduling (CRM-043) deferred; no recurring tasks, notifications, subtasks, dependencies, time tracking, AI, custom statuses, or production deployment.

## Delivery and dependencies

- [CRM-039](tickets/CRM-039-tasks-daily-workspace.md): role-aware daily list, creation, discovery, counts, completion and preview.
- [CRM-040](tickets/CRM-040-tasks-visual-workflow.md): hybrid board and shared contextual inspector; depends on CRM-039.
- [CRM-041](tickets/CRM-041-tasks-templates-targets.md): manager-only template administration and measurable progress; depends on CRM-039.
- [CRM-042](tickets/CRM-042-tasks-manager-workspace.md): workload and bulk management, depends on CRM-039/040/041.
- Work sequentially on one branch; CRM-039 initially authorized; maintainer accepted local preview and authorized CRM-040 on 2026-12-01, subject to verified prerequisite CI. Each slice includes necessary layers, tests, motion and evidence. Existing creation CRM-016 is preserved; coordinate concurrent Campaigns/creation changes at integration.

## Verification

Follow AGENTS.md, ENGINEERING.md and ticket lifecycle. Node 22 locked installs, strict scoped lint, baseline lint regression, Vite production build, backend Node tests, isolated MySQL HTTP/permission tests, Prisma validation where applicable, Playwright synthetic preview and real isolated API smoke, 360/768/1440px and reduced motion. Review actual rendered output; independent review required; record PASS/FAIL/BLOCKED/NOT RUN with revision. No production data, destructive commands, merge or deployment. Rollback CRM-039 by reverting focused change; later additive template migration needs separate approved deployment plan.

## Skill coverage

219 entrypoints / 22 categories inventoried; relevant planning/design/motion/API/testing excerpts reviewed, exhaustive reading not completed. Use focused applicable references before edits, respecting AGENTS.md; do not execute vendored scripts indiscriminately.
