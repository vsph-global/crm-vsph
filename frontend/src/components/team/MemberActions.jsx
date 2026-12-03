import {useEffect,useId,useRef,useState} from 'react';
import {Ellipsis,RefreshCw,UserRoundCog,Ban,Check,Loader2} from 'lucide-react';

export default function MemberActions({employee,options,busy,disabled,onEdit,onResend}){
 const id=useId(),trigger=useRef(null),panel=useRef(null);
 const [expanded,setExpanded]=useState(false);
 const name=employee.user_name||employee.user_email;
 const hasMenu=options.roles.length>0||Boolean(options.status);
 useEffect(()=>{
  if(!expanded)return;
  const close=event=>{
   const node=panel.current;
   if(node?.matches(':popover-open')&&!(event.target instanceof Node&&node.contains(event.target)))node.hidePopover();
  };
  window.addEventListener('resize',close);
  document.addEventListener('scroll',close,true);
  return()=>{window.removeEventListener('resize',close);document.removeEventListener('scroll',close,true);};
 },[expanded]);
 function position(){
  const rect=trigger.current.getBoundingClientRect(),node=panel.current;
  const width=Math.min(224,window.innerWidth-24),height=options.roles.length&&options.status?100:56;
  node.style.width=width+'px';
  node.style.left=Math.max(12,Math.min(rect.right-width,window.innerWidth-width-12))+'px';
  node.style.top=(rect.bottom+height+8<=window.innerHeight?rect.bottom+4:Math.max(12,rect.top-height-4))+'px';
 }
 function choose(kind){
  if(disabled)return;
  panel.current.hidePopover();
  trigger.current.focus({preventScroll:true});
  onEdit(kind,employee,trigger.current);
 }
 return <div className="team-row-actions">
  {options.resend&&<button type="button" className="team-resend" disabled={disabled} aria-label={'Resend invitation for '+name} onClick={()=>onResend(employee)}>
   {busy==='resend'?<Loader2 size={14} className="animate-spin" aria-hidden="true"/>:<RefreshCw size={14} aria-hidden="true"/>}
   {busy==='resend'?'Resending…':'Resend'}
  </button>}
  {hasMenu&&<>
   <button type="button" ref={trigger} className="team-more" aria-label={'More actions for '+name} aria-controls={id} aria-expanded={expanded} popoverTarget={id} disabled={disabled} onClick={position}>
    {busy&&busy!=='resend'?<Loader2 size={16} className="animate-spin" aria-hidden="true"/>:<Ellipsis size={20} aria-hidden="true"/>}
   </button>
   <div id={id} ref={panel} popover="auto" className="team-action-popover" role="group" aria-label={'Actions for '+name} onToggle={event=>{
    const open=event.currentTarget.matches(':popover-open');setExpanded(open);
    if(open)event.currentTarget.querySelector('button')?.focus({preventScroll:true});
   }}>
    {options.roles.length>0&&<button type="button" onClick={()=>choose('role')}><UserRoundCog size={16} aria-hidden="true"/>Change role</button>}
    {options.status&&<button type="button" className={options.status==='deactivate'?'team-action-danger':''} onClick={()=>choose(options.status)}>
     {options.status==='deactivate'?<Ban size={16} aria-hidden="true"/>:<Check size={16} aria-hidden="true"/>}
     {options.status==='deactivate'?'Deactivate employee':'Activate employee'}
    </button>}
   </div>
  </>}
  {!hasMenu&&!options.resend&&<span className="team-no-action" aria-label="No lifecycle actions">—</span>}
 </div>;
}
