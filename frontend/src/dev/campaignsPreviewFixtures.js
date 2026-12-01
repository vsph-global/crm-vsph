// Synthetic data only. No unrecognized request can reach a real backend.
export const CAMPAIGN_PREVIEW_SESSION={vsph_user_id:"preview-campaign-user",vsph_user_name:"Demo User",vsph_user_email:"demo@example.invalid",vsph_user_role:"ADMIN",vsph_org_role:"ORG_ADMIN",vsph_user_owner:"false"};
export function createCampaignsPreviewStore({empty=false,failFirst=false,readonly=false,holdSearch=null}={}){
  let failed=failFirst;
  let rows=empty?[]:Array.from({length:28},(_,i)=>({campaign_id:"preview-campaign-"+(i+1),campaign_name:["Enterprise outreach","AMC","Partner engagement","Service introduction"][i]||"Example campaign "+(i+1),campaign_user_fk:i%4===3?null:"preview-campaign-user",user:i%4===3?null:{user_name:["Demo User","Alex Example","Jamie Example"][i%3]},campaign_created_at:new Date(Date.UTC(2026,10,28-i)).toISOString(),campaign_updated_at:new Date(Date.UTC(2026,10,28-i)).toISOString()}));
  const email={campaign_email_id:"preview-email-1",subject:"Synthetic introduction",sender_email:"demo@example.invalid",sender:{user_name:"Demo User"},template_name:"Introduction",recipient_count:2,sent_count:1,failed_count:1,status:"SENT",created_at:"2026-11-28T12:00:00Z",sent_at:"2026-11-28T12:00:05Z",body_html:"<p>Synthetic preview only.</p>",recipients:[]};
  const ok=data=>({success:true,data:structuredClone(data)});
  const page=(url,data)=>{
    const number=Number(url.searchParams.get("page")||1),limit=Number(url.searchParams.get("limit")||20);
    if(!Number.isSafeInteger(number)||number<1||!Number.isSafeInteger(limit)||limit<1||limit>100)throw Error("Invalid preview page");
    return {...ok(data.slice((number-1)*limit,number*limit)),pagination:{totalRecords:data.length,currentPage:number,totalPages:Math.ceil(data.length/limit)}};
  };
  async function request(method,endpoint){
    const url=new URL(endpoint,"https://preview.invalid");
    if(url.origin!=="https://preview.invalid")throw Error("External request blocked");
    if(method==="GET"&&url.pathname==="/api/campaigns"){
      if(failed){failed=false;throw Error("Simulated list failure");}
      const search=(url.searchParams.get("search")||"").toLowerCase();
      const response=page(url,rows.filter(row=>row.campaign_name.toLowerCase().includes(search)));
      if(search==="enterprise"&&holdSearch)await holdSearch();
      return response;
    }
    if(method==="GET"&&url.pathname==="/api/campaigns/emails")return page(url,empty?[]:[email]);
    if(method==="GET"&&url.pathname==="/api/campaigns/emails/preview-email-1"&&!empty)return ok(email);
    if(method==="GET"&&url.pathname==="/api/users"&&!readonly)return ok([{user_id:"preview-campaign-user",user_name:"Demo User"}]);
    if(method==="GET"&&url.pathname==="/api/email-templates")return ok([]);
    if(method==="GET"&&url.pathname==="/api/campaigns/email-senders")return ok([{email:"demo@example.invalid",user_name:"Demo User"}]);
    if(method==="GET"&&url.pathname==="/api/campaigns/email-recipients")return {...ok([]),total:0,skipped:0};
    if(method==="GET"&&url.pathname.startsWith("/api/campaigns/")){
      const row=rows.find(row=>url.pathname==="/api/campaigns/"+row.campaign_id);
      if(row)return ok({...row,_count:{contacts:0,opportunities:0},contacts:[],opportunities:[]});
    }
    if(method==="DELETE"&&!readonly){
      const before=rows.length;
      rows=rows.filter(row=>url.pathname!=="/api/campaigns/"+row.campaign_id);
      if(rows.length<before)return {success:true};
    }
    throw Error("Request outside campaign preview scope");
  }
  return {request};
}
