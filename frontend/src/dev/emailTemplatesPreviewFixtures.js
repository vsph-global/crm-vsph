// EMAIL_TEMPLATES_DEV_FIXTURE — synthetic data only; never imported by production.
import { renderVisualBlocks, readVisualBlocks, templateSnapshot } from "../components/template/visualTemplate.js";
import { redesignedBuiltIns, redesignedStarters } from './redesignedEmailTemplateFixtures.js';
const entries=[
["Welcome New Client","Welcome to {{company_name}}!","Welcome aboard. We look forward to working with you."],
["Account Created","Your {{company_name}} account is ready","Your account is ready to use."],
["Contract / Agreement","Contract for your review - {{company_name}}","Please review the agreement."],
["Feedback Request","We value your feedback - {{company_name}}","We would appreciate your feedback."],
["Follow Up","Following up - {{company_name}}","I wanted to follow up on our recent conversation."],
["Introduction / Cold Outreach","Introduction from {{company_name}}","We would like to introduce our services."],
["Invoice / Payment Reminder","Invoice Reminder from {{company_name}}","Please review your invoice."],
["Meeting Confirmation","Your meeting is confirmed - {{company_name}}","We look forward to the meeting."],
["Meeting Request","Meeting Request - {{company_name}}","Please let us know a convenient time."],
["Newsletter / Update","News from {{company_name}}","Here are our latest updates."],
["Password Reset","Reset your {{company_name}} password","Contact your administrator for help."],
["Project Update","Project Update - {{company_name}}","Here is a summary of the project."],
["Proposal / Quote","Your proposal from {{company_name}}","Please review the proposal."],
["Task Assignment","New task assigned - {{company_name}}","A task has been assigned to you."],
["Thank You","Thank you - {{company_name}}","Thank you for your time."],
["Custom HTML","A custom communication","This is an independently authored sample."],
["Scaffolded example","A starter email",""]
];
const clone=value=>structuredClone(value);
const categories=["ONBOARDING","ACCOUNT_SECURITY","SALES_OUTREACH","CLIENT_RELATIONS","SALES_OUTREACH","SALES_OUTREACH","FINANCE","OPERATIONS","SALES_OUTREACH","MARKETING","ACCOUNT_SECURITY","OPERATIONS","SALES_OUTREACH","OPERATIONS","CLIENT_RELATIONS"];
export const EMAIL_TEMPLATE_PREVIEW_SESSION=Object.freeze({vsph_user_id:"preview-template-user",vsph_user_name:"Demo User",vsph_user_email:"demo@example.invalid",vsph_user_role:"ADMIN",vsph_org_role:"ORG_ADMIN",vsph_user_owner:"false"});
const sample=(entry,i)=>({email_template_id:"preview-template-"+(i+1),name:entry[0],subject:entry[1],body_html:'<!doctype html><html><body style="margin:0"><table width="100%" role="presentation"><tr><td style="background:#00255A;color:#fff;padding:24px">VSPH</td></tr><tr><td style="padding:24px"><h1>'+entry[0]+'</h1>'+(entry[2]?'<p>Hello {{contact_firstname}},</p><p>'+entry[2]+'</p><p>{{employee_name}}</p>':'')+'</td></tr></table></body></html>',body_text:entry[2]||null,is_default:i===0,status:"READY",category:categories[i]??"UNCATEGORIZED",created_at:"2026-11-24T00:00:00Z",updated_at:new Date(Date.UTC(2026,11,1)-i*86400000).toISOString()});
export function createEmailTemplatesPreviewStore({empty=false,failFirst=false,failSave=false,viewer=false,long=false,previewCases=false,drafts=false,starters=false,visual=false}={}){
  let records=empty?[]:entries.map((entry,i)=>{
    const record=sample(entry,i),design=redesignedBuiltIns.find(t=>t.name===record.name);
    return design?{...record,subject:design.subject,body_html:design.html,body_text:design.text,category:design.category,is_default:design.is_default}:record;
  }),sequence=records.length+1,failList=failFirst,failWrite=failSave;
  if(starters&&!empty)records.push(...redesignedStarters.map((design,i)=>({...sample([design.name,design.subject,design.text],301+i),body_html:design.html,body_text:design.text,category:design.category,status:"DRAFT",is_default:false})));
  if(visual&&!empty)records.push({...sample(["Visual welcome","Hello {{contact_firstname}}",""],401),...renderVisualBlocks([{type:"heading",text:"Visual welcome"},{type:"paragraph",text:"Hello {{contact_firstname}},"}]),status:"DRAFT"});
  if(long&&!empty)records.push(sample(["An unusually long reusable email template name ".repeat(6),"A subject containing very long content ".repeat(10),"Long body ".repeat(200)],100));
  if(drafts&&!empty){
    records.push({...sample(["Blank draft","",""],201),status:"DRAFT",body_html:"",body_text:null});
    records.push({...sample(["Onboarding draft","Welcome {{contact_firstname}}",""],202),status:"DRAFT"});
  }
  if(previewCases&&!empty){
    records.push({...sample(["Blank preview example","",""],101),body_html:"",body_text:null,status:"DRAFT"});
    records.push({...sample(["Unsafe markup example","Inspect {{unknown_variable}}",""],102),body_html:'<html><head><meta http-equiv="refresh" content="0;url=https://preview-probe.invalid/refresh"><style>body{background-image:url(https://preview-probe.invalid/css)}</style></head><body><p>Safe visible message</p><script>parent.postMessage("unsafe-executed","*")</script><img src="https://preview-probe.invalid/pixel" onerror="parent.postMessage(\'unsafe-executed\',\'*\')"><a href="https://preview-probe.invalid/link">Unsafe destination</a><form action="https://preview-probe.invalid/form"><input></form><iframe src="https://preview-probe.invalid/frame"></iframe></body></html>'});
    records.push({...sample(["Oversized preview example","Bounded render",""],103),body_html:"x".repeat(1024*1024+1)});
  }
  const ok=data=>({success:true,data:clone(data)});
  const bad=message=>({success:false,message});
  async function request(method,endpoint,data){
    const path=endpoint.split("?")[0];
    if(path==="/api/email-templates"&&method==="GET"){if(failList){failList=false;return bad("Simulated preview failure");}return ok(endpoint.includes("include_drafts=1")?records:records.filter(t=>t.status==="READY"));}
    const upgrade=/^\/api\/email-templates\/([^/]+)\/visual-upgrade$/.exec(path);
    if(upgrade&&method==="POST"){
      if(viewer)return bad("Forbidden.");if(failWrite){failWrite=false;return bad("Simulated preview failure");}
      const source=records.find(t=>t.email_template_id===upgrade[1]);if(!source)return bad("Template not found.");
      if(JSON.stringify(templateSnapshot(source))!==JSON.stringify(data?.expected))return bad("Template changed since it was opened. Reload before saving.");
      if(!readVisualBlocks(data)?.length)return bad("Invalid visual upgrade content.");
      const now=new Date().toISOString(),copy={...source,name:data.name?.trim()||"Untitled template",subject:data.subject?.trim()||"",category:data.category,body_html:data.body_html,body_text:data.body_text,email_template_id:"preview-template-new-"+sequence++,status:"DRAFT",is_default:false,created_at:now,updated_at:now};records=[...records,copy];return ok(copy);
    }
    const duplicate=/^\/api\/email-templates\/([^/]+)\/duplicate$/.exec(path);
    if(duplicate&&method==="POST"){
      if(viewer)return bad("Forbidden.");
      if(failWrite){failWrite=false;return bad("Simulated preview failure");}
      const source=records.find(t=>t.email_template_id===duplicate[1]);if(!source)return bad("Template not found.");
      const now=new Date().toISOString(),copy={...source,email_template_id:"preview-template-new-"+sequence++,name:[...source.name].slice(0,184).join("")+" (copy)",status:"DRAFT",is_default:false,created_at:now,updated_at:now};
      records=[...records,copy];return ok(copy);
    }
    const match=/^\/api\/email-templates\/([^/]+)$/.exec(path);
    if(!match&&path!=="/api/email-templates")throw new Error("Outside email templates preview scope: "+path);
    if(method==="GET"&&match){const record=records.find(t=>t.email_template_id===match[1]);return record?ok(record):bad("Template not found.");}
    if(viewer)return bad("Forbidden.");
    if(failWrite){failWrite=false;return bad("Simulated preview failure");}
    if(method==="POST"&&!match||method==="PUT"&&match){
      if(!data)return bad("Invalid template.");
      const existing=match&&records.find(t=>t.email_template_id===match[1]);
      if(match&&!existing)return bad("Template not found.");
      if(existing&&data.expected!==undefined&&JSON.stringify(templateSnapshot(existing))!==JSON.stringify(data.expected))return bad("Template changed since it was opened. Reload before saving.");
      const status=data.status??existing?.status??"READY";
      if(!["READY","DRAFT"].includes(status))return bad("Invalid template status.");
      const merged={...existing,...data,status};
      if(status==="READY"&&!["name","subject","body_html"].every(k=>typeof merged[k]==="string"&&merged[k].trim()))return bad("Name, subject and HTML are required.");
      if(status==="DRAFT"&&(data.is_default===true||existing?.is_default&&data.is_default!==false))return bad("A draft cannot be the default template.");
      const now=new Date().toISOString();
      const next={email_template_id:existing?.email_template_id||"preview-template-new-"+sequence++,name:merged.name?.trim()||"Untitled template",subject:merged.subject?.trim()||"",body_html:merged.body_html||"",body_text:merged.body_text??null,category:merged.category??"UNCATEGORIZED",status,is_default:status==="READY"&&Boolean(merged.is_default),created_at:existing?.created_at||now,updated_at:now};
      if(next.is_default)records=records.map(t=>({...t,is_default:false}));
      records=existing?records.map(t=>t.email_template_id===next.email_template_id?next:t):[...records,next];
      return ok(next);
    }
    if(method==="DELETE"&&match){if(!records.some(t=>t.email_template_id===match[1]))return bad("Template not found.");records=records.filter(t=>t.email_template_id!==match[1]);return ok(null);}
    throw new Error("Unsupported email templates preview operation.");
  }
  return {request};
}
