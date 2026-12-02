import { useState } from "react";
import { createMemoryRouter, RouterProvider, Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import DashboardV2Layout from "../components/v2/dashboardLayout";
import Accounts from "../pages/Accounts";
import { configurePreviewApi } from "../utils/api";
import { configurePreviewIdentity } from "../utils/session";
import { ACCOUNT_PREVIEW_SESSION, createAccountsPreviewStore } from "./accountsPreviewFixtures.js";

const options=new URLSearchParams(window.location.search);
const clean=options.get("clean")==="1";
const relationshipAccess=options.get("relationships")||"all";
const store=createAccountsPreviewStore({populatedDetail:options.get("detail")==="full",empty:options.get("empty")==="1",failFirst:options.get("error")==="1",relationshipAccess,failDeleteId:options.get("failDelete")==="1"?"preview-account-2":""});
const restricted=relationshipAccess==="none"||relationshipAccess==="contacts";
const grants={ACCOUNTS:["VIEW"],...(relationshipAccess==="contacts"?{CONTACTS:["VIEW"]}:{})};
configurePreviewIdentity(restricted?{...ACCOUNT_PREVIEW_SESSION,vsph_user_role:"SALES",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(Object.keys(grants)),vsph_user_actions:JSON.stringify(grants)}:ACCOUNT_PREVIEW_SESSION);
configurePreviewApi(store.request);
function Banner(){
  return <div className="flex flex-wrap gap-3 items-center justify-between px-4 py-2 bg-white border-b border-slate-200 text-sm">
    <span><strong>Accounts listing preview</strong> · Synthetic data · no backend · create/edit writes disabled</span>
    <div className="flex gap-3"><a className="text-vsph-core-blue underline" href="?clean=1">Clean view</a><a className="text-vsph-core-blue underline" href="?empty=1">Empty</a><a className="text-vsph-core-blue underline" href="?error=1">Error</a><a className="text-vsph-core-blue underline" href="/dev/accounts-preview">Reset</a></div>
  </div>;
}
function OutsideScope(){return <section><h1>Outside the Accounts listing preview</h1><Link to="/v2/accounts">Return to accounts</Link></section>;}
export default function AccountsPreview(){
  const [router]=useState(()=>createMemoryRouter([{element:<><DashboardV2Layout previewBanner={clean?null:<Banner/>} onPreviewExit={()=>window.location.assign("/")}/><Toaster position="top-right"/></>,children:[{path:"/v2/accounts",element:<Accounts/>},{path:"*",element:<OutsideScope/>}]}],{initialEntries:["/v2/accounts"+(options.get("account_id")?"?account_id="+encodeURIComponent(options.get("account_id")):"")]}));
  return <RouterProvider router={router}/>;
}
