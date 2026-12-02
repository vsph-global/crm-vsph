export function dashboardPeriod(daily,days,endDate) {
  if(!Number.isInteger(days)||days<1||days>90||(!endDate&&![7,30,90].includes(days)))throw new RangeError("Unsupported dashboard period");
  const end=endDate?daily.findIndex(row=>row.date===endDate)+1:daily.length;
  if(end<2*days)throw new RangeError("Not enough history for equal comparison periods");
  const current=daily.slice(end-days,end),previous=daily.slice(end-2*days,end-days);
  const keys=["calls","pitches","completed","created"];
  const metrics=Object.fromEntries(keys.map(key=>[key,{value:current.reduce((s,r)=>s+r[key],0),prior:previous.reduce((s,r)=>s+r[key],0)}]));
  const group=days===7?1:days===30?3:days===90?10:Math.ceil(days/10);
  for(const key of keys)metrics[key].trend=[];
  const seriesByMetric=Object.fromEntries(keys.map(key=>[key,[]]));
  for(let i=0;i<current.length;i+=group){
    const rows=current.slice(i,i+group),before=previous.slice(i,i+group);
    for(const key of keys){
      const value=rows.reduce((sum,row)=>sum+row[key],0);
      metrics[key].trend.push(value);
      seriesByMetric[key].push({start:rows[0].date,end:rows.at(-1).date,current:value,prior:before.reduce((sum,row)=>sum+row[key],0)});
    }
  }
  return {metrics,series:seriesByMetric.calls,seriesByMetric,current,previous,group};
}
export function filterDashboardTasks(tasks,filter) {
  return tasks.filter(t=>filter==="All"|| (filter==="Completed"?t.done:!t.done&&(filter==="Overdue"&&t.overdue||filter==="High priority"&&t.priority==="High")));
}
export function prioritizeDashboardTasks(tasks) {
  const priority=task=>task.done?3:task.overdue?0:task.priority==="High"?1:2;
  return [...tasks].sort((a,b)=>priority(a)-priority(b));
}
export function dashboardTaskWindow(tasks,filter,limit=5) {
  if(tasks===null)return null;
  const matching=prioritizeDashboardTasks(filterDashboardTasks(tasks,filter));
  return {rows:matching.slice(0,limit),total:matching.length};
}
// The server supplies up to five upcoming records, not the entire pipeline.
export function dashboardOpportunityPreview(items,stage=null,urgentOnly=false) {
  if(items===null)return null;
  const preview=[...items].sort((a,b)=>(a.closeDate||"").localeCompare(b.closeDate||"")||String(a.id).localeCompare(String(b.id))).slice(0,5);
  return {rows:preview.filter(row=>(!stage||row.stage===stage)&&(!urgentOnly||row.urgent)),total:preview.length};
}
export function dashboardUrgentSummary(items,urgentCount) {
  if(items===null)return null;
  if(Number.isSafeInteger(urgentCount)&&urgentCount>=0)return {count:urgentCount,exact:true};
  return {count:dashboardOpportunityPreview(items,null,true).rows.length,exact:false};
}
export function completeDashboardTask(data,id,occurredAt=data.activityClock) {
  if(!data.tasks?.some(t=>t.id===id&&!t.done))return data;
  const task=data.tasks.find(t=>t.id===id);
  return {...data,tasks:data.tasks.map(t=>t.id===id?{...t,done:true}:t),daily:data.daily.map((r,i)=>i===data.daily.length-1?{...r,completed:r.completed+1}:r),activity:[{id:"completed-"+id,type:"task",title:"Task completed",detail:task.title,recordId:id,occurredAt},...data.activity]};
}

// Undo applies only to preview completions, not to historical tasks.
export function undoDashboardTask(data,id) {
  if(!data.tasks?.some(t=>t.id===id&&t.done)||!data.activity.some(e=>e.id==="completed-"+id))return data;
  return {...data,tasks:data.tasks.map(t=>t.id===id?{...t,done:false}:t),daily:data.daily.map((r,i)=>i===data.daily.length-1?{...r,completed:Math.max(0,r.completed-1)}:r),activity:data.activity.filter(e=>e.id!=="completed-"+id)};
}

// Every curve passes through the observed points; each segment stays within its endpoint bounds.
export function smoothLine(points) {
  if(!points.length)return "";
  return points.slice(1).reduce((path,[x,y],i)=>{
    const [px,py]=points[i],mid=(px+x)/2;
    return path+" C"+mid+" "+py+" "+mid+" "+y+" "+x+" "+y;
  },"M"+points[0][0]+" "+points[0][1]);
}
export function sparklinePoints(values,width=100,height=32) {
  const max=Math.max(1,...values);
  return values.map((v,i)=>[2+i*(width-4)/Math.max(1,values.length-1),height-3-(height-6)*v/max]);
}

// Presentation only: role controls wording, not data access or permissions.
export function dashboardWelcome(name,role) {
  const firstName=typeof name==="string"?name.trim().split(/\s+/u)[0]:"";
  const admin=role==="admin";
  return {
    roleLabel:admin?"Organization overview":"Business development",
    heading:firstName?`Welcome back, ${firstName}`:"Welcome back",
    description:admin?"Here’s what needs your team’s attention today.":"Here’s what needs your attention today.",
  };
}

export function validateDashboardRange(daily,start,end) {
  const first=daily.findIndex(row=>row.date===start);
  const last=daily.findIndex(row=>row.date===end);
  if(first<0||last<first)return {error:"Choose valid dates within the available history."};
  const days=last-first+1;
  if(days>90)return {error:"Select no more than 90 days."};
  if(first<days)return {error:"Choose a later start date to allow an equal previous period."};
  return {days,endDate:end};
}
export const DASHBOARD_METRIC_MODULES={calls:"CONTACTS",pitches:"OPPORTUNITIES",completed:"TASKS",created:"OPPORTUNITIES"};
export function allowedDashboardMetrics(access) {
  return Object.keys(DASHBOARD_METRIC_MODULES).filter(key=>!!access?.[DASHBOARD_METRIC_MODULES[key]]?.view);
}
export function resolveDashboardMetric(requested,access) {
  const options=allowedDashboardMetrics(access);
  return options.includes(requested)?requested:options[0]??null;
}
export const DASHBOARD_MODULE_PATHS={CONTACTS:"/v2/contacts",TASKS:"/v2/tasks",OPPORTUNITIES:"/v2/opportunities"};
export const DASHBOARD_ACTIONS=[
  {id:"call",label:"Log a call",module:"CONTACTS"},
  {id:"contact",label:"Add contact",module:"CONTACTS"},
  {id:"task",label:"Create task",module:"TASKS"},
  {id:"opportunity",label:"New opportunity",module:"OPPORTUNITIES"},
];
export function dashboardAccess(canView,canEdit,canCreate) {
  const modules=Object.keys(DASHBOARD_MODULE_PATHS);
  return Object.fromEntries(modules.map(module=>{
    const view=!!canView(module);
    return [module,{view,edit:view&&!!canEdit(module),create:view&&!!canCreate(module)}];
  }));
}
export function allowedDashboardActions(access) {
  return DASHBOARD_ACTIONS.filter(action=>access[action.module]?.create);
}
export function dashboardTarget(value) {
  if(typeof value!=="string"||!/^\d+$/.test(value.trim()))return null;
  const n=Number(value);
  return Number.isSafeInteger(n)&&n>0&&n<=10000?n:null;
}
