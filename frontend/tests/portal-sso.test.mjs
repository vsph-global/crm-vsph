import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto,createHash} from "node:crypto";
import {beginPortalFlow,consumePortalFlow,getStartOrganization,checkedPortalConfig} from "../src/utils/portalSso.js";

const origin="http://127.0.0.1:5173",base="/crm/";
const config={authorize_url:origin+"/portal-api/sso/authorize",redirect_uri:origin+base+"v2/portal-sso/callback",client_id:"vsph-crm"};
const storage=()=>{const values=new Map();return {setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)??null,removeItem:k=>values.delete(k)}};
test("explicit canonical organization only; reject unrelated or duplicate fields",()=>{
  assert.equal(getStartOrganization("?organization_id=3"),"3");
  for(const value of ["","?organization_id=03","?organization_id=0","?organization_id=-4","?organization_id=2147483648","?organization_id=1&organization_id=2","?organization_id=1&next=https://evil.invalid"])assert.equal(getStartOrganization(value),null);
});
test("fixed callback and authorize path; reject rogue/unsafe redirect configuration",()=>{
  assert.equal(checkedPortalConfig(config,base,origin).callback.href,config.redirect_uri);
  for(const changes of [{redirect_uri:"https://evil.invalid/crm/v2/portal-sso/callback"},{redirect_uri:config.redirect_uri+"?next=/"},{authorize_url:"https://issuer.invalid/unrelated"},{authorize_url:"http://evil.invalid/portal-api/sso/authorize"},{client_id:"vsph-lms"}])assert.throws(()=>checkedPortalConfig({...config,...changes},base,origin));
});
test("state+PKCE bind selected organization; callback consumes once, rejects mismatch and expired",async()=>{
  const store=storage(),now=10000;
  const url=new URL(await beginPortalFlow(config,"7",base,origin,store,webcrypto,now));
  assert.equal(url.searchParams.get("organization_id"),"7");
  assert.equal(url.searchParams.get("redirect_uri"),config.redirect_uri);
  assert.equal(url.searchParams.get("response_type"),"code");
  assert.equal(url.searchParams.get("code_challenge_method"),"S256");
  assert.equal(url.searchParams.get("code_verifier"),null);
  const state=url.searchParams.get("state"),code="a".repeat(43);
  const result=consumePortalFlow("?code="+code+"&state="+state,store,now+1);
  assert.deepEqual(result,{code,code_verifier:result.code_verifier,organization_id:"7"});
  assert.equal(createHash("sha256").update(result.code_verifier).digest("base64url"),url.searchParams.get("code_challenge"));
  assert.equal(consumePortalFlow("?code="+code+"&state="+state,store,now+2),null);
  for(const kind of ["mismatch","expired","denied","extra","duplicate"]){
    const next=new URL(await beginPortalFlow(config,"8",base,origin,store,webcrypto,now));
    const s=next.searchParams.get("state");
    const query=kind==="denied"?"?error=access_denied&state="+s:"?code="+code+"&state="+(kind==="mismatch"?"b".repeat(43):s)+(kind==="extra"?"&next=/":kind==="duplicate"?"&code="+code:"");
    assert.equal(consumePortalFlow(query,store,kind==="expired"?now+300001:now),null);
    assert.equal(consumePortalFlow("?code="+code+"&state="+s,store,now),null);
  }
});
