import test from "node:test";
import assert from "node:assert/strict";
import {serializeOpportunity} from "../src/lib/opportunityRead.js";
const row={tenant_fk:"a",opportunity_owner_fk:"user",opportunity_owner:{tenant_fk:"a",user_name:"Owner"},opportunity_account_fk:"account",opportunity_account:{tenant_fk:"a",account_name:"Alpha",account_deleted_at:null},opportunity_contact_fk:"contact",opportunity_contact:{tenant_fk:"a",contact_firstname:"Riya",contact_lastname:"Sharma",contact_deleted_at:null}};
const actor=grants=>({role:"SALES",user_module_access:grants});
test("explicit grants protect linked labels and view-only IDs",()=>{
 const restricted=serializeOpportunity(row,actor("OPPORTUNITIES:VIEW"));
 for(const k of ["opportunity_account","opportunity_contact","opportunity_account_fk","opportunity_contact_fk"])assert.equal(restricted[k],null);
 const full=serializeOpportunity(row,actor("OPPORTUNITIES:VIEW|ACCOUNTS:VIEW|CONTACTS:VIEW"));
 assert.deepEqual(full.opportunity_account,{account_name:"Alpha"});
 assert.deepEqual(full.opportunity_contact,{contact_firstname:"Riya",contact_lastname:"Sharma"});
 const edit=serializeOpportunity(row,actor("OPPORTUNITIES:VIEW,EDIT"));
 assert.equal(edit.opportunity_account,null);assert.equal(edit.opportunity_account_fk,"account");
});
test("cross-tenant and deleted relations cannot leak even to platform admins",()=>{
 const bad={...row,opportunity_owner:{...row.opportunity_owner,tenant_fk:"b"},opportunity_account:{...row.opportunity_account,tenant_fk:"b"},opportunity_contact:{...row.opportunity_contact,contact_deleted_at:new Date()}};
 const result=serializeOpportunity(bad,{role:"SUPER_ADMIN"});
 for(const k of ["opportunity_owner","opportunity_owner_fk","opportunity_account","opportunity_account_fk","opportunity_contact","opportunity_contact_fk"])assert.equal(result[k],null);
});
