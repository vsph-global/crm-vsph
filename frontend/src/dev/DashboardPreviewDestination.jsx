import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { dashboardPeriod, DASHBOARD_METRIC_MODULES, DASHBOARD_MODULE_PATHS, DASHBOARD_ACTIONS } from '../components/dashboard/dashboardModel.js';
import { STAGES } from '../components/dashboard/dashboardStages.js';

const METRIC_LABELS={calls:'Calls logged',pitches:'Pitches completed',completed:'Tasks completed',created:'Opportunities created'};
const MODULE_LABELS={CONTACTS:'Contacts',TASKS:'Tasks',OPPORTUNITIES:'Opportunities'};
const ID_KEYS={CONTACTS:'contact_id',TASKS:'task_id',OPPORTUNITIES:'opportunity_id'};
const ACTION_NOTES={call:'In the CRM, open the contact activity composer to log a call.',contact:'In the CRM, the Add contact modal collects the complete contact record.',task:'In the CRM, the task modal handles assignment, status and due date.',opportunity:'In the CRM, the opportunity modal handles the account, stage and closing date.'};

function PreviewAction({intent,data,onSave}) {
  const [error,setError]=useState('');
  const action=DASHBOARD_ACTIONS.find(item=>item.id===intent);
  return <form className="db-dialog-form db-preview-form" onSubmit={event=>{
    event.preventDefault();
    const result=onSave(intent,Object.fromEntries(new FormData(event.currentTarget)));
    if(result)setError(result);
  }}>
    <h2>{action.label}</h2>
    <p>{ACTION_NOTES[intent]} This simplified form creates only an in-memory preview record.</p>
    {intent==='contact'?<>
      <label>First name<input name="firstName" required maxLength="80"/></label>
      <label>Last name<input name="lastName" required maxLength="80"/></label>
      <label>Account<input name="account" maxLength="100"/></label>
    </>:<>
      {intent==='call'&&<div className="grid gap-1"><label htmlFor="db-preview-call-contact">Contact</label><select id="db-preview-call-contact" name="contactId" required defaultValue=""><option value="" disabled>Select a contact</option>{data.contacts.map(contact=><option key={contact.id} value={contact.id}>{contact.title}</option>)}</select></div>}
      <label>{intent==='opportunity'?'Opportunity name':'Subject'}<input name="title" required maxLength="120"/></label>
      {intent!=='call'&&<label>Account<input name="account" maxLength="100"/></label>}
      {intent==='task'&&<p>For this work-queue preview, the task is due today.</p>}
      {intent==='opportunity'&&<label>Close date<input name="close" type="date" required min={data.daily.at(-1).date}/></label>}
    </>}
    {intent==='call'&&!data.contacts.length&&<p>No preview contacts. Add a contact first.</p>}
    {error&&<p role="alert" className="db-form-error">{error}</p>}
    <div className="db-dialog-actions"><button type="submit" className="db-primary" disabled={intent==='call'&&!data.contacts.length}>Save preview record</button></div>
  </form>;
}
export default function DashboardPreviewDestination({data,access,onSave}) {
  const location=useLocation();
  const module=Object.keys(DASHBOARD_MODULE_PATHS).find(key=>DASHBOARD_MODULE_PATHS[key]===location.pathname);
  const context=location.state||{};
  const id=module?new URLSearchParams(location.search).get(ID_KEYS[module]):null;
  const allowed=module&&access[module]?.view;
  const records=!allowed?[]:module==='CONTACTS'?data.contacts:module==='TASKS'?data.tasks||[]:data.opportunities||[];
  const record=id?records.find(item=>item.id===id):null;
  const action=DASHBOARD_ACTIONS.find(item=>item.id===context.intent&&item.module===module);
  const canCreate=action&&access[module]?.create;
  const metric=allowed&&DASHBOARD_METRIC_MODULES[context.metric]===module?context.metric:null;
  const period=metric?dashboardPeriod(data.daily,context.range?.days||7,context.range?.endDate):null;
  const event=allowed?context.event:null;
  const linkFor=item=>({pathname:location.pathname,search:'?'+new URLSearchParams({[ID_KEYS[module]]:item.id})});
  return <div className="db-root mx-auto w-full max-w-[1500px]"><section className="db-panel db-destination">
    <Link to="/v2/dashboard">Return to dashboard</Link>
    <h1 tabIndex={-1} data-preview-destination-heading>{allowed?record?.title||event?.title||(metric?METRIC_LABELS[metric]:MODULE_LABELS[module]):module?'Access restricted':'Outside the dashboard preview'}</h1>
    <p className="db-muted">{allowed?'Isolated preview · Synthetic records only. No CRM data is saved.':module?'You do not have permission to view this module.':'This module is not included in the isolated dashboard preview.'}</p>
    {allowed&&<>
      {context.saved&&<p role="status">Preview record saved.</p>}
      {action&&(canCreate?<PreviewAction key={action.id} intent={action.id} data={data} onSave={onSave}/>:<p role="alert">You do not have permission to create this record.</p>)}
      {metric&&<><h2>{period.metrics[metric].value.toLocaleString('en-IN')} in selected period</h2><p>Daily totals only; the preview does not contain individual historical records for every count. The destination module’s real filtering will be connected during integration.</p><table><thead><tr><th scope="col">Date</th><th scope="col">Current</th><th scope="col">Previous period date</th><th scope="col">Previous</th></tr></thead><tbody>{period.current.map((row,index)=><tr key={row.date}><td>{row.date}</td><td>{row[metric]}</td><td>{period.previous[index].date}</td><td>{period.previous[index][metric]}</td></tr>)}</tbody></table></>}
      {event&&<div><h2>Activity event</h2><p>{event.detail}</p><time dateTime={event.occurredAt}>{new Date(event.occurredAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</time></div>}
      {id&&!record&&<p>No matching preview record.</p>}
      {record&&<div><h2>Record details</h2><p>{record.account||'No account specified'}</p>{record.due&&<p>Due: {record.due} · {record.done?'Completed':record.priority}</p>}{record.stage&&<p>Stage: {STAGES[record.stage]?.label||record.stage} · Close: {record.close}</p>}</div>}
      {!id&&!event&&!action&&<><h2>{metric?'Available sample records':MODULE_LABELS[module]}</h2>{records.length?<ul>{records.map(item=><li key={item.id}><Link to={linkFor(item)}>{item.title}</Link></li>)}</ul>:<p>No sample records.</p>}</>}
    </>}
  </section></div>;
}
