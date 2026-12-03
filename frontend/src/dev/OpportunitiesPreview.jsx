import { useState } from "react";
import { createMemoryRouter, RouterProvider, Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import DashboardV2Layout from "../components/v2/dashboardLayout";
import Opportunities from "../pages/Opportunities";
import { configurePreviewApi } from "../utils/api";
import { configurePreviewIdentity } from "../utils/session";
import { OPPORTUNITY_PREVIEW_SESSION, createOpportunitiesPreviewStore } from "./opportunitiesPreviewFixtures.js";

import { withRecordDetailScenario } from "./recordDetailPreviewScenarios.js";
const options=new URLSearchParams(window.location.search);
const clean=options.get("clean")==="1";
const restricted=options.get("readonly")==="1";
const store=createOpportunitiesPreviewStore({empty:options.get("empty")==="1",failFirst:options.get("error")==="1",readOnly:restricted,failDelete:options.get("failDelete")==="1",unknownDelete:options.get("unknownDelete")==="1"});
const grants={OPPORTUNITIES:["VIEW"]};
configurePreviewIdentity(restricted?{...OPPORTUNITY_PREVIEW_SESSION,vsph_user_role:"SALES",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(Object.keys(grants)),vsph_user_actions:JSON.stringify(grants)}:OPPORTUNITY_PREVIEW_SESSION);
configurePreviewApi(withRecordDetailScenario(store.request,"opportunity",options.get("recordState")));
function Banner(){
  return <div className="flex flex-wrap gap-3 items-center justify-between px-4 py-2 bg-white border-b border-slate-200 text-sm">
    <span><strong>Opportunities listing preview</strong> · Synthetic data · no backend · create/edit writes disabled</span>
    <div className="flex gap-3"><a className="text-vsph-core-blue underline" href="?clean=1">Clean view</a><a className="text-vsph-core-blue underline" href="?empty=1">Empty</a><a className="text-vsph-core-blue underline" href="?error=1">Error</a><a className="text-vsph-core-blue underline" href="/dev/opportunities-preview">Reset</a></div>
  </div>;
}
function OutsideScope(){return <section><h1>Outside the Opportunities listing preview</h1><Link to="/v2/opportunities">Return to opportunities</Link></section>;}
export default function OpportunitiesPreview(){
  const [router]=useState(()=>createMemoryRouter([{element:<><DashboardV2Layout previewBanner={clean?null:<Banner/>} onPreviewExit={()=>window.location.assign("/")}/><Toaster position="top-right"/></>,children:[{path:"/v2/opportunities",element:<Opportunities/>},{path:"*",element:<OutsideScope/>}]}],{initialEntries:["/v2/opportunities"+(options.get("opportunity_id")?"?opportunity_id="+encodeURIComponent(options.get("opportunity_id")):"")]}));
  return <RouterProvider router={router}/>;
}
