import test from "node:test";
import assert from "node:assert/strict";
import {inviteRoles,allGrants,employeeGrants,mayManageEmployee,grantPayload,grantSummary,equalGrants,describeGrantDraft} from "../src/components/team/accessDraft.js";
test("owner may invite admin, ordinary admin cannot and other actors cannot invite",()=>{
 assert.ok(inviteRoles("ORG_SUPER_ADMIN").includes("ADMIN"));
 assert.equal(inviteRoles("ORG_ADMIN").includes("ADMIN"),false);
 assert.deepEqual(inviteRoles("EMPLOYEE"),[]);
 assert.deepEqual(inviteRoles("PLATFORM_SUPERADMIN"),[]);
});
test("target guards distinguish employee peer admin owner and platform role",()=>{
 assert.equal(mayManageEmployee("ORG_ADMIN",{user_role:"USER"}),true);
 assert.equal(mayManageEmployee("ORG_ADMIN",{user_role:"ADMIN"}),false);
 assert.equal(mayManageEmployee("ORG_SUPER_ADMIN",{user_role:"ADMIN"}),true);
 assert.equal(mayManageEmployee("ORG_SUPER_ADMIN",{user_role:"ADMIN",user_is_tenant_owner:true}),false);
 assert.equal(mayManageEmployee("ORG_SUPER_ADMIN",{user_role:"SUPER_ADMIN"}),false);
 assert.equal(mayManageEmployee("EMPLOYEE",{user_role:"USER"}),false);
});
test("legacy full, dashboard-only and explicit empty action arrays stay distinct",()=>{
 assert.deepEqual(grantSummary(allGrants()),{modules:6,actions:24});
 assert.deepEqual(employeeGrants({modules:[]}),{});
 const grants=employeeGrants({modules:["TASKS","CONTACTS"],moduleActions:{TASKS:[],CONTACTS:["VIEW"]}});
 assert.deepEqual(grantPayload(grants),{modules:["TASKS","CONTACTS"],permissions:{TASKS:[],CONTACTS:["VIEW"]}});
 assert.ok(equalGrants({TASKS:["EDIT","VIEW"]},{TASKS:["VIEW","EDIT"]}));
 assert.equal(equalGrants({TASKS:[]},{}),false);
});

test("permission review distinguishes stored admin grants, full, dashboard and explicit empty grants",()=>{
 assert.deepEqual(describeGrantDraft(allGrants(),"USER"),{modules:6,actions:24,mode:"full",admin:false});
 assert.deepEqual(describeGrantDraft({},"USER"),{modules:0,actions:0,mode:"dashboard",admin:false});
 assert.deepEqual(describeGrantDraft({TASKS:[]},"USER"),{modules:1,actions:0,mode:"custom",admin:false});
 assert.deepEqual(describeGrantDraft({TASKS:["VIEW"]},"ADMIN"),{modules:1,actions:1,mode:"custom",admin:true});
 assert.deepEqual(grantPayload({TASKS:[]}),{modules:["TASKS"],permissions:{TASKS:[]}});
});
