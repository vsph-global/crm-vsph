const addressFields = ["street","city","state","zip","country"];
const defaults = {
  account_name:"", account_type:"", account_phone:"", account_website:"",
  account_email:"", account_city:"", account_country:"", account_industry:"",
  account_employees_size:"", account_description:"", account_account_status:"ACTIVE",
  account_annual_revenue:"",
  ...Object.fromEntries(["billing","shipping"].flatMap(prefix=>addressFields.map(field=>[prefix+"_"+field,""]))),
};
export function accountDraft(record) {
  const draft = {...defaults};
  if (!record) return draft;
  for (const field of Object.keys(defaults)) {
    if (!field.startsWith("billing_")&&!field.startsWith("shipping_") && record[field]!=null) draft[field]=record[field];
  }
  for (const prefix of ["billing","shipping"]) {
    const address=record["account_"+prefix+"_address"]?.[0];
    for (const field of addressFields) draft[prefix+"_"+field]=address?.[prefix+"_"+field]??"";
  }
  return draft;
}
export function validateAccountDraft(draft) {
  const errors={};
  if (!String(draft.account_name||"").trim()) errors.account_name="Enter an account name.";
  if (draft.account_email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.account_email)) errors.account_email="Enter a valid email address.";
  if (draft.account_phone&&!/^[0-9]{10}$/.test(draft.account_phone)) errors.account_phone="Enter a 10-digit phone number.";
  return errors;
}
export function copyBillingAddress(draft) {
  return {...draft,...Object.fromEntries(addressFields.map(field=>["shipping_"+field,draft["billing_"+field]]))};
}
export function accountTypeLabel(value) {
  const normalized=String(value||"").trim().toUpperCase();
  return normalized==="COMPETITER"?"Competitor":normalized?normalized[0]+normalized.slice(1).toLowerCase():"";
}
export function accountPayload(draft,ownerId,originalDraft) {
  if (!originalDraft) return {...draft,account_owner_fk:ownerId};
  // The API replaces whole address groups. Send one group only when changed.
  const payload=Object.fromEntries(Object.entries(draft).filter(([key,value])=>!key.startsWith("billing_")&&!key.startsWith("shipping_")&&value!==originalDraft[key]));
  for(const prefix of ["billing","shipping"]){
    const keys=addressFields.map(field=>prefix+"_"+field);
    if(keys.some(key=>draft[key]!==originalDraft[key])){
      for(const key of keys)payload[key]=draft[key];
      if(prefix==="billing"){
        payload.account_city=draft.account_city;
        payload.account_country=draft.account_country;
      }
    }
  }
  return payload;
}
