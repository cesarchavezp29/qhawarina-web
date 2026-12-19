'use client';
import { useChartWidth } from '@/app/components/useChartWidth';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import PageSkeleton from '../components/PageSkeleton';

/* Catalogue row, as written by build_supermarket_products.py */
type Row = [id: string, store: number, name: string, brand: string, category: number, price: number,
  c7: number | null, c30: number | null, cAll: number | null, firstSeen: number];
interface Data {
  metadata: { first_date: string; last_date: string; n_products: number; shards: number };
  stores: string[]; categories: string[]; dates: string[]; rows: Row[];
}
type Run = [number, number | null];
type SortKey = 'name' | 'price' | 'c7' | 'c30';

const INK = '#2D3142', TERRA = '#C65D3E', TEAL_TEXT = '#1F776C', RULE = '#E8E4DF', MUTED = '#6B665D', PAPER = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MONO = 'var(--font-mono, ui-monospace, monospace)';
const PAGE = 25;        // a short first screen: the search box is the way in, not the list
const STORES: Record<string, { label: string; color: string }> = {
  plazavea: { label: 'Plaza Vea', color: '#C65D3E' },
  metro: { label: 'Metro', color: '#C9922E' },
  wong: { label: 'Wong', color: '#2A9D8F' },
  tottus: { label: 'Tottus', color: '#5B7F3A' },
  makro: { label: 'Makro', color: '#6B5B95' },
};
const CATS: Record<string, { es: string; en: string }> = {
  aceites_grasas: { es: 'Aceites y grasas', en: 'Oils and fats' },
  alcohol_tabaco: { es: 'Licores y tabaco', en: 'Alcohol and tobacco' },
  arroz_cereales: { es: 'Arroz y cereales', en: 'Rice and cereals' },
  azucar_dulces: { es: 'Azúcar y dulces', en: 'Sugar and sweets' },
  bebidas: { es: 'Bebidas, café e infusiones', en: 'Beverages, coffee and tea' },
  carnes: { es: 'Carnes y embutidos', en: 'Meat and cold cuts' },
  comidas_preparadas: { es: 'Comidas preparadas', en: 'Prepared food' },
  cuidado_personal: { es: 'Cuidado personal', en: 'Personal care' },
  frutas: { es: 'Frutas', en: 'Fruit' },
  lacteos: { es: 'Lácteos y huevos', en: 'Dairy and eggs' },
  limpieza: { es: 'Limpieza', en: 'Cleaning' },
  pan_harinas: { es: 'Pan, pastas y harinas', en: 'Bread, pasta and flour' },
  pescados_mariscos: { es: 'Pescados y mariscos', en: 'Fish and seafood' },
  salud_vitaminas: { es: 'Salud y vitaminas', en: 'Health and vitamins' },
  verduras: { es: 'Verduras', en: 'Vegetables' },
  other: { es: 'Otros', en: 'Other' },
};
const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const shardOf = (id: string, n: number) => { let t = 0; for (let i = 0; i < id.length; i++) t += id.charCodeAt(i); return t % n; };

/* Shelf price over time. Prices move in steps, so the line is drawn as steps; gaps are days off the shelf. */
function StepChart({ runs, dates, loc, color }: { runs: Run[]; dates: string[]; loc: string; color: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const [chartRef,W] = useChartWidth();
  const H = 230, L = 46, R = 74, T = 12, B = 24;
  const i0 = runs[0][0], i1 = dates.length - 1;
  const priced = runs.filter(r => r[1] != null) as [number, number][];
  const hiRaw = Math.max(...priced.map(r => r[1]));
  const stepSize = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(st => hiRaw / st <= 5) ?? 2000;
  const hi = Math.ceil(hiRaw / stepSize) * stepSize;
  const t0 = Date.parse(dates[i0]), t1 = Date.parse(dates[i1]);
  const xi = (i: number) => L + ((Date.parse(dates[i]) - t0) / Math.max(t1 - t0, 1)) * (W - L - R);
  const y = (v: number) => T + (1 - v / hi) * (H - T - B);
  let d = '';
  runs.forEach((r, k) => {
    if (r[1] == null) return;
    const end = k + 1 < runs.length ? runs[k + 1][0] : i1;
    const joined = k > 0 && runs[k - 1][1] != null;
    d += `${joined ? 'L' : 'M'}${xi(r[0]).toFixed(1)},${y(r[1]).toFixed(1)} L${xi(end).toFixed(1)},${y(r[1]).toFixed(1)} `;
  });
  const priceAt = (i: number) => { let v: number | null = null; for (const r of runs) { if (r[0] <= i) v = r[1]; else break; } return v; };
  const last = priced[priced.length - 1][1];
  const ticks: number[] = []; for (let t = 0; t <= hi + 1e-9; t += stepSize) ticks.push(t);
  const months: number[] = [];
  for (let i = i0 + 1; i <= i1; i++) if (dates[i].slice(0, 7) !== dates[i - 1].slice(0, 7)) months.push(i);
  const marks = months.filter((_, k) => k % Math.max(1, Math.ceil(months.length / Math.max(2,Math.floor((W-L-R)/68)))) === 0);
  const money = (v: number) => v.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pick = (cx: number, el: SVGSVGElement) => {
    const bx = el.getBoundingClientRect();
    const px = ((cx - bx.left) / bx.width) * W;
    let best = i0, gap = Infinity;
    for (let i = i0; i <= i1; i++) { const g = Math.abs(xi(i) - px); if (g < gap) { gap = g; best = i; } }
    setHover(best);
  };
  const hv = hover != null ? priceAt(hover) : null;
  return (
    <div className="relative">
      <svg ref={chartRef} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none touch-pan-y" role="img" onMouseLeave={() => setHover(null)}
        onMouseMove={e => pick(e.clientX, e.currentTarget)} onTouchStart={e => pick(e.touches[0].clientX, e.currentTarget)} onTouchMove={e => pick(e.touches[0].clientX, e.currentTarget)}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? INK : '#DDD7CD'} strokeOpacity={t === 0 ? 0.55 : 1} />
            <text x={L - 7} y={y(t) + 4} textAnchor="end" fontSize="13" fill={MUTED}>{t}</text>
          </g>
        ))}
        {marks.map(i => (
          <text key={i} x={xi(i)} y={H - 6} textAnchor="middle" fontSize="13" fill={MUTED}>
            {new Date(`${dates[i]}T12:00:00`).toLocaleDateString(loc, { month: 'short' }).replace('.', '')}
          </text>
        ))}
        <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={xi(i1)} cy={y(last)} r="4.5" fill={color} stroke={PAPER} strokeWidth="2" />
        {hover == null && <text x={xi(i1) + 9} y={y(last) + 4} fontSize="13" fontWeight="700" fill={INK}>S/ {money(last)}</text>}
        {hover != null && <g pointerEvents="none"><line x1={xi(hover)} x2={xi(hover)} y1={T} y2={H - B} stroke={INK} opacity="0.3" />
          {hv != null && <circle cx={xi(hover)} cy={y(hv)} r="5" fill={PAPER} stroke={color} strokeWidth="2.5" />}</g>}
      </svg>
      {hover != null && (
        <div className="absolute pointer-events-none rounded-lg px-3 py-2 text-xs shadow-md"
          style={{ left: `${(xi(hover) / W) * 100}%`, top: 4, transform: `translateX(${xi(hover) > W * 0.55 ? '-108%' : '12px'})`, background: PAPER, border: `1px solid ${RULE}`, color: INK }}>
          <div style={{ color: MUTED }}>{new Date(`${dates[hover]}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          <div className="text-base font-bold">{hv != null ? `S/ ${money(hv)}` : (loc.startsWith('en') ? 'Not on the shelf' : 'Sin precio ese día')}</div>
        </div>
      )}
    </div>
  );
}

export default function PreciosPage() {
  const isEn = useLocale() === 'en';
  const loc = isEn ? 'en-US' : 'es-ES';
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [store, setStore] = useState(-1);
  const [cat, setCat] = useState(-1);
  const [sort, setSort] = useState<SortKey>('name');
  const [desc, setDesc] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  const [hist, setHist] = useState<Record<string, Run[]>>({});
  const shards = useRef<Record<number, Promise<Record<string, Run[]>>>>({});

  useEffect(() => {
    fetch(`/assets/data/supermarket_products.json?v=${new Date().toISOString().slice(0, 13)}`)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: Data) => { if (!d?.rows?.length) throw new Error('shape'); setData(d); })
      .catch(() => setFailed(true));
  }, []);

  const searchText = useMemo(() => data ? data.rows.map(r => plain(`${r[2]} ${r[3]}`)) : [], [data]);

  const key = (s: string) => s.replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ]+/, '');
  const rows = useMemo(() => {
    if (!data) return [];
    const words = plain(query).split(/\s+/).filter(Boolean);
    const col = { name: 2, price: 5, c7: 6, c30: 7 }[sort];
    const dir = desc ? -1 : 1;
    const list: Row[] = [];
    data.rows.forEach((r, i) => {
      if (store >= 0 && r[1] !== store) return;
      if (cat >= 0 && r[4] !== cat) return;
      if (words.length && !words.every(w => searchText[i].includes(w))) return;
      list.push(r);
    });
    return list.sort((a, b) => {
      if (sort === 'name') return dir * key(a[2]).localeCompare(key(b[2]), 'es');
      const va = a[col] as number | null, vb = b[col] as number | null;
      if (va == null) return 1;
      if (vb == null) return -1;
      return dir * (va - vb) || a[2].localeCompare(b[2], 'es');
    });
  }, [data, searchText, query, store, cat, sort, desc]);

  useEffect(() => { setShown(PAGE); }, [query, store, cat, sort, desc]);
  // a search that arrives in the address (from the home page): /precios?q=arroz
  useEffect(() => { const q = new URLSearchParams(window.location.search).get('q'); if (q) setQuery(q); }, []);

  const toggle = (id: string) => {
    if (open === id) { setOpen(null); return; }
    setOpen(id);
    if (!data || hist[id]) return;
    const k = shardOf(id, data.metadata.shards);
    shards.current[k] ??= fetch(`/assets/data/supermarket_history_${String(k).padStart(2, '0')}.json?v=${data.metadata.last_date}`).then(r => r.json());
    shards.current[k].then(s => setHist(h => ({ ...h, [id]: s[id] ?? [] }))).catch(() => setHist(h => ({ ...h, [id]: [] })));
  };

  if (failed) return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#FAF8F4' }}>
      <p className="text-red-500 font-medium">{isEn ? 'Error loading data.' : 'Error cargando datos.'}</p>
    </div>
  );
  if (!data) return <PageSkeleton cards={2} />;

  const money = (v: number) => v.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pct = (v: number | null) => v == null ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  const tone = (v: number | null) => v == null || v === 0 ? MUTED : v > 0 ? TERRA : TEAL_TEXT;
  const day = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
  const storeInfo = (i: number) => STORES[data.stores[i]] ?? { label: data.stores[i], color: MUTED };
  const catLabel = (i: number) => { const c = CATS[data.categories[i]]; return c ? (isEn ? c.en : c.es) : data.categories[i]; };
  const pickSort = (k: SortKey) => { if (sort === k) setDesc(!desc); else { setSort(k); setDesc(k !== 'name'); } };
  const arrow = (k: SortKey) => sort === k ? (desc ? ' ↓' : ' ↑') : '';
  const nf = (n: number) => n.toLocaleString(loc);
  const chip = (on: boolean) => ({ background: on ? INK : 'transparent', color: on ? 'white' : INK, border: `1px solid ${on ? INK : RULE}` });

  const downloadCsv = () => {
    const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = ['id,tienda,producto,marca,categoria,precio_soles,var_7d_pct,var_30d_pct,var_desde_primera_lectura_pct,primera_lectura'];
    for (const r of rows) lines.push([r[0], data.stores[r[1]], q(r[2]), q(r[3]), data.categories[r[4]], r[5], r[6] ?? '', r[7] ?? '', r[8] ?? '', data.dates[r[9]]].join(','));
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `qhawarina_precios_supermercados_${data.metadata.last_date}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const grid = 'grid grid-cols-[minmax(0,1fr),4rem,3.8rem] sm:grid-cols-[1fr,6rem,4.5rem,4.5rem] items-center gap-2 px-1 sm:px-5';

  return (
    <div className="min-h-screen pb-14" style={{ backgroundColor: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <nav className="text-sm mb-8" style={{ color: MUTED }}>
          <Link href="/estadisticas" className="hover:underline">{isEn ? 'Statistics' : 'Estadísticas'}</Link>
          {' / '}
          <Link href="/estadisticas/precios-diarios" className="hover:underline">{isEn ? 'Daily prices' : 'Precios diarios'}</Link>
        </nav>

        <header className="mb-8">
          <span className="text-xs tracking-[0.18em] uppercase font-semibold" style={{ color: TERRA, fontFamily: MONO }}>
            {isEn ? 'Prices and inflation' : 'Precios e inflación'}
          </span>
          <h1 className="text-3xl sm:text-4xl mt-3 mb-3 text-balance" style={{ fontFamily: SERIF }}>
            {isEn ? 'Supermarket products' : 'Productos de supermercado'}
          </h1>
          <p className="text-base max-w-2xl" style={{ color: '#4A4E5C' }}>
            {isEn
              ? `Online prices by product, brand and supermarket. ${nf(data.metadata.n_products)} products · ${data.stores.map((_, i) => storeInfo(i).label).join(', ')} · ${day(data.metadata.last_date)}.`
              : `Consulta precios en línea por producto, marca y supermercado. ${nf(data.metadata.n_products)} productos · ${data.stores.map((_, i) => storeInfo(i).label).join(', ')} · ${day(data.metadata.last_date)}.`}
          </p>
          <p className="text-sm max-w-2xl mt-2" style={{ color: '#6B6F7B' }}>
            {isEn
              ? 'Since 13 December 2026, out-of-stock products and other sellers (marketplace) are not shown.'
              : 'Desde el 13 de diciembre de 2026 no se muestran productos agotados ni de otros vendedores (marketplace).'}
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-2 mb-3">
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={isEn ? 'Search by product or brand: rice, milk, Gloria…' : 'Busca por producto o marca: arroz, leche, Gloria…'}
            aria-label={isEn ? 'Search a product' : 'Buscar un producto'}
            className="flex-1 min-w-0 w-full sm:w-auto basis-60 px-4 py-2.5 rounded-full text-base outline-none focus:ring-2"
            style={{ background: PAPER, border: `1px solid ${RULE}`, color: INK }} />
          <button onClick={downloadCsv} className="text-sm px-4 py-2.5 rounded-full font-semibold transition-transform hover:-translate-y-0.5" style={{ background: TERRA, color: 'white' }}>
            {isEn ? `Download these ${nf(rows.length)} (CSV)` : `Descargar estos ${nf(rows.length)} (CSV)`}
          </button>
        </div>
        <div className="hidden sm:flex flex-wrap items-center gap-1.5 mb-3">
          <span className="text-xs mr-1" style={{ color: MUTED }}>{isEn ? 'Common searches:' : 'Búsquedas frecuentes:'}</span>
          {(isEn ? ['arroz', 'leche', 'aceite', 'huevos', 'pollo', 'azúcar', 'atún', 'fideos'] : ['arroz', 'leche', 'aceite', 'huevos', 'pollo', 'azúcar', 'atún', 'fideos']).map(w => (
            <button key={w} onClick={() => setQuery(w)} className="px-3 py-1 rounded-full text-xs" style={chip(plain(query) === plain(w))}>{w.charAt(0).toUpperCase() + w.slice(1)}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:hidden mb-3">
          <label className="text-sm font-semibold">{isEn?'Store':'Tienda'}
            <select className="block bg-transparent w-full text-base border border-stone-400 rounded-lg py-2 mt-1" value={store} onChange={e=>setStore(+e.target.value)}>
              <option value={-1}>{isEn?'All':'Todas'}</option>
              {data.stores.map((s,i)=><option key={s} value={i}>{storeInfo(i).label}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">{isEn?'Category':'Categoría'}
            <select className="block bg-transparent w-full text-base border border-stone-400 rounded-lg py-2 mt-1" value={cat} onChange={e=>setCat(+e.target.value)}>
              <option value={-1}>{isEn?'All':'Todas'}</option>
              {data.categories.map((c,i)=><option key={c} value={i}>{catLabel(i)}</option>)}
            </select>
          </label>
        </div>
        <div className="hidden sm:flex flex-wrap gap-1.5 mb-2">
          <button onClick={() => setStore(-1)} className="px-3 py-1.5 rounded-full text-xs font-semibold" style={chip(store === -1)}>{isEn ? 'All stores' : 'Todas las tiendas'}</button>
          {data.stores.map((s, i) => (
            <button key={s} onClick={() => setStore(i)} className="px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5" style={chip(store === i)}>
              <span className="inline-block w-2 h-2 rounded-full" style={{ background: storeInfo(i).color }} />{storeInfo(i).label}
            </button>
          ))}
        </div>
        <div className="hidden sm:flex flex-wrap gap-1.5 mb-5">
          <button onClick={() => setCat(-1)} className="px-3 py-1.5 rounded-full text-xs font-semibold" style={chip(cat === -1)}>{isEn ? 'All categories' : 'Todas las categorías'}</button>
          {data.categories.map((c, i) => (
            <button key={c} onClick={() => setCat(i)} className="px-3 py-1.5 rounded-full text-xs font-semibold" style={chip(cat === i)}>{catLabel(i)}</button>
          ))}
        </div>

        <div className="flex justify-between gap-2 text-sm mb-3">
          <span aria-live="polite">{nf(rows.length)} {isEn?'results':'resultados'}</span>
          {(query || store>=0 || cat>=0) && <button className="underline" onClick={()=>{setStore(-1);setCat(-1);setQuery('');setOpen(null)}}>{isEn?'Clear filters':'Limpiar filtros'}</button>}
        </div>
        <div className="border-y border-stone-300 overflow-hidden" >
          <div className={`${grid} py-2.5 text-[11px] uppercase tracking-wide`} style={{ color: MUTED, borderBottom: `1px solid ${RULE}` }}>
            <button className="text-left uppercase tracking-wide" onClick={() => pickSort('name')}>{isEn ? 'Product' : 'Producto'}{arrow('name')}</button>
            <button className="text-right uppercase tracking-wide" onClick={() => pickSort('price')}>{isEn ? 'Price S/' : 'Precio S/'}{arrow('price')}</button>
            <button className="hidden sm:block text-right uppercase tracking-wide" onClick={() => pickSort('c7')}>{isEn ? '7 days' : '7 días'}{arrow('c7')}</button>
            <button className="text-right uppercase tracking-wide" onClick={() => pickSort('c30')}>{isEn ? '30 days' : '30 días'}{arrow('c30')}</button>
          </div>
          {rows.length === 0 && <p className="px-7 py-8 text-sm" style={{ color: MUTED }}>{isEn ? 'No product matches that search.' : 'Ningún producto coincide con esa búsqueda.'}</p>}
          {rows.slice(0, shown).map((r, i) => {
            const isOpen = open === r[0];
            const st = storeInfo(r[1]);
            const runs = hist[r[0]];
            const priced = runs?.filter(x => x[1] != null) as [number, number][] | undefined;
            return (
              <div key={r[0]} style={{ borderTop: i ? `1px solid ${RULE}` : undefined, background: 'transparent' }}>
                <button onClick={() => toggle(r[0])} aria-expanded={isOpen} className={`${grid} w-full py-2.5 text-left hover:bg-[#FBF6EE] transition-colors`}>
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="inline-block w-2 h-2 rounded-full flex-shrink-0" style={{ background: st.color }} />
                    <span className="min-w-0">
                      <span className="block font-semibold break-words">{r[2]}</span>
                      <span className="block text-xs break-words" style={{ color: MUTED }}>{st.label} · {catLabel(r[4])}{r[3] ? ` · ${r[3]}` : ''}</span>
                    </span>
                  </span>
                  <span className="text-right tabular-nums font-semibold">{money(r[5])}</span>
                  <span className="hidden sm:block text-right tabular-nums" style={{ color: tone(r[6]) }}>{pct(r[6])}</span>
                  <span className="text-right tabular-nums font-bold" style={{ color: tone(r[7]) }}>{pct(r[7])}</span>
                </button>
                {isOpen && (
                  <div className="px-1 sm:px-5 pb-5">
                    {!runs && <p className="text-sm py-6" style={{ color: MUTED }}>{isEn ? 'Loading the history…' : 'Cargando la historia…'}</p>}
                    {runs && (!priced || priced.length === 0) && <p className="text-sm py-6" style={{ color: MUTED }}>{isEn ? 'No history for this product yet.' : 'Todavía no hay historia para este producto.'}</p>}
                    {runs && priced && priced.length > 0 && (
                      <>
                        <StepChart runs={runs} dates={data.dates} loc={loc} color={st.color} />
                        <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs mt-2" style={{ color: MUTED }}>
                          <span>{isEn ? 'Lowest' : 'Mínimo'}: <b style={{ color: INK }}>S/ {money(Math.min(...priced.map(x => x[1])))}</b></span>
                          <span>{isEn ? 'Highest' : 'Máximo'}: <b style={{ color: INK }}>S/ {money(Math.max(...priced.map(x => x[1])))}</b></span>
                          <span>{isEn ? 'Since first reading' : 'Desde la primera lectura'} ({day(data.dates[r[9]])}): <b style={{ color: tone(r[8]) }}>{pct(r[8])}</b></span>
                          <span>{priced.filter((r,i)=>i>0 && r[1]!==priced[i-1][1]).length} {isEn ? 'price changes' : 'cambios de precio'}</span>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3 mt-3">
          <p className="text-xs" style={{ color: MUTED }}>
            {isEn
              ? `Showing ${nf(Math.min(shown, rows.length))} of ${nf(rows.length)} products. Click a row to see its price history.`
              : `Se muestran ${nf(Math.min(shown, rows.length))} de ${nf(rows.length)} productos. Haz clic en una fila para ver la historia de su precio.`}
          </p>
          {shown < rows.length && (
            <button onClick={() => setShown(shown + PAGE)} className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
              {isEn ? 'Show 100 more' : 'Ver 100 más'}
            </button>
          )}
        </div>

        <section className="pt-8 mt-10" style={{ borderTop: `1px solid ${RULE}` }}>
          <h2 className="text-2xl mb-3" style={{ fontFamily: SERIF }}>{isEn ? 'About the prices' : 'Sobre los precios'}</h2>
          <p className="leading-relaxed max-w-2xl mb-3" style={{ color: '#4A4E5C' }}>
            {isEn
              ? `Prices published on each chain's website, read every day since ${day(data.metadata.first_date)}. They can differ from a physical store. Published promotions are included, card and loyalty discounts are not.`
              : `Precios publicados en la web de cada cadena, leídos cada día desde el ${day(data.metadata.first_date)}. Pueden diferir de los de una tienda física. Se incluyen las promociones publicadas, no los descuentos con tarjeta ni de programas de puntos.`}
          </p>
          <p className="leading-relaxed max-w-2xl mb-5" style={{ color: '#4A4E5C' }}>
            {isEn
              ? 'The change compares today with 7 or 30 days ago. A promotion that ends shows up as an increase.'
              : 'La variación compara el precio de hoy con el de hace 7 o 30 días. Una promoción que termina aparece como un aumento.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/estadisticas/precios-diarios" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
              {isEn ? 'Supermarket prices' : 'Precios en supermercados'}
            </Link>
            <Link href="/estadisticas/precios-diarios/mayoristas/productos" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
              {isEn ? 'Wholesale market products' : 'Productos de mercados mayoristas'}
            </Link>
            <a href="/assets/data/supermarket_products.json" download className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>JSON</a>
          </div>
        </section>
      </div>
    </div>
  );
}
