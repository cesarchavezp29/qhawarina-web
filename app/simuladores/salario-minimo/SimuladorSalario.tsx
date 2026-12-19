'use client';

/* Minimum wage simulator: choose a new minimum and every chart answers at once. The counts are the wages employees
   reported in the household survey (minimum_wage.json, built by scripts/build_minimum_wage.py); nothing here
   predicts how wages or jobs would react. The study of past rises lives at /estadisticas/salario-minimo. */
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { num } from '../../lib/fmt';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', LINK = '#A9432B', PALE = '#E9E3D8', GREY = '#9C978E';
const SERIF = 'var(--font-serif, Georgia, serif)';

interface Block { workers: number; below: number; median: number; between: number[] }
interface Dep { name: string; workers: number; below: number; median: number; between: number[] }
interface Data {
  floors: { floor: number; since: string }[];
  metadata: { survey_year: number; floor: number; floor_since: string; announced: { floor: number; when: string; when_en: string } };
  today: { cdf_steps: number[]; cdf_all: number[]; steps: number[]; groups: Record<'all' | 'formal' | 'informal', Block>; departments: Dep[] };
}

const MW = 420, MH = 600;
const key = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();

const ACCENT: Record<string, string> = { ANCASH: 'Áncash', APURIMAC: 'Apurímac', HUANUCO: 'Huánuco', JUNIN: 'Junín', 'SAN MARTIN': 'San Martín' };
const nice = (s: string) => ACCENT[key(s)] ?? s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()).replace(' De ', ' de ');

export default function SimuladorSalario({ data, en }: { data: Data; en: boolean }) {
  const M = data.metadata, T = data.today, A = T.groups.all;
  const soles = (v: number) => `S/\u00A0${num(en, v, 0)}`;
  const people = (v: number) => v >= 1e6 ? `${num(en, v / 1e6, 2)} ${en ? 'million' : 'millones'}` : `${num(en, Math.round(v / 1000), 0)} ${en ? 'thousand' : 'mil'}`;
  const [k, setK] = useState(Math.max(0, T.steps.indexOf(1500)));
  const x = T.steps[k];
  const rise = 100 * (x / M.floor - 1);

  // the reader's own wage: share of employees below it, read on the survey's distribution (between two steps, in proportion)
  const [own, setOwn] = useState('');
  const y = Number(own.replace(/[^\d]/g, '')), CS = T.cdf_steps, CA = T.cdf_all, hasOwn = own !== '' && y > 0;
  const place = (v: number) => {
    if (v < CS[0]) return CA[0];
    if (v >= CS[CS.length - 1]) return CA[CA.length - 1];
    const j = CS.findIndex(c => c > v) - 1;
    return CA[j] + (CA[j + 1] - CA[j]) * (v - CS[j]) / (CS[j + 1] - CS[j]);
  };
  const mine = hasOwn ? Math.round(place(y)) : null, high = hasOwn && y >= CS[CS.length - 1], lowEnd = hasOwn && y < CS[0];

  // 100 workers: already under today's minimum, would be reached by the new one, already earn more
  const below = A.below;
  const reached = 100 * A.between[k] / A.workers;
  const grid = useMemo(() => {
    const nb = Math.round(below), nr = Math.round(below + reached) - nb;
    return Array.from({ length: 100 }, (_, i) => i < nb ? 'below' : i < nb + nr ? 'reached' : 'above');
  }, [below, reached]);

  const deps = useMemo(() => T.departments.map(d => ({ name: nice(d.name), share: 100 * d.between[k] / d.workers, n: d.between[k] }))
    .sort((a, b) => b.share - a.share), [T, k]);
  const dmax = Math.max(...T.departments.map(d => 100 * d.between[T.steps.length - 1] / d.workers), 1);

  const byName = Object.fromEntries(deps.map(d => [key(d.name), d]));
  const ramp = (v: number) => { const t = Math.min(1, Math.max(0, v / dmax)) ** 0.7, a = [243, 236, 226], b = [165, 62, 34]; return `rgb(${a.map((c, i) => Math.round(c + (b[i] - c) * t)).join(',')})`; };
  const [hover, setHover] = useState<string | null>(null);
  const [shapes, setShapes] = useState<{ name: string; d: string }[]>([]);
  useEffect(() => {
    fetch('/assets/geo/peru_departamental.geojson').then(r => r.json()).then(g => {
      const X = (lo: number) => ((lo + 81.4) / 12.8) * MW, Y = (la: number) => ((0.1 - la) / 18.6) * MH;
      setShapes(g.features.map((f: any) => {
        const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
        return { name: key(f.properties.NOMBDEP), d: polys.map((p: number[][][]) => p.map(r => 'M' + r.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join('L') + 'Z').join('')).join('') };
      }));
    }).catch(() => {});
  }, []);

  const past = data.floors.slice(1).map((f, i) => ({ year: Number(f.since.slice(0, 4)), pct: 100 * (f.floor / data.floors[i].floor - 1) }));
  const kaitz = 100 * x / A.median;
  const fShare = 100 * T.groups.formal.between[k] / Math.max(A.between[k], 1);

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Simulator' : 'Simulador'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'You set the minimum wage' : 'Tú decides el salario mínimo'}
        </h1>
        <p className="text-[17px] max-w-3xl mb-8" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en
            ? `Today it is ${soles(M.floor)} a month. Move the slider and see how many employees reported earning less than your proposal in ${M.survey_year}, where they are and how your rise compares with past ones.`
            : `Hoy es ${soles(M.floor)} al mes. Mueve el deslizador y mira cuántos asalariados declararon ganar menos que tu propuesta en ${M.survey_year}, dónde están y cómo se compara tu aumento con los anteriores.`}
        </p>

        <div className="rounded-2xl p-6 mb-10" style={{ background: 'white', border: `1px solid ${RULE}` }}>
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-3">
            <p style={{ fontFamily: SERIF, fontSize: 'clamp(2.6rem, 6vw, 3.6rem)', lineHeight: 1, color: TERRA }}>{soles(x)}</p>
            <p className="text-[17px]">{rise > 0 ? `+${num(en, rise, 2)}% ${en ? 'over today' : 'sobre el de hoy'}` : (en ? 'today’s minimum' : 'el mínimo de hoy')}</p>
          </div>
          <input type="range" min={0} max={T.steps.length - 1} value={k} onChange={e => setK(Number(e.target.value))} aria-label={en ? 'New minimum wage in soles' : 'Nuevo salario mínimo en soles'} className="w-full" style={{ accentColor: TERRA, height: 28 }} />
          <div className="flex justify-between text-[13px] mb-4" style={{ color: SOFT }}><span>{soles(T.steps[0])}</span><span>{soles(T.steps[T.steps.length - 1])}</span></div>
          <p className="text-[18px] mb-5 pt-4" style={{ borderTop: `1px solid ${RULE}`, lineHeight: 1.45 }} aria-live="polite">
            {A.between[k] === 0 ? (en ? 'This is today’s minimum. Move the slider to propose another one.' : 'Este es el mínimo de hoy. Mueve el deslizador para proponer otro.') : <>
            <b style={{ fontFamily: SERIF, fontSize: '2rem', color: TERRA, lineHeight: 1.1 }}>{people(A.between[k])}</b>{' '}
            {en ? <>of employees earned from {soles(M.floor)} to under {soles(x)} in {M.survey_year}, {num(en, reached, 1)} of every 100</> : <>{A.between[k] >= 1e6 ? 'de ' : ''}asalariados ganaban entre {soles(M.floor)} y menos de {soles(x)} en {M.survey_year}, {num(en, reached, 1)} de cada 100</>}
            </>}
          </p>
          <div className="flex flex-wrap gap-2">
            {[M.announced.floor, 1400, 1500, 1700].filter(v => T.steps.includes(v)).map(v => (
              <button key={v} onClick={() => setK(T.steps.indexOf(v))} className="text-[14px] px-3 py-1.5 rounded-full"
                style={{ background: x === v ? TERRA : 'white', color: x === v ? 'white' : INK, border: `1px solid ${x === v ? TERRA : RULE}` }}>
                {soles(v)}{v === M.announced.floor ? (en ? `, announced for ${M.announced.when_en}` : `, anunciado para el ${M.announced.when}`) : ''}
              </button>))}
          </div>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr),minmax(0,1fr)] gap-10 mb-12">
          <div>
            <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.5rem' }}>{en ? `Out of every 100 employees, ${M.survey_year}` : `De cada 100 asalariados, ${M.survey_year}`}</h2>
            <div className="grid gap-[5px]" style={{ gridTemplateColumns: 'repeat(10, minmax(0, 1fr))', maxWidth: 360 }} aria-hidden="true">
              {grid.map((g, i) => (
                <svg key={i} viewBox="0 0 20 26" className="w-full" style={{ transition: 'opacity .3s', outline: i === Math.min(99, mine ?? -1) ? `3px solid ${INK}` : 'none', outlineOffset: 1, borderRadius: 3 }}>
                  <circle cx="10" cy="6" r="5" fill={g === 'reached' ? TERRA : g === 'below' ? GREY : PALE} style={{ transition: 'fill .35s' }} />
                  <path d="M2 26 Q2 13 10 13 Q18 13 18 26 Z" fill={g === 'reached' ? TERRA : g === 'below' ? GREY : PALE} style={{ transition: 'fill .35s' }} />
                </svg>))}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-[13px]" style={{ color: SOFT }}>
              <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full" style={{ background: TERRA }} />{en ? 'between today’s minimum and the one you chose' : 'entre el mínimo de hoy y el que elegiste'}</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full" style={{ background: GREY }} />{en ? 'under today’s minimum' : 'menos que el mínimo de hoy'}</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full" style={{ background: PALE, border: '1px solid #D8D1C4' }} />{en ? 'the minimum you chose or more' : 'el mínimo que elegiste o más'}</span>
            </div>
          </div>
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.5rem' }}>{A.between[k] === 0 ? (en ? 'Formal and informal' : 'Formales e informales') : en ? `Who earned from ${soles(M.floor)} to under ${soles(x)}` : `Quiénes ganaban entre ${soles(M.floor)} y menos de ${soles(x)}`}</h2>
              {A.between[k] > 0 ? <>
                <div className="flex h-9 rounded overflow-hidden" aria-hidden="true"><span style={{ width: `${fShare}%`, background: INK, transition: 'width .3s' }} /><span style={{ width: `${100 - fShare}%`, background: TERRA, transition: 'width .3s' }} /></div>
                <div className="flex justify-between gap-4 mt-2">
                  <p><b className="block" style={{ fontSize: 20 }}>{people(T.groups.formal.between[k])}</b><span className="text-[15px]" style={{ color: SOFT }}>{en ? 'formal' : 'formales'}, {num(en, fShare, 0)}%</span></p>
                  <p className="text-right"><b className="block" style={{ fontSize: 20, color: TERRA }}>{people(A.between[k] - T.groups.formal.between[k])}</b><span className="text-[15px]" style={{ color: SOFT }}>{en ? 'informal' : 'informales'}, {num(en, 100 - fShare, 0)}%</span></p>
                </div>
                <p className="text-[15px] mt-3" style={{ color: '#3A3D4A', lineHeight: 1.5 }}>{en ? 'In practice the minimum wage reaches formal employees, so this is not the number of people who would get a rise.' : 'En la práctica el salario mínimo alcanza a los formales, así que no es la cantidad de personas que recibirían un aumento.'}</p>
              </> : <p className="text-[16px]" style={{ color: SOFT }}>{en ? 'Move the slider above today’s minimum.' : 'Mueve el deslizador por encima del mínimo de hoy.'}</p>}
            </div>
            <div className="pt-4" style={{ borderTop: `1px solid ${RULE}` }}>
              <p className="text-[17px]" style={{ lineHeight: 1.5 }}>{Math.round(kaitz) === 100 ? (en ? <>Your proposal equals the typical employee’s wage in {M.survey_year}, {soles(A.median)}.</> : <>Tu propuesta es igual al salario del asalariado típico en {M.survey_year}, {soles(A.median)}.</>)
                : (en ? <>Your proposal is <b>{num(en, Math.abs(kaitz - 100), 0)}% {kaitz > 100 ? 'above' : 'below'}</b> the typical employee’s wage in {M.survey_year}, {soles(A.median)}.</> : <>Tu propuesta es <b>{num(en, Math.abs(kaitz - 100), 0)}% {kaitz > 100 ? 'mayor' : 'menor'}</b> que el salario del asalariado típico en {M.survey_year}, {soles(A.median)}.</>)}</p>
            </div>
            <div className="pt-4" style={{ borderTop: `1px solid ${RULE}` }}>
              <label className="text-[16px] font-bold block mb-2" htmlFor="own">{en ? 'And you? Type your monthly pay' : '¿Y tú? Escribe tu sueldo al mes'}</label>
              <div className="flex items-center gap-2"><span className="text-[17px]">S/</span>
                <input id="own" inputMode="numeric" autoComplete="off" value={own} onChange={e => setOwn(e.target.value.replace(/[^\d]/g, '').slice(0, 6))} placeholder={en ? 'e.g. 1,800' : 'Ej. 1.800'} className="px-4 py-2 rounded-lg text-[17px] w-36 outline-none focus:ring-2" style={{ background: 'white', border: `1.5px solid ${INK}` }} /></div>
              <p className="text-[16px] mt-3" style={{ lineHeight: 1.5, minHeight: 72 }} aria-live="polite">
                {!hasOwn ? <span style={{ color: SOFT }}>{en ? 'Your place among the 100 will be framed. What you type stays on your device.' : 'Tu lugar entre los 100 quedará enmarcado. Lo que escribes no sale de tu dispositivo.'}</span>
                  : <>{lowEnd ? (en ? <>At least {100 - (mine ?? 0)} of every 100 employees earn more than you. </> : <>Al menos {100 - (mine ?? 0)} de cada 100 asalariados ganan más que tú. </>)
                      : high ? (en ? <>You earn more than at least {mine} of every 100 employees. </> : <>Ganas más que al menos {mine} de cada 100 asalariados. </>)
                      : (en ? <>You earn more than {mine} of every 100 employees. </> : <>Ganas más que {mine} de cada 100 asalariados. </>)}
                    {y < M.floor ? (en ? `Your pay is below today’s minimum of ${soles(M.floor)}.` : `Tu sueldo está por debajo del mínimo de hoy, que es ${soles(M.floor)}.`)
                      : y < x ? (en ? `Your pay is between today’s minimum and the one you chose.` : 'Tu sueldo está entre el mínimo de hoy y el que elegiste.')
                      : (en ? 'You already earn the minimum you chose or more.' : 'Ya ganas el mínimo que elegiste o más.')}</>}
              </p>
            </div>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.5rem' }}>{en ? 'Your rise against past ones' : 'Tu aumento frente a los anteriores'}</h2>
          <div className="flex items-end gap-2 sm:gap-6 mt-4 mb-2 max-w-3xl" style={{ height: 220 }}>
            {[...past.map(p => ({ k: String(p.year), pct: p.pct, own: false })), { k: en ? 'yours' : 'el tuyo', pct: rise, own: true }].map(p => (
              <div key={p.k} className="flex-1 min-w-0 flex flex-col justify-end items-center h-full">
                <span className="text-[14px] sm:text-[16px] font-bold mb-1">+{num(en, p.pct, 0)}%</span>
                <span className="w-full rounded-t" style={{ height: `${(p.pct / Math.max(15, rise)) * 160}px`, minHeight: 2, background: p.own ? TERRA : INK, opacity: p.own ? 1 : 0.8, transition: 'height .3s' }} />
                <span className="text-[13px] sm:text-[14px] mt-2 whitespace-nowrap" style={{ color: p.own ? INK : SOFT, fontWeight: p.own ? 700 : 400 }}>{p.k}</span>
              </div>))}
          </div>
          <p className="text-[14px] max-w-3xl" style={{ color: SOFT }}>{en ? 'Each past rise as a percentage of the minimum it replaced.' : 'Cada aumento pasado como porcentaje del mínimo que reemplazó.'}</p>
        </section>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.5rem' }}>{en ? 'Where are they?' : '¿En qué departamentos están?'}</h2>
          <p className="text-[16px]" style={{ color: '#3A3D4A' }}>{en ? `Share of each department’s employees who earned from ${soles(M.floor)} to under ${soles(x)}.` : `Parte de los asalariados de cada departamento que ganaba entre ${soles(M.floor)} y menos de ${soles(x)}.`}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4 items-start">
            <div>
              <svg viewBox={`0 0 ${MW} ${MH}`} className="w-full h-auto" style={{ maxHeight: 560 }} role="img" aria-label={en ? 'Map of the share by department' : 'Mapa de la parte por departamento'} onPointerLeave={() => setHover(null)}>
                {shapes.map(p => { const d = byName[p.name]; return <path key={p.name} d={p.d} fill={d ? ramp(d.share) : PALE} stroke={hover === p.name ? INK : '#FAF8F4'} strokeWidth={hover === p.name ? 2 : 1} style={{ transition: 'fill .3s', cursor: 'pointer' }} onPointerEnter={() => setHover(p.name)} onPointerDown={() => setHover(p.name)} />; })}
                <text x="8" y={MH - 10} fontSize="13" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
              </svg>
              <div className="flex items-center gap-2 text-[13px] mt-2" style={{ color: SOFT }}><span>0%</span><span className="h-2.5 rounded flex-1" style={{ maxWidth: 220, background: `linear-gradient(to right, ${ramp(0)}, ${ramp(dmax / 2)}, ${ramp(dmax)})` }} /><span>{num(en, dmax, 0)}%</span></div>
              <p className="text-[15px] mt-2" style={{ minHeight: 24 }}>{hover && byName[hover] ? <><b>{byName[hover].name}</b>: {num(en, byName[hover].share, 0)}%, {people(byName[hover].n)}</> : <span style={{ color: SOFT }}>{en ? 'Touch a department.' : 'Toca un departamento.'}</span>}</p>
            </div>
            <div>
              {deps.slice(0, 10).map(d => (
                <div key={d.name} className="grid grid-cols-[minmax(0,130px),1fr] items-center gap-3 py-[6px]">
                  <span className="text-[15px]">{d.name}</span>
                  <span className="flex items-center gap-2"><span className="h-4 rounded-r" style={{ width: `${(d.share / Math.max(deps[0].share, 1)) * 78}%`, minWidth: 2, background: TERRA, transition: 'width .3s' }} /><span className="text-[14px] tabular-nums">{num(en, d.share, 0)}%</span></span>
                </div>))}
              <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'The ten highest. Departments with few interviews move more.' : 'Los diez más altos. Los departamentos con pocas encuestas varían más.'}</p>
            </div>
          </div>
        </section>

        <p className="text-[14px] max-w-3xl mb-3" style={{ color: SOFT, lineHeight: 1.55 }}>
          {en
            ? `The counts use the wages employees reported in the ${M.survey_year} household survey (INEI, ENAHO), with 4.33 weeks per month. They say who earns near the amount you choose, not what would happen to wages or jobs after a rise. Most employees under today's minimum are informal, and the minimum does not reach them in practice.`
            : `Los conteos usan los salarios que los asalariados declararon en la encuesta de hogares de ${M.survey_year} (INEI, ENAHO), con 4,33 semanas por mes. Dicen quién gana cerca del monto que eliges, no qué pasaría con los salarios o el empleo después de un aumento. La mayoría de quienes ganan menos que el mínimo de hoy son informales, y en la práctica el mínimo no los alcanza.`}
        </p>
        <p className="text-[15px]">
          <Link href="/estadisticas/salario-minimo" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'What happened to wages after the rises of 2016, 2018, 2022 and 2025' : 'Qué pasó con los salarios después de los aumentos de 2016, 2018, 2022 y 2025'}</Link>
          {' · '}<Link href="/simuladores" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Other simulators' : 'Otros simuladores'}</Link>
        </p>
      </div>
    </div>
  );
}
