import test from "node:test";
import assert from "node:assert/strict";
import { makeDashboardFixture } from "../src/dev/dashboardPreviewFixtures.js";
import { applyPreviewAction } from "../src/dev/dashboardPreviewActions.js";
import { dashboardPeriod, allowedDashboardMetrics, resolveDashboardMetric, filterDashboardTasks, prioritizeDashboardTasks, dashboardTaskWindow, dashboardOpportunityPreview, dashboardUrgentSummary, completeDashboardTask, undoDashboardTask, smoothLine, sparklinePoints, dashboardWelcome, validateDashboardRange, dashboardAccess, allowedDashboardActions, dashboardTarget } from "../src/components/dashboard/dashboardModel.js";

test("each period reconciles plotted totals and previous period",()=>{
  for(const role of ["bde","admin"])for(const days of [7,30,90]){
    const data=makeDashboardFixture(role);
    const {metrics,series}=dashboardPeriod(data.daily,days);
    assert.equal(series.reduce((sum,r)=>sum+r.current,0),metrics.calls.value);
    assert.equal(series.reduce((sum,r)=>sum+r.prior,0),metrics.calls.prior);
    assert.equal(data.daily.length,180);
  }
  assert.throws(()=>dashboardPeriod([],8),RangeError);
});
test("empty and restricted data are distinct",()=>{
  const empty=makeDashboardFixture("bde","empty");
  assert.equal(dashboardPeriod(empty.daily,90).metrics.calls.value,0);
  assert.deepEqual(empty.pipeline,[]);
  assert.equal(makeDashboardFixture("bde","restricted").pipeline,null);
});
test("task completion is immutable, idempotent and updates related metrics",()=>{
  const data=makeDashboardFixture();
  const next=completeDashboardTask(data,"task-1");
  assert.equal(filterDashboardTasks(data.tasks,"Overdue").length,1);
  assert.equal(filterDashboardTasks(next.tasks,"Overdue").length,0);
  assert.equal(filterDashboardTasks(next.tasks,"Completed").length,1);
  assert.equal(dashboardPeriod(next.daily,7).metrics.completed.value,dashboardPeriod(data.daily,7).metrics.completed.value+1);
  assert.equal(completeDashboardTask(next,"task-1"),next);
  assert.equal(next.activity[0].type,"task");
});

test("all tasks retain completed rows; undo restores the exact synthetic state",()=>{
  const original=makeDashboardFixture();
  const completed=completeDashboardTask(original,"task-1");
  assert.equal(filterDashboardTasks(completed.tasks,"All").length,original.tasks.length);
  assert.equal(filterDashboardTasks(completed.tasks,"All")[0].done,true);
  assert.equal(filterDashboardTasks(completed.tasks,"Overdue").length,0);
  const undone=undoDashboardTask(completed,"task-1");
  assert.deepEqual(undone,original);
  assert.equal(undoDashboardTask(undone,"task-1"),undone);
  assert.deepEqual(undoDashboardTask(completeDashboardTask(undone,"task-1"),"task-1"),original);
});

test("KPI trends reconcile every metric and period; chart geometry is bounded",()=>{
  for(const role of ["bde","admin"])for(const days of [7,30,90]){
    const {metrics,series}=dashboardPeriod(makeDashboardFixture(role).daily,days);
    for(const metric of Object.values(metrics)){
      assert.equal(metric.trend.length,series.length);
      assert.equal(metric.trend.reduce((a,b)=>a+b,0),metric.value);
      assert.ok(sparklinePoints(metric.trend).every(([x,y])=>x>=2&&x<=98&&y>=3&&y<=29));
    }
  }
  assert.equal(smoothLine([[0,4],[10,2]]),"M0 4 C5 4 5 2 10 2");
  assert.equal(smoothLine([]),"");
});
test("completion records supplied synthetic timestamp and undo removes it",()=>{
  const original=makeDashboardFixture();
  const stamp="2026-11-30T05:31:20Z";
  const next=completeDashboardTask(original,"task-1",stamp);
  assert.equal(next.activity[0].occurredAt,stamp);
  assert.deepEqual(undoDashboardTask(next,"task-1"),original);
});

test("welcome copy uses the supplied identity and role, with a safe missing-name fallback",()=>{
  assert.deepEqual(dashboardWelcome("Arjun Mehta","bde"),{
    roleLabel:"Business development",
    heading:"Welcome back, Arjun",
    description:"Here’s what needs your attention today.",
  });
  assert.deepEqual(dashboardWelcome("Maya Rao","admin"),{
    roleLabel:"Organization overview",
    heading:"Welcome back, Maya",
    description:"Here’s what needs your team’s attention today.",
  });
  assert.equal(dashboardWelcome("  María   José  ","bde").heading,"Welcome back, María");
  for(const name of [null,undefined,"","   ",42])assert.equal(dashboardWelcome(name,"bde").heading,"Welcome back");
});

test("custom range uses matching previous dates and rejects unsupported history",()=>{
  const data=makeDashboardFixture();
  const {daily}=data;
  const range=validateDashboardRange(daily,daily[150].date,daily[163].date);
  assert.deepEqual(range,{days:14,endDate:daily[163].date});
  const result=dashboardPeriod(daily,range.days,range.endDate);
  assert.equal(result.current.length,14);assert.equal(result.previous.length,14);
  assert.equal(result.current[0].date,daily[150].date);
  assert.equal(result.previous.at(-1).date,daily[149].date);
  for(const metric of Object.values(result.metrics))assert.equal(metric.trend.reduce((a,b)=>a+b,0),metric.value);
  assert.ok(validateDashboardRange(daily,daily[0].date,daily[1].date).error);
  assert.ok(validateDashboardRange(daily,daily[70].date,daily[170].date).error);
  assert.ok(validateDashboardRange(daily,"invalid",daily.at(-1).date).error);
  assert.equal(dashboardPeriod(daily,1,daily.at(-1).date).series.length,1);
});
test("dashboard permissions require view and action; target is opt-in and bounded",()=>{
  const access=dashboardAccess(module=>module==="CONTACTS",()=>true,()=>true);
  assert.equal(access.TASKS.edit,false);
  assert.equal(access.OPPORTUNITIES.create,false);
  assert.deepEqual(allowedDashboardActions(access).map(a=>a.id),["call","contact"]);
  assert.equal(allowedDashboardActions(dashboardAccess(()=>true,()=>false,()=>false)).length,0);
  for(const value of ["","0","-1","1.5","10001","abc"])assert.equal(dashboardTarget(value),null);
  assert.equal(dashboardTarget("25"),25);
});
test("preview writes are permission gated, immutable and update appropriate counters",()=>{
  const data=makeDashboardFixture(),access=dashboardAccess(()=>true,()=>true,()=>true);
  const denied=dashboardAccess(()=>true,()=>false,()=>false);
  const stamp=data.activityClock;
  assert.ok(applyPreviewAction(data,denied,"task",{title:"New"},"test",stamp).error);
  const call=applyPreviewAction(data,access,"call",{title:"Check in",contactId:"contact-1"},"test-call",stamp);
  assert.equal(call.data.daily.at(-1).calls,data.daily.at(-1).calls+1);
  assert.equal(call.recordId,"contact-1");
  assert.equal(data.activity.length,4);
  const task=applyPreviewAction(data,access,"task",{title:"New task"},"test-task",stamp);
  assert.equal(task.data.tasks.length,data.tasks.length+1);
  const contact=applyPreviewAction(data,access,"contact",{firstName:"A",lastName:"B"},"test-contact",stamp);
  assert.equal(contact.data.contacts.length,data.contacts.length+1);
  const opp=applyPreviewAction(data,access,"opportunity",{title:"New opportunity",close:"2026-12-02"},"test-opp",stamp);
  assert.equal(opp.data.daily.at(-1).created,data.daily.at(-1).created+1);
  assert.equal(opp.data.pipeline[0].count,data.pipeline[0].count+1);
  assert.ok(applyPreviewAction(data,access,"opportunity",{title:"Bad",close:"2026-02-30"},"test",stamp).error);
});

test("every selectable metric reconciles grouped current and previous totals, including custom periods",()=>{
  for(const role of ["bde","admin"])for(const scenario of ["populated","empty"]){
    const {daily}=makeDashboardFixture(role,scenario);
    for(const [days,endDate] of [[7,undefined],[30,undefined],[90,undefined],[1,daily[150].date],[14,daily[163].date]]){
      const period=dashboardPeriod(daily,days,endDate);
      for(const key of ["calls","pitches","completed","created"]){
        const rows=period.seriesByMetric[key];
        assert.equal(rows.reduce((sum,r)=>sum+r.current,0),period.metrics[key].value);
        assert.equal(rows.reduce((sum,r)=>sum+r.prior,0),period.metrics[key].prior);
        assert.deepEqual(rows.map(r=>r.current),period.metrics[key].trend);
        assert.equal(rows.length,Math.ceil(days/period.group));
        assert.equal(rows[0].start,period.current[0].date);
        assert.equal(rows.at(-1).end,period.current.at(-1).date);
        for(const [i,row] of rows.entries()){
          assert.equal(row.current,period.current.slice(i*period.group,(i+1)*period.group).reduce((sum,r)=>sum+r[key],0));
          assert.equal(row.prior,period.previous.slice(i*period.group,(i+1)*period.group).reduce((sum,r)=>sum+r[key],0));
        }
      }
      assert.deepEqual(period.series,period.seriesByMetric.calls);
    }
  }
});
test("performance metric selection falls back deterministically and never selects a restricted metric",()=>{
  const access=dashboardAccess(module=>module==="OPPORTUNITIES",()=>false,()=>false);
  assert.deepEqual(allowedDashboardMetrics(access),["pitches","created"]);
  assert.equal(resolveDashboardMetric("calls",access),"pitches");
  assert.equal(resolveDashboardMetric("created",access),"created");
  assert.equal(resolveDashboardMetric("unknown",access),"pitches");
  assert.equal(resolveDashboardMetric("completed",dashboardAccess(()=>false,()=>false,()=>false)),null);
  assert.equal(resolveDashboardMetric("calls",dashboardAccess(()=>true,()=>false,()=>false)),"calls");
});

test("current work priority is stable, immutable, and does not parse display dates",()=>{
  const tasks=makeDashboardFixture("bde","large-queue").tasks;
  const original=structuredClone(tasks);
  const order=prioritizeDashboardTasks(tasks);
  const bucket=t=>t.done?3:t.overdue?0:t.priority==="High"?1:2;
  assert.deepEqual(order.map(bucket),order.map(bucket).sort((a,b)=>a-b));
  for(let b=0;b<4;b++)assert.deepEqual(order.filter(t=>bucket(t)===b),tasks.filter(t=>bucket(t)===b));
  assert.deepEqual(tasks,original);
  assert.ok(order.some(t=>t.priority==="High"&&t.due==="No due date"));
  assert.ok(order.some(t=>t.priority==="High"&&t.due==="Tomorrow"));
});
test("queue window bounds visible rows after filtering and preserves exact counts",()=>{
  const tasks=makeDashboardFixture("bde","large-queue").tasks;
  for(const filter of ["All","Overdue","High priority","Completed"]){
    const expected=prioritizeDashboardTasks(filterDashboardTasks(tasks,filter));
    const first=dashboardTaskWindow(tasks,filter,5);
    assert.deepEqual(first.rows,expected.slice(0,5));
    assert.equal(first.total,expected.length);
    assert.equal(dashboardTaskWindow(tasks,filter,Infinity).rows.length,expected.length);
  }
  assert.deepEqual(dashboardTaskWindow([],"All",5),{rows:[],total:0});
  assert.equal(dashboardTaskWindow(null,"All",5),null);
});

test("opportunity preview takes the earliest five before composing stage and urgency filters",()=>{
  const data=makeDashboardFixture("bde","pipeline-deadlines");
  const rows=data.opportunities;
  const result=dashboardOpportunityPreview(rows);
  assert.equal(result.total,5);
  assert.equal(result.rows.length,5);
  assert.ok(result.rows.every(row=>row.urgent));
  assert.equal(dashboardOpportunityPreview(rows,"UNASSIGNED",true).rows.length,0);
  assert.equal(dashboardOpportunityPreview(rows,"PITCH_DONE",true).rows.length,2);
  assert.deepEqual(dashboardOpportunityPreview([...rows,{id:"later",stage:"UNASSIGNED",closeDate:"2026-12-20",urgent:false}],"UNASSIGNED").rows,[]);
  assert.deepEqual(dashboardUrgentSummary(rows,data.urgentCount),{count:7,exact:true});
  assert.deepEqual(dashboardUrgentSummary(rows,null),{count:5,exact:false});
  assert.equal(dashboardUrgentSummary(null,7),null);
  assert.equal(dashboardOpportunityPreview(null),null);
  assert.deepEqual(dashboardOpportunityPreview([]),{rows:[],total:0});
});
test("synthetic opportunity creation updates exact urgency without changing the preview limit",()=>{
  const data=makeDashboardFixture("bde","pipeline-deadlines");
  const next=applyPreviewAction(data,dashboardAccess(()=>true,()=>true,()=>true),"opportunity",{title:"New closing opportunity",close:"2026-11-30"},"new-opp",data.activityClock).data;
  assert.equal(next.urgentCount,8);
  assert.equal(data.urgentCount,7);
  assert.equal(dashboardOpportunityPreview(next.opportunities).rows.length,5);
  assert.equal(dashboardOpportunityPreview(next.opportunities).rows[0].id,"new-opp");
  assert.equal(next.pipeline.reduce((sum,row)=>sum+row.count,0),data.pipeline.reduce((sum,row)=>sum+row.count,0)+1);
});
