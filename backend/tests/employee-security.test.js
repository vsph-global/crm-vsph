import test from "node:test";
import assert from "node:assert/strict";
import {clientUserSelect,protectedEmployeeError,invitationTargetError} from "../src/lib/employeeSecurity.js";
import {sendInvitationEmail} from "../src/services/email.service.js";
test("employee response allowlist contains no credentials",()=>{
 assert.equal(Object.hasOwn(clientUserSelect,"user_password"),false);
 assert.equal(clientUserSelect.user_id,true);
});
test("owner and platform records cannot be demoted, deactivated or deleted as ordinary employees",()=>{
 const owner={user_role:"ADMIN",user_is_tenant_owner:true};
 assert.ok(protectedEmployeeError(owner,{user_role:"USER"}));
 assert.ok(protectedEmployeeError(owner,{user_status:false}));
 assert.ok(protectedEmployeeError(owner,{user_status:0}));
 assert.ok(protectedEmployeeError(owner,{},true));
 assert.equal(protectedEmployeeError(owner,{user_role:"ADMIN",user_status:true}),null);
 assert.ok(protectedEmployeeError({user_role:"SUPER_ADMIN"}));
});
test("invitation rejects existing credentials, foreign tenants, platform roles and owner mutation",()=>{
 const employee={tenant_fk:"a",user_role:"USER"};
 assert.ok(invitationTargetError({...employee,user_password:"synthetic-hash"},"a","USER"));
 assert.ok(invitationTargetError(employee,"b","USER"));
 assert.ok(invitationTargetError(employee,"a","SUPER_ADMIN"));
 assert.ok(invitationTargetError(employee,"a","ADMIN",{requireMatchingRole:true}));
 const owner={tenant_fk:"a",user_role:"ADMIN",user_is_tenant_owner:true};
 assert.ok(invitationTargetError(owner,"a","ADMIN"));
 assert.equal(invitationTargetError(owner,"a","ADMIN",{allowPendingOwner:true}),null);
});
test("direct-account mail ignores supplied password in both text and HTML",async()=>{
 const savedFetch=globalThis.fetch, savedKey=process.env.RESEND_API_KEY;
 try{
   process.env.RESEND_API_KEY="synthetic";
   globalThis.fetch=async(url,options)=>{
     assert.equal(url,"https://api.resend.com/emails");
     const body=JSON.parse(options.body);
     assert.ok(body.text.includes("approved secure channel"));
     assert.ok(body.html.includes("approved secure channel"));
     assert.equal(JSON.stringify(body).includes("synthetic-credential-never-send"),false);
     return {ok:true};
   };
   assert.equal((await sendInvitationEmail({to:"employee@example.test",name:"Synthetic",organizationName:"Test",inviteUrl:"https://example.test/login",isDirectAccount:true,password:"synthetic-credential-never-send"})).delivered,true);
 }finally{globalThis.fetch=savedFetch;if(savedKey===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=savedKey;}
});


test("invitation mail preserves the configured one-time URL and escapes notification text",async()=>{
 const savedFetch=globalThis.fetch,savedKey=process.env.RESEND_API_KEY;
 const inviteUrl="https://crm.example.test/accept-invite?token=synthetic%20token&source=mail";
 try{
  process.env.RESEND_API_KEY="synthetic";
  let calls=0;
  globalThis.fetch=async(url,options)=>{
   calls++;assert.equal(url,"https://api.resend.com/emails");const body=JSON.parse(options.body);
   assert.ok(body.text.includes(inviteUrl));assert.ok(body.html.includes('href="https://crm.example.test/accept-invite?token=synthetic%20token&amp;source=mail"'));
   assert.ok(body.html.includes("Set your password &amp; activate account"));assert.ok(body.html.includes("Synthetic &lt;name&gt;"));assert.ok(body.html.includes("Research &amp; Development"));assert.ok(!body.html.includes("&lt;b&gt;"));return {ok:true};
  };
  assert.equal((await sendInvitationEmail({to:"employee@example.test",name:"Synthetic <name>",organizationName:"Research & Development",inviteUrl})).delivered,true);assert.equal(calls,1);
 }finally{globalThis.fetch=savedFetch;if(savedKey===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=savedKey;}
});
