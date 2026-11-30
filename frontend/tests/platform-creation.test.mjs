import test from "node:test";
import assert from "node:assert/strict";
import {tenantDraft,tenantPayload,tenantErrors,userDraft,userTargetTenant,userPayload,userErrors} from "../src/components/superadmin/platformDraft.js";
test("internal organization creation matches active default; edit preserves custom plan and status",()=>{
 const draft=tenantDraft();
 assert.equal(draft.tenant_plan,"STARTER");assert.equal(draft.tenant_status,"ACTIVE");
 assert.equal("tenant_status" in tenantPayload(draft,false),false);
 assert.deepEqual(tenantPayload(tenantDraft({tenant_name:"A",tenant_code:"A",tenant_plan:"CUSTOM",tenant_status:"INACTIVE"}),true),{tenant_name:"A",tenant_code:"A",tenant_plan:"CUSTOM",tenant_status:"INACTIVE"});
 assert.deepEqual(Object.keys(tenantErrors(draft)),["tenant_name","tenant_code"]);
});
test("new employee defaults unchanged; edits never target a different tenant or carry a stored password",()=>{
 const record={tenant_fk:"original",user_name:"A",user_email:"a@example.test",user_role:"USER",user_status:false,user_password:"stored-hash"};
 const draft=userDraft(record);
 assert.equal(draft.user_password,"");assert.equal(draft.user_status,false);
 assert.equal(userTargetTenant({...draft,tenant_fk:"other"},record),"original");
 assert.equal("user_password" in userPayload(draft,true),false);
 assert.equal(userDraft(null,"a").user_role,"ADMIN");
 assert.ok(userErrors(draft,record,"other").tenant_fk);
});
test("create validates required identity, password and client roles without rewriting passwords",()=>{
 const draft={...userDraft(null,"a"),user_name:"A",user_email:"a@example.test",user_password:" exact password "};
 assert.deepEqual(userErrors(draft,null,"a"),{});
 assert.equal(userPayload(draft,false).user_password," exact password ");
 assert.ok(userErrors({...draft,user_role:"SUPER_ADMIN"},null,"a").user_role);
 assert.ok(userErrors({...draft,user_password:""},null,"a").user_password);
});
