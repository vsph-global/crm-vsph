# Contact email preview — approved design

Approved 2026-11-30. Individual contact composer only. Keep the native dialog and Compose as default. Two-mode segmented control and desktop/mobile preview, read-only personalized envelope, local attachment metadata, visible loading/error/retry, and existing send/cancel actions. Motion uses existing CRM timing/easing and reduced-motion rules; no animation dependency.

POST /api/emails/preview accepts the same draft fields as /send without attachments. Returns {success,data:{from,to,subject,text,html?}}; authentication and CONTACTS CREATE are required. Both handlers use the same tenant-scoped template preparation; only send calls Resend, validates files and checks sender eligibility. Plain text remains literal. Preview is a snapshot, not a locked send: template edits between preview and send may change delivery. No new storage or schema.

Render HTML in a sandboxed document with inert parsing, active markup/navigation removal and a deny-by-default resource policy. External images are blocked and disclosed. The known VSPH logo is loaded only from the bundled same-origin static asset and embedded as data; ordinary full-document body styling is retained. The preview approximates email layout, not a Gmail/Outlook simulation; stripping unsafe markup may affect fidelity. Attachments stay in draft state and are encoded only on send. Errors preserve the draft.

Tracking: [CRM-009](tickets/CRM-009-contact-email-preview.md).

Review remediation: contact-only subject limit 998 UTF-8 bytes, recipient 320 bytes, template identifier 191 bytes, personalization values 2 KiB each, combined rendered HTML/text 1 MiB, at most 4096 placeholders per field. Invalid types/unknown variables return 400; size violations return 413. Existing attachment policy is unchanged. The preview parses complete documents in a detached template contents document, preserves ordinary body styles and provides default link styling without navigation; selectors targeting the removed href attribute may still differ. The fixed local logo is embedded at most twice per preview to bound expansion.
