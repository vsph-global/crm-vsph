// Deterministic synthetic data only; no customer records or requests.
export function makeDashboardFixture(role="bde",scenario="populated") {
  const factor=role==="admin"?4:1;
  const empty=scenario==="empty";
  const dateAt=offset=>new Date(Date.UTC(2026,10,30+offset)).toISOString().slice(0,10);
  const daily=Array.from({length:180},(_,i)=>({date:dateAt(i-179),calls:empty?0:(8+(i*17%13)+Math.floor(i/24))*factor,pitches:empty?0:(1+i*7%5)*factor,completed:empty?0:(2+i*3%6)*factor,created:empty?0:(i*11%4)*factor}));
  const tasks=empty?[]:[
    {id:"task-1",title:"Follow up on discovery call",account:"Meridian Hospitality",due:"Yesterday",priority:"High",overdue:true,done:false},
    {id:"task-2",title:"Send service proposal",account:"Northstar Technologies",due:"Today, 11:30 AM",priority:"High",overdue:false,done:false},
    {id:"task-3",title:"Confirm product walkthrough",account:"Oakline Systems",due:"Today, 2:00 PM",priority:"Normal",overdue:false,done:false},
    {id:"task-4",title:"Review prospect requirements",account:"Cedar Analytics",due:"Today, 4:30 PM",priority:"Normal",overdue:false,done:false},
    {id:"task-5",title:"Share capability deck",account:"Bluepeak Consulting",due:"Today, 5:00 PM",priority:"Low",overdue:false,done:false},
  ];
  if(scenario==="large-queue")tasks.push(
    {id:"task-6",title:"Prepare next-week proposal",account:"Northstar Technologies",due:"Tomorrow",priority:"High",overdue:false,done:false},
    {id:"task-7",title:"Complete onboarding notes",account:"Cedar Analytics",due:"Yesterday",priority:"Normal",overdue:true,done:false},
    {id:"task-8",title:"Review unassigned deadline",account:"Oakline Systems",due:"No due date",priority:"High",overdue:false,done:false},
    {id:"task-9",title:"Confirm priority renewal",account:"Bluepeak Consulting",due:"Today",priority:"High",overdue:false,done:false},
    {id:"task-10",title:"Review meeting notes",account:"Meridian Hospitality",due:"Today",priority:"Normal",overdue:false,done:false},
    {id:"task-11",title:"Send follow-up summary",account:"Northstar Technologies",due:"Today",priority:"Normal",overdue:false,done:false},
    {id:"task-12",title:"Archive completed checklist",account:"Cedar Analytics",due:"Today",priority:"Normal",overdue:false,done:true}
  );
  const pipeline=empty?[]:[{stage:"PITCH_DONE",count:12*factor},{stage:"FOLLOW_UP",count:8*factor},{stage:"CONTRACT_OUT",count:4*factor}];
  const opportunities=empty?[]:[
    {id:"opp-1",title:"Digital transformation advisory",account:"Meridian Hospitality",stage:"CONTRACT_OUT",close:"Dec 2",closeDate:"2026-12-02",urgent:true},
    {id:"opp-2",title:"Enterprise service engagement",account:"Northstar Technologies",stage:"FOLLOW_UP",close:"Dec 5",closeDate:"2026-12-05",urgent:false},
    {id:"opp-3",title:"Operations consulting",account:"Oakline Systems",stage:"PITCH_DONE",close:"Dec 9",closeDate:"2026-12-09",urgent:false},
  ];
  if(scenario==="pipeline-deadlines"){
    pipeline.push({stage:"UNASSIGNED",count:2});
    opportunities.splice(0,opportunities.length,
      {id:"opp-1",title:"Digital transformation advisory",account:"Meridian Hospitality",stage:"CONTRACT_OUT",close:"Dec 1",closeDate:"2026-12-01",urgent:true},
      {id:"opp-2",title:"Enterprise service engagement",account:"Northstar Technologies",stage:"FOLLOW_UP",close:"Dec 1",closeDate:"2026-12-01",urgent:true},
      {id:"opp-3",title:"Operations consulting",account:"Oakline Systems",stage:"PITCH_DONE",close:"Dec 2",closeDate:"2026-12-02",urgent:true},
      {id:"opp-4",title:"Business process review",account:"Cedar Analytics",stage:"PITCH_DONE",close:"Dec 2",closeDate:"2026-12-02",urgent:true},
      {id:"opp-5",title:"Platform integration",account:"Bluepeak Consulting",stage:"FOLLOW_UP",close:"Dec 3",closeDate:"2026-12-03",urgent:true}
    );
  }
  const urgentCount=empty?0:scenario==="pipeline-deadlines"?7:1;
  const activity=empty?[]:[
    {id:"event-1",type:"call",title:"Discovery call logged",detail:"Meridian Hospitality",recordId:"contact-1",occurredAt:"2026-11-30T05:12:00Z"},
    {id:"event-2",type:"opportunity",title:"Opportunity created",detail:"Northstar Technologies",recordId:"opp-2",occurredAt:"2026-11-30T04:45:00Z"},
    {id:"event-3",type:"task",title:"Task completed",detail:"Cedar Analytics",occurredAt:"2026-11-30T04:18:00Z"},
    {id:"event-4",type:"contact",title:"Contact added",detail:"Oakline Systems",recordId:"contact-2",occurredAt:"2026-11-29T03:50:00Z"},
  ];
  const contacts=empty?[]:[{id:"contact-1",title:"Riya Sen",account:"Meridian Hospitality"},{id:"contact-2",title:"Dev Patel",account:"Oakline Systems"}];
  const restricted=scenario==="restricted";
  return {daily,contacts,tasks:restricted?null:tasks,pipeline:restricted?null:pipeline,opportunities:restricted?null:opportunities,urgentCount:restricted?null:urgentCount,activity,activityClock:"2026-11-30T05:30:00Z",role,restricted,asOf:"30 November 2026"};
}
