import { prisma } from "../lib/prisma.js";
import { prepareContactEmail } from "../lib/contact-email.js";
import { sendMail, senderBlockedReason } from "../services/email.service.js";
import { validateEmailAttachments } from "../lib/email-attachments.js";

const resolveContactEmail = req => prepareContactEmail({
  draft: req.body || {},
  user: req.user,
  findTemplate: query => prisma.email_template.findFirst(query),
});

/** POST /api/emails/preview — render only, never send or persist. */
export const previewContactEmail = async (req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    const rendered = await resolveContactEmail(req);
    return res.status(200).json({ success: true, data: rendered });
  } catch (error) {
    const status = error.status || 500;
    if (status >= 500) console.error("Preview contact email failed:", status);
    return res.status(status).json({ success: false, message: error.status && status < 500 ? error.message : "Could not preview the email." });
  }
};

/** POST /api/emails/send */
export const sendContactEmail = async (req, res) => {
  try {
    const sender = req.user.email;
    const blocked = senderBlockedReason(sender);
    if (blocked) return res.status(400).json({ success: false, message: blocked });
    const validatedAttachments = validateEmailAttachments(req.body?.attachments);
    const rendered = await resolveContactEmail(req);
    await sendMail({
      ...rendered,
      replyTo: sender,
      ...(validatedAttachments.length ? { attachments: validatedAttachments } : {}),
    });
    return res.status(200).json({ success: true, message: "Email sent." });
  } catch (error) {
    // Provider responses can contain message or attachment data; do not echo or log them.
    const status = error.status || 500;
    if (status >= 500) console.error("Send contact email failed:", status);
    return res.status(status).json({
      success: false,
      message: status === 502 ? "Email provider rejected the message. Check your attachments and try again." : error.status ? error.message : "Could not send the email.",
    });
  }
};

/** GET /api/email-templates */
export const listEmailTemplates = async (req, res) => {
  try {
    const { search = "" } = req.query;
    const where = {
      tenant_fk: req.user.tenantFk,
      ...(search
        ? { OR: [{ name: { contains: search } }, { subject: { contains: search } }] }
        : {}),
    };
    const templates = await prisma.email_template.findMany({
      where,
      orderBy: [{ is_default: "desc" }, { name: "asc" }],
      select: {
        email_template_id: true,
        name: true,
        subject: true,
        body_html: true,
        body_text: true,
        is_default: true,
        created_at: true,
        updated_at: true,
      },
    });
    return res.status(200).json({ success: true, data: templates });
  } catch (error) {
    console.error("List email templates failed:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

/** POST /api/email-templates */
export const createEmailTemplate = async (req, res) => {
  try {
    const { name, subject, body_html, body_text, is_default } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: "Template name is required." });
    }
    if (!subject || !String(subject).trim()) {
      return res.status(400).json({ success: false, message: "Subject is required." });
    }
    if (!body_html || !String(body_html).trim()) {
      return res.status(400).json({ success: false, message: "Body is required." });
    }

    const tenantId = req.user.tenantFk;

    // If marking as default, unset other defaults for this tenant.
    if (is_default) {
      await prisma.email_template.updateMany({
        where: { tenant_fk: tenantId, is_default: true },
        data: { is_default: false },
      });
    }

    const template = await prisma.email_template.create({
      data: {
        tenant_fk: tenantId,
        name: String(name).trim(),
        subject: String(subject).trim(),
        body_html: String(body_html).trim(),
        body_text: body_text ? String(body_text).trim() : null,
        is_default: Boolean(is_default),
      },
    });

    return res.status(201).json({ success: true, message: "Template created.", data: template });
  } catch (error) {
    console.error("Create email template failed:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

/** GET /api/email-templates/:id */
export const getEmailTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const template = await prisma.email_template.findFirst({
      where: { email_template_id: id, tenant_fk: req.user.tenantFk },
    });
    if (!template) {
      return res.status(404).json({ success: false, message: "Template not found." });
    }
    return res.status(200).json({ success: true, data: template });
  } catch (error) {
    console.error("Get email template failed:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

/** PUT /api/email-templates/:id */
export const updateEmailTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, subject, body_html, body_text, is_default } = req.body || {};

    const template = await prisma.email_template.findFirst({
      where: { email_template_id: id, tenant_fk: req.user.tenantFk },
    });
    if (!template) {
      return res.status(404).json({ success: false, message: "Template not found." });
    }

    if (is_default) {
      await prisma.email_template.updateMany({
        where: { tenant_fk: req.user.tenantFk, is_default: true },
        data: { is_default: false },
      });
    }

    const updated = await prisma.email_template.update({
      where: { email_template_id: id },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(subject !== undefined ? { subject: String(subject).trim() } : {}),
        ...(body_html !== undefined ? { body_html: String(body_html).trim() } : {}),
        ...(body_text !== undefined ? { body_text: body_text ? String(body_text).trim() : null } : {}),
        ...(is_default !== undefined ? { is_default: Boolean(is_default) } : {}),
      },
    });

    return res.status(200).json({ success: true, message: "Template updated.", data: updated });
  } catch (error) {
    console.error("Update email template failed:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

/** DELETE /api/email-templates/:id */
export const deleteEmailTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const template = await prisma.email_template.findFirst({
      where: { email_template_id: id, tenant_fk: req.user.tenantFk },
    });
    if (!template) {
      return res.status(404).json({ success: false, message: "Template not found." });
    }
    await prisma.email_template.delete({ where: { email_template_id: id } });
    return res.status(200).json({ success: true, message: "Template deleted." });
  } catch (error) {
    console.error("Delete email template failed:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};
