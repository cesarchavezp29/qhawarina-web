'use client';
import { useChartWidth } from '@/app/components/useChartWidth';

import { useState, useEffect, useMemo } from 'react';
import { publicName } from '../../../components/publicName';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { motion, MotionConfig } from 'framer-motion';
import PageSkeleton from '../../../components/PageSkeleton';

type GroupKey = 'total' | 'tuberculos' | 'hortalizas' | 'frutas';
interface Point { date: string; total: number; tuberculos: number; hortalizas: number; frutas: number }
interface Product { name: string; group: Exclude<GroupKey, 'total'> | 'aves'; price: number; change_7d: number | null; change_30d: number | null }
interface Data {
  metadata: { base_date: string; last_date: string; n_products: number; generated_at: string };
  latest: { date: string } & Record<GroupKey, { index: number; change_7d: number | null; change_30d: number | null }>;
  series: Point[];
  products: Product[];
}

const INK = '#2D3142', TERRA = '#C65D3E', TEAL = '#2A9D8F', TEAL_TEXT = '#1F776C', RULE = '#E8E4DF', MUTED = '#6B665D', PAPER = '#FFFCF7';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MONO = 'var(--font-mono, ui-monospace, monospace)';
const EASE = [0.22, 1, 0.36, 1] as const;
const GROUPS: { key: GroupKey; es: string; en: string; color: string }[] = [
  { key: 'total', es: 'Alimentos frescos', en: 'Fresh food', color: TERRA },
  { key: 'tuberculos', es: 'Tubérculos', en: 'Tubers', color: '#8B5E3C' },
  { key: 'hortalizas', es: 'Hortalizas', en: 'Vegetables', color: TEAL },
  { key: 'frutas', es: 'Frutas', en: 'Fruit', color: '#C9922E' },
];

/* One series, as % change since the start of the chosen window. Own scale, shown on the axis. */
function ChangeChart({ points, color, height, loc, big }: { points: { date: string; v: number }[]; color: string; height: number; loc: string; big?: boolean }) {
  const [chartRef,W] = useChartWidth();
  const H = height, L = 44, R = big ? 64 : 52, T = 12, B = 24;
  const [hover, setHover] = useState<number | null>(null);
  const vals = points.map(p => p.v);
  const rawLo = Math.min(0, ...vals), rawHi = Math.max(0, ...vals);
  const stepSize = [5, 10, 20, 25, 50, 100].find(st => (rawHi - rawLo) / st <= 5) ?? 100;
  const lo = Math.floor(rawLo / stepSize) * stepSize, hi = Math.ceil(rawHi / stepSize) * stepSize || stepSize;
  const x = (i: number) => L + (i / Math.max(points.length - 1, 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const ticks: number[] = []; for (let t = lo; t <= hi + 1e-9; t += stepSize) ticks.push(t);
  const firstOfMonth = points.map((p, i) => ({ p, i })).filter(({ p }) => p.date.endsWith('-01'));
  const marks = firstOfMonth.filter((_, k) => k % Math.max(1, Math.ceil(firstOfMonth.length / Math.max(2,Math.floor((W-L-R)/68)))) === 0);
  const last = points[points.length - 1];
  const sign = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(0)}%`;
  const h = hover != null ? points[hover] : null;
  const pick = (cx: number, el: SVGSVGElement) => {
    const bx = el.getBoundingClientRect();
    setHover(Math.max(0, Math.min(points.length - 1, Math.round((((cx - bx.left) / bx.width) * W - L) / (W - L - R) * (points.length - 1)))));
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
            {new Date(`${p.date}T12:00:00`).toLocaleDateString(loc, { month: 'short', year: points.length > 370 ? '2-digit' : undefined }).replace('.', '')}
          </text>
        ))}
        <path d={d} fill="none" stroke={color} strokeWidth={big ? 3 : 2.5} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(points.length - 1)} cy={y(last.v)} r="4.5" fill={color} stroke={PAPER} strokeWidth="2" />
        {!h && <text x={x(points.length - 1) + 9} y={y(last.v) + 4} fontSize={big ? 14 : 12.5} fontWeight="700" fill={color}>{sign(last.v)}</text>}
        {h && hover != null && <g pointerEvents="none"><line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke={INK} opacity="0.3" /><circle cx={x(hover)} cy={y(h.v)} r="5" fill={PAPER} stroke={color} strokeWidth="2.5" /></g>}
      </svg>
      {h && hover != null && (
        <div className="absolute pointer-events-none rounded-lg px-3 py-2 text-xs shadow-md"
          style={{ left: `${(x(hover) / W) * 100}%`, top: 4, transform: `translateX(${x(hover) > W * 0.55 ? '-108%' : '12px'})`, background: PAPER, border: `1px solid ${RULE}`, color: INK }}>
          <div style={{ color: MUTED }}>{new Date(`${h.date}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          <div className="text-base font-bold" style={{ color }}>{sign(h.v)}</div>
        </div>
      )}
    </div>
  );
}

export default function PreciosMayoristasPage() {
  const isEn = useLocale() === 'en';
  const loc = isEn ? 'en-US' : 'es-PE';
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [range, setRange] = useState<'30' | '90' | '365' | 'all'>('365');
  const [filter, setFilter] = useState<'all' | Product['group']>('all');
  const [horizon, setHorizon] = useState<'change_7d' | 'change_30d'>('change_30d');
  const [sel, setSel] = useState<GroupKey>('total');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    fetch(`/assets/data/midagri_daily_index.json?v=${Date.now()}`)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: Data) => { if (!d?.latest || !d.series?.length) throw new Error('shape'); setData(d); })
      .catch(() => setFailed(true));
  }, []);

  const nf = useMemo(() => ({
    pct: new Intl.NumberFormat(isEn ? 'en-US' : 'es', { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' }),
    money: new Intl.NumberFormat(isEn ? 'en-US' : 'es', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  }), [loc]);
  const pct = (v: number | null) => v == null ? '—' : `${nf.pct.format(v).replace('-', '−')}%`;

  if (failed) return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#FAF8F4' }}>
      <p className="text-red-500 font-medium">{isEn ? 'Error loading data.' : 'Error cargando datos.'}</p>
    </div>
  );
  if (!data) return <PageSkeleton cards={2} />;

  const label = (k: GroupKey) => { const g = GROUPS.find(gg => gg.key === k)!; return isEn ? g.en : g.es; };
  const L = data.latest;
  const asOf = new Date(`${L.date}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
  const baseDate = new Date(`${data.metadata.base_date}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
  const m30 = L.total.change_30d ?? 0;
  const rows = data.products
    .filter(p => (filter === 'all' || p.group === filter) && p[horizon] != null)
    .sort((a, b) => (b[horizon] as number) - (a[horizon] as number));
  const maxAbs = Math.max(...rows.map(p => Math.abs(p[horizon] as number)), 1);
  const cut = range === 'all' ? data.series : data.series.slice(-(Number(range) + 1));
  const win = Object.fromEntries(GROUPS.map(g => [g.key, cut.map(pt => ({ date: pt.date, v: 100 * (pt[g.key] / cut[0][g.key] - 1) }))])) as Record<GroupKey, { date: string; v: number }[]>;
  const baseMonth = new Date(`${data.metadata.base_date}T12:00:00`).toLocaleDateString(loc, { month: 'long', year: 'numeric' });
  const rangeText = range === 'all' ? (isEn ? `since ${baseMonth}` : `desde ${baseMonth}`) : range === '365' ? (isEn ? 'in one year' : 'en un año') : (isEn ? `in ${range} days` : `en ${range} días`);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen pb-14" style={{ backgroundColor: '#FAF8F4', color: INK }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          <nav className="text-sm mb-8" style={{ color: MUTED }}>
            <Link href="/estadisticas" className="hover:underline">{isEn ? 'Statistics' : 'Estadísticas'}</Link>
            {' / '}
            <Link href="/estadisticas/precios-diarios" className="hover:underline">{isEn ? 'Daily prices' : 'Precios diarios'}</Link>
          </nav>

          <motion.header initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="mb-10">
            <span className="text-xs tracking-[0.18em] uppercase font-semibold" style={{ color: TERRA, fontFamily: MONO }}>
              {isEn ? 'Prices and inflation' : 'Precios e inflación'}
            </span>
            <h1 className="text-3xl sm:text-4xl mt-3 mb-2 text-balance" style={{ fontFamily: SERIF }}>
              {isEn ? 'Wholesale market prices' : 'Precios en mercados mayoristas'}
            </h1>
            <div className="leading-none my-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2.75rem, 9vw, 5rem)', color: m30 >= 0 ? TERRA : TEAL_TEXT, letterSpacing: '-0.02em' }}>
              {pct(L.total.change_30d)}
            </div>
            <p className="text-base max-w-2xl" style={{ color: '#4A4E5C' }}>
              {isEn ? 'Change in the wholesale prices of fruit, vegetables and tubers in Lima over the last 30 days.' : 'Variación de precios de frutas, hortalizas y tubérculos en Lima durante los últimos 30 días.'}
            </p>
            <p className="text-sm font-semibold mt-1" style={{ color: INK }}>
              {isEn ? 'This wholesale price index is not the official INEI inflation.' : 'Este índice de precios mayoristas no equivale a la inflación oficial del INEI.'}
            </p>
            <p className="text-xs mt-1" style={{ color: MUTED }}>MIDAGRI · {asOf}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px mt-6 rounded-2xl overflow-hidden" style={{ background: RULE, border: `1px solid ${RULE}` }}>
              {GROUPS.map(g => (
                <button key={g.key} aria-pressed={sel === g.key} className="px-4 py-3 text-left transition-colors hover:bg-[#fdf3f0]"
                  onClick={() => { setSel(g.key); setFilter(g.key === 'total' ? 'all' : g.key as Product['group']); document.getElementById('evolucion')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                  style={{ background: sel === g.key ? '#fdf3f0' : PAPER, boxShadow: sel === g.key ? `inset 0 -3px 0 ${g.color}` : undefined }}>
                  <div className="text-[11px] uppercase tracking-wide mb-1 flex items-center gap-1.5" style={{ color: MUTED }}>
                    <span className="inline-block w-2 h-2 rounded-full" style={{ background: g.color }} />{label(g.key)}
                  </div>
                  <div className="text-xl font-bold tabular-nums" style={{ color: (L[g.key].change_30d ?? 0) >= 0 ? TERRA : TEAL_TEXT }}>{pct(L[g.key].change_30d)}</div>
                  <div className="text-xs tabular-nums" style={{ color: MUTED }}>
                    {isEn ? 'in 30 days' : 'en 30 días'} · {pct(L[g.key].change_7d)} {isEn ? 'in 7' : 'en 7'}
                  </div>
                  <div className="text-xs mt-1 underline underline-offset-2" style={{ color: TERRA }}>{isEn ? 'See series' : 'Ver evolución'}</div>
                </button>
              ))}
            </div>
          </motion.header>

          <section id="evolucion" className="mb-10 scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <div>
                <h2 className="text-2xl mb-1 text-balance" style={{ fontFamily: SERIF }}>
                  {isEn ? `Price changes: ${label(sel).toLowerCase()}` : `Evolución de precios: ${label(sel).toLowerCase()}`}
                </h2>
                <p className="text-sm" style={{ color: MUTED }}>{isEn ? `Cumulative change over the selected period: ${pct(win[sel][win[sel].length - 1].v)} ${rangeText}.` : `Variación acumulada durante el periodo seleccionado: ${pct(win[sel][win[sel].length - 1].v)} ${rangeText}.`}</p>
              </div>
              <div className="flex gap-1.5">
                {([['30', isEn ? '30 days' : '30 días'], ['90', isEn ? '90 days' : '90 días'], ['365', isEn ? 'One year' : 'Un año'], ['all', isEn ? `Since ${baseMonth}` : `Desde ${baseMonth}`]] as const).map(([k, t]) => (
                  <button key={k} onClick={() => setRange(k)} className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={{ background: range === k ? INK : 'transparent', color: range === k ? 'white' : INK, border: `1px solid ${range === k ? INK : RULE}` }}>{t}</button>
                ))}
              </div>
            </div>
            <div className="py-4 mb-4" >
              <ChangeChart points={win[sel]} color={sel === 'total' ? TERRA : GROUPS.find(g => g.key === sel)!.color} height={260} loc={loc} big />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {GROUPS.slice(1).map(g => (
                <button key={g.key} onClick={() => { setSel(g.key); setFilter(g.key as Product['group']); }} aria-pressed={sel === g.key}
                  className="rounded-2xl p-4 text-left transition-colors hover:bg-[#fdf3f0]" style={{ background: sel === g.key ? '#fdf3f0' : PAPER, border: `1px solid ${sel === g.key ? g.color : RULE}` }}>
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="text-base" style={{ fontFamily: SERIF }}>{label(g.key)}</span>
                    <span className="text-lg font-bold tabular-nums" style={{ color: g.color }}>{pct(win[g.key][win[g.key].length - 1].v)}</span>
                  </div>
                  <ChangeChart points={win[g.key]} color={g.color} height={170} loc={loc} />
                </button>
              ))}
            </div>
            <p className="text-xs mt-3" style={{ color: MUTED }}>
              {isEn ? 'Each small chart has its own scale, shown on its axis.' : 'Cada gráfico pequeño tiene su propia escala, indicada en su eje.'}
            </p>
          </section>

          <section className="mb-10">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <div>
                <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{isEn ? 'Prices by food' : 'Precios por alimento'}</h2>
                <p className="text-sm" style={{ color: MUTED }}>{isEn ? 'Soles per kilo and recent changes. Select a food to see its daily price. Chicken and eggs are not part of the index.' : 'Precios por kilo y variaciones recientes. Selecciona un alimento para ver su precio diario. El pollo y los huevos no forman parte del índice.'}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {([['change_7d', isEn ? '7 days' : '7 días'], ['change_30d', isEn ? '30 days' : '30 días']] as const).map(([k, t]) => (
                  <button key={k} onClick={() => setHorizon(k)} className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={{ background: horizon === k ? INK : 'transparent', color: horizon === k ? 'white' : INK, border: `1px solid ${horizon === k ? INK : RULE}` }}>{t}</button>
                ))}
                <span className="w-2" />
                {(['all', 'tuberculos', 'hortalizas', 'frutas', 'aves'] as const).map(k => (
                  <button key={k} onClick={() => setFilter(k)} className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={{ background: filter === k ? TERRA : 'transparent', color: filter === k ? 'white' : INK, border: `1px solid ${filter === k ? TERRA : RULE}` }}>
                    {k === 'all' ? (isEn ? 'All' : 'Todos') : k === 'aves' ? (isEn ? 'Chicken and eggs' : 'Pollo y huevo') : label(k)}
                  </button>
                ))}
              </div>
            </div>
            <div className="border-y border-stone-300 overflow-hidden" >
              {(showAll ? rows : rows.slice(0, 10)).map((p, i) => {
                const v = p[horizon] as number;
                return (
                  <motion.div key={p.name} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}
                    style={{ borderTop: i ? `1px solid ${RULE}` : undefined }}>
                  <Link href={`/estadisticas/precios-diarios/mayoristas/productos?p=${encodeURIComponent(p.name)}`}
                    className="grid grid-cols-[1fr,auto,4.5rem] sm:grid-cols-[1fr,6rem,10rem,4.5rem] items-center gap-3 px-5 sm:px-7 py-2.5 transition-colors hover:bg-[#fdf3f0]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-block w-2 h-2 rounded-full flex-shrink-0" style={{ background: GROUPS.find(g => g.key === p.group)?.color ?? '#7A5C9A' }} />
                      <span className="font-semibold truncate underline decoration-dotted underline-offset-4" style={{ textDecorationColor: RULE }}>{publicName(p.name)}</span>
                    </div>
                    <div className="text-right tabular-nums">S/ {nf.money.format(p.price)}</div>
                    <div className="hidden sm:block relative h-2 rounded" style={{ background: '#F0ECE6' }}>
                      <div className="absolute inset-y-0 rounded" style={{ width: `${(Math.abs(v) / maxAbs) * 100}%`, background: v >= 0 ? TERRA : TEAL }} />
                    </div>
                    <div className="text-right tabular-nums font-bold" style={{ color: v >= 0 ? TERRA : TEAL_TEXT }}>{pct(v)}</div>
                  </Link>
                  </motion.div>
                );
              })}
            </div>
            {rows.length > 10 && (
              <button onClick={() => setShowAll(!showAll)} className="mt-3 text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                {showAll ? (isEn ? 'Show the first 10' : 'Ver los 10 primeros') : (isEn ? `Show all ${rows.length}` : `Ver los ${rows.length}`)}
              </button>
            )}
            <p className="text-sm mt-4">
              <Link href="/estadisticas/precios-diarios/mayoristas/productos" className="font-semibold hover:underline" style={{ color: TERRA }}>
                {isEn ? 'See the price of every product in the bulletin, including those outside the index →' : 'Ver el precio de todos los productos del boletín, también los que no entran en el índice →'}
              </Link>
            </p>
          </section>

          <section className="pt-8" style={{ borderTop: `1px solid ${RULE}` }}>
            <h2 className="text-2xl mb-3" style={{ fontFamily: SERIF }}>{isEn ? 'About the index' : 'Sobre el índice'}</h2>
            <p className="leading-relaxed max-w-2xl mb-3" style={{ color: '#4A4E5C' }}>
              {isEn
                ? `The index follows the wholesale prices of ${data.metadata.n_products} fruits, vegetables and tubers in Lima. Source: MIDAGRI daily bulletins for the Gran Mercado Mayorista de Lima and the Mercado Mayorista de Frutas.`
                : `El índice sigue los precios mayoristas de ${data.metadata.n_products} frutas, hortalizas y tubérculos en Lima. Fuente: boletines diarios del MIDAGRI para el Gran Mercado Mayorista de Lima y el Mercado Mayorista de Frutas.`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a href="/assets/data/midagri_daily_index.json" download className="text-sm px-4 py-2 rounded-full font-semibold transition-transform hover:-translate-y-0.5" style={{ background: TERRA, color: 'white' }}>
                {isEn ? 'Download the data' : 'Descargar los datos'}
              </a>
              <Link href="/estadisticas/precios-diarios/mayoristas/productos" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                {isEn ? 'Wholesale market products' : 'Productos de mercados mayoristas'}
              </Link>
              <Link href="/estadisticas/precios-diarios" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                {isEn ? 'Supermarket prices' : 'Precios en supermercados'}
              </Link>
              <Link href="/estadisticas/inflacion/tiempo-real" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                {isEn ? "This month's inflation" : 'Inflación de este mes'}
              </Link>
              <span className="text-xs px-3 py-1.5 rounded-full font-semibold" style={{ background: '#F3EEE6', color: INK, fontFamily: MONO }}>MIDAGRI</span>
            </div>
          </section>
        </div>
      </div>
    </MotionConfig>
  );
}
