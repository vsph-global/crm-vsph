import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {portalSsoConfig,portalUserMatches,validExchangeInput,exchangePortalCode,introspectPortalBinding,portalSessionAuthorized} from "../src/lib/portal-sso.js";
import {signSessionToken,signPortalSessionToken,verifySessionToken,openPortalBinding} from "../src/lib/session.js";
const issuer="http://127.0.0.1:5173",tenant="tenant-a",userId="user-a";
const env={CRM_PORTAL_SSO_ENABLED:"true",CRM_PORTAL_ISSUER:issuer,CRM_PORTAL_BACKCHANNEL_ORIGIN:"http://127.0.0.1:8000",CRM_PORTAL_CALLBACK_URL:issuer+"/crm/v2/portal-sso/callback",CRM_PORTAL_CLIENT_SECRET:randomBytes(32).toString("base64url"),CRM_PORTAL_LINKS_JSON:JSON.stringify([{subject:"1",portal_organization:"2",product_subject:userId,product_organization:tenant},{subject:"1",portal_organization:"3",product_subject:"user-b",product_organization:"tenant-b"}])};
const base=portalSsoConfig(env);
const user={user_id:userId,tenant_fk:tenant,tenant:{tenant_id:tenant,tenant_status:"ACTIVE"},user_role:"SALES",user_status:true,user_deleted_at:null,user_password:"fixture-hash"};
const binding={issuer,audience:"vsph-crm",subject:"1",portal_organization:"2",product_subject:userId,product_organization:tenant,access_token:randomBytes(32).toString("base64url")};
const body={code:"a".repeat(43),code_verifier:"v".repeat(43),organization_id:"2"};
const json=value=>new Response(JSON.stringify(value),{headers:{"Content-Type":"application/json"}});
test("default disabled; no unsafe issuer, callback, credential or duplicate native identity",()=>{
 assert.equal(portalSsoConfig({}),null);
 assert.equal(base.links.size,2);
 for(const patch of [{CRM_PORTAL_ISSUER:"http://evil.invalid"},{CRM_PORTAL_ISSUER:issuer+"/evil"},{CRM_PORTAL_BACKCHANNEL_ORIGIN:"http://evil.invalid"},{CRM_PORTAL_CALLBACK_URL:issuer+"/crm/v2/login"},{CRM_PORTAL_CALLBACK_URL:env.CRM_PORTAL_CALLBACK_URL+"?x=1"},{CRM_PORTAL_CLIENT_SECRET:"short"},{NODE_ENV:"production"},{CRM_PORTAL_LINKS_JSON:JSON.stringify([{subject:"1",portal_organization:"2",product_subject:userId,product_organization:tenant},{subject:"9",portal_organization:"3",product_subject:userId,product_organization:tenant}])}])assert.throws(()=>portalSsoConfig({...env,...patch}));
 assert.equal(portalUserMatches(binding,user),true);
 for(const patch of [{tenant_fk:"tenant-b"},{user_role:"SUPER_ADMIN"},{user_password:null},{user_status:false},{user_deleted_at:new Date()},{tenant:{tenant_id:tenant,tenant_status:"INACTIVE"}}])assert.equal(portalUserMatches(binding,{...user,...patch}),false);
 for(const invalid of [{...body,organization_id:"02"},{...body,role:"ADMIN"},{...body,code:"x"},{...body,code_verifier:"x"}])assert.equal(validExchangeInput(invalid),false);
});
test("backchannel fixed destination, Basic, exact Origin and PKCE; strict binding/expiry",async()=>{
 const claim={...binding,token_type:"Bearer",expires_in:3600};
 const exchanged=await exchangePortalCode(base,body,async(url,req)=>{
  assert.equal(url,base.backchannel+"/portal-api/sso/token");assert.equal(req.redirect,"error");assert.equal(req.headers.Origin,issuer);
  assert.equal(req.headers.Authorization,"Basic "+Buffer.from("vsph-crm:"+env.CRM_PORTAL_CLIENT_SECRET).toString("base64"));
  assert.deepEqual(Object.fromEntries(req.body),{grant_type:"authorization_code",code:body.code,code_verifier:body.code_verifier,redirect_uri:base.redirectUri});
  return json(claim);
 });
 assert.deepEqual(exchanged,{binding,expiresIn:3600});
 for(const patch of [{issuer:"https://evil.invalid"},{audience:"vsph-lms"},{subject:"9"},{portal_organization:"3"},{product_subject:"user-b"},{product_organization:null},{expires_in:28801},{token_type:"wrong"},{access_token:"x"}])assert.equal(await exchangePortalCode(base,body,async()=>json({...claim,...patch})),null);
 const active={active:true,...binding,expires_at:new Date(Date.now()+60000).toISOString()};
 assert.equal(await introspectPortalBinding(base,binding,async(url,req)=>{assert.equal(url,base.backchannel+"/portal-api/sso/introspect");assert.deepEqual(Object.fromEntries(req.body),{token:binding.access_token});return json(active)}),true);
 for(const patch of [{active:false},{portal_organization:"3"},{product_organization:"tenant-b"},{expires_at:new Date(0).toISOString()},{expires_at:Date.now()+1000}])assert.equal(await introspectPortalBinding(base,binding,async()=>json({...active,...patch})),false);
});
test("native bearer encrypts portal binding, respects expiry and never downgrades to legacy",async()=>{
 const previous=process.env.AUTH_TOKEN_SECRET;process.env.AUTH_TOKEN_SECRET=randomBytes(32).toString("hex");
 try {
  const now=Date.now(),signed=signPortalSessionToken(user,binding,60,now),payload=verifySessionToken(signed,now);
  assert.equal(payload.sub,userId);
  assert.ok(!JSON.stringify(payload).includes(binding.access_token));
  assert.deepEqual(openPortalBinding(payload),binding);
  assert.equal(openPortalBinding({...payload,sub:"other"}),null);
  assert.equal(verifySessionToken(signed,now+61000),null);
  const legacy=verifySessionToken(signSessionToken(user));
  assert.equal(await portalSessionAuthorized(legacy,user),true);
  assert.equal(await portalSessionAuthorized({...legacy,portal:"tampered"},user),false);
 }finally{if(previous===undefined)delete process.env.AUTH_TOKEN_SECRET;else process.env.AUTH_TOKEN_SECRET=previous;}
});
