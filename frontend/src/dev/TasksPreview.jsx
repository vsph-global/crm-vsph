import {useState} from "react";
import {createMemoryRouter,RouterProvider,Link} from "react-router-dom";
import {Toaster} from "react-hot-toast";
import DashboardV2Layout from "../components/v2/dashboardLayout.jsx";
import Tasks from "../pages/Tasks.jsx";
import {configurePreviewApi} from "../utils/api.js";
import {configurePreviewIdentity} from "../utils/session.js";
import {createTasksPreviewStore} from "./tasksPreviewFixtures.js";

const options=new URLSearchParams(window.location.search);
const readonly=options.get("readonly")==="1";
const employee=readonly||options.get("role")==="employee";
const store=createTasksPreviewStore({employee,readonly,empty:options.get("empty")==="1",failFirst:options.get("error")==="1",failWrite:options.get("failWrite")==="1"});
configurePreviewIdentity({vsph_user_id:store.actor.user_id,vsph_user_name:store.actor.user_name,vsph_user_email:"preview@example.invalid",vsph_user_role:store.actor.user_role,vsph_org_role:employee?"EMPLOYEE":"ORG_ADMIN",vsph_user_owner:"false",...(employee?{vsph_user_modules:JSON.stringify(["TASKS"]),vsph_user_actions:JSON.stringify({TASKS:readonly?["VIEW"]:["VIEW","CREATE","EDIT"]})}:{})});
configurePreviewApi(store.request);
function Banner(){return <div className="flex flex-wrap gap-3 items-center justify-between px-4 py-2 bg-white border-b border-slate-200 text-sm"><span><strong>Tasks preview</strong> · Synthetic data · {readonly?"Read only":employee?"Employee":"Manager"}</span><div className="flex flex-wrap gap-3"><a href="?role=admin">Manager</a><a href="?view=workload">Workload</a><a href="?role=employee">Employee</a><a href="?readonly=1">Read only</a><a href="?empty=1">Empty</a><a href="?error=1">Error</a><a href="?failWrite=1">Failed write</a><a href={"?clean=1"+(employee?"&role=employee":"")}>Clean view</a></div></div>;}
function OutsideScope(){return <section><h1>Outside Tasks preview</h1><Link to="/v2/tasks">Return to tasks</Link></section>;}
export default function TasksPreview(){
  const [router]=useState(()=>createMemoryRouter([{element:<><DashboardV2Layout previewBanner={options.get("clean")==="1"?null:<Banner/>} onPreviewExit={()=>window.location.assign("/")}/><Toaster position="top-right"/></>,children:[{path:"/v2/tasks",element:<Tasks/>},{path:"*",element:<OutsideScope/>}]}],{initialEntries:["/v2/tasks?"+new URLSearchParams([...options].filter(([key])=>["view","task_id","assigned_to","scope"].includes(key))) ]}));
  return <RouterProvider router={router}/>;
}
