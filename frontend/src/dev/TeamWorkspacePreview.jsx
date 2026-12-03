import { useState } from 'react';
import { createMemoryRouter, RouterProvider, Link } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import DashboardV2Layout from '../components/v2/dashboardLayout';
import Team from '../pages/Team';
import OrgGuard from '../components/OrgGuard';
import { configurePreviewApi } from '../utils/api';
import { configurePreviewIdentity } from '../utils/session';
import { mayManageEmployee, inviteRoles } from '../components/team/accessDraft.js';

const options = new URLSearchParams(window.location.search);
const role = options.get('role') === 'owner' ? 'ORG_SUPER_ADMIN' : options.get('role') === 'employee' ? 'EMPLOYEE' : 'ORG_ADMIN';
const actorId = role === 'ORG_SUPER_ADMIN' ? 'fixture-owner' : role === 'EMPLOYEE' ? 'fixture-data' : 'fixture-admin';
const row = (id, name, user_role, user_department, user_status, modules, pending = false, owner = false) => ({
  user_id: id, user_name: name, user_email: id + '@example.invalid', user_role, user_department, user_status, modules,
  user_is_tenant_owner: owner, pendingInvitation: pending ? { invitation_id: 'synthetic-invite' } : null,
});
let employees = options.get('empty') === '1' ? [] : [
  row('fixture-owner','Organization Owner','ADMIN','IT',true,null,false,true),
  row('fixture-admin','Alex Morgan','ADMIN','IT',true,null),
  row('fixture-peer','Morgan Reed','ADMIN','IT',true,null),
  row('fixture-data','Jordan Lee','DATA','IT',true,['CONTACTS','TASKS']),
  row('fixture-invite','Taylor Shah','USER','SALES',false,['CONTACTS'],true),
  row('fixture-inactive','Casey Rao','SALES','SALES',false,[]),
];
if (options.get('long') === '1' && employees.length) {
  const long = row('fixture-long','SyntheticLongMember With An Exceptionally Long Name For Responsive Testing','PRODUCTION','HUMAN_RESOURCES',true,['CONTACTS','ACCOUNTS','OPPORTUNITIES','PROJECTS','CAMPAIGNS','TASKS']);
  long.user_email = 'synthetic-long-address-for-responsive-testing-without-truncation@example.invalid';
  employees.push(long);
}
if(options.get('grants')==='1'){
 const jordan=employees.find(e=>e.user_id==='fixture-data');
 if(jordan){jordan.modules=['TASKS','CONTACTS'];jordan.moduleActions={TASKS:[],CONTACTS:['VIEW']};}
}
let failWork=options.get('failWork')==='1';
let refreshCount=0;
let failInvite=options.get('failInvite')==='1';
const warnInvite=options.get('warnInvite')==='1';
let failFirst = options.get('error') === '1';
let failWrite = options.get('failWrite') === '1';
let failResend = options.get('failResend') === '1';
const warnResend = options.get('warnResend') === '1';
const slow = options.get('slow') === '1';
let sequence = 0;
configurePreviewIdentity({vsph_user_id:actorId,vsph_user_name:'Team preview administrator',vsph_user_role:role==='EMPLOYEE'?'DATA':'ADMIN',vsph_user_owner:String(role==='ORG_SUPER_ADMIN'),vsph_org_role:role});
configurePreviewApi(async (method, endpoint, data) => {
  if (endpoint.startsWith('/api/search?') && method === 'GET') return {success:true,data:[]};
  if (role === 'EMPLOYEE') throw Error('Administrator access required');
  if (method === 'GET' && endpoint === '/api/organization/employees') {
    if (failFirst) { failFirst = false; throw Error('Synthetic directory failure'); }
    if(options.get('slowDirectory')==='1')await new Promise(resolve=>setTimeout(resolve,650));
    return {success:true,data:structuredClone(employees)};
  }
  if (method === 'GET' && endpoint === '/api/dashboard/metrics') {
    if(options.get('slowWork')==='1')await new Promise(resolve=>setTimeout(resolve,650));
    if(failWork){failWork=false;throw Error('Synthetic work metrics failure');}
    const scope=options.get('personalWork')==='1'?'PERSONAL':'ORGANIZATION';
    if(options.get('emptyWork')==='1')return {success:true,data:{work:{scope,total:0,byStatus:{TODO:0,COMPLETED:0,IN_PROGRESS:0,BLOCKED:0},overdue:0,averageProgress:0,byUser:[]}}};
    const unassigned=options.get('unassignedWork')==='1';
    const changed=options.get('refreshWork')==='1'&&refreshCount++>0;
    const jordan={user_id:'fixture-data',user_name:'Jordan Lee',total:3,completed:2,overdue:changed?0:1,averageProgress:changed?20:0};
    const second={user_id:unassigned?null:'fixture-admin',user_name:unassigned?'Unassigned':'Alex Morgan',total:1,completed:1,overdue:0,averageProgress:0};
    return {success:true,data:{work:{scope,total:4,byStatus:{TODO:changed?0:1,COMPLETED:3,IN_PROGRESS:changed?1:0,BLOCKED:0},overdue:changed?0:1,averageProgress:changed?15:0,byUser:[jordan,second]}}};
  }
  if (method === 'POST' && endpoint === '/api/organization/employees/invite') {
    if (!inviteRoles(role).includes(data.role)) throw Error('Role not permitted');
    if (slow) await new Promise(resolve=>setTimeout(resolve,500));
    if (failInvite) {failInvite=false;throw Error('Synthetic invitation failure');}
    if (employees.some(e => e.user_email === data.email)) throw Error('Employee already exists');
    const added = row('fixture-new-'+(++sequence),data.name || data.email,data.role,data.department,false,data.modules,true);
    added.user_email = data.email; added.moduleActions = data.permissions;
    employees.push(added); return {success:true,data:{userId:added.user_id,...(warnInvite?{devInvitationUrl:'https://example.invalid/invite/synthetic-only'}:{})},warnings:warnInvite?['Synthetic invitation delivery failure']:[]};
  }
  const match = /^\/api\/organization\/employees\/([^/]+)(\/resend-invite)?$/.exec(endpoint);
  const target = match && employees.find(e => e.user_id === match[1]);
  if (target && mayManageEmployee(role,target) && target.user_id !== actorId) {
    if (method === 'POST' && match[2] && target.pendingInvitation) {
      if (slow) await new Promise(resolve=>setTimeout(resolve,500));
      if (failResend) {failResend=false;throw Error('Synthetic resend failure');}
      return {success:true,data:{},warnings:warnResend?['Synthetic email delivery failure']:[]};
    }
    if (method === 'PATCH' && !match[2]) {
      if (data.user_role && !inviteRoles(role).includes(data.user_role)) throw Error('Role not permitted');
      if (slow) await new Promise(resolve=>setTimeout(resolve,500));
      if (failWrite) {failWrite=false;throw Error('Synthetic membership write failure');}
      if (data.user_role !== undefined && data.user_role !== target.user_role) {target.user_role = data.user_role;target.pendingInvitation=null;}
      if (data.user_status !== undefined) { target.user_status = data.user_status; if(data.user_status===false)target.pendingInvitation = null; }
      if (data.modules !== undefined) { target.modules = data.modules; target.moduleActions = data.permissions; }
      return {success:true,data:structuredClone(target)};
    }
  }
  throw Error('Unsupported synthetic Team operation');
});
function Banner(){return <div className="flex flex-wrap gap-3 px-4 py-2 bg-page-bg border-b border-border text-sm"><strong>TEAM_WORKSPACE_DEV_FIXTURE</strong><span>Synthetic records · in-memory changes only</span>{[['?clean=1','Clean'],['?role=owner','Owner'],['?role=employee','Employee'],['?empty=1','Empty'],['?error=1','Error'],['?long=1','Long content'],['?failWrite=1','Write failure'],['?warnResend=1','Delivery warning'],['?grants=1','Explicit grants'],['?warnInvite=1','Invite warning'],['?emptyWork=1','No tasks'],['?failWork=1','Work error'],['?unassignedWork=1','Unassigned work'],['/dev/team-preview','Reset']].map(([href,label])=><a key={href} href={href} className="text-vsph-core-blue underline">{label}</a>)}</div>}
function Outside(){return <section><h1>Outside the Team preview</h1><Link to="/v2/team">Return to Team</Link></section>}
export default function TeamWorkspacePreview(){
  const [router] = useState(()=>createMemoryRouter([{element:<><DashboardV2Layout previewBanner={options.get('clean')==='1'?null:<Banner/>} onPreviewExit={()=>window.location.assign('/')}/><Toaster position="top-right"/></>,children:[{path:'/v2/team',element:<OrgGuard><Team/></OrgGuard>},{path:'*',element:<Outside/>}]}],{initialEntries:['/v2/team']}));
  return <RouterProvider router={router}/>;
}
