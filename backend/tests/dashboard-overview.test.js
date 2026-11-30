import test from "node:test";
import assert from "node:assert/strict";
import { overviewWindow, overviewScope, fillMetric, validTarget, loadDashboardOverview } from "../src/lib/dashboardOverview.js";

const employee={id:"employee",tenantFk:"tenant",role:"SALES",modules:null};
test("IST history is inclusive, contiguous and uses exclusive next midnight",()=>{
  const w=overviewWindow(new Date("2026-11-30T18:30:00Z"));
  assert.equal(w.today,"2026-12-01");
  assert.equal(w.daily.length,180);
  assert.equal(w.daily.at(-1).date,"2026-12-01");
  assert.equal(w.start.toISOString(),"2026-06-04T18:30:00.000Z");
  assert.equal(w.end.toISOString(),"2026-12-01T18:30:00.000Z");
  assert.equal(new Set(w.daily.map(row=>row.date)).size,180);
});
test("scope rejects missing tenant and platform role, requires VIEW and action grants",()=>{
  assert.equal(overviewScope({...employee,tenantFk:null}),null);
  assert.equal(overviewScope({...employee,role:"SUPER_ADMIN"}),null);
  const scope=overviewScope({...employee,modules:["CONTACTS","TASKS"],moduleActions:{CONTACTS:["VIEW"],TASKS:["EDIT"]}});
  assert.equal(scope.owner,employee.id);
  assert.deepEqual(scope.access.CONTACTS,{view:true,create:false,edit:false});
  assert.deepEqual(scope.access.TASKS,{view:false,create:false,edit:false});
  assert.equal(overviewScope({...employee,role:"ADMIN"}).owner,null);
});
test("daily aggregate fills zero for permitted days only, rejects malformed counts",()=>{
  const {daily}=overviewWindow(new Date("2026-11-30T08:00:00Z"));
  fillMetric(daily,"calls",[{day:"2026-11-30",total:3n}]);
  fillMetric(daily,"pitches",null);
  assert.equal(daily.at(-1).calls,3);
  assert.equal(daily[0].calls,0);
  assert.equal(daily.at(-1).pitches,null);
  assert.throws(()=>fillMetric(daily,"calls",[{day:"invalid",total:2}]));
  assert.throws(()=>fillMetric(daily,"calls",[{day:"2026-11-30",total:-1}]));
});
test("target validation rejects coercion and out-of-range values",()=>{
  for(const value of [0,10001,1.5,"10",undefined,{},true])assert.equal(validTarget(value),false);
  for(const value of [null,1,10000])assert.equal(validTarget(value),true);
});
test("restricted overview executes no forbidden queries and returns null rather than zero",async()=>{
  const db=new Proxy({}, {get(){throw new Error("Forbidden database query");}});
  const result=await loadDashboardOverview(db,{...employee,modules:[],moduleActions:{}},new Date("2026-11-30T08:00:00Z"));
  assert.equal(result.tasks,null);assert.equal(result.pipeline,null);
  assert.equal(result.opportunities,null);assert.deepEqual(result.activity,[]);
  assert.ok(result.daily.every(row=>row.calls===null&&row.completed===null&&row.created===null&&row.pitches===null));
});
test("parameterized aggregates are tenant scoped and employee-owned",async()=>{
  const queries=[],finds=[];
  const empty=async args=>{finds.push(args);return [];};
  const db={$queryRaw:async(strings,...values)=>{queries.push({sql:strings.join("?"),values});return [];},task:{findMany:empty},opportunity:{findMany:empty,groupBy:empty,count:async()=>0},call:{findMany:empty},contact:{findMany:empty},dashboard_preference:{findUnique:async()=>null}};
  const result=await loadDashboardOverview(db,employee,new Date("2026-11-30T08:00:00Z"));
  assert.equal(queries.length,4);
  for(const query of queries){assert.ok(query.sql.includes("tenant_fk=?"));assert.deepEqual(query.values.slice(0,3),["tenant","employee","employee"]);}
  for(const query of finds)assert.equal(query.where.tenant_fk,"tenant");
  assert.equal(result.daily.at(-1).calls,0);
  assert.equal(result.role,"bde");
});
