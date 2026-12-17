'use client';

/* Impulse responses: what tended to follow when the BCRP moved its rate by surprise. Four charts with one time axis,
   each with its own unit. Dark line: main estimate; bands: where it falls two times in three and nine times in ten;
   grey lines: seven other versions of the same model. Everything is proportional to the size of the surprise, and the
   slider stays inside the surprises seen since 2004 (policy_irf.json, scripts/export_irf_web.py). */
import { useEffect, useState } from 'react';
import { num } from '../../lib/fmt';

const INK = '#2D3142', SOFT = '#5F605B', BODY = '#3A3D4A', TERRA = '#C65D3E', RULE = '#E4DED5', BG = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
interface Resp { point: number[]; p05: number[]; p16: number[]; p84: number[]; p95: number[]; others: number[][] }
export interface IrfData { sample: [string, string]; quarters: number; responses: Record<'rate' | 'gdp' | 'prices' | 'dollar', Resp> }
const MAX = 0.75;
const PANELS = [
  { k: 'rate', es: 'La tasa del BCRP', en: 'The BCRP rate', unit: 'pts', noteEs: 'puntos frente a lo que habría sido', noteEn: 'points against what it would have been' },
  { k: 'gdp', es: 'El tamaño de la economía (PBI)', en: 'The size of the economy (GDP)', unit: '%', noteEs: 'frente a lo que habría sido', noteEn: 'against what it would have been' },
  { k: 'prices', es: 'Los precios', en: 'Prices', unit: '%', noteEs: 'frente a lo que habrían sido', noteEn: 'against what they would have been' },
  { k: 'dollar', es: 'El precio del dólar', en: 'The price of the dollar', unit: '%', noteEs: 'frente a lo que habría sido', noteEn: 'against what it would have been' },
] as const;

export default function BcrpImpulse({ data, en }: { data: IrfData; en: boolean }) {
  const [s, setS] = useState(0.5);
  const [q, setQ] = useState(4);
  const [more, setMore] = useState(false);                    // the other seven versions of the model
  const [small, setSmall] = useState(false);
  useEffect(() => { const m = window.matchMedia('(max-width: 640px)'), f = () => setSmall(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  const n = (v: number, d = 2) => num(en, Math.abs(v), d);
  const sg = (v: number, d = 2) => `${Number(Math.abs(v).toFixed(d)) === 0 ? '' : v < 0 ? '−' : '+'}${n(v, d)}`;
  const H = data.quarters, W = small ? 360 : 460, HH = 220, L = 42, R = 10, T = 12, B = 28;
  const sx = (i: number) => L + (i / H) * (W - L - R);
  const when = (i: number) => i === 0 ? (en ? 'at the moment of the surprise' : 'en el momento de la sorpresa')
    : i % 4 === 0 ? (en ? `${i / 4} year${i > 4 ? 's' : ''} later` : `${i / 4} año${i > 4 ? 's' : ''} después`) : (en ? `${i * 3} months later` : `${i * 3} meses después`);
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const b = e.currentTarget.getBoundingClientRect(); setQ(Math.min(H, Math.max(0, Math.round((((e.clientX - b.left) / b.width) * W - L) / (W - L - R) * H)))); };

  return (
    <section id="efectos" className="mt-16 pt-10" style={{ borderTop: `1px solid ${RULE}` }}>
      <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>{en ? 'What tends to happen when the BCRP surprises with its rate?' : '¿Qué suele pasar cuando el BCRP sorprende con la tasa?'}</h2>
      <p className="text-[16px] mb-6 max-w-3xl" style={{ color: BODY, lineHeight: 1.55 }}>
        {en ? 'Choose a surprise, that is, a move that inflation and the economy of the moment do not explain, and see what tended to follow. Zero is what would have happened without it. Economists call these lines impulse responses.'
            : 'Elige una sorpresa, es decir un cambio que la inflación y la economía del momento no explican, y mira qué solió pasar después. El cero es lo que habría ocurrido sin ella. Los economistas llaman a estas líneas impulsos respuesta.'}
      </p>
      <div className="max-w-2xl mb-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
          <span style={{ fontFamily: SERIF, fontSize: '2.6rem', lineHeight: 1, color: TERRA }}>{sg(s)} {en ? 'points' : 'puntos'}</span>
          <span className="text-[16px]" style={{ color: SOFT }}>{s > 0 ? (en ? 'the rate rises by surprise' : 'la tasa sube por sorpresa') : s < 0 ? (en ? 'the rate falls by surprise' : 'la tasa baja por sorpresa') : (en ? 'no surprise' : 'sin sorpresa')}</span>
        </div>
        <input type="range" min={-MAX} max={MAX} step={0.25} value={s} onChange={e => setS(Number(e.target.value))} aria-label={en ? 'Size of the surprise in points' : 'Tamaño de la sorpresa en puntos'} className="w-full" style={{ accentColor: TERRA, height: 28 }} />
        <div className="flex justify-between text-[13px]" style={{ color: SOFT }}><span>−{n(MAX)}</span><span>0</span><span>+{n(MAX)}</span></div>
      </div>
      <div className="flex flex-wrap items-center gap-2 mb-6" role="group" aria-label={en ? 'Time after the surprise' : 'Tiempo después de la sorpresa'}>
        <span className="text-[15px] mr-1" style={{ color: SOFT }}>{en ? 'How long after' : 'Cuánto tiempo después'}</span>
        {[[2, en ? '6 months' : '6 meses'], [4, en ? '1 year' : '1 año'], [8, en ? '2 years' : '2 años']].map(([i, l]) => <button key={i as number} onClick={() => setQ(i as number)} aria-pressed={q === i} className="text-[15px] px-4 py-1.5 rounded-full" style={{ background: q === i ? INK : 'white', color: q === i ? 'white' : INK, border: `1px solid ${q === i ? INK : RULE}`, fontWeight: q === i ? 700 : 400 }}>{l as string}</button>)}
        {![2, 4, 8].includes(q) && <span className="text-[15px] font-bold">{when(q)}</span>}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-9">
        {PANELS.map(p => {
          const r = data.responses[p.k], all = [...r.p05, ...r.p95, ...r.others.flat()].map(v => Math.abs(v)), top = Math.max(...all) * MAX * 1.06;
          const sy = (v: number) => T + (1 - (v + top) / (2 * top)) * (HH - T - B);
          const line = (a: number[]) => a.map((v, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)},${sy(v * s).toFixed(1)}`).join('');
          const area = (a: number[], b: number[]) => `${line(a)}${[...b].reverse().map((v, i) => `L${sx(H - i).toFixed(1)},${sy(v * s).toFixed(1)}`).join('')}Z`;
          const tick = top > 2.6 ? 2 : top > 1.2 ? 1 : 0.5;
          const ticks = [-tick, 0, tick];
          const v = r.point[q] * s, lo = Math.min(r.p05[q] * s, r.p95[q] * s), hi = Math.max(r.p05[q] * s, r.p95[q] * s), clear = lo > 0 || hi < 0;
          const u = p.unit === '%' ? '%' : '';
          return (
            <div key={p.k}>
              <p className="text-[17px] font-bold">{en ? p.en : p.es}</p>
              <p className="text-[15px] mb-1" style={{ color: BODY, lineHeight: 1.45 }}>
                <b style={{ color: INK, fontSize: 19 }}>{sg(v)}{u}</b> {en ? p.noteEn : p.noteEs}
                {q > 0 && s !== 0 && <span style={{ color: SOFT }}>{en ? `. It could be anywhere from ${sg(lo)}${u} to ${sg(hi)}${u}` : `. Podría estar entre ${sg(lo)}${u} y ${sg(hi)}${u}`}{clear ? (p.k === 'prices' ? (en ? ', but the result changes with other versions of the model.' : ', pero el resultado cambia con otras versiones del modelo.') : '.') : (en ? ', so it is not clear whether it rises or falls.' : ', así que no se distingue si sube o baja.')}</span>}
              </p>
              <svg viewBox={`0 0 ${W} ${HH}`} className="w-full h-auto select-none" style={{ touchAction: 'pan-y' }} onPointerMove={move} onPointerDown={move} role="img" aria-label={en ? `Response of ${p.en}` : `Respuesta de ${p.es}`}>
                {ticks.map(t => <g key={t}><line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke={INK} strokeOpacity={t ? 0.1 : 0.55} /><text x={L - 6} y={sy(t) + 5} fontSize="13" textAnchor="end" fill={SOFT}>{t === 0 ? '0' : `${t > 0 ? '+' : '−'}${num(en, Math.abs(t), tick < 1 ? 1 : 0)}${u}`}</text></g>)}
                <path d={area(r.p05, r.p95)} fill={TERRA} opacity="0.13" />
                <path d={area(r.p16, r.p84)} fill={TERRA} opacity="0.2" />
                {more && r.others.map((o, i) => <path key={i} d={line(o)} fill="none" stroke="#8C8A84" strokeWidth="1.2" strokeOpacity="0.75" />)}
                <path d={line(r.point)} fill="none" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
                <line x1={sx(q)} x2={sx(q)} y1={T} y2={HH - B} stroke={INK} strokeOpacity="0.3" />
                <circle cx={sx(q)} cy={sy(v)} r="6" fill={INK} stroke={BG} strokeWidth="2" />
                {[0, 4, 8].map(i => <text key={i} x={i === 0 ? L : sx(i)} y={HH - 8} fontSize="13" textAnchor={i === 0 ? 'start' : i === H ? 'end' : 'middle'} fill={SOFT}>{i === 0 ? (en ? 'surprise' : 'sorpresa') : en ? `${i / 4} year${i > 4 ? 's' : ''}` : `${i / 4} año${i > 4 ? 's' : ''}`}</text>)}
              </svg>
            </div>);
        })}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] mt-5" style={{ color: SOFT }}>
        <span className="flex items-center gap-1.5"><span className="inline-block w-5 h-[4px]" style={{ background: INK }} />{en ? 'Main estimate' : 'Estimación principal'}</span>
        <span className="flex items-center gap-1.5"><span className="inline-block w-4 h-3 rounded-sm" style={{ background: TERRA, opacity: 0.38 }} />{en ? '68% band of uncertainty' : 'Franja de incertidumbre del 68%'}</span>
        <span className="flex items-center gap-1.5"><span className="inline-block w-4 h-3 rounded-sm" style={{ background: TERRA, opacity: 0.16 }} />{en ? '90% band' : 'Franja del 90%'}</span>
        {more && <span className="flex items-center gap-1.5"><span className="inline-block w-5 h-[2px]" style={{ background: '#8C8A84' }} />{en ? 'Other seven versions of the model' : 'Otras siete versiones del modelo'}</span>}
        <button onClick={() => setMore(v => !v)} aria-pressed={more} className="underline underline-offset-4 font-semibold" style={{ color: '#A9432B' }}>{more ? (en ? 'Hide the other versions' : 'Ocultar las otras versiones') : (en ? 'Compare with other versions of the model' : 'Comparar con otras versiones del modelo')}</button>
      </div>
      <p className="text-[14px] mt-4 max-w-3xl" style={{ color: SOFT, lineHeight: 1.55 }}>
        {en ? `Estimated by Qhawarina on quarterly BCRP data from ${data.sample[0].slice(0, 4)} to ${data.sample[1].slice(0, 4)}, in a study still under review. With the main version prices end up lower two years after a rise, but with data only up to 2019 that effect almost disappears and when the rate is measured by its changes it has the opposite sign. The slider stops at ${n(MAX)} because the surprises since 2004 have not been much larger.`
            : `Estimación de Qhawarina con datos trimestrales del BCRP de ${data.sample[0].slice(0, 4)} a ${data.sample[1].slice(0, 4)}, de un estudio que sigue en revisión. Con la versión principal los precios quedan más bajos dos años después de una subida, pero con datos solo hasta 2019 ese efecto casi desaparece y cuando la tasa se mide por sus cambios tiene el signo contrario. El deslizador llega hasta ${n(MAX)} porque las sorpresas desde 2004 no han sido mucho mayores.`}
      </p>
    </section>
  );
}
