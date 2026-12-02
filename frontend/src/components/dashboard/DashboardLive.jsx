import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../utils/api.js';
import { readSessionValue } from '../../utils/session.js';
import { currentOrgRole } from '../../utils/modules.js';
import AddContactModal from '../modals/AddContactModal.jsx';
import AddTaskModal from '../modals/AddTaskModal.jsx';
import AddOpportunityModal from '../modals/AddOpportunityModal.jsx';
import DashboardView from './DashboardView.jsx';
import { dashboardPeriod, dashboardAccess, DASHBOARD_MODULE_PATHS, DASHBOARD_METRIC_MODULES } from './dashboardModel.js';
import { DashboardDialog } from './DashboardExtras.jsx';
import DashboardCallForm from './DashboardCallForm.jsx';

const EMPTY_ACCESS=dashboardAccess(()=>false,()=>false,()=>false);
const LABELS={calls:'Calls logged',pitches:'Pitches completed',completed:'Tasks completed',created:'Opportunities created'};
const ID_KEYS={CONTACTS:'contact_id',TASKS:'task_id',OPPORTUNITIES:'opportunity_id'};

function AuthenticatedDashboard(){
  const navigate=useNavigate();
  const [data,setData]=useState(null);
  const [status,setStatus]=useState('loading');
  const [error,setError]=useState('');
  const [refreshing,setRefreshing]=useState(false);
  const [refreshedAt,setRefreshedAt]=useState(null);
  const [modal,setModal]=useState(null);
  const generation=useRef(0);
  const writeLock=useRef(false);
  // Invalidate the latest request, not the request that happened to exist
  // when the effect was installed. This ref is a counter, not a DOM node.
  const invalidateRequests=useCallback(()=>{generation.current++;},[]);
  const load=useCallback(async()=>{
    const request=++generation.current;
    setRefreshing(true);setError('');
    try{
      const response=await api.get('/api/dashboard/overview');
      if(!response.success||!Array.isArray(response.data?.daily)||response.data.daily.length!==180)throw new Error('Invalid dashboard response.');
      if(request!==generation.current)return false;
      setData(response.data);setStatus('ready');setRefreshedAt(new Date().toISOString());
      return true;
    }catch(err){
      if(request!==generation.current)return false;
      setData(null);setStatus('error');setError(err.message||'Unable to load dashboard.');
      if(err.status===401)navigate('/v2/login',{replace:true});
      return false;
    }finally{if(request===generation.current)setRefreshing(false);}
  },[navigate]);
  useEffect(()=>{
    // Defer first request so StrictMode's discarded effect does not start an extra fetch.
    const timer=setTimeout(()=>void load(),0);
    return ()=>{clearTimeout(timer);invalidateRequests();};
  },[load,invalidateRequests]);
  const access=data?.access||EMPTY_ACCESS;
  const go=(module,id,event)=>{
    if(!access[module]?.view)return;
    const params=id?new URLSearchParams({[ID_KEYS[module]]:id}):new URLSearchParams();
    if(id&&module==='CONTACTS'&&event)params.set('contact_view','activity');
    navigate({pathname:DASHBOARD_MODULE_PATHS[module],search:params.toString()});
  };
  function openDestination({module,id,metric,range,intent,event}){
    if(!access[module]?.view)return;
    if(intent){if(access[module].create)setModal({intent});return;}
    if(metric&&DASHBOARD_METRIC_MODULES[metric]===module){setModal({metric,range,module});return;}
    go(module,id,event);
  }
  async function changeTask(id,done){
    if(writeLock.current||!access.TASKS.edit)return false;
    const task=data?.tasks?.find(item=>item.id===id);
    if(!task||task.editable===false||task.done===done)return false;
    writeLock.current=true;
    try{
      const result=await api.patch('/api/tasks/'+encodeURIComponent(id),{task_status:done?'COMPLETED':'IN_PROGRESS',task_progress:done?100:Math.min(task.progress,99)});
      if(!result.success)throw new Error(result.message||'Unable to update task.');
      toast.success(done?'Task completed.':'Task reopened.');
      return await load();
    }catch(err){toast.error(err.message||'Unable to update task.');return false;}
    finally{writeLock.current=false;}
  }
  async function saveTarget(target){
    if(writeLock.current)return false;
    writeLock.current=true;
    try{
      const response=await api.put('/api/dashboard/target',{target});
      if(!response.success)throw new Error(response.message||'Unable to save target.');
      await load();
      return true;
    }catch(err){toast.error(err.message||'Unable to save target.');return false;}
    finally{writeLock.current=false;}
  }
  const close=()=>setModal(null);
  const saved=()=>{setModal(null);void load();};
  const detail=modal?.metric&&data&&(!modal.range.endDate||data.daily.findIndex(row=>row.date===modal.range.endDate)+1>=2*modal.range.days)?dashboardPeriod(data.daily,modal.range.days,modal.range.endDate):null;
  return <>
    <DashboardView data={data||{role:currentOrgRole()==='EMPLOYEE'?'bde':'admin',daily:[],tasks:null,pipeline:null,opportunities:null,activity:[]}} userName={data?.userName||readSessionValue('vsph_user_name')} status={status} errorMessage={error} refreshing={refreshing} refreshedAt={refreshedAt} onRefresh={load} onComplete={id=>changeTask(id,true)} onUndo={id=>changeTask(id,false)} access={access} onNavigate={openDestination} target={data?.target??null} onTargetChange={saveTarget} live/>
    {modal?.intent==='contact'&&<AddContactModal isOpen onClose={close} onSuccess={saved}/>}
    {modal?.intent==='task'&&<AddTaskModal isOpen onClose={close} onSuccess={saved}/>}
    {modal?.intent==='opportunity'&&<AddOpportunityModal isOpen onClose={close} onSuccess={saved}/>}
    {modal?.intent==='call'&&<div className="db-root"><DashboardCallForm onClose={close} onSaved={saved}/></div>}
    {detail&&<div className="db-root"><DashboardDialog title={LABELS[modal.metric]} onClose={close}>
      <div className="db-dialog-form"><strong>{detail.metrics[modal.metric].value.toLocaleString('en-IN')} in selected period</strong><p>Daily counts reflect your dashboard scope. The module list has its own access and filter rules.</p>
      <table className="db-opportunity-table"><thead><tr><th scope="col">Date</th><th scope="col">Current</th><th scope="col">Previous date</th><th scope="col">Previous</th></tr></thead><tbody>{detail.current.map((row,i)=><tr key={row.date}><td>{row.date}</td><td>{row[modal.metric]}</td><td>{detail.previous[i].date}</td><td>{detail.previous[i][modal.metric]}</td></tr>)}</tbody></table>
      <div className="db-dialog-actions"><button type="button" onClick={()=>go(modal.module)}>Open module</button><button type="button" onClick={close}>Close</button></div></div>
    </DashboardDialog></div>}
  </>;
}
export default function DashboardLive(){
  if(!readSessionValue('vsph_auth_token'))return <Navigate to="/v2/login" replace/>;
  if(currentOrgRole()==='PLATFORM_SUPERADMIN')return <Navigate to="/superadmin" replace/>;
  return <AuthenticatedDashboard/>;
}
