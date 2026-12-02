import test from "node:test";
import assert from "node:assert/strict";
import { createContactPreviewStore, PREVIEW_SCENARIOS, PREVIEW_SESSION } from "../src/dev/contactPreviewFixtures.js";

const full=PREVIEW_SCENARIOS[0].id, sparse=PREVIEW_SCENARIOS[1].id, long=PREVIEW_SCENARIOS[2].id, reference=PREVIEW_SCENARIOS[3].id;
const make=()=>{const store=createContactPreviewStore({now:()=>"2026-11-24T12:00:00.000Z"});store.setDelay(0);return store;};

test("seeded scenarios expose production-shaped responses without credentials",async()=>{
  const s=make(), detail=await s.request("GET","/api/contacts/"+full);
  assert.equal(detail.data.contact_firstname,"Priya");
  assert.equal(detail.data.contact_owner.user_name,"Arjun Mehta");
  assert.equal(detail.data.opportunities.length,2);
  assert.equal((await s.request("GET","/api/calls?contact_id="+full)).length,2);
  assert.equal((await s.request("GET","/api/tasks?contact_id="+full)).data.length,2);
  assert.equal((await s.request("GET","/api/calls?contact_id="+sparse)).length,0);
  assert.equal((await s.request("GET","/api/contacts/"+sparse)).data.contact_professional_email,undefined);
  assert.equal((await s.request("GET","/api/calls?contact_id="+long)).length,8);
  const referenceContact=(await s.request("GET","/api/contacts/"+reference)).data;
  assert.equal(referenceContact.contact_code,"CON-000003");
  assert.equal(referenceContact.contact_call_status,"CONNECTED");
  assert.equal(referenceContact.contact_professional_email,"rakesh@example.com");
  assert.equal((await s.request("GET","/api/calls?contact_id="+reference)).length,0);
  assert.equal((await s.request("GET","/api/tasks?contact_id="+reference)).data.length,0);
  assert.equal(PREVIEW_SESSION.vsph_auth_token,undefined);
});
test("call and task writes persist only in the selected contact",async()=>{
  const s=make();
  const c=await s.request("POST","/api/calls",{call_contact_fk:full,call_subject:"Demo",call_description:"Mock notes"});
  assert.ok(c.call_id);
  assert.equal(c.call_created_at,"2026-11-24T12:00:00.000Z");
  const t=await s.request("POST","/api/tasks",{task_contact_fk:full,task_subject:"Follow up",task_priority:"HIGH"});
  assert.equal(t.success,true);
  assert.equal((await s.request("GET","/api/calls?contact_id="+full)).length,3);
  assert.equal((await s.request("GET","/api/tasks?contact_id="+full)).data.length,3);
  assert.equal((await s.request("GET","/api/tasks?contact_id="+sparse)).data.length,0);
});
test("editing and campaign assignment derive relationships, and reset restores seed",async()=>{
  const s=make();
  const options=await s.request("GET","/api/campaigns?limit=1&page=2");
  const campaign=options.data[0];
  assert.equal(options.pagination.totalRecords,2);
  assert.equal((await s.request("PUT","/api/contacts/"+full,{contact_firstname:"Edited",contact_campaign_fk:campaign.campaign_id})).success,true);
  assert.equal((await s.request("GET","/api/contacts/"+full)).data.contact_campaign.campaign_name,campaign.campaign_name);
  s.reset();s.setDelay(0);
  assert.equal((await s.request("GET","/api/contacts/"+full)).data.contact_firstname,"Priya");
});
test("creation, deletion, pagination, and search operate on the fixture",async()=>{
  const s=make(), result=await s.request("POST","/api/contacts",{contact_firstname:"Demo",contact_lastname:"Record"});
  assert.equal(result.success,true);
  assert.equal((await s.request("GET","/api/contacts?limit=2")).pagination.totalRecords,5);
  assert.equal((await s.request("GET","/api/search?q=Demo")).length,1);
  assert.equal((await s.request("DELETE","/api/contacts/"+result.data.contact_id)).success,true);
  assert.equal((await s.request("GET","/api/contacts/"+result.data.contact_id)).success,false);
});
test("one-shot failure rejects mutations without changing data",async()=>{
  const s=make(), payload={call_contact_fk:full,call_subject:"Test",call_description:"Notes"};
  s.failNextWrite();
  assert.equal((await s.request("GET","/api/contacts/"+full)).success,true);
  assert.equal((await s.request("POST","/api/calls",payload)).success,false);
  assert.equal((await s.request("GET","/api/calls?contact_id="+full)).length,2);
  assert.ok((await s.request("POST","/api/calls",payload)).call_id);
});
test("unsupported endpoints fail closed; response mutations do not mutate store",async()=>{
  const s=make(), item=await s.request("GET","/api/contacts/"+full);
  item.data.contact_firstname="Corrupted";
  assert.equal((await s.request("GET","/api/contacts/"+full)).data.contact_firstname,"Priya");
  assert.equal((await s.request("GET","/api/unknown")).success,false);
  await assert.rejects(s.request("GET","https://example.com/api/contacts"),/Unsupported preview endpoint/);
});
test("reset invalidates in-flight writes",async()=>{
  const s=make();s.setDelay(10);
  const pending=s.request("DELETE","/api/contacts/"+full);
  s.reset();s.setDelay(0);
  assert.equal((await pending).success,false);
  assert.equal((await s.request("GET","/api/contacts/"+full)).success,true);
});

test("task completion persists, records the audit actor and supports reopening",async()=>{
  const s=make(), path="/api/tasks/preview-task-2";
  assert.equal((await s.request("GET",path)).data.task_status,"TODO");
  s.failNextWrite();
  assert.equal((await s.request("PATCH",path,{task_status:"COMPLETED"})).success,false);
  assert.equal((await s.request("GET",path)).data.task_status,"TODO");
  const completed=(await s.request("PATCH",path,{task_status:"COMPLETED"})).data;
  assert.equal(completed.task_status,"COMPLETED");
  assert.equal(completed.task_completed_at,"2026-11-24T12:00:00.000Z");
  assert.equal(completed.task_updates[0].user.user_name,"Arjun Mehta");
  assert.equal(completed.task_updates[0].previous_status,"TODO");
  assert.equal(completed.task_progress,0);
  const list=(await s.request("GET","/api/tasks?contact_id="+full)).data;
  assert.equal(list.find(t=>t.task_id===completed.task_id).task_status,"COMPLETED");
  assert.equal(list.find(t=>t.task_id===completed.task_id).task_updates,undefined);
  assert.equal((await s.request("GET",path)).data.task_updates.length,1);
  const reopened=(await s.request("PATCH",path,{task_status:"IN_PROGRESS"})).data;
  assert.equal(reopened.task_completed_at,null);
  assert.equal(reopened.task_updates.length,2);
  assert.equal((await s.request("PATCH",path,{task_status:"INVALID"})).success,false);
  assert.equal((await s.request("GET",path)).data.task_status,"IN_PROGRESS");
});

test("task detail edits persist without altering status, progress or audit history",async()=>{
  const s=make(),path="/api/tasks/preview-task-2";
  assert.equal((await s.request("GET","/api/users")).data.length,2);
  s.failNextWrite();
  assert.equal((await s.request("PATCH",path,{task_subject:"Edited"})).success,false);
  assert.equal((await s.request("GET",path)).data.task_subject,"Schedule product demonstration");
  const changed=(await s.request("PATCH",path,{task_subject:"Edited",task_description:"Updated notes",task_priority:"HIGH",task_due_date:null,task_user_fk:"preview-user-2"})).data;
  assert.equal(changed.task_subject,"Edited");
  assert.equal(changed.user.user_name,"Maya Rao");
  assert.equal(changed.task_status,"TODO");
  assert.equal(changed.task_updates.length,0);
  assert.equal((await s.request("PATCH",path,{task_user_fk:"unknown"})).success,false);
  assert.equal((await s.request("GET",path)).data.task_user_fk,"preview-user-2");
});

test("manual entries are isolated and follow-up creation is linked and atomic in preview",async()=>{
  const s=make();
  const entry=await s.request("POST","/api/contacts/"+full+"/activities",{entry_kind:"NOTE",entry_subject:"Budget",entry_description:"Annual contracts preferred"});
  assert.ok(entry.data.entry_id);
  assert.equal((await s.request("GET","/api/contacts/"+full+"/activities")).data.length,1);
  assert.equal((await s.request("GET","/api/contacts/"+sparse+"/activities")).data.length,0);
  const payload={call_contact_fk:full,call_subject:"Follow up call",call_description:"Discussed requirements",call_outcome:"CONNECTED"};
  const bad=await s.request("POST","/api/calls",{...payload,followup:{subject:"",due:"invalid",assignee:"invalid"}});
  assert.equal(bad.success,false);
  assert.equal((await s.request("GET","/api/calls?contact_id="+full)).length,2);
  const result=await s.request("POST","/api/calls",{...payload,followup:{subject:"Send quote",due:"2026-11-27T12:00:00Z",assignee:"preview-user-2"}});
  assert.equal(result.followup_task.task_call_fk,result.call_id);
  assert.equal(result.followup_task.task_contact_fk,full);
  assert.equal((await s.request("GET","/api/tasks?contact_id="+full)).data.length,3);
});

test("relationship and commercial records update independently and stay contact scoped",async()=>{
  const s=make();
  assert.equal((await s.request("PATCH","/api/contacts/"+full+"/relationship",{contact_relationship_stage:"QUALIFIED"})).success,true);
  assert.equal((await s.request("GET","/api/contacts/"+full)).data.contact_relationship_stage,"QUALIFIED");
  const payload={opportunity_name:"New deal",opportunity_close_date:"2026-12-30",opportunity_stage:"FOLLOW_UP",opportunity_value:"50000.00",opportunity_currency:"INR",opportunity_next_step:"Send quote"};
  const created=await s.request("POST","/api/contacts/"+full+"/opportunities",payload);
  assert.ok(created.data.opportunity_id);
  assert.equal((await s.request("PATCH","/api/contacts/"+sparse+"/opportunities/"+created.data.opportunity_id,payload)).success,false);
  assert.equal((await s.request("PATCH","/api/contacts/"+full+"/opportunities/"+created.data.opportunity_id,{...payload,opportunity_next_step:"Review quote"})).data.opportunity_next_step,"Review quote");
  assert.equal((await s.request("GET","/api/contacts/"+sparse)).data.opportunities.length,0);
});

test("correction is revision checked, soft deleted and contact scoped; DNC is explicit",async()=>{
  const s=make(), url="/api/contacts/"+full+"/activities";
  const created=await s.request("POST",url,{entry_kind:"NOTE",entry_subject:"Original",entry_description:"Original note"});
  const id=created.data.entry_id, patch={entry_revision:0,entry_subject:"Corrected",entry_description:"Corrected note",entry_occurred_at:created.data.entry_occurred_at};
  assert.equal((await s.request("PATCH","/api/contacts/"+sparse+"/activities/"+id,patch)).success,false);
  const result=await s.request("PATCH",url+"/"+id,patch);
  assert.equal(result.data.entry_revision,1);
  assert.equal(result.data.entry_audit[0].previous.subject,"Original");
  assert.equal((await s.request("PATCH",url+"/"+id,patch)).success,false);
  assert.equal((await s.request("DELETE",url+"/"+id)).success,true);
  assert.equal((await s.request("GET",url)).data.length,0);
  const call={call_contact_fk:full,call_subject:"Preference",call_description:"Do not call",call_outcome:"DNC"};
  const original=(await s.request("GET","/api/contacts/"+full)).data.contact_call_status;
  await s.request("POST","/api/calls",call);
  assert.equal((await s.request("GET","/api/contacts/"+full)).data.contact_call_status,original);
  await s.request("POST","/api/calls",{...call,mark_do_not_call:true});
  assert.equal((await s.request("GET","/api/contacts/"+full)).data.contact_call_status,"DNC");
});


test("populated list preview has 28 records, two pages and varied relationship stages",async()=>{
  const s=createContactPreviewStore({populatedList:true});s.setDelay(0);
  const first=await s.request("GET","/api/contacts?page=1&limit=20");
  const second=await s.request("GET","/api/contacts?page=2&limit=20");
  assert.equal(first.pagination.totalRecords,28);
  assert.equal(first.data.length,20);
  assert.equal(second.data.length,8);
  assert.equal(new Set([...first.data,...second.data].map(c=>c.contact_id)).size,28);
  assert.ok(first.data.some(c=>c.contact_relationship_stage==="QUALIFIED"));
  assert.ok(first.data.some(c=>!c.contact_relationship_stage));
  const search=await s.request("GET","/api/contacts?search=Aisha");
  assert.equal(search.data.length,1);
  const selected=search.data[0];
  assert.equal((await s.request("GET","/api/contacts/"+selected.contact_id)).data.contact_firstname,"Aisha");
  assert.equal((await s.request("PUT","/api/contacts/"+selected.contact_id,{contact_firstname:"Edited"})).success,true);
  const edited=(await s.request("GET","/api/contacts/"+selected.contact_id)).data;
  assert.equal(edited.contact_owner_fk,selected.contact_owner_fk);
  assert.equal(edited.account.account_name,selected.account.account_name);
  assert.equal((await s.request("POST","/api/contacts",{contact_firstname:"Demo",contact_lastname:"Record"})).success,true);
  assert.equal((await s.request("GET","/api/contacts?limit=1")).data[0].contact_firstname,"Demo");
  assert.equal((await s.request("DELETE","/api/contacts/"+selected.contact_id)).success,true);
  s.reset();s.setDelay(0);
  assert.equal((await s.request("GET","/api/contacts")).pagination.totalRecords,28);
  assert.equal((await make().request("GET","/api/contacts")).pagination.totalRecords,4);
});


test("listing preview filters full dataset and returns linked options and deterministic name sort",async()=>{
  const s=createContactPreviewStore({populatedList:true});s.setDelay(0);
  const all=(await s.request("GET","/api/contacts?limit=100")).data;
  const expected=all.filter(c=>c.contact_relationship_stage==="NEW"&&c.contact_owner_fk===PREVIEW_SESSION.vsph_user_id);
  const page=await s.request("GET","/api/contacts?owner=me&relationshipStage=NEW&limit=1");
  assert.equal(page.pagination.totalRecords,expected.length);
  assert.equal(page.data.length,1);
  const owners=await s.request("GET","/api/contacts/filter-options?kind=owner&search=Maya");
  assert.deepEqual(owners.data,[{id:"preview-user-2",label:"Maya Rao"}]);
  const mine=await s.request("GET","/api/contacts?owner=preview-user-2&limit=100");
  assert.ok(mine.data.every(c=>c.contact_owner_fk==="preview-user-2"));
  const sorted=await s.request("GET","/api/contacts?sort=name_asc&limit=100");
  assert.equal(sorted.data[0].contact_firstname,"Aditya");
  assert.equal((await s.request("GET","/api/contacts?callStatus=invalid")).success,false);
});


test("outreach preview shows real fixture dates and filters the complete due dataset",async()=>{
  const s=createContactPreviewStore({populatedList:true,now:()=>"2026-11-30T06:00:00.000Z"});s.setDelay(0);
  const all=await s.request("GET","/api/contacts?outreach=1&limit=100");
  const due=all.data.filter(c=>c.outreach.followup.due);
  assert.ok(due.length>1);
  assert.ok(all.data.some(c=>c.outreach.lastInteractionAt===null));
  const first=await s.request("GET","/api/contacts?outreach=1&followup=due&limit=1");
  assert.equal(first.pagination.totalRecords,due.length);
  assert.equal(first.data[0].contact_id,due[0].contact_id);
  assert.ok(first.data[0].outreach.followup.due);
  assert.equal((await s.request("GET","/api/contacts?followup=invalid")).success,false);
});

test("readable contact codes resolve the same record and missing codes fail", async () => {
  const s=make();
  const byCode=await s.request("GET","/api/contacts/by-code/CON-000021");
  assert.equal(byCode.data.contact_id,full);
  assert.equal((await s.request("GET","/api/contacts/by-code/CON-999999")).success,false);
  await s.request("DELETE","/api/contacts/"+full);
  assert.equal((await s.request("GET","/api/contacts/by-code/CON-000021")).success,false);
});

test("preview accepts inline attachments and rejects invalid payloads without a provider",async()=>{
  const s=make(), endpoint="/api/emails/send", message={to:"contact@example.test",subject:"Proposal",body:"Synthetic content"};
  const attachments=[{filename:"proposal.txt",content:"YWJj"}];
  assert.equal((await s.request("POST",endpoint,{...message,attachments})).success,true);
  assert.equal((await s.request("POST",endpoint,{to:message.to,template_id:"preview-template",attachments})).success,true);
  for(const bad of [[{filename:"bad.txt",content:"not base64"}],[{filename:"../bad.txt",content:"YWJj"}],[{filename:"remote.txt",content:"YWJj",path:"https://example.test"}]]){
    assert.equal((await s.request("POST",endpoint,{...message,attachments:bad})).success,false);
  }
  s.failNextWrite();
  assert.equal((await s.request("POST",endpoint,{...message,attachments})).success,false);
  assert.equal((await s.request("POST",endpoint,{...message,attachments})).success,true);
});

test("local contact preview returns personalized HTML without sending or consuming a failed write",async()=>{
  const s=make();
  s.failNextWrite();
  const draft={to:"customer@example.test",template_id:"preview-template",template_vars:{contact_firstname:"Alex"}};
  const result=await s.request("POST","/api/emails/preview",draft);
  assert.equal(result.success,true);
  assert.equal(result.data.subject,"Hello Alex");
  assert.equal(result.data.html,"<p>Thank you, Alex.</p>");
  assert.equal((await s.request("POST","/api/emails/send",draft)).success,false);
  const plain=await s.request("POST","/api/emails/preview",{to:draft.to,subject:"Hi",body:"<b>Text</b>"});
  assert.equal(plain.data.text,"<b>Text</b>");
  assert.equal(plain.data.html,undefined);
});

test("temporary email preview failure is one-shot and independent of write failure",async()=>{
  const s=make();
  const draft={to:"customer@example.test",template_id:"preview-long-template"};
  s.failNextEmailPreview();
  s.failNextWrite();
  assert.equal((await s.request("POST","/api/emails/preview",draft)).success,false);
  const result=await s.request("POST","/api/emails/preview",draft);
  assert.equal(result.success,true);
  assert.ok(result.data.subject.length>300);
  assert.ok(result.data.html.endsWith("<p>End of long template</p>"));
  assert.equal((await s.request("POST","/api/emails/send",draft)).success,false);
  assert.equal((await s.request("POST","/api/emails/send",draft)).success,true);
});

test("account detail fixture refreshes only contacts linked to the requested account",async()=>{
  const s=make(), path="/api/accounts/preview-account-meridian";
  const before=(await s.request("GET",path)).data.account_contacts.length;
  const linked=await s.request("POST","/api/contacts",{contact_firstname:"Context",contact_lastname:"One",contact_account_fk:"preview-account-meridian"});
  const unlinked=await s.request("POST","/api/contacts",{contact_firstname:"Other",contact_lastname:"Contact"});
  assert.equal(linked.success,true);
  assert.equal(unlinked.success,true);
  const after=(await s.request("GET",path)).data.account_contacts;
  assert.equal(after.length,before+1);
  assert.ok(after.some(c=>c.contact_firstname==="Context"));
  assert.ok(!after.some(c=>c.contact_firstname==="Other"));
  assert.equal((await s.request("GET","/api/accounts/not-in-preview")).success,false);
});

test("opt-in account fixture creates and updates accounts and preserves addresses",async()=>{
  const s=createContactPreviewStore({accountPreview:true});s.setDelay(0);
  const created=await s.request("POST","/api/accounts",{account_name:"Synthetic company",account_type:"Prospect",billing_city:"Delhi",shipping_city:"Delhi"});
  assert.equal(created.success,true);
  const id=created.data.account_id;
  assert.equal((await s.request("GET","/api/accounts/"+id)).data.account_billing_address[0].billing_city,"Delhi");
  await s.request("PUT","/api/accounts/"+id,{shipping_city:"Mumbai"});
  assert.equal((await s.request("GET","/api/accounts/"+id)).data.account_shipping_address[0].shipping_city,"Mumbai");
  assert.equal((await s.request("GET","/api/accounts?search=Synthetic")).data.length,1);
  assert.equal((await make().request("POST","/api/accounts",{account_name:"Denied outside opted preview"})).success,false);
});

test("opt-in opportunity fixture validates writes and refreshes linked account",async()=>{
  const s=createContactPreviewStore({opportunityPreview:true});s.setDelay(0);
  const payload={opportunity_name:"Synthetic deal",opportunity_owner_fk:"preview-user",opportunity_account_fk:"preview-account-meridian",opportunity_close_date:"2027-01-15",opportunity_value:"5.25",opportunity_currency:"INR"};
  assert.equal((await s.request("POST","/api/opportunities",{...payload,opportunity_value:"-1"})).success,false);
  const created=await s.request("POST","/api/opportunities",payload);
  assert.equal(created.success,true);
  assert.equal((await s.request("GET","/api/accounts/preview-account-meridian")).data.opportunities.length,1);
  await s.request("PUT","/api/opportunities/"+created.data.opportunity_id,{opportunity_next_step:"Proposal"});
  assert.equal((await s.request("GET","/api/opportunities")).data[0].opportunity_next_step,"Proposal");
  assert.equal((await make().request("POST","/api/opportunities",payload)).success,false);
});

test("opt-in project preview preserves nullable fields and updates existing records",async()=>{
  const s=createContactPreviewStore({projectPreview:true});s.setDelay(0);
  assert.deepEqual((await s.request("GET","/api/projects/enums")).data.types,["INBOUND","OUTBOUND"]);
  assert.equal((await s.request("POST","/api/projects",{project_location:""})).success,false);
  const result=await s.request("POST","/api/projects",{project_location:"Delhi",project_name:"Synthetic project",project_type:null,project_date:null,project_is_active:"ACTIVE"});
  assert.equal(result.success,true);
  await s.request("PUT","/api/projects/"+result.data.project_id,{project_type:"OUTBOUND",project_is_active:"INACTIVE"});
  const list=await s.request("GET","/api/projects?search=Synthetic");
  assert.equal(list.data.length,1);
  assert.equal(list.data[0].project_type,"OUTBOUND");
  assert.equal(list.data[0].project_is_active,"INACTIVE");
  assert.equal((await make().request("POST","/api/projects",{project_location:"Denied"})).success,false);
});

test("opt-in campaign fixture preserves owner and never simulates delivery",async()=>{
  const s=createContactPreviewStore({campaignPreview:true});s.setDelay(0);
  const created=await s.request("POST","/api/campaigns",{campaign_name:" Outreach ",campaign_user_fk:"preview-user-2"});
  assert.equal(created.success,true);
  const key=created.data.campaign_id;
  assert.equal((await s.request("GET","/api/campaigns/"+key)).data.user.user_name,"Maya Rao");
  await s.request("PUT","/api/campaigns/"+key,{campaign_name:"Renewal"});
  assert.equal((await s.request("GET","/api/campaigns/"+key)).data.campaign_user_fk,"preview-user-2");
  assert.equal((await s.request("POST","/api/campaigns/emails/send",{})).success,false);
  assert.equal((await make().request("POST","/api/campaigns",{campaign_name:"Outside scope"})).success,false);
});

test("opt-in task preview validates assignment and records status/progress separately",async()=>{
  const s=createContactPreviewStore({taskPreview:true});s.setDelay(0);
  const payload={task_subject:"Standalone task",task_priority:"HIGH",task_due_date:"2027-01-15T12:15:00Z",task_user_fk:"preview-user-2",task_status:"TODO",task_progress:10};
  assert.equal((await s.request("POST","/api/tasks",{...payload,task_user_fk:"preview-user"})).success,false);
  const result=await s.request("POST","/api/tasks",payload);
  assert.equal(result.success,true);
  await s.request("PUT","/api/tasks/"+result.task_id,{task_progress:100});
  const record=(await s.request("GET","/api/tasks/"+result.task_id)).data;
  assert.equal(record.task_status,"TODO");assert.equal(record.task_progress,100);
  assert.equal(record.task_due_date,payload.task_due_date);assert.equal(record.task_updates[0].new_progress,100);
  const employee=createContactPreviewStore({taskPreview:true,taskPreviewEmployee:true});employee.setDelay(0);
  assert.equal((await employee.request("POST","/api/tasks",payload)).success,false);
  assert.equal((await employee.request("POST","/api/tasks",{task_subject:"Personal",task_priority:"NORMAL"})).success,true);
});

test("team preview denies protected targets and never creates a live invitation",async()=>{
 const s=createContactPreviewStore({teamPreviewRole:"ORG_ADMIN"});s.setDelay(0);
 const grants={modules:["TASKS"],permissions:{TASKS:["VIEW"]}};
 assert.equal((await s.request("PATCH","/api/organization/employees/preview-peer",grants)).success,false);
 assert.equal((await s.request("PATCH","/api/organization/employees/foreign-user",grants)).success,false);
 const invitation={name:"Synthetic",email:"new@example.test",role:"ADMIN",department:"SALES",...grants};
 assert.equal((await s.request("POST","/api/organization/employees/invite",invitation)).success,false);
 const result=await s.request("POST","/api/organization/employees/invite",{...invitation,role:"USER"});
 assert.equal(result.data.devInvitationUrl,"https://example.invalid/invite/preview-only");
 const updated=await s.request("PATCH","/api/organization/employees/preview-user-2",grants);
 assert.equal(updated.success,true);
 assert.deepEqual(updated.data.moduleActions,grants.permissions);
 const employees=(await s.request("GET","/api/organization/employees")).data;
 assert.deepEqual(employees.find(e=>e.user_id==="preview-user-2").moduleActions,grants.permissions);
 const employee=createContactPreviewStore({teamPreviewRole:"EMPLOYEE"});employee.setDelay(0);
 assert.equal((await employee.request("GET","/api/organization/employees")).success,false);
});

test("platform preview denies organization admins and cross-tenant edits; never retains password",async()=>{
 const restricted=createContactPreviewStore({platformPreviewRole:"ADMIN"});restricted.setDelay(0);
 assert.equal((await restricted.request("GET","/api/tenants")).success,false);
 assert.equal((await restricted.request("POST","/api/tenants",{tenant_name:"Denied",tenant_code:"DENIED"})).success,false);
 const s=createContactPreviewStore({platformPreviewRole:"SUPER_ADMIN"});s.setDelay(0);
 const payload={user_name:"Synthetic",user_email:"new@example.test",user_password:"synthetic-only",user_role:"USER",user_status:true};
 assert.equal((await s.request("PUT","/api/tenants/preview-org-b/users/preview-support-user",payload)).success,false);
 assert.equal((await s.request("POST","/api/tenants/preview-org-a/users",{...payload,user_role:"SUPER_ADMIN"})).success,false);
 const created=await s.request("POST","/api/tenants/preview-org-a/users",payload);
 assert.equal(created.success,true);assert.equal("user_password" in created.data,false);
 const listed=await s.request("GET","/api/tenants/preview-org-a/users");
 assert.equal(listed.data.some(u=>Object.hasOwn(u,"user_password")),false);
 const organization=await s.request("POST","/api/tenants",{tenant_name:"Synthetic",tenant_code:"SYN",tenant_status:"INACTIVE"});
 assert.equal(organization.data.tenant_status,"ACTIVE");
 assert.equal(organization.data.tenant_entitlements[0].entitlement_status,"ACTIVE");
});

test("CRM-052 simulated call history failure is isolated, recoverable and resettable",async()=>{
  const s=make(), path="/api/calls?contact_id="+full;
  s.setHistoryFailure(true);
  assert.deepEqual(await s.request("GET",path),{success:false,message:"Simulated call history failure."});
  assert.equal((await s.request("GET","/api/contacts/"+full)).success,true);
  assert.equal((await s.request("GET","/api/tasks?contact_id="+full)).data.length,2);
  assert.equal((await s.request("GET",path)).success,false);
  s.setHistoryFailure(false);
  assert.equal((await s.request("GET",path)).length,2);
  s.setHistoryFailure(true);
  s.reset();
  s.setDelay(0);
  assert.equal((await s.request("GET",path)).length,2);
});
