import { buildWelcomeLoginUrl } from "../lib/publicUrls.js";
import { prisma } from "../lib/prisma.js";
import { clientUserSelect, protectedEmployeeError } from "../lib/employeeSecurity.js";
import { withMembership, membershipError, revokePendingInvitations } from "../lib/membershipWrites.js";
import { CLIENT_ROLES, isEmail, validateNewPassword } from "../lib/onboarding.logic.js";
import { hashPassword } from "../lib/passwords.js";
import { upsertCrmEntitlement } from "../services/entitlement.service.js";
import { sendInvitationEmail } from "../services/email.service.js";
import { emailTemplates } from "../lib/email-templates.js";

const tenantInclude = {
  tenant_entitlements: {
    where: { app_code: "CRM" },
    select: {
      entitlement_status: true,
      external_subscription_ref: true,
      effective_end: true,
      last_synced_at: true,
    },
  },
};

export const getTenants = async (req, res) => {
  try {
    const { page = 1, limit = 50, search = "" } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const where = search
      ? {
          OR: [
            { tenant_name: { contains: search } },
            { tenant_code: { contains: search } },
          ],
        }
      : {};

    const [tenants, total] = await Promise.all([
      prisma.tenant.findMany({
        where,
        skip,
        take,
        orderBy: { tenant_created_at: "desc" },
        include: {
          ...tenantInclude,
          _count: {
            select: { tenant_users: true, tenant_accounts: true },
          },
        },
      }),
      prisma.tenant.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: tenants,
      pagination: {
        totalRecords: total,
        currentPage: Number(page),
        totalPages: Math.ceil(total / take),
        limit,
      },
    });
  } catch (error) {
    console.error("Error fetching tenants:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const createTenant = async (req, res) => {
  try {
    const { tenant_name, tenant_code, tenant_plan } = req.body;

    if (!tenant_name || !tenant_code) {
      return res.status(400).json({
        success: false,
        message: "Tenant name and code are required",
      });
    }

    const existing = await prisma.tenant.findUnique({
      where: { tenant_code },
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "A client with this code already exists",
      });
    }

    const tenant = await prisma.$transaction(async (tx) => {
      const row = await tx.tenant.create({
        data: {
          tenant_name,
          tenant_code,
          tenant_plan: tenant_plan || "STARTER",
          tenant_sync_status: "INTERNAL_MANUAL",
        },
      });
      // Internal support creation still needs a valid entitlement.
      await upsertCrmEntitlement(
        { tenantFk: row.tenant_id, status: "ACTIVE" },
        tx
      );
      // Seed default email templates for the new tenant.
      await tx.email_template.createMany({
        data: emailTemplates.map((t) => {
          const { html, text, ...rest } = t;
          return {
            ...rest,
            body_html: html,
            body_text: text,
            tenant_fk: row.tenant_id,
          };
        }),
      });
      return row;
    });

    res.status(201).json({
      success: true,
      message: "Client created successfully",
      data: tenant,
    });
  } catch (error) {
    console.error("Error creating tenant:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const updateTenant = async (req, res) => {
  try {
    const { id } = req.params;
    const { tenant_name, tenant_status, tenant_plan, tenant_code } = req.body;

    if (tenant_code) {
      const clash = await prisma.tenant.findUnique({ where: { tenant_code } });
      if (clash && clash.tenant_id !== id) {
        return res.status(409).json({
          success: false,
          message: "A client with this code already exists",
        });
      }
    }

    const dataToUpdate = {};
    if (tenant_name !== undefined) dataToUpdate.tenant_name = tenant_name;
    if (tenant_status !== undefined) dataToUpdate.tenant_status = tenant_status;
    if (tenant_plan !== undefined) dataToUpdate.tenant_plan = tenant_plan;
    if (tenant_code !== undefined) dataToUpdate.tenant_code = tenant_code;

    const tenant = await prisma.tenant.update({
      where: { tenant_id: id },
      data: dataToUpdate,
    });

    res.status(200).json({
      success: true,
      message: "Client updated successfully",
      data: tenant,
    });
  } catch (error) {
    console.error("Error updating tenant:", error);
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Client not found" });
    }
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const deleteTenant = async (req, res) => {
  try {
    const { id } = req.params;

    const counts = await prisma.tenant.findUnique({
      where: { tenant_id: id },
      include: {
        _count: { select: { tenant_users: true, tenant_accounts: true } },
      },
    });

    if (!counts) {
      return res.status(404).json({ success: false, message: "Client not found" });
    }

    if (counts._count.tenant_users > 0 || counts._count.tenant_accounts > 0) {
      return res.status(409).json({
        success: false,
        message:
          "This client still has users or CRM data. Remove them first, or set the client to Inactive.",
      });
    }

    await prisma.tenant.delete({ where: { tenant_id: id } });

    res.status(200).json({
      success: true,
      message: "Client deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting tenant:", error);
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Client not found" });
    }
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const getTenant = async (req, res) => {
  try {
    const { id } = req.params;
    const tenant = await prisma.tenant.findUnique({
      where: { tenant_id: id },
      include: {
        ...tenantInclude,
        _count: {
          select: { tenant_users: true, tenant_accounts: true, tenant_invitations: true },
        },
      },
    });

    if (!tenant) {
      return res.status(404).json({ success: false, message: "Client not found" });
    }

    res.status(200).json({ success: true, data: tenant });
  } catch (error) {
    console.error("Error fetching tenant:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const getTenantUsers = async (req, res) => {
  try {
    const { id } = req.params;
    const users = await prisma.user.findMany({
      where: { tenant_fk: id },
      select: {
        user_id: true,
        user_name: true,
        user_email: true,
        user_role: true,
        user_department: true,
        user_status: true,
        user_is_tenant_owner: true,
        tenant_fk: true,
      },
      orderBy: { user_created_at: "desc" },
    });
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.error("Error fetching tenant users:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const createTenantUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { user_name, user_email, user_password, user_role, user_department, user_status } = req.body;

    if (typeof user_name !== "string" || !user_name.trim() || !isEmail(user_email) || !user_password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    const passwordError = validateNewPassword(user_password);
    if (passwordError) return res.status(400).json({ success:false, message:passwordError });
    if (user_status !== undefined && typeof user_status !== "boolean") return res.status(400).json({success:false,message:"Invalid status"});
    if (!CLIENT_ROLES.includes(user_role || "ADMIN")) {
      return res.status(400).json({ success: false, message: "Invalid role for a client user" });
    }

    const tenant = await prisma.tenant.findUnique({ where: { tenant_id: id } });
    if (!tenant) {
      return res.status(404).json({ success: false, message: "Client not found" });
    }

    const role = user_role || "ADMIN";
    const passwordHash = await hashPassword(user_password);
    const user = await withMembership(prisma, id, async tx => {
      const existing = await tx.user.findUnique({ where: { user_email } });
      if (existing) throw membershipError(409, "A user with this email already exists");
      const tenantHasOwner = await tx.user.findFirst({
        where: { tenant_fk: id, OR: [{ user_is_tenant_owner: true }, { user_role: "ADMIN" }] },
        select: { user_id: true },
      });
      const becomesOwner = role === "ADMIN" && !tenantHasOwner;
      if (becomesOwner && user_status === false) throw membershipError(400, "The first administrator must be active.");
      return tx.user.create({
        data: {
          user_name, user_email, user_password: passwordHash, user_role: role,
          user_department: user_department || "SALES", user_status: user_status ?? true,
          user_is_tenant_owner: becomesOwner, tenant_fk: id,
        },
        select: clientUserSelect,
      });
    });

    // Notify without including credentials; normal onboarding uses single-use invitations.
    try {
      const loginUrl = buildWelcomeLoginUrl(process.env.INVITATION_BASE_URL);
      await sendInvitationEmail({
        to: user_email,
        name: user_name || user_email.split("@")[0],
        organizationName: tenant.tenant_name || "your organization",
        inviteUrl: loginUrl,
        isDirectAccount: true,
      });
    } catch (emailError) {
      console.error("Welcome notification failed (user still created):", emailError.status || "delivery-error");
    }

    res.status(201).json({ success: true, message: "User created successfully", data: user });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    if (error.code === "P2002") return res.status(409).json({ success: false, message: "A user with this email already exists" });
    console.error("Error creating tenant user:", error.code || "write-error");
    res.status(500).json({ success: false, message: "Could not create employee." });
  }
};

export const updateTenantUser = async (req, res) => {
  try {
    const { id, userId } = req.params;
    const { user_name, user_email, user_password, user_role, user_department, user_status } = req.body;

    if (user_password) {
      const passwordError = validateNewPassword(user_password);
      if (passwordError) return res.status(400).json({ success: false, message: passwordError });
    }
    const passwordHash = user_password ? await hashPassword(user_password) : undefined;
    const user = await withMembership(prisma, id, async tx => {
      const target = await tx.user.findFirst({ where: { user_id: userId, tenant_fk: id } });
      if (!target) {
        throw membershipError(404, "User not found for this client");
      }

      const protectedError = protectedEmployeeError(target, req.body);
      if (protectedError) throw membershipError(400, protectedError);
      if (user_status !== undefined && typeof user_status !== "boolean") throw membershipError(400, "Invalid status");
      if (user_email !== undefined && !isEmail(user_email)) throw membershipError(400, "Invalid email address");
      if (user_role !== undefined && !CLIENT_ROLES.includes(user_role)) {
        throw membershipError(400, "Invalid role for a client user");
      }

      if (user_email && user_email !== target.user_email) {
        const existing = await tx.user.findUnique({ where: { user_email } });
        if (existing) {
          throw membershipError(409, "A user with this email already exists");
        }
      }

      const data = {};
      if (user_name !== undefined) data.user_name = user_name;
      if (user_email !== undefined) data.user_email = user_email;
      if (user_role !== undefined) data.user_role = user_role;
      if (user_department !== undefined) data.user_department = user_department;
      if (user_status !== undefined) data.user_status = Boolean(user_status);
      if (passwordHash) data.user_password = passwordHash;

      const changed = await tx.user.update({ where: { user_id: userId, tenant_fk: id }, data, select: clientUserSelect });
      if (user_status === false || user_password || (user_role !== undefined && user_role !== target.user_role) || (user_email !== undefined && user_email !== target.user_email)) {
        await revokePendingInvitations(tx, id, target.user_email);
      }
      return changed;
    });

    res.status(200).json({ success: true, message: "User updated successfully", data: user });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    console.error("Error updating tenant user:", error.code || "write-error");
    res.status(500).json({ success: false, message: "Could not update employee." });
  }
};

export const deleteTenantUser = async (req, res) => {
  try {
    const { id, userId } = req.params;

    await withMembership(prisma, id, async tx => {
      const target = await tx.user.findFirst({ where: { user_id: userId, tenant_fk: id } });
      if (!target) {
        throw membershipError(404, "User not found for this client");
      }

      const protectedError = protectedEmployeeError(target, {}, true);
      if (protectedError) throw membershipError(400, protectedError);
      await tx.user.delete({ where: { user_id: userId, tenant_fk: id } });
      await revokePendingInvitations(tx, id, target.user_email);
    });

    res.status(200).json({ success: true, message: "User deleted successfully" });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    console.error("Error deleting tenant user:", error.code || "write-error");
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};
