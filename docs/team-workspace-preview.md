# Team workspace preview

Run frontend `npm ci` and `npm run dev`. Open `/dev/team-preview?clean=1` on Vite's local origin. Query variants: `role=owner`, `role=employee`, `empty=1`, `error=1`. Synthetic fixture, memory router and existing fail-closed preview API adapter; no real identity, backend or email. Review screenshots from branch workflow. Browser test: `npx playwright test --config=playwright.team.config.mjs` (pinned runner as in CI). Before/after visual acceptance pending.

CRM-068: `?long=1&clean=1` adds a synthetic long name/email and full module list. Search and one status filter are local to the existing tenant-scoped list; status counts include all records. Narrow member rows preserve all fields and actions using responsive semantic table markup with explicit roles. Initial breakpoint 992px container width; browser measurement required before acceptance.

CRM-069: `?failWrite=1&slow=1&clean=1` exercises failed writes and busy feedback; `?failResend=1` and `?warnResend=1` exercise resend failure and email delivery warnings. Synthetic memory only; no real email is sent.

CRM-070: `?grants=1&clean=1` supplies explicit empty Tasks action grants; `?failInvite=1&slow=1&clean=1` exercises invitation failure and retry, `?warnInvite=1&role=owner&clean=1` exercises the terminal synthetic invitation receipt, and `?failWrite=1&grants=1&slow=1&clean=1` exercises access save failure. No actual invitation transport or database is used.

CRM-071: open Work progress from the Team preview. `?unassignedWork=1&clean=1` includes an unassigned group; `?emptyWork=1` contains zero tasks; `?failWork=1&slowWork=1` exercises loading and retry; `?refreshWork=1` changes the fixture on refresh; `?personalWork=1` returns the wrong scope to verify rejection. Work metrics load independently of Members; no backend writes or live data.

CRM-072: `?error=1&slowDirectory=1&clean=1` verifies the directory retry loading announcement. Integrated Playwright screenshots cover Members (actual filtered long record), Invite, Work, and compact lifecycle confirmation at the named viewports. 720x450 is an effective viewport proxy, not actual browser zoom. Download `team-workspace-visual-evidence` from the relevant CI run to review images. Native zoom and assistive technology checks require manual verification.
