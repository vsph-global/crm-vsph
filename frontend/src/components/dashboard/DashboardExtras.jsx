import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, X } from 'lucide-react';
import { allowedDashboardActions, dashboardTarget, validateDashboardRange } from './dashboardModel.js';

export function QuickActions({access,onAction}) {
  const items=allowedDashboardActions(access);
  const details=useRef(null);
  useEffect(()=>{
    const close=event=>{if(details.current&&!details.current.contains(event.target))details.current.open=false;};
    document.addEventListener('pointerdown',close);
    return ()=>document.removeEventListener('pointerdown',close);
  },[]);
  if(!items.length)return null;
  return <details ref={details} className="db-quick" onKeyDown={event=>{if(event.key==='Escape'){details.current.open=false;details.current.querySelector('summary').focus();}}}>
    <summary>Quick actions <ChevronDown size={14} aria-hidden="true"/></summary>
    <div className="db-quick-list">{items.map(action=><button key={action.id} type="button" onClick={()=>{details.current.open=false;details.current.querySelector('summary').focus();onAction(action);}}>{action.label}</button>)}</div>
  </details>;
}

export function DashboardDialog({title,children,onClose}) {
  const ref=useRef(null);
  useEffect(()=>{
    const node=ref.current;
    node.showModal();
    return ()=>{if(node.open)node.close();};
  },[]);
  return <dialog ref={ref} className="db-dialog" aria-labelledby="db-dialog-title" onCancel={event=>{event.preventDefault();onClose();}}>
    <header><h2 id="db-dialog-title">{title}</h2><button type="button" aria-label="Close dialog" onClick={onClose}><X size={20} aria-hidden="true"/></button></header>
    {children}
  </dialog>;
}
export function CustomRange({daily,period,onApply}) {
  const [open,setOpen]=useState(false);
  const [start,setStart]=useState('');
  const [end,setEnd]=useState('');
  const [error,setError]=useState('');
  const button=useRef(null);
  const close=()=>{setOpen(false);button.current?.focus();};
  function show(){
    setStart(period.current[0].date);
    setEnd(period.current.at(-1).date);
    setError('');setOpen(true);
  }
  return <><button ref={button} type="button" className="db-custom-range" onClick={show}><CalendarDays size={15} aria-hidden="true"/> Custom</button>
    {open&&<DashboardDialog title="Custom reporting period" onClose={close}>
      <form className="db-dialog-form" onSubmit={event=>{
        event.preventDefault();
        const result=validateDashboardRange(daily,start,end);
        if(result.error){setError(result.error);return;}
        onApply(result);close();
      }}>
        <p>Choose up to 90 days with enough history for an equal previous period.</p>
        <label>Start date<input type="date" value={start} min={daily[0].date} max={daily.at(-1).date} required onChange={event=>setStart(event.target.value)}/></label>
        <label>End date<input type="date" value={end} min={start||daily[0].date} max={daily.at(-1).date} required onChange={event=>setEnd(event.target.value)}/></label>
        {error&&<p role="alert" className="db-form-error">{error}</p>}
        <div className="db-dialog-actions"><button type="button" onClick={close}>Cancel</button><button type="submit" className="db-primary">Apply range</button></div>
      </form>
    </DashboardDialog>}
  </>;
}
export function DailyCallTarget({count,target,onChange,live=false}) {
  const [open,setOpen]=useState(false);
  const [draft,setDraft]=useState('');
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const saveLock=useRef(false);
  async function save(value){
    if(saveLock.current)return;
    if(!live){onChange(value);setOpen(false);button.current?.focus();return;}
    saveLock.current=true;setSaving(true);setError('');
    try{const result=await onChange(value);if(result!==false){setOpen(false);button.current?.focus();}else setError('Unable to save target. Try again.');}
    catch(err){setError(err.message||'Unable to save target.');}
    finally{saveLock.current=false;setSaving(false);}
  }
  const button=useRef(null);
  const close=()=>{if(saveLock.current)return;setOpen(false);button.current?.focus();};
  return <div className="db-daily-target">
    <div><span>Today’s calls</span><strong>{count}{target!==null?' / '+target:''}</strong></div>
    {target!==null&&<progress max={target} value={Math.min(count,target)} aria-label="Daily call target progress"/>}
    <button ref={button} type="button" className="db-text-button" onClick={()=>{setDraft(target===null?'':String(target));setError('');setOpen(true);}}>{target===null?'Set daily target':'Edit target'}</button>
    {open&&<DashboardDialog title="Personal daily call target" onClose={close}>
      <form className="db-dialog-form" onSubmit={event=>{event.preventDefault();const result=dashboardTarget(draft);if(result===null){setError('Enter a whole number from 1 to 10,000.');return;}void save(result);}}>
        <p>{live?'This is your personal target, not an organization quota.':'Preview only. This is your local target, not an organization quota.'}</p>
        <label>Calls per day<input type="number" min="1" max="10000" step="1" required value={draft} onChange={event=>setDraft(event.target.value)}/></label>
        {error&&<p role="alert" className="db-form-error">{error}</p>}
        <div className="db-dialog-actions">{target!==null&&<button type="button" disabled={saving} onClick={()=>void save(null)}>Clear target</button>}<button type="button" onClick={close}>Cancel</button><button type="submit" className="db-primary" disabled={saving}>{saving?"Saving…":"Save target"}</button></div>
      </form>
    </DashboardDialog>}
  </div>;
}
