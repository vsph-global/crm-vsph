import { useLayoutEffect, useState } from "react";
import { createMemoryRouter, RouterProvider, Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import DashboardV2Layout from "../components/v2/dashboardLayout";
import Contacts from "../pages/Contacts";
import Accounts from "../pages/Accounts";
import Opportunities from "../pages/Opportunities";
import Projects from "../pages/Projects";
import Campaigns from "../pages/Campaigns";
import Tasks from "../pages/Tasks";
import EmailTemplates from "../pages/EmailTemplates";
import Team from "../pages/Team";
import TenantManagement from "../pages/superadmin/TenantManagement";
import TenantUsers from "../pages/superadmin/TenantUsers";
import UsersManagement from "../pages/superadmin/UsersManagement";
import ProfileV2 from "../components/v2/profile";
import DashboardCallForm from "../components/dashboard/DashboardCallForm.jsx";
import { canDoAction } from "../utils/modules.js";
import { configurePreviewApi } from "../utils/api";
import { configurePreviewIdentity, isContactsListPreview } from "../utils/session";
import { createContactPreviewStore, PREVIEW_SESSION, PREVIEW_SCENARIOS } from "./contactPreviewFixtures";

const listPreview=isContactsListPreview();
const options = new URLSearchParams(window.location.search);
const accountFormsPreview=listPreview&&options.get("creationContext")==="accounts";
const opportunityFormsPreview=listPreview&&options.get("creationContext")==="opportunities";
const opportunityAccountPreview=listPreview&&options.get("creationContext")==="account-opportunity";
const projectFormsPreview=listPreview&&options.get("creationContext")==="projects";
const campaignFormsPreview=listPreview&&options.get("creationContext")==="campaigns";
const taskFormsPreview=listPreview&&options.get("creationContext")==="tasks";
const taskAccess=options.get("taskAccess");
const callFormsPreview=listPreview&&options.get("creationContext")==="dashboard-call";
const templateFormsPreview=listPreview&&options.get("creationContext")==="templates";
const profileFormsPreview=listPreview&&options.get("creationContext")==="profile";
const teamFormsPreview=listPreview&&options.get("creationContext")==="team";
const teamRole=options.get("teamAccess")==="owner"?"ORG_SUPER_ADMIN":options.get("teamAccess")==="employee"?"EMPLOYEE":"ORG_ADMIN";
const platformFormsPreview=listPreview&&["platform-organizations","platform-employees"].includes(options.get("creationContext"));
const platformRole=options.get("platformAccess")==="denied"?"ADMIN":"SUPER_ADMIN";
const store = createContactPreviewStore({platformPreviewRole:platformFormsPreview?platformRole:null,teamPreviewRole:teamFormsPreview?teamRole:null,templatePreview:templateFormsPreview,taskPreview:taskFormsPreview,taskPreviewEmployee:taskFormsPreview&&["employee","view"].includes(taskAccess),campaignPreview:campaignFormsPreview,projectPreview:projectFormsPreview,populatedList:listPreview,accountPreview:accountFormsPreview,opportunityPreview:opportunityFormsPreview||opportunityAccountPreview});
if(options.get("emailPreviewFailure")==="1")store.failNextEmailPreview();
if(options.get("historyFailure")==="1")store.setHistoryFailure(true);
const selected = PREVIEW_SCENARIOS.find(s=>s.id===options.get("scenario") || s.label.toLowerCase().split(" ")[0]===options.get("scenario")) || PREVIEW_SCENARIOS[0];
const contactPath = code => "/v2/contacts/"+encodeURIComponent(code);
const accountCreationPreview = listPreview && options.get("creationContext")==="account";
const initial = platformFormsPreview ? (options.get("creationContext")==="platform-employees"?"/superadmin/users":"/superadmin/tenants") : teamFormsPreview ? "/v2/team" : templateFormsPreview ? "/v2/email-templates" : profileFormsPreview ? "/v2/profile" : callFormsPreview ? "/dev-call-composer" : taskFormsPreview ? "/v2/tasks" : campaignFormsPreview ? "/v2/campaigns" : projectFormsPreview ? "/v2/projects" : opportunityFormsPreview ? "/v2/opportunities" : opportunityAccountPreview ? "/v2/accounts?account_id=preview-account-meridian" : accountFormsPreview ? "/v2/accounts" : accountCreationPreview ? "/v2/accounts?account_id=preview-account-meridian" : listPreview || options.get("view")==="list" ? "/v2/contacts" :
  (options.get("legacy")==="1" ? "/v2/contacts?contact_id="+selected.id : contactPath(options.get("contact_code")||selected.code))+
  (["activity","opportunities"].includes(options.get("contact_view"))?(options.get("legacy")==="1"?"&":"?")+"contact_view="+options.get("contact_view"):"");
const clean = options.get("clean")==="1";
configurePreviewIdentity(platformFormsPreview ? {...PREVIEW_SESSION,vsph_user_role:platformRole,vsph_user_owner:"false"} : teamFormsPreview ? {...PREVIEW_SESSION,vsph_user_role:teamRole==="EMPLOYEE"?"USER":"ADMIN",vsph_org_role:teamRole,vsph_user_owner:String(teamRole==="ORG_SUPER_ADMIN"),vsph_user_id:teamRole==="ORG_SUPER_ADMIN"?"preview-owner":teamRole==="EMPLOYEE"?"preview-user-2":PREVIEW_SESSION.vsph_user_id} : templateFormsPreview&&options.get("templateAccess")==="view" ? {...PREVIEW_SESSION,vsph_user_role:"USER",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(["CONTACTS"]),vsph_user_actions:JSON.stringify({CONTACTS:["VIEW"]})} : callFormsPreview&&options.get("callAccess")==="view" ? {...PREVIEW_SESSION,vsph_user_role:"USER",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(["CONTACTS"]),vsph_user_actions:JSON.stringify({CONTACTS:["VIEW"]})} : taskFormsPreview&&["employee","view"].includes(taskAccess) ? {...PREVIEW_SESSION,vsph_user_role:"USER",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(["TASKS"]),vsph_user_actions:JSON.stringify({TASKS:taskAccess==="view"?["VIEW"]:["VIEW","CREATE","EDIT"]})} : campaignFormsPreview&&options.get("campaignAccess")==="view" ? {...PREVIEW_SESSION,vsph_user_role:"USER",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(["CAMPAIGNS"]),vsph_user_actions:JSON.stringify({CAMPAIGNS:["VIEW"]})} : projectFormsPreview&&options.get("projectAccess")==="view" ? {...PREVIEW_SESSION,vsph_user_role:"USER",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(["PROJECTS"]),vsph_user_actions:JSON.stringify({PROJECTS:["VIEW"]})} : opportunityFormsPreview&&options.get("opportunityAccess")==="view" ? {...PREVIEW_SESSION,vsph_user_role:"USER",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(["OPPORTUNITIES"]),vsph_user_actions:JSON.stringify({OPPORTUNITIES:["VIEW"]})} : accountFormsPreview&&options.get("accountAccess")==="view" ? {...PREVIEW_SESSION,vsph_user_role:"USER",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(["ACCOUNTS"]),vsph_user_actions:JSON.stringify({ACCOUNTS:["VIEW"]})} : options.get("contactAccess")==="view" ? {
  ...PREVIEW_SESSION,
  vsph_user_role:"USER",
  vsph_org_role:"EMPLOYEE",
  vsph_user_modules:JSON.stringify(["CONTACTS"]),
  vsph_user_actions:JSON.stringify({CONTACTS:["VIEW"]}),
} : PREVIEW_SESSION);
configurePreviewApi(store.request);

function PreviewControls({ reset }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [slow,setSlow] = useState(false);
  function changeDelay(event) { const next=event.target.checked; setSlow(next); store.setDelay(next?1500:250); }
  return <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2 bg-white border-b border-slate-200 text-sm text-vsph-navy">
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-semibold">{listPreview?"Contacts list preview":"Local preview"}</span>
      <span className="text-slate-600">Synthetic data · no backend · no real emails</span>{listPreview?<a className="text-vsph-core-blue underline" href="?clean=1">Clean view</a>:<a className="text-vsph-core-blue underline" href="?scenario=reference&clean=1">Clean reference view</a>}
      <span className="min-w-0 break-all text-xs text-slate-600">App route: <code data-testid="preview-app-route">{location.pathname}{location.search}</code></span>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="min-h-[44px] px-3 border border-slate-300 rounded-md hover:bg-vsph-grey" onClick={()=>navigate("/v2/contacts")}>{listPreview?"Back to contacts":"Contact list"}</button>
      {!listPreview&&PREVIEW_SCENARIOS.map(s=><button type="button" key={s.id} className="min-h-[44px] px-3 border border-slate-300 rounded-md hover:bg-vsph-grey" onClick={()=>navigate(contactPath(s.code)+(new URLSearchParams(location.search).get("contact_view")==="activity"?"?contact_view=activity":""))}>{s.label}</button>)}
      <label className="flex items-center gap-2 min-h-[44px] cursor-pointer"><input type="checkbox" className="!w-4 !min-h-0" checked={slow} onChange={changeDelay}/> Slow requests</label>
      <button type="button" className="min-h-[44px] px-3 border border-slate-300 rounded-md hover:bg-vsph-grey" onClick={()=>{store.failNextWrite();}} title="Simulate a failure on the next write; retries work normally">Fail next write</button>
      {options.get("historyFailure")==="1"&&<button type="button" className="min-h-[44px] px-3 border border-slate-300 rounded-md hover:bg-vsph-grey" onClick={()=>store.setHistoryFailure(false)}>Restore history requests</button>}
      <button type="button" className="min-h-[44px] px-3 border border-vsph-navy rounded-md font-medium" onClick={reset}>Reset data</button>
    </div>
  </div>;
}
function OutsideScope() {
  return <section className="bg-white border border-slate-200 rounded-lg p-8 text-vsph-navy">
    <h1 className="text-xl font-semibold">Outside the contact preview</h1>
    <p className="mt-2 text-slate-600">Navigation uses the real CRM links. This local fixture only supports the contacts workspace; no real services have been contacted.</p>
    <Link to={initial} className="inline-flex min-h-[44px] items-center mt-4 text-vsph-core-blue underline">Return to contact preview</Link>
  </section>;
}

// Keep the isolated preview deep-linkable without replacing its MemoryRouter.
function PreviewViewUrl() {
  const location=useLocation();
  useLayoutEffect(()=>{
    if(listPreview)return;
    const current=new URL(window.location.href);
    const params=new URLSearchParams(location.search);
    const view=params.get("contact_view");
    const scenario=PREVIEW_SCENARIOS.find(s=>s.id===params.get("contact_id") || s.code===location.pathname.split("/").at(-1));
    if(scenario){
      const existing=current.searchParams.get("scenario");
      if(existing!==scenario.id&&existing!==scenario.label.toLowerCase().split(" ")[0]&&!(existing===null&&scenario.id===PREVIEW_SCENARIOS[0].id))current.searchParams.set("scenario",scenario.id);
    }
    const pathCode = /^\/v2\/contacts\/([^/]+)$/.exec(location.pathname)?.[1];
    if(pathCode){
      current.searchParams.set("contact_code",decodeURIComponent(pathCode));
      current.searchParams.delete("view");
      current.searchParams.delete("legacy");
    }else if(location.pathname==="/v2/contacts"&&!params.has("contact_id")){
      current.searchParams.set("view","list");
      current.searchParams.delete("contact_code");
      current.searchParams.delete("legacy");
    }
    if(["activity","opportunities"].includes(view))current.searchParams.set("contact_view",view);else current.searchParams.delete("contact_view");
    if(current.href!==window.location.href)window.history.replaceState(window.history.state,"",current);
  },[location.pathname,location.search]);
  return null;
}

// Exercise the production call form with the existing isolated contact API.
function DashboardCallPreview(){
  const [open,setOpen]=useState(false),[saved,setSaved]=useState(0);
  const canCreate=canDoAction("CONTACTS","CREATE");
  return <section className="p-6 space-y-4">
    <h1 className="text-xl font-semibold text-vsph-navy">Dashboard call form preview</h1>
    {canCreate&&<button type="button" className="cl-button cl-primary" onClick={()=>setOpen(true)}>Log a call</button>}
    <p role="status">{saved} calls saved in this preview</p>
    <Link to="/v2/contacts/CON-000021?contact_view=activity">Open seeded contact</Link>
    {open&&<DashboardCallForm onClose={()=>setOpen(false)} onSaved={()=>{setOpen(false);setSaved(value=>value+1);}}/>}
  </section>;
}

// In-memory profile adapter prevents development preview writes to real browser identity.
let previewProfile={name:"Preview User",email:"preview@example.test",roleLabel:"Employee",about:"",timezone:"Asia/Kolkata",color:"blue"};
const readPreviewProfile=()=>({...previewProfile});
function writePreviewProfile(fields){
  if(options.get("profileFailure")==="1")throw Error("Simulated storage failure");
  previewProfile={...previewProfile,...fields};
}
function ProfilePreview(){
  return <ProfileV2 read={readPreviewProfile} write={writePreviewProfile}/>;
}
// Separate test harness, not a substitute for the production platform layout guard.
function PlatformPreviewLayout(){
  if(platformRole!=="SUPER_ADMIN")return <section className="p-6"><h1>Platform administrator access required</h1></section>;
  return <div className="min-h-dvh bg-page-bg"><header className="p-4 border-b bg-white flex flex-wrap gap-4"><span className="font-semibold">Synthetic platform support preview</span><Link to="/superadmin/tenants">Organizations</Link><Link to="/superadmin/users">Employees</Link>{!clean&&<button type="button" onClick={()=>store.failNextWrite()}>Fail next write</button>}</header><main className="p-5"><Outlet/></main><Toaster position="top-right"/></div>;
}
function PreviewRouter() {
  const [router]=useState(()=>createMemoryRouter(platformFormsPreview?[{element:<PlatformPreviewLayout/>,children:[{path:"/superadmin/tenants",element:<TenantManagement/>},{path:"/superadmin/tenants/:id/users",element:<TenantUsers/>},{path:"/superadmin/users",element:<UsersManagement/>},{path:"*",element:<OutsideScope/>}]}]:[{element:<><PreviewViewUrl/><DashboardV2Layout previewBanner={clean?null:<PreviewControls reset={()=>{store.reset();window.location.assign((listPreview?"/dev/contacts-preview":"/dev/contact-preview")+(options.toString()?"?"+options.toString():""));}}/>} onPreviewExit={()=>window.location.assign("/")}/><Toaster position="top-right"/></>,children:[{path:"/v2/contacts/:contactCode?",element:<Contacts/>},...((accountCreationPreview||accountFormsPreview||opportunityAccountPreview)?[{path:"/v2/accounts",element:<Accounts/>}]:[]),...(opportunityFormsPreview?[{path:"/v2/opportunities",element:<Opportunities/>}]:[]),...(projectFormsPreview?[{path:"/v2/projects",element:<Projects/>}]:[]),...(campaignFormsPreview?[{path:"/v2/campaigns",element:<Campaigns/>}]:[]),...(taskFormsPreview?[{path:"/v2/tasks",element:<Tasks/>}]:[]),...(callFormsPreview?[{path:"/dev-call-composer",element:<DashboardCallPreview/>}]:[]),...(templateFormsPreview?[{path:"/v2/email-templates",element:<EmailTemplates/>}]:[]),...(profileFormsPreview?[{path:"/v2/profile",element:<ProfilePreview/>}]:[]),...(teamFormsPreview?[{path:"/v2/team",element:<Team/>}]:[]),{path:"*",element:<OutsideScope/>}]}],{initialEntries:[initial]}));
  return <RouterProvider router={router}/>;
}

export default function ContactPreview() {
  return <PreviewRouter/>;
}
