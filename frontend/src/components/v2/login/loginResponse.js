// Verify the response contract before writing any session state. Server authorization remains authoritative.
export function isLoginResponse(response) {
    const user = response?.user;
    const nonempty = value => typeof value === "string" && value.trim().length > 0;
    return response?.success === true &&
        nonempty(response.token) &&
        !!user && nonempty(user.id) && nonempty(user.name) && nonempty(user.email) &&
        ["USER", "ADMIN", "SUPER_ADMIN", "SALES", "DATA", "PRODUCTION", "SPONSORSHIP", "OPERATION"].includes(user.role) &&
        typeof user.isTenantOwner === "boolean" &&
        ["ORG_SUPER_ADMIN", "ORG_ADMIN", "EMPLOYEE", "PLATFORM_SUPERADMIN"].includes(user.orgRole) &&
        (user.role === "SUPER_ADMIN" ? user.orgRole === "PLATFORM_SUPERADMIN" : nonempty(user.tenantId) && user.orgRole !== "PLATFORM_SUPERADMIN") &&
        (user.modules === null || (Array.isArray(user.modules) && user.modules.every(nonempty))) &&
        (user.moduleActions === null || (!!user.moduleActions && typeof user.moduleActions === "object" &&
            !Array.isArray(user.moduleActions) && Object.values(user.moduleActions).every(actions => Array.isArray(actions) && actions.every(nonempty)))) &&
        (user.modules === null ? user.moduleActions === null : user.moduleActions !== null);
}

// Shared native session writer. Call only after checking the response shape.
export function storeLoginResponse(response, storage = localStorage) {
    if (!isLoginResponse(response)) throw new Error("Invalid sign-in response");
    const user=response.user;
    const values = {
        vsph_user_id:user.id,vsph_user_role:user.role,vsph_user_name:user.name,vsph_user_email:user.email,
        vsph_user_owner:user.isTenantOwner?"true":"false",vsph_org_role:user.orgRole||"",
        vsph_tenant_id:user.tenantId||"",vsph_tenant_name:user.tenantName||"",vsph_tenant_code:user.tenantCode||"",
        vsph_user_modules:JSON.stringify(user.modules??null),vsph_user_actions:JSON.stringify(user.moduleActions??null)
    };
    // Don't leave a previous user's token attached to partially updated metadata.
    storage.removeItem("vsph_auth_token");
    for(const [key,value] of Object.entries(values))storage.setItem(key,value);
    storage.setItem("vsph_auth_token",response.token);
}
