import { useRef, useState } from 'react';
import { Phone, Presentation, ListChecks, Briefcase, ArrowUpRight, ArrowDownRight, RefreshCw, Check, Clock, AlertCircle, UserPlus, ChevronRight } from 'lucide-react';
import { OutreachChart, PipelineChart } from './DashboardCharts.jsx';
import { STAGES } from './dashboardStages.js';
import { dashboardPeriod, filterDashboardTasks } from './dashboardModel.js';
import './dashboard.css';

const METRICS=[
  {key:'calls',label:'Calls logged',icon:Phone,tone:'blue'},
  {key:'pitches',label:'Pitches completed',icon:Presentation,tone:'teal'},
  {key:'completed',label:'Tasks completed',icon:ListChecks,tone:'green'},
  {key:'created',label:'Opportunities created',icon:Briefcase,tone:'amber'},
];
const ACTIVITY={call:Phone,opportunity:Briefcase,task:ListChecks,contact:UserPlus};
const number=n=>n.toLocaleString('en-IN');
const PERIODS=[7,30,90];
const FILTERS=['All','Overdue','High priority','Completed'];
function SelectionControl({options,value,onChange,label,className,format=String,controlRef}) {
  return <div ref={controlRef} className={'db-selection '+className} role="group" aria-label={label} style={{'--db-options':options.length,'--db-selected':options.indexOf(value)}}>
    <span className="db-selection-indicator" aria-hidden="true"/>
    {options.map(option=><button key={option} type="button" aria-pressed={option===value} onClick={()=>onChange(option)}>{format(option)}</button>)}
  </div>;
}
function TaskCheck({task,onToggle}) {
  return <button type="button" role="checkbox" aria-checked={task.done} aria-label={'Complete task: '+task.title} title={task.done?'Undo completion':'Mark complete'} className="db-check" onClick={()=>onToggle(task)}>
    <span className="db-check-box" aria-hidden="true"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path pathLength="1" d="m5 12 4 4L19 6"/></svg></span>
  </button>;
}
function Panel({title,description,action,children,className=''}) {
  return <section className={'db-panel '+className}><header className="db-panel-heading"><div><h2>{title}</h2>{description&&<p>{description}</p>}</div>{action}</header>{children}</section>;
}
function Unavailable(){return <div className="db-empty"><AlertCircle size={19}/><p>Access restricted for this module.</p></div>}
function MetricCard({metric,definition}) {
  const Icon=definition.icon;
  const change=metric?.prior?((metric.value-metric.prior)/metric.prior*100):null;
  const Trend=change>=0?ArrowUpRight:ArrowDownRight;
  return <div className={'db-panel db-kpi db-tone-'+definition.tone}><div className="db-kpi-top"><span>{definition.label}</span><span className="db-kpi-icon"><Icon size={19} strokeWidth={1.8}/></span></div><strong className="db-kpi-value">{metric?number(metric.value):'—'}</strong><div className="db-kpi-bottom">{change===null?<span className="db-muted">{metric?'No prior baseline':'Access restricted'}</span>:<><span className={'db-trend '+(change<0?'db-negative':change>0?'db-positive':'')}>{change!==0&&<Trend size={13} aria-hidden="true"/>}{change>0?'+':''}{change.toFixed(1)}%</span><span className="db-muted">vs. previous period</span></>}</div></div>;
}
function WorkQueue({tasks,filter,setFilter,onComplete,onUndo,filterRef}) {
  const visible=tasks&&filterDashboardTasks(tasks,filter);
  const [announcement,setAnnouncement]=useState('');
  function toggle(task){
    // A filtered row can leave the DOM immediately; move keyboard focus to the selected filter first.
    if(filter!=='All')filterRef.current?.querySelector('button[aria-pressed="true"]')?.focus();
    if(task.done){onUndo(task.id);setAnnouncement('Completion undone: '+task.title);}
    else{onComplete(task.id);setAnnouncement('Task completed: '+task.title);}
  }
  return <Panel title="Today's work queue" description="Follow-ups and tasks requiring action" action={tasks&&<span className="db-count">{tasks.filter(t=>!t.done).length} open</span>}>
    {tasks===null?<Unavailable/>:<>
      <SelectionControl options={FILTERS} value={filter} onChange={setFilter} label="Task filter" className="db-filters" controlRef={filterRef}/>
      <span className="sr-only" role="status">{announcement}</span>
      {visible.length===0?<div className="db-empty db-queue-empty"><Check size={22} aria-hidden="true"/><p>No tasks in this view.</p>{filter!=='All'&&<button type="button" className="db-text-button" onClick={()=>{setFilter('All');filterRef.current?.querySelector('button')?.focus();}}>Show all tasks</button>}</div>:
        <ul className="db-task-list">{visible.map(task=><li className="db-task-row" data-completed={task.done} key={task.id}>
          <TaskCheck task={task} onToggle={toggle}/>
          <div className="db-task-name"><strong>{task.title}</strong><span>{task.account}</span></div>
          <span className={'db-due '+(task.overdue&&!task.done?'db-overdue':'')}>{task.due}</span>
          <span className={'db-priority '+(task.done?'db-done':task.priority==='High'?'db-high':'')}>{task.done?'Completed':task.priority}</span>
        </li>)}</ul>}
    </>}
  </Panel>;
}
function Attention({data,onFilter}) {
  const overdue=data.tasks?.filter(t=>!t.done&&t.overdue).length;
  const high=data.tasks?.filter(t=>!t.done&&t.priority==='High').length;
  const urgent=data.opportunities?.filter(o=>o.urgent).length;
  return <Panel title="Needs attention" description="Priorities you should not miss">
    {data.tasks===null&&data.opportunities===null?<Unavailable/>:<div className="db-attention">{data.tasks!==null&&[[overdue,'Overdue tasks','Resolve outstanding follow-ups','Overdue'],[high,'High-priority tasks','Review your urgent workload','High priority']].map(([count,title,detail,filter])=><button type="button" key={title} className="db-attention-row" onClick={()=>onFilter(filter)}><span className={'db-alert-icon '+(count?'db-alert-active':'')}><Clock size={17}/></span><span><strong>{title}</strong><small>{detail}</small></span><b>{count}</b><ChevronRight size={15}/></button>)}{data.opportunities!==null&&<div className="db-attention-row"><span className="db-alert-icon"><Briefcase size={17}/></span><span><strong>Upcoming deadlines</strong><small>Opportunities closing soon</small></span><b>{urgent}</b></div>}</div>}
  </Panel>;
}
function Opportunities({items,selected,onSelect}) {
  const visible=items?.filter(o=>!selected||o.stage===selected);
  return <Panel title="Upcoming opportunities" description={selected?(STAGES[selected]?.label||selected)+' · selected pipeline stage':'Open opportunities by expected close date'} action={selected&&<button type="button" className="db-text-button" onClick={()=>onSelect(null)}>Clear filter</button>}>
    {items===null?<Unavailable/>:!visible.length?<div className="db-empty">No upcoming opportunities in this view.</div>:<div className="db-list">{visible.map(o=><div className="db-opportunity-row" key={o.id}><div><strong>{o.title}</strong><span>{o.account}</span></div><span className="db-stage"><i style={{background:STAGES[o.stage]?.color||'#64748B'}}/>{STAGES[o.stage]?.label||o.stage}</span><span className="db-due">{o.close}</span></div>)}</div>}
  </Panel>;
}
function RecentActivity({items}) {
  return <Panel title="Recent activity" description="Latest recorded CRM events">{items.length===0?<div className="db-empty">No recent activity.</div>:<div className="db-list">{items.slice(0,5).map(item=>{const Icon=ACTIVITY[item.type]||ListChecks;return <div className="db-activity-row" data-new={item.id.startsWith("completed-")} key={item.id}><span className="db-activity-icon"><Icon size={16}/></span><div><strong>{item.title}</strong><span>{item.detail}</span></div><time>{item.time}</time></div>})}</div>}</Panel>;
}
function Skeleton(){return <><div className="db-kpi-grid">{METRICS.map(m=><div key={m.key} className="db-panel db-skeleton db-skeleton-kpi"/>)}</div><div className="db-grid">{['chart','pipeline','tasks','alerts','opps','activity'].map(key=><div key={key} className={'db-panel db-skeleton db-skeleton-'+key}/>)}</div><p className="sr-only" role="status">Loading dashboard</p></>}
export default function DashboardView({data,status='ready',refreshing=false,onRefresh,onComplete,onUndo}) {
  const [days,setDays]=useState(7);
  const [filter,setFilter]=useState('All');
  const [selected,setSelected]=useState(null);
  const filterRef=useRef(null);
  const period=dashboardPeriod(data.daily,days);
  return <div className="db-root mx-auto w-full max-w-[1500px]" aria-busy={refreshing||status==='loading'}>
    <header className="db-header"><div><h1>{data.role==='admin'?'Team dashboard':'Sales dashboard'}</h1><p>{data.role==='admin'?'Organization activity and commercial priorities':'Your outreach, pipeline and daily priorities'}</p></div><div className="db-header-controls"><SelectionControl options={PERIODS} value={days} onChange={setDays} label="Activity date range" className="db-period" format={day=>day+'D'}/><button type="button" className="db-refresh" onClick={onRefresh} aria-busy={refreshing} aria-disabled={refreshing}><RefreshCw size={16} aria-hidden="true" className={refreshing?'db-spinning':''}/><span className="db-refresh-label">{refreshing?'Refreshing…':'Refresh'}</span></button></div></header>
    <div className="db-context"><span>{data.asOf}</span><span>{data.role==='admin'?'Organization scope':'Personal scope'}</span></div>
    {status==='loading'?<Skeleton/>:status==='error'?<div className="db-panel db-error" role="alert"><AlertCircle size={28}/><h2>Dashboard unavailable</h2><p>We could not load the dashboard. Try refreshing.</p><button type="button" className="db-refresh" onClick={onRefresh}>Try again</button></div>:<>
      <div className="db-kpi-grid">{METRICS.map(definition=><MetricCard key={definition.key} definition={definition} metric={data.restricted&&['completed','created'].includes(definition.key)?null:period.metrics[definition.key]}/>)}</div>
      <div className="db-grid">
        <Panel title="Outreach activity" description={'Calls logged · trailing '+days+' days'}><OutreachChart key={days} series={period.series} days={days}/></Panel>
        <Panel title="Opportunity pipeline" description="Current open opportunities by stage">{data.pipeline===null?<Unavailable/>:<PipelineChart pipeline={data.pipeline} selected={selected} onSelect={setSelected}/>}</Panel>
        <WorkQueue tasks={data.tasks} filter={filter} setFilter={setFilter} onComplete={onComplete} onUndo={onUndo} filterRef={filterRef}/>
        <Attention data={data} onFilter={next=>{setFilter(next);const target=Array.from(filterRef.current?.querySelectorAll('button')||[]).find(button=>button.textContent===next);target?.focus();}}/>
        <Opportunities items={data.opportunities} selected={selected} onSelect={setSelected}/>
        <RecentActivity items={data.activity}/>
      </div>
    </>}
    <span role="status" className="sr-only">{refreshing?'Refreshing dashboard':filter==='Completed'?'Showing completed tasks':''}</span>
  </div>;
}
