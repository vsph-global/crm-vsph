import { useId, useState } from 'react';

export const STAGES = {
  PITCH_DONE: { label: 'Pitch done', color: '#0069C8' },
  FOLLOW_UP: { label: 'Follow up', color: '#008F83' },
  CONTRACT_OUT: { label: 'Contract out', color: '#D97706' },
  UNASSIGNED: { label: 'Unassigned', color: '#64748B' },
};
const stageInfo = stage => STAGES[stage] || {label:stage.replaceAll('_',' '),color:'#64748B'};
const fmt = value => new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'));

export function OutreachChart({series,days}) {
  const gradient=useId();
  const [selected,setSelected]=useState(null);
  const active=selected===null?null:Math.min(selected,series.length-1);
  const max=Math.max(1,...series.flatMap(row=>[row.current,row.prior]));
  const step=Math.max(1,Math.ceil(max/4));
  const ceiling=step*4;
  const x=i=>i*600/Math.max(1,series.length-1);
  const y=v=>200-190*v/ceiling;
  const line=key=>series.map((row,i)=>(i?'L':'M')+x(i)+' '+y(row[key])).join(' ');
  const area=line('current')+' L600 200 L0 200 Z';
  const total=series.reduce((s,r)=>s+r.current,0);
  const prior=series.reduce((s,r)=>s+r.prior,0);
  const peak=series.reduce((a,b)=>b.current>a.current?b:a,series[0]);
  return <div className="db-chart-body">
    <div className="db-chart-top"><div><strong className="db-chart-number">{total.toLocaleString('en-IN')}</strong><span className="db-muted"> calls logged</span></div><div className="db-chart-legend"><span><i style={{background:'#0069C8'}}/>Current period</span><span><i style={{background:'#008F83'}}/>Previous period</span></div></div>
    <div className="db-chart-layout">
      <div className="db-axis" aria-hidden="true">{[4,3,2,1,0].map(n=><span key={n}>{n*step}</span>)}</div>
      <div className="db-plot">
        <svg viewBox="0 0 600 210" preserveAspectRatio="none" role="img" aria-label={'Calls logged over '+days+' days: '+total+' current, '+prior+' previous'}>
          <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0069C8" stopOpacity=".24"/><stop offset="100%" stopColor="#0069C8" stopOpacity=".015"/></linearGradient></defs>
          {[0,1,2,3,4].map(n=><line key={n} x1="0" x2="600" y1={y(n*step)} y2={y(n*step)} stroke="#DCE2E8" strokeDasharray="4 4" vectorEffect="non-scaling-stroke"/>)}
          <path d={area} fill={'url(#'+gradient+')'}/>
          <path d={line('prior')} stroke="#008F83" strokeWidth="1.7" strokeDasharray="5 5" fill="none" vectorEffect="non-scaling-stroke"/>
          <path d={line('current')} stroke="#0069C8" strokeWidth="2.5" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke"/>
          {active!==null&&<line x1={x(active)} x2={x(active)} y1="0" y2="200" stroke="#64748B" strokeDasharray="3 4" vectorEffect="non-scaling-stroke"/>}
        </svg>
        <div className="db-chart-targets" onPointerLeave={()=>setSelected(null)}>
          {series.map((row,i)=><button type="button" key={row.start} className="db-chart-target" style={{left:(100*i/Math.max(1,series.length-1))+'%'}} aria-label={fmt(row.start)+(row.end!==row.start?' to '+fmt(row.end):'')+': '+row.current+' calls, '+row.prior+' previous'} aria-pressed={active===i} onPointerEnter={()=>setSelected(i)} onFocus={()=>setSelected(i)} onBlur={()=>setSelected(null)} onClick={()=>setSelected(i)} onKeyDown={e=>{if(e.key==='Escape')setSelected(null)}}><span className="db-point" style={{top:(y(row.current)/210*100)+'%',opacity:active===i||i===series.length-1?1:0}}/></button>)}
        </div>
        {active!==null&&<div className="db-chart-tooltip" role="status" style={{left:Math.min(77,Math.max(0,100*active/Math.max(1,series.length-1)-10))+'%'}}><strong>{fmt(series[active].start)}{series[active].end!==series[active].start?' – '+fmt(series[active].end):''}</strong><span>Current: {series[active].current}</span><span>Previous: {series[active].prior}</span></div>}
        <div className="db-x-axis" aria-hidden="true">{series.map((row,i)=><span key={row.start} className={i%2&&series.length>7?'db-mobile-hide':''}>{fmt(row.start)}</span>)}</div>
      </div>
    </div>
    <div className="db-chart-footer"><span>Previous: <b>{prior.toLocaleString('en-IN')}</b></span><span>Peak: <b>{peak.current} calls</b> · {fmt(peak.start)}{peak.end!==peak.start?' – '+fmt(peak.end):''}</span><details><summary>Chart data</summary><table><thead><tr><th>Period</th><th>Current</th><th>Previous</th></tr></thead><tbody>{series.map(row=><tr key={row.start}><td>{fmt(row.start)}{row.end!==row.start?' – '+fmt(row.end):''}</td><td>{row.current}</td><td>{row.prior}</td></tr>)}</tbody></table></details></div>
  </div>;
}

export function PipelineChart({pipeline,selected,onSelect}) {
  const total=pipeline.reduce((s,r)=>s+r.count,0);
  const [hover,setHover]=useState(null);
  const active=hover||selected;
  const circumference=2*Math.PI*61;
  const slices=pipeline.filter(r=>r.count>0).map((row,i,rows)=>({...row,offset:rows.slice(0,i).reduce((s,r)=>s+r.count,0)/total*circumference}));
  const focusRow=pipeline.find(r=>r.stage===active);
  return <div className="db-pipeline-body">
    <div className="db-donut-wrap">
      <svg viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r="61" stroke="#E8EDF2" strokeWidth="23" fill="none"/>
        {slices.map(row=><circle key={row.stage} cx="80" cy="80" r="61" fill="none" stroke={stageInfo(row.stage).color} strokeWidth={active===row.stage?27:23} strokeDasharray={(slices.length===1?circumference:Math.max(0,row.count/total*circumference-2))+' '+circumference} strokeDashoffset={-row.offset} transform="rotate(-90 80 80)" opacity={active&&active!==row.stage?0.35:1} className="db-donut-slice" onPointerEnter={()=>setHover(row.stage)} onPointerLeave={()=>setHover(null)} onClick={()=>onSelect(selected===row.stage?null:row.stage)}/>)}
      </svg>
      <div className="db-donut-center"><span>{focusRow?stageInfo(focusRow.stage).label:'Open opportunities'}</span><strong>{focusRow?focusRow.count:total}</strong></div>
    </div>
    {total===0?<p className="db-empty">No open opportunities.</p>:<div className="db-pipeline-legend">{pipeline.map(row=><button type="button" key={row.stage} aria-pressed={selected===row.stage} onFocus={()=>setHover(row.stage)} onBlur={()=>setHover(null)} onPointerEnter={()=>setHover(row.stage)} onPointerLeave={()=>setHover(null)} onClick={()=>onSelect(selected===row.stage?null:row.stage)}><i style={{background:stageInfo(row.stage).color}}/><span>{stageInfo(row.stage).label}</span><b>{row.count}</b><span className="db-percent">{(row.count/total*100).toFixed(1)}%</span></button>)}</div>}
  </div>;
}
