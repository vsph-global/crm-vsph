import {test} from "node:test";
import assert from "node:assert/strict";
import {projectLabel,projectDateLabel,visibleProjectSelection} from "../src/components/project/projectListUtils.mjs";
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
