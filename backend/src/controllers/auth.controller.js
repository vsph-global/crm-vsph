import { prisma } from "../lib/prisma.js";
import { checkCrmAccess } from "../services/entitlement.service.js";
import { parseModuleGrants } from "../lib/modules.js";
import { getOrgRole } from "../lib/roles.js";
import { hashPassword, verifyPassword } from "../lib/passwords.js";
import { signSessionToken, signPortalSessionToken, tokenTtlSeconds } from "../lib/session.js";
import { portalSsoConfig, validExchangeInput, exchangePortalCode, portalUserMatches, introspectPortalBinding } from "../lib/portal-sso.js";

export const login = async (req, res) => {
  res.set("Cache-Control", "no-store");
  const { email, password } = req.body ?? {};

  // Reject malformed input before calling Prisma or the password verifier.
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password.length) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }

  const user = await prisma.user.findUnique({
    where: { user_email: email },
    include: { tenant: true },
  });

  if (!user || user.user_deleted_at) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  // Invited users have no password until they accept their invitation.
  if (!user.user_password) {
    return res.status(403).json({
      success: false,
      message: "This account has not been activated yet. Open your invitation link to set a password.",
    });
  }

  if (!user.user_status) {
    return res.status(401).json({
      success: false,
      message: "Account is deactivated. Please contact support.",
    });
  }

  const passwordCheck = await verifyPassword(user.user_password, password);
  if (!passwordCheck.ok) {
    return res.status(401).json({
      success: false,
      message: "Invalid password",
    });
  }

  // Superadmin can log in without a tenant; client users must belong to a tenant
  if (user.user_role !== "SUPER_ADMIN" && !user.tenant_fk) {
    return res.status(403).json({
      success: false,
      message: "Your account is not assigned to any client. Contact your superadmin.",
    });
  }

  // Fail closed when CRM entitlement is missing, suspended, expired or revoked.
  const access = await checkCrmAccess(user);
  if (!access.allowed) {
    return res.status(403).json({
      success: false,
      message:
        access.reason === "entitlement_unknown"
          ? "CRM access is not available for your organization. Contact your provider."
          : "CRM access is currently suspended for your organization.",
    });
  }

  // Existing plaintext rows are upgraded on their first successful login.
  if (passwordCheck.needsRehash) {
    user.user_password = await hashPassword(password);
    await prisma.user.update({
      where: { user_id: user.user_id },
      data: { user_password: user.user_password },
    });
  }

  return res.status(200).json(sessionResponse(user,signSessionToken(user),tokenTtlSeconds()));
};

function sessionResponse(user,token,expiresIn) {
  const grants = parseModuleGrants(user.user_module_access);

  return {
    success: true,
    message: "Login successful",
    token,
    expiresIn,
    user: {
      id: user.user_id,
      name: user.user_name,
      email: user.user_email,
      role: user.user_role,
      orgRole: getOrgRole(user),
      department: user.user_department,
      isTenantOwner: Boolean(user.user_is_tenant_owner),
      tenantId: user.tenant_fk || null,
      tenantName: user.tenant?.tenant_name || null,
      tenantCode: user.tenant?.tenant_code || null,
      modules: grants.modules,
      moduleActions: grants.permissions,
    },
  };
}

const portalHeaders=res=>res.set({"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"});
const portalDenied=(res,status=403)=>res.status(status).json({success:false,message:"Portal sign-in is not available."});
export function getPortalConfig(req,res) {
  portalHeaders(res);
  try {
    const config=portalSsoConfig();
    if (!config || req.originalUrl.includes("?")) return portalDenied(res,404);
    const source=req.get("Origin");
    if (source && source!==config.callbackOrigin) return portalDenied(res);
    return res.json({authorize_url:config.authorizeUrl,client_id:config.clientId,redirect_uri:config.redirectUri});
  } catch { return portalDenied(res,503); }
}
export async function portalLogin(req,res) {
  portalHeaders(res);
  try {
    const config=portalSsoConfig();
    if (!config) return portalDenied(res,404);
    // Response tokens are returned only to the exact app origin; never
    // redirects, raw error details, user-supplied issuer or requested role.
    if (req.get("Origin")!==config.callbackOrigin || req.originalUrl.includes("?") || !req.is("application/json")) return portalDenied(res);
    if (!validExchangeInput(req.body)) return portalDenied(res,400);
    const exchanged=await exchangePortalCode(config,req.body);
    if (!exchanged) return portalDenied(res);
    const {binding,expiresIn}=exchanged;
    const user=await prisma.user.findUnique({where:{user_id:binding.product_subject},include:{tenant:true}});
    if (!portalUserMatches(binding,user) || !(await checkCrmAccess(user,{forceEnforcement:true})).allowed ||
        !await introspectPortalBinding(config,binding)) return portalDenied(res);
    const lifetime=Math.floor(Math.min(tokenTtlSeconds(),expiresIn));
    return res.json({...sessionResponse(user,signPortalSessionToken(user,binding,lifetime),lifetime),portal_organization:binding.portal_organization});
  } catch { return portalDenied(res,503); }
}
