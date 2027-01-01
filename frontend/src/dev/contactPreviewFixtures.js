import { previewTaskList } from "./tasksPreviewFixtures.js";
// Synthetic data and an in-memory API; imported only by the Vite development preview.
import { MAX_ATTACHMENT_BYTES, MAX_ATTACHMENT_COUNT, validAttachmentName } from "../components/contact/emailAttachmentUtils.js";

function validPreviewAttachments(value) {
  if (value === undefined) return true;
  if (!Array.isArray(value) || value.length > MAX_ATTACHMENT_COUNT) return false;
  let total = 0;
  for (const item of value) {
    if (!item || !validAttachmentName(item.filename) || typeof item.content !== "string" ||
      Object.keys(item).some(key=>key!=="filename"&&key!=="content") ||
      item.content.length > 4*Math.ceil(MAX_ATTACHMENT_BYTES/3)) return false;
    try {
      const decoded = atob(item.content);
      total += decoded.length;
      if (!decoded.length || total > MAX_ATTACHMENT_BYTES || btoa(decoded)!==item.content) return false;
    } catch { return false; }
  }
  return true;
}
export const PREVIEW_USER = Object.freeze({ user_id: "preview-user", user_name: "Arjun Mehta" });
export const PREVIEW_SESSION = Object.freeze({
  vsph_user_id: PREVIEW_USER.user_id,
  vsph_user_name: PREVIEW_USER.user_name,
  vsph_user_email: "admin@northstar.example.com",
  vsph_user_role: "ADMIN",
  vsph_org_role: "ORG_ADMIN",
  vsph_user_owner: "false",
  vsph_profile_timezone: "Asia/Kolkata",
  vsph_avatar_color: "navy",
});
export const PREVIEW_SCENARIOS = Object.freeze([
  { id: "preview-contact-full", code: "CON-000021", label: "Full contact" },
  { id: "preview-contact-sparse", code: "CON-000022", label: "Minimal contact" },
  { id: "preview-contact-long", code: "CON-000023", label: "Long content" },
  { id: "preview-contact-reference", code: "CON-000003", label: "Reference layout" },
]);

const previewUsers=[{...PREVIEW_USER,user_role:"USER",user_status:true,tenant_fk:"preview-tenant"},{user_id:"preview-user-2",user_name:"Maya Rao",user_role:"USER",user_status:true,tenant_fk:"preview-tenant"}];
const copy = value => JSON.parse(JSON.stringify(value));
const account = { account_id: "preview-account-meridian", account_name: "Meridian Hospitality Group", account_email: "contact@meridian.example.com", account_phone: "+1 202-555-0101", account_website: "https://meridian.example.com", account_city: "Mumbai", account_country: "India", account_account_status: "ACTIVE" };
const campaigns = [
  { campaign_id: "preview-campaign-hospitality", campaign_name: "Hospitality Outreach 2026" },
  { campaign_id: "preview-campaign-renewal", campaign_name: "Enterprise Renewal Programme" },
];
const project = { project_id: "preview-project-digital", project_name: "Digital Transformation" };
const industry = { industry_id: "preview-industry-hospitality", industry_name: "Hospitality" };
const common = { contact_owner_fk: PREVIEW_USER.user_id, contact_owner: PREVIEW_USER, contact_status: "ACTIVE" };
const full = {
  ...common, contact_id: PREVIEW_SCENARIOS[0].id, contact_code: "CON-000021",
  contact_salutation: "MS", contact_firstname: "Priya", contact_middlename: "Anjali", contact_lastname: "Kapoor",
  contact_title: "Director", contact_designation: "Director of Operations", contact_role: "Decision maker",
  contact_department: "Operations", contact_partner_name: "Northstar Technologies", contact_reportsto: "Managing Director",
  contact_professional_email: "priya.kapoor@meridian.example.com", contact_personal_email: "priya@example.org",
  contact_phone: "+1 202-555-0102", contact_mobile: "+1 202-555-0103", contact_alternate_number: "+1 202-555-0104",
  contact_landline_number: "+1 202-555-0105", contact_fax_number: "+1 202-555-0106",
  contact_profile_link: "https://example.com/profile/priya", contact_navigator_link: "https://example.com/sales/priya",
  contact_account_fk: account.account_id, account: { account_name: account.account_name },
  contact_industry_fk: industry.industry_id, contact_industry: industry,
  contact_project_fk: project.project_id, contact_project: project,
  contact_campaign_fk: campaigns[0].campaign_id, contact_campaign: campaigns[0],
  contact_call_status: "CONNECTED", contact_email_status: "VALID", contact_phone_status: "VALID",
  contact_segment: "Enterprise", contact_level_field: "Senior management", contact_tpid: "TPID-2026-001", contact_employee_size: "250",
  contact_city: "Mumbai", contact_state: "Maharashtra", contact_country: "India",
  contact_account_billing_address: [{ billing_street: "101 Example Business Park", billing_city: "Mumbai", billing_state: "Maharashtra", billing_zip: "400051", billing_country: "India" }],
  contact_account_shipping_address: [{ shipping_street: "205 Example Corporate Avenue", shipping_city: "Pune", shipping_state: "Maharashtra", shipping_zip: "411057", shipping_country: "India" }],
  contact_pickup_date: "2026-11-30T00:00:00.000Z", contact_pickup_time: "10:00", contact_pickup_location: "Mumbai Airport",
  contact_drop_date: "2026-11-30T00:00:00.000Z", contact_drop_time: "11:30", contact_drop_location: "Meridian Corporate Office",
  opportunities: [
    { opportunity_id: "preview-opportunity-1", opportunity_name: "Enterprise CRM Implementation", opportunity_stage: "CONTRACT_OUT", opportunity_close_date: "2026-12-31T00:00:00.000Z" },
    { opportunity_id: "preview-opportunity-2", opportunity_name: "Customer Experience Analytics", opportunity_stage: "FOLLOW_UP", opportunity_close_date: "2027-01-15T00:00:00.000Z" },
  ],
};
const sparse = { ...common, contact_id: PREVIEW_SCENARIOS[1].id, contact_code: "CON-000022", contact_firstname: "Neel", contact_lastname: "Shah", opportunities: [] };
const reference = { ...common, contact_id: PREVIEW_SCENARIOS[3].id, contact_code: "CON-000003", contact_firstname: "Rakesh", contact_lastname: "Sharma", contact_professional_email: "rakesh@example.com", contact_call_status: "CONNECTED", opportunities: [] };
const long = {
  ...full, contact_id: PREVIEW_SCENARIOS[2].id, contact_code: "CON-000023",
  contact_salutation: "DR", contact_firstname: "Alexandria", contact_middlename: "Marie Elizabeth", contact_lastname: "Montgomery-Richardson",
  contact_designation: "Executive Vice President of International Operations and Strategic Partnerships",
  contact_professional_email: "alexandria.montgomery-richardson.international.operations@meridian.example.com",
  contact_profile_link: "https://example.com/people/alexandria-montgomery-richardson/international-operations-and-strategic-partnerships",
  contact_call_status: "PITCH_DONE", opportunities: [{ opportunity_id: "preview-opportunity-3", opportunity_name: "Multi-region Operational Intelligence and Customer Relationship Management Modernization", opportunity_stage: "CONTRACT_OUT" }],
};
const seedCalls = [
  { call_id: "preview-call-1", call_contact_fk: full.contact_id, call_subject: "Initial discovery call", call_description: "Discussed operational challenges, CRM requirements and integration with hospitality management systems. The client requested a technical proposal.", call_created_at: "2026-11-23T05:15:00.000Z", user: PREVIEW_USER },
  { call_id: "preview-call-2", call_contact_fk: full.contact_id, call_subject: "Technical requirements follow-up", call_description: "Confirmed role-based access, reporting dashboards and centralized customer data. Budget approval is pending.", call_created_at: "2026-11-24T05:12:00.000Z", user: PREVIEW_USER },
  ...Array.from({length: 8}, (_, index) => ({ call_id: "preview-long-call-"+index, call_contact_fk: long.contact_id, call_subject: "Stakeholder alignment and implementation discussion "+(index+1), call_description: "Reviewed regional operational requirements, integration dependencies, reporting ownership and stakeholder feedback. Documented next steps and confirmed the implementation plan. ".repeat(index%3+1).trim(), call_created_at: new Date(Date.UTC(2026,10,16+index,9)).toISOString(), user: PREVIEW_USER })),
];
const seedTasks = [
  { task_id: "preview-task-1", task_user_fk: PREVIEW_USER.user_id, task_progress: 0, task_updates: [], task_contact_fk: full.contact_id, task_subject: "Prepare technical proposal", task_description: "Prepare architecture, implementation milestones and estimated project costs.", task_priority: "HIGH", task_status: "IN_PROGRESS", task_due_date: "2026-11-27T05:30:00.000Z", task_created_at: "2026-11-23T06:20:00.000Z", user: PREVIEW_USER },
  { task_id: "preview-task-2", task_user_fk: PREVIEW_USER.user_id, task_progress: 0, task_updates: [], task_contact_fk: full.contact_id, task_subject: "Schedule product demonstration", task_description: "Arrange a demonstration for the operations and IT teams.", task_priority: "NORMAL", task_status: "TODO", task_due_date: "2026-11-30T08:30:00.000Z", task_created_at: "2026-11-24T06:00:00.000Z", user: PREVIEW_USER },
  { task_id: "preview-task-3", task_user_fk: PREVIEW_USER.user_id, task_progress: 0, task_updates: [], task_contact_fk: long.contact_id, task_subject: "Consolidate regional stakeholder feedback and finalize delivery roadmap", task_description: "Summarize requirements and identify unresolved dependencies.", task_priority: "LOW", task_status: "TODO", task_created_at: "2026-11-24T07:00:00.000Z", user: PREVIEW_USER },
];

const ok = data => ({ success:true, data });
const fail = message => ({ success:false, message });
const longPreviewTemplate = {
  email_template_id:"preview-long-template", name:"Long email layout fixture",
  subject:"Quarterly customer review and implementation plan — ".repeat(8).trim(),
  body_text:"Long synthetic email content. ".repeat(80)+"End of long template",
  body_html:"<p>Long synthetic email content.</p>".repeat(80)+"<p>End of long template</p>",
};
function parseEndpoint(endpoint) {
  const [path, query = ""] = endpoint.split("?", 2);
  // Fixtures accept the relative API paths used by the actual CRM client, never external URLs.
  if (!path.startsWith("/api/") || path.includes("#")) throw new Error("Unsupported preview endpoint");
  const params = {};
  for (const pair of query.split("&").filter(Boolean)) {
    const [key, value=""] = pair.split("=",2);
    params[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g," "));
  }
  return {path,params};
}
function paginate(records,params) {
  const limit = Math.max(1, Math.min(1000, Number(params.limit)||20));
  const page = Math.max(1, Number(params.page)||1);
  return { success:true, data:records.slice((page-1)*limit,page*limit), pagination:{ totalRecords:records.length,currentPage:page,totalPages:Math.ceil(records.length/limit) } };
}
function addresses(payload, prefix, previous=[]) {
  const fields = Object.fromEntries(Object.entries(payload).filter(([key])=>key.startsWith(prefix+"_")));
  return Object.keys(fields).length ? [{...(previous[0]||{}),...fields}] : previous;
}

// A separate, deterministic dataset for the listing preview. Keep the original four
// detail-preview scenarios and their regression expectations unchanged.
function populatedContacts() {
  const base = [full, sparse, long, reference].map((row, index) => ({
    ...row, contact_relationship_stage: ["QUALIFIED", null, "CONTACTED", "NEW"][index],
  }));
  const names = [
    ["Aisha","Verma"],["Kabir","Sethi"],["Meera","Iyer"],["Dev","Malhotra"],
    ["Nisha","Rao"],["Ishaan","Bose"],["Ananya","Desai"],["Vikram","Joshi"],
    ["Tara","Menon"],["Rohan","Gupta"],["Sana","Ali"],["Aditya","Nair"],
    ["Diya","Patel"],["Kunal","Shah"],["Leena","Thomas"],["Arnav","Das"],
    ["Maya","Sen"],["Neil","Mehta"],["Zoya","Kapur"],["Rahul","Bhat"],
    ["Riya","Chopra"],["Amir","Khan"],["Ira","Kulkarni"],["Sam","Fernandes"],
  ];
  const accounts = ["Northstar Systems", "Cedar Labs", "Aster Logistics", "Orion Digital", "Harbor Retail", "Summit Manufacturing"];
  const roles = ["Founder","Head of Operations","IT Director","Managing Director","Procurement Lead","Product Manager"];
  const stages = ["NEW","CONTACTED","QUALIFIED","CUSTOMER","DISQUALIFIED",null];
  const outcomes = [null,"CONNECTED","PITCH_DONE","NOT_CONNECTED","NOT_INTERESTED","DNC","RINGING","WRONG_NUMBER"];
  const additional = names.map(([first,last],i) => {
    const linked = i%7!==6;
    const accountName = accounts[i%accounts.length];
    const owner = previewUsers[i%3===0?1:0];
    return {
      ...common, contact_id:"preview-list-contact-"+(i+1), contact_code:"CON-"+String(100+i).padStart(6,"0"),
      contact_firstname:first, contact_lastname:last, contact_designation:i%8===7?null:roles[i%roles.length],
      contact_professional_email:i%5===4?null:(first+"."+last+"@"+accountName.toLowerCase().replace(/[^a-z]/g,"")+".example.com").toLowerCase(),
      contact_mobile:i%4===3?null:"+1 202-555-"+String(110+i).padStart(4,"0"),
      contact_account_fk:linked?"preview-list-account-"+(i%accounts.length):null,
      account:linked?{account_name:accountName}:null,
      contact_owner_fk:owner.user_id, contact_owner:{user_id:owner.user_id,user_name:owner.user_name},
      contact_relationship_stage:stages[i%stages.length], contact_call_status:outcomes[i%outcomes.length],
      contact_created_at:new Date(Date.UTC(2026,10,29,12-i)).toISOString(),
      opportunities:[],
    };
  });
  return [...base,...additional];
}

export function createContactPreviewStore({ now = () => new Date().toISOString(), populatedList = false, accountPreview = false, opportunityPreview = false, projectPreview = false, campaignPreview = false, taskPreview = false, taskPreviewEmployee = false, templatePreview = false, teamPreviewRole = null, platformPreviewRole = null } = {}) {
  let contacts, calls, tasks, entries, serial, failNext, failNextEmail, historyFailure, delay, generation, accountWrites, opportunityWrites, projectWrites, campaignWrites, templateRecords, teamRecords, platformTenants, platformUsers;
  generation = 0;
  function reset() {
    contacts = copy(populatedList ? populatedContacts() : [full,sparse,long,reference]); calls = copy(seedCalls); tasks = copy(seedTasks); entries=[];
    if(populatedList){
      const instant=new Date(now()).getTime();
      for(let i=0;i<12;i++){
        const contact=contacts[4+i];
        calls.push({call_id:"preview-list-call-"+i,call_contact_fk:contact.contact_id,call_subject:"Discovery conversation",call_created_at:new Date(instant-(i+1)*86400000).toISOString(),user:PREVIEW_USER});
        if(i%3!==2)tasks.push({task_id:"preview-list-task-"+i,task_contact_fk:contact.contact_id,task_user_fk:contact.contact_owner_fk,task_subject:"Follow up",task_status:i%4===3?"COMPLETED":"TODO",task_due_date:new Date(instant+(i%2?2:-1)*86400000).toISOString(),task_created_at:new Date(instant-86400000).toISOString(),task_updates:[]});
      }
    }
    accountWrites = new Map();
    opportunityWrites = new Map();
    projectWrites = new Map();
    campaignWrites = new Map();
    templateRecords=[{email_template_id:"preview-template",name:"Follow-up",subject:"Hello {{contact_firstname}}",body_html:"<p>Hello</p>",body_text:"Hello",is_default:true}];
    teamRecords=[{user_id:"preview-owner",user_name:"Preview Owner",user_email:"owner@example.test",user_role:"ADMIN",user_is_tenant_owner:true,user_status:true,modules:null},{...PREVIEW_USER,user_email:"admin@example.test",user_role:"ADMIN",user_status:true,modules:null},{user_id:"preview-peer",user_name:"Peer Admin",user_email:"peer@example.test",user_role:"ADMIN",user_status:false,modules:null,pendingInvitation:{invitation_id:"preview-peer-invite"}},{user_id:"preview-user-2",user_name:"Maya Rao",user_email:"maya@example.test",user_role:"USER",user_status:true,modules:["CONTACTS"],moduleActions:{CONTACTS:["VIEW"]}}];
    platformTenants=[{tenant_id:"preview-org-a",tenant_name:"Support Alpha",tenant_code:"ALPHA",tenant_plan:"PROFESSIONAL",tenant_status:"ACTIVE",tenant_sync_status:"INTERNAL_MANUAL",tenant_entitlements:[{entitlement_status:"ACTIVE"}]},{tenant_id:"preview-org-b",tenant_name:"Support Beta",tenant_code:"BETA",tenant_plan:"CUSTOM",tenant_status:"INACTIVE",tenant_entitlements:[{entitlement_status:"SUSPENDED"}]}];
    platformUsers=[{user_id:"preview-support-user",user_name:"Support Employee",user_email:"support@example.test",tenant_fk:"preview-org-a",user_role:"USER",user_department:"SALES",user_status:true,user_is_tenant_owner:false}];
    serial = 0; failNext = false; failNextEmail = false; historyFailure = false; delay = 250; generation++;
  }
  reset();
  const id = kind => "preview-"+kind+"-new-"+(++serial);
  const matches = (row, query) => [row.contact_firstname,row.contact_middlename,row.contact_lastname,row.contact_code,row.contact_professional_email,row.account?.account_name].filter(Boolean).join(" ").toLowerCase().includes(query);
  const contactById = key => contacts.find(c=>c.contact_id===key);
  const seedAccounts = () => populatedList ? [account,...Array.from(new Map(populatedContacts().filter(c=>c.contact_account_fk&&c.contact_account_fk!==account.account_id).map(c=>[c.contact_account_fk,{account_id:c.contact_account_fk,account_name:c.account.account_name}])).values())] : [account];
  const availableAccounts = () => accountPreview ? [...accountWrites.values(),...seedAccounts().filter(a=>!accountWrites.has(a.account_id))] : seedAccounts();
  const detailAccount = record => ({
    account_code:"ACC-PREVIEW-001", account_created_at:"2026-11-24T12:00:00.000Z",
    account_owner_fk:PREVIEW_USER.user_id, owner:PREVIEW_USER, opportunities:[], account_children:[],
    account_billing_address:[], account_shipping_address:[], ...record,
    account_contacts:contacts.filter(c=>c.contact_account_fk===record.account_id),
  });
  const previewOpportunities=()=>Array.from(opportunityWrites.values());
  const availableCampaigns=()=>[...campaignWrites.values(),...campaigns.filter(c=>!campaignWrites.has(c.campaign_id)).map((c,i)=>({...c,campaign_user_fk:i===0?PREVIEW_USER.user_id:null,campaign_created_at:"2026-11-24T12:00:00.000Z"}))];
  const campaignDetail=record=>{
    const linked=contacts.filter(c=>c.contact_campaign_fk===record.campaign_id);
    return {...record,user:previewUsers.find(u=>u.user_id===record.campaign_user_fk)||null,contacts:linked,opportunities:[],_count:{contacts:linked.length,opportunities:0}};
  };
  function materializeOpportunity(payload,previous={}){
    const record={...previous,...payload};
    const contact=contactById(record.opportunity_contact_fk);
    return {...record,
      opportunity_owner:previewUsers.find(u=>u.user_id===record.opportunity_owner_fk)||null,
      opportunity_account:availableAccounts().find(a=>a.account_id===record.opportunity_account_fk)||null,
      opportunity_contact:contact?{contact_firstname:contact.contact_firstname,contact_lastname:contact.contact_lastname}:null,
      opportunity_close_date:new Date(record.opportunity_close_date).toISOString(),
      opportunity_value:record.opportunity_value===""?null:record.opportunity_value,
      opportunity_currency:record.opportunity_value===""||record.opportunity_value==null?null:record.opportunity_currency,
    };
  }
  function materializeAccount(payload, previous={}) {
    const fields=Object.fromEntries(Object.entries(payload).filter(([key])=>["account_name","account_type","account_phone","account_website","account_email","account_city","account_country","account_industry","account_employees_size","account_description","account_account_status","account_annual_revenue"].includes(key)));
    const address=prefix=>{
      const keys=["street","city","state","zip","country"].map(key=>prefix+"_"+key);
      if(!keys.some(key=>Object.hasOwn(payload,key)))return previous["account_"+prefix+"_address"]||[];
      return keys.some(key=>payload[key])?[Object.fromEntries(keys.map(key=>[key,payload[key]||""]))]:[];
    };
    return {...previous,...fields,account_billing_address:address("billing"),account_shipping_address:address("shipping"),
      account_owner_fk:previous.account_owner_fk||PREVIEW_USER.user_id,owner:previous.owner||PREVIEW_USER};
  }
  function materialize(payload, previous = {}) {
    // Restrict record fields to the editable contact payload; derive linked record objects separately.
    const fields = Object.fromEntries(Object.entries(payload).filter(([key]) => key.startsWith("contact_") && !["contact_id","contact_code","contact_owner","contact_campaign","contact_project","contact_industry","contact_account_billing_address","contact_account_shipping_address"].includes(key)));
    const result = {...previous,...fields};
    return {
      ...result,
      account: availableAccounts().find(a=>a.account_id===result.contact_account_fk) || null,
      contact_campaign: campaigns.find(c=>c.campaign_id===result.contact_campaign_fk)||null,
      contact_project: result.contact_project_fk===project.project_id ? project : null,
      contact_industry: result.contact_industry_fk===industry.industry_id || result.contact_industry_fk===industry.industry_name ? industry : result.contact_industry_fk ? {industry_name:result.contact_industry_fk} : null,
      contact_owner_fk: previous.contact_owner_fk || PREVIEW_USER.user_id, contact_owner:previous.contact_owner || PREVIEW_USER,
      contact_account_billing_address:addresses(payload,"billing",previous.contact_account_billing_address),
      contact_account_shipping_address:addresses(payload,"shipping",previous.contact_account_shipping_address),
      opportunities:previous.opportunities||[],
    };
  }
  function dispatch(method,endpoint,payload={}) {
    const {path,params} = parseEndpoint(endpoint);
    const query = String(params.search||params.q||"").toLowerCase();
    const opportunityRoute=/^\/api\/contacts\/([^/]+)\/opportunities(?:\/([^/]+))?$/.exec(path);
    const relationshipRoute=/^\/api\/contacts\/([^/]+)\/relationship$/.exec(path);
    const entryRoute = /^\/api\/contacts\/([^/]+)\/activities(?:\/([^/]+))?$/.exec(path);
    const entryContact=entryRoute?contactById(decodeURIComponent(entryRoute[1])):null;
    const contactRoute = /^\/api\/contacts\/([^/]+)$/.exec(path);
    const contact = contactRoute ? contactById(decodeURIComponent(contactRoute[1])) : null;
    const taskRoute = /^\/api\/tasks\/([^/]+)$/.exec(path);
    const task = taskRoute ? tasks.find(t=>t.task_id===decodeURIComponent(taskRoute[1])) : null;
    if (historyFailure && method==="GET" && path==="/api/calls" && params.contact_id) return fail("Simulated call history failure.");
    if (method!=="GET" && path!=="/api/emails/preview" && failNext) { failNext=false; return fail("Simulated preview failure. Your data was not changed."); }
    if(platformPreviewRole&&(path==="/api/users"||path==="/api/tenants"||path.startsWith("/api/tenants/"))){
      if(platformPreviewRole!=="SUPER_ADMIN")return fail("Superadmin access required.");
      const tenantView=record=>({...record,_count:{tenant_users:platformUsers.filter(user=>user.tenant_fk===record.tenant_id).length,tenant_accounts:0,tenant_invitations:0}});
      const userView=record=>({...record,tenant:platformTenants.find(t=>t.tenant_id===record.tenant_fk)});
      if(method==="GET"&&path==="/api/users")return ok(platformUsers.map(userView));
      if(method==="GET"&&path==="/api/tenants")return ok(platformTenants.map(tenantView));
      const parts=path.split("/"),tenant=platformTenants.find(t=>t.tenant_id===parts[3]);
      if(method==="POST"&&path==="/api/tenants"){
        if(!String(payload.tenant_name||"").trim()||!String(payload.tenant_code||"").trim()||platformTenants.some(t=>t.tenant_code===payload.tenant_code))return fail("Invalid or duplicate organization.");
        const record={tenant_id:id("support-org"),tenant_name:payload.tenant_name,tenant_code:payload.tenant_code,tenant_plan:payload.tenant_plan||"STARTER",tenant_status:"ACTIVE",tenant_sync_status:"INTERNAL_MANUAL",tenant_entitlements:[{entitlement_status:"ACTIVE"}]};
        platformTenants.push(record);return ok(tenantView(record));
      }
      if(!tenant)return fail("Organization not found.");
      if(parts.length===4){
        if(method==="GET")return ok(tenantView(tenant));
        if(method==="PUT"){
          const fields=["tenant_name","tenant_code","tenant_plan","tenant_status"];
          if(Object.keys(payload).some(key=>!fields.includes(key))||!["ACTIVE","INACTIVE"].includes(payload.tenant_status??tenant.tenant_status)||platformTenants.some(t=>t!==tenant&&t.tenant_code===payload.tenant_code))return fail("Invalid organization.");
          Object.assign(tenant,payload);return ok(tenantView(tenant));
        }
      }
      if(parts[4]==="users"){
        if(method==="GET"&&parts.length===5)return ok(platformUsers.filter(u=>u.tenant_fk===tenant.tenant_id).map(userView));
        const record=platformUsers.find(u=>u.user_id===parts[5]&&u.tenant_fk===tenant.tenant_id);
        if(method==="PUT"&&!record)return fail("User not found for this client.");
        if(method==="POST"||method==="PUT"){
          if(!String(payload.user_name||"").trim()||!String(payload.user_email||"").includes("@")||!["ADMIN","SALES","DATA","PRODUCTION","SPONSORSHIP","OPERATION","USER"].includes(payload.user_role)||method==="POST"&&!payload.user_password||platformUsers.some(u=>u!==record&&u.user_email===payload.user_email))return fail("Invalid employee.");
          const fields=Object.fromEntries(Object.entries(payload).filter(([key])=>["user_name","user_email","user_role","user_department","user_status"].includes(key)));
          if(record){Object.assign(record,fields);return ok(userView(record));}
          const created={...fields,user_id:id("support-user"),tenant_fk:tenant.tenant_id,user_is_tenant_owner:fields.user_role==="ADMIN"&&!platformUsers.some(u=>u.tenant_fk===tenant.tenant_id&&u.user_role==="ADMIN")};
          platformUsers.push(created);return ok(userView(created));
        }
      }
      return fail("Unsupported platform preview operation.");
    }
    if(teamPreviewRole&&path.startsWith("/api/organization/")){
      const isOwner=teamPreviewRole==="ORG_SUPER_ADMIN";
      if(!isOwner&&teamPreviewRole!=="ORG_ADMIN")return fail("Administrator access required.");
      if(method==="GET"&&path==="/api/organization/employees")return ok(teamRecords);
      const moduleCodes=["CONTACTS","ACCOUNTS","OPPORTUNITIES","PROJECTS","CAMPAIGNS","TASKS"],actions=["VIEW","CREATE","EDIT","DELETE"];
      const validGrants=Array.isArray(payload.modules)&&payload.modules.every(code=>moduleCodes.includes(code)&&Array.isArray(payload.permissions?.[code])&&payload.permissions[code].every(action=>actions.includes(action)));
      if(method==="POST"&&path==="/api/organization/employees/invite"){
        if(!["USER","SALES","DATA","PRODUCTION","SPONSORSHIP","OPERATION",...(isOwner?["ADMIN"]:[])].includes(payload.role)||!validGrants)return fail("Invalid role or grants.");
        const email=String(payload.email||"").trim().toLowerCase();
        if(!email.includes("@")||teamRecords.some(record=>record.user_email===email))return fail("Invalid or existing email.");
        const key=id("employee");
        teamRecords.push({user_id:key,user_name:payload.name||email.split("@")[0],user_email:email,user_role:payload.role,user_department:payload.department,user_status:false,modules:payload.modules,moduleActions:payload.permissions,pendingInvitation:{invitation_id:id("invitation")}});
        return {success:true,data:{userId:key,email,devInvitationUrl:"https://example.invalid/invite/preview-only"},warnings:[]};
      }
      const target=teamRecords.find(record=>record.user_id===path.split("/")[4]);
      if(!target||target.user_is_tenant_owner||(!isOwner&&target.user_role==="ADMIN"))return fail("Employee access denied.");
      if(method==="PATCH"&&validGrants&&Object.keys(payload).every(key=>["modules","permissions"].includes(key))){
        target.modules=payload.modules;target.moduleActions=payload.permissions;return ok(target);
      }
      return fail("Unsupported team preview operation.");
    }
    if(teamPreviewRole&&method==="GET"&&path==="/api/dashboard/metrics")return ok({work:null});
    if(templatePreview&&((method==="POST"&&path==="/api/email-templates")||(["PUT","DELETE"].includes(method)&&path.startsWith("/api/email-templates/")))){
      const key=method==="POST"?id("template"):path.split("/").at(-1);
      const previous=templateRecords.find(t=>t.email_template_id===key);
      if(method!=="POST"&&!previous)return fail("Template not found.");
      if(method==="DELETE"){templateRecords=templateRecords.filter(t=>t.email_template_id!==key);return ok(null);}
      const record={...previous,email_template_id:key,name:String(payload.name||"").trim(),subject:String(payload.subject||"").trim(),body_html:String(payload.body_html||"").trim(),body_text:payload.body_text?String(payload.body_text).trim():null,is_default:Boolean(payload.is_default),status:payload.status??previous?.status??"READY",category:payload.category??previous?.category??"UNCATEGORIZED"};
      if(record.status==="DRAFT"){if(record.is_default)return fail("A draft cannot be the default template.");record.name=record.name||"Untitled template";}else if(!record.name||!record.subject||!record.body_html)return fail("Template fields required.");
      if(record.is_default)templateRecords=templateRecords.map(t=>({...t,is_default:false}));
      templateRecords=[record,...templateRecords.filter(t=>t.email_template_id!==key)];return ok(record);
    }
    if (method==="GET") {
      if(templatePreview&&path==="/api/email-templates")return ok(params.include_drafts==="1"?templateRecords:templateRecords.filter(t=>t.status!=="DRAFT"));
      if(path==="/api/email-templates")return ok([{email_template_id:"preview-template",name:"Follow-up",subject:"Hello {{contact_firstname}}",body_text:"Thank you, {{contact_firstname}}.",body_html:"<p>Thank you, {{contact_firstname}}.</p>"},{email_template_id:"preview-security-template",name:"Isolated HTML",subject:"Safe preview",body_text:"Isolated template",body_html:"<!doctype html><!-- <body style=\"background:red\"> --><html><head><meta http-equiv=\"refresh\" content=\"0;url=https://tracking.example.test/redirect\"></head><body style=\"background:#f1f5f9;padding:0\"><p>Isolated template</p><img src=\"https://app.vsph.in/vsph-logo-email.png\" alt=\"Legacy VSPH logo\" width=\"80\"><img src=\"https://app.vsph.in/crm/vsph-logo-email.png\" alt=\"VSPH logo\"><img src=\"https://tracking.example.test/pixel\" alt=\"External image\"><a href=\"https://tracking.example.test/link\">Disabled link</a><script>throw new Error(\"Unsafe script\")</script><style>body{background-image:url(https://tracking.example.test/css)}</style></body></html>"},longPreviewTemplate]);
      if(entryRoute)return entryContact?paginate(entries.filter(e=>e.contact_fk===entryContact.contact_id&&!e.entry_deleted_at),params):fail("Contact not found");
      if(path==="/api/contacts/filter-options"){
        const owner=params.kind==="owner";
        if(!owner&&params.kind!=="account")return fail("Invalid kind parameter.");
        const options=new Map();
        for(const c of contacts){
          const id=owner?c.contact_owner_fk:c.contact_account_fk,label=owner?c.contact_owner?.user_name:c.account?.account_name;
          if(id&&label&&label.toLowerCase().includes(query))options.set(id,{id,label});
        }
        const rows=[...options.values()].sort((a,b)=>a.label.localeCompare(b.label)||a.id.localeCompare(b.id));
        return {success:true,data:rows.slice(0,50),hasMore:rows.length>50};
      }
      if (path==="/api/contacts"){
        const filters={owner:"contact_owner_fk",relationshipStage:"contact_relationship_stage",callStatus:"contact_call_status",account:"contact_account_fk"};
        const values={relationshipStage:["NEW","CONTACTED","QUALIFIED","CUSTOMER","DISQUALIFIED","unset"],callStatus:["RINGING","PITCH_DONE","NOT_INTERESTED","NOT_RELEVANT","LEFT_ORGANIZATION","NOT_AVAILABLE","CONNECTED","NOT_CONNECTED","WRONG_NUMBER","DNC","unset"],sort:["created_desc","created_asc","name_asc","name_desc","updated_desc"]};
        for(const [key,allowed] of Object.entries(values))if(params[key]&&!allowed.includes(params[key]))return fail("Invalid "+key+" parameter.");
        const instant=new Date(now()).getTime();
        const summary=c=>{
          const interactions=[...calls.filter(x=>x.call_contact_fk===c.contact_id&&!x.call_deleted_at).map(x=>x.call_created_at),...entries.filter(x=>x.contact_fk===c.contact_id&&!x.entry_deleted_at&&x.entry_kind!=="NOTE").map(x=>x.entry_occurred_at)].filter(x=>x&&new Date(x).getTime()<=instant).sort();
          const dates=tasks.filter(x=>x.task_contact_fk===c.contact_id&&!x.task_deleted_at&&["TODO","IN_PROGRESS","BLOCKED"].includes(x.task_status)&&x.task_due_date).map(x=>x.task_due_date).sort();
          const dueAt=dates[0]||null;
          return {status:"available",lastInteractionAt:interactions.at(-1)||null,followup:{status:"available",dueAt,due:!!dueAt&&new Date(dueAt).getTime()<=instant}};
        };
        if(params.followup&&params.followup!=="due")return fail("Invalid followup parameter.");
        const rows=contacts.filter(c=>(!params.followup||summary(c).followup.due)&&matches(c,query)&&Object.entries(filters).every(([key,field])=>!params[key]||(params[key]==="unset"?c[field]==null:c[field]===(key==="owner"&&params[key]==="me"?PREVIEW_USER.user_id:params[key]))));
        // Original detail-preview fixture retains its original default ordering.
        if(params.sort&&params.sort!=="created_desc"){
          const sort=params.sort,desc=sort.endsWith("_desc");
          const compare=(a,b)=>String(a??"").localeCompare(String(b??""));
          rows.sort((a,b)=>{
            const result=sort.startsWith("name")?compare(a.contact_firstname,b.contact_firstname)||compare(a.contact_lastname,b.contact_lastname):sort==="updated_desc"?compare(a.contact_updated_at||a.contact_created_at,b.contact_updated_at||b.contact_created_at):compare(a.contact_created_at,b.contact_created_at);
            return (desc?-result:result)||compare(a.contact_id,b.contact_id);
          });
        }
        const response=paginate(rows,params);
        if(params.outreach==="1")response.data=response.data.map(c=>({...c,outreach:summary(c)}));
        return response;
      }
      const codeRoute = /^\/api\/contacts\/by-code\/([^/]+)$/.exec(path);
      if (codeRoute) {
        const found = contacts.find(c=>c.contact_code===decodeURIComponent(codeRoute[1]));
        return found ? ok(found) : fail("Contact not found");
      }
      if (contactRoute) return contact ? ok(contact) : fail("Contact not found");
      if (path==="/api/calls") return calls.filter(c=>!params.contact_id||c.call_contact_fk===params.contact_id).sort((a,b)=>b.call_created_at.localeCompare(a.call_created_at));
      if (taskRoute) return task&&(!taskPreviewEmployee||task.task_user_fk===PREVIEW_USER.user_id) ? ok(task) : fail("Task not found");
      if (path==="/api/tasks" && params.workspace==="1") return previewTaskList(tasks.map(t=>({...t,user:previewUsers.find(u=>u.user_id===t.task_user_fk)||t.user})),params,PREVIEW_USER.user_id,taskPreviewEmployee,now());
      if (path==="/api/tasks") return paginate(tasks.filter(t=>(!params.contact_id||t.task_contact_fk===params.contact_id)&&(!taskPreview||((!taskPreviewEmployee||t.task_user_fk===PREVIEW_USER.user_id)&&(!params.assigned_to||t.task_user_fk===params.assigned_to)&&(!params.status||t.task_status===params.status)&&t.task_subject.toLowerCase().includes(query)))).sort((a,b)=>b.task_created_at.localeCompare(a.task_created_at)).map(t=>Object.fromEntries(Object.entries(t).filter(([key])=>key!=="task_updates"))),params);
      if (path==="/api/users") return ok(previewUsers);
      if(opportunityPreview&&path==="/api/opportunities")return paginate(previewOpportunities().filter(o=>o.opportunity_name.toLowerCase().includes(query)&&(!params.stage||o.opportunity_stage===params.stage)),params);
      if(opportunityPreview&&path.startsWith("/api/opportunities/")){
        const record=opportunityWrites.get(path.slice("/api/opportunities/".length));
        return record?ok(record):fail("Opportunity not found");
      }
      if (path==="/api/accounts/types"&&accountPreview) return ok(["Customer","Prospect","Partner","Reseller","Distributor","Competitor"]);
      if (path==="/api/accounts") return paginate(availableAccounts().filter(a=>!accountPreview||a.account_name.toLowerCase().includes(query)),params);
      if(accountPreview&&path.startsWith("/api/accounts/")){
        const record=availableAccounts().find(a=>a.account_id===path.slice("/api/accounts/".length));
        return record?ok(detailAccount(record)):fail("Account not found");
      }
      if (path==="/api/accounts/preview-account-meridian") return ok({
        ...account, account_code:"ACC-PREVIEW-001", account_created_at:"2026-11-24T12:00:00.000Z",
        owner:PREVIEW_USER, account_contacts:contacts.filter(c=>c.contact_account_fk===account.account_id),
        opportunities:opportunityPreview?previewOpportunities().filter(o=>o.opportunity_account_fk===account.account_id):[], account_children:[], account_billing_address:[], account_shipping_address:[],
      });
      if(campaignPreview&&path==="/api/campaigns")return paginate(availableCampaigns().filter(c=>c.campaign_name.toLowerCase().includes(query)).map(campaignDetail),params);
      if(campaignPreview&&path.startsWith("/api/campaigns/")){
        const record=availableCampaigns().find(c=>c.campaign_id===path.slice("/api/campaigns/".length));
        return record?ok(campaignDetail(record)):fail("Campaign not found");
      }
      if (path==="/api/campaigns") return paginate(campaigns,params);
      if(projectPreview&&path==="/api/projects/enums")return ok({types:["INBOUND","OUTBOUND"],statuses:["ACTIVE","INACTIVE"]});
      if(projectPreview&&path==="/api/projects")return paginate([...projectWrites.values(),{...project,project_location:"Mumbai",project_is_active:"ACTIVE"}].filter((record,index,all)=>all.findIndex(r=>r.project_id===record.project_id)===index).filter(r=>[r.project_name,r.project_location].filter(Boolean).join(" ").toLowerCase().includes(query)),params);
      if(projectPreview&&path.startsWith("/api/projects/")){
        const key=path.slice("/api/projects/".length);
        const record=projectWrites.get(key)||(key===project.project_id?{...project,project_location:"Mumbai",project_is_active:"ACTIVE"}:null);
        return record?ok(record):fail("Project not found");
      }
      if (path==="/api/projects") return paginate([project],params);
      if (path==="/api/search") return contacts.filter(c=>matches(c,query)).map(c=>({type:"contact",id:c.contact_id,title:[c.contact_firstname,c.contact_lastname].filter(Boolean).join(" "),subtitle:c.account?.account_name||c.contact_code}));
    }
    if(method==="POST"&&path==="/api/emails/preview"){
      if(failNextEmail){failNextEmail=false;return fail("Simulated temporary email preview failure.");}
      const to=payload.template_vars?.to||payload.to;
      if(!to||(!payload.template_id&&(!payload.subject?.trim()||!payload.body?.trim())))return fail("Enter a subject and message.");
      const from=PREVIEW_SESSION.vsph_user_email;
      if(payload.template_id){
        if(payload.template_id===longPreviewTemplate.email_template_id)return ok({from,to,subject:longPreviewTemplate.subject,text:longPreviewTemplate.body_text,html:longPreviewTemplate.body_html});
        if(payload.template_id==="preview-security-template")return ok({from,to,subject:"Safe preview",text:"Isolated template",html:"<!doctype html><!-- <body style=\"background:red\"> --><html><head><meta http-equiv=\"refresh\" content=\"0;url=https://tracking.example.test/redirect\"></head><body style=\"background:#f1f5f9;padding:0\"><p>Isolated template</p><img src=\"https://app.vsph.in/vsph-logo-email.png\" alt=\"Legacy VSPH logo\" width=\"80\"><img src=\"https://app.vsph.in/crm/vsph-logo-email.png\" alt=\"VSPH logo\"><img src=\"https://tracking.example.test/pixel\" alt=\"External image\"><a href=\"https://tracking.example.test/link\">Disabled link</a><script>throw new Error(\"Unsafe script\")</script><style>body{background-image:url(https://tracking.example.test/css)}</style></body></html>"});
        if(payload.template_id!=="preview-template")return fail("Email template not found.");
        const first=payload.template_vars?.contact_firstname||"";
        return ok({from,to,subject:"Hello "+first,text:"Thank you, "+first+".",html:"<p>Thank you, "+first+".</p>"});
      }
      return ok({from,to,subject:payload.subject.trim(),text:payload.body});
    }
    if(method==="POST"&&path==="/api/emails/send"){if(!payload.to||(!payload.template_id&&(!payload.subject?.trim()||!payload.body?.trim())))return fail("Invalid email.");if(!validPreviewAttachments(payload.attachments))return fail("Invalid email attachments.");return {success:true,message:"Simulated email sent; no external request."};}
    if(campaignPreview&&((method==="POST"&&path==="/api/campaigns")||(method==="PUT"&&path.startsWith("/api/campaigns/")))){
      const key=method==="PUT"?path.slice("/api/campaigns/".length):id("campaign");
      const previous=availableCampaigns().find(c=>c.campaign_id===key);
      if(method==="PUT"&&!previous)return fail("Campaign not found");
      const name=typeof payload.campaign_name==="string"?payload.campaign_name.trim().slice(0,191):"";
      if(!name)return fail("Campaign name is required");
      const owner=payload.campaign_user_fk===undefined?previous?.campaign_user_fk||null:payload.campaign_user_fk||null;
      if(owner&&!previewUsers.some(u=>u.user_id===owner))return fail("Unknown preview owner");
      const record={...previous,campaign_id:key,campaign_name:name,campaign_user_fk:owner,campaign_created_at:previous?.campaign_created_at||now()};
      campaignWrites.set(key,record);return ok(record);
    }
    if(projectPreview&&((method==="POST"&&path==="/api/projects")||(method==="PUT"&&path.startsWith("/api/projects/")))){
      const key=method==="PUT"?path.slice("/api/projects/".length):id("project");
      const previous=projectWrites.get(key)||(key===project.project_id?{...project,project_location:"Mumbai",project_is_active:"ACTIVE"}:null);
      if(method==="PUT"&&!previous)return fail("Project not found");
      const fields=Object.fromEntries(Object.entries(payload).filter(([name])=>["project_name","project_location","project_date","project_type","project_is_active"].includes(name)));
      const record={...previous,...fields,project_id:key};
      if(!String(record.project_location||"").trim())return fail("Location is required");
      if(record.project_type&&!["INBOUND","OUTBOUND"].includes(record.project_type))return fail("Invalid type");
      if(record.project_is_active&&!["ACTIVE","INACTIVE"].includes(record.project_is_active))return fail("Invalid status");
      if(record.project_date&&!Number.isFinite(new Date(record.project_date).getTime()))return fail("Invalid date");
      projectWrites.set(key,record);return ok(record);
    }
    if(opportunityPreview&&((method==="POST"&&path==="/api/opportunities")||(method==="PUT"&&path.startsWith("/api/opportunities/")))){
      const existing=method==="PUT"?opportunityWrites.get(path.slice("/api/opportunities/".length)):null;
      if(method==="PUT"&&!existing)return fail("Opportunity not found");
      const draft={...existing,...payload};
      if(!String(draft.opportunity_name||"").trim()||!draft.opportunity_owner_fk||!draft.opportunity_close_date||!Number.isFinite(new Date(draft.opportunity_close_date).getTime()))return fail("Name, owner and close date are required.");
      if(draft.opportunity_value!=null&&draft.opportunity_value!==""&&(!/^\d{1,16}(\.\d{1,2})?$/.test(String(draft.opportunity_value))||!/^[A-Z]{3}$/.test(draft.opportunity_currency||"")))return fail("Enter a nonnegative amount and a three-letter currency code.");
      const record=materializeOpportunity(draft,{opportunity_id:existing?.opportunity_id||id("opportunity")});
      opportunityWrites.set(record.opportunity_id,record);
      return ok(record);
    }
    if(accountPreview&&method==="POST"&&path==="/api/accounts"){
      if(!String(payload.account_name||"").trim())return fail("Account name is required");
      const account_id=id("account");
      const record=materializeAccount(payload,{account_id,account_code:"ACC-PREVIEW-"+serial,account_created_at:now(),account_account_status:"ACTIVE"});
      accountWrites.set(account_id,record);
      return ok(record);
    }
    if(accountPreview&&method==="PUT"&&path.startsWith("/api/accounts/")){
      const account_id=path.slice("/api/accounts/".length);
      const previous=availableAccounts().find(a=>a.account_id===account_id);
      if(!previous)return fail("Account not found");
      const record=materializeAccount(payload,previous);
      accountWrites.set(account_id,record);
      return ok(record);
    }
    if (method==="POST" && path==="/api/contacts") {
      if (!String(payload.contact_firstname||"").trim()||!String(payload.contact_lastname||"").trim()) return fail("First and last name are required.");
      const record = {...materialize(payload),contact_id:id("contact"),contact_code:"CON-PREVIEW-"+String(serial).padStart(3,"0")};
      if(populatedList) contacts.unshift(record); else contacts.push(record); return ok(record);
    }
    if (method==="PUT" && contactRoute) {
      if (!contact) return fail("Contact not found");
      const next = materialize(payload,contact);
      if (!String(next.contact_firstname||"").trim()||!String(next.contact_lastname||"").trim()) return fail("First and last name are required.");
      contacts = contacts.map(c=>c===contact?next:c); return {success:true,message:"Contact updated successfully"};
    }
    if (method==="DELETE" && contactRoute) {
      if (!contact) return fail("Contact not found");
      contacts=contacts.filter(c=>c!==contact); calls=calls.filter(c=>c.call_contact_fk!==contact.contact_id); tasks=tasks.filter(t=>t.task_contact_fk!==contact.contact_id);
      return {success:true,message:"Contact deleted"};
    }
    if(method==="PATCH"&&relationshipRoute){
      const contact=contactById(decodeURIComponent(relationshipRoute[1]));
      const stage=payload.contact_relationship_stage;
      if(!contact||(stage!==null&&!["NEW","CONTACTED","QUALIFIED","DISQUALIFIED","CUSTOMER"].includes(stage)))return fail("Invalid relationship.");
      contact.contact_relationship_stage=stage;return ok({contact_relationship_stage:stage});
    }
    if(opportunityRoute&&(method==="POST"||method==="PATCH")){
      const contact=contactById(decodeURIComponent(opportunityRoute[1]));
      if(!contact||!payload.opportunity_name?.trim()||!payload.opportunity_close_date)return fail("Invalid opportunity.");
      const existing=opportunityRoute[2]&&contact.opportunities.find(o=>o.opportunity_id===decodeURIComponent(opportunityRoute[2]));
      if(method==="PATCH"&&!existing)return fail("Linked opportunity not found.");
      const record={...existing,...payload,opportunity_id:existing?.opportunity_id||id("opportunity"),opportunity_owner:existing?.opportunity_owner||PREVIEW_USER,opportunity_close_date:new Date(payload.opportunity_close_date).toISOString(),opportunity_value:payload.opportunity_value===""?null:payload.opportunity_value,opportunity_currency:payload.opportunity_value===""?null:payload.opportunity_currency};
      contact.opportunities=[record,...contact.opportunities.filter(o=>o.opportunity_id!==record.opportunity_id)];return ok(record);
    }
    if(entryRoute?.[2]&&(method==="PATCH"||method==="DELETE")){
      const record=entries.find(e=>e.entry_id===decodeURIComponent(entryRoute[2])&&e.contact_fk===entryContact?.contact_id&&!e.entry_deleted_at);
      if(!record)return fail("Activity not found.");
      if(method==="PATCH"&&(payload.entry_revision!==record.entry_revision||!payload.entry_subject?.trim()||!payload.entry_description?.trim()||!Number.isFinite(new Date(payload.entry_occurred_at).getTime())||new Date(payload.entry_occurred_at)>new Date(now())))return fail("Invalid or stale activity correction.");
      const snapshot={action:method==="DELETE"?"DELETE":"EDIT",actor:PREVIEW_USER.user_id,at:now(),previous:{subject:record.entry_subject,description:record.entry_description,occurred:record.entry_occurred_at,revision:record.entry_revision}};
      record.entry_audit=[...(record.entry_audit||[]),snapshot];record.entry_revision++;
      if(method==="DELETE"){record.entry_deleted_at=now();return ok(null);}
      Object.assign(record,{entry_subject:payload.entry_subject.trim(),entry_description:payload.entry_description.trim(),entry_occurred_at:payload.entry_occurred_at});return ok(record);
    }
    if(method==="POST"&&entryRoute&&!entryRoute[2]){
      if(!entryContact||!["NOTE","EMAIL","MEETING","LINKEDIN"].includes(payload.entry_kind)||!payload.entry_subject?.trim()||!payload.entry_description?.trim()||(payload.entry_occurred_at&&(!Number.isFinite(new Date(payload.entry_occurred_at).getTime())||new Date(payload.entry_occurred_at)>new Date(now()))))return fail("Invalid activity.");
      const record={...payload,entry_id:id("entry"),contact_fk:entryContact.contact_id,entry_occurred_at:payload.entry_occurred_at||now(),entry_created_at:now(),entry_revision:0,user:PREVIEW_USER};entries.push(record);return ok(record);
    }
    if (method==="POST" && path==="/api/calls") {
      if (!contactById(payload.call_contact_fk)||!String(payload.call_subject||"").trim()||!String(payload.call_description||"").trim()) return fail("Contact, subject and notes are required.");
      const {followup,mark_do_not_call,...callData}=payload;
      if(mark_do_not_call&&payload.call_outcome!=="DNC")return fail("DNC outcome required.");
      const assignee=followup&&previewUsers.find(u=>u.user_id===followup.assignee);
      if(followup&&(!assignee||!followup.subject?.trim()||!followup.due||!Number.isFinite(new Date(followup.due).getTime())))return fail("Invalid follow-up.");
      const record={...callData,call_id:id("call"),call_user_fk:PREVIEW_USER.user_id,call_created_at:now(),user:PREVIEW_USER};
      if(mark_do_not_call)contactById(payload.call_contact_fk).contact_call_status="DNC";
      if(!followup){calls.push(record);return record;}
      const task={task_id:id("task"),task_contact_fk:payload.call_contact_fk,task_call_fk:record.call_id,task_assigned_by_fk:PREVIEW_USER.user_id,task_user_fk:assignee.user_id,task_subject:followup.subject,task_due_date:followup.due,task_status:"TODO",task_priority:"NORMAL",task_created_at:now(),user:assignee,task_updates:[]};calls.push(record);tasks.push(task);return {...record,followup_task:task};
    }
    if(taskPreview&&method==="POST"&&path==="/api/tasks"){
      const owner=payload.task_user_fk||PREVIEW_USER.user_id;
      const assignee=previewUsers.find(u=>u.user_id===owner);
      if(!assignee||(taskPreviewEmployee?owner!==PREVIEW_USER.user_id:owner===PREVIEW_USER.user_id))return fail("Invalid assignment");
      const subject=String(payload.task_subject||"").trim(),priority=payload.task_priority||"NORMAL",status=payload.task_status||"TODO",progress=Number(payload.task_progress??0);
      if(!subject||!["LOW","NORMAL","HIGH"].includes(priority)||!["TODO","IN_PROGRESS","BLOCKED","COMPLETED"].includes(status)||!Number.isInteger(progress)||progress<0||progress>100)return fail("Invalid task");
      if(payload.task_due_date&&!Number.isFinite(new Date(payload.task_due_date).getTime()))return fail("Invalid due date");
      const record={...payload,task_id:id("task"),task_subject:subject,task_user_fk:owner,task_assigned_by_fk:PREVIEW_USER.user_id,task_assigned_by:PREVIEW_USER,task_priority:priority,task_status:status,task_progress:progress,task_due_date:payload.task_due_date||null,task_created_at:now(),task_updates:[],user:assignee};
      tasks.push(record);return {success:true,message:"Task created",...record,data:record};
    }
    if (method==="POST" && path==="/api/tasks") {
      if (!contactById(payload.task_contact_fk)||!String(payload.task_subject||"").trim()||!["LOW","NORMAL","HIGH"].includes(payload.task_priority)) return fail("Contact, subject and valid priority are required.");
      const assignee=payload.task_user_fk?previewUsers.find(user=>user.user_id===payload.task_user_fk):PREVIEW_USER;
      if(!assignee)return fail("Assignee not found.");
      const record={...payload,task_id:id("task"),task_assigned_by_fk:PREVIEW_USER.user_id,task_user_fk:assignee.user_id,task_status:"TODO",task_progress:0,task_completed_at:null,task_updates:[],task_created_at:now(),user:assignee}; tasks.push(record); return {success:true,message:"Task created",...record};
    }
    if ((method==="PATCH" || method==="PUT") && taskRoute) {
      if(!task)return fail("Task not found");
      const status=payload.task_status??task.task_status;
      const fields=["task_status","task_subject","task_description","task_priority","task_due_date","task_user_fk",...(taskPreview?["task_progress","note"]:[])];
      if(taskPreviewEmployee&&(task.task_user_fk!==PREVIEW_USER.user_id||Object.keys(payload).some(key=>!["task_status","task_progress","note",...(task.task_assigned_by_fk===PREVIEW_USER.user_id&&task.task_status!=="COMPLETED"?["task_due_date"]:[])].includes(key))))return fail("Employee task fields restricted");
      if(taskPreview&&payload.task_progress!==undefined&&(!Number.isInteger(payload.task_progress)||payload.task_progress<0||payload.task_progress>100))return fail("Invalid progress");
      if(taskPreview&&!taskPreviewEmployee&&payload.task_user_fk===PREVIEW_USER.user_id)return fail("Invalid assignment");
      if(!["TODO","IN_PROGRESS","BLOCKED","COMPLETED"].includes(status)||Object.keys(payload).some(key=>!fields.includes(key)))return fail("Invalid preview task patch.");
      if(payload.task_subject!==undefined&&!String(payload.task_subject).trim())return fail("Task subject is required.");
      if(payload.task_priority!==undefined&&!["LOW","NORMAL","HIGH"].includes(payload.task_priority))return fail("Invalid task priority.");
      if(payload.task_due_date!=null&&!Number.isFinite(new Date(payload.task_due_date).getTime()))return fail("Invalid due date.");
      const assignee=payload.task_user_fk===undefined?task.user:previewUsers.find(user=>user.user_id===payload.task_user_fk);
      if(!assignee)return fail("Assignee not found.");
      const progress=payload.task_progress??task.task_progress;
      const changed=status!==task.task_status||(taskPreview&&(progress!==task.task_progress||Boolean(payload.note)));
      const updated={...task,...payload,user:assignee,task_status:status,task_completed_at:status==="COMPLETED" ? task.task_completed_at || now() : null,
        task_updates:changed ? [{previous_status:task.task_status,new_status:status,previous_progress:task.task_progress,new_progress:progress,created_at:now(),user:PREVIEW_USER},...(task.task_updates||[])] : task.task_updates||[]};
      tasks=tasks.map(t=>t===task?updated:t);
      return {success:true,message:"Task updated",...updated,data:updated};
    }
    return fail("This API is outside the contact preview: "+method+" "+path);
  }
  return {
    reset,
    setDelay(ms) { delay = ms; },
    failNextWrite() { failNext = true; },
    failNextEmailPreview() { failNextEmail = true; },
    setHistoryFailure(enabled) { historyFailure = Boolean(enabled); },
    // Capture the generation so a reset cannot be undone by an old in-flight request.
    async request(method,endpoint,payload) {
      const requestedGeneration = generation;
      if (delay) await new Promise(resolve=>setTimeout(resolve,delay));
      if (requestedGeneration!==generation) return fail("Preview data was reset.");
      return copy(dispatch(method,endpoint,payload));
    },
  };
}
