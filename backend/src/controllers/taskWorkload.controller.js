import {prisma} from "../lib/prisma.js";
import {isWorkloadManager,workloadPlan,workloadCounts} from "../lib/taskWorkload.js";

export async function getTaskWorkload(req,res){
  if(!isWorkloadManager(req.user))return res.status(403).json({success:false,message:"Organization managers only."});
  try{
    const plan=workloadPlan(req.query,req.user.tenantFk,req.user.id);
    const result=await prisma.$transaction(async tx=>{
      const users=await tx.user.findMany({where:plan.userWhere,skip:plan.skip,take:plan.take,orderBy:[{user_name:"asc"},{user_id:"asc"}],select:{user_id:true,user_name:true,user_role:true,user_status:true,user_is_tenant_owner:true}});
      const totalRecords=await tx.user.count({where:plan.userWhere});
      const ids=users.map(u=>u.user_id),forPage={task_user_fk:{in:ids}};
      // All task counts are computed over persisted, tenant-scoped records, not
      // a loaded task page. User pagination bounds the number of grouped rows.
      const [states,late,today,unassigned,active,overdue,blocked,completedToday]=await Promise.all([
        tx.task.groupBy({by:["task_user_fk","task_status"],where:{AND:[plan.where,forPage]},_count:{_all:true}}),
        tx.task.groupBy({by:["task_user_fk"],where:{AND:[plan.summary.overdue,forPage]},_count:{_all:true}}),
        tx.task.groupBy({by:["task_user_fk"],where:{AND:[plan.summary.dueToday,forPage]},_count:{_all:true}}),
        tx.task.count({where:{AND:[plan.summary.active,{task_user_fk:null}]}}),
        tx.task.count({where:plan.summary.active}),
        tx.task.count({where:plan.summary.overdue}),
        tx.task.count({where:{AND:[plan.where,{task_status:"BLOCKED"}]}}),
        tx.task.count({where:plan.summary.completedToday}),
      ]);
      const counts=workloadCounts(states,late,today);
      return {success:true,data:users.map(user=>({...user,counts:counts.forUser(user.user_id)})),summary:{unassigned,active,overdue,blocked,completedToday},pagination:{totalRecords,currentPage:plan.page,totalPages:Math.ceil(totalRecords/plan.take)},asOf:plan.asOf};
    });
    return res.json(result);
  }catch(error){
    if(error.status)return res.status(error.status).json({success:false,message:error.message});
    console.error("Task workload query failed:",error.code||error.name);
    return res.status(500).json({success:false,message:"Could not load team workload."});
  }
}
