'use client';

import { useState } from 'react';
import { num } from '../../lib/fmt';

export interface Pair { label: string; official: number | null; estimate: number | null; pending?: boolean }

export default function PairBars({ rows, en, dec = 1, aria }: { rows: Pair[]; en: boolean; dec?: number; aria: string }) {
  const [table, setTable] = useState(false);
  const [recent, setRecent] = useState(false);
  const [focus,select] = useState<string>();
  const data = recent ? rows.slice(-4) : rows;
  const current = data.find(r=>r.label===focus) ?? data[data.length-1];
  if(!current) return null;
  const values = rows.flatMap(r=>[r.official ?? 0,r.estimate ?? 0]);
  const min = Math.min(0,...values), range = Math.max(0,...values)-min || 1;
  const zero = -100*min/range;
  const fmt = (v:number|null) => v===null?'—':num(en,v,dec)+'%';
  const delta = (r:Pair) => {
    if(r.estimate===null || r.official===null) return '—';
    const value = Number((r.estimate-r.official).toFixed(dec));
    return (value>0?'+':'')+num(en,value||0,dec);
  };
  const keys = [en?'Official (INEI)':'Oficial (INEI)',en?'Qhawarina estimate':'Estimación de Qhawarina'];
  const colors = ['#2D3142','#A54428'];
  const options = [en?'Chart':'Gráfico',en?'Table':'Tabla'];
  return <figure aria-label={aria} className="font-sans tabular-nums">
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div className="flex gap-1">
        {options.map((title,i)=><button key={title} type="button" aria-pressed={table===!!i} onClick={()=>setTable(!!i)}
          className="rounded-full px-4 py-2 font-semibold text-sm border border-stone-300 aria-pressed:bg-[#2D3142] aria-pressed:text-white">{title}</button>)}
      </div>
      {rows.length>4 && <button type="button" aria-pressed={recent} className="text-sm underline underline-offset-4 py-2" onClick={()=>setRecent(!recent)}>
        {recent?(en?'Show all periods':'Ver todos los periodos'):(en?'Last 4 periods':'Últimos 4 periodos')}
      </button>}
    </div>
    {table ? <table className="w-full text-sm sm:text-base text-right">
      <thead><tr className="border-b border-stone-400"><th className="text-left">{en?'Period':'Periodo'}</th><th>INEI</th><th>Qhawarina</th><th>Δ (pp)</th></tr></thead>
      <tbody>{data.map(r=><tr key={r.label} className="border-b border-stone-200"><th className="text-left py-2">{r.label}</th><td>{fmt(r.official)}</td><td>{fmt(r.estimate)}</td><td>{delta(r)}</td></tr>)}</tbody>
    </table> : <>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">{keys.map((key,i)=><span key={key} style={{color:colors[i]}}>{i?'●':'■'} {key}</span>)}</div>
      <p aria-live="polite" className="text-sm my-3 min-h-[2.5rem]"><b>{current.label}</b> · {current.official===null?(en?'Official figure pending':'Cifra oficial pendiente'):current.estimate===null?(en?'No estimate':'Sin estimación'):(en?'Estimate minus INEI: ':'Estimación menos INEI: ')+delta(current)+' pp'}</p>
      {data.map(r=><button key={r.label} type="button" onClick={()=>select(r.label)} onFocus={()=>select(r.label)} onPointerEnter={()=>select(r.label)} aria-pressed={r===current}
        aria-label={r.label+', '+keys[0]+' '+fmt(r.official)+', '+keys[1]+' '+fmt(r.estimate)}
        className="grid grid-cols-[4rem_minmax(0,1fr)_4.5rem] items-center w-full py-1.5 border-t border-stone-200 text-sm text-left aria-pressed:border-slate-700">
        <span className={r===current?'font-bold':''}>{r.label}</span>
        <span className="relative h-10">
          <span className="absolute inset-y-0 border-l border-stone-500" style={{left:zero+'%'}}/>
          {[r.official,r.estimate].map((v,i)=>v===null?null:<span key={i} className="absolute h-2.5 rounded-sm motion-safe:transition-all"
            style={{background:colors[i],top:i?25:5,left:zero+Math.min(0,v)*100/range+'%',width:Math.abs(v)*100/range+'%'}}/>)}
        </span>
        <span className="text-right font-semibold">{[r.official,r.estimate].map((v,i)=><span key={i} className="block leading-5" style={{color:colors[i]}}>{fmt(v)}</span>)}</span>
      </button>)}
    </>}
    <figcaption className="text-sm mt-3 text-stone-600">{en?'pp = percentage points. A dash indicates unavailable data.':'pp = puntos porcentuales. Una raya indica que no hay dato.'}</figcaption>
  </figure>;
}
