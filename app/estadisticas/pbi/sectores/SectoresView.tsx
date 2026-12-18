'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../../components/home/HomeLive';
import { num } from '../../../lib/fmt';

interface Sector { id: string; name_es: string; name_en: string; dates: string[]; values: (number | null)[] }
interface Data { total_gdp: { dates: string[]; values: (number | null)[] }; sectors: Sector[] }

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const WHAT: Record<string, { es: string; en: string }> = {
  total: { es: 'Toda la economía: la suma de los sectores.', en: 'The whole economy: the sum of the sectors.' },
  agropecuario: { es: 'Cultivos y ganadería. Depende del clima y del agua.', en: 'Crops and livestock. It depends on weather and water.' },
  pesca: { es: 'Sobre todo anchoveta. Sube y baja con las temporadas de pesca y la temperatura del mar.', en: 'Mostly anchovy. It swings with fishing seasons and sea temperature.' },
  mineria: { es: 'Cobre, oro, zinc y otros metales, más petróleo y gas.', en: 'Copper, gold, zinc and other metals, plus oil and gas.' },
  manufactura: { es: 'Fábricas: desde harina de pescado y refinación de metales hasta alimentos, textiles y cemento.', en: 'Factories: from fishmeal and metal refining to food, textiles and cement.' },
  electricidad: { es: 'Producción de electricidad y agua.', en: 'Electricity and water production.' },
  construccion: { es: 'Obras públicas y privadas. Se mueve con la inversión.', en: 'Public and private building. It moves with investment.' },
  comercio: { es: 'Ventas al por mayor y al por menor.', en: 'Wholesale and retail sales.' },
  servicios: { es: 'Transporte, restaurantes, bancos, educación, salud y el resto de servicios. Es el sector más grande.', en: 'Transport, restaurants, banks, education, health and other services. It is the largest sector.' },
};

export default function SectoresView({ data, en }: { data: Data; en: boolean }) {
  const all: Sector[] = useMemo(() => [{ id: 'total', name_es: 'Toda la economía', name_en: 'Whole economy', dates: data.total_gdp.dates, values: data.total_gdp.values }, ...data.sectors], [data]);
  const [id, setId] = useState('total');
  const [k, setK] = useState(-1);                       // -1 = latest quarter
  const quarters = data.total_gdp.dates;
  const idx = k < 0 ? quarters.length - 1 : k;
  const q = quarters[idx], lastQ = quarters[quarters.length - 1];
  const at = (s: Sector, quarter: string) => { const j = s.dates.indexOf(quarter); return j < 0 ? null : s.values[j]; };
  const qLabel = (s: string) => en ? `quarter ${s.slice(-1)} of ${s.slice(0, 4)}` : `trimestre ${s.slice(-1)} de ${s.slice(0, 4)}`;
  const signed = (v: number) => `${v < 0 ? '−' : '+'}${num(en, Math.abs(v), 1)}%`;
  const nm = (s: Sector) => (en ? s.name_en : s.name_es);
  const order = useMemo(() => data.sectors.filter(s => at(s, lastQ) != null).sort((a, b) => (at(b, lastQ) as number) - (at(a, lastQ) as number)), [data, lastQ]);
  const top = order[0], low = order[order.length - 1];
  const CAP = 20;                                       // fishing can move 50%: bars stop here so that the rest can be read
  const cur = all.find(s => s.id === id)!;
  const points = useMemo(() => cur.dates.map((d, j) => ({ d, v: cur.values[j] })).filter((p): p is { d: string; v: number } => p.v != null), [cur]);
  const total = at(all[0], lastQ);

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}>
          <Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link>
          {' / '}<Link href="/estadisticas/pbi" className="hover:underline">{en ? 'GDP' : 'PBI'}</Link>
        </nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'The economy, sector by sector' : 'La economía, sector por sector'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {top && low && (en ? `${nm(top)} grew most (${signed(at(top, lastQ) as number)}), ${nm(low).toLowerCase()} fell most (${signed(at(low, lastQ) as number)})` : `${nm(top)} es lo que más creció (${signed(at(top, lastQ) as number)}) y ${nm(low).toLowerCase()} lo que más cayó (${signed(at(low, lastQ) as number)})`)}
        </h1>
        <p className="text-[17px] max-w-3xl mb-8" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {total != null && (en ? `The whole economy grew ${num(en, total, 1)}% in the ${qLabel(lastQ)}, against the same quarter a year before. Official INEI figures.` : `Toda la economía creció ${num(en, total, 1)}% en el ${qLabel(lastQ)}, frente al mismo trimestre un año antes. Cifras oficiales del INEI.`)}
        </p>

        <section className="mb-12">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-3">
            <h2 style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{qLabel(q).replace(/^./, c => c.toUpperCase())}</h2>
            <div className="flex-1 min-w-[260px] max-w-[460px]">
              <input type="range" min={0} max={quarters.length - 1} value={idx} aria-label={en ? 'Quarter' : 'Trimestre'} className="w-full" style={{ accentColor: TERRA }} onChange={e => setK(Number(e.target.value))} />
              <div className="flex justify-between text-[13px]" style={{ color: SOFT }}><span>{quarters[0].slice(0, 4)}</span><span>{en ? 'Move to see another quarter' : 'Mueve para ver otro trimestre'}</span><span>{lastQ.slice(0, 4)}</span></div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mb-2 text-[14px]">
            <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: TERRA }} />{en ? 'Grew' : 'Creció'}</span>
            <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-sm" style={{ background: TEAL }} />{en ? 'Fell' : 'Cayó'}</span>
            <span className="text-[14px] font-bold" style={{ color: TERRA }}>qhawarina.pe</span>
          </div>
          {[all[0], ...order].map(s => {
            const v = at(s, q);
            return (
              <button key={s.id} onClick={() => setId(s.id)} className="w-full grid grid-cols-[minmax(0,150px),1fr] items-center gap-4 py-2 text-left" style={{ borderTop: `1px solid ${RULE}`, background: s.id === id ? '#F3EEE6' : 'transparent' }}>
                <span className="text-[15px]" style={{ fontWeight: s.id === id || s.id === 'total' ? 700 : 400 }}>{nm(s)}</span>
                <span className="relative block h-5">
                  <span className="absolute top-0 bottom-0" style={{ left: '50%', width: 1, background: INK, opacity: 0.45 }} />
                  {v != null && <span className="absolute top-[2px] h-4" style={{ [v < 0 ? 'right' : 'left']: '50%', width: `${(Math.min(Math.abs(v), CAP) / CAP) * 38}%`, minWidth: 2, background: s.id === 'total' ? INK : v < 0 ? TEAL : TERRA, borderRadius: v < 0 ? '4px 0 0 4px' : '0 4px 4px 0', transition: 'width 300ms' }} />}
                  {v != null && <span className="absolute top-0 text-[15px] tabular-nums font-bold" style={v < 0 ? { right: `calc(50% + ${(Math.min(Math.abs(v), CAP) / CAP) * 38}% + 8px)` } : { left: `calc(50% + ${(Math.min(Math.abs(v), CAP) / CAP) * 38}% + 8px)` }}>{signed(v)}{Math.abs(v) > CAP ? ' ›' : ''}</span>}
                </span>
              </button>
            );
          })}
          <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? `Change against the same quarter a year before. Fixed order: by growth in the ${qLabel(lastQ)}. Falls go to the left, rises to the right. A bar marked › is longer than shown (it stops at ${CAP}%). Tap a sector to see its history.` : `Cambio frente al mismo trimestre un año antes. Orden fijo: según el crecimiento del ${qLabel(lastQ)}. Las caídas van a la izquierda y las alzas a la derecha. Una barra marcada con › es más larga de lo que se ve (se detiene en ${CAP}%). Toca un sector para ver su historia.`}</p>
        </section>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{nm(cur)}</h2>
          <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{en ? WHAT[cur.id]?.en : WHAT[cur.id]?.es} {en ? 'Growth against the same quarter a year before.' : 'Crecimiento frente al mismo trimestre un año antes.'}</p>
          <LiveChart id={`sec-${cur.id}`} points={points} en={en} dec={1} suf="%" height={320} color={INK}
            cite={{ what: `${nm(cur)}, ${en ? 'growth against the same quarter a year before' : 'crecimiento frente al mismo trimestre del año anterior'}`, source: en ? 'INEI via BCRP' : 'INEI, vía BCRP', period: 'quarter' }}
            spans={[[20, en ? '5 years' : '5 años'], [40, en ? '10 years' : '10 años'], [0, en ? 'All' : 'Todo']]} />
        </section>

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: INEI, gross domestic product by economic activity, through the Central Reserve Bank series. Official figures. ' : 'Fuente: INEI, producto bruto interno por actividad económica, vía las series del Banco Central de Reserva. Son cifras oficiales. '}
          <Link href="/estadisticas/pbi/mapas" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'See the economy by department' : 'Ver la economía por departamento'}</Link>{' · '}
          <a href="/assets/data/gdp_sectoral.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
