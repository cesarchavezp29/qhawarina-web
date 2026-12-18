'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../components/home/HomeLive';

/* A long official series, optionally closed by Qhawarina's estimate for the period that has no official figure yet. */
export interface Serie { key: string; es: string; en: string; noteEs: string; noteEn: string; points: { d: string; v: number }[]; estimateFrom?: string; citeEs?: string; citeEn?: string }
interface Props {
  en: boolean; back: { href: string; es: string; en: string }; kickerEs: string; kickerEn: string; titleEs: string; titleEn: string;
  leadEs: string; leadEn: string; series: Serie[]; dec: number; spans: [number, string, string][]; sourceEs: string; sourceEn: string; download: string;
  citeSrc?: { es: string; en: string; estEs?: string; estEn?: string };
}
const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';

export default function EvolucionView(p: Props) {
  const { en } = p;
  const [key, setKey] = useState(p.series[0].key);
  const s = p.series.find(x => x.key === key)!;
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}>
          <Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link>
          {' / '}<Link href={p.back.href} className="hover:underline">{en ? p.back.en : p.back.es}</Link>
        </nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? p.kickerEn : p.kickerEs}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{en ? p.titleEn : p.titleEs}</h1>
        <p className="text-[17px] max-w-3xl mb-7" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{en ? p.leadEn : p.leadEs}</p>
        {p.series.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-5" role="group">
            {p.series.map(x => <button key={x.key} onClick={() => setKey(x.key)} aria-pressed={key === x.key} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(key === x.key)}>{en ? x.en : x.es}</button>)}
          </div>
        )}
        <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{en ? s.noteEn : s.noteEs}</p>
        <LiveChart id={`evo-${s.key}`} points={s.points} en={en} dec={p.dec} suf="%" height={360} color={INK} estimateFrom={s.estimateFrom} estimateColor={TERRA}
          cite={p.citeSrc && s.citeEs ? { what: (en ? s.citeEn : s.citeEs)!, source: en ? p.citeSrc.en : p.citeSrc.es, sourceEst: en ? p.citeSrc.estEn : p.citeSrc.estEs } : undefined}
          spans={p.spans.map(([n, es, e]) => [n, en ? e : es] as [number, string])} />
        <p className="text-[14px] max-w-3xl mt-8" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? p.sourceEn : p.sourceEs}{' '}
          <a href={p.download} download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
