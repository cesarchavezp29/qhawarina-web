import FoodIcon from '@/app/components/FoodIcon';
import Link from 'next/link';
import { getLocale } from 'next-intl/server';
// The daily edition is written by the pipeline (scripts/build_home_edition.py in the data repository)
// and bundled at build time: the page arrives with its content, no loading state.
import edition from '../public/assets/data/home_edition.json';
import { StoryDeck, PricePicker, DengueMap, LiveChart, Ticker, TypicalBasket, Utilities, ExtraBlocks, DengueFilmMap, IncomeTool, BillTool, MoneyTool, RegionBar, ShelfVsWholesale, DengueDistricts, NinoOverlay, GdpMonthsBox, SinceYesterday, ConflictsBox, ConflictsMap } from './components/home/HomeLive';
import HomeTabs from './components/home/HomeTabs';
import { num, loc } from './lib/fmt';

type L10n = { es: string; en: string };

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', TEAL = '#1F776C', RULE = '#E4DFD6', PAPER = '#FAF8F4';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MONTHS_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function longDate(iso: string, en: boolean) {
  const [y, m, d] = iso.split('-').map(Number);
  return en ? `${MONTHS_EN[m - 1]} ${d}, ${y}` : `${d} de ${MONTHS_ES[m - 1]} de ${y}`;
}
function shortDate(iso: string, en: boolean) {
  const [, m, d] = iso.split('-').map(Number);
  return en ? `${MONTHS_EN[m - 1].slice(0, 3)} ${d}` : `${d} ${MONTHS_ES[m - 1].slice(0, 3)}`;
}

export default async function HomePage() {
  const en = (await getLocale()) === 'en';
  const t = (s: L10n) => (en ? s.en : s.es);
  const e = edition as any;
  const seaStory = e.stories.find((x: any) => x.topic === 'sea');
  const sea = e.beyond.find((x: any) => x.topic === 'sea'), dengue = e.beyond.find((x: any) => x.topic === 'dengue');
  const swing = Math.max(1,...[...e.wholesale.up,...e.wholesale.down].map(p=>Math.abs(p.change_7d)));
  const money = (v: number) => num(en, v, 2);
  const pct0 = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(0)}%`;

  const card = (topic: string) => {
    const x = (e.economy as any[]).find(c => c.topic === topic);
    return x ? (
              <div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
                <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: SOFT }}>{t(x.kicker)}</p>
                <p className="mb-2" style={{ fontFamily: SERIF, fontSize: '3.25rem', lineHeight: 1 }}>{loc(en, x.big)}</p>
                <p className="text-sm mb-2 font-semibold" style={{color:TEAL}}>{x.topic==='isml'?(en?'Index · 2023–25 average = 100':'Índice · promedio 2023–25 = 100'):(en?'Qhawarina estimate':'Estimación de Qhawarina')}</p>
                <p className="max-w-md mb-2" style={{ fontSize: '1.0625rem', lineHeight: 1.55 }}>{t(x.text)}</p>
                <p className="text-[13px] mb-3" style={{ color: SOFT }}>{t(x.note).replace(/(?:Not an official figure|No es una cifra oficial)\.?$/i,'').trim().replace(/\.$/,'')}. {en ? 'Not an official figure.' : 'No es una cifra oficial.'}</p>
                <Link href={x.href} className="text-[15px] font-semibold underline underline-offset-4" style={{ color: TERRA }}>{t(x.link)} →</Link>
              </div>
    ) : null;
  };
  const wrap = (children: React.ReactNode, tint = false) => (
    <section style={{ background: tint ? '#FFFCF7' : PAPER, borderBottom: `1px solid ${RULE}` }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">{children}</div>
    </section>
  );
  const stories = (topics: string[]) => {
    const list = (e.stories as any[]).filter(x => topics.includes(x.topic));
    return list.length ? (
      <section style={{ borderBottom: `1px solid ${RULE}` }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 pb-8 sm:pt-9 sm:pb-12">
          <p className="text-xs tracking-[0.08em] uppercase font-semibold mb-4" style={{ color: SOFT }}>
            <span style={{ color: TERRA }}>{en ? 'Peru’s economy, day by day' : 'La economía peruana, día a día'}</span>
            <span className="mx-2">·</span>{en ? 'Edition of ' : 'Edición del '}{longDate(e.edition_date, en)}{(() => {
              const d = new Date(e.edition_date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1);
              const dd = d.getUTCDate(), mm = d.getUTCMonth();
              return en ? `, with data to the close of ${MONTHS_EN[mm]} ${dd}` : `, con datos al cierre del ${dd} de ${MONTHS_ES[mm]}`;
            })()}
          </p>
          <StoryDeck stories={list} en={en} />
        </div>
      </section>
    ) : null;
  };
  const head = (kicker: string, title: string, text?: string) => (
    <div className="mb-8">
      <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{kicker}</p>
      <h2 className="text-balance mb-2" style={{ fontFamily: SERIF, fontSize: 'clamp(1.9rem, 4vw, 2.6rem)', lineHeight: 1.12 }}>{title}</h2>
      {text && <p className="max-w-2xl" style={{ fontSize: '1.0625rem', lineHeight: 1.6, color: '#3A3D4A' }}>{text}</p>}
    </div>
  );
  const typical = e.typical_basket;
  const more = (key: string) => ((e.extras?.[key] ?? []).length ? wrap(<ExtraBlocks blocks={e.extras[key]} en={en} />) : null);
  const movers = (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr),minmax(0,1fr)] gap-12">
          <div>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.5rem', lineHeight: 1.2 }}>{en ? 'Compare food prices' : 'Compara precios de alimentos'}</h2>
            <p className="text-[15px] mb-4" style={{ color: SOFT }}>{en ? 'Lima prices per kg. Chicken is retail, other prices are wholesale.' : 'Precios por kilo en Lima. El pollo se mide al por menor y los demás alimentos al por mayor.'}</p>
            <PricePicker basket={e.basket} en={en} />
            <Link href="/canasta" className="inline-block mt-5 text-[15px] px-5 py-2.5 rounded-full font-semibold transition-transform hover:-translate-y-0.5" style={{ background: TERRA, color: 'white' }}>
              {en ? 'Build your basket and see how much it changed' : 'Arma tu canasta y mira cuánto cambió'} →
            </Link>
          </div>
          <div>
            <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.5rem', lineHeight: 1.2 }}>{en ? 'This week in the wholesale markets' : 'Esta semana en los mercados mayoristas'}</h2>
            <p className="text-[15px] mb-4" style={{ color: SOFT }}>
              {en ? `What rose and fell most in seven days. Soles per kilo, ${longDate(e.wholesale.date, true)}.` : `Lo que más subió y más bajó en siete días. Soles por kilo, ${longDate(e.wholesale.date, false)}.`}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6 font-sans">
              {[{ rows: e.wholesale.up, title: en ? 'Rising' : 'Suben', color: TERRA }, { rows: e.wholesale.down, title: en ? 'Falling' : 'Bajan', color: TEAL }].map(col => (
                <div key={col.title}>
                  <p className="text-[15px] font-bold pb-1.5" style={{ color: col.color, borderBottom: `2px solid ${col.color}` }}>{col.title}</p>
                  {col.rows.map((p: any) => (
                    <div key={p.name} className="relative flex items-baseline justify-between gap-2 py-3" style={{ borderBottom: `1px solid ${RULE}`, fontSize: '1.0625rem' }}>
                      <span aria-hidden="true" className="absolute bottom-0 left-0 h-[3px] rounded-full" style={{width:Math.abs(p.change_7d)*100/swing+'%',background:col.color}} />
                      <span className="min-w-0 flex items-center gap-2.5 self-center"><FoodIcon name={p.name} size={30} />{en ? (p.name_en ?? p.name) : p.name}</span>
                      <span className="tabular-nums whitespace-nowrap">
                        <span style={{ color: SOFT }}>S/ {money(p.price)}</span>{' '}<b style={{ color: col.color }}>{pct0(p.change_7d)}</b>
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <p className="text-[15px] mt-4">
              <Link href="/estadisticas/precios-diarios/mayoristas/productos" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>
                {en ? 'Every wholesale product' : 'Todos los productos mayoristas'}
              </Link>
              <span className="mx-2" style={{ color: SOFT }}>·</span>
              <Link href="/precios" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>
                {en ? 'Every supermarket product' : 'Todos los productos de supermercado'}
              </Link>
            </p>
            <p className="text-[13px] mt-2" style={{ color: SOFT }}>{en ? 'Source: MIDAGRI. Wholesale prices, not what a household pays at a shop.' : 'Fuente: MIDAGRI. Son precios mayoristas, no lo que paga una familia en la bodega.'}</p>
          </div>
    </div>
  );
  // the tab of today's lead opens the page
  const TAB_OF: Record<string, string> = { wholesale: 'canasta', cpi: 'precios', supermarket: 'precios', dollar: 'precios', gdp: 'crecimiento', jobs: 'empleo', income: 'ingresos', dengue: 'salud', sea: 'clima' };
  const start = TAB_OF[(e.stories as any[])[0]?.topic] ?? 'canasta';

  const tabs = [
    { key: 'canasta', label: en ? 'Basket' : 'Canasta', panel: <>
      {stories(['wholesale'])}
      {typical && wrap(<>{head(en ? 'Basket' : 'Canasta', en ? 'What a Lima household’s fresh food costs' : 'Lo que cuestan los alimentos frescos de un hogar limeño')}<TypicalBasket data={typical} basket={e.basket} en={en} /></>, true)}
      {wrap(movers)}
      {e.tools?.shelf?.rows?.length > 0 && wrap(<div className="max-w-[820px]">
          <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'Market and shelf' : 'Mercado y góndola'}</p>
          <h2 className="text-balance mb-5" style={{ fontFamily: SERIF, fontSize: '1.75rem', lineHeight: 1.15 }}>{en ? 'The same kilo, wholesale and in the supermarket' : 'El mismo kilo, al por mayor y en el supermercado'}</h2>
          <ShelfVsWholesale data={e.tools.shelf} en={en} />
      </div>, true)}
      {more('canasta')}
    </> },
    { key: 'precios', label: en ? 'Prices' : 'Precios', panel: <>
      {stories(['cpi', 'supermarket', 'dollar'])}
      {wrap(<div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">{card('cpi')}<div>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'Supermarkets' : 'Supermercados'}</p>
          <div className="grid grid-cols-1 gap-y-4">
            <div>
              <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '2rem', lineHeight: 1.15 }}>{en ? 'What does it cost today?' : '¿Cuánto cuesta hoy?'}</h2>
              <p style={{ fontSize: '1.0625rem', lineHeight: 1.6, color: '#3A3D4A' }}>
                {en
                  ? `Look up the price of ${num(en, e.supermarket.n_products)} listings across supermarkets, collected on ${longDate(e.supermarket.date, true)}.`
                  : `Consulta ${num(en, e.supermarket.n_products)} precios por producto y supermercado, registrados el ${longDate(e.supermarket.date, false)}.`}
              </p>
            </div>
            <div>
            <form action="/precios" method="get" className="font-sans flex gap-2 mb-4">
                <input type="search" name="q" placeholder={en ? 'Search a product: rice, milk, oil…' : 'Busca un producto'}
                  aria-label={en ? 'Search a supermarket product' : 'Buscar un producto de supermercado'}
                  className="flex-1 min-w-0 px-5 py-3.5 rounded-full outline-none focus:ring-2"
                  style={{ background: 'white', border: `1.5px solid ${INK}`, color: INK, fontSize: '1.0625rem' }} />
                <button type="submit" className="px-6 py-3.5 rounded-full font-semibold" style={{ background: INK, color: 'white', fontSize: '1rem' }}>
                  {en ? 'Search' : 'Buscar'}
                </button>
              </form>
              <div className="flex flex-wrap gap-2">
                {(e.supermarket.chips as string[]).map(c => (
                  <Link key={c} href={`/precios?q=${encodeURIComponent(c)}`} className="text-[15px] px-4 py-1.5 rounded-full capitalize" style={{ border: `1px solid ${RULE}`, color: INK, background: PAPER }}>{c}</Link>
                ))}
              </div>
            </div>
          </div>
      </div></div>, true)}
      {wrap(movers)}
      {e.tools?.cpi && wrap(<div className="max-w-[820px]">
          <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'Try it' : 'Pruébalo'}</p>
          <h2 className="text-balance mb-5" style={{ fontFamily: SERIF, fontSize: '1.75rem', lineHeight: 1.15 }}>{en ? 'How much is S/ 100 from back then worth today?' : '¿Cuánto valen hoy S/ 100 de antes?'}</h2>
          <MoneyTool data={e.tools.cpi} en={en} />
      </div>, true)}
      {more('precios')}
    </> },
    { key: 'crecimiento', label: en ? 'Growth' : 'Crecimiento', panel: <>
      {stories(['gdp'])}
      {e.tools?.gdp_months && wrap(<div className="max-w-[760px]">
          <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'Behind the estimate' : 'Detrás de la estimación'}</p>
          <h2 className="text-balance mb-5" style={{ fontFamily: SERIF, fontSize: '1.75rem', lineHeight: 1.15 }}>{en ? 'Which months of the quarter are already official' : 'Qué meses del trimestre ya son oficiales'}</h2>
          <GdpMonthsBox data={e.tools.gdp_months} en={en} />
      </div>, true)}
      {more('crecimiento')}
    </> },
    { key: 'empleo', label: en ? 'Jobs' : 'Empleo', panel: <>
      {stories(['jobs'])}
      {more('empleo')}
    </> },
    { key: 'ingresos', label: en ? 'Income' : 'Ingresos', panel: <>
      {stories(['income'])}
      {wrap(<div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">{card('poverty')}<div className="pt-4" style={{ borderTop: `3px solid ${INK}` }}>
          <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: SOFT }}>{en ? 'What being poor means' : 'Qué significa ser pobre'}</p>
          <p className="mb-3" style={{ fontFamily: SERIF, fontSize: '2.4rem', lineHeight: 1.1 }}>S/ 462 <span className="text-[15px]" style={{ fontFamily: 'inherit', color: SOFT }}>{en ? 'per person a month' : 'por persona al mes'}</span></p>
          <p style={{ fontSize: '1.0625rem', lineHeight: 1.55 }}>{en
            ? 'INEI counts as poor whoever lives in a household that spends less than that per member: about S/ 1,850 a month for a family of four. The line is the cost of a basic basket of food and services, and it changes by region.'
            : 'El INEI cuenta como pobre a quien vive en un hogar que gasta menos que eso por cada miembro: unos S/ 1.850 al mes para una familia de cuatro. La línea es el costo de una canasta básica de alimentos y servicios, y cambia según la región.'}</p>
          <p className="text-[13px] mt-3" style={{ color: SOFT }}>{en ? 'National average of the 2025 line, ENAHO.' : 'Promedio nacional de la línea de 2025, ENAHO del INEI.'}</p>
        </div></div>, true)}
      <section style={{ borderBottom: `1px solid ${RULE}` }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr),minmax(0,1.1fr)] gap-10 items-center">
          <div>
            <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'Beyond today' : 'Más allá de hoy'}</p>
            <h2 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: '2rem', lineHeight: 1.15 }}>{en ? 'How Peru has changed in twenty years' : 'Cómo ha cambiado el Perú en veinte años'}</h2>
            <p className="max-w-lg mb-5" style={{ fontSize: '1.0625rem', lineHeight: 1.6, color: '#3A3D4A' }}>
              {en
                ? 'Income, poverty, employment, health and education, department by department, from INEI household surveys. The figures come from the Observatorio de Datos del Perú, Qhawarina’s sister project.'
                : 'Ingresos, pobreza, empleo, salud y educación, departamento por departamento, con las encuestas de hogares del INEI. Las cifras vienen del Observatorio de Datos del Perú, el proyecto hermano de Qhawarina.'}
            </p>
            <a href="https://peruobservatorio.onrender.com/" target="_blank" rel="noopener noreferrer" className="inline-block text-[15px] px-5 py-2.5 rounded-full font-semibold transition-transform hover:-translate-y-0.5" style={{ background: INK, color: 'white' }}>
              {en ? 'Open the Observatorio' : 'Abrir el Observatorio'} →
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[['/estadisticas/hogares', en ? 'Income, poverty and spending' : 'Ingresos, pobreza y gasto', en ? 'How much Peruvians earn and what they spend on' : 'Cuánto ganan los peruanos y en qué gastan'],
              ['/estadisticas/departamentos', en ? 'Explore your department' : 'Explora tu departamento', en ? 'A map and a profile of each of the 25' : 'Un mapa y el perfil de cada uno de los 25'],
              ['/estadisticas/empleo', en ? 'Employment in Lima' : 'Empleo en Lima', en ? 'Unemployment and income since 2001' : 'Desempleo e ingresos desde 2001']].map(([href, title, text]) => (
              <Link key={href} href={href} className="block p-5 rounded-2xl transition-transform hover:-translate-y-1" style={{ background: 'white', border: `1px solid ${RULE}` }}>
                <p className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.25rem', lineHeight: 1.2 }}>{title}</p>
                <p className="text-[14px] mb-3" style={{ color: SOFT, lineHeight: 1.45 }}>{text}</p>
                <span className="text-[14px] font-semibold" style={{ color: TERRA }}>{en ? 'See' : 'Ver'} →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {e.tools?.income && wrap(<div className="max-w-[820px]">
          <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'Try it' : 'Pruébalo'}</p>
          <h2 className="text-balance mb-5" style={{ fontFamily: SERIF, fontSize: '1.75rem', lineHeight: 1.15 }}>{en ? 'Where does your household stand?' : '¿Dónde está tu hogar?'}</h2>
          <IncomeTool data={e.tools.income} en={en} />
      </div>, true)}
      {more('ingresos')}
    </> },
    { key: 'salud', label: en ? 'Health' : 'Salud', panel: <>
      {stories(['dengue'])}
      {wrap(<div className="max-w-[760px]">
          <div>
            <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'Health' : 'Salud'}</p>
            <h2 className="text-balance mb-2" style={{ fontFamily: SERIF, fontSize: '2rem', lineHeight: 1.15 }}>{en ? 'Where dengue is now' : 'Dónde está el dengue ahora'}</h2>
            <p className="max-w-xl mb-6" style={{ fontSize: '1.0625rem', lineHeight: 1.55 }}>
              <b>{loc(en, dengue.big)}</b> {en ? `confirmed and probable cases this year. Touch a department.` : `casos confirmados y probables este año. Toca un departamento.`}
            </p>
            <DengueMap departments={e.dengue_map.departments} weekFrom={e.dengue_map.week_from} weekTo={e.dengue_map.week_to} en={en} />
            <p className="text-[13px] mt-4 mb-3" style={{ color: SOFT }}>{t(dengue.note)}</p>
            <Link href={dengue.href} className="text-[15px] font-semibold underline underline-offset-4" style={{ color: TERRA }}>{t(dengue.link)} →</Link>
          </div>
      </div>, true)}
      {e.dengue_film && wrap(<div>
          <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'Week by week' : 'Semana a semana'}</p>
          <h2 className="text-balance mb-2" style={{ fontFamily: SERIF, fontSize: '1.75rem', lineHeight: 1.15 }}>{en ? 'How dengue moved across Peru since 2023' : 'Cómo se movió el dengue por el Perú desde 2023'}</h2>
          <p className="max-w-xl mb-5" style={{ fontSize: '1.0625rem', lineHeight: 1.55 }}>{en ? 'Press play or drag the bar to any week.' : 'Pulsa reproducir o mueve la barra hasta cualquier semana.'}</p>
          <DengueFilmMap film={e.dengue_film} en={en} />
          <p className="text-[14px] mt-4"><a href="/assets/media/dengue_departamentos.mp4" download className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Download this film as a video (MP4, 1 MB)' : 'Descargar esta animación como video (MP4, 1 MB)'} ↓</a>
            <span style={{ color: SOFT }}>{en ? ' Free to use citing Qhawarina and CDC-MINSA.' : ' Libre para usar citando a Qhawarina y al CDC-MINSA.'}</span></p>
      </div>)}
      {e.stories?.find((x: any) => x.topic === 'dengue')?.box && wrap(<div>
          <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'District by district' : 'Distrito por distrito'}</p>
          <h2 className="text-balance mb-2" style={{ fontFamily: SERIF, fontSize: '1.75rem', lineHeight: 1.15 }}>{en ? 'Dengue in every district of a department' : 'El dengue en cada distrito'}</h2>
          <p className="max-w-xl mb-5" style={{ fontSize: '1.0625rem', lineHeight: 1.55 }}>{en ? 'Choose a department and touch a district.' : 'Elige un departamento y toca un distrito.'}</p>
          <DengueDistricts departments={e.stories.find((x: any) => x.topic === 'dengue').box.departments.map((d: any) => ({ key: d.key, name: d.name }))} en={en} />
      </div>, true)}
      {more('salud')}
    </> },
    { key: 'clima', label: en ? 'Climate' : 'Clima', panel: <>
      {stories(['sea'])}
      {e.enfen && wrap(<div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr),minmax(0,1.4fr)] gap-x-12 gap-y-4 items-center">
          <div className="rounded-2xl px-6 py-5" style={{ background: e.enfen.status?.startsWith('Alerta') ? '#F6E0D6' : '#EFE9E1', border: `2px solid ${e.enfen.status?.startsWith('Alerta') ? TERRA : RULE}` }}>
            <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-1" style={{ color: SOFT }}>{en ? 'Official status, ENFEN commission' : 'Estado oficial, comisión ENFEN'}</p>
            <p style={{ fontFamily: SERIF, fontSize: '1.9rem', lineHeight: 1.15, color: e.enfen.status?.startsWith('Alerta') ? TERRA : INK }}>{e.enfen.status ?? (en ? 'See the communiqué' : 'Ver el comunicado')}</p>
          </div>
          <div>
            {e.enfen.title && <p className="mb-2" style={{ fontSize: '1.125rem', lineHeight: 1.5 }}>{e.enfen.title}.</p>}
            <p className="text-[14px]" style={{ color: SOFT }}>{en ? `ENFEN official communiqué ${e.enfen.number}, ${e.enfen.date}. The commission (IMARPE, SENAMHI, ANA, INDECI and others) declares the alert; the sea figures on this page are Qhawarina's reading of NOAA data.` : `Comunicado oficial ENFEN N° ${e.enfen.number}, del ${e.enfen.date.split('-').reverse().join('/')}. La comisión (IMARPE, SENAMHI, ANA, INDECI y otras entidades) declara la alerta; las cifras del mar de esta página son la lectura de Qhawarina de los datos de NOAA.`}{' '}
              <a href={e.enfen.href} className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Read the communiqués' : 'Leer los comunicados'} →</a></p>
          </div>
      </div>)}
      {wrap(<div className="max-w-[760px]">
          <div>
            <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'Climate' : 'Clima'}</p>
            <h2 className="text-balance mb-2" style={{ fontFamily: SERIF, fontSize: '2rem', lineHeight: 1.15 }}>{t(sea.headline)}</h2>
            <p className="mb-1"><span style={{ fontFamily: SERIF, fontSize: '3.25rem', lineHeight: 1, color: TERRA }}>{loc(en, sea.big)}</span></p>
            <p className="max-w-md mb-4" style={{ fontSize: '1.0625rem', lineHeight: 1.55 }}>{en ? `${sea.big.startsWith('−') ? 'below' : 'above'} normal in the Niño 1+2 region. The line shows the last twelve months, day by day.` : `${sea.big.startsWith('−') ? 'por debajo' : 'por encima'} de lo normal en la región Niño 1+2. La línea muestra los últimos doce meses, día a día.`}</p>
            {seaStory && <LiveChart id="sea-home" points={seaStory.chart.points.filter((p:{d:string})=>Date.parse(seaStory.chart.points[seaStory.chart.points.length-1].d)-Date.parse(p.d)<365*86400000)} en={en} dec={1} suf=" °C" height={260} downloads={false} />}
            <p className="text-[13px] mt-2 mb-3" style={{ color: SOFT }}>{t(sea.note)}</p>
            <Link href={sea.href} className="text-[15px] font-semibold underline underline-offset-4" style={{ color: TERRA }}>{t(sea.link)} →</Link>
          </div>
      </div>, true)}
      {e.tools?.nino?.events?.length > 0 && wrap(<div className="max-w-[820px]">
          <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'Against the past' : 'Frente al pasado'}</p>
          <h2 className="text-balance mb-2" style={{ fontFamily: SERIF, fontSize: '1.75rem', lineHeight: 1.15 }}>{(() => {
            const ev = e.tools.nino.events as { label: string; peak: number | null; current: boolean }[];
            const cur = ev.find(x => x.current), past = ev.filter(x => !x.current);
            const beaten = cur?.peak != null && past.every(x => x.peak == null || cur.peak! > x.peak);
            const names = past.map(x => x.label.replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2'));
            const list = names.slice(0, -1).join(', ') + (en ? ' and ' : ' y ') + names[names.length - 1];
            return beaten ? (en ? `The sea off the north is already warmer than in ${list}` : `El mar frente al norte ya está más caliente que en ${list}`) : (en ? `This El Niño beside ${list}` : `Este Niño frente a los de ${list}`);
          })()}</h2>
          <p className="max-w-xl mb-5" style={{ fontSize: '1.0625rem', lineHeight: 1.55 }}>{en ? 'Touch a year in the legend to highlight it.' : 'Toca un año en la leyenda para resaltarlo.'}</p>
          <NinoOverlay data={e.tools.nino} en={en} />
      </div>, true)}
      {more('clima')}
    </> },
    { key: 'luz-agua', label: en ? 'Power/Water' : 'Luz/Agua', panel: <>
      {wrap(<>{head(en ? 'Power and water' : 'Luz y agua', en ? 'What a Lima household pays for electricity and water' : 'Lo que paga un hogar de Lima por luz y agua',
        en ? 'Bills for a typical amount each month, from the tariffs in force. VAT included, no other charges.' : 'El recibo de un consumo típico cada mes, con las tarifas vigentes. Con IGV, sin otros cargos.')}
        <Utilities data={e.utilities ?? {}} en={en} /></>)}
      {(e.tools?.power || e.tools?.water) && wrap(<div className="max-w-[820px]">
          <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-2" style={{ color: TERRA }}>{en ? 'Try it' : 'Pruébalo'}</p>
          <h2 className="text-balance mb-5" style={{ fontFamily: SERIF, fontSize: '1.75rem', lineHeight: 1.15 }}>{en ? 'Your bill for what you use' : 'Tu recibo según lo que consumes'}</h2>
          <BillTool power={e.tools?.power} water={e.tools?.water} regions={e.regions} en={en} />
      </div>, true)}
      {more('luz-agua')}
    </> },
    ...(e.tools?.conflicts ? [{ key: 'conflictos', label: en ? 'Conflicts' : 'Conflictos', panel: <>
      {wrap(<>{head(en ? 'Conflicts' : 'Conflictos', en ? 'Social conflicts in Peru, month by month' : 'Los conflictos sociales en el Perú, mes a mes')}
        <ConflictsBox data={e.tools.conflicts} en={en} /></>, true)}
      {wrap(<>{head(en ? 'Map' : 'Mapa', en ? 'Where the active conflicts are' : 'Dónde están los conflictos activos',
        en ? 'Number of active social conflicts in each province. Touch a province to see its cases.' : 'Número de conflictos sociales activos en cada provincia. Toca una provincia para ver sus casos.')}
        <ConflictsMap en={en} /></>)}
    </> }] : []),
  ];

  return (
    <div style={{ background: PAPER, color: INK }}>
      <Ticker items={e.ticker ?? []} en={en} />
      <SinceYesterday items={e.since_yesterday ?? []} en={en} />
      {e.regions && Object.keys(e.regions).length > 0 && <RegionBar regions={e.regions} en={en} />}
      <HomeTabs tabs={tabs} start={start} en={en} />

      {/* ── The data behind the figures ── */}
      <section>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
          <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? 'The data behind the figures' : 'Los datos detrás de las cifras'}</h2>
          <p className="max-w-2xl mb-4" style={{ fontSize: '1.0625rem', lineHeight: 1.6 }}>
            {en
              ? 'Download the series, check where each one comes from and read how the estimates are made. Estimates are Qhawarina’s own and are kept apart from official figures.'
              : 'Descarga las series, revisa de dónde sale cada una y lee cómo se calculan las estimaciones. Las estimaciones son de Qhawarina y se distinguen siempre de las cifras oficiales.'}
          </p>
          <p className="text-[1.0625rem] flex flex-wrap gap-x-6 gap-y-2">
            {[['/estadisticas', en ? 'All indicators' : 'Todos los indicadores'], ['/datos', en ? 'Data to download' : 'Datos para descargar'],
              ['/metodologia', en ? 'Methodology' : 'Metodología'], ['/sobre-nosotros', en ? 'About Qhawarina' : 'Sobre Qhawarina']].map(([href, label]) => (
              <Link key={href} href={href} className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{label}</Link>
            ))}
          </p>
        </div>
      </section>
    </div>
  );
}
