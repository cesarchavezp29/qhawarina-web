'use client';

/* Your basket: the reader chooses products and kilos, and the page prices the same basket today and on an earlier date.
   Quantities are held fixed, so the change is the change in prices: 100 * (sum q*p_today / sum q*p_then - 1).
   Nothing leaves the browser: the basket is kept in localStorage. */
import { publicNames } from '../components/publicName';
import { useEffect, useMemo, useState } from 'react';
import FoodIcon from '@/app/components/FoodIcon';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { LiveChart } from '../components/home/HomeLive';
import { num } from '../lib/fmt';

interface Product { id: string; name: string; name_en?: string; market?: string; group: string; price: number; price_date: string; start: number; prices: (number | null)[] }
interface Data { metadata: { last_date: string }; dates: string[]; products: Product[] }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DFD6', PAPER = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
const CARRY = 21;                     // a quote stands in for at most 21 days, as in the wholesale index
const KEY = 'qhawarina-canasta-v1';
const DEFAULT: [string, number][] = [['Papa canchan', 2], ['Pollo eviscerado', 2], ['Huevo', 1], ['Cebolla cabeza roja', 1], ['Tomate', 1], ['Limón sutil cajon', 0.5], ['Zanahoria', 1], ['Plátano seda (selva)', 1]];
const GROUPS: [string, string, string][] = [['', 'Todos', 'All'], ['tuberculos', 'Papas y tubérculos', 'Potatoes and tubers'], ['hortalizas', 'Verduras', 'Vegetables'], ['frutas', 'Frutas', 'Fruit'], ['aves', 'Pollo y huevo', 'Chicken and eggs'], ['cereales', 'Granos', 'Grains'], ['condimentos', 'Condimentos', 'Seasoning']];
const PERIODS: [number, string, string][] = [[7, 'Hace una semana', 'A week ago'], [30, 'Hace un mes', 'A month ago'], [365, 'Hace un año', 'A year ago']];

export default function CanastaPage() {
  const en = useLocale() === 'en';
  const soles = (v: number) => `S/ ${num(en, v, 2)}`;
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [days, setDays] = useState(30);
  const [group, setGroup] = useState('');
  const [q, setQ] = useState('');
  const names = useMemo(() => (data ? publicNames(data.products) : {}), [data]);
  const short = (p: Product) => (en && p.name_en ? p.name_en : names[p.id] ?? p.name);

  useEffect(() => {
    fetch(`/assets/data/midagri_products.json?v=${new Date().toISOString().slice(0, 10)}`)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: Data) => {
        setData(d);
        let saved: Record<string, number> | null = null;
        try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
        const ids = new Set(d.products.map(p => p.id));
        if (saved && Object.keys(saved).some(k => ids.has(k))) { setQty(Object.fromEntries(Object.entries(saved).filter(([k, v]) => ids.has(k) && v > 0))); return; }
        setQty(initial(d));
      }).catch(() => setFailed(true));
  }, []);
  useEffect(() => { if (data) try { localStorage.setItem(KEY, JSON.stringify(qty)); } catch { /* private mode: the basket just is not kept */ } }, [qty, data]);

  // every product on one calendar, each quote carried forward at most CARRY days
  const filled = useMemo(() => {
    if (!data) return {} as Record<string, (number | null)[]>;
    const out: Record<string, (number | null)[]> = {};
    for (const p of data.products) {
      const row: (number | null)[] = new Array(data.dates.length).fill(null);
      let last: number | null = null, age = 0;
      for (let i = p.start; i < data.dates.length; i++) {
        const v = p.prices[i - p.start];
        if (v != null) { last = v; age = 0; } else age++;
        row[i] = last != null && age <= CARRY ? last : null;
      }
      out[p.id] = row;
    }
    return out;
  }, [data]);

  const chosen = useMemo(() => (data ? data.products.filter(p => (qty[p.id] ?? 0) > 0) : []), [data, qty]);
  const cost = useMemo(() => {
    if (!data || !chosen.length) return [] as (number | null)[];
    return data.dates.map((_, i) => {
      let s = 0;
      for (const p of chosen) { const v = filled[p.id][i]; if (v == null) return null; s += v * qty[p.id]; }
      return s;
    });
  }, [data, chosen, filled, qty]);

  if (failed) return <div className="min-h-screen flex items-center justify-center" style={{ background: PAPER }}><p style={{ color: TERRA }}>{en ? 'The prices could not be loaded.' : 'No se pudieron cargar los precios.'}</p></div>;
  if (!data) return <div className="min-h-screen" style={{ background: PAPER }} />;

  let iNow = cost.length - 1;
  while (iNow >= 0 && cost[iNow] == null) iNow--;
  const target = iNow >= 0 ? new Date(new Date(`${data.dates[iNow]}T12:00:00`).getTime() - days * 864e5).toISOString().slice(0, 10) : '';
  let iThen = -1;
  for (let i = iNow; i >= 0; i--) if (data.dates[i] <= target && cost[i] != null) { iThen = i; break; }
  const now = iNow >= 0 ? (cost[iNow] as number) : null, then = iThen >= 0 ? (cost[iThen] as number) : null;
  const change = now != null && then ? 100 * (now / then - 1) : null;
  const parts = iNow >= 0 && iThen >= 0 ? chosen.map(p => ({ p, diff: qty[p.id] * ((filled[p.id][iNow] as number) - (filled[p.id][iThen] as number)) })).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)) : [];
  const maxDiff = Math.max(...parts.map(x => Math.abs(x.diff)), 0.01);
  const series = cost.map((v, i) => ({ d: data.dates[i], v })).filter((x): x is { d: string; v: number } => x.v != null).slice(-400);
  const longDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(en ? 'en-US' : 'es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  const recentCut = new Date(new Date(`${data.metadata.last_date}T12:00:00`).getTime() - 7 * 864e5).toISOString().slice(0, 10);
  const needle = q.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const list = data.products
    // quoted in the last week: the poultry and wholesale bulletins arrive at different hours
    .filter(p => p.price_date >= recentCut || (qty[p.id] ?? 0) > 0)
    .filter(p => (!group || p.group === group) && (!needle || `${p.name} ${p.name_en ?? ''}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(needle)))
    .sort((a, b) => ((qty[b.id] ?? 0) > 0 ? 1 : 0) - ((qty[a.id] ?? 0) > 0 ? 1 : 0) || short(a).localeCompare(short(b), en ? 'en' : 'es'));
  const bump = (id: string, d: number) => setQty(c => { const v = Math.max(0, Math.round(((c[id] ?? 0) + d) * 2) / 2); const n = { ...c }; if (v > 0) n[id] = v; else delete n[id]; return n; });
  const chip = (on: boolean) => ({ background: on ? INK : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? INK : RULE}` });
  const up = (change ?? 0) > 0;

  return (
    <div style={{ background: PAPER, color: INK }}>
      <div className="max-w-[1200px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Prices and inflation' : 'Precios e inflación'}</p>
        <h1 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'Basket calculator' : 'Calculadora de canasta'}
        </h1>
        <p className="max-w-2xl mb-8" style={{ fontSize: '1.0625rem', lineHeight: 1.6, color: '#3A3D4A' }}>
          {en ? 'Choose your foods and quantities to compare the cost of your basket.' : 'Elige tus alimentos y cantidades para comparar el costo de tu canasta.'}<br />
          <span className="text-[14px]" style={{ color: SOFT }}>{en ? 'Lima wholesale prices, except chicken, which uses retail market prices. Source: MIDAGRI.' : 'Precios mayoristas de Lima, excepto el pollo, que usa precios de mercados minoristas. Fuente: MIDAGRI.'}</span>
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr),minmax(0,1.05fr)] gap-12 items-start">
          {/* ── the result ── */}
          <div className="lg:sticky lg:top-24 lg:order-2">
            {now == null ? (
              <p className="text-[17px] p-6 rounded-2xl" style={{ background: 'white', border: `1px solid ${RULE}` }}>{en ? 'Add a product to start.' : 'Agrega un producto para empezar.'}</p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label={en ? 'Compare with' : 'Comparar con'}>
                  {PERIODS.map(([n, es, e2]) => <button key={n} onClick={() => setDays(n)} className="text-[15px] px-4 py-1.5 rounded-full font-semibold" style={chip(days === n)}>{en ? e2 : es}</button>)}
                </div>
                <div className="grid grid-cols-2 gap-6 pb-5 mb-5" style={{ borderBottom: `1px solid ${RULE}` }}>
                  <div>
                    <p className="text-[13px] tracking-[0.12em] uppercase font-bold mb-1" style={{ color: SOFT }}>{en ? 'Today' : 'Hoy'}</p>
                    <p style={{ fontFamily: SERIF, fontSize: 'clamp(2.4rem, 6vw, 3.4rem)', lineHeight: 1 }}>{soles(now)}</p>
                    <p className="text-[13px] mt-1" style={{ color: SOFT }}>{longDate(data.dates[iNow])}</p>
                  </div>
                  <div>
                    <p className="text-[13px] tracking-[0.12em] uppercase font-bold mb-1" style={{ color: SOFT }}>{en ? 'Then' : 'Antes'}</p>
                    <p style={{ fontFamily: SERIF, fontSize: 'clamp(2.4rem, 6vw, 3.4rem)', lineHeight: 1, color: SOFT }}>{then != null ? soles(then) : '—'}</p>
                    <p className="text-[13px] mt-1" style={{ color: SOFT }}>{iThen >= 0 ? longDate(data.dates[iThen]) : (en ? 'No prices for every product on that date' : 'Sin precio de todos los productos en esa fecha')}</p>
                  </div>
                </div>
                {change != null && (
                  <p className="mb-6" style={{ fontSize: '1.25rem', lineHeight: 1.45 }}>
                    {en ? 'The same basket costs ' : 'La misma canasta cuesta '}
                    <b style={{ color: Math.abs(change) < 0.05 ? INK : up ? TERRA : TEAL, fontSize: '1.6rem' }}>{Math.abs(change) < 0.05 ? (en ? 'the same' : 'lo mismo') : `${num(en, Math.abs(change), 2)}% ${up ? (en ? 'more' : 'más') : (en ? 'less' : 'menos')}`}</b>
                    {Math.abs(change) >= 0.05 && then != null && <> ({up ? '+' : '−'}{soles(Math.abs(now - then))})</>}.
                  </p>
                )}
                {parts.length > 0 && (
                  <div className="mb-8">
                    <p className="text-[15px] font-semibold mb-2">{en ? 'What explains the change, in soles' : 'Qué explica el cambio, en soles'}</p>
                    {parts.slice(0, 8).map(({ p, diff }) => (
                      <div key={p.id} className="grid grid-cols-[minmax(0,150px),1fr,70px] items-center gap-2 py-1 text-[15px]">
                        <span className="truncate">{short(p)}</span>
                        <span className="relative h-4">
                          <span className="absolute top-0 bottom-0 w-px" style={{ left: '50%', background: INK, opacity: 0.4 }} />
                          <span className="absolute top-0.5 bottom-0.5 rounded-sm" style={{ background: diff >= 0 ? TERRA : TEAL, left: diff >= 0 ? '50%' : `${50 - (Math.abs(diff) / maxDiff) * 50}%`, width: `${(Math.abs(diff) / maxDiff) * 50}%`, transition: 'all .4s ease' }} />
                        </span>
                        <span className="tabular-nums text-right font-semibold">{diff >= 0 ? '+' : '−'}{num(en, Math.abs(diff), 2)}</span>
                      </div>
                    ))}
                  </div>
                )}
                {series.length > 30 && (
                  <>
                    <p className="text-[15px] font-semibold mb-1">{en ? 'The cost of your basket, day by day' : 'El costo de tu canasta, día a día'}</p>
                    <LiveChart id={`basket-${chosen.map(p => p.id + qty[p.id]).join('|')}`} points={series} en={en} dec={2} pre="S/ " height={260}
                      spans={[[30, en ? '1 month' : '1 mes'], [90, en ? '3 months' : '3 meses'], [0, en ? 'A year' : 'Un año']]} />
                  </>
                )}
                <p className="text-[13px] mt-3" style={{ color: SOFT, lineHeight: 1.5 }}>
                  {en ? 'Quantities stay fixed in the comparison. If a price is missing, that day is not priced. Your selection is kept in this browser.' : 'Las cantidades se mantienen fijas en la comparación. Si falta un precio, ese día no se calcula. Tu selección se guarda en este navegador.'}
                </p>
              </>
            )}
          </div>

          {/* ── the products ── */}
          <div className="lg:order-1">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 style={{ fontFamily: SERIF, fontSize: '1.5rem' }}>{en ? `Your products (${chosen.length})` : `Tus productos (${chosen.length})`}</h2>
              <button onClick={() => setQty(initial(data))} className="text-[14px] font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Reset the basket' : 'Restablecer la canasta'}</button>
            </div>
            <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={en ? 'Search a product…' : 'Busca un producto…'} aria-label={en ? 'Search a product' : 'Buscar un producto'}
              className="w-full px-4 py-3 rounded-full outline-none mb-3" style={{ background: 'white', border: `1.5px solid ${INK}`, fontSize: '1rem' }} />
            <div className="flex flex-wrap gap-2 mb-4">
              {GROUPS.map(([g, es, e2]) => <button key={g} onClick={() => setGroup(g)} className="text-[14px] px-3 py-1 rounded-full" style={chip(group === g)}>{en ? e2 : es}</button>)}
            </div>
            <div className="max-h-[560px] overflow-y-auto pr-1" style={{ borderTop: `1px solid ${RULE}` }}>
              {list.map(p => {
                const n = qty[p.id] ?? 0;
                return (
                  <div key={p.id} className="flex items-center justify-between gap-3 py-2.5" style={{ borderBottom: `1px solid ${RULE}`, background: n > 0 ? '#FFF6EE' : 'transparent' }}>
                    <FoodIcon name={p.name} size={34} className="ml-1" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[16px] truncate" style={{ fontWeight: n > 0 ? 700 : 400 }}>{short(p)}</p>
                      <p className="text-[13px]" style={{ color: SOFT }}>{soles(p.price)} {en ? 'a kilo' : 'el kilo'}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 pr-1">
                      <button onClick={() => bump(p.id, -0.5)} disabled={n === 0} aria-label={en ? `Less ${short(p)}` : `Menos ${short(p)}`}
                        className="w-9 h-9 rounded-full text-xl leading-none" style={{ border: `1px solid ${RULE}`, background: 'white', opacity: n === 0 ? 0.35 : 1 }}>−</button>
                      <span className="w-14 text-center tabular-nums text-[15px]" style={{ fontWeight: n > 0 ? 700 : 400 }}>{num(en, n, n % 1 ? 1 : 0)} kg</span>
                      <button onClick={() => bump(p.id, 0.5)} aria-label={en ? `More ${short(p)}` : `Más ${short(p)}`}
                        className="w-9 h-9 rounded-full text-xl leading-none" style={{ background: TERRA, color: 'white' }}>+</button>
                    </div>
                  </div>
                );
              })}
              {!list.length && <p className="py-6 text-[15px]" style={{ color: SOFT }}>{en ? 'No product with that name.' : 'Ningún producto con ese nombre.'}</p>}
            </div>
            <p className="text-[14px] mt-4">
              <Link href="/estadisticas/precios-diarios/mayoristas/productos" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'See every wholesale price' : 'Ver todos los precios mayoristas'}</Link>
              <span className="mx-2" style={{ color: SOFT }}>·</span>
              <Link href="/precios" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Supermarket prices' : 'Precios de supermercado'}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function initial(d: Data): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [start, kg] of DEFAULT) {
    const hits = d.products.filter(p => p.name.toLowerCase().startsWith(start.toLowerCase()) && p.price_date >= new Date(new Date(`${d.metadata.last_date}T12:00:00`).getTime() - 7 * 864e5).toISOString().slice(0, 10)).sort((a, b) => b.prices.length - a.prices.length || a.name.localeCompare(b.name));
    if (hits[0]) out[hits[0].id] = kg;
  }
  return out;
}
