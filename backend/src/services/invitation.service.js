import { prisma } from "../lib/prisma.js";
import { invitationTargetError } from "../lib/employeeSecurity.js";
import { withMembership, withMembershipConflictRetry, membershipError, requireInvitationIssuer } from "../lib/membershipWrites.js";
import { hashPassword } from "../lib/passwords.js";
import {
  buildInviteUrl,
  generateInvitationToken,
  hashInvitationToken,
  isInvitationUsable,
  validateNewPassword,
} from "../lib/onboarding.logic.js";

const INVITATION_TTL_HOURS = Number(process.env.INVITATION_TTL_HOURS || 72);

export const invitationExpiry = () =>
  new Date(Date.now() + INVITATION_TTL_HOURS * 60 * 60 * 1000);

export const inviteBaseUrl = () =>
  process.env.INVITATION_BASE_URL || process.env.FRONTEND_URL || "http://localhost:5173";

/**
 * Creates (or reuses) an invitation for an email inside a tenant.
 * Only the hash is stored; the raw token is returned once for delivery.
 */
async function createInvitationLocked({
  tenantFk,
  email,
  role = "ADMIN",
  source = "tenant_admin",
  invitedBy = null,
  reusePending = true,
  tx,
}) {
  const normalizedEmail = String(email).trim().toLowerCase();
  if (source !== "central_provisioning") {
    await requireInvitationIssuer(tx, tenantFk, invitedBy, role);
    const existing = await tx.user.findUnique({ where: { user_email: normalizedEmail } });
    const error = invitationTargetError(existing, tenantFk, role, { requireMatchingRole: true });
    if (error) throw membershipError(409, error);
  }
  const pendingWhere = { tenant_fk: tenantFk, invitation_email: normalizedEmail, invitation_status: "PENDING" };
  const pending = await tx.invitation.findFirst({ where: pendingWhere, orderBy: [{ created_at: "desc" }, { invitation_id: "desc" }] });
  const reuse = pending && isInvitationUsable(pending) && reusePending &&
    pending.invitation_role === role && pending.invitation_source === source && pending.invited_by === invitedBy;

  // Retire all superseded pending tokens, including any historical duplicates.
  await tx.invitation.updateMany({
    where: { ...pendingWhere, ...(reuse ? { invitation_id: { not: pending.invitation_id } } : {}) },
    data: { invitation_status: "EXPIRED" },
  });
  if (reuse) return { invitation: pending, token: null, reused: true };

  const token = generateInvitationToken();
  const invitation = await tx.invitation.create({
    data: {
      tenant_fk: tenantFk,
      invitation_email: normalizedEmail,
      invitation_role: role,
      invitation_token_hash: hashInvitationToken(token),
      invitation_expires_at: invitationExpiry(),
      invitation_source: source,
      invited_by: invitedBy,
    },
  });

  return { invitation, token, reused: false };
}

// Callers supplying a transaction must have acquired the membership lock first.
export const createInvitation = ({ tx, ...options }) => tx
  ? createInvitationLocked({ ...options, tx })
  : withMembershipConflictRetry(prisma, options.tenantFk, locked => createInvitationLocked({ ...options, tx: locked }));

export const inviteUrlFor = (token) => buildInviteUrl(token, inviteBaseUrl());

export const previewInvitation = async (rawToken) => {
  if (!rawToken) return null;
  const invitation = await prisma.invitation.findUnique({
    where: { invitation_token_hash: hashInvitationToken(rawToken) },
    include: { tenant: { select: { tenant_name: true, tenant_code: true } } },
  });
  if (!invitation) return null;
  return {
    email: invitation.invitation_email,
    role: invitation.invitation_role,
    organizationName: invitation.tenant?.tenant_name || null,
    organizationCode: invitation.tenant?.tenant_code || null,
    status: invitation.invitation_status,
    expiresAt: invitation.invitation_expires_at,
    usable: isInvitationUsable(invitation),
  };
};

/** One-time use: marks the invitation accepted and activates the membership. */
export const acceptInvitation = async (rawToken, password) => {
  const passwordError = validateNewPassword(password);
  if (passwordError) {
    const err = new Error(passwordError);
    err.status = 400;
    throw err;
  }

  // Hash outside the transaction so the scrypt work does not hold a DB lock.
  const passwordHash = await hashPassword(password);

  const tokenHash = hashInvitationToken(rawToken);
  const located = await prisma.invitation.findUnique({
    where: { invitation_token_hash: tokenHash },
    select: { tenant_fk: true },
  });
  if (!located) throw membershipError(400, "This invitation link is invalid.");

  return withMembership(prisma, located.tenant_fk, async (tx) => {
    const invitation = await tx.invitation.findUnique({
      where: { invitation_token_hash: tokenHash },
    });

    if (!invitation) {
      const err = new Error("This invitation link is invalid.");
      err.status = 400;
      throw err;
    }
    if (invitation.invitation_status !== "PENDING") {
      const err = new Error("This invitation has already been used or revoked.");
      err.status = 400;
      throw err;
    }
    if (!isInvitationUsable(invitation)) {
      const err = new Error("This invitation has expired. Ask your administrator to resend it.");
      err.status = 400;
      throw err;
    }

    // Old tokens must not bypass the current issuer authorization boundary.
    if (invitation.invitation_source !== "central_provisioning") {
      await requireInvitationIssuer(tx, invitation.tenant_fk, invitation.invited_by, invitation.invitation_role);
    }
    const email = invitation.invitation_email;
    const existing = await tx.user.findUnique({ where: { user_email: email } });

    const targetError = invitationTargetError(existing, invitation.tenant_fk, invitation.invitation_role, {
      requireMatchingRole:true,
      allowPendingOwner:invitation.invitation_source==="central_provisioning",
    });
    if (targetError) {
      const err = new Error(targetError);
      err.status = 409;
      throw err;
    }
    // Claim the pending token before changing the account. Transaction rollback restores it on failure.
    const claimed = await tx.invitation.updateMany({
      where:{invitation_id:invitation.invitation_id,invitation_status:"PENDING",invitation_token_hash:hashInvitationToken(rawToken),invitation_expires_at:{gt:new Date()}},
      data:{invitation_status:"ACCEPTED",invitation_accepted_at:new Date()},
    });
    if(claimed.count!==1){const err=new Error("This invitation has already been used or revoked.");err.status=400;throw err;}

    const becomesOwner =
      invitation.invitation_role === "ADMIN" &&
      invitation.invitation_source === "central_provisioning";

    const user = existing
      ? await tx.user.update({
          where: { user_id: existing.user_id, tenant_fk:existing.tenant_fk, user_password:existing.user_password, user_role:existing.user_role },
          data: {
            user_password: passwordHash,
            user_status: true,
            tenant_fk: invitation.tenant_fk,
            user_role: invitation.invitation_role,
            user_is_tenant_owner: existing.user_is_tenant_owner || becomesOwner,
          },
        })
      : await tx.user.create({
          data: {
            user_name: email.split("@")[0],
            user_email: email,
            user_password: passwordHash,
            user_status: true,
            user_role: invitation.invitation_role,
            user_is_tenant_owner: becomesOwner,
            tenant_fk: invitation.tenant_fk,
          },
        });

    return user;
  });
};

/** Reissues a pending/expired invitation without creating a duplicate row. */
async function reissueInvitationLocked({ invitationId, tenantFk, invitedBy, tx }) {
  const invitation = await tx.invitation.findFirst({
    where: { invitation_id: invitationId, tenant_fk: tenantFk },
  });
  if (!invitation || !["PENDING","EXPIRED"].includes(invitation.invitation_status)) return null;
  if (invitation.invitation_source === "central_provisioning") throw membershipError(409, "Use central provisioning to replace this invitation.");
  await requireInvitationIssuer(tx, tenantFk, invitedBy, invitation.invitation_role);
  const existing = await tx.user.findUnique({ where: { user_email: invitation.invitation_email } });
  const error = invitationTargetError(existing, tenantFk, invitation.invitation_role, { requireMatchingRole: true });
  if (error) throw membershipError(409, error);
  await tx.invitation.updateMany({
    where: { tenant_fk: tenantFk, invitation_email: invitation.invitation_email, invitation_status: "PENDING", invitation_id: { not: invitationId } },
    data: { invitation_status: "EXPIRED" },
  });

  const token = generateInvitationToken();
  const updated = await tx.invitation.update({
    where: { invitation_id: invitation.invitation_id, tenant_fk:tenantFk, invitation_token_hash:invitation.invitation_token_hash, invitation_status:{in:["PENDING","EXPIRED"]} },
    data: {
      invitation_token_hash: hashInvitationToken(token),
      invitation_status: "PENDING",
      invitation_expires_at: invitationExpiry(),
      invitation_accepted_at: null,
      ...(invitedBy!==undefined?{invited_by:invitedBy}:{}),
    },
  });
  return { invitation: updated, token };
}

export const reissueInvitation = ({ tx, ...options }) => tx
  ? reissueInvitationLocked({ ...options, tx })
  : withMembership(prisma, options.tenantFk, locked => reissueInvitationLocked({ ...options, tx: locked }));
