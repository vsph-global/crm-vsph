// Local-only writes. No network, localStorage or production persistence.
import { DASHBOARD_ACTIONS } from '../components/dashboard/dashboardModel.js';
export function applyPreviewAction(data,access,intent,fields,id,occurredAt) {
  const action=DASHBOARD_ACTIONS.find(item=>item.id===intent);
  if(!action||!access[action.module]?.create)return {error:'Permission denied.'};
  const read=key=>typeof fields[key]==='string'?fields[key].trim():'';
  const title=read('title'),account=read('account')||'No account';
  if(intent==='contact'&&(!read('firstName')||!read('lastName')))return {error:'Enter both names.'};
  if(intent!=='contact'&&!title)return {error:'Enter a subject or name.'};
  const contact=data.contacts.find(item=>item.id===read('contactId'));
  if(intent==='call'&&!contact)return {error:'Select an existing contact.'};
  const close=read('close');
  if(intent==='opportunity'&&(!/^\d{4}-\d{2}-\d{2}$/.test(close)||!Number.isFinite(Date.parse(close))||new Date(close).toISOString().slice(0,10)!==close||close<data.daily.at(-1).date))return {error:'Enter a valid closing date.'};
  if(intent==='task'&&!data.tasks||intent==='opportunity'&&(!data.opportunities||!data.pipeline))return {error:'Module unavailable.'};
  let next={...data},recordId=id,eventTitle,detail=title;
  if(intent==='contact'){
    detail=read('firstName')+' '+read('lastName');
    next.contacts=[{id,title:detail,account},...data.contacts];eventTitle='Contact added';
  }else if(intent==='call'){
    recordId=contact.id;eventTitle='Call logged';detail=title+' · '+contact.title;
    next.daily=data.daily.map((row,i)=>i===data.daily.length-1?{...row,calls:row.calls+1}:row);
  }else if(intent==='task'){
    next.tasks=[...data.tasks,{id,title,account,due:'Today',priority:'Normal',overdue:false,done:false}];eventTitle='Task created';
  }else{
    const stage='PITCH_DONE';
    const closeLabel=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(close+'T00:00:00Z'));
    const urgent=(Date.parse(close)-Date.parse(data.daily.at(-1).date))/86400000<=3;
    next.opportunities=[...data.opportunities,{id,title,account,stage,close:closeLabel,closeDate:close,urgent}];
    if(Number.isSafeInteger(data.urgentCount))next.urgentCount=data.urgentCount+(urgent?1:0);
    next.pipeline=data.pipeline.some(item=>item.stage===stage)?data.pipeline.map(item=>item.stage===stage?{...item,count:item.count+1}:item):[...data.pipeline,{stage,count:1}];
    next.daily=data.daily.map((row,i)=>i===data.daily.length-1?{...row,created:row.created+1}:row);eventTitle='Opportunity created';
  }
  next.activity=[{id:'event-'+id,type:intent,title:eventTitle,detail,recordId,occurredAt},...data.activity];
  return {data:next,recordId,module:action.module};
}
