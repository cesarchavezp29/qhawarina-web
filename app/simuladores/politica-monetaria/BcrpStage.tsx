'use client';

/* A whole period, eight quarters in a row: the reader sets the rate of each quarter with the expected inflation and the
   state of the economy of that moment, and at the end both lines are drawn. The conditions are the ones that really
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
  const k = mine.length, over = k >= qs.length, cur = qs[Math.min(k, qs.length - 1)];
  const prev = k ? mine[k - 1] : start, now = val ?? prev;
  const reset = (s: number) => { setSt(s); setMine([]); setVal(null); };
  const economy = (g: number) => Math.abs(g) < 0.5 ? (en ? 'close to normal' : 'cerca de lo normal')
    : g > 0 ? (en ? `${n(g, 1)}% above normal` : `${n(g, 1)}% sobre lo normal`) : (en ? `${n(g, 1)}% below normal` : `${n(g, 1)}% bajo lo normal`);
  const qname = (q: string) => en ? `Q${q[5]} ${q.slice(0, 4)}` : `trimestre ${q[5]} de ${q.slice(0, 4)}`;
  const gaps = mine.map((v, i) => v - qs[i].rate), miss = over ? gaps.reduce((a, b) => a + Math.abs(b), 0) / qs.length : 0;
  const lean = over ? gaps.reduce((a, b) => a + b, 0) / qs.length : 0;
  const close = gaps.filter(g => Math.abs(g) <= 0.5).length;
  const pathOf = (a: number[]) => [start, ...a];

  const [small, setSmall] = useState(false);                 // narrower canvas on phones, so the chart text keeps its size
  useEffect(() => { const q = window.matchMedia('(max-width: 640px)'), f = () => setSmall(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  const W = small ? 380 : 620, H = 260, L = 38, R = 54, T = 14, B = 32;
  const top = Math.max(9, ...mine, ...(over ? qs.map(q => q.rate) : [])) + 0.5;
  const sx = (i: number) => L + (i / LEN) * (W - L - R), sy = (v: number) => T + (1 - v / top) * (H - T - B);
  const line = (a: number[]) => a.map((v, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join('');
  const live = over ? pathOf(mine) : [...pathOf(mine), now];
  const bank = pathOf(qs.map(q => q.rate));
  let ya = sy(mine[k - 1] ?? now), yb = sy(qs[qs.length - 1].rate);          // end labels kept apart when both lines finish together
  if (over && Math.abs(ya - yb) < 17) { const m = (ya + yb) / 2; if (ya <= yb) { ya = m - 9; yb = m + 9; } else { ya = m + 9; yb = m - 9; } }

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-6">
        {STAGES.map((s, i) => <button key={s.from} onClick={() => reset(i)} aria-pressed={i === st} className="text-[14px] px-3 py-1.5 rounded-full text-left"
          style={{ background: i === st ? TERRA : 'white', color: i === st ? 'white' : INK, border: `1px solid ${i === st ? TERRA : RULE}`, fontWeight: i === st ? 700 : 400 }}>{en ? s.en : s.es}</button>)}
      </div>
      <div className="flex gap-1.5 mb-4" aria-hidden="true">{qs.map((q, i) => <span key={q.q} className="h-1.5 flex-1 rounded-full" style={{ background: i < k ? TERRA : i === k ? INK : RULE }} />)}</div>
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr),minmax(0,1.25fr)] gap-8 items-start">
        <div aria-live="polite">
          {!over ? <>
            <p className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.6rem', lineHeight: 1.2 }}>{en ? `It is ${qname(cur.q)}` : `Es el ${qname(cur.q)}`}</p>
            <p className="text-[16px] mb-5" style={{ color: BODY, lineHeight: 1.6 }}>
              {en ? <>People expect <b>{n(cur.exp, 1)}%</b> inflation over the next 12 months and the economy produces <b>{economy(cur.gap)}</b>. Your rate comes from <b>{n(prev)}%</b>.</>
                  : <>Se espera una inflación de <b>{n(cur.exp, 1)}%</b> en los próximos 12 meses y la economía produce <b>{economy(cur.gap)}</b>. Tu tasa viene de <b>{n(prev)}%</b>.</>}
            </p>
            <p className="mb-2"><span style={{ fontFamily: SERIF, fontSize: '3rem', lineHeight: 1, color: TERRA }}>{n(now)}%</span></p>
            <input type="range" min={0} max={9} step={0.25} value={now} onChange={e => setVal(Number(e.target.value))} aria-label={en ? 'Your interest rate' : 'Tu tasa de interés'} className="w-full" style={{ accentColor: TERRA, height: 28 }} />
            <button onClick={() => { setMine([...mine, now]); setVal(null); }} className="mt-4 text-[16px] px-6 py-2.5 rounded-full font-semibold" style={{ background: TERRA, color: 'white' }}>
              {k === qs.length - 1 ? (en ? 'See the result' : 'Ver el resultado') : (en ? 'Set it and go on' : 'Fijar y seguir')}</button>
          </> : <>
            <p className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.6rem', lineHeight: 1.2 }}>{en ? `You were ${n(miss)} points away from the BCRP on average` : `Estuviste en promedio a ${n(miss)} puntos del BCRP`}</p>
            <p className="text-[16px] mb-5" style={{ color: BODY, lineHeight: 1.6 }}>
              {en ? <>In {close} of the {qs.length} quarters your rate was within half a point of the Bank’s. {Math.abs(lean) < 0.15 ? 'Overall you were neither tougher nor softer.' : lean > 0 ? 'Overall you were tougher, with a higher rate.' : 'Overall you were softer, with a lower rate.'}</>
                  : <>En {close} de los {qs.length} trimestres tu tasa estuvo a medio punto o menos de la del Banco. {Math.abs(lean) < 0.15 ? 'En conjunto no fuiste ni más duro ni más suave.' : lean > 0 ? 'En conjunto fuiste más duro, con una tasa más alta.' : 'En conjunto fuiste más suave, con una tasa más baja.'}</>}
            </p>
            <div className="flex flex-wrap gap-3">
              <button onClick={() => reset(st)} className="text-[16px] px-6 py-2.5 rounded-full font-semibold" style={{ background: TERRA, color: 'white' }}>{en ? 'Play again' : 'Jugar otra vez'}</button>
              <button onClick={() => reset((st + 1) % STAGES.length)} className="text-[16px] px-6 py-2.5 rounded-full font-semibold" style={{ background: 'white', color: INK, border: `1px solid ${INK}` }}>{en ? 'Another period' : 'Otra etapa'}</button>
            </div>
          </>}
        </div>
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={en ? 'Your rate and, at the end, the one of the BCRP' : 'Tu tasa y, al final, la del BCRP'}>
            {[0, 2, 4, 6, 8].map(v => <g key={v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke={INK} strokeOpacity={v ? 0.1 : 0.4} /><text x={L - 7} y={sy(v) + 5} fontSize="14" textAnchor="end" fill={SOFT}>{v}%</text></g>)}
            {qs.map((q, i) => (small ? i % 4 === 3 : i % 2 === 1) && <text key={q.q} x={sx(i + 1)} y={H - 9} fontSize="14" textAnchor="middle" fill={SOFT}>{en ? `Q${q.q[5]} ${q.q.slice(2, 4)}` : `T${q.q[5]} ${q.q.slice(0, 4)}`}</text>)}
            {over && <path d={line(bank)} fill="none" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />}
            <path d={line(live)} fill="none" stroke={TERRA} strokeWidth="3.5" strokeLinejoin="round" />
            {live.slice(1).map((v, i) => <circle key={i} cx={sx(i + 1)} cy={sy(v)} r="5" fill={TERRA} stroke={BG} strokeWidth="2" />)}
            {over && qs.map((q, i) => <circle key={q.q} cx={sx(i + 1)} cy={sy(q.rate)} r="5" fill={INK} stroke={BG} strokeWidth="2" />)}
            {over && <><text x={sx(LEN) + 10} y={ya + 5} fontSize="15" fontWeight="700" fill={TERRA}>{en ? 'You' : 'Tú'}</text><text x={sx(LEN) + 10} y={yb + 5} fontSize="15" fontWeight="700" fill={INK}>BCRP</text></>}
          </svg>
          <p className="text-[13px] mt-2" style={{ color: SOFT, lineHeight: 1.5 }}>
            {en ? 'The conditions of each quarter are the ones that really happened and do not change with your rate. The BCRP’s rate is the average of the quarter.'
                : 'Las condiciones de cada trimestre son las que ocurrieron de verdad y no cambian con tu tasa. La tasa del BCRP es el promedio del trimestre.'}</p>
        </div>
      </div>
    </div>
  );
}
