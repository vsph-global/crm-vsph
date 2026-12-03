import test from 'node:test';
import assert from 'node:assert/strict';
import {memberStatus,memberCounts,filterMembers} from '../src/components/team/memberDirectory.js';
const members=Object.freeze([
 Object.freeze({user_id:'1',user_name:'Alex Morgan',user_email:'alex@example.invalid',user_status:true}),
 Object.freeze({user_id:'2',user_name:'Alex Morgan',user_email:'other@example.invalid',user_status:false}),
 Object.freeze({user_id:'3',user_name:'Taylor',user_email:'invite@example.invalid',user_status:true,pendingInvitation:{id:'pending'}}),
 Object.freeze({user_id:'4',user_name:null,user_email:'unknown@example.invalid',user_status:false}),
]);
test('status follows invitation precedence and counts each record once',()=>{
 assert.equal(memberStatus(members[2]),'invited');
 assert.deepEqual(memberCounts(members),{all:4,active:1,invited:1,inactive:2});
 assert.deepEqual(memberCounts([]),{all:0,active:0,invited:0,inactive:0});
});
test('search by name or email is case insensitive, trimmed, null safe and preserves duplicate names',()=>{
 assert.deepEqual(filterMembers(members,'  ALEX MORGAN ').map(x=>x.user_id),['1','2']);
 assert.deepEqual(filterMembers(members,'OTHER@EXAMPLE').map(x=>x.user_id),['2']);
 assert.deepEqual(filterMembers(members,'unknown').map(x=>x.user_id),['4']);
 assert.deepEqual(filterMembers(members,'   '),members);
 assert.deepEqual(filterMembers(members,'not present'),[]);
});
test('query and status are conjunctive without changing input or ordering',()=>{
 assert.deepEqual(filterMembers(members,'alex','active').map(x=>x.user_id),['1']);
 assert.deepEqual(filterMembers(members,'alex','invited'),[]);
 assert.deepEqual(filterMembers(members,'','invited'),[members[2]]);
 assert.deepEqual(filterMembers(members,'','inactive'),[members[1],members[3]]);
 assert.equal(filterMembers(members)[0],members[0]);
 assert.deepEqual(memberCounts(members),{all:4,active:1,invited:1,inactive:2});
});
