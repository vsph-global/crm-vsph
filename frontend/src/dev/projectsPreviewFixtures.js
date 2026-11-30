// Synthetic fixtures only; every unsupported request fails closed.
export const PROJECT_PREVIEW_SESSION={vsph_user_id:"preview-project-user",vsph_user_name:"Demo User",vsph_user_email:"demo@example.invalid",vsph_user_role:"ADMIN",vsph_org_role:"ORG_ADMIN",vsph_user_owner:"false"};
export function createProjectsPreviewStore({empty=false,failFirst=false,relationshipAccess="all",failDeleteId="",holdSearch=null}={}){
  let failed=failFirst,deleteFailure=failDeleteId;
  let rows=empty?[]:Array.from({length:28},(_,i)=>({project_id:"preview-project-"+(i+1),project_name:["Atlas","Meridian","Horizon","Vertex"][i]||"Example project "+(i+1),project_location:["Mumbai","Delhi","Pune","Bengaluru"][i%4],project_type:i===27?null:i%2?"OUTBOUND":"INBOUND",project_is_active:i===27?null:i%5===3?"INACTIVE":"ACTIVE",project_date:i===27?null:new Date(Date.UTC(2026,10,28-i)).toISOString(),project_updated_at:new Date(Date.UTC(2026,10,28-i)).toISOString(),project_created_at:new Date(Date.UTC(2026,10,28-i)).toISOString()}));
  const ok=data=>({success:true,data:structuredClone(data)});
  async function request(method,endpoint,body){
    const url=new URL(endpoint,"https://preview.invalid");
    if(url.origin!=="https://preview.invalid")throw Error("External request blocked");
    if(method==="GET"&&url.pathname==="/api/projects"){
      if(failed){failed=false;throw Error("Simulated list failure");}
      const search=(url.searchParams.get("search")||"").toLowerCase(),page=Number(url.searchParams.get("page")||1),limit=Number(url.searchParams.get("limit")||20);
      const q=url.searchParams,type=q.get("type"),status=q.get("status"),location=(q.get("location")||"").toLowerCase(),from=q.get("dateFrom"),to=q.get("dateTo"),sort=q.get("sort")||"created_desc";
      const matches=rows.filter(row=>[row.project_name,row.project_location].some(value=>String(value??"").toLowerCase().includes(search))&&
        (!type||row.project_type===(type==="unset"?null:type))&&(!status||row.project_is_active===(status==="unset"?null:status))&&
        (!location||row.project_location.toLowerCase().includes(location))&&
        (!from||(row.project_date&&row.project_date.slice(0,10)>=from))&&(!to||(row.project_date&&row.project_date.slice(0,10)<=to)));
      const modes={created_desc:["project_created_at",-1],created_asc:["project_created_at",1],name_asc:["project_name",1],name_desc:["project_name",-1],date_asc:["project_date",1],date_desc:["project_date",-1],updated_desc:["project_updated_at",-1]};
      if(!Object.hasOwn(modes,sort))throw Error("Invalid sort");
      const [field,direction]=modes[sort];
      const compare=(a,b)=>a===b?0:a===null?-1:b===null?1:a<b?-1:1;
      matches.sort((a,b)=>direction*compare(a[field],b[field])||compare(a.project_id,b.project_id));
      const metric=(allowed,count)=>!allowed?{status:"restricted"}:relationshipAccess==="unavailable"?{status:"unavailable"}:{status:"available",count};
      const contactsAllowed=!["none","opportunities"].includes(relationshipAccess),opportunitiesAllowed=!["none","contacts"].includes(relationshipAccess);
      const data=matches.slice((page-1)*limit,page*limit).map(row=>{
        const n=Number(row.project_id.split("-").at(-1)),contacts=metric(contactsAllowed,n===1?2:0),openOpportunities=metric(opportunitiesAllowed,n===1?1:0);
        const _count={...(contacts.status==="available"?{contacts:contacts.count}:{}),...(openOpportunities.status==="available"?{opportunities:n===1?3:0}:{})};
        return {...row,_count,...(q.get("context")==="1"?{relationshipContext:{contacts,openOpportunities}}:{})};
      });
      const response={...ok(data),pagination:{totalRecords:matches.length,currentPage:page,totalPages:Math.ceil(matches.length/limit)}};
      if(search==="atlas"&&holdSearch)await holdSearch();
      return response;
    }
    if(method==="GET"&&url.pathname==="/api/activity"&&url.searchParams.get("entity")==="project"&&rows.some(row=>row.project_id===url.searchParams.get("id"))){
      if(["none","opportunities"].includes(relationshipAccess))throw Error("Activity not permitted");
      return ok([{type:"call",id:"preview-call",title:"Synthetic call",description:"",created_at:"2026-11-28T12:00:00Z",user:"Demo User",contact:"Demo Contact"}]);
    }
    if(method==="GET"&&url.pathname==="/api/projects/enums")return ok({types:["INBOUND","OUTBOUND"],statuses:["ACTIVE","INACTIVE"]});
    if(method==="GET"&&url.pathname.startsWith("/api/projects/")){
      const row=rows.find(row=>row.project_id===url.pathname.split("/").at(-1));if(row)return ok(row);
    }
    if(method==="POST"&&url.pathname==="/api/projects/delete"&&Array.isArray(body?.ids)){
      if(["none","contacts","opportunities"].includes(relationshipAccess))throw Error("Delete not permitted");
      if(deleteFailure&&body.ids.includes(deleteFailure)){deleteFailure="";throw Error("Simulated delete failure");}
      const before=rows.length;
      rows=rows.filter(row=>!body.ids.includes(row.project_id));return {success:true,deletedCount:before-rows.length};
    }
    throw Error("Request outside project preview scope");
  }
  return {request};
}
