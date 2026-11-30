import {test} from "node:test";
import assert from "node:assert/strict";
import {projectLabel,projectDateLabel,visibleProjectSelection,projectsForExport,deleteProjectIds} from "../src/components/project/projectListUtils.mjs";
import {createProjectsPreviewStore} from "../src/dev/projectsPreviewFixtures.js";
test("labels preserve supported enums and distinguish unset",()=>{assert.equal(projectLabel("ACTIVE"),"Active");assert.equal(projectLabel("OUTBOUND"),"Outbound");assert.equal(projectLabel(null),"Not set");});
test("date labels are stable and invalid values are honest",()=>{assert.equal(projectDateLabel("2026-11-24T00:00:00.000Z"),"24 Nov 2026");assert.equal(projectDateLabel("invalid"),"Not set");});
test("selection intersects only visible ids",()=>{assert.deepEqual(visibleProjectSelection(["x","b","b"],[{project_id:"b"}]),["b"]);});
test("fixture pages, searches, recovers and fails closed",async()=>{const {request}=createProjectsPreviewStore({failFirst:true});await assert.rejects(request("GET","/api/projects"));assert.equal((await request("GET","/api/projects?page=2")).data.length,8);assert.equal((await request("GET","/api/projects?search=Atlas")).pagination.totalRecords,1);await assert.rejects(request("POST","/api/projects",{}));await assert.rejects(request("GET","https://example.invalid/api/projects"));});

test("project fixture filters the full dataset before paging and sorts deterministically",async()=>{
 const {request}=createProjectsPreviewStore();
 const query="/api/projects?type=INBOUND&status=ACTIVE&location=Mumbai&dateTo=2026-11-10&sort=date_asc&limit=1";
 const first=await request("GET",query),second=await request("GET",query+"&page=2");
 assert.equal(first.pagination.totalRecords,2);assert.equal(first.data[0].project_id,"preview-project-25");assert.equal(second.data[0].project_id,"preview-project-21");
 const unset=await request("GET","/api/projects?type=unset&status=unset");assert.equal(unset.pagination.totalRecords,1);assert.equal(unset.data[0].project_date,null);
});

test("export intersects page-local selection in displayed order",()=>{
 const rows=[{project_id:"a"},{project_id:"b"},{project_id:"c"}];
 assert.deepEqual(projectsForExport(rows,["c","outside","a","a"]),[rows[0],rows[2]]);
 assert.deepEqual(projectsForExport(rows,[]),rows);assert.equal(projectLabel("constructor"),"Not set");
});
test("only confirmed affected rows count as deleted; retry failures remain",async()=>{
 const result=await deleteProjectIds(["a","b","c","d","a"],async id=>{
  if(id==="b")throw Error("network");
  return {success:true,deletedCount:id==="a"?1:id==="c"?0:undefined};
 });assert.deepEqual(result,{deleted:["a"],failed:["b","c","d"]});
});
test("preview confirms actual affected count and fails once for retry",async()=>{
 const {request}=createProjectsPreviewStore({failDeleteId:"preview-project-2"});
 assert.equal((await request("POST","/api/projects/delete",{ids:["preview-project-1","preview-project-1","missing"]})).deletedCount,1);
 assert.equal((await request("POST","/api/projects/delete",{ids:["preview-project-1"]})).deletedCount,0);
 await assert.rejects(request("POST","/api/projects/delete",{ids:["preview-project-2"]}));
 assert.equal((await request("POST","/api/projects/delete",{ids:["preview-project-2"]})).deletedCount,1);
 await assert.rejects(createProjectsPreviewStore({relationshipAccess:"none"}).request("POST","/api/projects/delete",{ids:["preview-project-1"]}));
});
