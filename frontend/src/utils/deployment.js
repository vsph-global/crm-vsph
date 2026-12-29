// CRM can be built standalone or under its canonical public prefix.
export function crmBasePath(value = "/") {
  switch (value.trim()) {
    case "/": return "/";
    case "/crm":
    case "/crm/": return "/crm/";
    default: throw new Error("VITE_BASE_PATH must be / or /crm/");
  }
}

export function crmApiBase(base, configured) {
  if (base === "/crm/") {
    if (configured !== undefined && configured.trim().replace(/\/+$/, "") !== "/crm") {
      throw new Error("A /crm/ build requires VITE_API_URL=/crm (or omit it)");
    }
    return "/crm";
  }
  return configured;
}

export function publicAsset(filename, base = import.meta.env?.BASE_URL ?? "/") {
  return base + filename;
}
