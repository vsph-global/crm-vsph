import { useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { STAGES } from './dashboardStages.js';
import { smoothLine } from './dashboardModel.js';
import { useChangeMotion } from './useChangeMotion.js';
const stageInfo = stage => STAGES[stage] || {label:stage.replaceAll('_',' '),color:'#64748B'};
const fmt = value => new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'));

export function OutreachChart({series,days,rangeKey=String(days),group=days===7?1:days===30?3:10,metricLabel='Calls logged',unit='calls'}) {
  const unitLabel=unit.charAt(0).toUpperCase()+unit.slice(1);
  const gradient=useId();
  const targets=useRef(null);
  const [selection,setSelection]=useState({rangeKey,hover:null,focused:null,pinned:null});
  const visible=selection.rangeKey===rangeKey?selection:{rangeKey,hover:null,focused:null,pinned:null};
  if(selection.rangeKey!==rangeKey)setSelection(visible);
  const {hover,focused,pinned}=visible;
  function setPart(key,value){setSelection(previous=>{const base=previous.rangeKey===rangeKey?previous:{rangeKey,hover:null,focused:null,pinned:null};return {...base,[key]:typeof value==='function'?value(base[key]):value};});}
  const setHover=value=>setPart('hover',value);
  const setFocused=value=>setPart('focused',value);
  const setPinned=value=>setPart('pinned',value);
  const active=hover??focused??pinned;
  const lineRef=useChangeMotion(rangeKey,'chart');
  const lastIndex=series.length-1;
  const readout=active===null?null:series[active];
  function dismiss(){setHover(null);setFocused(null);setPinned(null);}
  function moveSelection(delta){const next=Math.max(0,Math.min(lastIndex,(active??(delta>0?-1:series.length))+delta));setHover(null);setFocused(null);setPinned(next);}
  const max=Math.max(1,...series.flatMap(row=>[row.current,row.prior]));
  const step=Math.max(1,Math.ceil(max/4));
  const ceiling=step*4;
  const x=i=>series.length===1?300:i*600/(series.length-1);
  const y=v=>200-190*v/ceiling;
  const line=key=>smoothLine(series.map((row,i)=>[x(i),y(row[key])]));
  const area=series.length===1?'':line('current')+' L600 200 L0 200 Z';
  const total=series.reduce((s,r)=>s+r.current,0);
  const prior=series.reduce((s,r)=>s+r.prior,0);
  const peak=series.reduce((a,b)=>b.current>a.current?b:a,series[0]);
  return <div className="db-chart-body">
    <div className="db-chart-top"><span className="db-chart-unit">{group===1?unitLabel+' per day':(unitLabel+' per '+group+'-day interval'+(days%group?' · shorter final interval':''))}</span><div className="db-chart-legend"><span><i style={{background:'var(--db-blue)'}}/>Current period</span><span><i/>Previous period</span></div></div>
    <div className="db-chart-layout">
      <div className="db-axis" aria-hidden="true">{[4,3,2,1,0].map(n=><span key={n} style={{top:(y(n*step)/210*100)+'%'}}>{n*step}</span>)}</div>
      <div className="db-plot">
        <svg viewBox="0 0 600 210" preserveAspectRatio="none" role="img" aria-label={metricLabel+' over '+days+' days: '+total+' current, '+prior+' previous'}>
          <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--db-blue)" stopOpacity=".17"/><stop offset="100%" stopColor="var(--db-blue)" stopOpacity=".025"/></linearGradient></defs>
          {[0,1,2,3,4].map(n=><line key={n} x1="0" x2="600" y1={y(n*step)} y2={y(n*step)} stroke="var(--db-gridline)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke"/>)}
          <g ref={lineRef}><path d={area} fill={'url(#'+gradient+')'}/>
          {series.length===1&&<circle cx="300" cy={y(series[0].prior)} r="4" fill="var(--db-teal)"/>}<path d={line('prior')} stroke="var(--db-teal)" strokeWidth="1.7" strokeDasharray="5 5" fill="none" vectorEffect="non-scaling-stroke"/>
          <path d={line('current')} stroke="var(--db-blue)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" fill="none" vectorEffect="non-scaling-stroke"/></g>
          {active!==null&&<line x1={x(active)} x2={x(active)} y1="0" y2="200" stroke="#64748B" strokeDasharray="3 4" vectorEffect="non-scaling-stroke"/>}
        </svg>
        <div ref={targets} className="db-chart-targets" onPointerLeave={()=>setHover(null)}>
          {series.map((row,i)=>{
            const last=lastIndex;
            const left=i===0?0:(i-.5)/Math.max(1,last)*100;
            const width=last===0?100:(i===0||i===last ? .5:1)/last*100;
            return <button type="button" key={row.start} className="db-chart-target" style={{left:left+'%',width:width+'%'}} aria-label={fmt(row.start)+(row.end!==row.start?' to '+fmt(row.end):'')+': '+row.current+' '+unit+', '+row.prior+' previous'} aria-pressed={pinned===i} onPointerEnter={e=>{if(e.pointerType!=='touch')setHover(i);}} onFocus={()=>setFocused(i)} onBlur={()=>setFocused(null)} onClick={()=>setPinned(p=>p===i?null:i)} onKeyDown={e=>{if(e.key==='Escape')dismiss();else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const next=Math.max(0,Math.min(lastIndex,i+(e.key==='ArrowRight'?1:-1)));targets.current?.querySelectorAll('button')[next]?.focus();}}}>
              <span className="db-point" data-active={active===i} style={{left:last===0?'50%':i===0?'0%':i===last?'100%':'50%',top:(y(row.current)/210*100)+'%',opacity:active===i||i===last?1:0}}/>
            </button>;
          })}
        </div>
        <div className="db-x-axis" aria-hidden="true">{series.map((row,i)=><span key={row.start} style={{left:(lastIndex===0?50:100*i/lastIndex)+'%'}} data-edge={lastIndex===0?'middle':i===0?'start':i===lastIndex?'end':'middle'} className={i!==lastIndex&&i%2===1?'db-mobile-hide':''}>{fmt(row.start)}</span>)}</div>
      </div>
    </div>
    <div className="db-chart-readout"><div className="db-chart-readout-content" aria-live="polite">{readout?<div className="db-chart-tooltip"><strong>{fmt(readout.start)}{readout.end!==readout.start?' – '+fmt(readout.end):''}</strong><span>{metricLabel} · Current: <b>{readout.current}</b></span><span>Previous: <b>{readout.prior}</b></span></div>:<span className="db-muted">Select a date to compare activity.</span>}</div><div className="db-chart-nav" role="group" aria-label="Chart date navigation"><button type="button" onClick={()=>moveSelection(-1)} aria-label="Previous chart date" disabled={active===0}><ChevronLeft size={16} aria-hidden="true"/></button><button type="button" onClick={()=>moveSelection(1)} aria-label="Next chart date" disabled={active===lastIndex}><ChevronRight size={16} aria-hidden="true"/></button><button type="button" onClick={dismiss} aria-label="Clear chart selection" aria-disabled={active===null}>Clear</button></div></div>
    <div className="db-chart-footer"><span>Period total: <b>{total.toLocaleString('en-IN')}</b></span><span>Previous: <b>{prior.toLocaleString('en-IN')}</b></span><span>Peak: <b>{peak.current} {unit}</b> · {fmt(peak.start)}{peak.end!==peak.start?' – '+fmt(peak.end):''}</span><details><summary>Chart data</summary><table aria-label={metricLabel+' chart data'}><thead><tr><th>Period</th><th>Current</th><th>Previous</th></tr></thead><tbody>{series.map(row=><tr key={row.start}><td>{fmt(row.start)}{row.end!==row.start?' – '+fmt(row.end):''}</td><td>{row.current}</td><td>{row.prior}</td></tr>)}</tbody></table></details></div>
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
        {slices.map(row=><circle key={row.stage} cx="80" cy="80" r="61" fill="none" stroke={stageInfo(row.stage).color} strokeWidth={active===row.stage?25:23} strokeDasharray={(slices.length===1?circumference:Math.max(0,row.count/total*circumference-2))+' '+circumference} strokeDashoffset={-row.offset} transform="rotate(-90 80 80)" opacity={active&&active!==row.stage?0.35:1} className="db-donut-slice" onPointerEnter={()=>setHover(row.stage)} onPointerLeave={()=>setHover(null)} onClick={()=>onSelect(selected===row.stage?null:row.stage)}/>)}
      </svg>
      <div className="db-donut-center"><span>{focusRow?stageInfo(focusRow.stage).label:'Open opportunities'}</span><strong>{focusRow?focusRow.count:total}</strong></div>
    </div>
    <p className="db-pipeline-total">Total open: <strong>{total.toLocaleString('en-IN')}</strong>{selected&&<span> · Selected: {stageInfo(selected).label}</span>}</p>
    {total===0?<p className="db-empty">No open opportunities.</p>:<div className="db-pipeline-legend">{pipeline.map(row=><button type="button" key={row.stage} aria-pressed={selected===row.stage} onFocus={()=>setHover(row.stage)} onBlur={()=>setHover(null)} onPointerEnter={()=>setHover(row.stage)} onPointerLeave={()=>setHover(null)} onClick={()=>onSelect(selected===row.stage?null:row.stage)}><i style={{background:stageInfo(row.stage).color}}/><span>{stageInfo(row.stage).label}</span><b>{row.count}</b><span className="db-percent">{(row.count/total*100).toFixed(1)}%</span></button>)}</div>}
  </div>;
}
