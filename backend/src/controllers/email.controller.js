import { writeTemplate, duplicateTemplate, createVisualUpgrade } from "../lib/templateWrites.js";
import { normalizeTemplateInput, TEMPLATE_CATEGORIES } from "../lib/templateLifecycle.js";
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
    const { search = "", include_drafts, category } = req.query;
    if(category!==undefined&&!TEMPLATE_CATEGORIES.includes(category))return res.status(400).json({success:false,message:"Invalid template category."});
    const where = {
      tenant_fk: req.user.tenantFk,
      ...(include_drafts==="1"?{}:{status:"READY"}),
      ...(category===undefined?{}:{category}),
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
        status: true,
        category: true,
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
    const data=normalizeTemplateInput(req.body||{});
    const template=await writeTemplate(prisma,req.user.tenantFk,{data});
    
    return res.status(201).json({ success: true, message: "Template created.", data: template });
  } catch (error) {
    if(error.status&&error.status<500)return res.status(error.status).json({success:false,message:error.message});
    console.error("Create email template failed:", error.code || "write-error");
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
    const data=normalizeTemplateInput(req.body||{});
    const updated=await writeTemplate(prisma,req.user.tenantFk,{id,data,expected:req.body?.expected});

    return res.status(200).json({ success: true, message: "Template updated.", data: updated });
  } catch (error) {
    if(error.status&&error.status<500)return res.status(error.status).json({success:false,message:error.message});
    if(error.code==="P2025")return res.status(404).json({success:false,message:"Template not found."});
    console.error("Update email template failed:", error.code || "write-error");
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

/** POST /api/email-templates/:id/duplicate — stored snapshot, fresh non-default draft. */
export const duplicateEmailTemplate=async(req,res)=>{
 try{
  const copy=await duplicateTemplate(prisma,req.user.tenantFk,req.params.id);
  return res.status(201).json({success:true,message:"Template duplicated as draft.",data:copy});
 }catch(error){
  if(error.status&&error.status<500)return res.status(error.status).json({success:false,message:error.message});
  console.error("Duplicate email template failed:",error.code||"write-error");
  return res.status(500).json({success:false,message:"Server Error"});
 }
};

/** POST /api/email-templates/:id/visual-upgrade — separate, non-default draft. */
export const upgradeEmailTemplate=async(req,res)=>{
 try{
  const data=normalizeTemplateInput(req.body||{});
  const copy=await createVisualUpgrade(prisma,req.user.tenantFk,req.params.id,data,req.body?.expected);
  return res.status(201).json({success:true,message:"Visual upgrade saved as draft. Original preserved.",data:copy});
 }catch(error){
  if(error.status&&error.status<500)return res.status(error.status).json({success:false,message:error.message});
  console.error("Create visual upgrade failed:",error.code||"write-error");
  return res.status(500).json({success:false,message:"Server Error"});
 }
};
