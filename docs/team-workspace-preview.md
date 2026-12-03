# Team workspace preview

Run frontend `npm ci` and `npm run dev`. Open `/dev/team-preview?clean=1` on Vite's local origin. Query variants: `role=owner`, `role=employee`, `empty=1`, `error=1`. Synthetic fixture, memory router and existing fail-closed preview API adapter; no real identity, backend or email. Review screenshots from branch workflow. Browser test: `npx playwright test --config=playwright.team.config.mjs` (pinned runner as in CI). Before/after visual acceptance pending.

CRM-068: `?long=1&clean=1` adds a synthetic long name/email and full module list. Search and one status filter are local to the existing tenant-scoped list; status counts include all records. Narrow member rows preserve all fields and actions using responsive semantic table markup with explicit roles. Initial breakpoint 992px container width; browser measurement required before acceptance.

CRM-069: `?failWrite=1&slow=1&clean=1` exercises failed writes and busy feedback; `?failResend=1` and `?warnResend=1` exercise resend failure and email delivery warnings. Synthetic memory only; no real email is sent.

CRM-070: `?grants=1&clean=1` supplies explicit empty Tasks action grants; `?failInvite=1&slow=1&clean=1` exercises invitation failure and retry, `?warnInvite=1&role=owner&clean=1` exercises the terminal synthetic invitation receipt, and `?failWrite=1&grants=1&slow=1&clean=1` exercises access save failure. No actual invitation transport or database is used.
