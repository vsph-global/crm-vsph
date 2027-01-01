// CRM-064: source catalog for new/empty-tenant seeding only. Existing records are never rewritten here.
export const LOGO_URL = "https://app.vsph.in/crm/vsph-logo-email.png";
export const COMPANY_NAME = "VSPH";
export const COMPANY_TAGLINE = "Innovation. Technology. People.";
export const COMPANY_WEBSITE = "https://vsph.in/";
export const FOOTER_TEXT = "VSPH | Innovation. Technology. People. | https://vsph.in/";

function escapeHtml(value){return String(value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
export function header(){return `<tr><td bgcolor="#001B44" style="background:#001B44;padding:30px 20px;text-align:center"><img src="${LOGO_URL}" alt="${COMPANY_NAME}" width="200" style="display:block;width:200px;max-width:100%;height:auto;border:0;margin:0 auto"></td></tr>`;}

export function footer(){return `<tr><td bgcolor="#001B44" style="background:#001B44;padding:30px 20px;text-align:center;color:#bfcddd;font:13px/1.6 Arial,Helvetica,sans-serif"><p style="margin:0 0 8px;font-size:16px;font-weight:700;color:#ffffff">${COMPANY_NAME}</p><p style="margin:0 0 6px">${COMPANY_TAGLINE}</p><p style="margin:0 0 6px"><a href="${COMPANY_WEBSITE}" style="color:#9bc9ff;text-decoration:underline">vsph.in</a></p><p style="margin:0;font-size:11px;color:#bfcddd">&copy; 2026 VSPH. All rights reserved.</p></td></tr>`;}

export function wrapper(title,bodyHtml){return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)}</title></head><body style="margin:0;padding:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#334155"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background:#ffffff">${header()}<tr><td style="padding:28px 24px;color:#334155;font:16px/1.65 Arial,Helvetica,sans-serif;overflow-wrap:break-word">${bodyHtml}</td></tr>${footer()}</table></body></html>`;}

// Stored templates from before the fluid redesign still carry a 600px card wrapper.
const LEGACY_CARD_STYLE="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 10px 25px -5px rgba(0, 0, 0, 0.1);";
export function fluidTemplateHtml(html){
  if(typeof html!=="string"||!html.includes(LEGACY_CARD_STYLE))return html;
  return html
    .replace("background:#f1f5f9;","background:#ffffff;")
    .replace('<td align="center" style="padding:20px;">','<td align="center" style="padding:0;">')
    .replace(LEGACY_CARD_STYLE,"width:100%;background:#ffffff;");
}

export function btn(label,url){const href=notificationHref(url);return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px"><tr><td bgcolor="#00255A" style="background:#00255A;border-radius:4px"><a href="${href}" style="display:inline-block;border:1px solid #00255A;padding:12px 20px;color:#ffffff;font:600 16px/1.4 Arial,sans-serif;text-decoration:none">${escapeHtml(label)}</a></td></tr></table>`;}

export function line(text,color="#334155",size="16px",weight="400"){return `<p style="margin:0 0 16px;color:${color};font-size:${size};font-weight:${weight};line-height:1.65">${escapeHtml(text)}</p>`;}

export function heading(text,size="28px"){return `<h1 style="margin:0 0 20px;color:#00255A;font-size:${size};font-weight:700;line-height:1.25">${escapeHtml(text)}</h1>`;}

// System notifications have configured, token-bearing links; the catalog has a narrower allowlist.
function notificationHref(url) {
  if (typeof url !== "string" || /[\u0000-\u0020\u007f]/u.test(url)) throw new Error("Invalid email destination");
  const parsed = new URL(url);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
  if (parsed.username || parsed.password || (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && loopback))) throw new Error("Invalid email destination");
  return escapeHtml(url);
}
function catalogButton(label, url) {
  if(!["https://app.vsph.in/","https://vsph.in/"].includes(url))throw new Error("Unsupported built-in email destination");
  return btn(label, url);
}

function makeTemplate([name,subject,category,kicker,title,paragraphs,cta]){const greeting="Hello {{contact_firstname}},";const body=`${line(kicker,"#0069C8","14px","700")}${heading(title)}${line(greeting)}${paragraphs.map(p=>line(p)).join("")}${cta?catalogButton(...cta):""}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse"><tr><td style="border-top:1px solid #D5DEE7;padding-top:18px;color:#334155;font:15px/1.6 Arial,sans-serif">Kind regards,<br><strong style="color:#00255A">{{employee_name}}</strong><br>{{employee_email}}</td></tr></table>`;return {name,subject,category,html:wrapper(title,body),text:[kicker,title,greeting,...paragraphs,...(cta?[`${cta[0]}: ${cta[1]}`]:[]),"Kind regards,\n{{employee_name}}\n{{employee_email}}",FOOTER_TEXT].join("\n\n"),is_default:name==="Welcome New Client"};}

const definitions = [
  [
    "Welcome New Client",
    "Welcome to {{company_name}}!",
    "ONBOARDING",
    "Welcome aboard",
    "Welcome to {{company_name}}!",
    [
      "Welcome aboard. We look forward to working with you.",
      "If you have questions about getting started, reply to this email and we will help you with the next steps."
    ],
    null
  ],
  [
    "Follow Up",
    "Following up - {{company_name}}",
    "SALES_OUTREACH",
    "Following up",
    "Following up",
    [
      "I wanted to follow up on our recent conversation at {{company_name}}.",
      "Are there any questions we can answer or next steps you would like to discuss?"
    ],
    null
  ],
  [
    "Meeting Request",
    "Meeting Request - {{company_name}}",
    "SALES_OUTREACH",
    "Meeting request",
    "A time to connect",
    [
      "I would like to arrange a conversation about your priorities and how {{company_name}} can help.",
      "Please reply with a convenient date, time and time zone. We can confirm the details together."
    ],
    null
  ],
  [
    "Meeting Confirmation",
    "Your meeting is confirmed - {{company_name}}",
    "OPERATIONS",
    "Meeting confirmation",
    "Your meeting is confirmed",
    [
      "We look forward to speaking with you.",
      "Please refer to the meeting invitation for the agreed time and joining details. Reply if you need to reschedule."
    ],
    null
  ],
  [
    "Invoice / Payment Reminder",
    "Invoice Reminder from {{company_name}}",
    "FINANCE",
    "Payment reminder",
    "A reminder about your invoice",
    [
      "This is a reminder to review your outstanding invoice from {{company_name}}.",
      "Please use the payment instructions on your invoice. If you have already paid or need clarification, reply so we can reconcile the details."
    ],
    null
  ],
  [
    "Project Update",
    "Project Update - {{company_name}}",
    "OPERATIONS",
    "Project update",
    "An update on your project",
    [
      "We would like to keep you informed about your project with {{company_name}}.",
      "Reply with any questions, priorities or items you would like us to address in the next update."
    ],
    null
  ],
  [
    "Task Assignment",
    "New task assigned - {{company_name}}",
    "OPERATIONS",
    "Task assignment",
    "A new task has been assigned",
    [
      "A task has been assigned to you by {{employee_name}}.",
      "Open your CRM workspace to review the task, its deadline and any instructions. Reply if you need clarification."
    ],
    [
      "Open CRM",
      "https://app.vsph.in/"
    ]
  ],
  [
    "Account Created",
    "Your {{company_name}} account is ready",
    "ACCOUNT_SECURITY",
    "Account access",
    "Your account is ready",
    [
      "Your {{company_name}} CRM account has been created.",
      "Use your authorized sign-in method to access your workspace. If you cannot sign in, contact your administrator."
    ],
    [
      "Open CRM",
      "https://app.vsph.in/"
    ]
  ],
  [
    "Password Reset",
    "Password reset assistance - {{company_name}}",
    "ACCOUNT_SECURITY",
    "Account security",
    "Need help resetting your password?",
    [
      "If you need to reset your {{company_name}} password, contact your authorized administrator through your usual support channel.",
      "Never send your password or verification codes by email. This message does not contain a password-reset link."
    ],
    null
  ],
  [
    "Thank You",
    "Thank you - {{company_name}}",
    "CLIENT_RELATIONS",
    "Thank you",
    "Thank you",
    [
      "Thank you for your time and for choosing {{company_name}}.",
      "We appreciate the opportunity to work with you. Please reach out if there is anything else we can help with."
    ],
    null
  ],
  [
    "Introduction / Cold Outreach",
    "Introduction from {{company_name}}",
    "SALES_OUTREACH",
    "Introduction",
    "Hello from {{company_name}}",
    [
      "I am {{employee_name}} from {{company_name}}. I would like to introduce our services and learn more about your priorities.",
      "If this is relevant to your work, reply and we can arrange a conversation."
    ],
    [
      "Explore VSPH",
      "https://vsph.in/"
    ]
  ],
  [
    "Proposal / Quote",
    "Your proposal from {{company_name}}",
    "SALES_OUTREACH",
    "Proposal",
    "Your proposal for review",
    [
      "We would welcome your feedback on the proposal from {{company_name}}.",
      "Please review the proposal provided separately or with this message. Reply with questions or changes you would like us to discuss."
    ],
    null
  ],
  [
    "Contract / Agreement",
    "Contract for your review - {{company_name}}",
    "SALES_OUTREACH",
    "Agreement review",
    "Your agreement for review",
    [
      "Please review the agreement provided by {{company_name}}.",
      "Use the agreed signing process and reply if anything needs clarification before you proceed."
    ],
    null
  ],
  [
    "Feedback Request",
    "We value your feedback - {{company_name}}",
    "CLIENT_RELATIONS",
    "Feedback",
    "We value your feedback",
    [
      "We would appreciate your feedback about your experience with {{company_name}}.",
      "What worked well, and what could we improve? Reply with any suggestions you would like to share."
    ],
    null
  ],
  [
    "Newsletter / Update",
    "News from {{company_name}}",
    "MARKETING",
    "Company news",
    "News from {{company_name}}",
    [
      "We would like to share news and updates from {{company_name}}.",
      "Visit our website for more information, or reply with topics you would like to hear about."
    ],
    [
      "Visit VSPH",
      "https://vsph.in/"
    ]
  ]
];
const starters = [
  [
    "Employee onboarding starter",
    "Welcome to the team - {{company_name}}",
    "ONBOARDING",
    "Employee onboarding",
    "Welcome to the team",
    [
      "We look forward to working with you at {{company_name}}.",
      "Your administrator will provide access instructions and onboarding details separately. Contact them if you need assistance."
    ],
    null
  ],
  [
    "Organization onboarding starter",
    "Getting started with {{company_name}}",
    "ONBOARDING",
    "Organization onboarding",
    "Getting your organization started",
    [
      "Welcome to {{company_name}}. We look forward to helping your organization get started.",
      "Please coordinate with your designated administrator to confirm your workspace, access and onboarding next steps."
    ],
    null
  ]
];

export const emailTemplates = definitions.map(makeTemplate);
// Proposed examples, not seeded and not connected to authentication or invitation delivery.
export const emailTemplateStarterExamples = starters.map(makeTemplate);
