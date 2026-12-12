'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../components/home/HomeLive';
import { num } from '../../lib/fmt';

interface Day { date: string; fx: number | null; reference_rate: number | null; bond_sol_10y: number | null; bond_usd_10y: number | null; bvl: number | null }
interface Month { month: string; spot_net_purchases: number | null; swaps_net: number | null }
interface Data { latest: { date: string }; daily_series: Day[]; monthly_series: Month[] }
type Tab = 'dolar' | 'banco' | 'tasas' | 'bolsa';
type Rate = 'reference_rate' | 'bond_sol_10y' | 'bond_usd_10y';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TABS: { key: Tab; es: string; en: string }[] = [
  { key: 'dolar', es: 'El dólar', en: 'The dollar' },
  { key: 'banco', es: 'Compras del Banco Central', en: 'Central Bank purchases' },
  { key: 'tasas', es: 'Tasas y bonos', en: 'Rates and bonds' },
  { key: 'bolsa', es: 'Bolsa de Lima', en: 'Lima stock exchange' },
];
const RATES: { key: Rate; es: string; en: string; whatEs: string; whatEn: string }[] = [
  { key: 'reference_rate', es: 'Tasa del Banco Central', en: 'Central Bank rate', whatEs: 'La tasa que fija el Banco Central. Cuando baja, los créditos tienden a abaratarse.', whatEn: 'The rate set by the Central Bank. When it falls, credit tends to get cheaper.' },
  { key: 'bond_sol_10y', es: 'Bono del Estado a 10 años, en soles', en: '10-year government bond, in soles', whatEs: 'Lo que el Estado paga al año por endeudarse a diez años en soles. Sube cuando los inversionistas ven más riesgo.', whatEn: 'What the government pays per year to borrow for ten years in soles. It rises when investors see more risk.' },
  { key: 'bond_usd_10y', es: 'Bono del Estado a 10 años, en dólares', en: '10-year government bond, in dollars', whatEs: 'Lo que el Estado paga al año por endeudarse a diez años en dólares.', whatEn: 'What the government pays per year to borrow for ten years in dollars.' },
];

export default function MercadosView({ data, en }: { data: Data; en: boolean }) {
  const [tab, setTab] = useState<Tab>('dolar');
  const [rate, setRate] = useState<Rate>('reference_rate');
  const [hi, setHi] = useState<number | null>(null);
  /* Each compartment has its own address (#dolar, #banco, #tasas, #bolsa) so that it can be linked. */
  useEffect(() => {
    const read = () => { const h = window.location.hash.slice(1) as Tab; if (TABS.some(t => t.key === h)) setTab(h); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const go = (t: Tab) => { setTab(t); window.history.replaceState(null, '', `#${t}`); };

  const days = data.daily_series;
  const series = (k: keyof Day) => days.filter(d => d[k] != null).map(d => ({ d: d.date, v: d[k] as number }));
  const fx = useMemo(() => series('fx'), [days]);
  const bvl = useMemo(() => series('bvl'), [days]);
  const rates = useMemo(() => series(rate), [days, rate]);
  const ago = (pts: { d: string; v: number }[]) => {            // the value one year before the latest one
    const last = pts[pts.length - 1];
    const cut = `${Number(last.d.slice(0, 4)) - 1}${last.d.slice(4)}`;
    return [...pts].reverse().find(p => p.d <= cut) ?? pts[0];
  };
  const month = (m: string) => `${(en ? MON : MES)[Number(m.slice(5, 7)) - 1]}${en ? ' ' : ' de '}${m.slice(0, 4)}`;
  const day = (d: string) => en ? `${MON[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}, ${d.slice(0, 4)}` : `${Number(d.slice(8, 10))} de ${MES[Number(d.slice(5, 7)) - 1]} de ${d.slice(0, 4)}`;
  const pct = (a: number, b: number) => ((a / b) - 1) * 100;
  const moved = (p: number, up: [string, string], down: [string, string]) => `${p >= 0 ? (en ? up[1] : up[0]) : (en ? down[1] : down[0])} ${num(en, Math.abs(p), 1)}%`;

  const fxL = fx[fx.length - 1], fxA = ago(fx), fxP = pct(fxL.v, fxA.v);
  const bvL = bvl[bvl.length - 1], bvA = ago(bvl), bvP = pct(bvL.v, bvA.v);
  const rL = rates[rates.length - 1], rA = ago(rates);
  const rDef = RATES.find(r => r.key === rate)!;
  const buys = data.monthly_series.map(m => ({ m: m.month, v: m.spot_net_purchases ?? 0 }));
  const lastBuy = [...buys].reverse().find(b => b.v !== 0);
  const yr = data.latest.date.slice(0, 4);
  const yearSum = buys.filter(b => b.m.startsWith(yr)).reduce((s, b) => s + b.v, 0);
  const swaps = data.monthly_series.some(m => (m.swaps_net ?? 0) !== 0);
  const big = Math.max(...buys.map(b => Math.abs(b.v)), 1);
  const W = 820, H = 300, L = 8, R = 70, T = 26, B = 30, bw = (W - L - R) / buys.length;
  const y0 = T + (H - T - B) / 2, sc = (H - T - B) / 2 / big;
  const usd = (v: number) => `US$ ${num(en, Math.abs(v), 0)} ${en ? 'million' : 'millones'}`;
  const cur = hi != null ? buys[hi] : null;
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });
  const SPANS: [number, string][] = [[66, en ? '3 months' : '3 meses'], [250, en ? '1 year' : '1 año'], [0, en ? '2 years' : '2 años']];

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Dollar and financial markets' : 'Dólar y mercados financieros'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? `The dollar is at S/ ${num(en, fxL.v, 3)}` : `El dólar está en S/ ${num(en, fxL.v, 3)}`}
        </h1>
        <p className="text-[17px] max-w-3xl mb-7" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en
            ? `A year ago it cost S/ ${num(en, fxA.v, 3)}: it ${moved(fxP, ['', 'rose'], ['', 'fell'])}. Bank-to-bank rate, ${day(fxL.d)}.`
            : `Hace un año costaba S/ ${num(en, fxA.v, 3)}: ${moved(fxP, ['subió', ''], ['bajó', ''])}. Tipo de cambio entre bancos, ${day(fxL.d)}.`}
        </p>

        <div className="flex flex-wrap gap-2 mb-8" role="tablist">
          {TABS.map(t => <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => go(t.key)} className="text-[15px] px-4 py-2 rounded-full" style={chip(tab === t.key)}>{en ? t.en : t.es}</button>)}
        </div>

        {tab === 'dolar' && (
          <section>
            <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'Soles per dollar, day by day' : 'Soles por dólar, día a día'}</h2>
            <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{en ? 'When the line goes up, the dollar costs more soles.' : 'Cuando la línea sube, el dólar cuesta más soles.'}</p>
            <LiveChart id="fx" points={fx} en={en} dec={3} pre="S/ " height={330} color={INK} spans={SPANS} />
          </section>
        )}

        {tab === 'banco' && (
          <section>
            <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>
              {lastBuy
                ? (en ? `Last time: ${month(lastBuy.m)}, it ${lastBuy.v > 0 ? 'bought' : 'sold'} ${usd(lastBuy.v)}` : `La última vez: ${month(lastBuy.m)}, ${lastBuy.v > 0 ? 'compró' : 'vendió'} ${usd(lastBuy.v)}`)
                : (en ? 'Dollars bought and sold by the Central Bank' : 'Dólares que compra y vende el Banco Central')}
            </h2>
            <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en
                ? `The Central Bank buys dollars when the sol strengthens too fast and sells them when it weakens too fast. In ${yr} it has ${yearSum >= 0 ? 'bought' : 'sold'} ${usd(yearSum)} in net terms.`
                : `El Banco Central compra dólares cuando el sol se fortalece muy rápido y los vende cuando se debilita muy rápido. En ${yr} lleva ${yearSum >= 0 ? 'compras' : 'ventas'} netas por ${usd(yearSum)}.`}
              {!swaps && (en ? ' The Bank’s series shows no currency swaps in this period.' : ' La serie del Banco no registra swaps cambiarios en este periodo.')}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mb-1 text-[14px]">
              <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: TERRA }} />{en ? 'Bought dollars' : 'Compró dólares'}</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: TEAL }} />{en ? 'Sold dollars' : 'Vendió dólares'}</span>
              <span style={{ color: SOFT, minHeight: 21 }}>{cur ? <><b style={{ color: INK }}>{month(cur.m)}</b>: {cur.v === 0 ? (en ? 'no operations' : 'sin operaciones') : `${cur.v > 0 ? (en ? 'bought' : 'compró') : (en ? 'sold' : 'vendió')} ${usd(cur.v)}`}</> : (en ? 'Move over a month' : 'Pasa por un mes')}</span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" style={{ maxWidth: W }} role="img" aria-label={en ? 'Net dollar purchases by the Central Bank, by month' : 'Compras netas de dólares del Banco Central, por mes'}
              onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.floor((((e.clientX - r.left) / r.width) * W - L) / bw); setHi(i >= 0 && i < buys.length ? i : null); }} onMouseLeave={() => setHi(null)}>
              <text x={L} y={16} fontSize="12.5" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
              <line x1={L} x2={W - R} y1={y0} y2={y0} stroke={INK} strokeOpacity="0.45" />
              {[big, -big].map(g => <text key={g} x={W - R + 8} y={y0 - g * sc + 4} fontSize="12" fill={SOFT}>{g > 0 ? '+' : '−'}{num(en, big, 0)}</text>)}
              <text x={W - R + 8} y={y0 + 4} fontSize="12" fill={SOFT}>0</text>
              {buys.map((b, i) => b.v !== 0 && <rect key={b.m} x={L + i * bw + 0.5} width={Math.max(bw - 1.5, 1)} y={b.v > 0 ? y0 - b.v * sc : y0} height={Math.max(Math.abs(b.v) * sc, 1.5)} fill={b.v > 0 ? TERRA : TEAL} opacity={hi == null || hi === i ? 1 : 0.45} />)}
              {hi != null && <rect x={L + hi * bw} width={bw} y={T} height={H - T - B} fill={INK} opacity="0.06" />}
              {buys.map((b, i) => b.m.endsWith('-01') && <text key={`y${b.m}`} x={L + i * bw} y={H - 8} fontSize="12.5" fill={SOFT}>{b.m.slice(0, 4)}</text>)}
            </svg>
            <p className="text-[13px] mt-1" style={{ color: SOFT }}>{en ? 'Millions of dollars per month, net. Up: purchases. Down: sales.' : 'Millones de dólares por mes, neto. Hacia arriba: compras. Hacia abajo: ventas.'}</p>
          </section>
        )}

        {tab === 'tasas' && (
          <section>
            <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? rDef.en : rDef.es}: {num(en, rL.v, 2)}%</h2>
            <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en ? rDef.whatEn : rDef.whatEs} {en ? `A year ago: ${num(en, rA.v, 2)}%.` : `Hace un año: ${num(en, rA.v, 2)}%.`}
            </p>
            <div className="flex flex-wrap gap-2 mb-4">
              {RATES.map(r => <button key={r.key} onClick={() => setRate(r.key)} aria-pressed={rate === r.key} className="text-[14px] px-3 py-1.5 rounded-full" style={chip(rate === r.key)}>{en ? r.en : r.es}</button>)}
            </div>
            <LiveChart id={`rate-${rate}`} points={rates} en={en} dec={2} suf="%" height={330} color={INK} spans={SPANS} />
          </section>
        )}

        {tab === 'bolsa' && (
          <section>
            <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>
              {en ? `The Lima exchange ${moved(bvP, ['', 'rose'], ['', 'fell'])} in a year` : `La Bolsa de Lima ${moved(bvP, ['subió', ''], ['bajó', ''])} en un año`}
            </h2>
            <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en ? `General index of the Lima Stock Exchange: ${num(en, bvL.v, 0)} points on ${day(bvL.d)}. It follows the prices of the main listed companies, many of them mining companies.` : `Índice general de la Bolsa de Valores de Lima: ${num(en, bvL.v, 0)} puntos el ${day(bvL.d)}. Sigue el precio de las principales empresas que cotizan, muchas de ellas mineras.`}
            </p>
            <LiveChart id="bvl" points={bvl} en={en} dec={0} height={330} color={INK} spans={SPANS} />
          </section>
        )}

        <p className="text-[14px] max-w-3xl mt-10" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: Central Reserve Bank of Peru (BCRP), daily series. Updated every night. ' : 'Fuente: Banco Central de Reserva del Perú (BCRP), series diarias. Se actualiza cada noche. '}
          <a href="/assets/data/fx_interventions.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
