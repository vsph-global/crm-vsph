import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createMemoryRouter, RouterProvider, useLocation, useNavigate } from 'react-router-dom';
import DashboardV2Layout from '../components/v2/dashboardLayout.jsx';
import DashboardView from '../components/dashboard/DashboardView.jsx';
import { completeDashboardTask, undoDashboardTask, dashboardAccess, DASHBOARD_MODULE_PATHS } from '../components/dashboard/dashboardModel.js';
import { configurePreviewIdentity, readSessionValue } from '../utils/session.js';
import { configurePreviewApi } from '../utils/api.js';
import { makeDashboardFixture } from './dashboardPreviewFixtures.js';
import { canDoAction, hasModule } from '../utils/modules.js';
import DashboardPreviewDestination from './DashboardPreviewDestination.jsx';
import { applyPreviewAction } from './dashboardPreviewActions.js';

function PreviewContent({role,scenario}) {
  const [data,setData]=useState(()=>makeDashboardFixture(role,scenario));
  const [target,setTarget]=useState(null);
  const location=useLocation();
  const navigate=useNavigate();
  const returnFocus=useRef(null);
  const previousPath=useRef(location.pathname);
  useLayoutEffect(()=>{
    if(previousPath.current===location.pathname)return;
    previousPath.current=location.pathname;
    if(location.pathname==='/v2/dashboard'){
      if(returnFocus.current?.isConnected)returnFocus.current.focus();
      else document.querySelector('.db-header h1')?.focus();
    }else document.querySelector('[data-preview-destination-heading]')?.focus();
  },[location.pathname]);
  const access=dashboardAccess(module=>hasModule(module)&&canDoAction(module,'VIEW'),module=>canDoAction(module,'EDIT'),module=>canDoAction(module,'CREATE'));
  const visibleData={...data,contacts:access.CONTACTS.view?data.contacts:[],tasks:access.TASKS.view?data.tasks:null,pipeline:access.OPPORTUNITIES.view?data.pipeline:null,opportunities:access.OPPORTUNITIES.view?data.opportunities:null,urgentCount:access.OPPORTUNITIES.view?data.urgentCount:null,activity:data.activity.filter(item=>access[item.type==='task'?'TASKS':item.type==='opportunity'?'OPPORTUNITIES':'CONTACTS'].view)};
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
  const complete=id=>{if(!access.TASKS.edit)return;const time=previewTime();setData(previous=>completeDashboardTask(previous,id,time));};
  const undo=id=>{if(access.TASKS.edit)setData(previous=>undoDashboardTask(previous,id));};
  const idKeys={CONTACTS:'contact_id',TASKS:'task_id',OPPORTUNITIES:'opportunity_id'};
  function openDestination({module,id,...context}){
    if(!access[module]?.view)return;
    if(location.pathname==='/v2/dashboard')returnFocus.current=document.activeElement;
    navigate({pathname:DASHBOARD_MODULE_PATHS[module],search:id?'?'+new URLSearchParams({[idKeys[module]]:id}):''},{state:context});
  }
  function savePreview(intent,fields){
    const result=applyPreviewAction(data,access,intent,fields,crypto.randomUUID(),previewTime());
    if(result.error)return result.error;
    setData(result.data);
    openDestination({module:result.module,id:result.recordId,saved:true});
    return null;
  }
  const onDashboard=location.pathname==='/v2/dashboard';
  return <><div hidden={!onDashboard}><DashboardView data={visibleData} userName={readSessionValue('vsph_user_name')} status={status} refreshing={refreshing} refreshedAt={refreshedAt} onRefresh={refresh} onComplete={complete} onUndo={undo} access={access} onNavigate={openDestination} target={target} onTargetChange={setTarget}/></div>
    {!onDashboard&&<DashboardPreviewDestination data={visibleData} access={access} onSave={savePreview}/>}</>;
}
function makeRouter(){
  const options=new URLSearchParams(window.location.search);
  const scenario=['empty','restricted','read-only','loading','error','large-queue','pipeline-deadlines'].includes(options.get('scenario'))?options.get('scenario'):'populated';
  const restricted=scenario==='restricted';
  const readOnly=scenario==='read-only';
  const role=options.get('role')==='admin'&&!restricted&&!readOnly?'admin':'bde';
  configurePreviewIdentity({
    vsph_user_name:role==='admin'?'Maya Rao':'Arjun Mehta',
    vsph_user_role:role==='admin'&&!restricted?'ADMIN':'SALES',
    vsph_org_role:role==='admin'&&!restricted?'ORG_ADMIN':'EMPLOYEE',
    vsph_user_owner:'false',
    vsph_user_modules:restricted?JSON.stringify(['CONTACTS']):readOnly?JSON.stringify(['CONTACTS','TASKS','OPPORTUNITIES']):null,
    vsph_user_actions:restricted?JSON.stringify({CONTACTS:['VIEW']}):readOnly?JSON.stringify({CONTACTS:['VIEW'],TASKS:['VIEW'],OPPORTUNITIES:['VIEW']}):null,
    vsph_avatar_color:'navy',
  });
  // Fail closed: even the shared navigation search can only reach this adapter.
  configurePreviewApi(async(method,path)=>{
    if(method==='GET'&&path.startsWith('/api/search?'))return [];
    throw new Error('Outside the isolated dashboard preview');
  });
  return createMemoryRouter([{element:<DashboardV2Layout dashboardPreview previewBanner={<div className="shrink-0 border-b border-design bg-white px-4 py-1.5 text-right text-xs text-secondary">Local preview · Synthetic data</div>} onPreviewExit={()=>window.location.assign('/')}/>,children:[{path:'*',element:<PreviewContent role={role} scenario={scenario}/>}]}],{initialEntries:['/v2/dashboard']});
}
export default function DashboardPreview(){
  const [router]=useState(makeRouter);
  return <RouterProvider router={router}/>;
}
