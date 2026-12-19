'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { LiveChart } from '../../../components/home/HomeLive';
import { num } from '../../../lib/fmt';

interface Cat { id: string; dates: string[]; values_monthly: (number | null)[]; values_12m: (number | null)[] }
interface Data { metadata: { last_update: string }; categories: Cat[] }
type Mode = 'values_12m' | 'values_monthly';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* Plain names for the official groupings of the Lima consumer price index. */
const NAMES: Record<string, { es: string; en: string; whatEs: string; whatEn: string }> = {
  total: { es: 'Todos los precios', en: 'All prices', whatEs: 'La inflación de Lima: el promedio de todo lo que compra un hogar.', whatEn: 'Lima inflation: the average of everything a household buys.' },
  alimentos: { es: 'Alimentos y bebidas', en: 'Food and drinks', whatEs: 'Comida y bebidas, dentro y fuera del hogar. Es lo que más se mueve con el clima y las cosechas.', whatEn: 'Food and drinks, at home and away. It moves most with weather and harvests.' },
  sin_alimentos: { es: 'Todo menos alimentos', en: 'Everything but food', whatEs: 'Vivienda, transporte, salud, educación y el resto de la canasta.', whatEn: 'Housing, transport, health, education and the rest of the basket.' },
  core: { es: 'Sin alimentos ni energía', en: 'Without food or energy', whatEs: 'Deja fuera la comida, los combustibles y la electricidad, que suben y bajan mucho. Muestra la tendencia de fondo.', whatEn: 'Leaves out food, fuels and electricity, which swing a lot. It shows the underlying trend.' },
  subyacente: { es: 'Tendencia de fondo (subyacente)', en: 'Underlying trend (core)', whatEs: 'La medida del Banco Central que excluye los precios más volátiles.', whatEn: 'The Central Bank measure that excludes the most volatile prices.' },
  transables: { es: 'Productos que se importan o exportan', en: 'Goods traded abroad', whatEs: 'Precios que dependen del dólar y de los mercados internacionales.', whatEn: 'Prices that depend on the dollar and on international markets.' },
  no_transables: { es: 'Productos y servicios locales', en: 'Local goods and services', whatEs: 'Precios que se forman dentro del país: servicios, alquileres, comida fresca.', whatEn: 'Prices set inside the country: services, rents, fresh food.' },
};

export default function CategoriasView({ data, en }: { data: Data; en: boolean }) {
  const [id, setId] = useState('alimentos');
  const [mode, setMode] = useState<Mode>('values_12m');
  const cats = data.categories.filter(c => NAMES[c.id]);
  const cur = cats.find(c => c.id === id) ?? cats[0];
  const nm = (c: Cat) => (en ? NAMES[c.id].en : NAMES[c.id].es);
  const lastOf = (c: Cat, m: Mode) => { for (let k = c.dates.length - 1; k >= 0; k--) if (c[m][k] != null) return { d: c.dates[k], v: c[m][k] as number }; return null; };
  const label = (ym: string) => `${(en ? MON : MES)[Number(ym.slice(5)) - 1]}${en ? ' ' : ' de '}${ym.slice(0, 4)}`;
  const n = (v: number) => num(en, Math.abs(v), mode === 'values_monthly' ? 2 : 1);
  const signed = (v: number) => `${v < 0 ? '−' : ''}${n(v)}%`;
  /* each series is paired with its own dates: the groups do not all start in the same month */
  const points = useMemo(() => cur.dates.map((d, k) => ({ d, v: cur[mode][k] })).filter((p): p is { d: string; v: number } => p.v != null), [cur, mode]);
  const rows = cats.map(c => ({ c, l: lastOf(c, mode) })).filter(r => r.l).sort((a, b) => b.l!.v - a.l!.v);
  const max = Math.max(...rows.map(r => Math.abs(r.l!.v)), 0.1);
  const food = lastOf(cats.find(c => c.id === 'alimentos')!, 'values_12m'), total = lastOf(cats.find(c => c.id === 'total')!, 'values_12m');
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });
  const curLast = lastOf(cur, mode);

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}>
          <Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link>
          {' / '}<Link href="/estadisticas/inflacion/categorias" className="hover:underline">{en ? 'Inflation by category' : 'Inflación por rubros'}</Link>
        </nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Prices and inflation' : 'Precios e inflación'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'Other inflation measures' : 'Otros indicadores de inflación'}
        </h1>
        <p className="text-[17px] max-w-3xl mb-7" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en ? `Lima consumer prices by group, official figures up to ${label(data.metadata.last_update)}.` : `Precios al consumidor de Lima por grupo, cifras oficiales hasta ${label(data.metadata.last_update)}.`}
        </p>

        <div className="flex flex-wrap gap-2 mb-6" role="group">
          <button onClick={() => setMode('values_12m')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(mode === 'values_12m')}>{en ? 'In the last 12 months' : 'En los últimos 12 meses'}</button>
          <button onClick={() => setMode('values_monthly')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(mode === 'values_monthly')}>{en ? 'In the month' : 'En el mes'}</button>
        </div>

        <section className="mb-12">
          <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'Group by group' : 'Grupo por grupo'}</h2>
          {rows.map(({ c, l }) => (
            <button key={c.id} onClick={() => setId(c.id)} className="w-full grid grid-cols-1 sm:grid-cols-[minmax(0,290px),1fr] items-center gap-x-4 gap-y-1 py-2 text-left" style={{ borderTop: `1px solid ${RULE}`, background: c.id === id ? '#F3EEE6' : 'transparent' }}>
              <span className="text-[15px]" style={{ fontWeight: c.id === id ? 700 : 400 }}>{nm(c)}</span>
              <span className="flex items-center gap-2">
                <span className="h-4 rounded-r" style={{ width: `${(Math.abs(l!.v) / max) * 80}%`, minWidth: 2, background: l!.v < 0 ? TEAL : c.id === 'total' ? INK : TERRA }} />
                <span className="text-[15px] tabular-nums font-bold">{signed(l!.v)}</span>
              </span>
            </button>
          ))}
          <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'Tap a group to see its history. Dark bar: all prices.' : 'Toca un grupo para ver su historia. Barra oscura: todos los precios.'}</p>
        </section>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{nm(cur)}{curLast ? `: ${signed(curLast.v)}` : ''}</h2>
          <p className="text-[16px] mb-4 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
            {en ? NAMES[cur.id].whatEn : NAMES[cur.id].whatEs} {mode === 'values_12m' ? (en ? 'Change against twelve months before.' : 'Cambio frente a doce meses antes.') : (en ? 'Change against the month before.' : 'Cambio frente al mes anterior.')}
          </p>
          <LiveChart id={`cat-${cur.id}-${mode}`} points={points} en={en} dec={mode === 'values_monthly' ? 2 : 1} suf="%" height={320} color={INK}
            cite={{ what: `${nm(cur)} ${en ? `in Lima, change ${mode === 'values_12m' ? 'over twelve months' : 'in the month'}` : `en Lima, variación ${mode === 'values_12m' ? 'en doce meses' : 'mensual'}`}`, source: 'INEI' }}
            spans={[[36, en ? '3 years' : '3 años'], [120, en ? '10 years' : '10 años'], [0, en ? 'All' : 'Todo']]} />
        </section>

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Source: INEI consumer price index for Metropolitan Lima, through the Central Reserve Bank series. Official figures. ' : 'Fuente: índice de precios al consumidor de Lima Metropolitana del INEI, vía las series del Banco Central de Reserva. Son cifras oficiales. '}
          <Link href="/estadisticas/inflacion/mapas" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'See inflation city by city' : 'Ver la inflación ciudad por ciudad'}</Link>{' · '}
          <a href="/assets/data/inflation_categories.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
