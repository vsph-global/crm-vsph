export function dashboardPeriod(daily,days) {
  if(![7,30,90].includes(days))throw new RangeError("Unsupported dashboard period");
  const current=daily.slice(-days),previous=daily.slice(-2*days,-days);
  const keys=["calls","pitches","completed","created"];
  const metrics=Object.fromEntries(keys.map(key=>[key,{value:current.reduce((s,r)=>s+r[key],0),prior:previous.reduce((s,r)=>s+r[key],0)}]));
  const group=days===7?1:days===30?3:10;
  const series=[];
  for(let i=0;i<current.length;i+=group){
    const rows=current.slice(i,i+group),before=previous.slice(i,i+group);
    series.push({start:rows[0].date,end:rows.at(-1).date,current:rows.reduce((s,r)=>s+r.calls,0),prior:before.reduce((s,r)=>s+r.calls,0)});
  }
  return {metrics,series};
}
export function filterDashboardTasks(tasks,filter) {
  return tasks.filter(t=>filter==="All"|| (filter==="Completed"?t.done:!t.done&&(filter==="Overdue"&&t.overdue||filter==="High priority"&&t.priority==="High")));
}
export function completeDashboardTask(data,id) {
  if(!data.tasks?.some(t=>t.id===id&&!t.done))return data;
  const task=data.tasks.find(t=>t.id===id);
  return {...data,tasks:data.tasks.map(t=>t.id===id?{...t,done:true}:t),daily:data.daily.map((r,i)=>i===data.daily.length-1?{...r,completed:r.completed+1}:r),activity:[{id:"completed-"+id,type:"task",title:"Task completed",detail:task.title,time:"Just now"},...data.activity]};
}

// Undo applies only to preview completions, not to historical tasks.
export function undoDashboardTask(data,id) {
  if(!data.tasks?.some(t=>t.id===id&&t.done)||!data.activity.some(e=>e.id==="completed-"+id))return data;
  return {...data,tasks:data.tasks.map(t=>t.id===id?{...t,done:false}:t),daily:data.daily.map((r,i)=>i===data.daily.length-1?{...r,completed:Math.max(0,r.completed-1)}:r),activity:data.activity.filter(e=>e.id!=="completed-"+id)};
}
