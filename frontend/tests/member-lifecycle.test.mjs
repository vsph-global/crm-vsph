import test from 'node:test';
import assert from 'node:assert/strict';
import {memberLifecycleOptions,lifecyclePatch,mergeLifecycleResult} from '../src/components/team/memberLifecycle.js';
const member={user_id:'employee',user_role:'DATA',user_status:true,pendingInvitation:null};
const admin={...member,user_id:'admin',user_role:'ADMIN'};
test('owner, admin, self, platform and employee boundaries',()=>{
 const allowed=memberLifecycleOptions('ORG_ADMIN','admin',member);
 assert.equal(allowed.status,'deactivate');assert.ok(allowed.roles.includes('SALES'));assert.ok(!allowed.roles.includes('ADMIN'));
 for(const [role,id,target] of [['ORG_ADMIN','admin',admin],['ORG_ADMIN','other',admin],['ORG_SUPER_ADMIN','admin',{...admin,user_is_tenant_owner:true}],['ORG_SUPER_ADMIN','admin',{...member,user_role:'SUPER_ADMIN'}],['EMPLOYEE','other',member],['PLATFORM_SUPERADMIN','other',member],['ORG_ADMIN','admin',null]]){
  assert.deepEqual(memberLifecycleOptions(role,id,target),{roles:[],status:null,resend:false});
 }
 assert.ok(memberLifecycleOptions('ORG_SUPER_ADMIN','owner',admin).roles.includes('ADMIN'));
 assert.equal(memberLifecycleOptions('ORG_ADMIN','admin',{...member,user_status:false}).status,'activate');
 assert.equal(memberLifecycleOptions('ORG_ADMIN','admin',{...member,pendingInvitation:{id:'pending'}}).resend,true);
});
test('reject forbidden and unchanged edits; narrowly scoped patches',()=>{
 const o=memberLifecycleOptions('ORG_ADMIN','admin',member);
 assert.equal(lifecyclePatch(o,member,'role','ADMIN'),null);
 assert.equal(lifecyclePatch(o,member,'role','DATA'),null);
 assert.deepEqual(lifecyclePatch(o,member,'role','SALES'),{user_role:'SALES'});
 assert.equal(lifecyclePatch(o,member,'activate'),null);
 assert.deepEqual(lifecyclePatch(o,member,'deactivate'),{user_status:false});
});
test('merge preserves unrelated fields and invitation revocation contract',()=>{
 const e={...member,pendingInvitation:{id:'pending'},modules:['TASKS']};
 assert.equal(mergeLifecycleResult(e,{user_role:'SALES'},{user_role:'SALES'}).pendingInvitation,null);
 assert.equal(mergeLifecycleResult(e,{user_status:false},{user_status:false}).pendingInvitation,null);
 assert.deepEqual(mergeLifecycleResult(e,{user_status:true},{user_status:true}).pendingInvitation,e.pendingInvitation);
 assert.deepEqual(mergeLifecycleResult(e,{user_role:'SALES'},{user_role:'SALES'}).modules,['TASKS']);
});
