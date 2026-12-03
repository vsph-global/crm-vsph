import { isEmail } from "./onboarding.logic.js";
import { visualEmailBlocks,stripVisualMetadata,escapeVisualValue } from "./email-render.js";
import {renderVisualBlocks} from "./visualTemplate.js";
import { assertDeliveryTemplate } from "./templateLifecycle.js";

const SUBJECT_BYTES = 998;
const MESSAGE_BYTES = 1024 * 1024;
const VARIABLE_BYTES = 2048;
const MAX_PLACEHOLDERS = 4096;
const variableKeys = ["contact_firstname", "contact_lastname", "contact_name", "contact_email", "employee_name", "employee_email", "company_name", "company_tagline", "company_website", "current_date", "to"];

function invalid(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

function stringField(value, label, limit) {
  if (typeof value !== "string") throw invalid(`Invalid ${label}.`);
  if (Buffer.byteLength(value) > limit) throw invalid(`${label} is too large.`, 413);
  return value;
}

// Count UTF-8 bytes before allocating the expanded string. Bound both source
// and placeholder count, including placeholders that expand to empty strings.
function renderBounded(source, vars, limit, label) {
  const value = stringField(source ?? "", label, MESSAGE_BYTES);
  let bytes = 0, cursor = 0, count = 0;
  const parts = [];
  for (const match of value.matchAll(/\{\{(\w+)\}\}/g)) {
    if (++count > MAX_PLACEHOLDERS) throw invalid("Too many template placeholders.", 413);
    const literal = value.slice(cursor, match.index);
    const replacement = Object.hasOwn(vars, match[1]) ? vars[match[1]] : "";
    bytes += Buffer.byteLength(literal) + Buffer.byteLength(replacement);
    if (bytes > limit) throw invalid(`${label} is too large.`, 413);
    parts.push(literal, replacement);
    cursor = match.index + match[0].length;
  }
  const tail = value.slice(cursor);
  if (bytes + Buffer.byteLength(tail) > limit) throw invalid(`${label} is too large.`, 413);
  parts.push(tail);
  return parts.join("");
}

// Shared by preview and delivery; neither template lookup nor rendering sends mail.
export async function prepareContactEmail({ draft = {}, user, findTemplate }) {
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) throw invalid("Invalid email draft.");
  const { to, subject, body, template_id, template_vars = {} } = draft;
  const sender = user.email;
  let finalTo = to === undefined ? "" : stringField(to, "Recipient", 320).trim();
  if (template_id !== undefined && typeof template_id !== "string") throw invalid("Invalid email template.");
  if (!template_id) {
    if (!isEmail(finalTo)) throw invalid("A valid recipient email is required.");
    const finalSubject = stringField(subject, "Subject", SUBJECT_BYTES).trim();
    const text = stringField(body, "Message", MESSAGE_BYTES);
    if (!finalSubject) throw invalid("A subject is required.");
    if (!text.trim()) throw invalid("A message body is required.");
    return { from: sender, to: finalTo, subject: finalSubject, text };
  }

  stringField(template_id, "Template ID", 191);
  if (!template_vars || typeof template_vars !== "object" || Array.isArray(template_vars)) throw invalid("Invalid email template.");
  for (const [key, value] of Object.entries(template_vars)) {
    if (!variableKeys.includes(key)) throw invalid("Unknown template variable.");
    stringField(value, "Template variable", key === "to" ? 320 : VARIABLE_BYTES);
  }
  finalTo = (template_vars.to || finalTo).trim();
  if (!isEmail(finalTo)) throw invalid("A valid recipient email is required.");
  const template = await findTemplate({ where: { email_template_id: template_id, tenant_fk: user.tenantFk } });
  assertDeliveryTemplate(template);

  const vars = {
    contact_firstname: template_vars.contact_firstname ?? "",
    contact_lastname: template_vars.contact_lastname ?? "",
    contact_name: template_vars.contact_name ?? "",
    contact_email: template_vars.contact_email ?? "",
    employee_name: template_vars.employee_name ?? user.name ?? "",
    employee_email: template_vars.employee_email ?? sender ?? "",
    company_name: template_vars.company_name ?? user.tenantName ?? "VSPH CRM",
    company_tagline: template_vars.company_tagline ?? "Innovation. Technology. People.",
    company_website: template_vars.company_website ?? "vsph.in",
    current_date: template_vars.current_date ?? new Date().toLocaleDateString(),
  };
  for (const value of Object.values(vars)) stringField(value, "Template variable", VARIABLE_BYTES);
  const finalSubject = renderBounded(template.subject, vars, SUBJECT_BYTES, "Subject");
  const blocks=visualEmailBlocks(template.body_html),source=stripVisualMetadata(template.body_html);
  const html = renderBounded(source,blocks!==null?Object.fromEntries(Object.entries(vars).map(([key,value])=>[key,escapeVisualValue(value)])):vars,MESSAGE_BYTES,"Message");
  const text = renderBounded(template.body_text||(blocks!==null?renderVisualBlocks(blocks).body_text:template.body_text), vars, MESSAGE_BYTES - Buffer.byteLength(html), "Message");
  return { from: sender, to: finalTo, subject: finalSubject, html, text };
}
