'use client';

/* Official Lima CPI by the twelve INEI consumption divisions, with their groups and classes.
   Data: /assets/data/inflation_divisions.json (scripts/export_inflation_divisions.py, from INEI's monthly reports). */
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../../components/home/HomeLive';
import { num } from '../../../lib/fmt';

interface Item { code: string; level: number; parent: string | null; name: string; name_official: string; weight: number; var_m: (number | null)[]; var_12m: (number | null)[] }
interface Data { metadata: { last_month: string; first_month: string }; months: string[]; items: Item[] }
type Mode = 'var_12m' | 'var_m';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function DivisionesView({ data, en }: { data: Data; en: boolean }) {
  const [mode, setMode] = useState<Mode>('var_12m');
  const [sel, setSel] = useState('01');
  const [byValue, setByValue] = useState(false);
  const items = data.items;
  const byCode = useMemo(() => Object.fromEntries(items.map(i => [i.code, i])), [items]);
  const last = (i: Item) => i[mode][i[mode].length - 1];
  const total = byCode['00'];
  const divisions = items.filter(i => i.level === 1);
  const rows = byValue ? [...divisions].sort((a, b) => (last(b) ?? -99) - (last(a) ?? -99)) : divisions;
  const max = Math.max(...divisions.map(d => Math.abs(last(d) ?? 0)), 0.1);
  const cur = byCode[sel] ?? byCode['01'];
  const division = byCode[sel.slice(0, 2)];
  const children = items.filter(i => i.code.startsWith(division.code + '.'));
  const dec = mode === 'var_m' ? 2 : 1;
  const pct = (v: number | null) => (v == null ? '—' : `${v < 0 ? '−' : ''}${num(en, Math.abs(v), dec)}%`);
  const monthName = (ym: string) => `${(en ? MON : MES)[Number(ym.slice(5)) - 1]}${en ? ' ' : ' de '}${ym.slice(0, 4)}`;
  const points = data.months.map((d, k) => ({ d, v: cur[mode][k] })).filter((p): p is { d: string; v: number } => p.v != null);
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });
  const pick = (code: string) => { setSel(code); document.getElementById('serie')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Prices and inflation' : 'Precios e inflación'}</p>
        <h1 className="text-balance mb-2" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'Inflation by category' : 'Inflación por rubros'}
        </h1>
        <p className="text-[17px] max-w-3xl mb-1" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en ? 'Price change by INEI consumption division.' : 'Variación de precios según las divisiones de consumo del INEI.'}
        </p>
        <p className="text-[13px] tracking-[0.1em] uppercase mb-7" style={{ color: SOFT }}>
          {en ? `Metropolitan Lima · ${monthName(data.metadata.last_month)} · official figures` : `Lima Metropolitana · ${monthName(data.metadata.last_month)} · cifras oficiales`}
        </p>

        <div className="flex flex-wrap gap-2 mb-6" role="group">
          <button onClick={() => setMode('var_12m')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(mode === 'var_12m')}>{en ? 'Last 12 months' : 'Últimos 12 meses'}</button>
          <button onClick={() => setMode('var_m')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(mode === 'var_m')}>{en ? 'In the month' : 'En el mes'}</button>
          <span className="w-3" />
          <button onClick={() => setByValue(!byValue)} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(byValue)}>{en ? 'Sort by size' : 'Ordenar de mayor a menor'}</button>
        </div>

        <section className="mb-10">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'Consumption divisions' : 'Divisiones de consumo'}</h2>
          <p className="text-[15px] mb-3" style={{ color: SOFT }}>{en ? 'Select a division to see its series.' : 'Selecciona una división para consultar su evolución.'}</p>
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,330px),1fr] items-center gap-x-4 py-2 text-left" style={{ borderTop: `2px solid ${INK}` }}>
            <span className="text-[15px] font-bold">{en ? 'All items (CPI)' : 'Índice general'}</span>
            <span className="flex items-center gap-2">
              <span className="h-4 rounded-r" style={{ width: `${(Math.abs(last(total) ?? 0) / max) * 80}%`, minWidth: 2, background: INK }} />
              <span className="text-[15px] tabular-nums font-bold">{pct(last(total))}</span>
            </span>
          </div>
          {rows.map(d => {
            const v = last(d);
            const on = sel.slice(0, 2) === d.code;
            return (
              <button key={d.code} onClick={() => pick(d.code)} aria-pressed={on}
                className="w-full grid grid-cols-1 sm:grid-cols-[minmax(0,330px),1fr] items-center gap-x-4 gap-y-1 py-2 text-left transition-colors hover:bg-[#F3EEE6]"
                style={{ borderTop: `1px solid ${RULE}`, background: on ? '#F3EEE6' : 'transparent' }}>
                <span className="text-[15px]" style={{ fontWeight: on ? 700 : 400 }}>
                  <span className="tabular-nums mr-2" style={{ color: SOFT }}>{d.code}</span>
                  <span className="underline decoration-dotted underline-offset-4" style={{ textDecorationColor: RULE }}>{d.name}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-4 rounded-r" style={{ width: `${(Math.abs(v ?? 0) / max) * 80}%`, minWidth: 2, background: (v ?? 0) < 0 ? TEAL : TERRA }} />
                  <span className="text-[15px] tabular-nums font-bold">{pct(v)}</span>
                </span>
              </button>
            );
          })}
        </section>

        <section id="serie" className="mb-10 scroll-mt-24">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{cur.name}: {pct(last(cur))}</h2>
          <p className="text-[15px] mb-4" style={{ color: SOFT }}>
            {mode === 'var_12m' ? (en ? 'Change against twelve months before.' : 'Variación frente a doce meses antes.') : (en ? 'Change against the month before.' : 'Variación frente al mes anterior.')}
            {' '}{en ? 'All items' : 'Índice general'}: {pct(last(total))}.
            {cur.name !== cur.name_official.charAt(0) + cur.name_official.slice(1).toLowerCase() && <span>{' '}INEI: {cur.name_official.toLowerCase()}.</span>}
          </p>
          <LiveChart id={`div-${cur.code}-${mode}`} points={points} en={en} dec={dec} suf="%" height={300} color={TERRA}
            cite={{ what: `${cur.name} ${en ? `in Lima, change ${mode === 'var_12m' ? 'over twelve months' : 'in the month'}` : `en Lima, variación ${mode === 'var_12m' ? 'en doce meses' : 'mensual'}`}`, source: 'INEI' }}
            spans={[[12, en ? '1 year' : '1 año'], [0, en ? '2 years' : '2 años']]} />
        </section>

        {children.length > 0 && (
          <section className="mb-10">
            <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.4rem' }}>{en ? `Groups and classes: ${division.name.toLowerCase()}` : `Grupos y clases: ${division.name.toLowerCase()}`}</h2>
            <p className="text-[15px] mb-3" style={{ color: SOFT }}>{en ? 'Select one to see its series.' : 'Selecciona uno para ver su evolución.'}</p>
            <button onClick={() => pick(division.code)} className="w-full flex justify-between py-1.5 text-left" style={{ borderTop: `1px solid ${RULE}`, fontWeight: sel === division.code ? 700 : 400 }}>
              <span>{en ? 'Whole division' : 'Toda la división'}</span><span className="tabular-nums">{pct(last(division))}</span>
            </button>
            {children.map(c => (
              <button key={c.code} onClick={() => pick(c.code)} aria-pressed={sel === c.code}
                className="w-full flex justify-between gap-4 py-1.5 text-left transition-colors hover:bg-[#F3EEE6]"
                style={{ borderTop: `1px solid ${RULE}`, paddingLeft: c.level === 3 ? 24 : 0, fontWeight: sel === c.code ? 700 : c.level === 2 ? 600 : 400, background: sel === c.code ? '#F3EEE6' : 'transparent' }}>
                <span className="underline decoration-dotted underline-offset-4" style={{ textDecorationColor: RULE }}>{c.name}</span>
                <span className="tabular-nums" style={{ color: (last(c) ?? 0) < 0 ? TEAL : INK }}>{pct(last(c))}</span>
              </button>
            ))}
          </section>
        )}

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: INEI, monthly price report, Metropolitan Lima CPI (base December 2021). ' : 'Fuente: INEI, informe técnico de precios, IPC de Lima Metropolitana (base diciembre 2021). '}
          <Link href="/estadisticas/inflacion/categorias/otros" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Other inflation measures' : 'Otros indicadores de inflación'}</Link>{' · '}
          <a href="/assets/data/inflation_divisions.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
