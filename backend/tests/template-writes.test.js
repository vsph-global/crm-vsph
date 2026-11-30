import test from "node:test";
import assert from "node:assert/strict";
import {writeTemplate} from "../src/lib/templateWrites.js";
function fixture({fail=false}={}){
 let rows=[{email_template_id:"a",tenant_fk:"one",is_default:true},{email_template_id:"b",tenant_fk:"two",is_default:true}];
 const events=[];
 const db={$transaction:async fn=>{
   let working=structuredClone(rows);
   const tx={$queryRaw:async(strings,tenant)=>{events.push("lock");assert.match(strings.join("?"),/FOR UPDATE/);assert.equal(tenant,"one");return [{tenant_id:tenant}];},email_template:{
     findFirst:async({where})=>working.find(r=>r.email_template_id===where.email_template_id&&r.tenant_fk===where.tenant_fk),
     updateMany:async({where,data})=>{events.push("clear");for(const row of working)if(row.tenant_fk===where.tenant_fk&&row.is_default&&row.email_template_id!==where.email_template_id?.not)Object.assign(row,data);},
     create:async({data})=>{events.push("create");if(fail)throw Error("Synthetic failure");const row={...data,email_template_id:"c"};working.push(row);return row;},
     update:async({where,data})=>{events.push("update");const row=working.find(r=>r.email_template_id===where.email_template_id&&r.tenant_fk===where.tenant_fk);Object.assign(row,data);return row;}
   }};
   const result=await fn(tx);rows=working;return result;
 }};
 return {db,events,rows:()=>rows};
}
test("default write takes tenant lock before clearing and preserves other tenants",async()=>{
 const f=fixture();
 await writeTemplate(f.db,"one",{data:{name:"New",is_default:true}});
 assert.deepEqual(f.events,["lock","clear","create"]);
 assert.deepEqual(f.rows().filter(r=>r.is_default).map(r=>r.email_template_id),["b","c"]);
});
test("failed default creation rolls back the old default",async()=>{
 const f=fixture({fail:true});
 await assert.rejects(writeTemplate(f.db,"one",{data:{is_default:true}}),/Synthetic failure/);
 assert.equal(f.rows()[0].is_default,true);
});
test("foreign edit fails before clearing any defaults",async()=>{
 const f=fixture();
 await assert.rejects(writeTemplate(f.db,"one",{id:"b",data:{is_default:true}}),error=>error.status===404);
 assert.deepEqual(f.events,["lock"]);
});
