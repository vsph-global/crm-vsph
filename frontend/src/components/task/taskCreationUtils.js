export function localTaskDate(value){
  if(!value)return "";
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()))return "";
  const pad=n=>String(n).padStart(2,"0");
  return date.getFullYear()+"-"+pad(date.getMonth()+1)+"-"+pad(date.getDate())+"T"+pad(date.getHours())+":"+pad(date.getMinutes());
}
export function taskDraft(record,role,actor){
  return {task_subject:record?.task_subject??"",task_description:record?.task_description??"",task_priority:record?.task_priority||"NORMAL",
    task_due_date:localTaskDate(record?.task_due_date),task_status:record?.task_status||"TODO",task_progress:record?.task_progress??0,
    task_user_fk:record?record.task_user_fk||"":role==="ORG_ADMIN"?"":actor||""};
}
export function taskErrors(draft,role){
  const errors={};
  if(!draft.task_subject.trim())errors.task_subject="Enter a task subject.";
  if(draft.task_due_date&&!Number.isFinite(new Date(draft.task_due_date).getTime()))errors.task_due_date="Enter a valid due date and time.";
  if(role!=="EMPLOYEE"&&(!Number.isInteger(Number(draft.task_progress))||draft.task_progress===""||Number(draft.task_progress)<0||Number(draft.task_progress)>100))errors.task_progress="Enter a whole number from 0 to 100.";
  if(role==="ORG_ADMIN"&&!draft.task_user_fk)errors.task_user_fk="Choose an employee.";
  return errors;
}
export function taskPayload(draft,record,role,actor){
  const previous=record?taskDraft(record,role,actor):null;
  const values={...draft,task_subject:draft.task_subject.trim(),task_progress:Number(draft.task_progress),task_due_date:draft.task_due_date?new Date(draft.task_due_date).toISOString():null};
  if(role==="EMPLOYEE"){delete values.task_user_fk;delete values.task_status;delete values.task_progress;}
  if(!previous)return values;
  return Object.fromEntries(Object.entries(values).filter(([key])=>draft[key]!==previous[key]));
}
