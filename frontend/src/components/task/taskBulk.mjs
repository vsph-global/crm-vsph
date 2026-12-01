import {taskEditable,taskMoves,taskMovePayload} from "./taskWorkspace.mjs";
export function bulkAssigneeEligible(role,user){
  return Boolean(user?.user_status!==false&&user?.user_id&&user.user_role!=="SUPER_ADMIN"&&
    (role==="ORG_SUPER_ADMIN"||role==="ORG_ADMIN"&&user.user_role!=="ADMIN"&&!user.user_is_tenant_owner));
}
export function bulkOperation(task,role,actor,action,value){
  if(!taskEditable(role,actor,task))throw Error("Assignment is outside your management scope.");
  const revision=Number.isInteger(task.task_revision)?{task_revision:task.task_revision}:{};
  if(action==="assign"&&value)return {...revision,task_user_fk:value,note:"Bulk reassignment"};
  if(action==="priority"&&["LOW","NORMAL","HIGH"].includes(value))return {...revision,task_priority:value,note:"Bulk priority update"};
  if(action==="status"){
    if(task.task_status===value)return null;
    if(!taskMoves(role,actor,task).includes(value))throw Error("Status transition unavailable. Check the target.");
    return {...revision,...taskMovePayload(value,task)};
  }
  if(action==="delete")return revision;
  throw Error("Choose a valid bulk action.");
}
export async function runTaskBulk(tasks,operation,request){
  if(!Array.isArray(tasks)||tasks.length>20)throw Error("Select at most 20 tasks.");
  const succeeded=[],failed=[];
  for(const task of tasks){
    try{
      const payload=operation(task);
      if(payload!==null){
        const result=await request(task.task_id,payload);
        if(!result?.success)throw Error(result?.message||"Request failed.");
      }
      succeeded.push(task.task_id);
    }catch(error){failed.push({id:task.task_id,subject:task.task_subject||"Untitled task",message:error.message||"Request failed."});}
  }
  return {succeeded,failed};
}
