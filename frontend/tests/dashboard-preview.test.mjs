import test from "node:test";
import assert from "node:assert/strict";
import { makeDashboardFixture } from "../src/dev/dashboardPreviewFixtures.js";
import { dashboardPeriod, filterDashboardTasks, completeDashboardTask, undoDashboardTask, smoothLine, sparklinePoints, dashboardWelcome } from "../src/components/dashboard/dashboardModel.js";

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
