export function dashboardPeriod(daily,days) {
  if(![7,30,90].includes(days))throw new RangeError("Unsupported dashboard period");
  const current=daily.slice(-days),previous=daily.slice(-2*days,-days);
  const keys=["calls","pitches","completed","created"];
  const metrics=Object.fromEntries(keys.map(key=>[key,{value:current.reduce((s,r)=>s+r[key],0),prior:previous.reduce((s,r)=>s+r[key],0)}]));
  const group=days===7?1:days===30?3:10;
  for(const key of keys)metrics[key].trend=[];
  const series=[];
  for(let i=0;i<current.length;i+=group){
    const rows=current.slice(i,i+group),before=previous.slice(i,i+group);
    for(const key of keys)metrics[key].trend.push(rows.reduce((sum,row)=>sum+row[key],0));
    series.push({start:rows[0].date,end:rows.at(-1).date,current:rows.reduce((s,r)=>s+r.calls,0),prior:before.reduce((s,r)=>s+r.calls,0)});
  }
  return {metrics,series};
}
export function filterDashboardTasks(tasks,filter) {
  return tasks.filter(t=>filter==="All"|| (filter==="Completed"?t.done:!t.done&&(filter==="Overdue"&&t.overdue||filter==="High priority"&&t.priority==="High")));
}
export function completeDashboardTask(data,id,occurredAt=data.activityClock) {
  if(!data.tasks?.some(t=>t.id===id&&!t.done))return data;
  const task=data.tasks.find(t=>t.id===id);
  return {...data,tasks:data.tasks.map(t=>t.id===id?{...t,done:true}:t),daily:data.daily.map((r,i)=>i===data.daily.length-1?{...r,completed:r.completed+1}:r),activity:[{id:"completed-"+id,type:"task",title:"Task completed",detail:task.title,occurredAt},...data.activity]};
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
