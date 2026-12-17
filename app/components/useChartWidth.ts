'use client';
import {useEffect,useRef,useState} from 'react';

// Keep SVG text in CSS pixels as its container changes size.
export function useChartWidth() {
  const ref=useRef<SVGSVGElement>(null);
  const [width,setWidth]=useState(640);
  useEffect(()=>{
    if(!ref.current) return;
    const observer=new ResizeObserver(([entry])=>{
      if(entry.contentRect.width) setWidth(Math.max(270,Math.round(entry.contentRect.width)));
    });
    observer.observe(ref.current);
    return ()=>observer.disconnect();
  },[]);
  return [ref,width] as const;
}
