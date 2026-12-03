// Membership and invitation writers acquire the same tenant lock before reading
// mutable authorization state. Keep all related writes inside this transaction.
export async function lockMembership(tx, tenantFk) {
  const rows = await tx.$queryRaw`SELECT tenant_id FROM tenants WHERE tenant_id = ${tenantFk} FOR UPDATE`;
  if (!rows.length) throw membershipError(404, "Organization not found.");
}

export function membershipError(status, message) {
  return Object.assign(new Error(message), { status });
}

export function withMembership(db, tenantFk, work) {
  return db.$transaction(async tx => {
    await lockMembership(tx, tenantFk);
    return work(tx);
  });
}

// Opt-in for database-only work. Retry only Prisma's explicitly aborted
// write-conflict/deadlock transaction, never ambiguous connection failures.
// Each attempt starts a new transaction and reacquires the tenant lock.
export async function withMembershipConflictRetry(db, tenantFk, work) {
  const maxAttempts = 4;
  for (let attempt = 1; ; attempt++) {
    try {
      return await withMembership(db, tenantFk, work);
    } catch (error) {
      if (error?.code !== "P2034" || attempt >= maxAttempts) throw error;
      // Small bounded exponential backoff with jitter avoids colliding retries.
      await new Promise(resolve => setTimeout(resolve, 10 * 2 ** (attempt - 1) + Math.floor(Math.random() * 10)));
    }
  }
}

export async function requireInvitationIssuer(tx, tenantFk, issuerId, role) {
  const issuer = issuerId && await tx.user.findFirst({
    where: { user_id: issuerId, tenant_fk: tenantFk, user_role: "ADMIN", user_status: true, user_deleted_at: null },
    select: { user_is_tenant_owner: true },
  });
  if (!issuer || (role === "ADMIN" && !issuer.user_is_tenant_owner)) {
    throw membershipError(403, "This invitation is no longer authorized. Ask an administrator for a new invitation.");
  }
  return issuer;
}

export async function revokePendingInvitations(tx, tenantFk, email) {
  return tx.invitation.updateMany({
    where: { tenant_fk: tenantFk, invitation_email: email.trim().toLowerCase(), invitation_status: "PENDING" },
    data: { invitation_status: "REVOKED" },
  });
}
