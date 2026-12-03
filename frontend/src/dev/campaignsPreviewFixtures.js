// Synthetic data only. No unrecognized request can reach a real backend.
export const CAMPAIGN_PREVIEW_SESSION={vsph_user_id:"preview-campaign-user",vsph_user_name:"Demo User",vsph_user_email:"demo@example.invalid",vsph_user_role:"ADMIN",vsph_org_role:"ORG_ADMIN",vsph_user_owner:"false"};
export function createCampaignsPreviewStore({empty=false,failFirst=false,readonly=false,relationshipAccess=readonly?"none":"all",holdSearch=null,failDelete=false,historyError=false,detailError=false,mockSend=false,templateReview=false}={}){
  const reviewTemplate={email_template_id:"review-campaign-template",name:"Review template",subject:"Synthetic campaign review",body_html:'<p>Safe campaign preview</p><img src="https://preview-probe.invalid/campaign-image" alt="External image"><a href="https://preview-probe.invalid/campaign-link">External destination</a><style>body{background-image:url(https://preview-probe.invalid/campaign-css)}</style>',body_text:"Authored campaign plain text",status:"READY"};
  let failed=failFirst;
  let deleteFailurePending=failDelete;
  let failHistory=historyError,failDetail=detailError,sendNumber=0;
  const owners=[{id:"preview-campaign-user",label:"Demo User"},{id:"preview-owner-alex",label:"Alex Example"},{id:"preview-owner-jamie",label:"Jamie Example"}];
  let rows=empty?[]:Array.from({length:28},(_,i)=>({campaign_id:"preview-campaign-"+(i+1),campaign_name:["Enterprise outreach","AMC","Partner engagement","Service introduction"][i]||"Example campaign "+(i+1),campaign_user_fk:i%4===3?null:owners[i%3].id,user:i%4===3?null:{user_name:owners[i%3].label},campaign_created_at:new Date(Date.UTC(2026,10,28-i)).toISOString(),campaign_updated_at:new Date(Date.UTC(2026,10,30-(i*3)%28)).toISOString()}));
  const contactsAllowed=!["none","opportunities"].includes(relationshipAccess);
  const opportunitiesAllowed=!["none","contacts"].includes(relationshipAccess);
  const metric=(allowed,count)=>!allowed?{status:"restricted"}:relationshipAccess==="unavailable"?{status:"unavailable"}:{status:"available",count};
  function enrich(row,detail=false){
    const first=row.campaign_id==="preview-campaign-1";
    const contacts=metric(contactsAllowed,first?2:0),openOpportunities=metric(opportunitiesAllowed,first?1:0);
    const _count={...(contacts.status==="available"?{contacts:contacts.count}:{}),...(openOpportunities.status==="available"?{opportunities:first?3:0}:{})};
    return {...row,_count,relationshipContext:{contacts,openOpportunities},...(detail&&contacts.status==="available"?{contacts:first?[{contact_id:"preview-contact-a",contact_firstname:"Demo",contact_lastname:"Contact"},{contact_id:"preview-contact-b",contact_firstname:"Second",contact_lastname:"Contact"}]:[]}:{}),...(detail&&openOpportunities.status==="available"?{opportunities:first?["FOLLOW_UP","CLOSED_WON","CLOSED_LOST"].map((stage,i)=>({opportunity_id:"preview-opp-"+i,opportunity_name:"Demo opportunity "+(i+1),opportunity_stage:stage})):[]}: {})};
  }
  const sampleRecipient={contact_id:"preview-contact-a",name:"Demo Contact",email:"demo-contact@example.invalid",account_name:"Demo account",industry:"Technology"};
  const firstEmail={campaign_email_id:"preview-email-1",subject:"Synthetic introduction",sender_email:"demo@example.invalid",sender:{user_name:"Demo User"},template_name:"Introduction",recipient_count:2,sent_count:1,failed_count:1,status:"FAILED",created_at:"2026-11-28T12:00:00Z",sent_at:"2026-11-28T12:00:05Z",body_html:"<p>Synthetic preview only.</p>",error:"Synthetic recipient failure",recipients:[{recipient_id:"preview-recipient-1",name:"Demo Contact",email:"demo-contact@example.invalid",status:"SENT"},{recipient_id:"preview-recipient-2",name:"Second Contact",email:"second@example.invalid",status:"FAILED",error:"Synthetic failure"}]};
  let emails=empty?[]:[firstEmail,...Array.from({length:23},(_,i)=>{
    const sending=i%3===2,failed=i%3===1,owner=i%2===0?"Alex Example":"Demo User";
    return {campaign_email_id:"preview-email-"+(i+2),subject:"Synthetic follow-up "+(i+2),sender_email:i%2===0?"alex@example.invalid":"demo@example.invalid",sender:{user_name:owner},template_name:"Follow-up",recipient_count:1,sent_count:!sending&&!failed?1:0,failed_count:failed?1:0,status:sending?"SENDING":failed?"FAILED":"SENT",created_at:new Date(Date.UTC(2026,10,27-i,12)).toISOString(),sent_at:sending?null:new Date(Date.UTC(2026,10,27-i,12,1)).toISOString(),body_html:"<p>Synthetic only.</p>",recipients:[{recipient_id:"preview-recipient-"+(i+3),name:sampleRecipient.name,email:sampleRecipient.email,status:sending?"PENDING":failed?"FAILED":"SENT"}]};
  })];
  const ok=data=>({success:true,data:structuredClone(data)});
  const page=(url,data)=>{
    const number=Number(url.searchParams.get("page")||1),limit=Number(url.searchParams.get("limit")||20);
    if(!Number.isSafeInteger(number)||number<1||!Number.isSafeInteger(limit)||limit<1||limit>100)throw Error("Invalid preview page");
    return {...ok(data.slice((number-1)*limit,number*limit)),pagination:{totalRecords:data.length,currentPage:number,totalPages:Math.ceil(data.length/limit)}};
  };
  async function request(method,endpoint,data){
    const url=new URL(endpoint,"https://preview.invalid");
    if(url.origin!=="https://preview.invalid")throw Error("External request blocked");
    if(method==="GET"&&url.pathname==="/api/campaigns"){
      if(failed){failed=false;throw Error("Simulated list failure");}
      const search=(url.searchParams.get("search")||"").toLowerCase();
      const q=url.searchParams,owner=q.get("owner"),from=q.get("dateFrom"),to=q.get("dateTo"),sort=q.get("sort")||"created_desc";
      const modes={created_desc:["campaign_created_at",-1],created_asc:["campaign_created_at",1],name_asc:["campaign_name",1],name_desc:["campaign_name",-1],updated_desc:["campaign_updated_at",-1]};
      if(!Object.hasOwn(modes,sort)||(from&&to&&from>to))throw Error("Invalid discovery query");
      const matches=rows.filter(row=>(row.campaign_name.toLowerCase().includes(search)||(q.get("discovery")==="1"&&(row.user?.user_name||"").toLowerCase().includes(search)))&&(!owner||row.campaign_user_fk===(owner==="me"?CAMPAIGN_PREVIEW_SESSION.vsph_user_id:owner==="unset"?null:owner))&&(!from||row.campaign_created_at.slice(0,10)>=from)&&(!to||row.campaign_created_at.slice(0,10)<=to));
      const [field,direction]=modes[sort],compare=(a,b)=>a===b?0:a<b?-1:1;
      matches.sort((a,b)=>direction*compare(a[field],b[field])||compare(a.campaign_id,b.campaign_id));
      const response=page(url,matches.map(row=>enrich(row)));
      if(search==="enterprise"&&holdSearch)await holdSearch();
      return response;
    }
    if(method==="GET"&&url.pathname==="/api/campaigns/owner-options"){
      const search=(url.searchParams.get("search")||"").toLowerCase();
      return {...ok(owners.filter(owner=>rows.some(row=>row.campaign_user_fk===owner.id)&&owner.label.toLowerCase().includes(search)).sort((a,b)=>a.label.localeCompare(b.label))),hasMore:false};
    }
    if(method==="GET"&&url.pathname==="/api/campaigns/emails"){
      if(failHistory){failHistory=false;throw Error("Simulated history failure");}
      const q=url.searchParams,search=(q.get("search")||"").toLowerCase(),sender=(q.get("sender")||"").toLowerCase(),status=q.get("status"),from=q.get("dateFrom"),to=q.get("dateTo");
      const matches=emails.filter(row=>row.subject.toLowerCase().includes(search)&&(!sender||[row.sender_email,row.sender?.user_name].some(v=>v?.toLowerCase().includes(sender)))&&(!status||row.status===status)&&(!from||row.created_at.slice(0,10)>=from)&&(!to||row.created_at.slice(0,10)<=to));
      matches.sort((a,b)=>b.created_at.localeCompare(a.created_at)||a.campaign_email_id.localeCompare(b.campaign_email_id));
      return page(url,matches.map(row=>{if(q.get("summary")!=="1")return row;return Object.fromEntries(Object.entries(row).filter(([key])=>!["body_html","recipients","error"].includes(key)));}));
    }
    if(method==="GET"&&url.pathname.startsWith("/api/campaigns/emails/")){
      if(failDetail){failDetail=false;throw Error("Simulated detail failure");}
      const email=emails.find(row=>url.pathname==="/api/campaigns/emails/"+row.campaign_email_id);
      if(email)return ok(email);
    }
    // Explicit opt-in only: record synthetic results in memory. Never call delivery services.
    if(method==="POST"&&url.pathname==="/api/campaigns/emails/send"&&mockSend&&!readonly){
      if(data?.sender_email!=="demo@example.invalid"||!data?.subject?.trim()||!data?.body_html?.trim()||!Array.isArray(data.contact_ids)||data.contact_ids.length!==1||data.contact_ids[0]!==sampleRecipient.contact_id)throw Error("Invalid synthetic send");
      if(data.attachments&&(!Array.isArray(data.attachments)||data.attachments.length>5||data.attachments.some(item=>!item.filename||!item.content||!item.content_type)))throw Error("Invalid synthetic attachments");
      const id="preview-mock-email-"+(++sendNumber),now=new Date().toISOString();
      emails.unshift({campaign_email_id:id,subject:data.subject,sender_email:data.sender_email,sender:{user_name:"Demo User"},template_name:null,recipient_count:1,sent_count:1,failed_count:0,status:"SENT",created_at:now,sent_at:now,body_html:data.body_html,recipients:[{recipient_id:id+"-recipient",name:sampleRecipient.name,email:sampleRecipient.email,status:"SENT"}]});
      return {success:true,message:"Synthetic send recorded; no email delivered.",data:{campaign_email_id:id,recipient_count:1,sent_count:1,failed_count:0,status:"SENT"}};
    }
    if(method==="GET"&&url.pathname==="/api/users"&&!readonly)return ok([{user_id:"preview-campaign-user",user_name:"Demo User"}]);
    if(method==="GET"&&url.pathname==="/api/email-templates")return ok(templateReview?[reviewTemplate,{...reviewTemplate,email_template_id:"review-draft-template",name:"Review draft",status:"DRAFT"}]:[]);
    if(method==="POST"&&url.pathname==="/api/campaigns/emails/preview"&&templateReview&&!readonly){
      if(data?.subject!==reviewTemplate.subject||data?.body_html!==reviewTemplate.body_html||data?.body_text!==reviewTemplate.body_text)throw Error("Synthetic preview requires the unchanged authored HTML and text.");
      return ok({subject:data.subject,html:data.body_html,text:data.body_text});
    }
    if(method==="GET"&&url.pathname==="/api/campaigns/email-senders")return ok([{email:"demo@example.invalid",name:"Demo User"}]);
    if(method==="GET"&&url.pathname==="/api/campaigns/email-recipients")return {...ok(mockSend&&!readonly?[sampleRecipient]:[]),total:mockSend&&!readonly?1:0,skipped:0};
    if(method==="GET"&&url.pathname==="/api/activity"&&url.searchParams.get("entity")==="campaign"&&rows.some(row=>row.campaign_id===url.searchParams.get("id"))&&contactsAllowed)return ok([]);
    if(method==="GET"&&url.pathname.startsWith("/api/campaigns/")){
      const row=rows.find(row=>url.pathname==="/api/campaigns/"+row.campaign_id);
      if(row)return ok(enrich(row,true));
    }
    if(method==="DELETE"&&!readonly){
      if(deleteFailurePending&&url.pathname==="/api/campaigns/preview-campaign-2"){deleteFailurePending=false;throw Error("Simulated deletion failure");}
      const before=rows.length;
      rows=rows.filter(row=>url.pathname!=="/api/campaigns/"+row.campaign_id);
      if(rows.length<before)return {success:true,deletedCount:1};
    }
    throw Error("Request outside campaign preview scope");
  }
  return {request};
}
