import test from "node:test";
import assert from "node:assert/strict";
import { makeDashboardFixture } from "../src/dev/dashboardPreviewFixtures.js";
import { dashboardPeriod, filterDashboardTasks, completeDashboardTask } from "../src/components/dashboard/dashboardModel.js";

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
