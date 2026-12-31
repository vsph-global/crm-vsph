// Transient browser correlation only. The CRM API owns client credentials,
// local account/tenant binding and native authorization.
const KEY="vsph_crm_portal_flow";
const token=/^[A-Za-z0-9_-]{43}$/;
export const validOrganization=value=>typeof value==="string"&&/^[1-9][0-9]{0,9}$/.test(value)&&Number(value)<=2147483647;
function exact(params,keys) {
  const entries=[...params];
  return entries.length===keys.length&&keys.every(key=>params.getAll(key).length===1);
}
function cleanUrl(value) {
  if(typeof value!=="string"||value.length>512)return null;
  try{
    const url=new URL(value);
    const loopback=["localhost","127.0.0.1","[::1]"].includes(url.hostname);
    return !url.username&&!url.password&&!url.search&&!url.hash&&
      (url.protocol==="https:"||(url.protocol==="http:"&&loopback))?url:null;
  }catch{return null;}
}
export function getStartOrganization(search) {
  const params=new URLSearchParams(search);
  return exact(params,["organization_id"])&&validOrganization(params.get("organization_id"))?params.get("organization_id"):null;
}
export function checkedPortalConfig(data,base,origin) {
  const authorize=cleanUrl(data?.authorize_url),callback=cleanUrl(data?.redirect_uri);
  const expected=new URL(base+"v2/portal-sso/callback",origin).href;
  if(!authorize||authorize.pathname!=="/portal-api/sso/authorize"||!callback||callback.href!==expected||data.client_id!=="vsph-crm")throw new Error("Invalid portal configuration");
  return {authorize,callback};
}
const encoded=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
export async function beginPortalFlow(data,organizationId,base,origin,storage=sessionStorage,webCrypto=crypto,now=Date.now()) {
  if(!validOrganization(organizationId))throw new Error("Invalid organization context");
  const {authorize,callback}=checkedPortalConfig(data,base,origin);
  const state=encoded(webCrypto.getRandomValues(new Uint8Array(32)));
  const verifier=encoded(webCrypto.getRandomValues(new Uint8Array(32)));
  const challenge=encoded(new Uint8Array(await webCrypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier))));
  storage.setItem(KEY,JSON.stringify({state,verifier,organization_id:organizationId,created_at:now}));
  authorize.search=new URLSearchParams({response_type:"code",client_id:"vsph-crm",redirect_uri:callback.href,state,
    code_challenge:challenge,code_challenge_method:"S256",organization_id:organizationId}).toString();
  return authorize.href;
}
export function consumePortalFlow(search,storage=sessionStorage,now=Date.now()) {
  // Always consume stored state, even on denied, malformed or replayed callbacks.
  const raw=storage.getItem(KEY);storage.removeItem(KEY);
  try{
    const flow=JSON.parse(raw||"null"),params=new URLSearchParams(search);
    if(!flow||!token.test(flow.state)||!token.test(flow.verifier)||!validOrganization(flow.organization_id)||
       !Number.isSafeInteger(flow.created_at)||now-flow.created_at<0||now-flow.created_at>300000||
       !exact(params,["code","state"])||params.get("state")!==flow.state||!token.test(params.get("code")||""))return null;
    return {code:params.get("code"),code_verifier:flow.verifier,organization_id:flow.organization_id};
  }catch{return null;}
}
