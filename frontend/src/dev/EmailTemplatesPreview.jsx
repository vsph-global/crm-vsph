import { useState } from "react";
import { createMemoryRouter, RouterProvider, Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import DashboardV2Layout from "../components/v2/dashboardLayout";
import EmailTemplates from "../pages/EmailTemplates";
import { configurePreviewApi } from "../utils/api";
import { configurePreviewIdentity } from "../utils/session";
import { EMAIL_TEMPLATE_PREVIEW_SESSION, createEmailTemplatesPreviewStore } from "./emailTemplatesPreviewFixtures.js";

const options=new URLSearchParams(window.location.search);
const viewer=options.get("role")==="viewer";
const store=createEmailTemplatesPreviewStore({empty:options.get("empty")==="1",failFirst:options.get("error")==="1",failSave:options.get("failSave")==="1",long:options.get("long")==="1",previewCases:options.get("cases")==="1",drafts:options.get("drafts")==="1",starters:options.get("starters")==="1",visual:options.get("visual")==="1",viewer});
configurePreviewIdentity(viewer?{...EMAIL_TEMPLATE_PREVIEW_SESSION,vsph_user_role:"USER",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(["CONTACTS"]),vsph_user_actions:JSON.stringify({CONTACTS:["VIEW"]})}:EMAIL_TEMPLATE_PREVIEW_SESSION);
configurePreviewApi(store.request);
function Banner(){return <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-crm-flat-workspace border-b border-slate-200 text-sm">
  <span><strong>Email templates preview</strong> · Synthetic data · Local in-memory changes only</span>
  <div className="flex flex-wrap gap-3">{[["?clean=1","Clean view"],["?view=preview","Split preview"],["?empty=1","Empty"],["?error=1","Error"],["?role=viewer","Viewer"],["?failSave=1","Fail save"],["?long=1","Long content"],["?view=preview&cases=1","Preview edge cases"],["?drafts=1","Saved drafts"],["?starters=1","Onboarding starters"],["?visual=1","Visual editor"],["/dev/email-templates-preview","Reset"]].map(([href,label])=><a key={href} className="text-vsph-core-blue underline" href={href}>{label}</a>)}</div>
</div>}
function OutsideScope(){return <section><h1>Outside the email templates preview</h1><Link to="/v2/email-templates">Return to email templates</Link></section>}
export default function EmailTemplatesPreview(){
  const [router]=useState(()=>createMemoryRouter([{element:<><DashboardV2Layout previewBanner={options.get("clean")==="1"?null:<Banner/>} onPreviewExit={()=>window.location.assign("/")}/><Toaster position="top-right"/></>,children:[{path:"/v2/email-templates",element:<EmailTemplates initialView={options.get("view")}/>},{path:"*",element:<OutsideScope/>}]}],{initialEntries:["/v2/email-templates"]}));
  return <RouterProvider router={router}/>;
}
