const names=["Enterprise partnership","Annual service contract","Corporate onboarding","Consulting agreement","Regional expansion","Managed services","Pilot program","Renewal discussion","Distribution agreement","Logistics contract","Platform evaluation","Support renewal","Product trial","Implementation services","Channel partnership","Training agreement","Technical assessment","Supply agreement","Cloud migration","Customer expansion","Research collaboration","Strategic alliance","Maintenance contract","New market launch","Security review","Advisory services","Infrastructure upgrade","Final pilot"];
const stages=["PITCH_DONE","FOLLOW_UP","CONTRACT_OUT","CLOSED_WON","CLOSED_LOST",null];
const owner={user_id:"preview-opportunity-owner",user_name:"Demo User",user_email:"demo@example.invalid"};
export const OPPORTUNITY_PREVIEW_SESSION={vsph_user_id:owner.user_id,vsph_user_name:owner.user_name,vsph_user_email:owner.user_email,vsph_user_role:"ADMIN",vsph_org_role:"ORG_ADMIN",vsph_user_owner:"false"};
const clone=value=>JSON.parse(JSON.stringify(value));
export function createOpportunitiesPreviewStore({empty=false,failFirst=false,readOnly=false}={}){
  let failed=failFirst;
  let records=empty?[]:names.map((name,index)=>({
    opportunity_id:"preview-opportunity-"+(index+1),opportunity_name:name,opportunity_stage:stages[index%stages.length],
    opportunity_owner_fk:owner.user_id,opportunity_owner:owner,
    opportunity_account_fk:index%5===4?null:"preview-linked-"+index,opportunity_account:index%5===4?null:{account_name:["Meridian Technologies","Northstar Solutions","Atlas Industries","Vertex Systems"][index%4]},
    opportunity_contact:null,opportunity_close_date:new Date(Date.UTC(2026,11,index+1)).toISOString(),opportunity_created_at:new Date(Date.UTC(2026,10,28-index)).toISOString()
  }));
  const ok=data=>({success:true,data:clone(data)});
  async function request(method,endpoint){
    const url=new URL(endpoint,"https://preview.invalid");
    if(url.origin!=="https://preview.invalid")throw Error("External requests are not supported");
    if(method==="GET"&&url.pathname==="/api/opportunities"){
      if(failed){failed=false;throw Error("Simulated list failure");}
      const search=(url.searchParams.get("search")||"").toLowerCase(),stage=url.searchParams.get("stage");
      const page=Number(url.searchParams.get("page")||1),limit=Number(url.searchParams.get("limit")||20);
      const matches=records.filter(row=>row.opportunity_name.toLowerCase().includes(search)&&(!stage||row.opportunity_stage===stage));
      return {...ok(matches.slice((page-1)*limit,page*limit)),pagination:{totalRecords:matches.length,currentPage:page,totalPages:Math.ceil(matches.length/limit)}};
    }
    if(method==="GET"&&url.pathname==="/api/search")return ok([]);
    const id=/^\/api\/opportunities\/([^/]+)$/.exec(url.pathname)?.[1];
    if(id&&method==="GET"){const row=records.find(item=>item.opportunity_id===id);if(!row)throw Error("Opportunity not found");return ok(row);}
    if(id&&method==="DELETE"&&!readOnly){
      if(!records.some(row=>row.opportunity_id===id))throw Error("Opportunity not found");
      records=records.filter(row=>row.opportunity_id!==id);return {success:true};
    }
    throw Error("Outside the Opportunities listing preview: "+method+" "+url.pathname);
  }
  return {request};
}
