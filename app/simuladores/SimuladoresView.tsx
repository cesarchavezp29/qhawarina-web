'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { num } from '../lib/fmt';
import {
  ALPHA_POV, BETA_POV, RMSE, N_OBS, X_MEAN, SXX, X_MIN_OBS, X_MAX_OBS, SCATTER_DATA,
  BETA_RATE, CI_RATE_LO, CI_RATE_HI, BETA_FX, CI_FX_LO, CI_FX_HI, RATE_PATH, RATE_PATH_LO, RATE_PATH_HI,
} from './macroData';

/* Three exercises on what has tended to go with what in Peru's economy. They describe past patterns: they are not
   forecasts and they do not prove that one thing causes the other. Each figure comes with the range in which the
   change fell nine times in ten. The estimates are fixed numbers from past studies (macroData.ts), not live data. */
type Tab = 'crecimiento' | 'tasa' | 'dolar';
const TABS: { key: Tab; es: string; en: string }[] = [
  { key: 'crecimiento', es: 'Crecimiento y pobreza', en: 'Growth and poverty' },
  { key: 'tasa', es: 'Tasa de interés y crecimiento', en: 'Interest rate and growth' },
  { key: 'dolar', es: 'Dólar y precios', en: 'Dollar and prices' },
];
const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DED5', LINK = '#A9432B', GREY = '#A8A399';
const SERIF = 'var(--font-serif, Georgia, serif)';
const W = 820, H = 340, L = 46, R = 14, T = 20, B = 40;

export default function SimuladoresView({ en }: { en: boolean }) {
  const [tab, setTab] = useState<Tab>('crecimiento');
  useEffect(() => {
    const read = () => { const h = window.location.hash.slice(1) as Tab; if (TABS.some(t => t.key === h)) setTab(h); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const go = (t: Tab) => { setTab(t); window.history.replaceState(null, '', `#${t}`); };
  const [g, setG] = useState(3);
  const [bp, setBp] = useState(100);
  const [dep, setDep] = useState(10);
  const [year, setYear] = useState<number | null>(null);

  const n = (v: number, d = 1) => num(en, Math.abs(v), d);
  const pts = (v: number, d = 1) => `${Number(Math.abs(v).toFixed(d)) === 0 ? '' : v < 0 ? '−' : '+'}${n(v, d)}`;
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });
  const Tile = ({ big, color, children }: { big: string; color: string; children: React.ReactNode }) => (
    <div className="pt-4" style={{ borderTop: `3px solid ${color}` }}>
      <p style={{ fontFamily: SERIF, fontSize: '2.8rem', lineHeight: 1, color }}>{big}</p>
      <p className="text-[15px] mt-2">{children}</p>
    </div>
  );

  /* 1. growth and poverty: a line through 18 years, with the range for one year */
  const line = (x: number) => ALPHA_POV + BETA_POV * x;
  const half = (x: number) => 1.645 * RMSE * Math.sqrt(1 + 1 / N_OBS + Math.pow(x - X_MEAN, 2) / SXX);
  const dP = line(g), lo1 = dP - half(g), hi1 = dP + half(g);
  const x0 = -2, x1 = 11, y0 = -8, y1 = 4.5;
  const sx = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R), sy = (y: number) => T + ((y1 - y) / (y1 - y0)) * (H - T - B);
  const xs = Array.from({ length: 53 }, (_, i) => X_MIN_OBS - 0.5 + i * 0.25).filter(x => x <= X_MAX_OBS + 0.01);
  const band = `M${xs.map(x => `${sx(x).toFixed(1)},${sy(line(x) + half(x)).toFixed(1)}`).join('L')}L${[...xs].reverse().map(x => `${sx(x).toFixed(1)},${sy(line(x) - half(x)).toFixed(1)}`).join('L')}Z`;
  const shown = year != null ? SCATTER_DATA.find(d => d.year === year) : null;

  /* 2. interest rate and growth */
  const k = bp / 100;
  const dG = BETA_RATE * k, gLo = Math.min(CI_RATE_LO * k, CI_RATE_HI * k), gHi = Math.max(CI_RATE_LO * k, CI_RATE_HI * k);
  const pmax = Math.max(...RATE_PATH_LO.map(v => Math.abs(v * k)), ...RATE_PATH_HI.map(v => Math.abs(v * k)), 0.05);

  /* 3. dollar and prices */
  const dI = BETA_FX * dep / 10, iLo = CI_FX_LO * dep / 10, iHi = CI_FX_HI * dep / 10;
  const fx = (d: number) => L + (d / 40) * (W - L - R), fy = (v: number) => T + ((2 - v) / 2.2) * (H - T - B);

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Explore scenarios' : 'Explora escenarios'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'What has tended to go with what in Peru’s economy' : 'Qué ha solido acompañar a qué en la economía peruana'}
        </h1>
        <p className="text-[17px] max-w-3xl mb-7" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en
            ? 'Move a slider and see what happened in the past when the economy grew that much, the interest rate changed or the dollar became dearer. These are patterns of past years with wide ranges, not forecasts.'
            : 'Mueve un deslizador y mira qué pasó antes cuando la economía creció esa cantidad, cambió la tasa de interés o se encareció el dólar. Son patrones de años pasados con rangos amplios, no pronósticos.'}
        </p>
        <div className="flex flex-wrap gap-2 mb-9" role="tablist">
          {TABS.map(t => <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => go(t.key)} className="text-[15px] px-4 py-2 rounded-full" style={chip(tab === t.key)}>{en ? t.en : t.es}</button>)}
          <Link href="/simuladores/salario-minimo" className="text-[15px] px-4 py-2 rounded-full" style={{ background: 'white', color: LINK, border: `1px solid ${RULE}`, fontWeight: 600 }}>{en ? 'Minimum wage →' : 'Salario mínimo →'}</Link>
        </div>

        {tab === 'crecimiento' && (
          <section>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>{en ? 'In years of faster growth, poverty tended to fall more' : 'En los años de mayor crecimiento, la pobreza tendió a bajar más'}</h2>
            <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en ? 'Choose how much the economy grows in a year and see how poverty changed in years like that.' : 'Elige cuánto crece la economía en un año y mira cómo cambió la pobreza en años así.'}
            </p>
            <div className="max-w-2xl mb-8">
              <label className="text-[15px] font-bold" htmlFor="g">{en ? 'Growth of the economy in the year' : 'Crecimiento de la economía en el año'}: <span style={{ color: TERRA }}>{pts(g)}%</span></label>
              <input id="g" type="range" min={X_MIN_OBS} max={X_MAX_OBS} step={0.1} value={g} onChange={e => setG(Number(e.target.value))} className="w-full mt-2" style={{ accentColor: TERRA }} />
              <div className="flex justify-between text-[13px]" style={{ color: SOFT }}><span>{pts(X_MIN_OBS)}%</span><span>{en ? 'Range seen in the 18 years' : 'Rango visto en los 18 años'}</span><span>{pts(X_MAX_OBS)}%</span></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
              <Tile big={`${pts(dP)} ${en ? 'points' : 'puntos'}`} color={dP <= 0 ? TEAL : TERRA}>{en ? 'Change in the poverty rate that most often went with that growth.' : 'Cambio en la tasa de pobreza que más a menudo acompañó a ese crecimiento.'}</Tile>
              <Tile big={`${pts(lo1)} ${en ? 'to' : 'a'} ${pts(hi1)}`} color={INK}>{en ? 'Where the change fell in nine of every ten comparable years.' : 'Dónde cayó el cambio en nueve de cada diez años comparables.'}{lo1 < 0 && hi1 > 0 ? (en ? ' It includes both a fall and a rise.' : ' Incluye tanto una baja como un alza.') : ''}</Tile>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mb-1 text-[14px]">
              <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full" style={{ background: INK }} />{en ? 'A year' : 'Un año'}</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full" style={{ background: TERRA }} />{en ? 'Your choice' : 'Tu elección'}</span>
              <span style={{ color: SOFT, minHeight: 21 }}>{shown ? <><b style={{ color: INK }}>{shown.year}</b>: {en ? 'growth' : 'crecimiento'} {pts(shown.gdp)}%, {en ? 'poverty' : 'pobreza'} {pts(shown.dpov)} {en ? 'points' : 'puntos'}</> : (en ? 'Move over a year' : 'Pasa por un año')}</span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" style={{ maxWidth: W }} role="img" aria-label={en ? 'Growth of the economy and change in poverty, year by year' : 'Crecimiento de la economía y cambio de la pobreza, año por año'} onMouseLeave={() => setYear(null)}>
              <text x={L} y={12} fontSize="12.5" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
              {[-6, -4, -2, 0, 2, 4].map(v => <g key={v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke={INK} strokeOpacity={v === 0 ? 0.45 : 0.09} /><text x={L - 6} y={sy(v) + 4} fontSize="12" fill={SOFT} textAnchor="end">{pts(v, 0)}</text></g>)}
              {[0, 2, 4, 6, 8, 10].map(v => <text key={v} x={sx(v)} y={H - 20} fontSize="12" fill={SOFT} textAnchor="middle">{pts(v, 0)}%</text>)}
              <text x={W - R} y={H - 4} fontSize="12" fill={SOFT} textAnchor="end">{en ? 'Growth of the economy in the year' : 'Crecimiento de la economía en el año'}</text>
              <path d={band} fill={INK} opacity="0.07" />
              <line x1={sx(xs[0])} y1={sy(line(xs[0]))} x2={sx(xs[xs.length - 1])} y2={sy(line(xs[xs.length - 1]))} stroke={INK} strokeWidth="2" />
              {SCATTER_DATA.map(d => <circle key={d.year} cx={sx(d.gdp)} cy={sy(d.dpov)} r={year === d.year ? 8 : 6} fill={INK} stroke="#FAF8F4" strokeWidth="1.5" onMouseEnter={() => setYear(d.year)} style={{ cursor: 'pointer' }}><title>{d.year}</title></circle>)}
              <line x1={sx(g)} x2={sx(g)} y1={sy(hi1)} y2={sy(lo1)} stroke={TERRA} strokeWidth="2" />
              <circle cx={sx(g)} cy={sy(dP)} r="8" fill={TERRA} stroke="#FAF8F4" strokeWidth="2" />
            </svg>
            <p className="text-[13px] mt-1 max-w-3xl" style={{ color: SOFT }}>{en ? 'Vertical axis: change in the poverty rate in the year, in points. Each dot is a year from 2005 to 2024, without 2020 and 2021. The line is the average relation and the grey band the range for a single year.' : 'Eje vertical: cambio de la tasa de pobreza en el año, en puntos. Cada punto es un año de 2005 a 2024, sin 2020 ni 2021. La línea es la relación promedio y la franja gris, el rango para un año cualquiera.'}</p>
          </section>
        )}

        {tab === 'tasa' && (
          <section>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>{en ? 'The data cannot say how much growth changes when the rate moves' : 'Los datos no permiten decir cuánto cambia el crecimiento cuando se mueve la tasa'}</h2>
            <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en ? 'The Central Bank raises its rate to cool prices and cuts it to give the economy air. In Peru’s figures the effect on growth is small and its range runs from a fall to a rise.' : 'El Banco Central sube su tasa para enfriar los precios y la baja para dar aire a la economía. En las cifras del Perú el efecto sobre el crecimiento es pequeño y su rango va desde una baja hasta un alza.'}
            </p>
            <div className="max-w-2xl mb-8">
              <label className="text-[15px] font-bold" htmlFor="bp">{en ? 'Change in the Central Bank rate' : 'Cambio en la tasa del Banco Central'}: <span style={{ color: TERRA }}>{pts(bp / 100, 2)} {en ? 'points' : 'puntos'}</span></label>
              <input id="bp" type="range" min={-200} max={200} step={25} value={bp} onChange={e => setBp(Number(e.target.value))} className="w-full mt-2" style={{ accentColor: TERRA }} />
              <div className="flex justify-between text-[13px]" style={{ color: SOFT }}><span>{en ? 'Cut of 2 points' : 'Baja de 2 puntos'}</span><span>{en ? 'Rise of 2 points' : 'Alza de 2 puntos'}</span></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
              <Tile big={`${pts(dG, 2)} ${en ? 'points' : 'puntos'}`} color={INK}>{en ? 'Central estimate in the quarter where it falls most, about three quarters later. The interval beside it is for that quarter.' : 'Estimación central en el trimestre en que más cae, unos tres trimestres después. El intervalo de al lado es el de ese trimestre.'}</Tile>
              <Tile big={`${pts(gLo, 2)} ${en ? 'to' : 'a'} ${pts(gHi, 2)}`} color={INK}>{bp === 0 ? (en ? 'No change in the rate.' : 'Sin cambio en la tasa.') : (en ? '90% confidence interval. The data cannot rule out that growth does not respond at all.' : 'Intervalo de confianza del 90%. Los datos no permiten descartar que el crecimiento no responda.')}</Tile>
            </div>
            <h3 className="text-[16px] font-bold mb-2">{en ? 'Central estimate and range, quarter by quarter after the change' : 'Estimación central y rango, trimestre a trimestre después del cambio'}</h3>
            <svg viewBox="0 0 820 262" className="w-full h-auto" style={{ maxWidth: W }} role="img" aria-label={en ? 'Estimated change in growth in each of the eight quarters after the rate change' : 'Cambio estimado del crecimiento en cada uno de los ocho trimestres después del cambio de tasa'}>
              <text x={8} y={12} fontSize="12.5" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
              <line x1={8} x2={812} y1={136} y2={136} stroke={INK} strokeOpacity="0.45" />
              {RATE_PATH.map((v0, i) => {
                const v = v0 * k, a = RATE_PATH_LO[i] * k, b = RATE_PATH_HI[i] * k;
                const lo = Math.min(a, b), hi = Math.max(a, b);
                const gw = 804 / RATE_PATH.length, cx = 8 + i * gw + gw / 2, y = (x: number) => 136 - (x / pmax) * 96;
                return (
                  <g key={i}>
                    <rect x={cx - 3} width={6} y={y(hi)} height={Math.max(y(lo) - y(hi), 1)} fill="#A8A399" opacity="0.45" rx="3" />
                    <rect x={cx - gw * 0.22} width={gw * 0.44} y={Math.min(y(v), 136)} height={Math.max(Math.abs(y(v) - 136), 1)} fill={v < 0 ? TEAL : TERRA} rx="2" />
                    <text x={cx} y={30} fontSize="12.5" fontWeight="700" fill={INK} textAnchor="middle">{pts(v, 2)}</text>
                    <text x={cx} y={254} fontSize="12" fill={SOFT} textAnchor="middle">{en ? `Quarter ${i + 1}` : `Trimestre ${i + 1}`}</text>
                  </g>
                );
              })}
            </svg>
            <p className="text-[13px] mt-1 max-w-3xl" style={{ color: SOFT }}>{en ? 'Change in growth, in points, in each quarter after the rate moves. The bar is the central estimate and the grey line its 90% confidence interval. In every quarter the interval includes zero, so the shape is indicative. These estimates are under methodological review: their size changes with how the pandemic quarters are treated. The exercise is a one-off surprise in the rate, after which the rate and the economy follow their past relations: it is not a rate held one point higher for two years.' : 'Cambio del crecimiento, en puntos, en cada trimestre después de que se mueve la tasa. La barra es la estimación central y la línea gris, su intervalo de confianza del 90%. En todos los trimestres el intervalo incluye el cero, así que la forma es referencial. Estas estimaciones están en revisión metodológica: su tamaño cambia según cómo se traten los trimestres de la pandemia. El ejercicio es una sorpresa puntual en la tasa, después de la cual la tasa y la economía siguen sus relaciones pasadas: no es una tasa mantenida un punto más alta durante dos años.'}</p>
          </section>
        )}

        {tab === 'dolar' && (
          <section>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.8rem' }}>{en ? 'A dearer dollar has gone with somewhat higher prices' : 'Un dólar más caro ha venido con precios algo más altos'}</h2>
            <p className="text-[16px] mb-5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
              {en ? 'Part of what Peru consumes is imported or priced in dollars. Choose how much the dollar rises against the sol.' : 'Parte de lo que consume el Perú se importa o se cotiza en dólares. Elige cuánto sube el dólar frente al sol.'}
            </p>
            <div className="max-w-2xl mb-8">
              <label className="text-[15px] font-bold" htmlFor="dep">{en ? 'Rise of the dollar' : 'Alza del dólar'}: <span style={{ color: TERRA }}>{n(dep, 1)}%</span></label>
              <input id="dep" type="range" min={0} max={40} step={0.5} value={dep} onChange={e => setDep(Number(e.target.value))} className="w-full mt-2" style={{ accentColor: TERRA }} />
              <div className="flex justify-between text-[13px]" style={{ color: SOFT }}><span>0%</span><span>40%</span></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
              <Tile big={`${pts(dI, 2)} ${en ? 'points' : 'puntos'}`} color={TERRA}>{en ? 'More inflation in the following quarter, central estimate.' : 'Más inflación en el trimestre siguiente, estimación central.'}</Tile>
              <Tile big={`${pts(iLo, 2)} ${en ? 'to' : 'a'} ${pts(iHi, 2)}`} color={INK}>{en ? '90% confidence interval. It widens with the size of the rise.' : 'Intervalo de confianza del 90%. Se ensancha con el tamaño del alza.'}</Tile>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" style={{ maxWidth: W }} role="img" aria-label={en ? 'Rise of the dollar and added inflation' : 'Alza del dólar e inflación adicional'}>
              <text x={L} y={12} fontSize="12.5" fontWeight="700" fill={TERRA} opacity="0.8">qhawarina.pe</text>
              {[0, 0.5, 1, 1.5].map(v => <g key={v}><line x1={L} x2={W - R} y1={fy(v)} y2={fy(v)} stroke={INK} strokeOpacity={v === 0 ? 0.45 : 0.09} /><text x={L - 6} y={fy(v) + 4} fontSize="12" fill={SOFT} textAnchor="end">{pts(v, 1)}</text></g>)}
              {[0, 10, 20, 30, 40].map(v => <text key={v} x={fx(v)} y={H - 20} fontSize="12" fill={SOFT} textAnchor="middle">{v}%</text>)}
              <text x={W - R} y={H - 4} fontSize="12" fill={SOFT} textAnchor="end">{en ? 'Rise of the dollar' : 'Alza del dólar'}</text>
              <path d={`M${fx(0)},${fy(0)}L${fx(40)},${fy(CI_FX_HI * 4)}L${fx(40)},${fy(CI_FX_LO * 4)}Z`} fill={INK} opacity="0.07" />
              <line x1={fx(0)} y1={fy(0)} x2={fx(40)} y2={fy(BETA_FX * 4)} stroke={INK} strokeWidth="2" />
              <line x1={fx(dep)} x2={fx(dep)} y1={fy(iHi)} y2={fy(iLo)} stroke={TERRA} strokeWidth="2" />
              <circle cx={fx(dep)} cy={fy(dI)} r="8" fill={TERRA} stroke="#FAF8F4" strokeWidth="2" />
            </svg>
            <p className="text-[13px] mt-1 max-w-3xl" style={{ color: SOFT }}>{en ? 'Vertical axis: added inflation in the following quarter, in points. The line is the central estimate and the grey band its range. Rises of the dollar beyond about 15% have been rare, so the right side of the chart rests on very few cases.' : 'Eje vertical: inflación adicional en el trimestre siguiente, en puntos. La línea es la estimación central y la franja gris, su rango. Las alzas del dólar de más de un 15% han sido raras, así que la parte derecha del gráfico se apoya en muy pocos casos.'}</p>
          </section>
        )}

        <section className="mt-14 pt-5 max-w-3xl" style={{ borderTop: `1px solid ${RULE}` }}>
          <h2 className="text-[16px] font-bold mb-2">{en ? 'How it is made' : 'Cómo se hace'}</h2>
          <p className="text-[15px] mb-3" style={{ color: '#3A3D4A', lineHeight: 1.6 }}>
            {en
              ? 'Growth and poverty: a straight line through 18 years of INEI figures (2005 to 2024, without the two pandemic years). Interest rate and growth, dollar and prices: statistical models on quarterly figures of the Central Bank and INEI from 2004 to 2025. The numbers were estimated once and are not recomputed every day. None of the three isolates a cause: other things move at the same time. Chaining them, for instance from the rate to poverty, multiplies the uncertainty, so the site does not do it.'
              : 'Crecimiento y pobreza: una recta por 18 años de cifras del INEI (2005 a 2024, sin los dos años de pandemia). Tasa de interés y crecimiento, dólar y precios: modelos estadísticos sobre cifras trimestrales del Banco Central y del INEI de 2004 a 2025. Los números se estimaron una vez y no se recalculan cada día. Ninguno de los tres aísla una causa: otras cosas se mueven al mismo tiempo. Encadenarlos, por ejemplo de la tasa a la pobreza, multiplica la incertidumbre, así que el sitio no lo hace.'}
          </p>
          <p className="text-[14px]" style={{ color: SOFT }}>
            <Link href="/metodologia#simuladores" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'More on how each figure is made' : 'Más sobre cómo se hace cada cifra'}</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
