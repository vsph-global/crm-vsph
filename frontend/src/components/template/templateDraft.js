export function templateDraft(record){
  return {name:record?.name??"",subject:record?.subject??"",body_html:record?.body_html??"",body_text:record?.body_text??"",is_default:Boolean(record?.is_default),category:record?.category??"UNCATEGORIZED"};
}
export function templateErrors(draft){
  const errors={};
  for(const [key,message] of [["name","Enter a template name."],["subject","Enter a subject."],["body_html","Enter an HTML body."]]){
    if(!draft[key].trim())errors[key]=message;
  }
  return errors;
}
export function insertTemplateVariable(body,variable,start,end){
  return body.slice(0,start)+variable+body.slice(end);
}
