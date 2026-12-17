'use client';
import { useChartWidth } from '@/app/components/useChartWidth';

import { useState, useEffect, useMemo } from 'react';
import { publicNames } from '../../../../components/publicName';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import PageSkeleton from '../../../../components/PageSkeleton';

type Group = 'tuberculos' | 'hortalizas' | 'frutas' | 'condimentos' | 'cereales' | 'aves';
interface Product {
  id: string; name: string; name_en?: string; market: string; group: Group; cnpa: string | null; unit: string; in_index: boolean;
  price: number; price_date: string; change_7d: number | null; change_30d: number | null; change_1y: number | null;
  min: number; max: number; n_quotes: number; start: number; prices: (number | null)[];
}
interface Data {
  metadata: { first_date: string; last_date: string; n_products: number; n_current: number; generated_at: string };
  dates: string[];
  products: Product[];
}
type SortKey = 'name' | 'price' | 'change_7d' | 'change_30d';

const INK = '#2D3142', TERRA = '#C65D3E', TEAL = '#2A9D8F', TEAL_TEXT = '#1F776C', RULE = '#E8E4DF', MUTED = '#6B665D', PAPER = '#FFFCF7';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MONO = 'var(--font-mono, ui-monospace, monospace)';
const GROUPS: { key: Group; es: string; en: string; color: string }[] = [
  { key: 'tuberculos', es: 'Tubérculos y raíces', en: 'Tubers and roots', color: '#8B5E3C' },
  { key: 'hortalizas', es: 'Hortalizas', en: 'Vegetables', color: TEAL },
  { key: 'frutas', es: 'Frutas', en: 'Fruit', color: '#C9922E' },
  { key: 'condimentos', es: 'Hierbas y condimentos', en: 'Herbs and spices', color: '#5F7F4A' },
  { key: 'cereales', es: 'Maíz', en: 'Maize', color: '#A9772B' },
  { key: 'aves', es: 'Pollo y huevo', en: 'Chicken and eggs', color: '#7A5C9A' },
];
const MARKET: Record<string, { es: string; en: string }> = {
  GMML: { es: 'Gran Mercado Mayorista', en: 'Gran Mercado Mayorista' },
  MMF2: { es: 'Mercado de Frutas', en: 'Fruit Market' },
  AVES: { es: 'Boletín de aves', en: 'Poultry bulletin' },
};
const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function series(p: Product, dates: string[]) {
  const out: { date: string; v: number }[] = [];
  p.prices.forEach((v, i) => { if (v != null) out.push({ date: dates[p.start + i], v }); });
  return out;
}

/* Last 90 quotes, no axes: only the shape of the recent path. */
function Spark({ p, dates }: { p: Product; dates: string[] }) {
  const pts = series(p, dates).slice(-90);
  if (pts.length < 2) return <span />;
  const lo = Math.min(...pts.map(q => q.v)), hi = Math.max(...pts.map(q => q.v));
  const W = 120, H = 26;
  const d = pts.map((q, i) => `${i ? 'L' : 'M'}${((i / (pts.length - 1)) * W).toFixed(1)},${(2 + (1 - (q.v - lo) / (hi - lo || 1)) * (H - 4)).toFixed(1)}`).join(' ');
  return <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-6" aria-hidden="true"><path d={d} fill="none" stroke={INK} strokeOpacity="0.55" strokeWidth="1.4" strokeLinejoin="round" /></svg>;
}

/* Price in soles of one product over its whole history, with a hover reading. */
function PriceChart({ p, dates, loc, color }: { p: Product; dates: string[]; loc: string; color: string }) {
  const pts = useMemo(() => series(p, dates), [p, dates]);
  const [hover, setHover] = useState<number | null>(null);
  const [chartRef,W] = useChartWidth();
  const H = 240, L = 46, R = 70, T = 12, B = 24;
  const t0 = Date.parse(pts[0].date), t1 = Date.parse(pts[pts.length - 1].date);
  const hiRaw = Math.max(...pts.map(q => q.v));
  const stepSize = [0.25, 0.5, 1, 2, 5, 10, 20, 50].find(st => hiRaw / st <= 5) ?? 100;
  const hi = Math.ceil(hiRaw / stepSize) * stepSize;
  const x = (date: string) => L + ((Date.parse(date) - t0) / Math.max(t1 - t0, 1)) * (W - L - R);
  const y = (v: number) => T + (1 - v / hi) * (H - T - B);
  const d = pts.map((q, i) => `${i ? 'L' : 'M'}${x(q.date).toFixed(1)},${y(q.v).toFixed(1)}`).join(' ');
  const ticks: number[] = []; for (let t = 0; t <= hi + 1e-9; t += stepSize) ticks.push(t);
  const months: string[] = [];
  for (const q of pts) { const m = q.date.slice(0, 7); if (!months.includes(m)) months.push(m); }
  const marks = months.slice(1).filter((_, k) => k % Math.max(1, Math.ceil(months.length / Math.max(2,Math.floor((W-L-R)/68)))) === 0);
  const last = pts[pts.length - 1];
  const money = (v: number) => v.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const h = hover != null ? pts[hover] : null;
  const pick = (cx: number, el: SVGSVGElement) => {
    const bx = el.getBoundingClientRect();
    const px = ((cx - bx.left) / bx.width) * W;
    let best = 0, gap = Infinity;
    pts.forEach((q, i) => { const g = Math.abs(x(q.date) - px); if (g < gap) { gap = g; best = i; } });
    setHover(best);
  };
  return (
    <div className="relative">
      <svg ref={chartRef} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none touch-pan-y" role="img" aria-label={p.name} onMouseLeave={() => setHover(null)}
        onMouseMove={e => pick(e.clientX, e.currentTarget)} onTouchStart={e => pick(e.touches[0].clientX, e.currentTarget)} onTouchMove={e => pick(e.touches[0].clientX, e.currentTarget)}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? INK : '#DDD7CD'} strokeOpacity={t === 0 ? 0.55 : 1} />
            <text x={L - 7} y={y(t) + 4} textAnchor="end" fontSize="12.5" fill={MUTED}>{stepSize < 1 ? t.toFixed(2) : t}</text>
          </g>
        ))}
        {marks.map(m => (
          <text key={m} x={x(`${m}-01`)} y={H - 6} textAnchor="middle" fontSize="12.5" fill={MUTED}>
            {new Date(`${m}-01T12:00:00`).toLocaleDateString(loc, { month: 'short', year: months.length > 13 ? '2-digit' : undefined }).replace('.', '')}
          </text>
        ))}
        <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(last.date)} cy={y(last.v)} r="4.5" fill={color} stroke={PAPER} strokeWidth="2" />
        {!h && <text x={x(last.date) + 9} y={y(last.v) + 4} fontSize="13" fontWeight="700" fill={INK}>S/ {money(last.v)}</text>}
        {h && <g pointerEvents="none"><line x1={x(h.date)} x2={x(h.date)} y1={T} y2={H - B} stroke={INK} opacity="0.3" /><circle cx={x(h.date)} cy={y(h.v)} r="5" fill={PAPER} stroke={color} strokeWidth="2.5" /></g>}
      </svg>
      {h && (
        <div className="absolute pointer-events-none rounded-lg px-3 py-2 text-xs shadow-md"
          style={{ left: `${(x(h.date) / W) * 100}%`, top: 4, transform: `translateX(${x(h.date) > W * 0.55 ? '-108%' : '12px'})`, background: PAPER, border: `1px solid ${RULE}`, color: INK }}>
          <div style={{ color: MUTED }}>{new Date(`${h.date}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          <div className="text-base font-bold">S/ {money(h.v)}</div>
        </div>
      )}
    </div>
  );
}

export default function ProductosMayoristasPage() {
  const isEn = useLocale() === 'en';
  const loc = isEn ? 'en-US' : 'es-ES';
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(24);        // a short first screen: the search box is the way in, not the list
  const [group, setGroup] = useState<'all' | Group>('all');
  const [sort, setSort] = useState<SortKey>('name');
  const [desc, setDesc] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const names = useMemo(() => (data ? publicNames(data.products) : {}), [data]);

  useEffect(() => {
    fetch(`/assets/data/midagri_products.json?v=${Date.now()}`)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: Data) => {
        if (!d?.products?.length || !d.dates?.length) throw new Error('shape');
        setData(d);
        // ?p=<name> from the wholesale index page: open that product's chart
        const want = new URLSearchParams(window.location.search).get('p')?.toLowerCase();
        const hit = want ? d.products.find(p => p.name.toLowerCase() === want) ?? d.products.find(p => p.name.toLowerCase().startsWith(want)) : undefined;
        if (hit) { setQuery(hit.name.split('(')[0].trim()); setOpen(hit.id); }
      })
      .catch(() => setFailed(true));
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const q = plain(query.trim());
    const list = data.products.filter(p => (group === 'all' || p.group === group) && (!q || plain(p.name).includes(q) || plain(p.name_en ?? '').includes(q)));
    const dir = desc ? -1 : 1;
    return list.sort((a, b) => {
      if (sort === 'name') return dir * a.name.localeCompare(b.name, 'es');
      const va = a[sort], vb = b[sort];
      if (va == null) return 1;
      if (vb == null) return -1;
      return dir * (va - vb);
    });
  }, [data, query, group, sort, desc]);

  if (failed) return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#FAF8F4' }}>
      <p className="text-red-500 font-medium">{isEn ? 'Error loading data.' : 'Error cargando datos.'}</p>
    </div>
  );
  if (!data) return <PageSkeleton cards={2} />;

  const money = (v: number) => v.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pct = (v: number | null) => v == null ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  const tone = (v: number | null) => v == null || v === 0 ? MUTED : v > 0 ? TERRA : TEAL_TEXT;
  const day = (s: string, long = false) => new Date(`${s}T12:00:00`).toLocaleDateString(loc, long ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short' });
  const gInfo = (k: Group) => GROUPS.find(g => g.key === k)!;
  const stale = (p: Product) => p.price_date < data.dates[Math.max(0, data.dates.length - 8)];
  const pickSort = (k: SortKey) => { if (sort === k) setDesc(!desc); else { setSort(k); setDesc(k !== 'name'); } };
  const arrow = (k: SortKey) => sort === k ? (desc ? ' ↓' : ' ↑') : '';

  const downloadCsv = () => {
    const lines = ['fecha,producto,mercado,grupo,cnpa,precio_soles_kg'];
    for (const p of data.products) p.prices.forEach((v, i) => {
      if (v != null) lines.push(`${data.dates[p.start + i]},"${p.name.replace(/"/g, '""')}",${p.market},${p.group},${p.cnpa ?? ''},${v}`);
    });
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `qhawarina_precios_mayoristas_${data.metadata.last_date}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen pb-14" style={{ backgroundColor: '#FAF8F4', color: INK }}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <nav className="text-sm mb-8" style={{ color: MUTED }}>
          <Link href="/estadisticas" className="hover:underline">{isEn ? 'Statistics' : 'Estadísticas'}</Link>
          {' / '}
          <Link href="/estadisticas/precios-diarios" className="hover:underline">{isEn ? 'Daily prices' : 'Precios diarios'}</Link>
          {' / '}
          <Link href="/estadisticas/precios-diarios/mayoristas" className="hover:underline">{isEn ? 'Wholesale' : 'Mayoristas'}</Link>
        </nav>

        <header className="mb-8">
          <span className="text-xs tracking-[0.18em] uppercase font-semibold" style={{ color: TERRA, fontFamily: MONO }}>
            {isEn ? 'Prices and inflation' : 'Precios e inflación'}
          </span>
          <h1 className="text-3xl sm:text-4xl mt-3 mb-3 text-balance" style={{ fontFamily: SERIF }}>
            {isEn ? 'Wholesale market products' : 'Productos de mercados mayoristas'}
          </h1>
          <p className="text-base max-w-2xl" style={{ color: '#4A4E5C' }}>
            {isEn
              ? `Daily food prices in Lima's markets, in soles per kilo. ${data.metadata.n_products} products · MIDAGRI · ${day(data.metadata.last_date, true)}.`
              : `Precios diarios de alimentos en los mercados de Lima, en soles por kilo. ${data.metadata.n_products} productos · MIDAGRI · ${day(data.metadata.last_date, true)}.`}
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-2 mb-3">
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={isEn ? 'Search a product: potato, lemon, mango…' : 'Busca un producto: papa, limón, mango…'}
            aria-label={isEn ? 'Search a product' : 'Buscar un producto'}
            className="flex-1 min-w-0 basis-52 px-4 py-2.5 rounded-full text-sm outline-none focus:ring-2"
            style={{ background: PAPER, border: `1px solid ${RULE}`, color: INK }} />
          <button onClick={downloadCsv} className="text-sm px-4 py-2.5 rounded-full font-semibold transition-transform hover:-translate-y-0.5" style={{ background: TERRA, color: 'white' }}>
            {isEn ? 'Download everything (CSV)' : 'Descargar todo (CSV)'}
          </button>
        </div>
        <select className="sm:hidden bg-transparent mb-4 w-full border border-stone-400 rounded-lg py-2 px-2" aria-label={isEn?'Food group':'Grupo de alimentos'} value={group} onChange={e=>setGroup(e.target.value as typeof group)}>
          <option value="all">{isEn?'All foods':'Todos los alimentos'}</option>
          {GROUPS.map(g=><option key={g.key} value={g.key}>{isEn?g.en:g.es}</option>)}
        </select>
        <div className="hidden sm:flex flex-wrap gap-1.5 mb-5">
          {(['all', ...GROUPS.map(g => g.key)] as const).map(k => {
            const n = k === 'all' ? data.products.length : data.products.filter(p => p.group === k).length;
            return (
              <button key={k} onClick={() => setGroup(k)} className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={{ background: group === k ? INK : 'transparent', color: group === k ? 'white' : INK, border: `1px solid ${group === k ? INK : RULE}` }}>
                {k === 'all' ? (isEn ? 'All' : 'Todos') : (isEn ? gInfo(k).en : gInfo(k).es)} <span style={{ opacity: 0.6 }}>{n}</span>
              </button>
            );
          })}
        </div>

        <div className="border-y border-stone-300 overflow-hidden" >
          <div className="grid grid-cols-[minmax(0,1fr),4rem,3.8rem] sm:grid-cols-[1fr,7.5rem,5.5rem,4.5rem,4.5rem] items-center gap-2 px-1 sm:px-5 py-2.5 text-[11px] uppercase tracking-wide" style={{ color: MUTED, borderBottom: `1px solid ${RULE}` }}>
            <button className="text-left uppercase tracking-wide" onClick={() => pickSort('name')}>{isEn ? 'Product' : 'Producto'}{arrow('name')}</button>
            <span className="hidden sm:block">{isEn ? 'Last 90 quotes' : 'Últimas 90 cotizaciones'}</span>
            <button className="text-right uppercase tracking-wide" onClick={() => pickSort('price')}>S/ kg{arrow('price')}</button>
            <button className="hidden sm:block text-right uppercase tracking-wide" onClick={() => pickSort('change_7d')}>{isEn ? '7 days' : '7 días'}{arrow('change_7d')}</button>
            <button className="text-right uppercase tracking-wide" onClick={() => pickSort('change_30d')}>{isEn ? '30 days' : '30 días'}{arrow('change_30d')}</button>
          </div>
          {rows.length === 0 && <p className="px-7 py-8 text-sm" style={{ color: MUTED }}>{isEn ? 'No product matches that search.' : 'Ningún producto coincide con esa búsqueda.'}</p>}
          {rows.slice(0, shown).map((p, i) => {
            const g = gInfo(p.group);
            const isOpen = open === p.id;
            return (
              <div key={p.id} style={{ borderTop: i ? `1px solid ${RULE}` : undefined, background: isOpen ? '#FBF6EE' : undefined }}>
                <button onClick={() => setOpen(isOpen ? null : p.id)} aria-expanded={isOpen}
                  className="w-full grid grid-cols-[minmax(0,1fr),4rem,3.8rem] sm:grid-cols-[1fr,7.5rem,5.5rem,4.5rem,4.5rem] items-center gap-2 px-1 sm:px-5 py-2.5 text-left hover:bg-[#FBF6EE] transition-colors">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="inline-block w-2 h-2 rounded-full flex-shrink-0" style={{ background: g.color }} />
                    <span className="min-w-0">
                      <span className="block font-semibold break-words">{isEn ? (p.name_en ?? p.name) : names[p.id] ?? p.name}</span>
                      <span className="block text-xs break-words" style={{ color: MUTED }}>
                        {isEn ? MARKET[p.market]?.en : MARKET[p.market]?.es}{!isEn && names[p.id] && names[p.id] !== p.name ? ` · MIDAGRI: ${p.name}` : ''}{stale(p) ? ` · ${isEn ? 'last quote' : 'última cotización'} ${day(p.price_date)}` : ''}
                      </span>
                    </span>
                  </span>
                  <span className="hidden sm:block"><Spark p={p} dates={data.dates} /></span>
                  <span className="text-right tabular-nums font-semibold" style={{ opacity: stale(p) ? 0.55 : 1 }}>{money(p.price)}</span>
                  <span className="hidden sm:block text-right tabular-nums" style={{ color: tone(p.change_7d) }}>{pct(p.change_7d)}</span>
                  <span className="text-right tabular-nums font-bold" style={{ color: tone(p.change_30d) }}>{pct(p.change_30d)}</span>
                </button>
                {isOpen && (
                  <div className="px-5 sm:px-7 pb-5">
                    <PriceChart p={p} dates={data.dates} loc={loc} color={g.color} />
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs mt-2" style={{ color: MUTED }}>
                      <span>{isEn ? 'Lowest' : 'Mínimo'}: <b style={{ color: INK }}>S/ {money(p.min)}</b></span>
                      <span>{isEn ? 'Highest' : 'Máximo'}: <b style={{ color: INK }}>S/ {money(p.max)}</b></span>
                      {p.change_1y != null && <span>{isEn ? 'In one year' : 'En un año'}: <b style={{ color: tone(p.change_1y) }}>{pct(p.change_1y)}</b></span>}
                      <span>{p.n_quotes} {isEn ? 'daily quotes since' : 'cotizaciones diarias desde el'} {day(data.dates[p.start], true)}</span>
                      <span>{p.in_index ? (isEn ? 'Part of the wholesale index' : 'Entra en el índice mayorista') : (isEn ? 'Not part of the wholesale index' : 'No entra en el índice mayorista')}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {rows.length > shown && (
            <div className="px-7 py-4 flex flex-wrap items-center gap-3">
              <span className="text-sm" style={{ color: MUTED }}>{isEn ? `Showing ${shown} of ${rows.length} products.` : `Se muestran ${shown} de ${rows.length} productos.`}</span>
              <button onClick={() => setShown(shown + 24)} className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: '1px solid #E4DED5' }}>{isEn ? 'See more' : 'Ver más'}</button>
              <button onClick={() => setShown(rows.length)} className="text-sm font-semibold underline underline-offset-4">{isEn ? 'See all' : 'Ver todos'}</button>
            </div>
          )}
        </div>
        <p className="text-xs mt-3" style={{ color: MUTED }}>
          {isEn
            ? `${rows.length} of ${data.products.length} products. Click a row to see its full history. The variation compares the last quote with the one from 7 or 30 days before.`
            : `${rows.length} de ${data.products.length} productos. Haz clic en una fila para ver toda su historia. La variación compara la última cotización con la de 7 o 30 días antes.`}
        </p>

        <section className="pt-8 mt-10" style={{ borderTop: `1px solid ${RULE}` }}>
          <h2 className="text-2xl mb-3" style={{ fontFamily: SERIF }}>{isEn ? 'Where these prices come from' : 'De dónde salen estos precios'}</h2>
          <p className="leading-relaxed max-w-2xl mb-3" style={{ color: '#4A4E5C' }}>
            {isEn
              ? 'They are the average wholesale prices of the day that MIDAGRI publishes in its daily bulletin for the Gran Mercado Mayorista de Lima and the Mercado Mayorista de Frutas. Chicken and eggs come from the MIDAGRI poultry bulletin. Qhawarina reads every bulletin and publishes the prices as they are, without adjustments.'
              : 'Son los precios mayoristas promedio del día que el MIDAGRI publica en su boletín diario para el Gran Mercado Mayorista de Lima y el Mercado Mayorista de Frutas. El pollo y el huevo vienen del boletín de aves del MIDAGRI. Qhawarina lee cada boletín y publica los precios tal como salen, sin ajustes.'}
          </p>
          <p className="leading-relaxed max-w-2xl mb-5" style={{ color: '#4A4E5C' }}>
            {isEn
              ? `The series start on ${day(data.metadata.first_date, true)}. When the bulletin corrects a price on a later day, the corrected price is the one shown.`
              : `Las series empiezan el ${day(data.metadata.first_date, true)}. Cuando el boletín corrige un precio en un día posterior, se muestra el precio corregido.`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/estadisticas/precios-diarios/mayoristas" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
              {isEn ? 'Wholesale price index' : 'Índice de precios mayoristas'}
            </Link>
            <a href="/assets/data/midagri_products.json" download className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>JSON</a>
            <span className="text-xs px-3 py-1.5 rounded-full font-semibold" style={{ background: '#F3EEE6', color: INK, fontFamily: MONO }}>MIDAGRI</span>
          </div>
        </section>
      </div>
    </div>
  );
}
