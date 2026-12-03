// Only the explicit Vite development preview may provide a synthetic identity.
// No token is created, and the browser's real localStorage is never changed by this adapter.
export const isContactPreview = () => import.meta.env.DEV && typeof window !== "undefined" && /^\/dev\/contact-preview\/?$/.test(window.location.pathname);
export const isDashboardPreview = () => import.meta.env.DEV && typeof window !== "undefined" && /^\/dev\/dashboard-preview\/?$/.test(window.location.pathname);
export const isContactsListPreview = () => import.meta.env.DEV && typeof window !== "undefined" && /^\/dev\/contacts-preview\/?$/.test(window.location.pathname);
export const isAccountsListPreview = () => import.meta.env.DEV && typeof window !== "undefined" && /^\/dev\/accounts-preview\/?$/.test(window.location.pathname);
export const isOpportunitiesListPreview = () => import.meta.env.DEV && typeof window !== "undefined" && /^\/dev\/opportunities-preview\/?$/.test(window.location.pathname);
export const isProjectsListPreview = () => import.meta.env.DEV && typeof window !== "undefined" && /^\/dev\/projects-preview\/?$/.test(window.location.pathname);
export const isCampaignsListPreview = () => import.meta.env.DEV && typeof window !== "undefined" && /^\/dev\/campaigns-preview\/?$/.test(window.location.pathname);
export const isTasksPreview = () => import.meta.env.DEV && typeof window !== "undefined" && /^\/dev\/tasks-preview\/?$/.test(window.location.pathname);
export const isEmailTemplatesPreview = () => import.meta.env.DEV && typeof window !== "undefined" && /^\/dev\/email-templates-preview\/?$/.test(window.location.pathname);
export const isTeamPreview = () => import.meta.env.DEV && typeof window !== "undefined" && /^\/dev\/team-preview\/?$/.test(window.location.pathname);
export const isDevelopmentPreview = () => isContactPreview() || isContactsListPreview() || isDashboardPreview() || isAccountsListPreview() || isOpportunitiesListPreview() || isProjectsListPreview() || isCampaignsListPreview() || isTasksPreview() || isEmailTemplatesPreview() || isTeamPreview();
let previewIdentity = null;
export function configurePreviewIdentity(identity) {
  if (!isDevelopmentPreview()) throw new Error("Preview identity is development-only");
  previewIdentity = Object.freeze({...identity});
}
export function readSessionValue(key) {
  if (isDevelopmentPreview()) return previewIdentity?.[key] ?? null;
  return localStorage.getItem(key);
}
