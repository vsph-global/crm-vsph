import { useEffect, useRef, useState } from 'react';
import { api } from '../../utils/api.js';
import { DashboardDialog } from './DashboardExtras.jsx';
import toast from 'react-hot-toast';

const OUTCOMES=['RINGING','PITCH_DONE','NOT_INTERESTED','NOT_RELEVANT','LEFT_ORGANIZATION','NOT_AVAILABLE','CONNECTED','NOT_CONNECTED','WRONG_NUMBER','DNC'];
export default function DashboardCallForm({onClose,onSaved}){
  const [search,setSearch]=useState('');
  const [contacts,setContacts]=useState([]);
  const [selected,setSelected]=useState('');
  const [loading,setLoading]=useState(true);
  const [searchError,setSearchError]=useState('');
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const lock=useRef(false);
  useEffect(()=>{
    let active=true;
    const timer=setTimeout(async()=>{
      setLoading(true);setSearchError('');
      try{
        const response=await api.get('/api/contacts?limit=30&page=1&search='+encodeURIComponent(search.trim()));
        if(!response.success)throw new Error('Unable to load contacts.');
        if(active)setContacts(response.data);
      }catch(err){if(active){setContacts([]);setSearchError(err.message||'Unable to load contacts.');}}
      finally{if(active)setLoading(false);}
    },200);
    return ()=>{active=false;clearTimeout(timer);};
  },[search]);
  async function submit(event){
    event.preventDefault();
    if(lock.current||!contacts.some(item=>item.contact_id===selected))return;
    const form=new FormData(event.currentTarget);
    const subject=String(form.get('subject')).trim(),notes=String(form.get('notes')).trim();
    if(!subject||!notes){setError('Enter a subject and call notes.');return;}
    lock.current=true;setSaving(true);setError('');
    try{
      const result=await api.post('/api/calls',{call_contact_fk:selected,call_subject:subject,call_description:notes,call_outcome:form.get('outcome')||null});
      if(!result.call_id)throw new Error(result.message||'Unable to log call.');
      toast.success('Call logged.');onSaved();
    }catch(err){setError(err.message||'Unable to log call.');}
    finally{lock.current=false;setSaving(false);}
  }
  return <DashboardDialog title="Log a call" onClose={()=>{if(!lock.current)onClose();}}>
    <form className="db-dialog-form" onSubmit={submit}>
      <label>Find contact<input value={search} disabled={saving} onChange={event=>{setSearch(event.target.value);setSelected('');setLoading(true);}} placeholder="Search by name or code"/></label>
      <div className="grid gap-1"><label htmlFor="db-live-contact">Contact</label><select id="db-live-contact" required value={selected} disabled={loading||saving||!!searchError} onChange={event=>setSelected(event.target.value)}><option value="">Select a contact</option>{contacts.map(item=><option key={item.contact_id} value={item.contact_id}>{[item.contact_firstname,item.contact_lastname,item.contact_code].filter(Boolean).join(' ')}</option>)}</select></div>
      {loading?<p role="status">Loading contacts…</p>:searchError?<p role="alert">{searchError}</p>:!contacts.length?<p>No matching contacts.</p>:<p>Search to narrow the first 30 matching records.</p>}
      <label>Subject<input name="subject" required maxLength={191}/></label>
      <label>Call notes<input name="notes" required maxLength={191}/></label>
      <div className="grid gap-1"><label htmlFor="db-live-outcome">Outcome</label><select id="db-live-outcome" name="outcome"><option value="">Not specified</option>{OUTCOMES.map(item=><option key={item} value={item}>{item.replaceAll('_',' ')}</option>)}</select></div>
      {error&&<p className="db-form-error" role="alert">{error}</p>}
      <div className="db-dialog-actions"><button type="button" disabled={saving} onClick={onClose}>Cancel</button><button type="submit" className="db-primary" disabled={saving||loading||!selected}>{saving?'Saving…':'Log call'}</button></div>
    </form>
  </DashboardDialog>;
}
