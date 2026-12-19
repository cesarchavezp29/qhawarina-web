'use client';

/* "You are the central bank". Round one: real moments since 2004, the reader sets the rate and then sees what the BCRP
   did. Round two: today's conditions on two sliders, and the path the rate would follow drawn after the whole record.
   The rule is estimated on quarterly data (policy_rule.json, scripts/export_policy_rule_web.py in the data repository):
   i_t = rho i_{t-1} + (1 - rho) [c + f_pi (expected inflation - target) + f_y output gap]. It describes past
   behaviour and the sliders stay inside what was seen since 2004, leaving out 2020. */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { num } from '../../lib/fmt';
import BcrpStage from './BcrpStage';
import BcrpImpulse, { type IrfData } from './BcrpImpulse';

const INK = '#2D3142', SOFT = '#5F605B', BODY = '#3A3D4A', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B', BG = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

interface Quarter { q: string; rate: number; rule: number; exp: number; gap: number }
export interface RuleData {
  rule: { rho_i: number; const: number; f_pi: number; f_y: number }; target: number; sample: [string, string];
  fit: { rmse: number; rmse_no_change: number };
  range: { exp: [number, number]; gap: [number, number] };
  today: { rate: number; rate_date: string; exp: number; exp_month: string; gap: number; gap_quarter: string };
  history: Quarter[];
}
const EPISODES = [
  { q: '2008Q3', es: 'Los alimentos y el petróleo se encarecen en todo el mundo', en: 'Food and oil prices soar around the world' },
  { q: '2009Q2', es: 'La crisis financiera mundial golpea al Perú', en: 'The global financial crisis hits Peru' },
  { q: '2011Q2', es: 'La economía ya se recuperó de la crisis', en: 'The economy has recovered from the crisis' },
  { q: '2020Q2', es: 'Cuarentena: el país se detiene', en: 'Lockdown: the country stops' },
  { q: '2022Q2', es: 'La inflación vuelve con fuerza', en: 'Inflation comes back hard' },
  { q: '2024Q2', es: 'La inflación ya cedió', en: 'Inflation has eased' },
];

export default function BcrpGame({ data, irf, en }: { data: RuleData; irf: IrfData; en: boolean }) {
  const R = data.rule, H = data.history, now = data.today;
  const n = (v: number, d = 2) => num(en, Math.abs(v), d);
  const qname = (q: string) => en ? `Q${q[5]} ${q.slice(0, 4)}` : `trimestre ${q[5]} de ${q.slice(0, 4)}`;
  const month = (s: string) => { const [y, m] = s.split('-').map(Number); return en ? `${MONTHS[m - 1]} ${y}` : `${MESES[m - 1]} de ${y}`; };
  const economy = (g: number) => Math.abs(g) < 0.5 ? (en ? 'close to normal' : 'cerca de lo normal')
    : g > 0 ? (en ? `${n(g, 1)}% above normal` : `${n(g, 1)}% sobre lo normal`) : (en ? `${n(g, 1)}% below normal` : `${n(g, 1)}% bajo lo normal`);

  /* round one */
  const eps = EPISODES.map(e => ({ ...e, i: H.findIndex(h => h.q === e.q) })).filter(e => e.i > 0);
  const [ep, setEp] = useState(0);
  const cur = H[eps[ep].i], before = H[eps[ep].i - 1];
  const [guess, setGuess] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const mine = guess ?? Math.round(before.rate * 4) / 4;
  const pick = (k: number) => { setEp(k); setGuess(null); setOpen(false); };
  const miss = Math.abs(mine - cur.rate);
  const dot = (v: number) => `${(Math.min(9, Math.max(0, v)) / 9) * 100}%`;

  const [mode, setMode] = useState<'one' | 'stage'>('stage');

  /* round two */
  const [pi, setPi] = useState(Math.round(now.exp * 10) / 10);
  const [gap, setGap] = useState(now.gap);
  const aim = Math.max(0, R.const + R.f_pi * (pi - data.target) + R.f_y * gap);
  const path = [now.rate];
  for (let k = 1; k <= 8; k++) path.push(R.rho_i * path[k - 1] + (1 - R.rho_i) * aim);
  const move = path[4] - now.rate;
  const [hover, setHover] = useState<number | null>(null);
  // on a phone the chart is drawn on a narrower canvas, so its text keeps a readable size
  const [small, setSmall] = useState(false);
  useEffect(() => { const q = window.matchMedia('(max-width: 640px)'), f = () => setSmall(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  const W = small ? 400 : 960, HH = small ? 330 : 360, L = small ? 34 : 40, RR = small ? 46 : 74, T = 18, B = 34, top = 12;
  const total = H.length + path.length - 1;
  const sx = (i: number) => L + (i / total) * (W - L - RR), sy = (v: number) => T + (1 - v / top) * (HH - T - B);
  const draw = (v: number[], from = 0) => v.map((x, i) => `${i ? 'L' : 'M'}${sx(i + from).toFixed(1)},${sy(x).toFixed(1)}`).join('');
  const h = hover != null ? H[hover] : null;
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });

  return (
    <div style={{ background: BG, color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Simulator' : 'Simulador'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{en ? 'You run the central bank' : 'Tú diriges el BCRP'}</h1>
        <p className="text-[17px] max-w-3xl mb-10" style={{ color: BODY, lineHeight: 1.55 }}>
          {en ? 'The BCRP moves its interest rate to keep inflation close to 2%. Go back to a real period, set the rate quarter by quarter and compare each decision with the one the Bank took.'
              : 'El BCRP mueve su tasa de interés para que la inflación se mantenga cerca de 2%. Vuelve a una etapa real, fija la tasa trimestre a trimestre y compara cada decisión con la que tomó el Banco.'}
        </p>

        <section className="rounded-2xl p-6 md:p-8 mb-14" style={{ background: 'white', border: `1px solid ${RULE}` }}>
          <div className="flex gap-6 mb-6" style={{ borderBottom: `1px solid ${RULE}` }} role="tablist">
            {([['stage', en ? 'Play a whole period' : 'Juega una etapa completa'], ['one', en ? 'One decision' : 'Una sola decisión']] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className="pb-3 text-[16px]" style={{ fontWeight: mode === k ? 700 : 400, color: mode === k ? INK : SOFT, borderBottom: `3px solid ${mode === k ? TERRA : 'transparent'}`, marginBottom: -1 }}>{l}</button>))}
          </div>
          {mode === 'stage' && <BcrpStage history={H} en={en} />}
          {mode === 'one' && <>
          <div className="flex flex-wrap gap-2 mb-6">{eps.map((e, k) => <button key={e.q} onClick={() => pick(k)} aria-pressed={k === ep} className="text-[14px] px-3 py-1.5 rounded-full" style={chip(k === ep)}>{e.q.slice(0, 4)}</button>)}</div>
          <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem', lineHeight: 1.15 }}>{en ? eps[ep].en : eps[ep].es}</h2>
          <p className="text-[16px] mb-7 max-w-3xl" style={{ color: BODY, lineHeight: 1.6 }}>
            {en
              ? <>It is {qname(cur.q)}. People expect prices to rise <b>{n(cur.exp, 1)}%</b> over the next 12 months, the economy produces <b>{economy(cur.gap)}</b> and the rate comes from <b>{n(before.rate)}%</b>. Where do you set it?</>
              : <>Es el {qname(cur.q)}. Se espera que los precios suban <b>{n(cur.exp, 1)}%</b> en los próximos 12 meses, la economía produce <b>{economy(cur.gap)}</b> y la tasa viene de <b>{n(before.rate)}%</b>. ¿En cuánto la pones?</>}
          </p>
          <div className="flex items-baseline gap-3 mb-2"><span style={{ fontFamily: SERIF, fontSize: '3.2rem', lineHeight: 1, color: TERRA }}>{n(mine)}%</span><span className="text-[15px]" style={{ color: SOFT }}>{en ? 'your rate' : 'tu tasa'}</span></div>
          <input type="range" min={0} max={9} step={0.25} value={mine} disabled={open} onChange={e => setGuess(Number(e.target.value))} aria-label={en ? 'Your interest rate' : 'Tu tasa de interés'} className="w-full" style={{ accentColor: TERRA, height: 28 }} />
          {!open
            ? <button onClick={() => setOpen(true)} className="mt-4 text-[16px] px-6 py-2.5 rounded-full font-semibold" style={{ background: TERRA, color: 'white' }}>{en ? 'See what the BCRP did' : 'Ver qué hizo el BCRP'}</button>
            : <div className="mt-4" aria-live="polite">
                <div className="relative mb-6" style={{ height: 64 }}>
                  <div className="absolute w-full" style={{ top: 30, height: 4, background: RULE, borderRadius: 2 }} />
                  <div className="absolute" style={{ top: 30, height: 4, background: INK, left: dot(Math.min(mine, cur.rate)), width: `${(miss / 9) * 100}%` }} />
                  <span className="absolute -translate-x-1/2 rounded-full" style={{ left: dot(mine), top: 22, width: 20, height: 20, background: TERRA, border: '3px solid white' }} />
                  <span className="absolute -translate-x-1/2 rounded-full" style={{ left: dot(cur.rate), top: 22, width: 20, height: 20, background: INK, border: '3px solid white' }} />
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] mb-4" style={{ color: SOFT }}>
                  <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full" style={{ background: TERRA }} />{en ? 'You' : 'Tú'}: {n(mine)}%</span>
                  <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full" style={{ background: INK }} />BCRP: {n(cur.rate)}%</span>
                </div>
                <p className="text-[18px] mb-4" style={{ lineHeight: 1.5 }}>
                  {miss <= 0.375 ? (en ? 'You did almost the same as the BCRP.' : 'Hiciste casi lo mismo que el BCRP.')
                    : mine > cur.rate ? (en ? `You were tougher: ${n(miss)} points above the BCRP.` : `Fuiste más duro: ${n(miss)} puntos por encima del BCRP.`)
                    : (en ? `You were softer: ${n(miss)} points below the BCRP.` : `Fuiste más suave: ${n(miss)} puntos por debajo del BCRP.`)}
                </p>
                <button onClick={() => pick((ep + 1) % eps.length)} className="text-[16px] px-6 py-2.5 rounded-full font-semibold" style={{ background: INK, color: 'white' }}>{en ? 'Next moment' : 'Siguiente momento'}</button>
              </div>}
          </>}
        </section>

        <section>
          <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>{en ? 'And today, what would the BCRP usually do?' : '¿Y hoy, qué haría normalmente el BCRP?'}</h2>
          <p className="text-[16px] mb-6 max-w-3xl" style={{ color: BODY, lineHeight: 1.55 }}>
            {en ? `The rate is ${n(now.rate)}% and people expect ${n(now.exp, 1)}% inflation (${month(now.exp_month)}). Change the conditions and see where the rate would go if the BCRP acted as it has since 2004.`
                : `La tasa es ${n(now.rate)}% y se espera una inflación de ${n(now.exp, 1)}% (${month(now.exp_month)}). Cambia las condiciones y mira adónde iría la tasa si el BCRP actuara como lo ha hecho desde 2004.`}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-5">
            <label className="block"><span className="text-[15px] font-bold">{en ? 'Expected inflation' : 'Inflación esperada'}: <span style={{ color: TERRA }}>{n(pi, 1)}%</span></span>
              <input type="range" min={data.range.exp[0]} max={data.range.exp[1]} step={0.1} value={pi} onChange={e => setPi(Number(e.target.value))} className="w-full mt-2" style={{ accentColor: TERRA }} />
              <span className="flex justify-between text-[13px]" style={{ color: SOFT }}><span>{n(data.range.exp[0], 1)}%</span><span>{n(data.range.exp[1], 1)}%</span></span></label>
            <label className="block"><span className="text-[15px] font-bold">{en ? 'The economy produces' : 'La economía produce'} <span style={{ color: TERRA }}>{economy(gap)}</span></span>
              <input type="range" min={data.range.gap[0]} max={data.range.gap[1]} step={0.1} value={gap} onChange={e => setGap(Number(e.target.value))} className="w-full mt-2" style={{ accentColor: TERRA }} />
              <span className="flex justify-between text-[13px]" style={{ color: SOFT }}><span>{en ? 'weak' : 'débil'}</span><span>{en ? 'overheated' : 'acelerada'}</span></span></label>
          </div>
          {(pi !== Math.round(now.exp * 10) / 10 || gap !== now.gap) && <button onClick={() => { setPi(Math.round(now.exp * 10) / 10); setGap(now.gap); }} className="text-[14px] mb-4 underline underline-offset-4" style={{ color: LINK }}>{en ? 'Back to today’s conditions' : 'Volver a las condiciones de hoy'}</button>}
          <p className="mb-4" style={{ fontFamily: SERIF, fontSize: '1.5rem', lineHeight: 1.3 }}>
            {Math.abs(move) < 0.125
              ? (en ? <>The rate would stay close to <b>{n(path[4])}%</b> in a year.</> : <>En un año la tasa seguiría cerca de <b>{n(path[4])}%</b>.</>)
              : (en ? <>In a year the rate would {move > 0 ? 'rise' : 'fall'} to <b style={{ color: TERRA }}>{n(path[4])}%</b> and in two it would be at <b>{n(path[8])}%</b>.</> : <>En un año la tasa {move > 0 ? 'subiría' : 'bajaría'} a <b style={{ color: TERRA }}>{n(path[4])}%</b> y en dos estaría en <b>{n(path[8])}%</b>.</>)}
          </p>
          <svg viewBox={`0 0 ${W} ${HH}`} className="w-full h-auto select-none" style={{ touchAction: 'pan-y' }} role="img" aria-label={en ? 'BCRP rate since 2004, the rate the rule gives and your path' : 'Tasa del BCRP desde 2004, la que da la regla y tu camino'}
            onPointerLeave={() => setHover(null)} onPointerMove={e => { const b = e.currentTarget.getBoundingClientRect(); const i = Math.round((((e.clientX - b.left) / b.width) * W - L) / (W - L - RR) * total); setHover(i >= 0 && i < H.length ? i : null); }}>
            {[0, 2, 4, 6, 8, 10].map(v => <g key={v}><line x1={L} x2={W - RR} y1={sy(v)} y2={sy(v)} stroke={INK} strokeOpacity={v ? 0.09 : 0.4} /><text x={L - 7} y={sy(v) + 4} fontSize="13" textAnchor="end" fill={SOFT}>{v}%</text></g>)}
            {H.map((x, i) => x.q.endsWith('Q1') && Number(x.q.slice(0, 4)) % (small ? 8 : 4) === 0 && <text key={x.q} x={sx(i)} y={HH - 10} fontSize="13" textAnchor="middle" fill={SOFT}>{x.q.slice(0, 4)}</text>)}
            <rect x={sx(H.length - 1)} y={T} width={sx(total) - sx(H.length - 1)} height={HH - T - B} fill={TERRA} opacity="0.07" />
            <path d={draw(H.map(x => x.rule))} fill="none" stroke={TEAL} strokeWidth="2" strokeOpacity="0.75" />
            <path d={draw([...H.map(x => x.rate), now.rate])} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d={draw(path, H.length)} fill="none" stroke={TERRA} strokeWidth="4" strokeLinecap="round" />
            <circle cx={sx(total)} cy={sy(path[8])} r="6" fill={TERRA} stroke={BG} strokeWidth="2" />
            <text x={sx(total) + (small ? 8 : 11)} y={sy(path[8]) + 5} fontSize={small ? 14 : 16} fontWeight="700" fill={INK}>{n(path[8], 1)}%</text>
            {h && hover != null && <><line x1={sx(hover)} x2={sx(hover)} y1={T} y2={HH - B} stroke={INK} strokeOpacity="0.3" /><circle cx={sx(hover)} cy={sy(h.rate)} r="5" fill={INK} stroke={BG} strokeWidth="2" /><circle cx={sx(hover)} cy={sy(h.rule)} r="5" fill={TEAL} stroke={BG} strokeWidth="2" /></>}
            <text x={L + 6} y={T + 8} fontSize="13" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
          </svg>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] mt-1" style={{ color: SOFT }}>
            <span className="flex items-center gap-1.5"><span className="inline-block w-5 h-[3px]" style={{ background: INK }} />{en ? 'BCRP rate' : 'Tasa del BCRP'}{h ? `: ${n(h.rate)}%` : ''}</span>
            <span className="flex items-center gap-1.5"><span className="inline-block w-5 h-[2px]" style={{ background: TEAL }} />{en ? 'What its usual behaviour implied' : 'Lo que indicaba su comportamiento habitual'}{h ? `: ${n(h.rule)}%` : ''}</span>
            <span className="flex items-center gap-1.5"><span className="inline-block w-5 h-[4px]" style={{ background: TERRA }} />{en ? 'Its usual response, two years' : 'Su respuesta habitual, dos años'}</span>
            {h && <span style={{ color: INK }}>{qname(h.q)}</span>}
          </div>
          <p className="text-[14px] mt-5 max-w-3xl" style={{ color: SOFT, lineHeight: 1.55 }}>
            {en
              ? `Quarterly averages. Qhawarina estimated how the BCRP has responded to expected inflation and to the economy with BCRP data from ${data.sample[0].slice(0, 4)} to ${data.sample[1].slice(0, 4)}. The green line starts each quarter from the rate of the quarter before, and its typical error is ${n(data.fit.rmse)} points. The distance of the economy from normal is an estimate that changes as new GDP data arrive. This is how the BCRP has acted, not a forecast of its next decision.`
              : `Promedios por trimestre. Qhawarina estimó cómo ha respondido el BCRP a la inflación esperada y a la economía con datos del BCRP de ${data.sample[0].slice(0, 4)} a ${data.sample[1].slice(0, 4)}. La línea verde parte, en cada trimestre, de la tasa del trimestre anterior, y su error típico es de ${n(data.fit.rmse)} puntos. Cuánto se aleja la economía de lo normal es una estimación que cambia cuando llegan nuevos datos del PBI. Muestra cómo ha actuado el BCRP, no pronostica su próxima decisión.`}
          </p>
        </section>

        <BcrpImpulse data={irf} en={en} />
        <p className="text-[15px] mt-8"><Link href="/simuladores/salario-minimo" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Minimum wage simulator' : 'Simulador del salario mínimo'}</Link>{' · '}<Link href="/estadisticas/tasas" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Interest rates today' : 'Las tasas de interés hoy'}</Link></p>
      </div>
    </div>
  );
}
