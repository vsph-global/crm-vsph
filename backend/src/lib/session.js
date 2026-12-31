import crypto from "node:crypto";

const DEFAULT_TTL_MINUTES = 12 * 60;
const MIN_SECRET_LENGTH = 32;
let ephemeralSecret = null;

const isProduction = () => process.env.NODE_ENV === "production";

const configuredSecret = () => {
  const value = String(process.env.AUTH_TOKEN_SECRET || "").trim();
  if (!value) return null;
  if (value.length < MIN_SECRET_LENGTH) {
    throw new Error(`AUTH_TOKEN_SECRET must be at least ${MIN_SECRET_LENGTH} characters.`);
  }
  return value;
};

/**
 * Sessions are HMAC-signed bearer tokens. Outside production a missing secret
 * gets a random per-process value instead of a known default. Production must
 * configure AUTH_TOKEN_SECRET, otherwise every process would sign with a
 * different key and sessions would break on restart or behind a load balancer.
 */
const secret = () => {
  const configured = configuredSecret();
  if (configured) return configured;
  if (isProduction()) {
    throw new Error("AUTH_TOKEN_SECRET is required in production.");
  }
  if (!ephemeralSecret) {
    ephemeralSecret = crypto.randomBytes(32).toString("hex");
    console.warn(
      "AUTH_TOKEN_SECRET is not set; using a random secret for this process. Sessions end when the server restarts."
    );
  }
  return ephemeralSecret;
};

/** Fails fast at startup when the signing secret is missing or too short. */
export const assertSessionConfigured = () => {
  secret();
};

export const tokenTtlSeconds = () => {
  const minutes = Number(process.env.AUTH_TOKEN_TTL_MINUTES || DEFAULT_TTL_MINUTES);
  return Math.max(60, Number.isFinite(minutes) ? minutes * 60 : DEFAULT_TTL_MINUTES * 60);
};

const signature = (body) =>
  crypto.createHmac("sha256", secret()).update(body).digest("base64url");

// Opaque binding to the stored password, keyed so the token does not leak a
// plain hash of the credential.
const fingerprint = (stored) =>
  crypto.createHmac("sha256", secret()).update(String(stored || "")).digest("base64url").slice(0, 22);

const payloadPart = (user, now) => ({
  sub: user.user_id,
  // Changing the stored password invalidates every token issued before it.
  fp: fingerprint(user.user_password),
  iat: Math.floor(now / 1000),
  exp: Math.floor(now / 1000) + tokenTtlSeconds(),
});

export const signSessionToken = (user, now = Date.now()) => {
  const body = Buffer.from(JSON.stringify(payloadPart(user, now))).toString("base64url");
  return `${body}.${signature(body)}`;
};

// Portal bindings are backchannel credentials. Encrypt with an application-
// scoped key derived from the existing CRM signing key, plus user-bound AAD.
// Browser native CRM bearer stays compatible; the portal token is never plain
// in native token payloads or response bodies.
const portalKey = () => crypto.createHmac("sha256", secret()).update("vsph-crm-portal-binding-v1").digest();
const portalAad = userId => Buffer.from(`vsph-crm-portal-binding-v1:${userId}`);
function sealPortalBinding(binding, userId) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", portalKey(), iv);
  cipher.setAAD(portalAad(userId));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(binding), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}
export function openPortalBinding(payload) {
  try {
    if (typeof payload?.portal !== "string" || payload.portal.length > 4096 || !/^[A-Za-z0-9_-]+$/.test(payload.portal)) return null;
    const buffer = Buffer.from(payload.portal,"base64url");
    if (buffer.length <= 28) return null;
    const decipher = crypto.createDecipheriv("aes-256-gcm", portalKey(), buffer.subarray(0,12));
    decipher.setAAD(portalAad(payload.sub));decipher.setAuthTag(buffer.subarray(12,28));
    return JSON.parse(Buffer.concat([decipher.update(buffer.subarray(28)),decipher.final()]).toString("utf8"));
  } catch { return null; }
}
export function signPortalSessionToken(user,binding,expiresIn,now = Date.now()) {
  if (!Number.isSafeInteger(expiresIn) || expiresIn < 1) throw new Error("Invalid portal session lifetime");
  const payload=payloadPart(user,now);
  payload.exp = Math.min(payload.exp,payload.iat+expiresIn);
  payload.portal = sealPortalBinding(binding,user.user_id);
  const body=Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${signature(body)}`;
}

export const verifySessionToken = (token, now = Date.now()) => {
  if (typeof token !== "string") return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, provided] = parts;
  if (!body || !provided) return null;

  const expected = signature(body);
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload || typeof payload.sub !== "string" || !payload.sub) return null;
  if (!Number.isInteger(payload.exp) || payload.exp <= Math.floor(now / 1000)) return null;
  return payload;
};

export const sessionMatchesUser = (payload, user) =>
  Boolean(
    payload &&
      user &&
      payload.sub === user.user_id &&
      payload.fp === fingerprint(user.user_password)
  );

/** Bearer token; the legacy X-User-Id header is deliberately ignored. */
export const readSessionToken = (req) => {
  const header = req.headers?.authorization;
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    return header.slice(7).trim() || null;
  }
  return null;
};
