# Campaigns local preview

From frontend, run npm ci and npm run dev. Open http://localhost:5173/dev/campaigns-preview. Options: ?clean=1, ?empty=1, ?error=1, ?readonly=1, ?holdSearch=1 (test hook). Uses native shell and synthetic API adapter only in Vite DEV; unsupported calls fail closed. Existing create/edit and composer can open but mutation/delivery requests are deliberately rejected; synthetic campaign deletion is local in memory. Email history uses a synthetic send record. No credentials or production services required.

CRM-034 excludes unscoped legacy relationship counts pending CRM-036. Current-page CSV includes name/owner/created only. Verify creation, edit and send integrations separately against an isolated authenticated backend with mocked transport. Never send real mail.

Composer last-used sender/template preferences are not read or written by the DEV preview. The existing detail workspace has an explicit Back to campaigns action.

CRM-036 preview: ?relationships=contacts, ?relationships=opportunities, ?relationships=none, ?relationships=unavailable. First synthetic campaign has 2 contacts and 1 open opportunity out of 3 total. Read-only preview grants CAMPAIGNS:VIEW only.

CRM-037: ?readonly=1 permits selection/export, not deletion. ?failDelete=1 simulates one failure deleting AMC, then succeeds on retry; all changes are synthetic and local to the preview session.

CRM-038: select Email history in native preview. ?historyError=1 simulates first list failure, ?detailError=1 simulates first detail failure. ?mockSend=1 allows a synthetic in-memory send to demo-contact@example.invalid, including attachment payload; no actual delivery occurs. Default preview blocks delivery.
