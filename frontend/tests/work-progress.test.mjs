import test from 'node:test';
import assert from 'node:assert/strict';
import {completionRate,organizationWork} from '../src/components/team/workProgress.js';
const fixture={scope:'ORGANIZATION',total:4,byStatus:{TODO:1,IN_PROGRESS:0,BLOCKED:0,COMPLETED:3},overdue:1,averageProgress:0,byUser:[{user_id:'a',user_name:'A',total:3,completed:2,overdue:1,averageProgress:0},{user_id:null,user_name:'Unassigned',total:1,completed:1,overdue:0,averageProgress:0}]};
test('completion is independent of recorded progress and includes unassigned tasks',()=>{
 const work=organizationWork(fixture);
 assert.equal(work.completion,75);assert.equal(work.averageProgress,0);assert.equal(work.byUser[0].completion,67);assert.equal(work.byUser[1].completion,100);assert.equal(work.byUser[1].user_id,null);assert.equal(work.overdue,1);assert.equal(fixture.completed,undefined);
});
test('zero denominator is not a percentage; zero recorded progress remains valid',()=>{
 assert.equal(completionRate(0,0),null);assert.equal(completionRate(0,4),0);
 const work=organizationWork({scope:'ORGANIZATION',total:0,byStatus:{TODO:0,IN_PROGRESS:0,BLOCKED:0,COMPLETED:0},overdue:0,averageProgress:0,byUser:[]});
 assert.equal(work.completion,null);assert.equal(work.total,0);
});
test('invalid, missing, personal or inconsistent aggregates are unavailable, not fabricated zeros',()=>{
 for(const raw of [null,{}, {...fixture,scope:'PERSONAL'},{...fixture,byStatus:{COMPLETED:3}},{...fixture,total:5},{...fixture,averageProgress:101},{...fixture,overdue:2},{...fixture,byUser:[]},{...fixture,byUser:[{...fixture.byUser[0],completed:4},fixture.byUser[1]]}])assert.equal(organizationWork(raw),null);
});
