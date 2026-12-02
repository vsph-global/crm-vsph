import { useRef, useState } from 'react';
import { Phone, Presentation, ListChecks, Briefcase, ArrowUpRight, ArrowDownRight, RefreshCw, Check, Clock, AlertCircle, UserPlus, ChevronRight, Flag, CalendarClock, Undo2 } from 'lucide-react';
import { OutreachChart, PipelineChart } from './DashboardCharts.jsx';
import { STAGES } from './dashboardStages.js';
import { dashboardPeriod, dashboardTaskWindow, dashboardOpportunityPreview, dashboardUrgentSummary, smoothLine, sparklinePoints, dashboardWelcome, DASHBOARD_METRIC_MODULES, allowedDashboardMetrics, resolveDashboardMetric } from './dashboardModel.js';
import { useChangeMotion } from './useChangeMotion.js';
import { CustomRange, DailyCallTarget, QuickActions } from './DashboardExtras.jsx';
import './dashboard.css';

const METRICS=[
  {key:'calls',label:'Calls logged',unit:'calls',icon:Phone,tone:'blue'},
  {key:'pitches',label:'Pitches completed',unit:'pitches completed',icon:Presentation,tone:'teal'},
  {key:'completed',label:'Tasks completed',unit:'tasks completed',icon:ListChecks,tone:'green'},
  {key:'created',label:'Opportunities created',unit:'opportunities created',icon:Briefcase,tone:'amber'},
];
const ACTIVITY={call:{icon:Phone,tone:'blue'},opportunity:{icon:Briefcase,tone:'amber'},task:{icon:Check,tone:'green'},contact:{icon:UserPlus,tone:'teal'}};
const activityDay=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'});
const activityTime=new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true,timeZone:'Asia/Kolkata'});
const number=n=>n.toLocaleString('en-IN');
const PERIODS=[7,30,90];
const FILTERS=['All','Overdue','High priority','Completed'];
function SelectionControl({options,value,onChange,label,className,format=String,controlRef}) {
  return <div ref={controlRef} className={'db-selection '+className} role="group" aria-label={label} style={{'--db-options':options.length,'--db-selected':options.indexOf(value)}}>
    {options.includes(value)&&<span className="db-selection-indicator" aria-hidden="true"/>}
    {options.map(option=><button key={option} type="button" aria-pressed={option===value} onClick={()=>onChange(option)}>{format(option)}</button>)}
  </div>;
}
function TaskCheck({task,onToggle,editable,pending=false,live=false}) {
  return <button type="button" role="checkbox" aria-checked={task.done} aria-label={'Complete task: '+task.title} title={task.done?(live?'Reopen task':'Undo completion'):'Mark complete'} className="db-check" disabled={!editable} aria-disabled={pending||!editable} onClick={()=>{if(!pending)onToggle(task);}}>
    <span className="db-check-box" aria-hidden="true"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path pathLength="1" d="m5 12 4 4L19 6"/></svg></span>
  </button>;
}
function Panel({title,description,action,children,className='',headingRef}) {
  return <section className={'db-panel '+className}><header className="db-panel-heading"><div><h2 ref={headingRef} tabIndex={headingRef?-1:undefined}>{title}</h2>{description&&<p>{description}</p>}</div>{action}</header>{children}</section>;
}
function Unavailable(){return <div className="db-empty"><AlertCircle size={19}/><p>Access restricted for this module.</p></div>}
function MetricCard({metric,definition,days,group,rangeKey,onInspect}) {
  const Icon=definition.icon;
  const change=metric?.prior?((metric.value-metric.prior)/metric.prior*100):null;
  const Trend=change>=0?ArrowUpRight:ArrowDownRight;
  const value=metric?number(metric.value):'—';
  const valueRef=useChangeMotion(rangeKey+':'+value,'number');
  const sparkRef=useChangeMotion(rangeKey+':'+(metric?.trend.join(',')||''),'chart');
  const points=metric?sparklinePoints(metric.trend):[];
  return <div className={'db-panel db-kpi db-tone-'+definition.tone}>
    <div className="db-kpi-top"><span>{metric&&onInspect?<button type="button" className="db-metric-link" onClick={onInspect}>{definition.label}<ChevronRight size={13} aria-hidden="true"/></button>:definition.label}</span><span className="db-kpi-icon"><Icon size={16} strokeWidth={1.8} aria-hidden="true"/></span></div>
    <div className="db-kpi-main"><strong className="db-kpi-value" ref={valueRef}>{value}</strong>
      {metric&&<svg ref={sparkRef} className="db-sparkline" viewBox="0 0 100 32" role="img" aria-label={definition.label+' trend: '+metric.trend.join(', ')+' per '+(group===1?'day':group+'-day interval (last may be shorter)')}>
        <path d={smoothLine(points)} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
        {points.length>0&&<circle cx={points.at(-1)[0]} cy={points.at(-1)[1]} r="2.2" fill="currentColor"/>}
      </svg>}
    </div>
    <div className="db-kpi-bottom">{change===null?<span className="db-muted">{metric?'No prior baseline':'Access restricted'}</span>:<><span className={'db-trend '+(change<0?'db-negative':change>0?'db-positive':'')}>{change!==0&&<Trend size={12} aria-hidden="true"/>}{change>0?'+':''}{change.toFixed(1)}%</span><span className="db-muted">vs. prior {days} days</span></>}</div>
  </div>;
}
const QUEUE_PAGE_SIZE=5;
function WorkQueue({tasks,filter,setFilter,limit,setLimit,onComplete,onUndo,filterRef,editable,onInspect,onOpenModule,live=false}) {
  const window=dashboardTaskWindow(tasks,filter,limit);
  const visible=window?.rows;
  const matching=window?.total??0;
  const [announcement,setAnnouncement]=useState('');
  const [lastCompleted,setLastCompleted]=useState(null);
  const [pending,setPending]=useState(false);
  const pendingRef=useRef(false);
  const completed=tasks?.filter(t=>t.done).length??0;
  const undoTask=tasks?.find(t=>t.id===lastCompleted&&t.done);
  async function toggle(task){
    const nextTasks=tasks.map(item=>item.id===task.id?{...item,done:!item.done}:item);
    const willRemain=dashboardTaskWindow(nextTasks,filter,limit).rows.some(item=>item.id===task.id);
    if(!live){
      if(filter!=='All'||!willRemain)filterRef.current?.querySelector('button[aria-pressed="true"]')?.focus();
      if(task.done){onUndo(task.id);setLastCompleted(null);setAnnouncement('Completion undone: '+task.title);}
      else{onComplete(task.id);setLastCompleted(task.id);setAnnouncement('Task completed: '+task.title);}
      return;
    }
    if(pendingRef.current)return;
    pendingRef.current=true;setPending(true);
    if(filter!=='All'||!willRemain)filterRef.current?.querySelector('button[aria-pressed="true"]')?.focus();
    try{
      const result=await (task.done?onUndo(task.id):onComplete(task.id));
      if(result===false)return;
      setLastCompleted(task.done?null:task.id);
      setAnnouncement((task.done?(live?'Task reopened: ':'Completion undone: '):'Task completed: ')+task.title);
    }finally{pendingRef.current=false;setPending(false);}
  }
  return <Panel className="db-work-panel" title="Current work queue" description="Due or high-priority work, plus tasks completed today" action={tasks&&<div className="db-queue-progress"><span>{completed} of {tasks.length} done</span><progress aria-label="Work queue completion" max={tasks.length||1} value={completed}/></div>}>
    {tasks===null?<Unavailable/>:<>
      <div className="db-queue-toolbar"><SelectionControl options={FILTERS} value={filter} onChange={setFilter} label="Task filter" className="db-filters" controlRef={filterRef}/><span className="db-count">{tasks.length-completed} open in queue</span></div>
      <span className="sr-only" role="status">{announcement}</span>
      {visible.length===0?<div className="db-empty db-queue-empty"><Check size={22} aria-hidden="true"/><p>{filter==='Overdue'?'No overdue tasks — you’re caught up.':filter==='High priority'?'No high-priority tasks.':filter==='Completed'?'No completed tasks yet.':'No tasks scheduled.'}</p>{filter!=='All'&&<button type="button" className="db-text-button" onClick={()=>{setFilter('All');filterRef.current?.querySelector('button')?.focus();}}>Show all tasks</button>}</div>:
        <ul className="db-task-list">{visible.map(task=><li className="db-task-row" data-completed={task.done} key={task.id}>
          <TaskCheck task={task} onToggle={toggle} editable={editable&&task.editable!==false} pending={pending} live={live}/>
          <div className="db-task-name"><strong><button className="db-record-link" type="button" onClick={()=>onInspect(task)}>{task.title}</button></strong><span>{task.account}</span></div>
          <span className={'db-due '+(task.overdue&&!task.done?'db-overdue':'')}>{task.due}</span>
          <span className={'db-priority '+(task.done?'db-done':task.priority==='High'?'db-high':'')}>{task.done?'Completed':task.priority}</span>
        </li>)}</ul>}
      <div className="db-queue-footer">
        <span className="db-count" role="status">Showing {visible.length} of {matching} tasks</span>
        <div className="db-queue-footer-actions">
          {matching>QUEUE_PAGE_SIZE&&<button type="button" className="db-text-button" aria-expanded={limit>QUEUE_PAGE_SIZE} onClick={()=>setLimit(visible.length<matching?limit+QUEUE_PAGE_SIZE:QUEUE_PAGE_SIZE)}>{visible.length<matching?'Show more tasks ('+Math.min(QUEUE_PAGE_SIZE,matching-visible.length)+')':'Show fewer tasks'}</button>}
          <button type="button" className="db-text-button" onClick={onOpenModule}>Open Tasks <ChevronRight size={14} aria-hidden="true"/></button>
        </div>
      </div>
      {undoTask&&<div className="db-undo"><span><Check size={15} aria-hidden="true"/> Task completed</span><button type="button" disabled={pending||undoTask.editable===false} onClick={()=>{filterRef.current?.querySelector('button[aria-pressed="true"]')?.focus();void toggle(undoTask);}}><Undo2 size={14} aria-hidden="true"/> {live?'Reopen':'Undo'}</button></div>}
    </>}
  </Panel>;
}
function Attention({data,onFilter,onDeadlines}) {
  const overdue=data.tasks?.filter(t=>!t.done&&t.overdue).length;
  const high=data.tasks?.filter(t=>!t.done&&t.priority==='High').length;
  const urgent=dashboardUrgentSummary(data.opportunities,data.urgentCount);
  const rows=data.tasks===null?[]:[
    {count:overdue,title:'Overdue tasks',detail:'Past their due date',filter:'Overdue',icon:Clock,tone:'danger'},
    {count:high,title:'High-priority tasks',detail:'Open urgent work',filter:'High priority',icon:Flag,tone:'warning'},
  ];
  return <Panel className="db-attention-panel" title="Needs attention" description="Current work · Counts may overlap">
    {data.tasks===null&&data.opportunities===null?<Unavailable/>:<div className="db-attention">
      {rows.map(({count,title,detail,filter,icon:Icon,tone})=><button type="button" key={title} className="db-attention-row" onClick={()=>onFilter(filter)}><span className="db-alert-icon" data-tone={count?tone:'neutral'}><Icon size={16} aria-hidden="true"/></span><span><strong>{title}</strong><small>{detail}</small></span><b>{count}</b><ChevronRight size={15} aria-hidden="true"/></button>)}
      {urgent&&<button type="button" className="db-attention-row" onClick={onDeadlines}><span className="db-alert-icon" data-tone={urgent.count?'warning':'neutral'}><CalendarClock size={16} aria-hidden="true"/></span><span><strong>Upcoming deadlines</strong><small>{urgent.exact?'Today and next 3 days':'Limited upcoming preview'}</small></span><b>{urgent.count}{!urgent.exact&&' in preview'}</b><ChevronRight size={15} aria-hidden="true"/></button>}
    </div>}
  </Panel>;
}
function Opportunities({items,selected,urgentOnly,onUrgentChange,onClear,onInspect,onOpenModule,headingRef}) {
  const preview=dashboardOpportunityPreview(items,selected,urgentOnly);
  const visible=preview?.rows;
  const filtered=!!selected||urgentOnly;
  return <Panel className="db-opportunities-panel" title="Upcoming opportunities" headingRef={headingRef} description="Current snapshot · Earliest 5 open opportunities by expected close date" action={preview&&<button type="button" className="db-text-button" onClick={onOpenModule}>Open Opportunities <ChevronRight size={14} aria-hidden="true"/></button>}>
    {preview===null?<Unavailable/>:<>
      <div className="db-opportunities-toolbar">
        <button type="button" className="db-text-button db-urgent-toggle" aria-pressed={urgentOnly} onClick={()=>onUrgentChange(!urgentOnly)}>Closing soon only</button>
        {selected&&<span className="db-count">Stage: {STAGES[selected]?.label||selected}</span>}
        {filtered&&<button type="button" className="db-text-button" onClick={()=>{headingRef.current?.focus();onClear();}}>Clear filter</button>}
        <span className="db-count" role="status">Showing {visible.length} of {preview.total} preview records</span>
      </div>
      {!visible.length?<div className="db-empty">{filtered?'No matching records in the upcoming preview.':'No upcoming opportunities in this preview.'}</div>:<table className="db-opportunity-table"><thead><tr><th scope="col">Opportunity</th><th scope="col">Account</th><th scope="col">Stage</th><th scope="col">Close date</th></tr></thead><tbody>{visible.map(o=><tr className="db-opportunity-row" key={o.id}><td><strong><button type="button" className="db-record-link" onClick={()=>onInspect(o)}>{o.title}</button></strong></td><td>{o.account}</td><td><span className="db-stage"><i style={{background:STAGES[o.stage]?.color||'#64748B'}}/>{STAGES[o.stage]?.label||o.stage}</span></td><td className="db-close-date">{o.close}{o.urgent&&<span className="db-close-urgent">Closing soon</span>}</td></tr>)}</tbody></table>}
    </>}
  </Panel>;
}
function RecentActivity({items,onInspect}) {
  const groups=[];
  for(const item of items.slice(0,5)){
    const day=activityDay.format(new Date(item.occurredAt));
    if(groups.at(-1)?.day!==day)groups.push({day,events:[]});
    groups.at(-1).events.push(item);
  }
  return <Panel title="Recent activity" description="Latest recorded CRM events">
    {items.length===0?<div className="db-empty">No recent activity.</div>:<div className="db-timeline">{groups.map(group=><div key={group.day} className="db-timeline-group"><h3>{group.day}</h3><ol>{group.events.map(item=>{const event=item.type==='task'&&item.title==='Task created'?{icon:ListChecks,tone:'blue'}:ACTIVITY[item.type]||ACTIVITY.task;const Icon=event.icon;return <li className="db-activity-row" data-new={item.id.startsWith('completed-')} key={item.id}><span className="db-activity-icon" data-tone={event.tone}><Icon size={15} aria-hidden="true"/></span><div><strong><button type="button" className="db-record-link" onClick={()=>onInspect(item)}>{item.title}</button></strong><span>{item.detail}</span></div><time dateTime={item.occurredAt}>{activityTime.format(new Date(item.occurredAt))}</time></li>})}</ol></div>)}</div>}
  </Panel>;
}
function Skeleton(){return <><div className="db-kpi-grid">{METRICS.map(m=><div key={m.key} className="db-panel db-skeleton db-skeleton-kpi"/>)}</div><div className="db-grid">{['chart','pipeline','tasks','alerts','opps','activity'].map(key=><div key={key} className={'db-panel db-skeleton db-skeleton-'+key}/>)}</div><p className="sr-only" role="status">Loading dashboard</p></>}
export default function DashboardView({data,userName,status='ready',refreshing=false,refreshedAt=null,onRefresh,onComplete,onUndo,access,onNavigate,target,onTargetChange,live=false,errorMessage}) {
  const [range,setRange]=useState({days:7,endDate:undefined});
  const invalidRange=range.endDate&&status==='ready'&&data.daily.findIndex(row=>row.date===range.endDate)+1<2*range.days;
  if(invalidRange)setRange({days:7,endDate:undefined});
  const {days,endDate}=invalidRange?{days:7,endDate:undefined}:range;
  const rangeKey=days+':'+(endDate||'latest');
  const [filter,setQueueFilter]=useState('All');
  const [limit,setLimit]=useState(QUEUE_PAGE_SIZE);
  function setFilter(next){setQueueFilter(next);setLimit(QUEUE_PAGE_SIZE);}
  const [selected,setSelected]=useState(null);
  const [urgentOnly,setUrgentOnly]=useState(false);
  const opportunitiesHeading=useRef(null);
  const canViewOpportunities=!!access.OPPORTUNITIES?.view&&data.opportunities!==null;
  const validStage=canViewOpportunities&&data.pipeline?.some(row=>row.stage===selected)?selected:null;
  if(status==='ready'&&selected!==validStage)setSelected(validStage);
  if(status==='ready'&&!canViewOpportunities&&urgentOnly)setUrgentOnly(false);
  const [requestedMetric,setRequestedMetric]=useState('calls');
  const metricKey=resolveDashboardMetric(requestedMetric,access);
  if(status==='ready'&&requestedMetric!==metricKey)setRequestedMetric(metricKey);
  const metricOptions=allowedDashboardMetrics(access);
  const chartMetric=METRICS.find(metric=>metric.key===metricKey);
  const filterRef=useRef(null);
  const period=status==='ready'?dashboardPeriod(data.daily,days,endDate):null;
  const reportEnd=period?new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(period.current.at(-1).date+'T00:00:00Z')):'';
  const canView=module=>!!access[module]?.view;
  const welcome=dashboardWelcome(userName,data.role);
  return <div className="db-root mx-auto w-full max-w-[1500px]" aria-busy={refreshing||status==='loading'}>
    <header className="db-header">
      <div className="db-welcome">
        <p className="db-workspace-label">{welcome.roleLabel}</p>
        <h1 tabIndex={-1}>{welcome.heading}</h1>
        <p className="db-welcome-description">{welcome.description}</p>
      </div>
      <div className="db-header-actions">
        <div className="db-header-controls">
          {status==='ready'&&<QuickActions access={access} onAction={action=>onNavigate({module:action.module,intent:action.id})}/>}
          <button type="button" className="db-refresh" onClick={refreshing?undefined:onRefresh} aria-busy={refreshing} aria-disabled={refreshing}>
            {refreshedAt&&!refreshing?<Check size={16} aria-hidden="true" className="db-refresh-confirm"/>:<RefreshCw size={16} aria-hidden="true" className={refreshing?'db-spinning':''}/>}
            <span className="db-refresh-label">{refreshing?'Refreshing…':'Refresh'}</span>
          </button>
        </div>
        {refreshedAt&&<p className="db-refresh-time" role="status">Last refreshed <time dateTime={refreshedAt}>{activityTime.format(new Date(refreshedAt))}</time></p>}
      </div>
    </header>
    {status==='loading'?<Skeleton/>:status==='error'?<div className="db-panel db-error" role="alert"><AlertCircle size={28}/><h2>Dashboard unavailable</h2><p>{errorMessage||'We could not load the dashboard. Try refreshing.'}</p><button type="button" className="db-refresh" onClick={onRefresh}>Try again</button></div>:<>
      <Attention data={data} onDeadlines={()=>{setUrgentOnly(true);opportunitiesHeading.current?.focus();}} onFilter={next=>{setFilter(next);const target=Array.from(filterRef.current?.querySelectorAll('button')||[]).find(button=>button.textContent===next);target?.focus();}}/>
      <div className="db-report-toolbar">
        <div><h2>Reporting period</h2><p>Applies to KPIs and performance overview{endDate?' · '+period.current[0].date+' to '+endDate:''}</p></div>
        <div className="db-report-controls"><SelectionControl options={PERIODS} value={endDate?null:days} onChange={next=>setRange({days:next,endDate:undefined})} label="Activity date range" className="db-period" format={day=>day+'D'}/><CustomRange daily={data.daily} period={period} onApply={setRange}/></div>
      </div>
      <div className="db-kpi-grid">{METRICS.map(definition=><MetricCard key={definition.key} definition={definition} days={days} group={period.group} rangeKey={rangeKey} metric={canView(DASHBOARD_METRIC_MODULES[definition.key])?period.metrics[definition.key]:null} onInspect={()=>onNavigate({module:DASHBOARD_METRIC_MODULES[definition.key],metric:definition.key,range})}/>)}</div>
      {data.role==='bde'&&canView('CONTACTS')&&<DailyCallTarget count={data.daily.at(-1).calls} target={target} onChange={onTargetChange} live={live}/>}

      <div className="db-grid">
        <Panel title="Performance overview" className="db-performance-panel" description={chartMetric?chartMetric.label+' · '+days+' days ending '+reportEnd:'Selected reporting period'} action={chartMetric&&<select className="db-performance-select" aria-label="Performance metric" value={metricKey} onChange={event=>setRequestedMetric(event.target.value)}>{METRICS.filter(metric=>metricOptions.includes(metric.key)).map(metric=><option key={metric.key} value={metric.key}>{metric.label}</option>)}</select>}>{chartMetric?<OutreachChart metricLabel={chartMetric.label} unit={chartMetric.unit} series={period.seriesByMetric[metricKey]} days={days} rangeKey={rangeKey+':'+metricKey} group={period.group}/>:<Unavailable/>}</Panel>
        <Panel title="Opportunity pipeline" description="Current snapshot · All open opportunities by stage">{data.pipeline===null?<Unavailable/>:<PipelineChart pipeline={data.pipeline} selected={validStage} onSelect={setSelected}/>}</Panel>
        </div><div className="db-work-grid"><div className="db-main-stack"><WorkQueue tasks={data.tasks} filter={filter} setFilter={setFilter} limit={limit} setLimit={setLimit} onOpenModule={()=>onNavigate({module:'TASKS'})} onComplete={onComplete} onUndo={onUndo} filterRef={filterRef} editable={access.TASKS.edit} live={live} onInspect={task=>onNavigate({module:'TASKS',id:task.id})}/>
        <Opportunities items={canViewOpportunities?data.opportunities:null} selected={validStage} urgentOnly={urgentOnly&&canViewOpportunities} onUrgentChange={setUrgentOnly} onClear={()=>{setSelected(null);setUrgentOnly(false);}} headingRef={opportunitiesHeading} onOpenModule={()=>onNavigate({module:'OPPORTUNITIES'})} onInspect={opportunity=>onNavigate({module:'OPPORTUNITIES',id:opportunity.id})}/>
        </div><div className="db-side-stack">
        <RecentActivity items={data.activity} onInspect={item=>onNavigate({module:item.type==='task'?'TASKS':item.type==='opportunity'?'OPPORTUNITIES':'CONTACTS',id:item.recordId,event:item})}/>
      </div></div>
    </>}
    <span role="status" className="sr-only">{refreshing?'Refreshing dashboard':filter==='Completed'?'Showing completed tasks':''}</span>
  </div>;
}
