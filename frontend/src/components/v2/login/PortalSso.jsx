import { useEffect,useState } from "react";
import { Link,useNavigate } from "react-router-dom";
import { api } from "../../../utils/api.js";
import { beginPortalFlow,consumePortalFlow,getStartOrganization } from "../../../utils/portalSso.js";
import { clearCrmStorage } from "../../../utils/session.js";
import { isLoginResponse,storeLoginResponse } from "./loginResponse.js";

export default function PortalSso({callback=false}) {
  const [failed,setFailed]=useState(false),navigate=useNavigate();
  useEffect(()=>{
    const controller=new AbortController();
    const timeout=setTimeout(()=>{controller.abort();setFailed(true)},20000);
    void (async()=>{
      if(callback){
        const query=window.location.search;
        // Remove one-time code from browser history before requests/rendered links.
        window.history.replaceState(window.history.state,"",window.location.pathname);
        const request=consumePortalFlow(query);
        if(!request)throw new Error("Invalid portal response");
        const response=await api.post("/api/auth/portal/exchange",request,{signal:controller.signal,authenticated:false,strict:true});
        if(controller.signal.aborted)return;
        if(!isLoginResponse(response)||response.user.role==="SUPER_ADMIN"||response.portal_organization!==request.organization_id)throw new Error("Invalid portal sign-in");
        clearCrmStorage();
        storeLoginResponse(response);
        navigate("/v2/dashboard",{replace:true});
      }else{
        const organizationId=getStartOrganization(window.location.search);
        if(!organizationId)throw new Error("Choose an organization in the portal first");
        const config=await api.get("/api/auth/portal/config",{signal:controller.signal,authenticated:false,strict:true});
        if(controller.signal.aborted)return;
        const destination=await beginPortalFlow(config,organizationId,import.meta.env.BASE_URL,window.location.origin);
        if(!controller.signal.aborted)window.location.replace(destination);
      }
    })().catch(()=>{if(!controller.signal.aborted)setFailed(true)}).finally(()=>clearTimeout(timeout));
    return ()=>{clearTimeout(timeout);controller.abort()};
  },[callback,navigate]);
  return <section className="crm-login-form" aria-labelledby="portal-signin-title">
    <div className="crm-login-heading">
      <h1 id="portal-signin-title">{failed?"Couldn’t sign in from VSPH":"Connecting to VSPH"}</h1>
      {failed?<p role="alert">Return to the portal and choose an organization with CRM access, or use your existing CRM sign-in.</p>:<p role="status">Verifying your organization and CRM account…</p>}
    </div>
    {failed&&<Link to="/v2/login" replace>Use existing CRM sign-in</Link>}
  </section>;
}
