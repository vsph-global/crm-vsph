import { isDevelopmentPreview } from "./session.js";
import { crmApiBase } from "./deployment.js";

const BASE_URL = crmApiBase(import.meta.env.BASE_URL, import.meta.env.VITE_API_URL);
let previewRequest = null;
export function configurePreviewApi(request) {
  if (!isDevelopmentPreview() || typeof request !== "function") throw new Error("Preview API is development-only");
  previewRequest = request;
}

const getAuthHeaders = () => {
  const headers = { "Content-Type": "application/json" };
  const token = localStorage.getItem("vsph_auth_token");
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
};

async function request(method, endpoint, data, { signal, authenticated = true, strict = false } = {}) {
  if (isDevelopmentPreview()) {
    if (!previewRequest) throw new Error("Preview API is not initialized");
    // Never fall through to a configured real backend in preview mode.
    return previewRequest(method, endpoint, data);
  }
  if (typeof BASE_URL !== "string") {
    const error = new Error("API URL is not configured");
    error.code = "API_NOT_CONFIGURED";
    throw error;
  }
  const response = await fetch(`${BASE_URL.trim().replace(/\/+$/, "")}${endpoint}`, {
    method, headers: authenticated ? getAuthHeaders() : { "Content-Type": "application/json" },
    ...(signal ? { signal } : {}),
    ...(strict ? {redirect:"error",cache:"no-store",referrerPolicy:"no-referrer",credentials:"same-origin"} : {}),
    ...(method === "GET" ? {} : {body: method === "DELETE" && !data ? undefined : JSON.stringify(data)}),
  });

  let body;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      body = await response.json();
    } catch (error) {
      if (signal?.aborted) throw error;
      if (response.ok) {
        const invalid = new Error("Invalid API response");
        invalid.code = "INVALID_API_RESPONSE";
        throw invalid;
      }
      body = null;
    }
  } else {
    body = { message: await response.text() };
  }

  if (!response.ok) {
    const error = new Error(typeof body?.message === "string" && body.message ? body.message : `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return body;
}
export const api = {
  get: (endpoint,options) => request("GET",endpoint,undefined,options),
  post: (endpoint,data,options) => request("POST",endpoint,data,options),
  put: (endpoint,data) => request("PUT",endpoint,data),
  patch: (endpoint,data) => request("PATCH",endpoint,data),
  delete: (endpoint,data) => request("DELETE",endpoint,data),
};
