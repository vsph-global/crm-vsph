export function projectDraft(record){
  const date=record?.project_date?new Date(record.project_date):null;
  return {project_name:record?.project_name??"",project_location:record?.project_location??"",
    project_date:date&&Number.isFinite(date.getTime())?date.toISOString().slice(0,10):"",
    project_type:record?.project_type??"",project_is_active:record?record.project_is_active??"":"ACTIVE"};
}
export function projectErrors(draft){
  const errors={};
  if(!draft.project_location.trim())errors.project_location="Enter a location.";
  if(draft.project_date&&!Number.isFinite(new Date(draft.project_date).getTime()))errors.project_date="Enter a valid date.";
  return errors;
}
export function projectPayload(draft,originalDraft){
  const values={...draft,project_date:draft.project_date?new Date(draft.project_date).toISOString():null,
    project_type:draft.project_type||null,project_is_active:draft.project_is_active||null};
  return originalDraft?Object.fromEntries(Object.entries(values).filter(([key])=>draft[key]!==originalDraft[key])):values;
}
