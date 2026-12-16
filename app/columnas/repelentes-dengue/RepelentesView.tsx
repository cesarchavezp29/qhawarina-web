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
  shelf: { d: string; p: number }[]; regular: { products: number; median: number; max: number };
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
  const pharmNone = d.pharmacies.every(p => p.in_stock === 0);
  const P = ({ children }: { children: React.ReactNode }) => <p className="text-[18px] mb-5 max-w-[680px]" style={{ color: BODY, lineHeight: 1.65 }}>{children}</p>;
  const H = ({ children }: { children: React.ReactNode }) => <h2 className="mt-10 mb-3 max-w-[680px]" style={{ fontFamily: SERIF, fontSize: '1.7rem', lineHeight: 1.2 }}>{children}</h2>;
  const shelf = live.shelf, H3 = 240, pm = Math.max(...shelf.map(x => x.p)) * 1.15, y3 = (v: number) => top + (1 - v / pm) * (H3 - top - base);
  const mid = 3.5 * 864e5, k = at == null ? shelf[shelf.length - 1] : shelf.reduce((b, x) => Math.abs(t(x.d) + mid - at) < Math.abs(t(b.d) + mid - at) ? x : b);
  const then = d.shelf.find(x => x.d === '2026-11-23') ?? d.shelf[0], now = d.shelf[d.shelf.length - 1];

  return (
    <article style={{ background: BG, color: INK }}>
      <div className="max-w-[900px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Health and prices' : 'Salud y precios'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{en ? 'Dengue rises and repellents vanish from supermarkets' : 'El dengue sube y los repelentes desaparecen de los supermercados'}</h1>
        <p className="text-[20px] mb-3 max-w-[740px]" style={{ color: BODY, lineHeight: 1.5 }}>
          {en ? <>On {day(d.peak.d)} the online stores of Plaza Vea, Metro and Wong had {d.peak.n} skin repellents between them. On {day(d.last.d)} they had {d.last.n}.</>
              : <>El {day(d.peak.d)}, las tiendas en línea de Plaza Vea, Metro y Wong tenían entre las tres {d.peak.n} repelentes para la piel. El {day(d.last.d)} tenían {d.last.n}.</>}
        </p>
        <p className="text-[14px] mb-8" style={{ color: SOFT }}>{en ? `Carlos César Chávez Padilla · December 16, 2026 ` : `Carlos César Chávez Padilla · 16 de diciembre de 2026 `}</p>

        <figure className="mb-8">
          <p className="text-[16px] font-bold mb-1">{en ? 'Dengue cases each week' : 'Casos de dengue por semana'}<span className="font-normal" style={{ color: SOFT }}>{' · '}{en ? `week of ${day(w.d)}` : `semana del ${day(w.d)}`}: <b style={{ color: INK }}>{n(w.n)}</b></span></p>
          <svg viewBox={`0 0 ${W} ${H1}`} className="w-full h-auto select-none" style={{ touchAction: 'pan-y' }} onPointerMove={move} onPointerLeave={() => setAt(null)} role="img" aria-label={en ? 'Weekly dengue cases in 2026' : 'Casos semanales de dengue en 2026'}>
            {[5000, 10000, 15000].filter(v => v < dm).map(v => <g key={v}><line x1={L} x2={W - R} y1={y1(v)} y2={y1(v)} stroke={INK} strokeOpacity="0.1" /><text x={L} y={y1(v) - 5} fontSize="15" fill={SOFT}>{n(v)}</text></g>)}
            {weeks.map(x => <rect key={x.d} x={sx(t(x.d)) + 1} width={Math.max(1, bw - (small ? 1 : 2))} y={y1(x.n)} height={Math.max(0, H1 - 4 - y1(x.n))} fill={TERRA} opacity={x.d === w.d || at == null ? 1 : 0.5} rx="1.5" />)}
            <line x1={L} x2={W - R} y1={H1 - 4} y2={H1 - 4} stroke={INK} strokeOpacity="0.5" />
            <text x={L + 70} y={top - 4} fontSize="15" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
          </svg>
          <p className="text-[16px] font-bold mt-4 mb-1">{en ? 'Repellents in stock in the three chains' : 'Repelentes en stock en las tres cadenas'}<span className="font-normal" style={{ color: SOFT }}>{' · '}{day(s.d)}: <b style={{ color: INK }}>{s.n}</b></span></p>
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
                : 'Casos confirmados y probables según la semana en que empezaron los síntomas, CDC-MINSA. Las últimas semanas todavía pueden subir, porque los reportes siguen llegando. Repelentes: productos distintos de las marcas que venden Plaza Vea, Metro y Wong con stock en su tienda en línea, que Qhawarina revisa cada noche. No se cuentan los días en que una tienda no se pudo leer completa.'}
          </figcaption>
        </figure>

        <P>{en ? <>Peru has {n(m.cases_year)} dengue cases this year up to {day(m.cut_date)}, {n(times, 1)} times those of the same weeks of 2025, and {n(m.deaths)} deaths. Cases began to climb fast in October and the repellents ran out weeks later.</>
               : <>El Perú acumula {n(m.cases_year)} casos de dengue este año hasta el {day(m.cut_date)}, {n(times, 1)} veces los de las mismas semanas de 2025, y {n(m.deaths)} muertes. Los casos empezaron a subir con fuerza en octubre y los repelentes se agotaron semanas después.</>}</P>
        <P>{en ? <>On {day(d.last.d)} Plaza Vea had {d.last.plazavea || 'none'}, Metro {d.last.metro} and Wong {d.last.wong}.{pharmNone ? <> In the online stores of Inkafarma and Mifarma none of the {d.pharmacies[0].repellents} and {d.pharmacies[1].repellents} repellents we found had stock, while {d.pharmacies[0].all_in_stock_pct}% and {d.pharmacies[1].all_in_stock_pct}% of all their products did.</> : null}</>
               : <>El {day(d.last.d)}, Plaza Vea tenía {d.last.plazavea || 'cero'}, Metro {d.last.metro} y Wong {d.last.wong}.{pharmNone ? <> En las tiendas en línea de Inkafarma y Mifarma no había stock de ninguno de los {d.pharmacies[0].repellents} y {d.pharmacies[1].repellents} repelentes que encontramos, aunque el {d.pharmacies[0].all_in_stock_pct}% y el {d.pharmacies[1].all_in_stock_pct}% de todos sus productos sí tenían.</> : null}</>}</P>

        <H>{en ? 'List prices barely rose, but what is left costs more' : 'El precio de lista subió poco, pero lo que queda cuesta más'}</H>
        <P>{en ? <>We compared {d.regular.products} repellents on sale in these three chains since February. Their regular price, before offers, rose {n(d.regular.median)}% in the typical case and {n(d.regular.max)}% in the one that rose most. Finding one is the costly part: the typical repellent in stock went from {soles(then.p)} to {soles(now.p)} per 100 ml between the week of {day(then.d)} and the week of {day(now.d)}. Few products were left, several of them in small bottles for children.</>
               : <>Comparamos {d.regular.products} repelentes a la venta en estas tres cadenas desde febrero. Su precio regular, sin contar ofertas, subió {n(d.regular.median)}% en el caso típico y {n(d.regular.max)}% en el que más subió. Lo caro es lo que queda: el repelente típico con stock pasó de {soles(then.p)} a {soles(now.p)} por cada 100 ml entre la semana del {day(then.d)} y la del {day(now.d)}. Quedaban pocos productos, varios en frascos pequeños para niños.</>}</P>
        <figure className="mb-8">
          <p className="text-[16px] font-bold mb-1">{en ? 'Price per 100 ml of the typical repellent in stock' : 'Precio por 100 ml del repelente típico con stock'}<span className="font-normal" style={{ color: SOFT }}>{' · '}{en ? `week of ${day(k.d)}` : `semana del ${day(k.d)}`}: <b style={{ color: INK }}>{soles(k.p)}</b></span></p>
          <svg viewBox={`0 0 ${W} ${H3}`} className="w-full h-auto select-none" style={{ touchAction: 'pan-y' }} onPointerMove={move} onPointerLeave={() => setAt(null)} role="img" aria-label={en ? 'Weekly price per 100 ml of the repellents in stock' : 'Precio semanal por 100 ml de los repelentes con stock'}>
            {[10, 20].map(v => <g key={v}><line x1={L} x2={W - R} y1={y3(v)} y2={y3(v)} stroke={INK} strokeOpacity="0.1" /><text x={L} y={y3(v) - 5} fontSize="15" fill={SOFT}>S/ {v}</text></g>)}
            <path d={`M${shelf.map(x => `${Math.min(W - R - 6, sx(t(x.d) + mid)).toFixed(1)},${y3(x.p).toFixed(1)}`).join('L')}`} fill="none" stroke={TERRA} strokeWidth="3" strokeLinejoin="round" />
            <line x1={L} x2={W - R} y1={y3(0)} y2={y3(0)} stroke={INK} strokeOpacity="0.5" />
            <circle cx={Math.min(W - R - 6, sx(t(k.d) + mid))} cy={y3(k.p)} r="6" fill={TERRA} stroke={BG} strokeWidth="2" />
            {months.map((x, i) => i % (small ? 3 : 2) === 0 && <text key={x} x={Math.max(sx(x), L + 18)} y={H3 - 7} fontSize="15" fill={SOFT} textAnchor="middle">{(en ? MON : MES)[new Date(x).getUTCMonth()].slice(0, 3)}</text>)}
            <text x={L + 70} y={top - 4} fontSize="15" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
          </svg>
          <figcaption className="text-[14px] mt-2 max-w-[760px]" style={{ color: SOFT, lineHeight: 1.5 }}>{en ? 'Weekly median of the price paid, offers included, for products in stock at Plaza Vea, Metro and Wong.' : 'Mediana semanal del precio de venta, con ofertas, de los productos con stock en Plaza Vea, Metro y Wong.'}</figcaption>
        </figure>
        <P>{en ? <>Outside sellers raised prices too. On Plaza Vea’s site, the box of 20 Bubble sachets went from S/ 38 to S/ 49 on December 12. <a href="https://elcomercio.pe/lima/sucesos/el-dengue-dispara-la-demanda-de-repelentes-cuanto-han-subido-los-precios-y-tres-especialistas-desmitifican-remedios-caseros-noticia/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: LINK }}>El Comercio</a> reported on December 15 that a repellent that cost about 10 soles now goes for 25. Metro limits purchases to two per family in one of its stores, according to <a href="https://www.infobae.com/peru/2026/12/13/supermercado-en-lima-limita-la-compra-de-repelentes-pastillas-y-liquidos-antimosquitos-que-transmiten-el-dengue-ante-escasez-de-estos-productos/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: LINK }}>Infobae</a>.</>
               : <>Los vendedores externos también subieron. En la web de Plaza Vea, la caja de 20 sachets Bubble pasó de S/ 38 a S/ 49 el 12 de diciembre. <a href="https://elcomercio.pe/lima/sucesos/el-dengue-dispara-la-demanda-de-repelentes-cuanto-han-subido-los-precios-y-tres-especialistas-desmitifican-remedios-caseros-noticia/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: LINK }}>El Comercio</a> informó el 15 de diciembre que un repelente que costaba cerca de 10 soles ahora se vende a 25. Una tienda de Metro limita la compra a dos por familia, según <a href="https://www.infobae.com/peru/2026/12/13/supermercado-en-lima-limita-la-compra-de-repelentes-pastillas-y-liquidos-antimosquitos-que-transmiten-el-dengue-ante-escasez-de-estos-productos/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: LINK }}>Infobae</a>.</>}</P>
        <P>{en ? 'We read online stores, so a branch may still have some on the shelf. The charts above are updated every night. The text is from December 16.' : 'Revisamos tiendas en línea, así que un local puede tener todavía algunos en el estante. Los gráficos se actualizan cada noche. El texto es del 16 de diciembre.'}</P>
        <p className="text-[16px] mt-8"><Link href="/estadisticas/dengue" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Dengue by department' : 'El dengue en cada departamento'}</Link>{' · '}<Link href="/publicaciones" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'More notes' : 'Más notas'}</Link></p>
      </div>
    </article>
  );
}
