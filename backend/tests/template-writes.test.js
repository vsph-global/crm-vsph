import test from "node:test";
import assert from "node:assert/strict";
import {writeTemplate} from "../src/lib/templateWrites.js";
function fixture({fail=false}={}){
 let rows=[{email_template_id:"a",tenant_fk:"one",name:"Prior",subject:"Subject",body_html:"<p>Hi</p>",is_default:true,status:"READY"},{email_template_id:"b",tenant_fk:"two",name:"Other",subject:"Subject",body_html:"<p>Hi</p>",is_default:true,status:"READY"}];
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
 await writeTemplate(f.db,"one",{data:{name:"New",subject:"Subject",body_html:"<p>Hi</p>",is_default:true}});
 assert.deepEqual(f.events,["lock","clear","create"]);
 assert.deepEqual(f.rows().filter(r=>r.is_default).map(r=>r.email_template_id),["b","c"]);
});
test("failed default creation rolls back the old default",async()=>{
 const f=fixture({fail:true});
 await assert.rejects(writeTemplate(f.db,"one",{data:{name:"New",subject:"Subject",body_html:"<p>Hi</p>",is_default:true}}),/Synthetic failure/);
 assert.equal(f.rows()[0].is_default,true);
});
test("foreign edit fails before clearing any defaults",async()=>{
 const f=fixture();
 await assert.rejects(writeTemplate(f.db,"one",{id:"b",data:{is_default:true}}),error=>error.status===404);
 assert.deepEqual(f.events,["lock"]);
});

test("draft save and promotion enforce default invariants atomically",async()=>{
 const f=fixture();const draft=await writeTemplate(f.db,"one",{data:{status:"DRAFT"}});assert.equal(draft.name,"Untitled template");assert.equal(draft.subject,"");assert.equal(draft.is_default,false);
 await assert.rejects(writeTemplate(f.db,"one",{id:draft.email_template_id,data:{is_default:true}}),/draft cannot/);
 await assert.rejects(writeTemplate(f.db,"one",{id:draft.email_template_id,data:{status:"READY"}}),/Subject is required/);
 await assert.rejects(writeTemplate(f.db,"one",{id:"a",data:{status:"DRAFT"}}),/Unset the default/);
 assert.equal(f.rows().find(t=>t.email_template_id==="a").is_default,true);
 await writeTemplate(f.db,"one",{id:draft.email_template_id,data:{status:"READY",subject:"Hello",body_html:"<p>Ready</p>",is_default:true}});
 assert.equal(f.rows().filter(t=>t.tenant_fk==="one"&&t.is_default).length,1);
});
