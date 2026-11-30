export const opportunityChoices = {
  opportunity_stage:["PITCH_DONE","FOLLOW_UP","CONTRACT_OUT","CLOSED_WON","CLOSED_LOST"],
  opportunity_type:["INBOUND","OUTBOUND"],
  opportunity_call_status:["RINGING","PITCH_DONE","NOT_INTERESTED","NOT_RELEVANT","LEFT_ORGANIZATION","NOT_AVAILABLE","CONNECTED","NOT_CONNECTED","WRONG_NUMBER","DNC"],
  opportunity_engagement_form:["DELEGATE","SPEAKER","SPONSOR","MEETING","RESEARCH_CALL","OPERATION"],
  opportunity_payment_status:["PENDING","PARTIAL","PAID","REFUNDED"],
  opportunity_loss_reason:["BUDGET_CONSTRAINTS","TIMELINE_MISMATCH","COMPETITOR_SELECTED","NO_DECISION","NOT_INTERESTED","PRODUCT_FIT","INTERNAL_PRIORITIES_CHANGED","PRICING"],
};
const dateFields=["opportunity_close_date","opportunity_pitched_at","opportunity_pickup_date","opportunity_drop_date"];
const fields=["opportunity_name","opportunity_value","opportunity_currency","opportunity_next_step","opportunity_account_fk","opportunity_contact_fk","opportunity_project_id","opportunity_campaign_id","opportunity_pickup_time","opportunity_pickup_location","opportunity_drop_time","opportunity_drop_location",...dateFields,...Object.keys(opportunityChoices)];
export function opportunityDraft(record,defaultAccountId="",currentOwner=""){
  const draft=Object.fromEntries(fields.map(key=>[key,record?.[key]??""]));
  for(const key of dateFields){
    const date=new Date(draft[key]);
    draft[key]=draft[key]&&Number.isFinite(date.getTime())?date.toISOString().slice(0,10):"";
  }
  if(!record)draft.opportunity_account_fk=defaultAccountId||"";
  draft.opportunity_owner_fk=record?record.opportunity_owner_fk||"":currentOwner;
  return draft;
}
export function opportunityErrors(draft){
  const errors={};
  if(!draft.opportunity_name.trim())errors.opportunity_name="Enter an opportunity name.";
  if(!draft.opportunity_close_date||!Number.isFinite(new Date(draft.opportunity_close_date).getTime()))errors.opportunity_close_date="Enter a close date.";
  if(!draft.opportunity_owner_fk)errors.opportunity_owner_fk="Select an owner.";
  if(draft.opportunity_value!==""&&draft.opportunity_value!=null){
    if(!/^\d{1,16}(\.\d{1,2})?$/.test(String(draft.opportunity_value)))errors.opportunity_value="Enter a nonnegative amount with up to two decimal places.";
    if(!/^[A-Za-z]{3}$/.test(draft.opportunity_currency))errors.opportunity_currency="Enter a three-letter currency code.";
  }
  return errors;
}
export function opportunityPayload(draft,originalDraft){
  const values={...draft,opportunity_currency:draft.opportunity_value===""?"":draft.opportunity_currency.toUpperCase()};
  if(!originalDraft)return values;
  const payload=Object.fromEntries(Object.entries(values).filter(([key])=>draft[key]!==originalDraft[key]));
  // Amount and currency are one commercial value.
  if(Object.hasOwn(payload,"opportunity_value")||Object.hasOwn(payload,"opportunity_currency")){
    payload.opportunity_value=values.opportunity_value;
    payload.opportunity_currency=values.opportunity_currency;
  }
  return payload;
}
export function relationOptions(records,selected,query=""){
  const matches=records.filter(record=>record.id===selected||record.name.toLowerCase().includes(query.trim().toLowerCase()));
  return selected&&!records.some(record=>record.id===selected)?[{id:selected,name:"Current selection"},...matches]:matches;
}
