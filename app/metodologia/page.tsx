import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { num } from '../lib/fmt';
// The figures quoted on this page are read from the same files the indicator pages use, so they cannot go stale.
import gdp from '../../public/assets/data/gdp_nowcast.json';
import prices from '../../public/assets/data/daily_price_index.json';
import wholesale from '../../public/assets/data/midagri_products.json';
import povertyQ from '../../public/assets/data/poverty_quarterly.json';
import districts from '../../public/assets/data/poverty_districts.json';
import edition from '../../public/assets/data/home_edition.json';
import mw from '../../public/assets/data/minimum_wage.json';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';

interface Card { id: string; kind: 'est' | 'calc' | 'off'; es: string; en: string; href: string; pdf?: string; rows: { es: [string, string]; en: [string, string] }[] }

export default async function MetodologiaPage() {
  const en = (await getLocale()) === 'en';
  const g = (gdp as any).backtest_metrics, p = (prices as any).metadata, w = (wholesale as any).metadata;
  const q = (povertyQ as any).metadata, d = (districts as any).metadata;
  const n = (v: number, dec = 1) => num(en, v, dec);
  const stores = (p.stores as string[]).join(', ');
  const withPrice: number = (edition as any).supermarket?.n_products ?? 0, compared: number = (prices as any).latest?.n_products_today ?? 0;
  const M = (mw as any).metadata;

  const cards: Card[] = [
    { id: 'inflacion', kind: 'est', es: 'Inflación del mes en curso', en: 'Inflation for the current month', href: '/estadisticas/inflacion/tiempo-real', rows: [
      { es: ['Qué es', 'Cuánto van subiendo los precios en Lima este mes, antes de que el INEI publique la cifra oficial el día 1 del mes siguiente.'], en: ['What it is', 'How much prices in Lima are rising this month, before INEI publishes the official figure on day 1 of the next month.'] },
      { es: ['Cómo se hace', 'Se arma la canasta del INEI rubro por rubro, con sus pesos oficiales. Los rubros que se pueden seguir a diario (alimentos frescos, pollo, pescado, combustibles, gas, electricidad) usan precios del día. El resto repite su último cambio o su cambio habitual de la temporada.'], en: ['How it is made', 'The INEI basket is rebuilt item by item with its official weights. Items that can be followed daily (fresh food, chicken, fish, fuels, gas, electricity) use the day’s prices. The rest repeat their latest or usual seasonal change.'] },
      { es: ['Qué pasa cuando sale el dato oficial', 'La cifra del INEI reemplaza a la estimación y ambas quedan a la vista para comparar.'], en: ['When the official figure comes out', 'The INEI figure replaces the estimate and both stay visible for comparison.'] },
    ] },
    { id: 'pbi', kind: 'est', es: 'Crecimiento de la economía (PBI)', en: 'Economic growth (GDP)', href: '/estadisticas/pbi', rows: [
      { es: ['Qué es', 'Cuánto está creciendo la economía en el trimestre en curso, antes de la cifra oficial del INEI.'], en: ['What it is', 'How much the economy is growing in the current quarter, before INEI’s official figure.'] },
      { es: ['Cómo se hace', 'El crecimiento del trimestre es el promedio de sus tres meses. Los meses que el INEI ya publicó se usan tal cual. Los que faltan se estiman con los indicadores que ya salieron y con la producción de cada sector.'], en: ['How it is made', 'Quarterly growth is the average of its three months. Months INEI has already published are used as they are. The missing ones are estimated from the indicators already out and from each sector’s output.'] },
      { es: ['Cuánto se equivoca', `En ${g.n_quarters} trimestres (${g.sample}) se alejó en promedio ${n(g.rmse)} puntos de la cifra oficial cuando aún no había ningún mes publicado, y ${n(g.by_official_months['2'])} puntos con dos meses publicados. Es una reconstrucción con el método actual, no un registro de lo publicado en su momento.`], en: ['How far off it is', `Over ${g.n_quarters} quarters (${String(g.sample).replace(' a ', ' to ')}) it was on average ${n(g.rmse)} points away from the official figure when no month had been published yet, and ${n(g.by_official_months['2'])} points with two months published. This is a reconstruction with the current method, not a record of what was published at the time.`] },
    ] },
    { id: 'supermercados', kind: 'calc', es: 'Precios en supermercados', en: 'Supermarket prices', href: '/estadisticas/precios-diarios', rows: [
      { es: ['Qué es', `Los precios de las tiendas en línea de ${stores}, recogidos todos los días. El último día había ${num(en, withPrice, 0)} productos con precio; de ellos, ${num(en, compared, 0)} también tenían precio el día anterior en la misma tienda y son los que entran en el índice.`], en: ['What it is', `Prices in the online stores of ${stores}, collected every day. On the latest day ${num(en, withPrice, 0)} products had a price; ${num(en, compared, 0)} of them also had one the day before in the same store, and those enter the index.`] },
      { es: ['Cómo se hace', 'Se compara el precio de cada producto con el del día anterior, siempre el mismo producto en la misma tienda. Los cambios se promedian por rubro y los rubros se suman con los pesos de la canasta del INEI.'], en: ['How it is made', 'Each product’s price is compared with the day before, always the same product in the same store. Changes are averaged by item group and the groups are added with the weights of the INEI basket.'] },
      { es: ['Qué no es', 'No es la inflación oficial: cubre solo supermercados de Lima, no mercados, bodegas ni servicios.'], en: ['What it is not', 'It is not official inflation: it covers Lima supermarkets only, not markets, corner shops or services.'] },
    ] },
    { id: 'mayoristas', kind: 'off', es: 'Precios en mercados mayoristas', en: 'Wholesale market prices', href: '/estadisticas/precios-diarios/mayoristas', rows: [
      { es: ['Qué es', `El precio por kilo de ${w.n_products} alimentos en los mercados mayoristas de Lima, día por día.`], en: ['What it is', `The price per kilo of ${w.n_products} foods in Lima’s wholesale markets, day by day.`] },
      { es: ['De dónde sale', 'Del boletín diario del Ministerio de Desarrollo Agrario y Riego (MIDAGRI). Qhawarina lo lee cada noche y no cambia las cifras.'], en: ['Where it comes from', 'From the daily bulletin of the Ministry of Agrarian Development (MIDAGRI). Qhawarina reads it every night and does not alter the figures.'] },
    ] },
    { id: 'pobreza', kind: 'est', es: 'Pobreza', en: 'Poverty', href: '/estadisticas/pobreza', rows: [
      { es: ['Lo medido', 'La pobreza del país y de cada departamento se calcula con la Encuesta Nacional de Hogares (ENAHO) del INEI. Las cifras nacionales coinciden con las oficiales.'], en: ['What is measured', 'Poverty in the country and in each department is computed from INEI’s National Household Survey (ENAHO). National figures match the official ones.'] },
      { es: ['La estimación del año en curso', `Parte del último dato medido y se mueve con el crecimiento económico y la inflación. Para el cierre de un año se ha equivocado en alrededor de ${n(q.pseudo_oos_rmse_pp)} puntos.`], en: ['The estimate for the current year', `It starts from the last measured figure and moves with economic growth and inflation. For the close of a year it has been off by about ${n(q.pseudo_oos_rmse_pp)} points.`] },
      { es: ['Por distrito', `La encuesta no llega a todos los distritos. Qhawarina pone al día el mapa de pobreza distrital del INEI con las encuestas de ${d.survey_years[0]} a ${d.year} y lo ajusta a la pobreza medida en cada departamento. Frente a los distritos que la encuesta sí mide, se aleja en alrededor de ${n(d.cv_rmse_pp)} puntos, y parte de esa diferencia es el azar de la propia encuesta.`], en: ['By district', `The survey does not reach every district. Qhawarina brings INEI’s district poverty map up to date with the ${d.survey_years[0]} to ${d.year} surveys and adjusts it to the poverty measured in each department. Against the districts the survey does measure, it is off by about ${n(d.cv_rmse_pp)} points, and part of that gap is the survey’s own sampling noise.`] },
    ] },
    { id: 'empleo', kind: 'calc', es: 'Empleo, ingresos y hogares', en: 'Employment, income and households', href: '/estadisticas/empleo', rows: [
      { es: ['De dónde sale', 'El empleo en Lima viene de la Encuesta Permanente de Empleo del INEI. Los ingresos, el gasto de los hogares y los perfiles por departamento vienen de la ENAHO y la encuesta de salud ENDES, calculados con los archivos de cada encuesta.'], en: ['Where it comes from', 'Employment in Lima comes from INEI’s Permanent Employment Survey. Income, household spending and department profiles come from ENAHO and the ENDES health survey, computed from each survey’s files.'] },
      { es: ['Qué tener en cuenta', 'Son encuestas: en departamentos pequeños el margen de error es amplio.'], en: ['Keep in mind', 'These are surveys: in small departments the margin of error is wide.'] },
    ] },
    { id: 'mercado-laboral', kind: 'calc', es: 'Indicador semanal del mercado laboral', en: 'Weekly labour market indicator', href: '/estadisticas/mercado-laboral', pdf: '/assets/papers/isml_peru.pdf', rows: [
      { es: ['Qué es', 'Una lectura semanal de las condiciones del empleo en el Perú. 100 es el promedio de 2023 a 2025.'], en: ['What it is', 'A weekly reading of employment conditions in Peru. 100 is the average from 2023 to 2025.'] },
      { es: ['Cómo se hace', 'Un modelo estadístico junta cuatro cifras oficiales que salen en fechas distintas: empleo formal privado, desempleo y empleo adecuado en Lima, y planes de contratación de las empresas.'], en: ['How it is made', 'A statistical model brings together four official figures published on different dates: formal private employment, unemployment and adequate employment in Lima, and the hiring plans of firms.'] },
      { es: ['Qué tener en cuenta', 'Las lecturas de las últimas semanas cambian cuando llegan datos oficiales nuevos. No es una medida del número de empleos.'], en: ['Keep in mind', 'The readings of the latest weeks change when new official data arrive. It is not a measure of the number of jobs.'] },
    ] },
    { id: 'riesgos', kind: 'calc', es: 'Índice de riesgos', en: 'Risk indices', href: '/estadisticas/riesgo-politico', pdf: '/assets/papers/risk_indices_peru.pdf', rows: [
      { es: ['Qué es', 'Cuánto riesgo político y cuánto riesgo económico para el Perú describen cada día las noticias. 100 es el promedio de marzo a noviembre de 2026.'], en: ['What it is', 'How much political and how much economic risk for Peru the news describes each day. 100 is the average from March to November 2026.'] },
      { es: ['Cómo se hace', 'Un modelo de inteligencia artificial lee las noticias de medios peruanos y pone a cada una dos notas de 0 a 100. El índice del día es el promedio de las notas, comparado con el de marzo a noviembre.'], en: ['How it is made', 'An artificial intelligence model reads the news of Peruvian outlets and gives each item two scores from 0 to 100. The index of the day is the average score, compared with that of March to November.'] },
      { es: ['Qué no es', 'No es la probabilidad de una crisis. Es un indicador experimental y un hecho con poca cobertura puede casi no notarse.'], en: ['What it is not', 'It is not the probability of a crisis. It is an experimental indicator, and an event with little coverage may barely show.'] },
    ] },
    { id: 'mar', kind: 'off', es: 'Temperatura del mar y dengue', en: 'Sea temperature and dengue', href: '/estadisticas/el-nino', rows: [
      { es: ['Temperatura del mar', 'Mediciones diarias por satélite de la agencia NOAA de Estados Unidos. Se muestra cuánto más caliente o fría está el agua frente a lo normal para la fecha.'], en: ['Sea temperature', 'Daily satellite measurements from the US agency NOAA. The page shows how much warmer or colder the water is than normal for the date.'] },
      { es: ['Dengue', 'Casos por semana y por departamento, del Centro Nacional de Epidemiología del Ministerio de Salud.'], en: ['Dengue', 'Cases by week and department, from the Ministry of Health’s National Epidemiology Centre.'] },
    ] },
    { id: 'salario-minimo', kind: 'calc', es: 'Salario mínimo', en: 'Minimum wage', href: '/estadisticas/salario-minimo', rows: [
      { es: ['El monto', `S/ ${num(en, M.floor, 0)} al mes. Se fija por decreto y se cambia a mano en el sitio cuando sale uno nuevo.`], en: ['The amount', `S/ ${num(en, M.floor, 0)} a month. It is set by decree and changed by hand on the site when a new one comes out.`] },
      { es: ['Cuánto ganan los trabajadores', `Conteos hechos con la Encuesta Nacional de Hogares de ${M.survey_year} y con la encuesta trimestral de empleo (EPEN). El pago por día, semana o quincena se lleva a un mes. Cambian cuando el INEI publica una encuesta nueva.`], en: ['What workers earn', `Counts made from the ${M.survey_year} National Household Survey and the quarterly employment survey (EPEN). Pay per day, week or fortnight is converted to a month. They change when INEI publishes a new survey.`] },
      { es: ['Qué pasó en los aumentos', 'Resultados de una investigación en curso de Carlos César Chávez Padilla, en revisión académica. Muestran un patrón en la distribución de salarios, no un efecto sobre el empleo. No se recalculan con datos nuevos.'], en: ['What happened after the rises', 'Results of ongoing research by Carlos César Chávez Padilla, under academic review. They show a pattern in the wage distribution, not an effect on employment. They are not recomputed with new data.'] },
    ] },
    { id: 'luces', kind: 'calc', es: 'Luces nocturnas', en: 'Night lights', href: '/observatorio/luces-nocturnas', rows: [
      { es: ['Qué es', 'Cuánta luz artificial ve de noche un satélite de la NASA sobre cada distrito y departamento, mes a mes.'], en: ['What it is', 'How much artificial light a NASA satellite sees at night over each district and department, month by month.'] },
      { es: ['Para qué sirve y para qué no', 'Muestra dónde hay ciudades, carreteras y minas y cómo ha cambiado eso en el tiempo. No mide cuánto crece la economía de un año a otro: Qhawarina lo probó y la relación es nula.'], en: ['What it is good for and what not', 'It shows where there are cities, roads and mines and how that has changed. It does not measure how much the economy grows from one year to the next: Qhawarina tested it and the relation is nil.'] },
    ] },
    { id: 'simuladores', kind: 'est', es: 'Simuladores', en: 'Simulators', href: '/simuladores', rows: [
      { es: ['Salario mínimo', 'Cuenta cuántos asalariados declararon ganar entre el mínimo de hoy y el monto elegido en la Encuesta Nacional de Hogares. No dice qué pasaría con los salarios ni con el empleo.'], en: ['Minimum wage', 'It counts how many employees reported earning between today’s minimum and the chosen amount in the National Household Survey. It does not say what would happen to wages or jobs.'] },
      { es: ['Política monetaria', 'Una regla estimada con datos trimestrales del BCRP desde 2004: cómo ha respondido su tasa a la inflación esperada y a cuánto se aleja la producción de lo normal. Describe lo que ha hecho, no pronostica su próxima decisión.'], en: ['Monetary policy', 'A rule estimated on quarterly BCRP data since 2004: how its rate has responded to expected inflation and to how far output is from normal. It describes what it has done and does not forecast its next decision.'] },
    ] },
    { id: 'dolar', kind: 'off', es: 'Dólar, tasas y bolsa', en: 'Dollar, rates and stock exchange', href: '/estadisticas/intervenciones', rows: [
      { es: ['De dónde sale', 'Series diarias del Banco Central de Reserva del Perú: tipo de cambio entre bancos, compras y ventas de dólares del Banco, tasa de referencia, bonos del Estado y el índice de la Bolsa de Lima.'], en: ['Where it comes from', 'Daily series from the Central Reserve Bank of Peru: bank-to-bank exchange rate, the Bank’s dollar purchases and sales, policy rate, government bonds and the Lima exchange index.'] },
    ] },
  ];

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'How it is made' : 'Cómo se hace'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'Where each figure comes from' : 'De dónde sale cada cifra'}
        </h1>
        <p className="text-[17px] max-w-3xl mb-6" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en
            ? 'Qhawarina publishes three kinds of figures. Official ones, copied without changes from the institution that produces them. Its own calculations on observed data, such as a price index built from shelf prices or a rate computed from a survey. And estimates of what has no figure yet, such as this month\u2019s inflation. Each page says which is which.'
            : 'Qhawarina publica tres tipos de cifras. Las oficiales, copiadas sin cambios de la institución que las produce. Sus propios cálculos sobre datos observados, como un índice hecho con precios de góndola o una tasa calculada con una encuesta. Y estimaciones de lo que todavía no tiene cifra, como la inflación del mes en curso. Cada página dice cuál es cuál.'}
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-2 mb-8 text-[15px]">
          <span className="flex items-center gap-2"><span className="inline-block w-4 h-4 rounded-sm" style={{ background: INK }} />{en ? 'Official figure' : 'Cifra oficial'}</span>
          <span className="flex items-center gap-2"><span className="inline-block w-4 h-4 rounded-sm" style={{ background: '#98651D' }} />{en ? 'Qhawarina calculation on observed data' : 'Cálculo de Qhawarina con datos observados'}</span>
          <span className="flex items-center gap-2"><span className="inline-block w-4 h-4 rounded-sm" style={{ background: TERRA }} />{en ? 'Qhawarina estimate' : 'Estimación de Qhawarina'}</span>
        </div>
        <nav className="flex flex-wrap gap-2 mb-10" aria-label={en ? 'Sections' : 'Secciones'}>
          {cards.map(c => <a key={c.id} href={`#${c.id}`} className="text-[14px] px-3 py-1.5 rounded-full" style={{ background: 'white', border: `1px solid ${RULE}` }}>{en ? c.en : c.es}</a>)}
        </nav>

        {cards.map(c => (
          <section key={c.id} id={c.id} className="mb-10 pt-4 scroll-mt-24" style={{ borderTop: `3px solid ${c.kind === 'est' ? TERRA : c.kind === 'calc' ? '#98651D' : INK}` }}>
            <p className="text-[12px] tracking-[0.12em] uppercase font-bold mb-1" style={{ color: c.kind === 'est' ? TERRA : c.kind === 'calc' ? '#98651D' : SOFT }}>
              {c.kind === 'est' ? (en ? 'Qhawarina estimate' : 'Estimación de Qhawarina') : c.kind === 'calc' ? (en ? 'Qhawarina calculation on observed data' : 'Cálculo de Qhawarina con datos observados') : (en ? 'Official figure' : 'Cifra oficial')}
            </p>
            <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? c.en : c.es}</h2>
            {c.rows.map((r, i) => {
              const [k, v] = en ? r.en : r.es;
              return (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-[190px,1fr] gap-x-6 gap-y-1 py-2.5" style={{ borderTop: i ? `1px solid ${RULE}` : undefined }}>
                  <p className="text-[15px] font-bold">{k}</p>
                  <p className="text-[16px]" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{v}</p>
                </div>
              );
            })}
            <Link href={c.href} className="inline-block mt-2 text-[15px] font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'See the page' : 'Ver la página'}</Link>
            {c.pdf && <a href={c.pdf} target="_blank" rel="noopener" className="inline-block mt-2 ml-6 text-[15px] font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Full paper (PDF)' : 'Paper completo (PDF, en inglés)'}</a>}
          </section>
        ))}

        <p className="text-[14px] max-w-3xl" style={{ color: SOFT, lineHeight: 1.6 }}>
          {en ? 'Each figure is refreshed as often as its source: prices, the dollar and sea temperature every night; dengue every week; inflation, employment and the regional series every month; growth every quarter; surveys once a year or once a quarter. The data behind each chart can be downloaded from its page or from ' : 'Cada cifra se actualiza con la frecuencia de su fuente: precios, dólar y temperatura del mar cada noche; dengue cada semana; inflación, empleo y series regionales cada mes; crecimiento cada trimestre; encuestas una vez al año o al trimestre. Los datos detrás de cada gráfico se pueden descargar desde su página o desde '}
          <Link href="/datos" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'the data page' : 'la página de datos'}</Link>.
        </p>
      </div>
    </div>
  );
}
