const key = value => String(value ?? "").toLowerCase();
const time = value => { const result = Date.parse(value); return Number.isFinite(result) ? result : -Infinity; };
const byName = (a,b) => key(a.name).localeCompare(key(b.name)) || String(a.email_template_id).localeCompare(String(b.email_template_id));
export const isReadyTemplate = template => template?.status===undefined || template?.status==="READY";
export function filterTemplates(templates,{search="",sort="default",onlyDefault=false,status="all",category="all"}={}) {
  const query=key(search).trim();
  return templates.filter(t=>(category==="all"||(t.category??"UNCATEGORIZED")===category)&&(status==="all"||(status==="READY"?isReadyTemplate(t):t.status==="DRAFT"))&&(!onlyDefault||(isReadyTemplate(t)&&t.is_default))&&(!query||key(t.name).includes(query)||key(t.subject).includes(query))).sort((a,b)=>{
    if(sort==="updated"){const av=time(a.updated_at),bv=time(b.updated_at);if(av!==bv)return bv>av?1:-1;}
    if(sort==="default"&&Boolean(a.is_default)!==Boolean(b.is_default))return a.is_default?-1:1;
    return byName(a,b);
  });
}
export function formatTemplateDate(value) {
  if(!Number.isFinite(time(value)))return "—";
  return new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"}).format(new Date(value));
}
