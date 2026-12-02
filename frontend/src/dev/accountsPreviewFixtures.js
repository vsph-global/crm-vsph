// Synthetic account fixtures. No network, database, token or persistent storage.
const companies=["Apex Technologies","Meridian Industries","Northstar Retail","Crest Financial","Vertex Solutions","Horizon Logistics","Silverline Systems","Pioneer Manufacturing","Juniper Partners","Atlas Foods","Harbor Digital","Summit Services","Orbit Engineering","Cedar Finance","Bluewater Consulting","Ridgeway Retail","Oakfield Technologies","Evergreen Labs","Solstice Software","Cobalt Industries","Riverstone Energy","Crescent Media","Maple Works","Nimbus Distribution","Willow Ventures","Redwood Analytics","Aurora Supply","Example company with an unusually long registered legal name"];
const types=["CUSTOMER","PROSPECT","PARTNER","RESELLER","DISTRIBUTOR","COMPETITER"];
const industries=["Technology","Manufacturing","Retail","Finance","Logistics"];
const cities=["Bengaluru","Mumbai","Delhi","Pune","Hyderabad","Chennai"];
const owner={user_id:"preview-account-owner",user_name:"Demo User",user_email:"demo@example.invalid"};
const otherOwner={user_id:"preview-account-other",user_name:"Maya Rao",user_email:"maya@example.invalid"};
const clone=value=>JSON.parse(JSON.stringify(value));
export const ACCOUNT_PREVIEW_SESSION={vsph_user_id:owner.user_id,vsph_user_name:owner.user_name,vsph_user_email:owner.user_email,vsph_user_role:"ADMIN",vsph_org_role:"ORG_ADMIN",vsph_user_owner:"false"};
export function createAccountsPreviewStore({empty=false,failFirst=false,relationshipAccess="all",failDeleteId="",populatedDetail=false}={}){
  let failed=failFirst;
  let records=empty?[]:companies.map((name,index)=>({
    account_id:"preview-account-"+(index+1),account_code:"ACC-"+String(index+1).padStart(6,"0"),account_name:name,
    account_type:index===10?null:types[index%types.length],account_industry:index===12?"":industries[index%industries.length],
    account_industry_fk:index===12?null:"preview-industry-"+(index%industries.length),
    account_city:index===5?"":cities[index%cities.length],account_country:index===5?"":"India",
    account_account_status:index%7===3?"INACTIVE":"ACTIVE",account_owner_fk:index%3===0?owner.user_id:otherOwner.user_id,owner:index%3===0?owner:otherOwner,
    account_website:"",account_email:"",account_phone:"",account_employees_size:null,
    account_created_at:new Date(Date.UTC(2026,10,28-index,12)).toISOString(),account_updated_at:new Date(Date.UTC(2026,10,28-index,12)).toISOString(),
    account_billing_address:[],account_shipping_address:[],account_contacts:[],account_children:[],opportunities:[]
  }));
  if(populatedDetail&&records.length){
    const first=records[0];
    Object.assign(first,{account_website:"apex.example.invalid",account_phone:"+91 00000 00000",account_employees_size:120,
      account_billing_address:[{billing_street:"12 Example Avenue",billing_city:"Bengaluru",billing_state:"Karnataka",billing_zip:"560001",billing_country:"India"}],
      account_shipping_address:[{shipping_street:"24 Example Road",shipping_city:"Bengaluru",shipping_state:"Karnataka",shipping_zip:"560002",shipping_country:"India"}],
      account_contacts:[{contact_id:"preview-account-contact-1",contact_firstname:"Riya",contact_lastname:"Sen",contact_designation:"Operations Lead",contact_professional_email:"riya@example.invalid",contact_status:"ACTIVE"}],
      opportunities:[{opportunity_id:"preview-account-opportunity-1",opportunity_name:"Platform modernization",opportunity_stage:"FOLLOW_UP",opportunity_close_date:"2026-12-15"}],
      account_children:[{account_id:records[1].account_id,account_name:records[1].account_name,account_code:records[1].account_code,account_account_status:records[1].account_account_status}]
    });
  }
  const ok=data=>({success:true,data:clone(data)});
  async function request(method,endpoint,body){
    const url=new URL(endpoint,"https://preview.invalid");
    if(url.origin!=="https://preview.invalid")throw Error("External requests are not supported");
    if(method==="GET"&&url.pathname==="/api/accounts"){
      if(failed){failed=false;throw Error("Simulated list failure");}
      const search=(url.searchParams.get("search")||"").toLowerCase(),page=Number(url.searchParams.get("page")||1),limit=Number(url.searchParams.get("limit")||20);
      const q=url.searchParams,ownerFilter=q.get("owner"),industry=q.get("industry"),type=q.get("type"),status=q.get("status"),sort=q.get("sort")||"created_desc";
      const matches=records.filter(row=>[row.account_name,row.account_code,row.account_industry,row.account_city,row.account_country].some(value=>String(value||"").toLowerCase().includes(search))&&
        (!ownerFilter||row.account_owner_fk===(ownerFilter==="me"?owner.user_id:ownerFilter))&&(!industry||(industry==="unset"?row.account_industry_fk===null:row.account_industry_fk===industry))&&
        (!type||(type==="unset"?row.account_type===null:row.account_type===type))&&(!status||row.account_account_status===status));
      const [field,direction]=({created_desc:["account_created_at",-1],created_asc:["account_created_at",1],name_asc:["account_name",1],name_desc:["account_name",-1],updated_desc:["account_updated_at",-1]})[sort]||["account_created_at",-1];
      matches.sort((a,b)=>direction*String(a[field]).localeCompare(String(b[field]))||a.account_id.localeCompare(b.account_id));
      const selected=matches.slice((page-1)*limit,page*limit);
      const enriched=q.get("context")==="1"?selected.map(row=>{
        const i=Number(row.account_id.split("-").at(-1));
        const metric=(allowed,count)=>!allowed?{status:"restricted"}:relationshipAccess==="unavailable"?{status:"unavailable"}:{status:"available",count};
        return {...row,relationshipContext:{ownerName:row.owner.user_name,contacts:metric(relationshipAccess!=="none",i%5),openOpportunities:metric(!["none","contacts"].includes(relationshipAccess),i%3)}};
      }):selected;
      return {...ok(enriched),pagination:{totalRecords:matches.length,currentPage:page,totalPages:Math.ceil(matches.length/limit)}};
    }
    if(method==="GET"&&url.pathname==="/api/accounts/filter-options"){
      const kind=url.searchParams.get("kind"),search=(url.searchParams.get("search")||"").toLowerCase();
      if(!["owner","industry"].includes(kind))throw Error("Invalid filter kind");
      const values=records.map(row=>kind==="owner"?{id:row.account_owner_fk,label:row.owner.user_name}:{id:row.account_industry_fk,label:row.account_industry}).filter(item=>item.id&&item.label.toLowerCase().includes(search));
      const unique=[...new Map(values.map(item=>[item.id,item])).values()].sort((a,b)=>a.label.localeCompare(b.label)||a.id.localeCompare(b.id));
      return {...ok(unique.slice(0,50)),hasMore:unique.length>50};
    }
    if(method==="GET"&&url.pathname==="/api/accounts/types")return ok(["Customer","Prospect","Partner","Reseller","Distributor","Competitor"]);
    if(method==="GET"&&url.pathname==="/api/search")return ok([]);
    if(populatedDetail&&method==="GET"&&url.pathname==="/api/activity"&&url.searchParams.get("entity")==="account"&&url.searchParams.get("id")==="preview-account-1"&&records.some(row=>row.account_id==="preview-account-1")){
      return ok(relationshipAccess==="none"?[]:[{id:"preview-account-call-1",type:"call",title:"Discovery call",description:"Discussed requirements for platform modernization.",contact:"Riya Sen",user:owner.user_name,created_at:"2026-11-30T09:00:00Z"}]);
    }
    const id=/^\/api\/accounts\/([^/]+)$/.exec(url.pathname)?.[1];
    if(id&&method==="GET"){
      const row=records.find(item=>item.account_id===id);if(!row)throw Error("Account not found");
      const {account_contacts,opportunities,...rest}=row;
      return ok({...rest,...(relationshipAccess!=="none"?{account_contacts}:{}),...(!["none","contacts"].includes(relationshipAccess)?{opportunities}:{})});
    }
    // Listing preview permits fixture deletion; create/edit form integration is intentionally not simulated.
    if(method==="DELETE"&&url.pathname==="/api/accounts"&&Array.isArray(body?.ids)){
      if(["none","contacts"].includes(relationshipAccess))throw Error("DELETE not permitted");
      if(failDeleteId&&body.ids.includes(failDeleteId)){failDeleteId="";throw Error("Simulated deletion failure");}
      const before=records.length;
      records=records.filter(row=>!body.ids.includes(row.account_id));return {success:true,deletedCount:before-records.length};
    }
    throw Error("Outside the Accounts listing preview: "+method+" "+url.pathname);
  }
  return {request};
}
