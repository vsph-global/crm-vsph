const DEFAULT_FRONTEND = "http://localhost:5173";

export function frontendLinkBase(value) {
  let url;
  try {
    url = new URL(value || DEFAULT_FRONTEND);
  } catch {
    throw new Error("CRM link base must be an absolute HTTP(S) URL");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.href.includes("?") || url.href.includes("#")) {
    throw new Error("CRM link base must be an HTTP(S) URL without credentials, query or fragment");
  }
  return url.href.replace(/\/+$/, "");
}

export function buildWelcomeLoginUrl(value) {
  return frontendLinkBase(value) + "/v2/login/client";
}

export function browserOrigins(configured) {
  return configured.split(",").flatMap((entry) => {
    try {
      const origin = entry.trim().replace(/\/$/, "");
      const url = new URL(origin);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
          url.pathname !== "/" || url.search || url.hash || origin !== url.origin) return [];
      return [url.origin];
    } catch {
      return [];
    }
  });
}
