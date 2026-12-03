import {renderVisualBlocks} from "../src/lib/visualTemplate.js";
import test from "node:test";
import assert from "node:assert/strict";
import {prisma} from "../src/lib/prisma.js";
import {writeTemplate,duplicateTemplate,createVisualUpgrade} from "../src/lib/templateWrites.js";
const enabled=process.env.RUN_DB_TESTS==="1";
test("real database serializes concurrent defaults and rolls back failed replacement",{skip:!enabled},async()=>{
 const stamp=Date.now().toString(36);
 const tenants=[];
 try{
  for(const suffix of ["A","B"]){
   tenants.push(await prisma.tenant.create({data:{tenant_name:"Synthetic template test "+suffix,tenant_code:"TWT"+stamp+suffix}}));
  }
  const [one,two]=tenants.map(t=>t.tenant_id);
  const data=name=>({name,subject:"Synthetic",body_html:"<p>Synthetic</p>",is_default:true});
  const prior=await writeTemplate(prisma,one,{data:data("Prior")});
  const other=await writeTemplate(prisma,two,{data:data("Other")});
  await assert.rejects(writeTemplate(prisma,one,{data:{...data("Invalid"),name:null}}));
  assert.equal((await prisma.email_template.findUnique({where:{email_template_id:prior.email_template_id}})).is_default,true);
  const results=await Promise.all([writeTemplate(prisma,one,{data:data("Concurrent A")}),writeTemplate(prisma,one,{data:data("Concurrent B")})]);
  assert.equal(results.length,2);
  assert.equal(await prisma.email_template.count({where:{tenant_fk:one,is_default:true}}),1);
  assert.equal((await prisma.email_template.findUnique({where:{email_template_id:other.email_template_id}})).is_default,true);
  await assert.rejects(writeTemplate(prisma,one,{id:other.email_template_id,data:{is_default:true}}),error=>error.status===404);
  assert.equal(await prisma.email_template.count({where:{tenant_fk:one,is_default:true}}),1);
  const legacy=await prisma.email_template.create({data:{tenant_fk:one,name:"Legacy",subject:"Legacy subject",body_html:"<p>Legacy</p>"}});
  assert.equal(legacy.status,"READY");
  const draft=await writeTemplate(prisma,one,{data:{status:"DRAFT"}});
  assert.equal(draft.status,"DRAFT");assert.equal(draft.body_html,"");
  await assert.rejects(writeTemplate(prisma,one,{id:draft.email_template_id,data:{status:"READY"}}),error=>error.status===400);
  await assert.rejects(writeTemplate(prisma,two,{id:draft.email_template_id,data:{status:"READY"}}),error=>error.status===404);
  const ready=await writeTemplate(prisma,one,{id:draft.email_template_id,data:{status:"READY",subject:"Ready",body_html:"<p>Ready</p>",is_default:true}});
  assert.equal(ready.is_default,true);
  await assert.rejects(writeTemplate(prisma,one,{id:ready.email_template_id,data:{status:"DRAFT"}}),error=>error.status===400);
  const demoted=await writeTemplate(prisma,one,{id:ready.email_template_id,data:{status:"DRAFT",is_default:false}});
  assert.equal(demoted.status,"DRAFT");assert.equal(demoted.is_default,false);
  assert.equal(legacy.category,"UNCATEGORIZED");
  await writeTemplate(prisma,one,{id:legacy.email_template_id,data:{category:"FINANCE"}});
  const copy=await duplicateTemplate(prisma,one,legacy.email_template_id);
  assert.notEqual(copy.email_template_id,legacy.email_template_id);assert.equal(copy.category,"FINANCE");assert.equal(copy.status,"DRAFT");assert.equal(copy.is_default,false);
  await assert.rejects(duplicateTemplate(prisma,two,legacy.email_template_id),e=>e.status===404);
  const original=await prisma.email_template.findUnique({where:{email_template_id:legacy.email_template_id}});
  const expected=Object.fromEntries(["name","subject","body_html","body_text","status","category","is_default","updated_at"].map(k=>[k,k==="updated_at"?original[k].toISOString():original[k]]));
  const candidate={name:"Visual copy",subject:"Synthetic",...renderVisualBlocks([{type:"paragraph",text:"New"}]),status:"READY",is_default:true};
  const upgraded=await createVisualUpgrade(prisma,one,original.email_template_id,candidate,expected);
  assert.notEqual(upgraded.email_template_id,original.email_template_id);assert.equal(upgraded.status,"DRAFT");assert.equal(upgraded.is_default,false);
  assert.deepEqual(await prisma.email_template.findUnique({where:{email_template_id:original.email_template_id}}),original);
  await assert.rejects(createVisualUpgrade(prisma,two,original.email_template_id,candidate,expected),e=>e.status===404);
  await assert.rejects(createVisualUpgrade(prisma,one,original.email_template_id,{...candidate,body_html:candidate.body_html+" "},expected),e=>e.status===400);
  await writeTemplate(prisma,one,{id:original.email_template_id,data:{subject:"Changed"},expected});
  await assert.rejects(createVisualUpgrade(prisma,one,original.email_template_id,candidate,expected),e=>e.status===409);
  await assert.rejects(writeTemplate(prisma,one,{id:original.email_template_id,data:{is_default:true},expected}),e=>e.status===409);
  assert.equal((await prisma.email_template.findUnique({where:{email_template_id:original.email_template_id}})).subject,"Changed");
 }finally{
  const ids=tenants.map(t=>t.tenant_id);
  await prisma.email_template.deleteMany({where:{tenant_fk:{in:ids}}});
  await prisma.tenant.deleteMany({where:{tenant_id:{in:ids}}});
  await prisma.$disconnect();
 }
});
