// Synthetic fixtures only; every unsupported request fails closed.
export const PROJECT_PREVIEW_SESSION={vsph_user_id:"preview-project-user",vsph_user_name:"Demo User",vsph_user_email:"demo@example.invalid",vsph_user_role:"ADMIN",vsph_org_role:"ORG_ADMIN",vsph_user_owner:"false"};
export function createProjectsPreviewStore({empty=false,failFirst=false}={}){
  let failed=failFirst;
  let rows=empty?[]:Array.from({length:28},(_,i)=>({project_id:"preview-project-"+(i+1),project_name:["Atlas","Meridian","Horizon","Vertex"][i]||"Example project "+(i+1),project_location:["Mumbai","Delhi","Pune","Bengaluru"][i%4],project_type:i%2?"OUTBOUND":"INBOUND",project_is_active:i%5===3?"INACTIVE":"ACTIVE",project_date:new Date(Date.UTC(2026,10,28-i)).toISOString(),project_created_at:new Date(Date.UTC(2026,10,28-i)).toISOString()}));
  const ok=data=>({success:true,data:structuredClone(data)});
  async function request(method,endpoint,body){
    const url=new URL(endpoint,"https://preview.invalid");
    if(url.origin!=="https://preview.invalid")throw Error("External request blocked");
    if(method==="GET"&&url.pathname==="/api/projects"){
      if(failed){failed=false;throw Error("Simulated list failure");}
      const search=(url.searchParams.get("search")||"").toLowerCase(),page=Number(url.searchParams.get("page")||1),limit=Number(url.searchParams.get("limit")||20);
      const matches=rows.filter(row=>[row.project_name,row.project_location].some(value=>value.toLowerCase().includes(search)));
      return {...ok(matches.slice((page-1)*limit,page*limit)),pagination:{totalRecords:matches.length,currentPage:page,totalPages:Math.ceil(matches.length/limit)}};
    }
    if(method==="GET"&&url.pathname==="/api/projects/enums")return ok({types:["INBOUND","OUTBOUND"],statuses:["ACTIVE","INACTIVE"]});
    if(method==="GET"&&url.pathname.startsWith("/api/projects/")){
      const row=rows.find(row=>row.project_id===url.pathname.split("/").at(-1));if(row)return ok(row);
    }
    if(method==="POST"&&url.pathname==="/api/projects/delete"&&Array.isArray(body?.ids)){
      rows=rows.filter(row=>!body.ids.includes(row.project_id));return {success:true};
    }
    throw Error("Request outside project preview scope");
  }
  return {request};
}
