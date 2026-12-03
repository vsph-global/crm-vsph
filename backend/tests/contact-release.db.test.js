import {renderVisualBlocks} from "../src/lib/visualTemplate.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

test("contact release: authorization, atomic follow-ups, DNC, corrections and commercial records", {skip:process.env.RUN_DB_TESTS!=="1"}, async()=>{
  // Refuse to create test data in any other database, even if opted in.
  assert.equal(process.env.DATABASE_NAME,"crm_release_test");
  assert.equal(new URL(process.env.DATABASE_URL).pathname,"/crm_release_test");
  const { prisma }=await import("../src/lib/prisma.js");
  const { app }=await import("../src/server.js");
  const { hashPassword }=await import("../src/lib/passwords.js");
  const { signSessionToken }=await import("../src/lib/session.js");
  const stamp=randomUUID().replaceAll("-","").slice(0,16);
  const tenants=[];
  let server;
  try{
    const tenant=async suffix=>{
      const result=await prisma.tenant.create({data:{tenant_name:"Release "+suffix,tenant_code:"R"+stamp+suffix,tenant_sync_status:"TEST"}});
      tenants.push(result.tenant_id);
      await prisma.organization_app_entitlement.create({data:{tenant_fk:result.tenant_id,app_code:"CRM",entitlement_status:"ACTIVE",last_synced_at:new Date()}});
      return result;
    };
    const a=await tenant("A"), b=await tenant("B");
    const user=async (org,suffix,role,grants,owner=false)=>prisma.user.create({data:{tenant_fk:org.tenant_id,user_name:suffix,user_email:stamp+"."+suffix+"@example.test",user_password:await hashPassword("TestPassword123!"),user_role:role,user_is_tenant_owner:owner,user_module_access:grants}});
    const admin=await user(a,"owner","ADMIN",null,true);
    const employee=await user(a,"sales","SALES","CONTACTS:VIEW,CREATE,EDIT,DELETE|TASKS:VIEW,CREATE,EDIT|OPPORTUNITIES:VIEW,CREATE,EDIT");
    const restricted=await user(a,"reader","SALES","CONTACTS:VIEW");
    const other=await user(b,"foreign","SALES",null);
    const previewForeign=await user(b,"preview-foreign","SALES","CONTACTS:VIEW,CREATE");
    const contact=async(org,suffix)=>prisma.contact.create({data:{tenant_fk:org.tenant_id,contact_code:"R"+stamp+suffix,contact_firstname:"Test",contact_lastname:suffix}});
    const ca=await contact(a,"A"),cb=await contact(b,"B");
    server=app.listen(0,"127.0.0.1");
    await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
    const base="http://127.0.0.1:"+server.address().port;
    const request=async(actor,method,path,data)=>{
      const response=await fetch(base+path,{method,headers:{Authorization:"Bearer "+signSessionToken(actor),"Content-Type":"application/json"},...(data===undefined?{}:{body:JSON.stringify(data)})});
      return {status:response.status,body:await response.json()};
    };
    // Discovery operates on the whole authorized dataset, including beyond the first page.
    const discoveryAccount=await prisma.account.create({data:{tenant_fk:a.tenant_id,account_code:"R"+stamp+"AC",account_name:"Discovery account",account_owner_fk:admin.user_id}});
    await prisma.contact.update({where:{contact_id:ca.contact_id},data:{contact_owner_fk:employee.user_id,contact_account_fk:discoveryAccount.account_id,contact_relationship_stage:"NEW"}});
    await prisma.contact.update({where:{contact_id:cb.contact_id},data:{contact_owner_fk:other.user_id,contact_relationship_stage:"NEW"}});
    const extra=await prisma.contact.create({data:{tenant_fk:a.tenant_id,contact_code:"R"+stamp+"DISC",contact_firstname:"Alpha",contact_lastname:"Discovery",contact_owner_fk:admin.user_id,contact_account_fk:discoveryAccount.account_id,contact_relationship_stage:"NEW",contact_call_status:"CONNECTED"}});
    await prisma.contact.create({data:{tenant_fk:a.tenant_id,contact_code:"R"+stamp+"DEL",contact_firstname:"Deleted",contact_owner_fk:employee.user_id,contact_relationship_stage:"NEW",contact_deleted_at:new Date()}});
    const noView=await user(a,"no-contact-view","SALES","TASKS:VIEW");
    const list=async(actor,query)=>request(actor,"GET","/api/contacts?"+query);
    const first=await list(employee,"limit=1&relationshipStage=NEW&sort=name_asc");
    assert.equal(first.status,200,JSON.stringify(first.body));
    assert.equal(first.body.pagination.totalRecords,2);
    assert.equal(first.body.data[0].contact_id,extra.contact_id);
    const second=await list(employee,"limit=1&page=2&relationshipStage=NEW&sort=name_asc");
    assert.equal(second.body.data[0].contact_id,ca.contact_id);
    assert.deepEqual((await list(employee,"owner=me&relationshipStage=NEW")).body.data.map(c=>c.contact_id),[ca.contact_id]);
    assert.deepEqual((await list(restricted,"account="+discoveryAccount.account_id+"&callStatus=CONNECTED")).body.data.map(c=>c.contact_id),[extra.contact_id]);
    assert.equal((await list(employee,"owner="+other.user_id)).body.pagination.totalRecords,0);
    assert.equal((await list(employee,"callStatus=unset")).body.pagination.totalRecords,1);
    assert.equal((await list(employee,"owner=me&owner="+other.user_id)).status,400);
    assert.equal((await list(employee,"sort=bad")).status,400);
    assert.equal((await list(noView,"owner=me")).status,403);
    assert.equal((await request(restricted,"DELETE","/api/contacts/"+ca.contact_id)).status,403);
    const owners=await request(restricted,"GET","/api/contacts/filter-options?kind=owner");
    assert.equal(owners.status,200);
    assert.deepEqual(new Set(owners.body.data.map(x=>x.id)),new Set([employee.user_id,admin.user_id]));
    const accountOptions=await request(restricted,"GET","/api/contacts/filter-options?kind=account&search=Discovery");
    assert.deepEqual(accountOptions.body.data,[{id:discoveryAccount.account_id,label:"Discovery account"}]);
    assert.equal((await request(noView,"GET","/api/contacts/filter-options?kind=owner")).status,403);
    assert.equal((await request(employee,"GET","/api/contacts/filter-options?kind=invalid")).status,400);
    const endpoint="/api/contacts/"+ca.contact_id;
    const codeEndpoint="/api/contacts/by-code/"+encodeURIComponent(ca.contact_code);
    const readable=await request(employee,"GET",codeEndpoint);
    assert.equal(readable.status,200);
    assert.equal(readable.body.data.contact_id,ca.contact_id);
    assert.equal((await request(employee,"GET","/api/contacts/by-code/"+encodeURIComponent(cb.contact_code))).status,404);
    assert.equal((await request(employee,"GET","/api/contacts/by-code/unknown-code")).status,404);
    const deleted=await contact(a,"deleted");
    await prisma.contact.update({where:{contact_id:deleted.contact_id},data:{contact_deleted_at:new Date()}});
    assert.equal((await request(employee,"GET","/api/contacts/by-code/"+encodeURIComponent(deleted.contact_code))).status,404);
    const call={call_contact_fk:ca.contact_id,call_subject:"Preference",call_description:"Do not call",call_outcome:"DNC"};
    const due=new Date(Date.now()+86400000).toISOString();
    const count=()=>prisma.call.count({where:{tenant_fk:a.tenant_id}});
    const initial=await count();
    assert.equal((await request(employee,"POST","/api/calls",{...call,followup:{subject:"Invalid assignee",due,assignee:other.user_id}})).status,403);
    assert.equal(await count(),initial);
    assert.equal((await request(employee,"POST","/api/calls",{...call,call_contact_fk:cb.contact_id})).status,400);
    assert.equal(await count(),initial);
    const saved=await request(employee,"POST","/api/calls",{...call,mark_do_not_call:true,followup:{subject:"Send email",due,assignee:employee.user_id}});
    assert.equal(saved.status,201,JSON.stringify(saved.body));
    assert.equal(saved.body.followup_task.task_call_fk,saved.body.call_id);
    assert.equal((await prisma.contact.findUnique({where:{contact_id:ca.contact_id}})).contact_call_status,"DNC");
    const selfTask=saved.body.followup_task.task_id;
    assert.equal((await request(employee,"PATCH","/api/tasks/"+selfTask,{task_due_date:new Date(Date.now()+172800000).toISOString()})).status,200);
    const assigned=await prisma.task.create({data:{tenant_fk:a.tenant_id,task_contact_fk:ca.contact_id,task_user_fk:employee.user_id,task_assigned_by_fk:admin.user_id,task_subject:"Manager task",task_due_date:null}});
    assert.equal((await request(employee,"PATCH","/api/tasks/"+assigned.task_id,{task_due_date:due})).status,403);
    // Outreach aggregation: only authorized, open, scheduled tasks; exclude foreign and soft-deleted activity.
    const past=new Date(Date.now()-86400000),earlier=new Date(Date.now()-172800000);
    const ownDue=await prisma.task.create({data:{tenant_fk:a.tenant_id,task_contact_fk:ca.contact_id,task_user_fk:employee.user_id,task_subject:"Own due",task_due_date:past}});
    await prisma.task.create({data:{tenant_fk:a.tenant_id,task_contact_fk:extra.contact_id,task_user_fk:admin.user_id,task_subject:"Admin due",task_due_date:earlier}});
    await prisma.task.create({data:{tenant_fk:a.tenant_id,task_contact_fk:extra.contact_id,task_user_fk:employee.user_id,task_subject:"Completed",task_status:"COMPLETED",task_due_date:earlier}});
    await prisma.task.create({data:{tenant_fk:a.tenant_id,task_contact_fk:extra.contact_id,task_user_fk:employee.user_id,task_subject:"Deleted",task_deleted_at:new Date(),task_due_date:earlier}});
    await prisma.task.create({data:{tenant_fk:b.tenant_id,task_contact_fk:extra.contact_id,task_user_fk:other.user_id,task_subject:"Foreign link",task_due_date:earlier}});
    const personal=await list(employee,"outreach=1&followup=due");
    assert.equal(personal.status,200,JSON.stringify(personal.body));
    assert.deepEqual(personal.body.data.map(c=>c.contact_id),[ca.contact_id]);
    assert.equal(personal.body.data[0].outreach.followup.dueAt,past.toISOString());
    assert.ok(personal.body.data[0].outreach.lastInteractionAt);
    const org=await list(admin,"outreach=1&followup=due");
    assert.equal(org.body.pagination.totalRecords,2);
    const limited=await list(restricted,"outreach=1");
    assert.ok(limited.body.data.every(c=>c.outreach.followup.status==="restricted"&&!("dueAt" in c.outreach.followup)));
    assert.equal((await list(restricted,"followup=due")).status,403);
    assert.equal((await list(noView,"outreach=1")).status,403);
    assert.equal((await list(employee,"followup=invalid")).status,400);
    await prisma.task.update({where:{task_id:ownDue.task_id},data:{task_status:"COMPLETED"}});
    assert.equal((await list(employee,"outreach=1&followup=due")).body.pagination.totalRecords,0);
    const note={entry_kind:"NOTE",entry_subject:"Original",entry_description:"Internal note"};
    assert.equal((await request(restricted,"POST",endpoint+"/activities",note)).status,403);
    const created=await request(employee,"POST",endpoint+"/activities",note);
    assert.equal(created.status,201,JSON.stringify(created.body));
    const entry=created.body.data, path=endpoint+"/activities/"+entry.entry_id;
    const patch={entry_revision:entry.entry_revision,entry_subject:"Corrected",entry_description:"Updated note",entry_occurred_at:entry.entry_occurred_at};
    assert.equal((await request(other,"GET",endpoint+"/activities")).status,404);
    assert.equal((await request(employee,"PATCH",path,patch)).status,200);
    assert.equal((await request(employee,"PATCH",path,patch)).status,409);
    assert.equal((await request(employee,"DELETE",path)).status,200);
    const audit=await prisma.contact_activity_entry.findUnique({where:{entry_id:entry.entry_id}});
    assert.ok(audit.entry_deleted_at);
    assert.equal(audit.entry_audit[0].previous.subject,"Original");
    assert.equal(audit.entry_audit[1].action,"DELETE");
    assert.equal((await request(employee,"GET",endpoint+"/activities")).body.data.length,0);
    assert.equal((await request(employee,"PATCH",endpoint+"/relationship",{contact_relationship_stage:"QUALIFIED"})).status,200);
    const commercial={opportunity_name:"Test deal",opportunity_close_date:"2027-01-31",opportunity_stage:"FOLLOW_UP",opportunity_value:"1250.50",opportunity_currency:"INR",opportunity_next_step:"Send quote"};
    const deal=await request(employee,"POST",endpoint+"/opportunities",commercial);
    assert.equal(deal.status,201,JSON.stringify(deal.body));
    const id=deal.body.data.opportunity_id;
    assert.equal((await request(employee,"PUT","/api/opportunities/"+id,{opportunity_contact_fk:cb.contact_id})).status,400);
    assert.equal((await request(employee,"PUT","/api/opportunities/"+id,{tenant_fk:b.tenant_id,opportunity_next_step:"Review quote"})).status,200);
    const stored=await prisma.opportunity.findUnique({where:{opportunity_id:id}});
    assert.equal(stored.tenant_fk,a.tenant_id);
    assert.equal(stored.opportunity_next_step,"Review quote");
    assert.equal((await request(restricted,"GET",endpoint)).body.data.opportunities,undefined);
    const template=await request(admin,"POST","/api/email-templates",{name:"Release template",subject:"Hello {{contact_firstname}}",body_html:"<p>Test</p>"});
    assert.equal(template.status,201,JSON.stringify(template.body));
    assert.equal((await request(employee,"GET","/api/email-templates")).body.data.some(x=>x.email_template_id===template.body.data.email_template_id),true);
    assert.equal((await request(restricted,"POST","/api/emails/send",{to:"invalid"})).status,403);
    assert.equal(template.body.data.status,"READY");
    assert.equal(template.body.data.category,"UNCATEGORIZED");
    const originalId=template.body.data.email_template_id;
    const classified=await request(admin,"PUT","/api/email-templates/"+originalId,{category:"ONBOARDING",is_default:true,body_text:"  Plain text\n"});
    assert.equal(classified.status,200,JSON.stringify(classified.body));
    assert.equal((await request(admin,"PUT","/api/email-templates/"+originalId,{category:"INVALID"})).status,400);
    assert.equal((await request(admin,"GET","/api/email-templates?category=INVALID")).status,400);
    assert.equal((await request(admin,"GET","/api/email-templates?category=ONBOARDING")).body.data.some(t=>t.email_template_id===originalId),true);
    assert.equal((await request(admin,"GET","/api/email-templates?category=FINANCE")).body.data.some(t=>t.email_template_id===originalId),false);
    const upgradePath="/api/email-templates/"+originalId+"/visual-upgrade";
    const snapshot=Object.fromEntries(["name","subject","body_html","body_text","status","category","is_default","updated_at"].map(k=>[k,classified.body.data[k]??null]));
    const upgradePayload={name:"Visual upgrade",subject:"Visual",...renderVisualBlocks([{type:"paragraph",text:"Visual"}]),expected:snapshot,is_default:true,status:"READY"};
    assert.equal((await request(restricted,"POST",upgradePath,upgradePayload)).status,403);
    const foreignUpgrade=await request(previewForeign,"POST",upgradePath,upgradePayload);assert.ok([403,404].includes(foreignUpgrade.status));
    const upgrade=await request(admin,"POST",upgradePath,upgradePayload);assert.equal(upgrade.status,201);assert.equal(upgrade.body.data.status,"DRAFT");assert.equal(upgrade.body.data.is_default,false);assert.notEqual(upgrade.body.data.email_template_id,originalId);
    assert.equal((await request(admin,"GET","/api/email-templates/"+originalId)).body.data.body_html,classified.body.data.body_html);
    assert.equal((await request(admin,"POST",upgradePath,{...upgradePayload,expected:{...snapshot,subject:"stale"}})).status,409);
    const duplicatePath="/api/email-templates/"+originalId+"/duplicate";
    assert.equal((await request(restricted,"POST",duplicatePath,{})).status,403);
    assert.equal((await request(previewForeign,"POST",duplicatePath,{})).status,404);
    const duplicate=await request(admin,"POST",duplicatePath,{is_default:true,status:"READY",category:"FINANCE"});
    assert.equal(duplicate.status,201,JSON.stringify(duplicate.body));
    assert.notEqual(duplicate.body.data.email_template_id,originalId);
    assert.equal(duplicate.body.data.status,"DRAFT");assert.equal(duplicate.body.data.is_default,false);
    assert.equal(duplicate.body.data.category,"ONBOARDING");assert.equal(duplicate.body.data.body_html,"<p>Test</p>");assert.equal(duplicate.body.data.body_text,"  Plain text\n");
    assert.equal((await request(admin,"GET","/api/email-templates/"+originalId)).body.data.is_default,true);
    const savedDraft=await request(admin,"POST","/api/email-templates",{status:"DRAFT"});
    assert.equal(savedDraft.status,201,JSON.stringify(savedDraft.body));assert.equal(savedDraft.body.data.status,"DRAFT");
    const draftId=savedDraft.body.data.email_template_id;
    assert.equal((await request(restricted,"POST","/api/email-templates",{status:"DRAFT"})).status,403);
    assert.equal((await request(admin,"GET","/api/email-templates")).body.data.some(x=>x.email_template_id===draftId),false);
    assert.equal((await request(admin,"GET","/api/email-templates?include_drafts=1")).body.data.some(x=>x.email_template_id===draftId),true);
    assert.equal((await request(previewForeign,"GET","/api/email-templates/"+draftId)).status,404);
    assert.equal((await request(admin,"PUT","/api/email-templates/"+draftId,{status:"READY"})).status,400);
    assert.equal((await request(admin,"PUT","/api/email-templates/"+draftId,{is_default:true})).status,400);
    const draft={to:"customer@example.test",template_id:template.body.data.email_template_id,template_vars:{contact_firstname:"Alex"}};
    const preview=await request(employee,"POST","/api/emails/preview",draft);
    assert.equal(preview.status,200,JSON.stringify(preview.body));
    assert.equal(preview.body.data.subject,"Hello Alex");
    assert.equal(preview.body.data.html,"<p>Test</p>");
    assert.equal(preview.body.data.from,employee.user_email);
    assert.equal((await request(restricted,"POST","/api/emails/preview",draft)).status,403);
    assert.equal((await request(previewForeign,"POST","/api/emails/preview",draft)).status,404);
    const anonymous=await fetch(base+"/api/emails/preview",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(draft)});
    assert.equal(anonymous.status,401);
    const plain=await request(employee,"POST","/api/emails/preview",{to:draft.to,subject:"Hello",body:"<b>Plain</b>"});
    assert.equal(plain.status,200);
    assert.equal(plain.body.data.text,"<b>Plain</b>");
    assert.equal(plain.body.data.html,undefined);

    // Real authenticated HTTP handlers and real Resend serialization, but no
    // real provider/network delivery. Only the disposable loopback API is allowed.
    const originalFetch=globalThis.fetch;
    const envKeys=["RESEND_API_KEY","EMAIL_SENDER_DOMAINS"];
    const previousEnv=Object.fromEntries(envKeys.map(key=>[key,process.env[key]]));
    const providerCalls=[];
    const attachments=[{filename:"proposal.txt",content:"YQ=="}];
    try {
      process.env.RESEND_API_KEY="synthetic-test-key";
      process.env.EMAIL_SENDER_DOMAINS="example.test";
      globalThis.fetch=async(input,options)=>{
        const target=String(input);
        if(target.startsWith(base+"/"))return originalFetch(input,options);
        assert.equal(target,"https://api.resend.com/emails","Unexpected external request");
        assert.equal(options.method,"POST");
        providerCalls.push(JSON.parse(options.body));
        return new Response("{}",{status:200,headers:{"Content-Type":"application/json"}});
      };
      for (const message of [draft,{to:draft.to,subject:"Hello",body:"<b>Plain</b>"}]) {
        const before=providerCalls.length;
        const response=await request(employee,"POST","/api/emails/preview",message);
        assert.equal(response.status,200);
        assert.equal(providerCalls.length,before,"Preview must not call provider");
        const sent=await request(employee,"POST","/api/emails/send",{...message,attachments});
        assert.equal(sent.status,200,JSON.stringify(sent.body));
        assert.equal(providerCalls.length,before+1);
        const {from,to,subject,text,html}=response.body.data;
        assert.deepEqual(providerCalls.at(-1),{from,to:[to],subject,text,...(html?{html}:{}),reply_to:from,attachments});
      }
      const before=providerCalls.length;
      for (const endpoint of ["/api/emails/preview","/api/emails/send"]) {
        const malformed=await request(employee,"POST",endpoint,{...draft,template_vars:{contact_firstname:{toString:null}}});
        assert.equal(malformed.status,400);
        const oversized=await request(employee,"POST",endpoint,{...draft,template_vars:{contact_firstname:"x".repeat(2049)}});
        assert.equal(oversized.status,413);
      }
      assert.equal(providerCalls.length,before);
      for(const endpoint of ["/api/emails/preview","/api/emails/send"]){
        const denied=await request(employee,"POST",endpoint,{...draft,template_id:draftId});
        assert.equal(denied.status,409,JSON.stringify(denied.body));
      }
      const campaignPayload={subject:"Hello",body_html:"<p>Hello</p>",template_id:draftId,sender_email:admin.user_email,contact_ids:[ca.contact_id]};
      for(const endpoint of ["/api/campaigns/emails/send","/api/campaigns/emails/test"]){
        const denied=await request(admin,"POST",endpoint,campaignPayload);
        assert.equal(denied.status,409,JSON.stringify(denied.body));
      }
      assert.equal(providerCalls.length,before,"Draft delivery must not reach provider");
    } finally {
      globalThis.fetch=originalFetch;
      for (const key of envKeys) {
        if(previousEnv[key]===undefined)delete process.env[key];
        else process.env[key]=previousEnv[key];
      }
    }
    assert.equal((await request(other,"GET","/api/email-templates/"+template.body.data.email_template_id)).status!==200,true);
  }finally{
    if(server)await new Promise(resolve=>server.close(resolve));
    // The database is disposable; explicitly remove just our own fixtures.
    const where={tenant_fk:{in:tenants}};
    for(const model of ["task_update","task","contact_activity_entry","call","opportunity","contact","account","email_template","organization_app_entitlement","user"])await prisma[model].deleteMany({where});
    await prisma.tenant.deleteMany({where:{tenant_id:{in:tenants}}});
    await prisma.$disconnect();
  }
});
