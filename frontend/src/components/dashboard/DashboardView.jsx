import { useState } from 'react';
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
function Panel({title,description,action,children,className=''}) {
  return <section className={'db-panel '+className}><header className="db-panel-heading"><div><h2>{title}</h2>{description&&<p>{description}</p>}</div>{action}</header>{children}</section>;
}
function Unavailable(){return <div className="db-empty"><AlertCircle size={19}/><p>Access restricted for this module.</p></div>}
function MetricCard({metric,definition}) {
  const Icon=definition.icon;
  const change=metric?.prior?((metric.value-metric.prior)/metric.prior*100):null;
  const Trend=change>=0?ArrowUpRight:ArrowDownRight;
  return <div className={'db-panel db-kpi db-tone-'+definition.tone}><div className="db-kpi-top"><span>{definition.label}</span><span className="db-kpi-icon"><Icon size={19} strokeWidth={1.8}/></span></div><strong className="db-kpi-value">{metric?number(metric.value):'—'}</strong><div className="db-kpi-bottom">{change===null?<span className="db-muted">{metric?'No prior baseline':'Access restricted'}</span>:<><span className={'db-trend '+(change<0?'db-negative':change>0?'db-positive':'')}><Trend size={13}/>{change>0?'+':''}{change.toFixed(1)}%</span><span className="db-muted">vs. previous period</span></>}</div></div>;
}
function WorkQueue({tasks,filter,setFilter,onComplete}) {
  const visible=tasks&&filterDashboardTasks(tasks,filter);
  return <Panel title="Today's work queue" description="Follow-ups and tasks requiring action" action={tasks&&<span className="db-count">{tasks.filter(t=>!t.done).length} open</span>}>
    {tasks===null?<Unavailable/>:<><div className="db-filters" role="group" aria-label="Task filter">{['All','Overdue','High priority','Completed'].map(item=><button key={item} type="button" aria-pressed={item===filter} onClick={()=>setFilter(item)}>{item}</button>)}</div>
    {visible.length===0?<div className="db-empty"><Check size={22}/><p>No tasks in this view.</p></div>:<div className="db-task-list">{visible.map(task=><div className="db-task-row" key={task.id}><button type="button" className="db-check" aria-label={'Complete '+task.title} disabled={task.done} onClick={()=>onComplete(task.id)}>{task.done?<Check size={15}/>:<span/>}</button><div className="db-task-name"><strong>{task.title}</strong><span>{task.account}</span></div><span className={'db-due '+(task.overdue&&!task.done?'db-overdue':'')}>{task.due}</span><span className={'db-priority '+(task.priority==='High'?'db-high':'')}>{task.done?'Completed':task.priority}</span></div>)}</div>}</>}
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
  return <Panel title="Recent activity" description="Latest recorded CRM events">{items.length===0?<div className="db-empty">No recent activity.</div>:<div className="db-list">{items.slice(0,5).map(item=>{const Icon=ACTIVITY[item.type]||ListChecks;return <div className="db-activity-row" key={item.id}><span className="db-activity-icon"><Icon size={16}/></span><div><strong>{item.title}</strong><span>{item.detail}</span></div><time>{item.time}</time></div>})}</div>}</Panel>;
}
function Skeleton(){return <><div className="db-kpi-grid">{METRICS.map(m=><div key={m.key} className="db-panel db-skeleton db-skeleton-kpi"/>)}</div><div className="db-grid">{['chart','pipeline','tasks','alerts','opps','activity'].map(key=><div key={key} className={'db-panel db-skeleton db-skeleton-'+key}/>)}</div><p className="sr-only" role="status">Loading dashboard</p></>}
export default function DashboardView({data,status='ready',refreshing=false,onRefresh,onComplete}) {
  const [days,setDays]=useState(7);
  const [filter,setFilter]=useState('All');
  const [selected,setSelected]=useState(null);
  const period=dashboardPeriod(data.daily,days);
  return <div className="db-root mx-auto w-full max-w-[1500px]" aria-busy={refreshing||status==='loading'}>
    <header className="db-header"><div><h1>{data.role==='admin'?'Team dashboard':'Sales dashboard'}</h1><p>{data.role==='admin'?'Organization activity and commercial priorities':'Your outreach, pipeline and daily priorities'}</p></div><div className="db-header-controls"><div className="db-period" role="group" aria-label="Activity date range">{[7,30,90].map(day=><button type="button" key={day} aria-pressed={days===day} onClick={()=>setDays(day)}>{day}D</button>)}</div><button type="button" className="db-refresh" onClick={onRefresh} disabled={refreshing}><RefreshCw size={16} className={refreshing?'db-spinning':''}/>{refreshing?'Refreshing…':'Refresh'}</button></div></header>
    <div className="db-context"><span>{data.asOf}</span><span>{data.role==='admin'?'Organization scope':'Personal scope'}</span></div>
    {status==='loading'?<Skeleton/>:status==='error'?<div className="db-panel db-error" role="alert"><AlertCircle size={28}/><h2>Dashboard unavailable</h2><p>We could not load the dashboard. Try refreshing.</p><button type="button" className="db-refresh" onClick={onRefresh}>Try again</button></div>:<>
      <div className="db-kpi-grid">{METRICS.map(definition=><MetricCard key={definition.key} definition={definition} metric={data.restricted&&['completed','created'].includes(definition.key)?null:period.metrics[definition.key]}/>)}</div>
      <div className="db-grid">
        <Panel title="Outreach activity" description={'Calls logged · trailing '+days+' days'}><OutreachChart key={days} series={period.series} days={days}/></Panel>
        <Panel title="Opportunity pipeline" description="Current open opportunities by stage">{data.pipeline===null?<Unavailable/>:<PipelineChart pipeline={data.pipeline} selected={selected} onSelect={setSelected}/>}</Panel>
        <WorkQueue tasks={data.tasks} filter={filter} setFilter={setFilter} onComplete={onComplete}/>
        <Attention data={data} onFilter={setFilter}/>
        <Opportunities items={data.opportunities} selected={selected} onSelect={setSelected}/>
        <RecentActivity items={data.activity}/>
      </div>
    </>}
    <span role="status" className="sr-only">{refreshing?'Refreshing dashboard':filter==='Completed'?'Showing completed tasks':''}</span>
  </div>;
}
