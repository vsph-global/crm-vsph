import { useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './navbar';

const DashboardV2Layout = ({ previewBanner, onPreviewExit, dashboardPreview = false } = {}) => {
  const location = useLocation();
  const mainRef = useRef(null);
  const compactDashboard = dashboardPreview || location.pathname === '/v2/dashboard';
  const contactId = /^\/v2\/contacts\/([^/]+)\/?$/.exec(location.pathname)?.[1] ||
    (location.pathname === '/v2/contacts' ? new URLSearchParams(location.search).get('contact_id') : null);

  const flatAccountDetail = location.pathname === '/v2/accounts' && !!new URLSearchParams(location.search).get('account_id');

  const opportunityId = location.pathname === '/v2/opportunities' ? new URLSearchParams(location.search).get('opportunity_id') : null;
  const projectId = location.pathname === '/v2/projects' ? new URLSearchParams(location.search).get('project_id') : null;
  const flatRecordDetail = Boolean(opportunityId || projectId);
  const flatTeam = /^\/v2\/team\/?$/.test(location.pathname);
  const flatTemplates = location.pathname === '/v2/email-templates';

  // Contact and Account details use a fixed shell with scrollable record content.
  // Keep the existing shell contract for unrelated CRM routes.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    if((contactId||opportunityId||projectId)&&mainRef.current)mainRef.current.scrollTop=0;
  }, [contactId, compactDashboard, flatAccountDetail, opportunityId, projectId]);

  return (
    <div className={contactId||flatRecordDetail
      ? "crm-flat-canvas relative flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-crm-flat-workspace font-sans"
      : compactDashboard ? "crm-flat-canvas relative flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-crm-flat-workspace font-sans" : flatAccountDetail ? "crm-flat-account-canvas relative flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-crm-flat-workspace font-sans" : flatTeam ? "crm-flat-team-canvas flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-page-bg font-sans" : flatTemplates ? "crm-flat-email-template-canvas flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-crm-flat-workspace font-sans" : `flex h-screen w-screen flex-col overflow-hidden bg-vsph-grey font-sans${location.pathname === "/v2/campaigns" ? " crm-campaign-shell" : ""}`}>
      <Navbar onPreviewExit={onPreviewExit} />
      {previewBanner}
      <main ref={mainRef} className={contactId||flatRecordDetail ? "flex-1 min-w-0 min-h-0 overflow-y-auto overscroll-y-contain" : compactDashboard ? "db-shell-main flex-1 min-w-0 min-h-0 overflow-y-auto overscroll-y-contain" : flatAccountDetail ? "flex-1 min-w-0 min-h-0 overflow-y-auto overscroll-y-contain" : "flex-1 min-h-0 overflow-y-auto"}>
        <div className={contactId||flatRecordDetail
          ? "mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-7 py-4 pb-8"
          : compactDashboard ? "min-w-0 px-4 sm:px-6 lg:px-8 py-4 sm:py-5" : flatAccountDetail ? "mx-auto w-full min-w-0 max-w-[1600px] px-4 sm:px-6 lg:px-7 py-4 pb-8" : flatTeam || flatTemplates ? "min-w-0 px-4 sm:px-6 lg:px-8 py-5" : "px-6 sm:px-8 lg:px-12 py-6"}>
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardV2Layout;
