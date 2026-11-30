// Synthetic account fixtures. No network, database, token or persistent storage.
const companies=["Apex Technologies","Meridian Industries","Northstar Retail","Crest Financial","Vertex Solutions","Horizon Logistics","Silverline Systems","Pioneer Manufacturing","Juniper Partners","Atlas Foods","Harbor Digital","Summit Services","Orbit Engineering","Cedar Finance","Bluewater Consulting","Ridgeway Retail","Oakfield Technologies","Evergreen Labs","Solstice Software","Cobalt Industries","Riverstone Energy","Crescent Media","Maple Works","Nimbus Distribution","Willow Ventures","Redwood Analytics","Aurora Supply","Example company with an unusually long registered legal name"];
const types=["CUSTOMER","PROSPECT","PARTNER","RESELLER","DISTRIBUTOR","COMPETITER"];
const industries=["Technology","Manufacturing","Retail","Finance","Logistics"];
const cities=["Bengaluru","Mumbai","Delhi","Pune","Hyderabad","Chennai"];
const owner={user_id:"preview-account-owner",user_name:"Demo User",user_email:"demo@example.invalid"};
const clone=value=>JSON.parse(JSON.stringify(value));
export const ACCOUNT_PREVIEW_SESSION={vsph_user_id:owner.user_id,vsph_user_name:owner.user_name,vsph_user_email:owner.user_email,vsph_user_role:"ADMIN",vsph_org_role:"ORG_ADMIN",vsph_user_owner:"false"};
export function createAccountsPreviewStore({empty=false,failFirst=false}={}){
  let failed=failFirst;
  let records=empty?[]:companies.map((name,index)=>({
    account_id:"preview-account-"+(index+1),account_code:"ACC-"+String(index+1).padStart(6,"0"),account_name:name,
    account_type:index===10?null:types[index%types.length],account_industry:index===12?"":industries[index%industries.length],
    account_city:index===5?"":cities[index%cities.length],account_country:index===5?"":"India",
    account_account_status:index%7===3?"INACTIVE":"ACTIVE",account_owner_fk:owner.user_id,owner,
    account_website:"",account_email:"",account_phone:"",account_employees_size:null,
    account_created_at:"2026-11-01T12:00:00.000Z",account_updated_at:"2026-11-01T12:00:00.000Z",
    account_billing_address:[],account_shipping_address:[],account_contacts:[],account_children:[],opportunities:[]
  }));
  const ok=data=>({success:true,data:clone(data)});
  async function request(method,endpoint,body){
    const url=new URL(endpoint,"https://preview.invalid");
    if(url.origin!=="https://preview.invalid")throw Error("External requests are not supported");
    if(method==="GET"&&url.pathname==="/api/accounts"){
      if(failed){failed=false;throw Error("Simulated list failure");}
      const search=(url.searchParams.get("search")||"").toLowerCase(),page=Number(url.searchParams.get("page")||1),limit=Number(url.searchParams.get("limit")||20);
      const matches=records.filter(row=>[row.account_name,row.account_industry,row.account_city].some(value=>String(value||"").toLowerCase().includes(search)));
      return {...ok(matches.slice((page-1)*limit,page*limit)),pagination:{totalRecords:matches.length,currentPage:page,totalPages:Math.ceil(matches.length/limit)}};
    }
    if(method==="GET"&&url.pathname==="/api/accounts/types")return ok(["Customer","Prospect","Partner","Reseller","Distributor","Competitor"]);
    if(method==="GET"&&url.pathname==="/api/search")return ok([]);
    const id=/^\/api\/accounts\/([^/]+)$/.exec(url.pathname)?.[1];
    if(id&&method==="GET"){const row=records.find(item=>item.account_id===id);if(!row)throw Error("Account not found");return ok(row);}
    // Listing preview permits fixture deletion; create/edit form integration is intentionally not simulated.
    if(method==="DELETE"&&url.pathname==="/api/accounts"&&Array.isArray(body?.ids)){
      records=records.filter(row=>!body.ids.includes(row.account_id));return {success:true};
    }
    throw Error("Outside the Accounts listing preview: "+method+" "+url.pathname);
  }
  return {request};
}
