// CRM-owned trust settings and fixed portal protocol. No user/tenant provisioning.
import { openPortalBinding } from "./session.js";

const CLIENT_ID = "vsph-crm";
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const verifierPattern = /^[A-Za-z0-9._~-]{43,128}$/;
const identifier = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,191}$/.test(value);
const subject = value => typeof value === "string" && /^[1-9][0-9]{0,9}$/.test(value) && Number(value) <= 2147483647;
const exactKeys = (value, keys) => value && typeof value === "object" && !Array.isArray(value) &&
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const fail = () => { throw new Error("Portal SSO configuration is invalid."); };
const loopback = host => ["localhost", "127.0.0.1", "[::1]"].includes(host);
function secureUrl(value, production) {
  if (typeof value !== "string" || value.length > 512 || value.trim() !== value) fail();
  const url = new URL(value);
  if (url.username || url.password || url.search || url.hash ||
      (url.protocol !== "https:" && (production || url.protocol !== "http:" || !loopback(url.hostname)))) fail();
  return url;
}
function origin(value, production) {
  const url = secureUrl(value, production);
  if (url.pathname !== "/" || value.replace(/\/$/, "") !== url.origin) fail();
  return url.origin;
}

export function portalSsoConfig(env = process.env) {
  if (!env.CRM_PORTAL_SSO_ENABLED || env.CRM_PORTAL_SSO_ENABLED === "false") return null;
  if (env.CRM_PORTAL_SSO_ENABLED !== "true") fail();
  const production = env.NODE_ENV === "production";
  const issuer = origin(env.CRM_PORTAL_ISSUER, production);
  const backchannel = origin(env.CRM_PORTAL_BACKCHANNEL_ORIGIN || issuer, production);
  const callback = secureUrl(env.CRM_PORTAL_CALLBACK_URL, production);
  if (!["/crm/v2/portal-sso/callback", "/v2/portal-sso/callback"].includes(callback.pathname) ||
      callback.href !== env.CRM_PORTAL_CALLBACK_URL) fail();
  const secret = env.CRM_PORTAL_CLIENT_SECRET;
  // URL-safe minimum 256-bit random credential; separate from CRM login key.
  if (typeof secret !== "string" || !/^[A-Za-z0-9_-]{43,256}$/.test(secret) || secret === env.AUTH_TOKEN_SECRET) fail();
  let entries;
  try { entries = JSON.parse(env.CRM_PORTAL_LINKS_JSON || "[]"); } catch { fail(); }
  if (!Array.isArray(entries) || entries.length > 10000) fail();
  const links = new Map(), productUsers = new Set();
  for (const entry of entries) {
    if (!exactKeys(entry, ["subject", "portal_organization", "product_subject", "product_organization"]) ||
        !subject(entry.subject) || !subject(entry.portal_organization) || !identifier(entry.product_subject) || !identifier(entry.product_organization) ||
        links.has(entry.subject+":"+entry.portal_organization) || productUsers.has(entry.product_subject)) fail();
    links.set(entry.subject+":"+entry.portal_organization, {product_subject:entry.product_subject,product_organization:entry.product_organization});
    productUsers.add(entry.product_subject);
  }
  return {issuer,backchannel,clientId:CLIENT_ID,secret,redirectUri:callback.href,callbackOrigin:callback.origin,
    authorizeUrl:issuer + "/portal-api/sso/authorize",links};
}
export const assertPortalSsoConfigured = () => { portalSsoConfig(); };

function matchingClaim(claim, config) {
  if (!claim || claim.issuer !== config.issuer || claim.audience !== config.clientId ||
      !subject(claim.subject) || !subject(claim.portal_organization) || !identifier(claim.product_subject) || !identifier(claim.product_organization)) return false;
  const local = config.links.get(claim.subject+":"+claim.portal_organization);
  return local?.product_subject === claim.product_subject && local?.product_organization === claim.product_organization;
}

// Every use requires an existing activated tenant user. Portal SUPER_ADMIN
// never turns into CRM's globally privileged platform role.
export function portalUserMatches(binding, user) {
  return Boolean(user && user.user_id === binding.product_subject && user.tenant_fk === binding.product_organization &&
    user.tenant?.tenant_id === binding.product_organization && user.tenant?.tenant_status === "ACTIVE" &&
    user.user_status && !user.user_deleted_at && user.user_password && user.user_role !== "SUPER_ADMIN");
}
export function validExchangeInput(body) {
  return Boolean(exactKeys(body,["code","code_verifier","organization_id"]) && typeof body.code === "string" && tokenPattern.test(body.code) &&
    typeof body.code_verifier === "string" && verifierPattern.test(body.code_verifier) && subject(body.organization_id));
}
async function backchannel(config, endpoint, parameters, fetcher = fetch) {
  const response = await fetcher(config.backchannel + "/portal-api/sso/" + endpoint, {
    method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(5000),
    headers:{Authorization:"Basic "+Buffer.from(config.clientId+":"+config.secret).toString("base64"),
      "Content-Type":"application/x-www-form-urlencoded","Accept":"application/json","Origin":config.issuer},
    body:new URLSearchParams(parameters)
  });
  if (!response.ok || !response.headers.get("content-type")?.toLowerCase().includes("application/json")) return null;
  // Fixed trusted endpoint, reject unexpectedly large/invalid response, no logging.
  const reader=response.body?.getReader();
  if(!reader)return null;
  let size=0;const chunks=[];
  try {
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();return null;}chunks.push(value);}
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch { return null; }
}

export async function exchangePortalCode(config, body, fetcher = fetch) {
  if (!config || !validExchangeInput(body)) return null;
  const claim = await backchannel(config,"token",{grant_type:"authorization_code",code:body.code,
    redirect_uri:config.redirectUri,code_verifier:body.code_verifier},fetcher);
  if (!matchingClaim(claim,config) || claim.portal_organization!==body.organization_id || typeof claim.access_token !== "string" || !tokenPattern.test(claim.access_token) ||
      claim.token_type !== "Bearer" || !Number.isSafeInteger(claim.expires_in) || claim.expires_in < 1 || claim.expires_in > 28800) return null;
  return {binding:{issuer:claim.issuer,audience:claim.audience,subject:claim.subject,portal_organization:claim.portal_organization,
    product_subject:claim.product_subject,product_organization:claim.product_organization,access_token:claim.access_token},
    expiresIn:claim.expires_in};
}
export async function introspectPortalBinding(config,binding,fetcher = fetch) {
  if (!config || !matchingClaim(binding,config) || typeof binding.access_token !== "string" || !tokenPattern.test(binding.access_token)) return false;
  const result = await backchannel(config,"introspect",{token:binding.access_token},fetcher);
  if (!result || result.active !== true || !matchingClaim(result,config) ||
      result.subject !== binding.subject || result.portal_organization !== binding.portal_organization || result.product_subject !== binding.product_subject ||
      result.product_organization !== binding.product_organization) return false;
  // A successful introspection always carries a real unexpired binding timestamp.
  const expiration = typeof result.expires_at === "string" ? Date.parse(result.expires_at) : NaN;
  return Number.isFinite(expiration) && new Date(expiration).toISOString()===result.expires_at && expiration > Date.now();
}
export async function portalSessionAuthorized(payload,user) {
  // The legacy session has no portal field. A malformed or disabled portal
  // session must never be interpreted as a legacy direct login.
  if (!Object.hasOwn(payload,"portal")) return true;
  try {
    const config=portalSsoConfig(), binding=openPortalBinding(payload);
    return Boolean(config && binding && portalUserMatches(binding,user) &&
      await introspectPortalBinding(config,binding));
  } catch { return false; }
}
