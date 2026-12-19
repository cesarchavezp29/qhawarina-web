'use client';
import { useChartWidth } from '@/app/components/useChartWidth';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { motion, MotionConfig } from 'framer-motion';
import PageSkeleton from '../../components/PageSkeleton';

type Day = { date: string; index_all: number; index_food: number; index_nonfood: number; n_matched?: number | null } & Record<string, any>;
interface CategoryMeta { label_es: string; label_en: string; cpi_weight: number }
interface Data {
  metadata: { base_date: string; last_date: string; stores: string[] };
  categories: Record<string, CategoryMeta>;
  series: Day[];
  latest: { date: string; n_products_today?: number };
}

const INK = '#2D3142', TERRA = '#C65D3E', TEAL = '#2A9D8F', TEAL_TEXT = '#1F776C', RULE = '#E8E4DF', MUTED = '#6B665D', PAPER = '#FFFCF7';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MONO = 'var(--font-mono, ui-monospace, monospace)';
const EASE = [0.22, 1, 0.36, 1] as const;
type Range = '7' | '30' | '90' | 'all';

/* % change since the start of the window, for one or more series on a shared scale */
function ChangeChart({ lines, loc }: { lines: { name: string; color: string; bold?: boolean; points: { date: string; v: number }[] }[]; loc: string }) {
  const [chartRef,W] = useChartWidth();
  const H = 280, L = 46, R = 110, T = 12, B = 26;
  const [hover, setHover] = useState<number | null>(null);
  const n = lines[0].points.length;
  const vals = lines.flatMap(l => l.points.map(p => p.v));
  const rawLo = Math.min(0, ...vals), rawHi = Math.max(0, ...vals);
  const step = [0.5, 1, 2, 5, 10].find(s => (rawHi - rawLo) / s <= 6) ?? 10;
  const lo = Math.floor(rawLo / step) * step, hi = Math.ceil(rawHi / step) * step || step;
  const x = (i: number) => L + (i / Math.max(n - 1, 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ticks: number[] = []; for (let t = lo; t <= hi + 1e-9; t += step) ticks.push(Math.round(t * 10) / 10);
  const pts = lines[0].points;
  const firsts = pts.map((p, i) => ({ p, i })).filter(({ p }) => p.date.endsWith('-01'));
  const marks = firsts.length >= 2 ? firsts.filter((_, k) => k % Math.max(1, Math.ceil(firsts.length / Math.max(2,Math.floor((W-L-R)/68)))) === 0)
    : pts.map((p, i) => ({ p, i })).filter((_, k) => k % Math.max(1, Math.ceil(n / 6)) === 0);
  const sign = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString(loc.startsWith('es') ? 'es' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  const ends = lines.map(l => ({ l, y: y(l.points[n - 1].v) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;
  const pick = (cx: number, el: SVGSVGElement) => {
    const b = el.getBoundingClientRect();
    setHover(Math.max(0, Math.min(n - 1, Math.round((((cx - b.left) / b.width) * W - L) / (W - L - R) * (n - 1)))));
  };
  return (
    <div className="relative">
      <svg ref={chartRef} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none touch-pan-y" role="img" onMouseLeave={() => setHover(null)}
        onMouseMove={e => pick(e.clientX, e.currentTarget)} onTouchStart={e => pick(e.touches[0].clientX, e.currentTarget)} onTouchMove={e => pick(e.touches[0].clientX, e.currentTarget)}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? INK : '#DDD7CD'} strokeOpacity={t === 0 ? 0.55 : 1} />
            <text x={L - 7} y={y(t) + 4} textAnchor="end" fontSize="12.5" fill={MUTED}>{sign(t)}</text>
          </g>
        ))}
        {marks.map(({ p, i }) => (
          <text key={p.date} x={x(i)} y={H - 6} textAnchor="middle" fontSize="12.5" fill={MUTED}>
            {new Date(`${p.date}T12:00:00`).toLocaleDateString(loc, firsts.length >= 2 ? { month: 'short' } : { day: 'numeric', month: 'short' }).replace('.', '')}
          </text>
        ))}
        {[...lines].sort((a, b) => Number(!!a.bold) - Number(!!b.bold)).map(l => (
          <path key={l.name} d={l.points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')} fill="none"
            stroke={l.color} strokeWidth={l.bold ? 3 : 1.75} opacity={l.bold ? 1 : 0.75} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {ends.map(e => (
          <text key={e.l.name} x={W - R + 8} y={e.y + 4} fontSize="12.5" fontWeight={e.l.bold ? 700 : 500} fill={e.l.color}>
            {e.l.name} {sign(e.l.points[n - 1].v)}
          </text>
        ))}
        {hover != null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke={INK} opacity="0.3" />
            {lines.map(l => <circle key={l.name} cx={x(hover)} cy={y(l.points[hover].v)} r={l.bold ? 5 : 3.5} fill={PAPER} stroke={l.color} strokeWidth="2" />)}
          </g>
        )}
      </svg>
      {hover != null && (
        <div className="absolute pointer-events-none rounded-lg px-3 py-2 text-xs shadow-md"
          style={{ left: `${(x(hover) / W) * 100}%`, top: 6, transform: `translateX(${x(hover) > W * 0.5 ? '-108%' : '12px'})`, background: PAPER, border: `1px solid ${RULE}`, color: INK }}>
          <div className="mb-1" style={{ color: MUTED }}>{new Date(`${pts[hover].date}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'long' })}</div>
          {lines.map(l => (
            <div key={l.name} className="flex justify-between gap-4">
              <span style={{ color: l.color, fontWeight: l.bold ? 700 : 500 }}>{l.name}</span>
              <span className="tabular-nums font-semibold">{sign(l.points[hover].v)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PreciosSupermercadosPage() {
  const isEn = useLocale() === 'en';
  const loc = isEn ? 'en-US' : 'es-PE';
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [range, setRange] = useState<Range>('90');
  const [catRange, setCatRange] = useState<Range>('30');
  const [sel, setSel] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/assets/data/daily_price_index.json?v=${new Date().toISOString().slice(0, 13)}`)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: Data) => { if (!d?.series?.length) throw new Error('shape'); setData(d); })
      .catch(() => setFailed(true));
  }, []);

  const nf = useMemo(() => new Intl.NumberFormat(isEn ? 'en-US' : 'es', { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' }), [isEn]);
  const pct = (v: number | null) => (v == null || !Number.isFinite(v) ? '—' : `${nf.format(v).replace('-', '−')}%`);

  if (failed) return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#FAF8F4' }}>
      <p className="text-red-500 font-medium">{isEn ? 'Error loading data.' : 'Error cargando datos.'}</p>
    </div>
  );
  if (!data) return <PageSkeleton cards={2} />;

  const s = data.series;
  const last = s[s.length - 1];
  const back = (days: Range) => (days === 'all' ? s[0] : s[Math.max(0, s.length - 1 - Number(days))]);
  const chg = (key: string, days: Range) => {
    const a = back(days)[key], b = last[key];
    return typeof a === 'number' && typeof b === 'number' && a > 0 ? 100 * (b / a - 1) : null;
  };
  const cut = range === 'all' ? s : s.slice(-(Number(range) + 1));
  const line = (key: string) => cut.map(p => ({ date: p.date, v: 100 * (p[key] / cut[0][key] - 1) }));
  const asOf = new Date(`${last.date}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
  const m30 = chg('index_all', '30') ?? 0;
  const rangeLabel = (r: Range) => r === 'all' ? (isEn ? 'Since February' : 'Desde febrero') : (isEn ? `${r} days` : `${r} días`);
  const cats = Object.entries(data.categories)
    .map(([k, c]) => ({ key: k, name: isEn ? c.label_en : c.label_es, v: chg(`index_${k}`, catRange) }))
    .filter(c => c.v != null)
    .sort((a, b) => (b.v as number) - (a.v as number));
  const catMax = Math.max(...cats.map(c => Math.abs(c.v as number)), 0.5);
  const nProducts = data.latest.n_products_today ?? last.n_matched ?? null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen pb-14" style={{ backgroundColor: '#FAF8F4', color: INK }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          <nav className="text-sm mb-8" style={{ color: MUTED }}>
            <Link href="/estadisticas" className="hover:underline">{isEn ? 'Statistics' : 'Estadísticas'}</Link>
          </nav>

          <motion.header initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="mb-10">
            <span className="text-xs tracking-[0.18em] uppercase font-semibold" style={{ color: TERRA, fontFamily: MONO }}>
              {isEn ? 'Prices and inflation' : 'Precios e inflación'}
            </span>
            <h1 className="text-3xl sm:text-4xl mt-3 mb-2 text-balance" style={{ fontFamily: SERIF }}>
              {isEn ? 'Supermarket prices' : 'Precios en supermercados'}
            </h1>
            <div className="leading-none my-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2.75rem, 9vw, 5rem)', color: m30 >= 0 ? TERRA : TEAL_TEXT, letterSpacing: '-0.02em' }}>
              {pct(chg('index_all', '30'))}
            </div>
            <p className="text-base max-w-2xl" style={{ color: '#4A4E5C' }}>
              {isEn ? 'Change in online supermarket prices over the last 30 days.' : 'Variación de precios en supermercados en línea durante los últimos 30 días.'}
            </p>
            <p className="text-sm font-semibold mt-1" style={{ color: INK }}>
              {isEn ? 'This index is not the official INEI inflation.' : 'Este índice no equivale a la inflación oficial del INEI.'}
            </p>
            <p className="text-xs mt-1" style={{ color: MUTED }}>
              {[data.metadata.stores.join(', '), nProducts ? (isEn ? `${nProducts.toLocaleString('en-US')} products in the comparison` : `${nProducts.toLocaleString('de-DE')} productos en la comparación`) : null, asOf].filter(Boolean).join(' · ')}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px mt-6 rounded-2xl overflow-hidden" style={{ background: RULE, border: `1px solid ${RULE}` }}>
              {[
                { k: isEn ? 'Last 7 days' : 'Últimos 7 días', v: chg('index_all', '7') },
                { k: isEn ? 'Food, 30 days' : 'Alimentos, 30 días', v: chg('index_food', '30') },
                { k: isEn ? 'Non-food, 30 days' : 'No alimentos, 30 días', v: chg('index_nonfood', '30') },
                { k: isEn ? 'Since February' : 'Desde febrero', v: chg('index_all', 'all') },
              ].map(c => (
                <div key={c.k} className="px-4 py-3" style={{ background: PAPER }}>
                  <div className="text-[11px] uppercase tracking-wide mb-1" style={{ color: MUTED }}>{c.k}</div>
                  <div className="text-xl font-bold tabular-nums" style={{ color: (c.v ?? 0) >= 0 ? TERRA : TEAL_TEXT }}>{pct(c.v)}</div>
                </div>
              ))}
            </div>
          </motion.header>

          <section id="evolucion" className="mb-10 scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <div>
                <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{isEn ? 'Price changes' : 'Evolución de precios'}</h2>
                <p className="text-sm" style={{ color: MUTED }}>{isEn ? 'Cumulative change over the selected period.' : 'Variación acumulada durante el periodo seleccionado.'}</p>
              </div>
              <div className="flex gap-1.5">
                {(['30', '90', 'all'] as Range[]).map(k => (
                  <button key={k} onClick={() => setRange(k)} className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={{ background: range === k ? INK : 'transparent', color: range === k ? 'white' : INK, border: `1px solid ${range === k ? INK : RULE}` }}>{rangeLabel(k)}</button>
                ))}
              </div>
            </div>
            <div className="py-4" >
              <ChangeChart loc={loc} lines={[
                { name: isEn ? 'All' : 'Total', color: TERRA, bold: true, points: line('index_all') },
                { name: isEn ? 'Food' : 'Alimentos', color: '#C9922E', points: line('index_food') },
                { name: isEn ? 'Non-food' : 'No alimentos', color: '#4A7C8C', points: line('index_nonfood') },
                ...(sel && data.categories[sel] ? [{ name: isEn ? data.categories[sel].label_en : data.categories[sel].label_es, color: INK, bold: true, points: line(`index_${sel}`) }] : []),
              ]} />
              {sel && data.categories[sel] && (
                <button onClick={() => setSel(null)} className="mt-3 text-xs px-3 py-1 rounded-full" style={{ border: `1px solid ${RULE}`, color: INK }}>
                  {isEn ? `Remove ${data.categories[sel].label_en}` : `Quitar ${data.categories[sel].label_es}`} ×
                </button>
              )}
            </div>
          </section>

          <section className="mb-10">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <div>
                <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{isEn ? 'Prices by category' : 'Precios por categoría'}</h2>
                <p className="text-sm" style={{ color: MUTED }}>{isEn ? 'Select a category to see its price series.' : 'Selecciona una categoría para consultar su evolución.'}</p>
              </div>
              <div className="flex gap-1.5">
                {(['7', '30', 'all'] as Range[]).map(k => (
                  <button key={k} onClick={() => setCatRange(k)} className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={{ background: catRange === k ? INK : 'transparent', color: catRange === k ? 'white' : INK, border: `1px solid ${catRange === k ? INK : RULE}` }}>{rangeLabel(k)}</button>
                ))}
              </div>
            </div>
            <div className="border-y border-stone-300 overflow-hidden" >
              {cats.map((c, i) => (
                <motion.button key={c.key} layout transition={{ duration: 0.3 }}
                  onClick={() => { setSel(c.key); document.getElementById('evolucion')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                  aria-pressed={sel === c.key}
                  className="w-full text-left grid grid-cols-[1fr,4.5rem] sm:grid-cols-[14rem,1fr,4.5rem] items-center gap-3 px-5 sm:px-7 py-2.5 transition-colors hover:bg-[#fdf3f0]"
                  style={{ borderTop: i ? `1px solid ${RULE}` : undefined, background: sel === c.key ? '#fdf3f0' : undefined }}>
                  <span className="font-semibold underline decoration-dotted underline-offset-4" style={{ textDecorationColor: RULE }}>{c.name}</span>
                  <div className="hidden sm:block relative h-5">
                    <div className="absolute inset-y-0 left-1/2 w-px" style={{ background: INK, opacity: 0.5 }} />
                    <div className="absolute inset-y-1 rounded" style={{ background: (c.v as number) >= 0 ? TERRA : TEAL, width: `${(Math.abs(c.v as number) / catMax) * 50}%`, ...((c.v as number) >= 0 ? { left: '50%' } : { right: '50%' }) }} />
                  </div>
                  <span className="text-right tabular-nums font-bold" style={{ color: (c.v as number) >= 0 ? TERRA : TEAL_TEXT }}>{pct(c.v)}</span>
                </motion.button>
              ))}
            </div>
          </section>

          <section className="pt-8" style={{ borderTop: `1px solid ${RULE}` }}>
            <h2 className="text-2xl mb-3" style={{ fontFamily: SERIF }}>{isEn ? 'About the index' : 'Sobre el índice'}</h2>
            <p className="leading-relaxed max-w-2xl mb-5" style={{ color: '#4A4E5C' }}>
              {isEn
                ? `The index follows the daily prices of the products sold in the online stores of ${data.metadata.stores.join(', ')}. Published promotions and discounts are included.`
                : `El índice sigue los precios diarios de los productos vendidos en las tiendas en línea de ${data.metadata.stores.join(', ')}. Incluye las promociones y descuentos publicados.`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/estadisticas/inflacion/tiempo-real" className="text-sm px-4 py-2 rounded-full font-semibold transition-transform hover:-translate-y-0.5" style={{ background: TERRA, color: 'white' }}>
                {isEn ? "This month's inflation" : 'Inflación de este mes'}
              </Link>
              <Link href="/estadisticas/precios-supermercados" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                {isEn ? 'Usual price against INEI' : 'Precio habitual frente al INEI'}
              </Link>
              <Link href="/estadisticas/precios-diarios/mayoristas" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                {isEn ? 'Wholesale market prices' : 'Precios en mercados mayoristas'}
              </Link>
              <a href="/assets/data/daily_price_index.json" download className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                {isEn ? 'Download the data' : 'Descargar los datos'}
              </a>
              <Link href="/precios" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                {isEn ? 'Supermarket products' : 'Productos de supermercado'}
              </Link>
              <Link href="/metodologia" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                {isEn ? 'Sources and methods' : 'Fuentes y metodología'}
              </Link>
            </div>
          </section>
        </div>
      </div>
    </MotionConfig>
  );
}
