import { useLayoutEffect, useRef } from 'react';

// The DOM always contains the exact current value. Animation decorates the update, never interpolates data.
export function useChangeMotion(value, kind) {
  const ref=useRef(null);
  const previous=useRef(value);
  useLayoutEffect(()=>{
    const changed=previous.current!==value;
    previous.current=value;
    const node=ref.current;
    if(!changed||!node?.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const frames=kind==='number'
      ? [{opacity:.86,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}]
      : [{opacity:.8},{opacity:1}];
    const animation=node.animate(frames,{duration:kind==='number'?150:180,easing:'cubic-bezier(.23,1,.32,1)'});
    return ()=>animation.cancel();
  },[value,kind]);
  return ref;
}
