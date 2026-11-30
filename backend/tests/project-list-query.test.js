import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProjectListQuery,ProjectQueryError} from '../src/lib/projectListQuery.js';
const tenant={tenant_fk:'tenant-a'};
test('legacy defaults, picker limit and tenant scope',()=>{
  const q=buildProjectListQuery({},tenant);
  assert.equal(q.page,1);assert.equal(q.limit,20);assert.equal(q.skip,0);
  assert.deepEqual(q.where,{tenant_fk:'tenant-a',project_deleted_at:null});
  assert.deepEqual(q.orderBy,[{project_created_at:'desc'},{project_id:'asc'}]);
  assert.equal(buildProjectListQuery({limit:'100',tenant_fk:'foreign'},tenant).limit,100);
  assert.equal(buildProjectListQuery({tenant_fk:'foreign'},tenant).where.tenant_fk,'tenant-a');
});
test('compound search, enum, location and inclusive UTC date bounds',()=>{
  const q=buildProjectListQuery({page:'2',limit:'5',search:'Atlas',type:'INBOUND',status:'ACTIVE',location:' Mumbai ',dateFrom:'2026-11-01',dateTo:'2026-11-30',sort:'date_asc'},tenant);
  assert.equal(q.skip,5);
  assert.deepEqual(q.where,{...tenant,project_deleted_at:null,OR:[{project_name:{contains:'Atlas'}},{project_location:{contains:'Atlas'}}],project_type:'INBOUND',project_is_active:'ACTIVE',project_location:{contains:'Mumbai'},project_date:{gte:new Date('2026-11-01T00:00:00.000Z'),lte:new Date('2026-11-30T23:59:59.999Z')}});
  assert.deepEqual(q.orderBy,[{project_date:'asc'},{project_id:'asc'}]);
});
test('nullable values and supported sort modes',()=>{
  assert.deepEqual(buildProjectListQuery({type:'unset',status:'unset'},tenant).where,{...tenant,project_deleted_at:null,project_type:null,project_is_active:null});
  for(const sort of ['created_desc','created_asc','name_asc','name_desc','date_asc','date_desc','updated_desc'])assert.deepEqual(buildProjectListQuery({sort},tenant).orderBy[1],{project_id:'asc'});
});
test('malformed scalars, enum values, dates and unbounded pages rejected',()=>{
  for(const query of [{page:'0'},{page:'1.5'},{page:'1e3'},{page:'1000000',limit:'1000'},{limit:'1001'},{search:['a','b']},{search:'x'.repeat(201)},{location:{}},{type:'OTHER'},{status:'SUSPENDED'},{sort:'constructor'},{dateFrom:'2026-02-30'},{dateTo:'2026-11-01T12:00:00Z'},{dateFrom:'2026-12-01',dateTo:'2026-11-01'},{status:['ACTIVE','INACTIVE']}])assert.throws(()=>buildProjectListQuery(query,tenant),ProjectQueryError);
});
