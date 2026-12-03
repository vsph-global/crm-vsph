export const WORK_STATUSES=['TODO','IN_PROGRESS','BLOCKED','COMPLETED'];
const count=value=>Number.isSafeInteger(value)&&value>=0;
const percent=value=>Number.isFinite(value)&&value>=0&&value<=100;
export function completionRate(completed,total){
 return total===0?null:Math.round(completed/total*100);
}
// Reject incomplete or wrong-scope responses rather than presenting fabricated zeroes.
export function organizationWork(raw){
 if(!raw||raw.scope!=='ORGANIZATION'||!count(raw.total)||!count(raw.overdue)||!percent(raw.averageProgress)||!Array.isArray(raw.byUser)||!WORK_STATUSES.every(key=>count(raw.byStatus?.[key])))return null;
 if(WORK_STATUSES.reduce((sum,key)=>sum+raw.byStatus[key],0)!==raw.total||raw.overdue>raw.total-raw.byStatus.COMPLETED)return null;
 if(raw.byUser.some(row=>!row||!count(row.total)||!count(row.completed)||!count(row.overdue)||row.completed>row.total||row.overdue>row.total-row.completed||!percent(row.averageProgress)))return null;
 const sums=raw.byUser.reduce((acc,row)=>[acc[0]+row.total,acc[1]+row.completed,acc[2]+row.overdue],[0,0,0]);
 if(sums[0]!==raw.total||sums[1]!==raw.byStatus.COMPLETED||sums[2]!==raw.overdue)return null;
 return {...raw,completed:raw.byStatus.COMPLETED,completion:completionRate(raw.byStatus.COMPLETED,raw.total),byUser:raw.byUser.map(row=>({...row,completion:completionRate(row.completed,row.total)}))};
}
