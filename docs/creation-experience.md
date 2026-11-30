# CRM creation experience — approved direction and inventory

Date: 2026-11-30. Baseline: `f59a9ff5c10d73a7d230f1d9863e48e76d613a59`. User approved adaptive quick create / expanded workspace / compact composer and explicitly requested CRM-wide coverage, ticket breakdown and implementation on a fresh synchronized fork branch. The precise ticket granularity and field priorities are implementation proposals within that direction; no new business policy is approved.

## Goal
Fast repeated entry with progressive enrichment; complexity determines interaction pattern, not a universal mandatory wizard. Keep the active shell, VSPH tokens, Inter, existing navigation and server contracts. Use native accessible dialogs where appropriate; preserve focus, safe dismissal, visible errors, busy locking, keyboard navigation, responsive layouts, and reduced motion. No schema change, new package, external integration, automatic outreach, production deployment or permission change. Duplicate detection and persistent drafts require separate approval and matching/privacy design; not in this milestone. Save-and-add-another is scoped to contact rapid entry.

## Baseline inventory and decisions
The recursive source tree, routes and primary modal components were inspected. All remaining inline forms and call sites must be enumerated and verified in their assigned slices before rollout; this is not a claim of exhaustive runtime discovery.

| Surface | Current source | Pattern / disposition | Ticket |
| --- | --- | --- | --- |
| Contact create, list edit, account-linked create, contact detail edit/campaign assignment | AddContactModal, Contacts, AccDetailView, ConDetailView | Quick + expanded create; preserve accepted detail edit/campaign assignment until parity review | CRM-010/011 |
| Account / company | AddAccountModal, Accounts, AccDetailView | Progressive panel | CRM-012 |
| Opportunity | AddOpportunityModal, Opportunities, OppDetailView, ContactCommercialWorkspace | Guided workspace | CRM-013 |
| Project | AddProjectModal, Projects, ProjectDetailView | Compact panel | CRM-014 |
| Campaign | AddCampaignModal, Campaigns, CampaignDetailView | Instant dialog | CRM-015 |
| Task | AddTaskModal, Tasks, TaskDetailView, ContactTaskEditor | Compact composer | CRM-016 |
| Calls, contact activities, notes, meetings, emails and campaign emails | DashboardCallForm, ConDetailView, ContactActivityFields, ActivityComposerDialog, CampaignEmailComposer | Workflow-specific composers; retain accepted functionality | CRM-017 |
| Email templates, profile and other inline fields | EmailTemplates, profile, route/source audit | Context-specific editor; no forced wizard | CRM-018 |
| Invite employee and module access | InviteEmployeeModal, EmployeeAccessModal, Team | Guided invite, access review | CRM-019 |
| Platform admin employee / organization | UserFormModal, TenantManagement, TenantUsers, UsersManagement | Permission-sensitive admin editors | CRM-020 |
| Login, accept invite, auth and search/filter forms | loginForm, AcceptInvite, Searchbar, filters | Inventory, preserve distinct approved auth/search workflows unless separately authorized | CRM-021 |

## Five phases and vertical slicing
1. CRM-010: reusable foundation demonstrated on live application contact create path; no horizontal-only scaffolding.
2. CRM-011: flagship advanced contact and rapid entry.
3. CRM-012–018: module-by-module vertical migration and related activity/editor coverage.
4. CRM-019–020: separate high-risk admin slices, independent review required.
5. CRM-021: integrated regression/coverage review; no legacy removal until all callers are verified.

## First slice implementation plan
Add a creation-only surface alongside shared Modal, leaving existing edit flow unchanged. Reuse ContactForm state, default values, account lookup, validation and submit handler; render compact essentials or original full field layout against the same state, never both simultaneously. Use native dialog with safe close, focus restoration, sticky actions and responsive full-screen layout on narrow screens. Preserve defaultAccountId and existing API and callbacks. Add browser regression in existing contact preview suite for initial essentials, expansion/collapse draft preservation, errors, successful creation, cancellation and mobile. Run focused red/green where runtime available; do not claim acceptance from source inspection. No speculative generic field schema. Advanced section navigation/live summary and repeat entry belong to CRM-011.

## Verification
Read AGENTS, ENGINEERING, STATE, PRODUCT, both DESIGN files, relevant integration and role/task docs and tests before each slice. Use to-tickets/writing-plans for planning, interface-design for UI, test-driven-development and Playwright for regression, accessibility where needed, and code-review-excellence/verification-before-completion for review gates. Follow repo-local tracker over generic skill tracker. Use synthetic fixtures and existing preview routes; no production writes. Standard build/lint and relevant tests; negative permission/tenant tests for high risk. Track observed evidence, independent review and stakeholder feedback in each ticket.
