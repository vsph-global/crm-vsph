import { isEmail } from "./onboarding.logic.js";
import { interpolate } from "./email-render.js";

function invalid(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

// Shared by preview and delivery; neither template lookup nor rendering sends mail.
export async function prepareContactEmail({ draft = {}, user, findTemplate }) {
  const { to, subject, body, template_id, template_vars = {} } = draft;
  const sender = user.email;
  let finalTo = String(to || "").trim();
  if (!template_id) {
    if (!isEmail(finalTo)) throw invalid("A valid recipient email is required.");
    if (!String(subject || "").trim()) throw invalid("A subject is required.");
    if (!String(body || "").trim()) throw invalid("A message body is required.");
    return { from: sender, to: finalTo, subject: String(subject).trim(), text: String(body) };
  }

  if (typeof template_id !== "string" || !template_vars || typeof template_vars !== "object" || Array.isArray(template_vars)) {
    throw invalid("Invalid email template.");
  }
  const template = await findTemplate({
    where: { email_template_id: template_id, tenant_fk: user.tenantFk },
  });
  if (!template) throw invalid("Email template not found.", 404);

  const vars = {
    contact_firstname: template_vars.contact_firstname ?? "",
    contact_lastname: template_vars.contact_lastname ?? "",
    contact_name: template_vars.contact_name ?? "",
    contact_email: template_vars.contact_email ?? "",
    employee_name: template_vars.employee_name ?? user.name,
    employee_email: template_vars.employee_email ?? sender,
    company_name: template_vars.company_name ?? user.tenantName ?? "VSPH CRM",
    company_tagline: template_vars.company_tagline ?? "Innovation. Technology. People.",
    company_website: template_vars.company_website ?? "vsph.in",
    current_date: template_vars.current_date ?? new Date().toLocaleDateString(),
  };
  finalTo = String(template_vars.to || to || "").trim();
  if (!isEmail(finalTo)) throw invalid("A valid recipient email is required.");
  return {
    from: sender,
    to: finalTo,
    subject: interpolate(template.subject, vars),
    html: template.body_html ? interpolate(template.body_html, vars) : "",
    text: template.body_text ? interpolate(template.body_text, vars) : "",
  };
}
