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
