import {useState} from "react";
import {createMemoryRouter,RouterProvider,Link} from "react-router-dom";
import {Toaster} from "react-hot-toast";
import DashboardV2Layout from "../components/v2/dashboardLayout";
import Campaigns from "../pages/Campaigns";
import {configurePreviewApi} from "../utils/api";
import {configurePreviewIdentity} from "../utils/session";
import {CAMPAIGN_PREVIEW_SESSION,createCampaignsPreviewStore} from "./campaignsPreviewFixtures.js";
import { withRecordDetailScenario } from "./recordDetailPreviewScenarios.js";
const options=new URLSearchParams(window.location.search);
const readonly=options.get("readonly")==="1";
const relationshipAccess=readonly?"none":options.get("relationships")||"all";
const restricted=["none","contacts","opportunities"].includes(relationshipAccess);
const grants={CAMPAIGNS:readonly?["VIEW"]:["VIEW","CREATE","EDIT","DELETE"],...(relationshipAccess==="contacts"?{CONTACTS:["VIEW"]}:relationshipAccess==="opportunities"?{OPPORTUNITIES:["VIEW"]}:{})};
const holdSearch=options.get("holdSearch")==="1"?()=>new Promise(resolve=>{
  window.addEventListener("campaigns-preview-release",resolve,{once:true});
  window.dispatchEvent(new Event("campaigns-preview-held"));
}):null;
const store=createCampaignsPreviewStore({empty:options.get("empty")==="1",failFirst:options.get("error")==="1",readonly,relationshipAccess,holdSearch,failDelete:options.get("failDelete")==="1",historyError:options.get("historyError")==="1",detailError:options.get("detailError")==="1",mockSend:!readonly&&options.get("mockSend")==="1",templateReview:options.get("templateReview")==="1"});
configurePreviewIdentity(restricted?{...CAMPAIGN_PREVIEW_SESSION,vsph_user_role:"SALES",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(Object.keys(grants)),vsph_user_actions:JSON.stringify(grants)}:CAMPAIGN_PREVIEW_SESSION);
configurePreviewApi(withRecordDetailScenario(store.request,"campaign",options.get("recordState")));
function Banner(){return <div className="flex flex-wrap gap-3 items-center justify-between px-4 py-2 bg-white border-b border-slate-200 text-sm"><span><strong>Campaigns preview</strong> · Synthetic data · No live delivery or creation writes</span><div className="flex gap-3"><a href="?clean=1">Clean view</a><a href="?empty=1">Empty</a><a href="?error=1">Error</a><a href="?readonly=1">Read only</a></div></div>;}
function OutsideScope(){return <section><h1>Outside Campaigns preview</h1><Link to="/v2/campaigns">Return to campaigns</Link></section>;}
export default function CampaignsPreview(){
  const [router]=useState(()=>createMemoryRouter([{element:<><DashboardV2Layout previewBanner={options.get("clean")==="1"?null:<Banner/>} onPreviewExit={()=>window.location.assign("/")}/><Toaster position="top-right"/></>,children:[{path:"/v2/campaigns",element:<Campaigns/>},{path:"*",element:<OutsideScope/>}]}],{initialEntries:["/v2/campaigns"]}));
  return <RouterProvider router={router}/>;
}
