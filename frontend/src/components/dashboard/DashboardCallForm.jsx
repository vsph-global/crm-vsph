import { useEffect, useRef, useState } from 'react';
import { api } from '../../utils/api.js';
import CreationSurface from '../ui/CreationSurface.jsx';
import Button from '../ui/Button.jsx';
import { CALL_OUTCOMES,newCallDraft,callDraftErrors,callDraftPayload,callDraftDirty } from './dashboardCallDraft.js';
import toast from 'react-hot-toast';

export default function DashboardCallForm({onClose,onSaved}){
  const [search,setSearch]=useState('');
  const [contacts,setContacts]=useState([]);
  const [draft,setDraft]=useState(newCallDraft);
  const [loading,setLoading]=useState(true);
  const [searchError,setSearchError]=useState('');
  const [error,setError]=useState('');
  const [errors,setErrors]=useState({});
  const [saving,setSaving]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const lock=useRef(false);
  useEffect(()=>{
    let active=true;
    const timer=setTimeout(async()=>{
      setLoading(true);setSearchError('');
      try{
        const response=await api.get('/api/contacts?limit=30&page=1&search='+encodeURIComponent(search.trim()));
        if(!response.success||!Array.isArray(response.data))throw new Error('Unable to load contacts.');
        if(active)setContacts(response.data);
      }catch(err){if(active){setContacts([]);setSearchError(err.message||'Unable to load contacts.');}}
      finally{if(active)setLoading(false);}
    },200);
    return ()=>{active=false;clearTimeout(timer);};
  },[search,attempt]);
  function change(key,value){
    setDraft(previous=>({...previous,[key]:value}));
    setErrors(previous=>({...previous,[key]:undefined}));
  }
  function close(){
    if(lock.current||saving)return;
    if(callDraftDirty(draft)&&!window.confirm('Discard unsaved call details?'))return;
    onClose();
  }
  async function submit(event){
    event.preventDefault();
    if(lock.current||saving||loading||searchError)return;
    const invalid=callDraftErrors(draft,contacts);
    setErrors(invalid);setError('');
    if(Object.keys(invalid).length){document.getElementById('db-call-'+Object.keys(invalid)[0])?.focus();return;}
    lock.current=true;setSaving(true);
    try{
      const result=await api.post('/api/calls',callDraftPayload(draft));
      if(!result.call_id)throw new Error(result.message||result.error||'Unable to log call.');
      toast.success('Call logged.');onSaved();
    }catch(err){setError(err.message||'Unable to log call.');}
    finally{lock.current=false;setSaving(false);}
  }
  const fieldError=key=>errors[key]?<p role="alert" id={'db-call-error-'+key}>{errors[key]}</p>:null;
  const fieldProps=key=>({id:'db-call-'+key,'aria-invalid':Boolean(errors[key]),'aria-describedby':errors[key]?'db-call-error-'+key:undefined});
  return <CreationSurface isOpen variant="instant" title="Log a call" busy={saving} onClose={close}
    footer={<><Button type="button" variant="secondary" disabled={saving} onClick={close}>Cancel</Button><Button type="submit" form="dashboard-call-form" disabled={saving||loading||Boolean(searchError)}>{saving?'Saving…':'Log call'}</Button></>}>
    <form id="dashboard-call-form" onSubmit={submit} noValidate>
      {error&&<div className="creation-account-error" role="alert">{error}</div>}
      <fieldset disabled={saving} inert={saving||undefined} className="creation-quick-fields account-creation-fields task-creation-fields">
        <div className="creation-field"><label htmlFor="db-call-search">Find contact</label><input id="db-call-search" data-creation-initial-focus="" value={search} onChange={event=>{setSearch(event.target.value);change('contactId','');setLoading(true);}} placeholder="Search by name or code"/></div>
        <div className="creation-field"><label htmlFor="db-call-contactId">Contact *</label><select {...fieldProps('contactId')} aria-required="true" value={draft.contactId} disabled={loading||Boolean(searchError)} onChange={event=>change('contactId',event.target.value)}><option value="">Select a contact</option>{contacts.map(item=><option key={item.contact_id} value={item.contact_id}>{[item.contact_firstname,item.contact_lastname,item.contact_code].filter(Boolean).join(' ')}</option>)}</select>{fieldError('contactId')}</div>
        {loading?<span role="status" className="creation-help">Loading contacts…</span>:searchError?<div className="creation-lookup-error"><span role="alert">{searchError}</span><button type="button" onClick={()=>{setLoading(true);setSearchError('');setAttempt(value=>value+1);}}>Retry contacts</button></div>:<span className="creation-help">{contacts.length?'Search to narrow the first 30 matching records.':'No matching contacts.'}</span>}
        <div className="creation-field"><label htmlFor="db-call-subject">Subject *</label><input {...fieldProps('subject')} aria-required="true" maxLength={191} value={draft.subject} onChange={event=>change('subject',event.target.value)}/>{fieldError('subject')}</div>
        <div className="creation-field"><label htmlFor="db-call-description">Call notes *</label><textarea {...fieldProps('description')} aria-required="true" rows={3} maxLength={191} value={draft.description} onChange={event=>change('description',event.target.value)}/>{fieldError('description')}</div>
        <div className="creation-field"><label htmlFor="db-call-outcome">Outcome</label><select {...fieldProps('outcome')} value={draft.outcome} onChange={event=>change('outcome',event.target.value)}><option value="">Not specified</option>{CALL_OUTCOMES.map(item=><option key={item} value={item}>{item.replaceAll('_',' ')}</option>)}</select>{fieldError('outcome')}</div>
      </fieldset>
    </form>
  </CreationSurface>;
}
