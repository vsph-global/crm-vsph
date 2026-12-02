# Contact detail preview

Node 22, from fork branch feat/contact-detail-redesign: cd frontend; npm ci; npm run dev.

http://localhost:5173/dev/contact-preview?scenario=full&clean=1 (Details)

Append &contact_view=activity or &contact_view=opportunities. Use scenario=minimal or long, contactAccess=view for read-only; omit clean=1 for fixture controls. DEV-only adapter, no login, database or real mail. Actual Vite port may differ. Runtime not verified in connector session.

CRM-052 adverse-state preview: http://localhost:5173/dev/contact-preview?scenario=full&historyFailure=1 (keep fixture controls visible). Call history reads fail until Restore history requests is clicked; open Activity and click Retry. The sidebar must display Unavailable instead of empty values until recovery. No real services are used.

## Final visual acceptance (CRM-053)
Pull the latest feature branch and run the Vite development server. Compare full Details to Account Detail (`/dev/accounts-preview?clean=1&account_id=preview-account-1&detail=full`); confirm header/action alignment, highlights, flat canvas, grouped sections and scrolling. Exercise Activity and Opportunities, mobile, minimal and long data, and read-only scenario. Check failure/recovery above. These are manual acceptance steps, not completed checks.
