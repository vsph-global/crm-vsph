import {useState} from "react";
import {createMemoryRouter,RouterProvider,Link} from "react-router-dom";
import {Toaster} from "react-hot-toast";
import DashboardV2Layout from "../components/v2/dashboardLayout";
import Projects from "../pages/Projects";
import {configurePreviewApi} from "../utils/api";
import {configurePreviewIdentity} from "../utils/session";
import {PROJECT_PREVIEW_SESSION,createProjectsPreviewStore} from "./projectsPreviewFixtures.js";
import { withRecordDetailScenario } from "./recordDetailPreviewScenarios.js";
const options=new URLSearchParams(window.location.search);
const relationshipAccess=options.get("readonly")==="1"?"none":options.get("relationships")||"all";
const grants={PROJECTS:["VIEW"],...(relationshipAccess==="contacts"?{CONTACTS:["VIEW"]}:relationshipAccess==="opportunities"?{OPPORTUNITIES:["VIEW"]}:{})};
const restricted=["none","contacts","opportunities"].includes(relationshipAccess);
const holdSearch=options.get("holdSearch")==="1"?()=>new Promise(resolve=>{
 window.addEventListener("projects-preview-release",()=>{resolve();window.dispatchEvent(new Event("projects-preview-released"));},{once:true});
 window.dispatchEvent(new Event("projects-preview-held"));
}):null;
const store=createProjectsPreviewStore({holdSearch,empty:options.get("empty")==="1",failFirst:options.get("error")==="1",relationshipAccess,failDeleteId:options.get("failDelete")==="1"?"preview-project-2":""});
configurePreviewIdentity(restricted?{...PROJECT_PREVIEW_SESSION,vsph_user_role:"SALES",vsph_org_role:"EMPLOYEE",vsph_user_modules:JSON.stringify(Object.keys(grants)),vsph_user_actions:JSON.stringify(grants)}:PROJECT_PREVIEW_SESSION);
configurePreviewApi(withRecordDetailScenario(store.request,"project",options.get("recordState")));
function Banner(){return <div className="flex flex-wrap gap-3 items-center justify-between px-4 py-2 bg-white border-b border-slate-200 text-sm"><span><strong>Projects preview</strong> · Synthetic data · create/edit writes disabled</span><div className="flex gap-3"><a href="?clean=1">Clean view</a><a href="?empty=1">Empty</a><a href="?error=1">Error</a><a href="?readonly=1">Read only</a></div></div>;}
function OutsideScope(){return <section><h1>Outside Projects preview</h1><Link to="/v2/projects">Return to projects</Link></section>;}
export default function ProjectsPreview(){
 const [router]=useState(()=>createMemoryRouter([{element:<><DashboardV2Layout previewBanner={options.get("clean")==="1"?null:<Banner/>} onPreviewExit={()=>window.location.assign("/")}/><Toaster position="top-right"/></>,children:[{path:"/v2/projects",element:<Projects/>},{path:"*",element:<OutsideScope/>}]}],{initialEntries:["/v2/projects"+(options.get("project_id")?"?project_id="+encodeURIComponent(options.get("project_id")):"")]}));
 return <RouterProvider router={router}/>;
}
