'use client';

/* Note: dengue cases against the repellents left on the online shelves. Two charts on one time axis, never two scales
   on one chart. The text uses the figures of the day it was published (d); the charts
   follow the nightly file (live). */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { num } from '../../lib/fmt';

const INK = '#2D3142', SOFT = '#5F605B', BODY = '#3A3D4A', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B', BG = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
interface P { d: string; n: number }
export interface Note {
  generated_at: string; stock: P[]; dengue: P[]; peak: P; last: P & { plazavea: number; metro: number; wong: number };
  low?: P; brands?: [string, number, number][]; same?: [string, string, string, number, number][]; regular: { products: number; median: number; max: number };
  pharmacies: { name: string; date: string; repellents: number; in_stock: number; all_in_stock_pct: number }[];
  dengue_meta: { cases_year: number; cases_last_year_same_weeks: number; deaths: number; cut_date: string };
}
const L = 8, R = 8;
const T0 = Date.UTC(2026, 1, 8);

export default function RepelentesView({ d, live, en }: { d: Note; live: Note; en: boolean }) {
  // narrower canvas on phones, so the chart text keeps a readable size
  const [small, setSmall] = useState(false);
  useEffect(() => { const q = window.matchMedia('(max-width: 640px)'), f = () => setSmall(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  const W = small ? 420 : 900;
  const t = (s: string) => Date.parse(s + 'T00:00:00Z');
  const day = (s: string) => { const [, m, x] = s.split('-').map(Number); return en ? `${MON[m - 1]} ${x}` : `${x} de ${MES[m - 1]}`; };
  const T1 = Math.max(t(live.last.d), t(live.dengue[live.dengue.length - 1].d) + 6 * 864e5);
  const sx = (ms: number) => L + ((ms - T0) / (T1 - T0)) * (W - L - R);
  const weeks = live.dengue.filter(w => t(w.d) >= T0);
  const [at, setAt] = useState<number | null>(null);
  const near = (a: P[], ms: number, half = 0) => a.reduce((b, p) => Math.abs(t(p.d) + half - ms) < Math.abs(t(b.d) + half - ms) ? p : b);
  const s = at == null ? live.last : near(live.stock, at), w = at == null ? weeks[weeks.length - 1] : near(weeks, at, 3.5 * 864e5);
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const b = e.currentTarget.getBoundingClientRect(); const v = ((e.clientX - b.left) / b.width) * W; setAt(T0 + ((v - L) / (W - L - R)) * (T1 - T0)); };
  const H1 = 250, H2 = 230, top = 22, base = 28;
  const dm = Math.max(...weeks.map(x => x.n)) * 1.08, sm = Math.max(...live.stock.map(x => x.n)) * 1.12;
  const y1 = (v: number) => top + (1 - v / dm) * (H1 - top - 4), y2 = (v: number) => top + (1 - v / sm) * (H2 - top - base);
  const bw = sx(T0 + 7 * 864e5) - sx(T0);
  const months = Array.from({ length: 11 }, (_, i) => Date.UTC(2026, i + 1, 1)).filter(m => m >= T0 - 8 * 864e5 && m <= T1);
  const m = d.dengue_meta, times = m.cases_year / m.cases_last_year_same_weeks;
  const n = (v: number, k = 0) => num(en, v, k), soles = (v: number) => `S/ ${num(en, v, 2)}`;
  const P = ({ children }: { children: React.ReactNode }) => <p className="text-[18px] mb-5 max-w-[680px]" style={{ color: BODY, lineHeight: 1.65 }}>{children}</p>;
  const H = ({ children }: { children: React.ReactNode }) => <h2 className="mt-10 mb-3 max-w-[680px]" style={{ fontFamily: SERIF, fontSize: '1.7rem', lineHeight: 1.2 }}>{children}</h2>;
  const low = d.low ?? d.last, brands = d.brands ?? [], bmax = Math.max(...brands.map(x => x[1]), 1);
  const same = d.same ?? [], pmax = Math.max(...same.map(x => x[4]), 1);

  return (
    <article style={{ background: BG, color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Health and prices' : 'Salud y precios'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{en ? 'Dengue rises and repellents sell out in online stores' : 'El dengue sube y los repelentes se agotan en las tiendas en línea'}</h1>
        <p className="text-[20px] mb-3 max-w-[740px]" style={{ color: BODY, lineHeight: 1.5 }}>
          {en ? <>On {day(d.peak.d)} the online stores of Plaza Vea, Metro and Wong had {d.peak.n} repellent products in stock between them. On {day(low.d)} there were {low.n} left, and on {day(d.last.d)}, after some restocking, {d.last.n}.</>
              : <>El {day(d.peak.d)}, las tiendas en línea de Plaza Vea, Metro y Wong sumaban {d.peak.n} productos repelentes con stock. El {day(low.d)} quedaban {low.n} y el {day(d.last.d)}, después de que repusieron algunos, había {d.last.n}.</>}
        </p>
        <p className="text-[14px] mb-8" style={{ color: SOFT }}>{en ? `Qhawarina · December 17, 2026 ` : `Qhawarina · 17 de diciembre de 2026 `}</p>

        <figure className="mb-10">
          <video src="/assets/video/repelentes-anaquel.mp4" className="w-full rounded-2xl" style={{ maxWidth: 520, border: `1px solid ${RULE}` }} autoPlay muted loop playsInline controls aria-label={en ? 'The repellent shelves of the three chains emptying day by day' : 'Los anaqueles de repelentes de las tres cadenas se vacían día por día'} />
          <figcaption className="text-[14px] mt-2 max-w-[680px]" style={{ color: SOFT, lineHeight: 1.5 }}>{en ? 'Each bottle is one product, that is, a brand and presentation, and not a unit. A product sold by two chains counts in each.' : 'Cada frasco es un producto, es decir una marca y presentación, y no una unidad. El que se vende en dos cadenas cuenta en cada una.'}</figcaption>
        </figure>
        <figure className="mb-8">
          <p className="text-[16px] font-bold mb-1">{en ? 'Dengue cases each week' : 'Casos de dengue por semana'}<span className="font-normal" style={{ color: SOFT }}>{' · '}{en ? `week of ${day(w.d)}` : `semana del ${day(w.d)}`}: <b style={{ color: INK }}>{n(w.n)}</b></span></p>
          <svg viewBox={`0 0 ${W} ${H1}`} className="w-full h-auto select-none" style={{ touchAction: 'pan-y' }} onPointerMove={move} onPointerLeave={() => setAt(null)} role="img" aria-label={en ? 'Weekly dengue cases in 2026' : 'Casos semanales de dengue en 2026'}>
            {[5000, 10000, 15000].filter(v => v < dm).map(v => <g key={v}><line x1={L} x2={W - R} y1={y1(v)} y2={y1(v)} stroke={INK} strokeOpacity="0.1" /><text x={L} y={y1(v) - 5} fontSize="15" fill={SOFT}>{n(v)}</text></g>)}
            {weeks.map(x => <rect key={x.d} x={sx(t(x.d)) + 1} width={Math.max(1, bw - (small ? 1 : 2))} y={y1(x.n)} height={Math.max(0, H1 - 4 - y1(x.n))} fill={TERRA} opacity={x.d === w.d || at == null ? 1 : 0.5} rx="1.5" />)}
            <line x1={L} x2={W - R} y1={H1 - 4} y2={H1 - 4} stroke={INK} strokeOpacity="0.5" />
            <text x={L + 70} y={top - 4} fontSize="15" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
          </svg>
          <p className="text-[16px] font-bold mt-4 mb-1">{en ? 'Repellent products in stock in the three chains' : 'Productos repelentes con stock en las tres cadenas'}<span className="font-normal" style={{ color: SOFT }}>{' · '}{day(s.d)}: <b style={{ color: INK }}>{s.n}</b></span></p>
          <svg viewBox={`0 0 ${W} ${H2}`} className="w-full h-auto select-none" style={{ touchAction: 'pan-y' }} onPointerMove={move} onPointerLeave={() => setAt(null)} role="img" aria-label={en ? 'Repellents in stock by day' : 'Repelentes en stock por día'}>
            {[10, 20, 30].filter(v => v < sm).map(v => <g key={v}><line x1={L} x2={W - R} y1={y2(v)} y2={y2(v)} stroke={INK} strokeOpacity="0.1" /><text x={L} y={y2(v) - 5} fontSize="15" fill={SOFT} stroke={BG} strokeWidth="4" paintOrder="stroke">{v}</text></g>)}
            <path d={`M${live.stock.map(p => `${sx(t(p.d)).toFixed(1)},${y2(p.n).toFixed(1)}`).join('L')}L${sx(t(live.last.d)).toFixed(1)},${y2(0)}L${sx(t(live.stock[0].d)).toFixed(1)},${y2(0)}Z`} fill={TEAL} opacity="0.14" />
            <path d={`M${live.stock.map(p => `${sx(t(p.d)).toFixed(1)},${y2(p.n).toFixed(1)}`).join('L')}`} fill="none" stroke={TEAL} strokeWidth="3" strokeLinejoin="round" />
            <line x1={L} x2={W - R} y1={y2(0)} y2={y2(0)} stroke={INK} strokeOpacity="0.5" />
            <circle cx={sx(t(s.d))} cy={y2(s.n)} r="6" fill={TEAL} stroke={BG} strokeWidth="2" />
            {at != null && <line x1={sx(t(s.d))} x2={sx(t(s.d))} y1={top} y2={y2(0)} stroke={INK} strokeOpacity="0.3" />}
            {months.map((x, i) => i % (small ? 3 : 2) === 0 && <text key={x} x={Math.max(sx(x), L + 18)} y={H2 - 7} fontSize="15" fill={SOFT} textAnchor="middle">{(en ? MON : MES)[new Date(x).getUTCMonth()].slice(0, 3)}</text>)}
          </svg>
          <figcaption className="text-[14px] mt-3 max-w-[760px]" style={{ color: SOFT, lineHeight: 1.5 }}>
            {en ? 'Confirmed and probable cases by week of first symptoms, CDC-MINSA. The latest weeks can still rise as reports come in. Repellents: different products of the brands sold by Plaza Vea, Metro and Wong with stock in their online store, read every night by Qhawarina. Days when a store could not be read in full are left out.'
                : 'Casos confirmados y probables según la semana en que empezaron los síntomas, CDC-MINSA. Las últimas semanas todavía pueden subir, porque los reportes siguen llegando. Los repelentes son productos de las marcas que venden Plaza Vea, Metro y Wong con stock en su tienda en línea, que Qhawarina revisa cada noche. Hay días en que una tienda no se pudo leer completa.'}
          </figcaption>
        </figure>

        <P>{en ? <>Up to {day(m.cut_date)} Peru had {n(m.cases_year)} confirmed and probable dengue cases, {n(times, 1)} times those of the same weeks of 2025, and {n(m.deaths)} deaths. Cases began to climb fast in October and repellents sold out weeks later, so that on {day(low.d)} Plaza Vea had none in stock in its online store. It was not the first time, since it had also run out in September and had them again in October, while at Metro and Wong the sharp fall came in December.</>
               : <>Hasta el {day(m.cut_date)} el Perú registró {n(m.cases_year)} casos de dengue entre confirmados y probables, {n(times, 1)} veces los de las mismas semanas de 2025, y {n(m.deaths)} muertes. Los casos empezaron a subir con fuerza en octubre y los repelentes se agotaron semanas después, de modo que el {day(low.d)} Plaza Vea no tenía ninguno con stock en su tienda en línea. No era la primera vez, porque también se había quedado sin repelentes en septiembre y volvió a tener en octubre, mientras que en Metro y Wong la caída fuerte llegó en diciembre.</>}</P>
        <P>{en ? <>On {day(d.pharmacies[0].date)} Inkafarma and Mifarma had no stock either of any of the {d.pharmacies[0].repellents} and {d.pharmacies[1].repellents} repellents listed on their websites, although {d.pharmacies[0].all_in_stock_pct}% and {d.pharmacies[1].all_in_stock_pct}% of all their products were available.</>
               : <>Inkafarma y Mifarma tampoco tenían stock el {day(d.pharmacies[0].date)} de ninguno de los {d.pharmacies[0].repellents} y {d.pharmacies[1].repellents} repelentes que aparecen en sus webs, aunque el {d.pharmacies[0].all_in_stock_pct}% y el {d.pharmacies[1].all_in_stock_pct}% de todos sus productos sí estaban disponibles.</>}</P>

        <H>{en ? 'Brands' : 'Marcas'}</H>
        <P>{en ? <>OFF! had {brands[0]?.[1]} of the {d.peak.n} products in stock on {day(d.peak.d)} and {brands[0]?.[2]} of the {d.last.n} left on {day(d.last.d)}, while Floresta, Family & Care and Premier had run out.</>
               : <>OFF! tenía {brands[0]?.[1]} de los {d.peak.n} productos con stock el {day(d.peak.d)} y {brands[0]?.[2]} de los {d.last.n} que quedaban el {day(d.last.d)}, mientras que Floresta, Family & Care y Premier ya no tenían ninguno.</>}</P>
        <figure className="mb-8 max-w-[680px]">
          {brands.map(([b, u, v]) => (
            <div key={b} className="grid grid-cols-[112px,1fr] items-center py-2" style={{ borderTop: `1px solid ${RULE}` }}>
              <span className="text-[16px]">{b}</span>
              <span>{[[u, '#B9B3A8'], [v, TERRA]].map(([x, c]) => <span key={c as string} className="flex items-center gap-2 text-[14px] leading-5"><span className="h-3 rounded-r" style={{ width: `${((x as number) / bmax) * 85}%`, background: c as string }} /><b className="tabular-nums">{x as number}</b></span>)}</span>
            </div>))}
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] mt-2" style={{ color: SOFT }}>
            {[['#B9B3A8', day(d.peak.d)], [TERRA, day(d.last.d)]].map(([c, l]) => <span key={l} className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-sm" style={{ background: c }} />{l}</span>)}
          </div>
        </figure>

        <H>{en ? 'Prices' : 'Precios'}</H>
        <P>{en ? <>The regular price of {d.regular.products} repellents on sale since February at Plaza Vea, Metro and Wong rose {n(d.regular.median)}% in the typical case and {n(d.regular.max)}% in the one that rose most, leaving offers aside. The nine products on sale in late November that had stock at some point between December 14 and 16 keep the same regular price, although offers are gone. On {day(d.peak.d)} eight of the 27 products were discounted and by mid December none was.</>
               : <>El precio regular de {d.regular.products} repelentes que están a la venta desde febrero en Plaza Vea, Metro y Wong subió {n(d.regular.median)}% en el caso típico y {n(d.regular.max)}% en el que más subió, sin contar las ofertas. Los nueve productos que se vendían a fines de noviembre y tuvieron stock entre el 14 y el 16 de diciembre mantienen el mismo precio regular, aunque se acabaron las ofertas, porque el {day(d.peak.d)} estaban rebajados ocho de los 27 productos y a mediados de diciembre ninguno.</>}</P>
        <figure className="mb-8 max-w-[680px]">
          {same.map(x => (
            <div key={x[0] + x[2]} className="py-3" style={{ borderTop: `1px solid ${RULE}` }}>
              <p className="text-[16px] mb-1.5 flex justify-between gap-3"><span>{en ? x[1] : x[0]}</span><span style={{ color: SOFT }}>{x[2]}</span></p>
              {[[x[3], '#B9B3A8'], [x[4], TERRA]].map(([v, c]) => <span key={c as string} className="flex items-center gap-2 text-[14px] leading-6"><span className="h-3 rounded-r" style={{ width: `${((v as number) / pmax) * 78}%`, background: c as string }} /><b className="tabular-nums">{soles(v as number)}</b></span>)}
            </div>))}
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] mt-2" style={{ color: SOFT }}>
            {[['#B9B3A8', en ? 'November 27' : '27 de noviembre'], [TERRA, en ? 'December 14 to 16' : '14 al 16 de diciembre']].map(([c, l]) => <span key={l} className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-sm" style={{ background: c }} />{l}</span>)}
          </div>
        </figure>
        <P>{en ? <>On Plaza Vea’s website two outside sellers did raise the price of a box of 20 Bubble sachets from S/ 38 to S/ 49 on December 12. <a href="https://elcomercio.pe/lima/sucesos/el-dengue-dispara-la-demanda-de-repelentes-cuanto-han-subido-los-precios-y-tres-especialistas-desmitifican-remedios-caseros-noticia/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: LINK }}>El Comercio</a> reported on December 15 that a repellent that cost about 10 soles now sells for 25, without giving the brand, and according to <a href="https://www.infobae.com/peru/2026/12/13/supermercado-en-lima-limita-la-compra-de-repelentes-pastillas-y-liquidos-antimosquitos-que-transmiten-el-dengue-ante-escasez-de-estos-productos/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: LINK }}>Infobae</a> a Metro store limits purchases to two per family.</>
               : <>En la web de Plaza Vea dos vendedores externos sí subieron el precio de una caja de 20 sachets Bubble de S/ 38 a S/ 49 el 12 de diciembre. <a href="https://elcomercio.pe/lima/sucesos/el-dengue-dispara-la-demanda-de-repelentes-cuanto-han-subido-los-precios-y-tres-especialistas-desmitifican-remedios-caseros-noticia/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: LINK }}>El Comercio</a> informó el 15 de diciembre que un repelente que costaba cerca de S/ 10 ahora se vende a S/ 25, aunque no precisa la marca, y según <a href="https://www.infobae.com/peru/2026/12/13/supermercado-en-lima-limita-la-compra-de-repelentes-pastillas-y-liquidos-antimosquitos-que-transmiten-el-dengue-ante-escasez-de-estos-productos/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: LINK }}>Infobae</a> una tienda de Metro limita la compra a dos por familia.</>}</P>
        <P>{en ? 'Qhawarina checks online stores, so some branches may still have repellents. The charts are updated every night and the text is from December 17.' : 'Qhawarina revisa las tiendas en línea, así que es posible que en algunos locales todavía queden repelentes. Los gráficos se actualizan cada noche y el texto es del 17 de diciembre.'}</P>
        <p className="text-[16px] mt-8"><Link href="/estadisticas/dengue" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Dengue by department' : 'El dengue en cada departamento'}</Link>{' · '}<Link href="/publicaciones" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'More notes' : 'Más notas'}</Link></p>
      </div>
    </article>
  );
}
