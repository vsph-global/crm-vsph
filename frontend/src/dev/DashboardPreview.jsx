import { useCallback, useEffect, useRef, useState } from 'react';
import { createMemoryRouter, RouterProvider, Link } from 'react-router-dom';
import DashboardV2Layout from '../components/v2/dashboardLayout.jsx';
import DashboardView from '../components/dashboard/DashboardView.jsx';
import { completeDashboardTask, undoDashboardTask } from '../components/dashboard/dashboardModel.js';
import { configurePreviewIdentity, readSessionValue } from '../utils/session.js';
import { configurePreviewApi } from '../utils/api.js';
import { makeDashboardFixture } from './dashboardPreviewFixtures.js';

function PreviewContent({role,scenario}) {
  const [data,setData]=useState(()=>makeDashboardFixture(role,scenario));
  const [status,setStatus]=useState(scenario==='loading'?'loading':scenario==='error'?'error':'ready');
  const [refreshing,setRefreshing]=useState(false);
  const [startedAt]=useState(()=>Date.now());
  const [refreshedAt,setRefreshedAt]=useState(null);
  const previewTime=useCallback(()=>new Date(Date.parse('2026-11-30T05:30:00Z')+Date.now()-startedAt).toISOString(),[startedAt]);
  const timer=useRef(null);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  const refresh=useCallback(()=>{
    if(timer.current!==null)return;
    setRefreshing(true);
    timer.current=setTimeout(()=>{
      setStatus('ready');
      setRefreshedAt(previewTime());
      setRefreshing(false);
      timer.current=null;
    },350);
  },[previewTime]);
  const complete=useCallback(id=>{const time=previewTime();setData(previous=>completeDashboardTask(previous,id,time));},[previewTime]);
  const undo=useCallback(id=>setData(previous=>undoDashboardTask(previous,id)),[]);
  return <DashboardView data={data} userName={readSessionValue('vsph_user_name')} status={status} refreshing={refreshing} refreshedAt={refreshedAt} onRefresh={refresh} onComplete={complete} onUndo={undo}/>;
}
function OutsideScope(){
  return <section className="rounded-xl border border-design bg-white p-6"><h1 className="page-title">Outside the dashboard preview</h1><p className="mt-2 text-secondary">This local preview does not load other CRM modules or contact a backend.</p><Link className="inline-flex min-h-[44px] items-center mt-3 text-vsph-core-blue underline" to="/v2/dashboard">Return to dashboard</Link></section>;
}
function makeRouter(){
  const options=new URLSearchParams(window.location.search);
  const role=options.get('role')==='admin'?'admin':'bde';
  const scenario=['empty','restricted','loading','error'].includes(options.get('scenario'))?options.get('scenario'):'populated';
  const restricted=scenario==='restricted';
  configurePreviewIdentity({
    vsph_user_name:role==='admin'?'Maya Rao':'Arjun Mehta',
    vsph_user_role:role==='admin'&&!restricted?'ADMIN':'SALES',
    vsph_org_role:role==='admin'&&!restricted?'ORG_ADMIN':'EMPLOYEE',
    vsph_user_owner:'false',
    vsph_user_modules:restricted?JSON.stringify(['CONTACTS']):null,
    vsph_user_actions:restricted?JSON.stringify({CONTACTS:['VIEW']}):null,
    vsph_avatar_color:'navy',
  });
  // Fail closed: even the shared navigation search can only reach this adapter.
  configurePreviewApi(async(method,path)=>{
    if(method==='GET'&&path.startsWith('/api/search?'))return [];
    throw new Error('Outside the isolated dashboard preview');
  });
  return createMemoryRouter([{element:<DashboardV2Layout dashboardPreview previewBanner={<div className="shrink-0 border-b border-design bg-white px-4 py-1.5 text-right text-xs text-secondary">Local preview · Synthetic data</div>} onPreviewExit={()=>window.location.assign('/')}/>,children:[{path:'/v2/dashboard',element:<PreviewContent role={role} scenario={scenario}/>},{path:'*',element:<OutsideScope/>}]}],{initialEntries:['/v2/dashboard']});
}
export default function DashboardPreview(){
  const [router]=useState(makeRouter);
  return <RouterProvider router={router}/>;
}
