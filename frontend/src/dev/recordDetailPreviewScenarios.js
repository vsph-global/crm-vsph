// Development-only record stress cases. Wrap the isolated adapter, never a real API.
export const RECORD_DETAIL_LONG_NAME = "SyntheticRecordDetailLongMarker" + "UnbrokenName".repeat(16);
const longValue="ExtendedFieldValue".repeat(24);
const longNote="Synthetic long note. ".repeat(90);

export function withRecordDetailScenario(request,entity,scenario){
  const target="/api/"+(entity==="opportunity"?"opportunities":entity+"s")+"/preview-"+entity+"-1";
  let pending=true;
  return async(method,endpoint,data)=>{
    const response=await request(method,endpoint,data);
    const deletingTarget=(method==="DELETE"&&endpoint===target)||(entity==="project"&&method==="POST"&&endpoint==="/api/projects/delete"&&data?.ids?.length===1&&data.ids[0]==="preview-project-1");
    if(scenario==="delete-receipt"&&pending&&deletingTarget&&response?.success&&response.deletedCount===1){
      pending=false;
      await new Promise(resolve=>{
        window.addEventListener("record-detail-preview-release",()=>{
          delete document.documentElement.dataset.recordDetailHeld;
          resolve();
        },{once:true});
        document.documentElement.dataset.recordDetailHeld="true";
      });
    }
    if(method!=="GET"||endpoint!==target||!response?.success||!response.data)return response;
    if(scenario==="malformed-relations"&&entity==="campaign"){
      return {...response,data:{...response.data,contacts:{length:1},opportunities:"invalid collection"}};
    }
    if(scenario==="error"&&pending){pending=false;throw Error("SyntheticRecordDetailFailureMarker");}
    if(scenario==="loading"&&pending){
      pending=false;
      await new Promise(resolve=>{
        window.addEventListener("record-detail-preview-release",()=>{
          delete document.documentElement.dataset.recordDetailHeld;
          resolve();
        },{once:true});
        document.documentElement.dataset.recordDetailHeld="true";
      });
    }
    const row=response.data;
    if(scenario==="long"){
      const patch=entity==="opportunity"?{opportunity_name:RECORD_DETAIL_LONG_NAME,opportunity_owner:{...row.opportunity_owner,user_name:longValue},opportunity_account:row.opportunity_account?{...row.opportunity_account,account_name:longValue}:null,opportunity_next_step:longNote}:entity==="project"?{project_name:RECORD_DETAIL_LONG_NAME,project_location:longValue}:{campaign_name:RECORD_DETAIL_LONG_NAME,user:{...row.user,user_name:longValue},...(Array.isArray(row.contacts)?{contacts:row.contacts.map(contact=>({...contact,contact_firstname:longValue,contact_professional_email:longValue+"@example.invalid"}))}:{}),...(Array.isArray(row.opportunities)?{opportunities:row.opportunities.map(opp=>({...opp,opportunity_name:longValue}))}:{})};
      return {...response,data:{...row,...patch}};
    }
    if(scenario==="minimal"){
      const patch=entity==="opportunity"?{opportunity_owner:null,opportunity_owner_fk:null,opportunity_account:null,opportunity_account_fk:null,opportunity_contact:null,opportunity_contact_fk:null,opportunity_stage:null,opportunity_value:null,opportunity_currency:null,opportunity_next_step:null,opportunity_close_date:null,opportunity_created_at:null}:entity==="project"?{project_location:null,project_type:null,project_date:null,project_is_active:null,project_created_at:null}:{user:null,campaign_user_fk:null,campaign_created_at:null,_count:{...(Object.hasOwn(row._count??{},"contacts")?{contacts:0}:{}),...(Object.hasOwn(row._count??{},"opportunities")?{opportunities:0}:{})},...(Array.isArray(row.contacts)?{contacts:[]}:{}),...(Array.isArray(row.opportunities)?{opportunities:[]}:{})};
      return {...response,data:{...row,...patch}};
    }
    return response;
  };
}
