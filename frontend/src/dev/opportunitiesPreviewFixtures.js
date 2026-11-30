const names=["Enterprise partnership","Annual service contract","Corporate onboarding","Consulting agreement","Regional expansion","Managed services","Pilot program","Renewal discussion","Distribution agreement","Logistics contract","Platform evaluation","Support renewal","Product trial","Implementation services","Channel partnership","Training agreement","Technical assessment","Supply agreement","Cloud migration","Customer expansion","Research collaboration","Strategic alliance","Maintenance contract","New market launch","Security review","Advisory services","Infrastructure upgrade","Final pilot"];
const stages=["PITCH_DONE","FOLLOW_UP","CONTRACT_OUT","CLOSED_WON","CLOSED_LOST",null];
const owner={user_id:"preview-opportunity-owner",user_name:"Demo User",user_email:"demo@example.invalid"};
const second={user_id:"preview-opportunity-other",user_name:"Maya Rao",user_email:"maya@example.invalid"};
export const OPPORTUNITY_PREVIEW_SESSION={vsph_user_id:owner.user_id,vsph_user_name:owner.user_name,vsph_user_email:owner.user_email,vsph_user_role:"ADMIN",vsph_org_role:"ORG_ADMIN",vsph_user_owner:"false"};
const clone=value=>JSON.parse(JSON.stringify(value));
export function createOpportunitiesPreviewStore({empty=false,failFirst=false,readOnly=false,failDelete=false,unknownDelete=false}={}){
  let failed=failFirst,deleteFailed=false,unknownFailed=false;
  let records=empty?[]:names.map((name,index)=>({
    opportunity_id:"preview-opportunity-"+(index+1),opportunity_name:name,opportunity_stage:stages[index%stages.length],
    opportunity_owner_fk:index%2===0?owner.user_id:second.user_id,opportunity_owner:index%2===0?owner:second,
    opportunity_account_fk:index%5===4?null:"preview-linked-"+(index%4),opportunity_account:index%5===4?null:{account_name:["Meridian Technologies","Northstar Solutions","Atlas Industries","Vertex Systems"][index%4]},
    opportunity_contact_fk:index%3===0?"preview-contact-"+index:null,
    opportunity_contact:index%3===0?{contact_firstname:["Riya","Arjun","Neha","Dev"][index%4],contact_lastname:"Sharma"}:null,
    opportunity_value:index%5===4?null:index===1?"0":String((index+1)*12500)+".50",
    opportunity_currency:index%5===4?null:["INR","USD","EUR"][index%3],
    opportunity_next_step:index%4===3?null:["Send proposal","Confirm requirements","Schedule follow-up"][index%3],
    opportunity_close_date:new Date(Date.UTC(2026,11,index+1)).toISOString(),opportunity_created_at:new Date(Date.UTC(2026,10,28-index)).toISOString(),opportunity_updated_at:new Date(Date.UTC(2026,10,28-index)).toISOString()
  }));
  const ok=data=>({success:true,data:clone(data)});
  const project=row=>readOnly?{...row,opportunity_account:null,opportunity_account_fk:null,opportunity_contact:null,opportunity_contact_fk:null}:row;
  async function request(method,endpoint){
    const url=new URL(endpoint,"https://preview.invalid");
    if(url.origin!=="https://preview.invalid")throw Error("External requests are not supported");
    if(method==="GET"&&url.pathname==="/api/opportunities"){
      if(failed){failed=false;throw Error("Simulated list failure");}
      const search=(url.searchParams.get("search")||"").toLowerCase(),stage=url.searchParams.get("stage");
      const page=Number(url.searchParams.get("page")||1),limit=Number(url.searchParams.get("limit")||20);
      const q=url.searchParams,ownerFilter=q.get("owner"),account=q.get("account"),from=q.get("closeFrom"),to=q.get("closeTo"),sort=q.get("sort")||"created_desc",discovery=q.get("discovery")==="1";
      const matches=records.filter(row=>[row.opportunity_name,...(discovery?[row.opportunity_owner.user_name,...(!readOnly?[row.opportunity_account?.account_name]:[])]:[])].some(value=>String(value||"").toLowerCase().includes(search))&&
        (!stage||(stage==="unset"?row.opportunity_stage===null:row.opportunity_stage===stage))&&
        (!ownerFilter||row.opportunity_owner_fk===(ownerFilter==="me"?owner.user_id:ownerFilter))&&
        (!account||(account==="unset"?row.opportunity_account_fk===null:row.opportunity_account_fk===account))&&
        (!from||row.opportunity_close_date.slice(0,10)>=from)&&(!to||row.opportunity_close_date.slice(0,10)<=to));
      const [field,direction]=({created_desc:["opportunity_created_at",-1],created_asc:["opportunity_created_at",1],name_asc:["opportunity_name",1],name_desc:["opportunity_name",-1],updated_desc:["opportunity_updated_at",-1],close_asc:["opportunity_close_date",1],close_desc:["opportunity_close_date",-1]})[sort]||["opportunity_created_at",-1];
      matches.sort((a,b)=>direction*String(a[field]).localeCompare(String(b[field]))||a.opportunity_id.localeCompare(b.opportunity_id));
      const selected=matches.slice((page-1)*limit,page*limit).map(project);
      return {...ok(selected),pagination:{totalRecords:matches.length,currentPage:page,totalPages:Math.ceil(matches.length/limit)}};
    }
    if(method==="GET"&&url.pathname==="/api/opportunities/filter-options"){
      const kind=url.searchParams.get("kind"),search=(url.searchParams.get("search")||"").toLowerCase();
      if(!["owner","account"].includes(kind)||kind==="account"&&readOnly)throw Error("Invalid filter kind");
      const options=records.map(row=>kind==="owner"?{id:row.opportunity_owner_fk,label:row.opportunity_owner.user_name}:{id:row.opportunity_account_fk,label:row.opportunity_account?.account_name}).filter(item=>item.id&&item.label.toLowerCase().includes(search));
      const unique=[...new Map(options.map(item=>[item.id,item])).values()].sort((a,b)=>a.label.localeCompare(b.label)||a.id.localeCompare(b.id));
      return {...ok(unique.slice(0,50)),hasMore:unique.length>50};
    }
    if(method==="GET"&&url.pathname==="/api/search")return ok([]);
    if(method==="GET"&&url.pathname==="/api/activity"&&!readOnly&&url.searchParams.get("entity")==="opportunity")return ok([]);
    const id=/^\/api\/opportunities\/([^/]+)$/.exec(url.pathname)?.[1];
    if(id&&method==="GET"){const row=records.find(item=>item.opportunity_id===id);if(!row){const error=Error("Opportunity not found");error.status=404;throw error;}return ok(project(row));}
    if(id&&method==="DELETE"&&!readOnly){
      if(!records.some(row=>row.opportunity_id===id))throw Error("Opportunity not found");
      if(failDelete&&!deleteFailed&&id==="preview-opportunity-2"){deleteFailed=true;throw Error("Simulated temporary delete failure");}
      records=records.filter(row=>row.opportunity_id!==id);
      if(unknownDelete&&!unknownFailed){unknownFailed=true;throw Error("Simulated response lost after deletion");}
      return {success:true,deletedCount:1};
    }
    throw Error("Outside the Opportunities listing preview: "+method+" "+url.pathname);
  }
  return {request};
}
