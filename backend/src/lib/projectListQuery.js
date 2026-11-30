// Additive project discovery; tenant scope is supplied by authenticated middleware.
const sorts={created_desc:{project_created_at:'desc'},created_asc:{project_created_at:'asc'},name_asc:{project_name:'asc'},name_desc:{project_name:'desc'},date_asc:{project_date:'asc'},date_desc:{project_date:'desc'},updated_desc:{project_updated_at:'desc'}};
export class ProjectQueryError extends Error {}
function invalid(key){throw new ProjectQueryError('Invalid '+key+' parameter.');}
function scalar(query,key,max=200){
  const value=query[key];
  if(value===undefined)return '';
  if(typeof value!=='string'||value.length>max)invalid(key);
  return value.trim();
}
function positive(query,key,fallback,max){
  if(query[key]===undefined)return fallback;
  const value=scalar(query,key,16),n=Number(value);
  if(!/^\d+$/.test(value)||!Number.isSafeInteger(n)||n<1||n>max)invalid(key);
  return n;
}
function dateBoundary(query,key,end=false){
  const value=scalar(query,key,10);
  if(!value)return null;
  if(!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value))invalid(key);
  const date=new Date(value+'T00:00:00.000Z');
  if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)invalid(key);
  if(end)date.setUTCHours(23,59,59,999);
  return date;
}
export function buildProjectListQuery(query,tenantScope){
  const page=positive(query,'page',1,1000000),limit=positive(query,'limit',20,1000),skip=(page-1)*limit;
  if(skip>1000000)invalid('page');
  const context=scalar(query,'context');
  if(context&&context!=='1')invalid('context');
  const search=scalar(query,'search'),location=scalar(query,'location');
  const type=scalar(query,'type'),status=scalar(query,'status'),sort=scalar(query,'sort')||'created_desc';
  if(type&&!['INBOUND','OUTBOUND','unset'].includes(type))invalid('type');
  if(status&&!['ACTIVE','INACTIVE','unset'].includes(status))invalid('status');
  if(!Object.hasOwn(sorts,sort))invalid('sort');
  const from=dateBoundary(query,'dateFrom'),to=dateBoundary(query,'dateTo',true);
  if(from&&to&&from>to)invalid('date range');
  const where={...tenantScope,project_deleted_at:null};
  if(search)where.OR=[{project_name:{contains:search}},{project_location:{contains:search}}];
  if(location)where.project_location={contains:location};
  if(type)where.project_type=type==='unset'?null:type;
  if(status)where.project_is_active=status==='unset'?null:status;
  if(from||to)where.project_date={...(from?{gte:from}:{}),...(to?{lte:to}:{})};
  return {page,limit,skip,where,orderBy:[sorts[sort],{project_id:'asc'}],context:context==='1'};
}
