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
    const other=await user(b,"foreign","SALES","CONTACTS:VIEW,CREATE");
    const contact=async(org,suffix)=>prisma.contact.create({data:{tenant_fk:org.tenant_id,contact_code:"R"+stamp+suffix,contact_firstname:"Test",contact_lastname:suffix}});
    const ca=await contact(a,"A"),cb=await contact(b,"B");
    server=app.listen(0,"127.0.0.1");
    await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
    const base="http://127.0.0.1:"+server.address().port;
    const request=async(actor,method,path,data)=>{
      const response=await fetch(base+path,{method,headers:{Authorization:"Bearer "+signSessionToken(actor),"Content-Type":"application/json"},...(data===undefined?{}:{body:JSON.stringify(data)})});
      return {status:response.status,body:await response.json()};
    };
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
    const assigned=await prisma.task.create({data:{tenant_fk:a.tenant_id,task_contact_fk:ca.contact_id,task_user_fk:employee.user_id,task_assigned_by_fk:admin.user_id,task_subject:"Manager task"}});
    assert.equal((await request(employee,"PATCH","/api/tasks/"+assigned.task_id,{task_due_date:due})).status,403);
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
    const draft={to:"customer@example.test",template_id:template.body.data.email_template_id,template_vars:{contact_firstname:"Alex"}};
    const preview=await request(employee,"POST","/api/emails/preview",draft);
    assert.equal(preview.status,200,JSON.stringify(preview.body));
    assert.equal(preview.body.data.subject,"Hello Alex");
    assert.equal(preview.body.data.html,"<p>Test</p>");
    assert.equal(preview.body.data.from,employee.user_email);
    assert.equal((await request(restricted,"POST","/api/emails/preview",draft)).status,403);
    assert.equal((await request(other,"POST","/api/emails/preview",draft)).status,404);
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
    for(const model of ["task_update","task","contact_activity_entry","call","opportunity","contact","email_template","organization_app_entitlement","user"])await prisma[model].deleteMany({where});
    await prisma.tenant.deleteMany({where:{tenant_id:{in:tenants}}});
    await prisma.$disconnect();
  }
});
