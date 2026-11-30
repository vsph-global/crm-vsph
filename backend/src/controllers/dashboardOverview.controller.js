import { prisma } from "../lib/prisma.js";
import { loadDashboardOverview, overviewScope, validTarget } from "../lib/dashboardOverview.js";

export async function getDashboardOverview(req,res){
  try{
    if(!overviewScope(req.user))return res.status(403).json({success:false,message:'Organization dashboard access required.'});
    const data=await prisma.$transaction(tx=>loadDashboardOverview(tx,req.user),{isolationLevel:'RepeatableRead',timeout:15000});
    res.set("Cache-Control","no-store").json({success:true,data});
  }catch(error){
    if(error.status)return res.status(error.status).json({success:false,message:error.message});
    console.error("Dashboard overview failed",error);
    res.status(500).json({success:false,message:"Unable to load dashboard."});
  }
}
export async function saveDashboardTarget(req,res){
  const scope=overviewScope(req.user);
  if(!scope||scope.role!=="bde"||!scope.access.CONTACTS.view)return res.status(403).json({success:false,message:"Personal call target access denied."});
  const target=req.body?.target;
  if(!validTarget(target))return res.status(400).json({success:false,message:"Target must be null or an integer between 1 and 10000."});
  try{
    const key={tenant_fk:scope.tenant,user_fk:req.user.id};
    if(target===null)await prisma.dashboard_preference.deleteMany({where:key});
    else await prisma.dashboard_preference.upsert({where:{tenant_fk_user_fk:key},create:{...key,daily_call_target:target},update:{daily_call_target:target}});
    res.set("Cache-Control","no-store").json({success:true,data:{target}});
  }catch(error){
    console.error("Dashboard target failed",error);
    res.status(500).json({success:false,message:"Unable to save target."});
  }
}
