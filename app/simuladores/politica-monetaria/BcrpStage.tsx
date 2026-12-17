'use client';

/* A whole period, eight quarters in a row: the reader sets the rate of each quarter with the expected inflation and the
   state of the economy of that moment, and sees at once what the BCRP did; at the end, how far apart both were. The conditions are the ones that really
   happened: they do not react to the reader's rate, because the data do not say by how much they would. */
import { useEffect, useState } from 'react';
import { num } from '../../lib/fmt';

const INK = '#2D3142', SOFT = '#5F605B', BODY = '#3A3D4A', TERRA = '#C65D3E', RULE = '#E4DED5', BG = '#FFFFFF';
const SERIF = 'var(--font-serif, Georgia, serif)';
interface Quarter { q: string; rate: number; exp: number; gap: number }
const LEN = 8;
const STAGES = [
  { from: '2021Q3', es: '2021 a 2023, la inflación se dispara', en: '2021 to 2023, inflation takes off' },
  { from: '2008Q2', es: '2008 a 2010, la crisis mundial', en: '2008 to 2010, the global crisis' },
  { from: '2023Q3', es: '2023 a 2025, la inflación cede', en: '2023 to 2025, inflation eases' },
];

export default function BcrpStage({ history, en }: { history: Quarter[]; en: boolean }) {
  const n = (v: number, d = 2) => num(en, Math.abs(v), d);
  const [st, setSt] = useState(0);
  const i0 = history.findIndex(h => h.q === STAGES[st].from);
  const qs = history.slice(i0, i0 + LEN), start = Math.round(history[i0 - 1].rate * 4) / 4;
  const [mine, setMine] = useState<number[]>([]);
  const [val, setVal] = useState<number | null>(null);
  const [shown, setShown] = useState(false);                  // the decision of this quarter is made and the BCRP's is on screen
  const k = shown ? mine.length - 1 : mine.length, over = !shown && mine.length >= qs.length, cur = qs[Math.min(k, qs.length - 1)];
  const prev = k ? mine[k - 1] : start, now = val ?? prev;
  const reset = (s: number) => { setSt(s); setMine([]); setVal(null); setShown(false); };
  const step = (d: number) => setVal(Math.min(9, Math.max(0, now + d)));
  const qname = (q: string) => en ? `Q${q[5]} ${q.slice(0, 4)}` : `trimestre ${q[5]} de ${q.slice(0, 4)}`;
  const gaps = mine.map((v, i) => v - qs[i].rate), miss = over ? gaps.reduce((a, b) => a + Math.abs(b), 0) / qs.length : 0;
  const lean = over ? gaps.reduce((a, b) => a + b, 0) / qs.length : 0;
  const still = qs.reduce((a, q) => a + Math.abs(start - q.rate), 0) / qs.length;     // leaving the first rate untouched
  const close = gaps.filter(g => Math.abs(g) <= 0.5).length;
  const pathOf = (a: number[]) => [start, ...a];

  const [small, setSmall] = useState(false);                 // narrower canvas on phones, so the chart text keeps its size
  useEffect(() => { const q = window.matchMedia('(max-width: 640px)'), f = () => setSmall(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  const W = small ? 380 : 620, H = 260, L = 38, R = 54, T = 14, B = 32;
  const top = Math.max(9, ...mine, ...qs.map(q => q.rate)) + 0.5;
  const sx = (i: number) => L + (i / LEN) * (W - L - R), sy = (v: number) => T + (1 - v / top) * (H - T - B);
  const line = (a: number[]) => a.map((v, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join('');
  const live = over || shown ? pathOf(mine) : [...pathOf(mine), now];
  const bank = pathOf(qs.slice(0, mine.length).map(q => q.rate));
  let ya = sy(mine[k - 1] ?? now), yb = sy(qs[qs.length - 1].rate);          // end labels kept apart when both lines finish together
  if (over && Math.abs(ya - yb) < 17) { const m = (ya + yb) / 2; if (ya <= yb) { ya = m - 9; yb = m + 9; } else { ya = m + 9; yb = m - 9; } }

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-6">
        {STAGES.map((s, i) => <button key={s.from} onClick={() => reset(i)} aria-pressed={i === st} className="text-[14px] px-3 py-1.5 rounded-full text-left"
          style={{ background: i === st ? TERRA : 'white', color: i === st ? 'white' : INK, border: `1px solid ${i === st ? TERRA : RULE}`, fontWeight: i === st ? 700 : 400 }}>{en ? s.en : s.es}</button>)}
      </div>
      <p className="text-[14px] mb-2" style={{ color: SOFT }}>{over ? (en ? 'Period completed' : 'Etapa completada') : en ? `Decision ${k + 1} of ${qs.length}` : `Decisión ${k + 1} de ${qs.length}`}</p>
      <div className="flex gap-1.5 mb-5" aria-hidden="true">{qs.map((q, i) => <span key={q.q} className="h-1.5 flex-1 rounded-full" style={{ background: i < k ? TERRA : i === k ? INK : RULE }} />)}</div>
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr),minmax(0,1.25fr)] gap-8 items-start">
        <div aria-live="polite">
          {!over ? <>
            <p className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.6rem', lineHeight: 1.2 }}>{en ? `It is ${qname(cur.q)}` : `Es el ${qname(cur.q)}`}</p>
            <div className="grid grid-cols-2 gap-5 my-4">
              <div className="pt-2" style={{ borderTop: `2px solid ${INK}` }}><p className="text-[14px]" style={{ color: SOFT }}>{en ? 'Expected inflation' : 'Inflación esperada'}</p><p style={{ fontFamily: SERIF, fontSize: '1.8rem', lineHeight: 1.2 }}>{n(cur.exp, 1)}%</p><p className="text-[14px]" style={{ color: BODY }}>{en ? 'the target is 2%' : 'la meta es 2%'}</p></div>
              <div className="pt-2" style={{ borderTop: `2px solid ${INK}` }}><p className="text-[14px]" style={{ color: SOFT }}>{en ? 'The economy' : 'La economía'}</p><p style={{ fontFamily: SERIF, fontSize: '1.8rem', lineHeight: 1.2 }}>{cur.gap >= 0 ? '+' : '−'}{n(cur.gap, 1)}%</p><p className="text-[14px]" style={{ color: BODY }}>{Math.abs(cur.gap) < 0.5 ? (en ? 'close to normal' : 'cerca de lo normal') : cur.gap > 0 ? (en ? 'above normal' : 'sobre lo normal') : (en ? 'below normal' : 'bajo lo normal')}</p></div>
            </div>
            {!shown ? <>
              <div className="flex items-center gap-4 mb-1">
                <button onClick={() => step(-0.25)} aria-label={en ? 'Lower it a quarter point' : 'Bajar un cuarto de punto'} className="w-11 h-11 rounded-full text-[22px] leading-none" style={{ border: `1.5px solid ${INK}` }}>−</button>
                <span className="text-center" style={{ fontFamily: SERIF, fontSize: '2.8rem', lineHeight: 1, color: TERRA, minWidth: 150 }}>{n(now)}%</span>
                <button onClick={() => step(0.25)} aria-label={en ? 'Raise it a quarter point' : 'Subir un cuarto de punto'} className="w-11 h-11 rounded-full text-[22px] leading-none" style={{ border: `1.5px solid ${INK}` }}>+</button>
              </div>
              <p className="text-[14px] mb-2" style={{ color: SOFT }}>{now === prev ? (en ? `You keep it at ${n(prev)}%` : `La mantienes en ${n(prev)}%`) : now > prev ? (en ? `You raise it from ${n(prev)}%` : `La subes desde ${n(prev)}%`) : (en ? `You cut it from ${n(prev)}%` : `La bajas desde ${n(prev)}%`)}</p>
              <input type="range" min={0} max={9} step={0.25} value={now} onChange={e => setVal(Number(e.target.value))} aria-label={en ? 'Your interest rate' : 'Tu tasa de interés'} className="w-full" style={{ accentColor: TERRA, height: 28 }} />
              <button onClick={() => { setMine([...mine, now]); setShown(true); }} className="mt-4 text-[16px] px-6 py-2.5 rounded-full font-semibold" style={{ background: TERRA, color: 'white' }}>{en ? 'Set the rate' : 'Fijar la tasa'}</button>
            </> : <>
              <div className="flex gap-8 mb-3">
                <p><span className="text-[14px] block" style={{ color: SOFT }}>{en ? 'You' : 'Tú'}</span><span style={{ fontFamily: SERIF, fontSize: '2.4rem', lineHeight: 1.1, color: TERRA }}>{n(mine[k])}%</span></p>
                <p><span className="text-[14px] block" style={{ color: SOFT }}>BCRP</span><span style={{ fontFamily: SERIF, fontSize: '2.4rem', lineHeight: 1.1 }}>{n(cur.rate)}%</span></p>
              </div>
              <p className="text-[16px] mb-4" style={{ color: BODY }}>{Math.abs(mine[k] - cur.rate) <= 0.25 ? (en ? 'You chose almost the same rate as the BCRP.' : 'Elegiste casi la misma tasa que el BCRP.') : mine[k] > cur.rate ? (en ? `You chose a rate ${n(mine[k] - cur.rate)} points higher.` : `Elegiste una tasa ${n(mine[k] - cur.rate)} puntos más alta.`) : (en ? `You chose a rate ${n(mine[k] - cur.rate)} points lower.` : `Elegiste una tasa ${n(mine[k] - cur.rate)} puntos más baja.`)}</p>
              <button onClick={() => { setShown(false); setVal(null); }} className="text-[16px] px-6 py-2.5 rounded-full font-semibold" style={{ background: INK, color: 'white' }}>{k === qs.length - 1 ? (en ? 'See the result' : 'Ver el resultado') : (en ? 'Next quarter' : 'Siguiente trimestre')}</button>
            </>}
          </> : <>
            <p className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.6rem', lineHeight: 1.2 }}>{en ? `You were ${n(miss)} points away from the BCRP on average` : `Estuviste en promedio a ${n(miss)} puntos del BCRP`}</p>
            <p className="text-[16px] mb-5" style={{ color: BODY, lineHeight: 1.6 }}>
              {en ? <>In {close} of the {qs.length} quarters your rate was within half a point of the Bank’s. {Math.abs(lean) < 0.15 ? 'Overall you were neither tougher nor softer.' : lean > 0 ? 'Overall you chose higher rates.' : 'Overall you chose lower rates.'} Leaving the rate at {n(start)}% the whole time, the distance would have been {n(still)} points.</>
                  : <>En {close} de los {qs.length} trimestres tu tasa estuvo a medio punto o menos de la del Banco. {Math.abs(lean) < 0.15 ? 'En conjunto tus tasas no fueron ni más altas ni más bajas.' : lean > 0 ? 'En conjunto elegiste tasas más altas.' : 'En conjunto elegiste tasas más bajas.'} Dejando la tasa en {n(start)}% todo el tiempo, la distancia habría sido de {n(still)} puntos.</>}
            </p>
            <div className="flex flex-wrap gap-3">
              <button onClick={() => reset(st)} className="text-[16px] px-6 py-2.5 rounded-full font-semibold" style={{ background: TERRA, color: 'white' }}>{en ? 'Play again' : 'Jugar otra vez'}</button>
              <button onClick={() => reset((st + 1) % STAGES.length)} className="text-[16px] px-6 py-2.5 rounded-full font-semibold" style={{ background: 'white', color: INK, border: `1px solid ${INK}` }}>{en ? 'Another period' : 'Otra etapa'}</button>
            </div>
          </>}
        </div>
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={en ? 'Your rate and the one of the BCRP' : 'Tu tasa y la del BCRP'}>
            {[0, 2, 4, 6, 8].map(v => <g key={v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke={INK} strokeOpacity={v ? 0.1 : 0.4} /><text x={L - 7} y={sy(v) + 5} fontSize="14" textAnchor="end" fill={SOFT}>{v}%</text></g>)}
            {qs.map((q, i) => (small ? i % 4 === 3 : i % 2 === 1) && <text key={q.q} x={sx(i + 1)} y={H - 9} fontSize="14" textAnchor="middle" fill={SOFT}>{en ? `Q${q.q[5]} ${q.q.slice(2, 4)}` : `T${q.q[5]} ${q.q.slice(0, 4)}`}</text>)}
            {bank.length > 1 && <path d={line(bank)} fill="none" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />}
            <path d={line(live)} fill="none" stroke={TERRA} strokeWidth="3.5" strokeLinejoin="round" />
            {live.slice(1).map((v, i) => <circle key={i} cx={sx(i + 1)} cy={sy(v)} r="5" fill={TERRA} stroke={BG} strokeWidth="2" />)}
            {qs.slice(0, mine.length).map((q, i) => <circle key={q.q} cx={sx(i + 1)} cy={sy(q.rate)} r="5" fill={INK} stroke={BG} strokeWidth="2" />)}
            {over && <><text x={sx(LEN) + 10} y={ya + 5} fontSize="15" fontWeight="700" fill={TERRA}>{en ? 'You' : 'Tú'}</text><text x={sx(LEN) + 10} y={yb + 5} fontSize="15" fontWeight="700" fill={INK}>BCRP</text></>}
          </svg>
          {!over && <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-[14px]" style={{ color: BODY }}>
            <span className="flex items-center gap-2"><span className="inline-block w-5 h-[3px]" style={{ background: TERRA }} />{en ? 'Your rate' : 'Tu tasa'}</span>
            <span className="flex items-center gap-2"><span className="inline-block w-5 h-[3px]" style={{ background: INK }} />{en ? 'The BCRP, once you decide' : 'La del BCRP, cuando ya decidiste'}</span>
          </div>}
          <p className="text-[13px] mt-2" style={{ color: SOFT, lineHeight: 1.5 }}>
            {en ? 'The economy follows its real history whatever you decide. The BCRP’s rate is the average of the quarter, and the state of the economy is measured with today’s data, which the Bank did not have at the time.'
                : 'La economía sigue su historia real, decidas lo que decidas. La tasa del BCRP es el promedio del trimestre, y el estado de la economía se mide con los datos de hoy, que el Banco no tenía en ese momento.'}</p>
        </div>
      </div>
    </div>
  );
}
