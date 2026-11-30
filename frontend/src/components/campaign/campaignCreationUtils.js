export function campaignDraft(record,actor=""){
  return {campaign_name:record?.campaign_name??"",campaign_user_fk:record?record.campaign_user_fk??"":actor};
}
export function campaignNameError(value){
  const name=value.trim();
  if(!name)return "Enter a campaign name.";
  if(name.length>191)return "Use at most 191 characters.";
  return "";
}
export function campaignPayload(draft){
  return {campaign_name:draft.campaign_name.trim(),campaign_user_fk:draft.campaign_user_fk||null};
}
