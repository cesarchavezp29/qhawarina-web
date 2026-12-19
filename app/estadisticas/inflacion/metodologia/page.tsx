'use client';
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import CiteButton from '../../../components/CiteButton';

function DynamicLastUpdate({ src, isEn }: { src: string; isEn: boolean }) {
  const [dateStr, setDateStr] = useState('');
  useEffect(() => {
    const locale = isEn ? 'en-US' : 'es-PE';
    fetch(src + '?v=' + new Date().toISOString().slice(0, 10))
      .then(r => r.json()).then(d => {
        const iso = d?.metadata?.generated_at ?? new Date().toISOString();
        setDateStr(new Date(iso).toLocaleDateString(locale, { day: '2-digit', month: 'long', year: 'numeric' }));
      }).catch(() => setDateStr(new Date().toLocaleDateString(locale, { day: '2-digit', month: 'long', year: 'numeric' })));
  }, [src, isEn]);
  if (!dateStr) return null;
  return (
    <div className="flex items-center justify-end text-sm text-gray-500">
      <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span>{isEn ? 'Last update:' : 'Última actualización:'} {dateStr}</span>
    </div>
  );
}

export default function InflacionMetodologiaPage() {
  const isEn = useLocale() === 'en';

  return (
    <div className="min-h-screen py-10" style={{ backgroundColor: '#FAF8F4', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Ctext transform='rotate(-45 150 150)' x='20' y='160' font-family='sans-serif' font-size='28' font-weight='700' letter-spacing='4' fill='%232D3142' opacity='0.018'%3EQHAWARINA%3C/text%3E%3C/svg%3E")` }}>
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="text-sm text-gray-500 mb-6">
          <Link href="/estadisticas" className="hover:underline">
            {isEn ? 'Statistics' : 'Estadísticas'}
          </Link>
          {' / '}
          <Link href="/estadisticas/inflacion" className="hover:underline">
            {isEn ? 'Inflation' : 'Inflación'}
          </Link>
          {' / '}
          <span className="text-gray-900 font-medium">{isEn ? 'Methodology' : 'Metodología'}</span>
        </nav>

        <div className="flex items-start justify-between flex-wrap gap-4 mb-2">
          <h1 className="text-4xl font-bold text-gray-900">
            {isEn ? 'Methodology — Inflation Nowcast' : 'Metodología - Nowcast de Inflación'}
          </h1>
          <CiteButton indicator={isEn ? 'Methodology — Inflation Nowcast' : 'Metodología — Nowcast de Inflación'} isEn={isEn} />
        </div>
        <div className="mt-4">
          <DynamicLastUpdate src="/assets/data/inflation_nowcast.json" isEn={isEn} />
        </div>

        {/* Overview */}
        <div className="mt-8 bg-white rounded-lg border border-gray-200 p-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            {isEn ? 'Executive Summary' : 'Resumen Ejecutivo'}
          </h2>
          <p className="text-gray-700 mb-4">
            {isEn
              ? 'The monthly inflation nowcast uses a Dynamic Factor Model (DFM) with lagged factors and an autoregressive term to predict the monthly CPI change (3-month moving average). The model integrates high-frequency prices (supermarkets, wholesalers) with traditional indicators to detect inflationary pressures before the monthly INEI official publication.'
              : 'El nowcast de inflación mensual utiliza un Modelo de Factores Dinámicos (DFM) con factores rezagados y término autorregresivo para predecir la variación mensual del IPC (promedio móvil 3 meses). El modelo integra precios de alta frecuencia (supermercados, mayoristas) con indicadores tradicionales para detectar presiones inflacionarias antes de la publicación oficial mensual del INEI.'}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">RMSE (3M-MA)</div>
              <div className="text-2xl font-bold" style={{ color: '#C65D3E' }}>0.319 pp</div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">{isEn ? 'Early Backtest R²' : 'R² Early Backtest'}</div>
              <div className="text-2xl font-bold" style={{ color: '#2A9D8F' }}>0.70-0.82</div>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">{isEn ? 'vs AR(1)' : 'vs AR(1)'}</div>
              <div className="text-2xl font-bold" style={{ color: '#4A7C8C' }}>-0.9%</div>
              <div className="text-xs text-gray-600">Rel.RMSE = 0.991</div>
            </div>
          </div>
        </div>

        {/* Model Architecture */}
        <div className="mt-8 bg-white rounded-lg border border-gray-200 p-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            {isEn ? '1. Model Architecture' : '1. Arquitectura del Modelo'}
          </h2>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-3">
            {isEn ? '1.1 DFM with Lagged Factors' : '1.1 DFM con Factores Rezagados'}
          </h3>
          <p className="text-gray-700 mb-4">
            {isEn
              ? 'Unlike the GDP model, the inflation model includes lagged factors to capture price transmission dynamics:'
              : 'A diferencia del modelo de PBI, el modelo de inflación incluye factores rezagados para capturar dinámicas de transmisión de precios:'}
          </p>
          <div className="bg-gray-100 p-4 rounded font-mono text-sm mb-4 overflow-x-auto">
            IPC<sub>t</sub> = α + β<sub>0</sub>&apos;F<sub>t</sub> + β<sub>1</sub>&apos;F<sub>t-1</sub> + γ·IPC<sub>t-1</sub> + ε<sub>t</sub>
          </div>
          <p className="text-gray-700 mb-4">{isEn ? 'Where:' : 'Donde:'}</p>
          <ul className="list-disc pl-6 mb-4 space-y-1 text-gray-700">
            <li><strong>F<sub>t</sub></strong>: {isEn ? 'Contemporary factors (K=3)' : 'Factores contemporáneos (K=3)'}</li>
            <li><strong>F<sub>t-1</sub></strong>: {isEn ? 'Factors with 1-month lag' : 'Factores con 1 mes de rezago'}</li>
            <li><strong>IPC<sub>t-1</sub></strong>: {isEn ? 'Autoregressive term (inflationary inertia)' : 'Término autorregresivo (inercia inflacionaria)'}</li>
          </ul>
          <p className="text-gray-700 mb-4">
            {isEn
              ? 'Including lags improves R² from 0.139 (contemporary factors only) to 0.199 (with lags).'
              : 'La inclusión de rezagos mejora R² de 0.139 (solo factores contemporáneos) a 0.199 (con rezagos).'}
          </p>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-3">
            {isEn ? '1.2 Target: Smoothed Monthly Change (3M-MA)' : '1.2 Target: Variación Mensual Suavizada (3M-MA)'}
          </h3>
          <p className="text-gray-700 mb-4">
            {isEn
              ? 'Key to model performance: we predict the monthly CPI change with a 3-month moving average instead of the raw monthly change.'
              : 'Clave para el desempeño del modelo: predecimos la variación mensual del IPC con promedio móvil de 3 meses en lugar de la variación cruda mensual.'}
          </p>
          <div className="bg-gray-100 p-4 rounded font-mono text-sm mb-4">
            IPC_3M<sub>t</sub> = (var<sub>t</sub> + var<sub>t-1</sub> + var<sub>t-2</sub>) / 3
          </div>
          <p className="text-gray-700 mb-4"><strong>{isEn ? 'Benefits:' : 'Beneficios:'}</strong></p>
          <ul className="list-disc pl-6 mb-4 space-y-1 text-gray-700">
            <li>{isEn ? 'Reduces volatility 30% (from 0.323 to 0.225) while preserving short-term signal' : 'Reduce volatilidad 30% (de 0.323 a 0.225) preservando señal de corto plazo'}</li>
            <li>{isEn ? 'Improves R² from ~0.14 (raw change) to 0.70-0.82 (3M-MA) in early backtest' : 'Mejora R² de ~0.14 (variación cruda) a 0.70-0.82 (3M-MA) en early backtest'}</li>
            <li>{isEn ? 'More robust to transitory shocks (sales, one-off events)' : 'Más robusto a shocks transitorios (ofertas, eventos únicos)'}</li>
          </ul>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
            <p className="text-sm text-blue-900">
              <strong>{isEn ? 'Why NOT use 12m change?' : '¿Por qué NO usar variación 12m?'}</strong>{' '}
              {isEn
                ? 'The year-on-year change (CPI 12m) is too persistent (autocorrelation ~0.95) — a simple AR(1) predicts it almost perfectly. DFM adds no value for such smooth targets. The smoothed monthly change (3M-MA) finds the optimal balance between volatility and predictability.'
                : 'La variación interanual (IPC 12m) es demasiado persistente (autocorrelación ~0.95) - un modelo AR(1) simple la predice casi perfectamente. DFM no agrega valor para targets tan suaves. La variación mensual suavizada (3M-MA) encuentra el balance óptimo entre volatilidad y predictibilidad.'}
            </p>
          </div>
        </div>

        {/* Data Sources */}
        <div className="mt-8 bg-white rounded-lg border border-gray-200 p-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            {isEn ? '2. Data Sources' : '2. Fuentes de Datos'}
          </h2>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-3">
            {isEn ? '2.1 High-Frequency Prices' : '2.1 Precios de Alta Frecuencia'}
          </h3>
          <p className="text-gray-700 mb-4">
            {isEn
              ? 'Key innovation: daily/weekly prices that anticipate the official monthly CPI:'
              : 'Innovación clave: precios diarios/semanales que anticipan el IPC mensual oficial:'}
          </p>

          <div className="overflow-x-auto mb-6">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{isEn ? 'Source' : 'Fuente'}</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{isEn ? 'Coverage' : 'Cobertura'}</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{isEn ? 'Frequency' : 'Frecuencia'}</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{isEn ? 'Method' : 'Método'}</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr>
                  <td className="px-4 py-2 font-medium text-gray-900">{isEn ? 'Supermarkets' : 'Supermercados'}</td>
                  <td className="px-4 py-2 text-gray-700">42,710 SKUs (Plaza Vea, Metro, Wong)</td>
                  <td className="px-4 py-2 text-gray-600">{isEn ? 'Daily' : 'Diaria'}</td>
                  <td className="px-4 py-2 text-gray-600">Scraping VTEX API</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-medium text-gray-900">MIDAGRI {isEn ? 'Wholesale' : 'Mayorista'}</td>
                  <td className="px-4 py-2 text-gray-700">{isEn ? 'Fruits, vegetables, tubers (GMML)' : 'Frutas, verduras, tubérculos (GMML)'}</td>
                  <td className="px-4 py-2 text-gray-600">{isEn ? 'Daily' : 'Diaria'}</td>
                  <td className="px-4 py-2 text-gray-600">Scraping PDFs {isEn ? 'bulletins' : 'boletines'}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-medium text-gray-900">MIDAGRI {isEn ? 'Chicken' : 'Pollo'}</td>
                  <td className="px-4 py-2 text-gray-700">{isEn ? 'Wholesale/retail chicken, eggs' : 'Pollo mayorista/minorista, huevos'}</td>
                  <td className="px-4 py-2 text-gray-600">{isEn ? 'Daily' : 'Diaria'}</td>
                  <td className="px-4 py-2 text-gray-600">Scraping PDFs {isEn ? 'poultry' : 'aves'}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-3">
            {isEn ? '2.2 Supermarket Price Index (BPP for Peru)' : '2.2 Índice de Supermercados (BPP para Perú)'}
          </h3>
          <p className="text-gray-700 mb-4">
            {isEn
              ? 'Similar to the MIT Billion Prices Project, we build a daily price index by monitoring online supermarkets. Method: bilateral Jevons (geometric mean of price ratios).'
              : 'Similar al Billion Prices Project del MIT, construimos un índice diario de precios monitoreando supermercados en línea. Método: Jevons bilateral (media geométrica de ratios de precios).'}
          </p>
          <div className="bg-gray-100 p-4 rounded font-mono text-sm mb-4">
            I<sub>t</sub> = I<sub>t-1</sub> · exp( (1/N) Σ log(p<sub>i,t</sub> / p<sub>i,t-1</sub>) )
          </div>
          <p className="text-gray-700 mb-4">
            {isEn
              ? 'Only includes products present on both dates. Filters extreme ratios (0.5 < ratio < 2.0) to remove sales and scraping errors.'
              : 'Solo incluye productos presentes en ambas fechas. Filtra ratios extremos (0.5 < ratio < 2.0) para eliminar ofertas y errores de scraping.'}
          </p>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-3">
            {isEn ? '2.3 Traditional Indicators (25 series)' : '2.3 Indicadores Tradicionales (25 series)'}
          </h3>
          <ul className="list-disc pl-6 mb-4 space-y-1 text-gray-700">
            <li>{isEn ? 'Nominal exchange rate and volatility (BCRP)' : 'Tipo de cambio nominal y volatilidad (BCRP)'}</li>
            <li>{isEn ? 'Aggregate wholesale prices (BCRP)' : 'Precios al por mayor agregados (BCRP)'}</li>
            <li>{isEn ? 'CPI components: core, non-core, food (INEI)' : 'Componentes del IPC: core, no-core, alimentos (INEI)'}</li>
            <li>{isEn ? 'Business inflation expectations (BCRP)' : 'Expectativas de inflación empresarial (BCRP)'}</li>
            <li>{isEn ? 'Fuel prices (OSINERGMIN)' : 'Precios de combustibles (OSINERGMIN)'}</li>
            <li>{isEn ? 'Wages and salaries (MTPE)' : 'Salarios y remuneraciones (MTPE)'}</li>
          </ul>
        </div>

        {/* Performance */}
        <div className="mt-8 bg-white rounded-lg border border-gray-200 p-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            {isEn ? '3. Performance and Validation' : '3. Desempeño y Validación'}
          </h2>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-3">
            {isEn ? '3.1 Out-of-Sample Backtest' : '3.1 Backtest Out-of-Sample'}
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{isEn ? 'Model' : 'Modelo'}</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">RMSE (pp)</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">MAE (pp)</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Rel.RMSE</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr className="bg-blue-50">
                  <td className="px-4 py-2 font-semibold text-gray-900">DFM ({isEn ? 'factors + lags + AR' : 'factores + rezagos + AR'})</td>
                  <td className="px-4 py-2 text-right font-bold text-blue-900">0.319</td>
                  <td className="px-4 py-2 text-right text-blue-900">0.241</td>
                  <td className="px-4 py-2 text-right text-blue-900">0.991</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-gray-900">AR(1)</td>
                  <td className="px-4 py-2 text-right text-gray-700">0.322</td>
                  <td className="px-4 py-2 text-right text-gray-700">0.248</td>
                  <td className="px-4 py-2 text-right text-gray-700">1.000</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-gray-900">Random Walk</td>
                  <td className="px-4 py-2 text-right text-gray-700">0.402</td>
                  <td className="px-4 py-2 text-right text-gray-700">0.316</td>
                  <td className="px-4 py-2 text-right text-gray-700">1.248</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="text-gray-700 mt-4 mb-4">
            {isEn
              ? 'DFM barely beats AR(1) in global RMSE (-0.9%), but the value lies in:'
              : 'El DFM apenas supera AR(1) en RMSE global (-0.9%), pero el valor está en:'}
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-1 text-gray-700">
            <li><strong>{isEn ? 'Early detection:' : 'Detección temprana:'}</strong> {isEn ? 'Supermarket daily prices give signals days in advance' : 'Precios diarios de supermercados dan señales con días de anticipación'}</li>
            <li><strong>{isEn ? 'Turning points:' : 'Puntos de inflexión:'}</strong> {isEn ? 'DFM better captures trend changes than AR(1)' : 'DFM captura mejor cambios de tendencia que AR(1)'}</li>
            <li><strong>{isEn ? 'Early backtest R²:' : 'Early backtest R²:'}</strong> {isEn ? '0.70-0.82 indicates good predictive capacity during training period' : '0.70-0.82 indica buena capacidad predictiva en período de entrenamiento'}</li>
          </ul>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-3">
            {isEn ? '3.2 Current Nowcast (Feb 2026)' : '3.2 Nowcast Actual (Feb 2026)'}
          </h3>
          <div className="rounded-xl p-4" style={{ background: '#F0FAF8', border: '1px solid #2A9D8F40' }}>
            <p className="text-green-900 font-medium">
              {isEn ? 'CPI Feb-2026 (3M-MA):' : 'IPC Feb-2026 (3M-MA):'} <strong>+0.29%</strong>
            </p>
            <p className="text-sm text-green-800 mt-2">
              {isEn ? 'Error vs official: 0.003% | R² = 0.199 | Full panel through Jan-2026' : 'Error vs oficial: 0.003% | R² = 0.199 | Panel completo a través de Ene-2026'}
            </p>
          </div>
        </div>

        {/* High-Frequency Prices */}
        <div className="mt-8 bg-white rounded-lg border border-gray-200 p-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            {isEn ? '4. High-Frequency Price Index' : '4. Índice de Precios de Alta Frecuencia'}
          </h2>
          <p className="text-gray-700 mb-4">
            {isEn
              ? 'Complement to the monthly nowcast: a daily index that monitors prices in near real time.'
              : 'Complemento al nowcast mensual: un índice diario que monitorea precios en tiempo casi real.'}
          </p>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-3">
            {isEn ? '4.1 BPP Methodology' : '4.1 Metodología BPP'}
          </h3>
          <p className="text-gray-700 mb-4">
            {isEn
              ? 'Inspired by the Billion Prices Project (Cavallo & Rigobon, 2016), scraped from Peruvian supermarkets:'
              : 'Inspirado en el Billion Prices Project (Cavallo & Rigobon, 2016), scraped de supermercados peruanos:'}
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-1 text-gray-700">
            <li>{isEn ? '42,710 SKUs monitored daily' : '42,710 SKUs monitoreados diariamente'}</li>
            <li>{isEn ? '3 main chains: Plaza Vea, Metro, Wong' : '3 cadenas principales: Plaza Vea, Metro, Wong'}</li>
            <li>{isEn ? 'Bilateral Jevons index (base = 100)' : 'Índice Jevons bilateral (base = 100)'}</li>
            <li>{isEn ? 'No publication lag (daily update)' : 'Sin rezago de publicación (actualización diaria)'}</li>
          </ul>

          <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-3">
            {isEn ? '4.2 Advantages and Limitations' : '4.2 Ventajas y Limitaciones'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl p-4" style={{ background: '#F0FAF8', border: '1px solid #2A9D8F40' }}>
              <h4 className="font-semibold text-green-900 mb-2">✓ {isEn ? 'Advantages' : 'Ventajas'}</h4>
              <ul className="list-disc pl-4 text-sm text-green-800 space-y-1">
                <li>{isEn ? 'Daily frequency vs monthly CPI' : 'Frecuencia diaria vs IPC mensual'}</li>
                <li>{isEn ? 'No publication lag' : 'Sin rezago de publicación'}</li>
                <li>{isEn ? 'Wide coverage (42K products)' : 'Gran cobertura (42K productos)'}</li>
                <li>{isEn ? 'Replicates MIT BPP methodology' : 'Replica metodología MIT BPP'}</li>
              </ul>
            </div>
            <div className="rounded-xl p-4" style={{ background: '#FDFAF4', border: '1px solid #E8E4DF' }}>
              <h4 className="font-semibold text-yellow-900 mb-2">⚠ {isEn ? 'Limitations' : 'Limitaciones'}</h4>
              <ul className="list-disc pl-4 text-sm text-yellow-800 space-y-1">
                <li>{isEn ? 'Supermarkets only (not traditional markets)' : 'Solo supermercados (no mercados tradicionales)'}</li>
                <li>{isEn ? 'Biased toward Lima Metropolitan' : 'Sesgado hacia Lima Metropolitana'}</li>
                <li>{isEn ? 'Does not include services (~50% of CPI)' : 'No incluye servicios (~50% de CPI)'}</li>
                <li>{isEn ? 'Sensitive to promotions/sales' : 'Sensible a promociones/ofertas'}</li>
              </ul>
            </div>
          </div>

          <p className="text-gray-700 mt-4">
            {isEn ? 'See ' : 'Ver '}
            <Link href="/estadisticas/inflacion/precios-alta-frecuencia" className="text-blue-700 hover:underline">
              {isEn ? 'daily price index' : 'índice de precios diarios'}
            </Link>
            {isEn ? ' for updated data.' : ' para datos actualizados.'}
          </p>
        </div>

        {/* Limitations */}
        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-yellow-900 mb-3">⚠️ {isEn ? 'Limitations' : 'Limitaciones'}</h3>
          <ul className="list-disc pl-6 space-y-2 text-yellow-800 text-sm">
            <li>
              <strong>{isEn ? 'Marginal advantage over AR(1):' : 'Ventaja marginal sobre AR(1):'}</strong>{' '}
              {isEn
                ? 'Rel.RMSE = 0.991 indicates only -0.9% improvement. DFM value lies in early detection of changes, not massive error reduction.'
                : 'Rel.RMSE = 0.991 indica solo -0.9% de mejora. El valor del DFM está en detección temprana de cambios, no en reducción masiva de error.'}
            </li>
            <li>
              <strong>{isEn ? 'Scraping dependency:' : 'Dependencia de scraping:'}</strong>{' '}
              {isEn
                ? 'Changes in website structure can break scrapers. Continuous maintenance required.'
                : 'Cambios en estructura de sitios web pueden romper scrapers. Mantenimiento continuo requerido.'}
            </li>
            <li>
              <strong>{isEn ? 'Geographic coverage:' : 'Cobertura geográfica:'}</strong>{' '}
              {isEn
                ? 'High-frequency prices concentrated in Lima. Regional inflation may differ.'
                : 'Precios de alta frecuencia concentrados en Lima. Inflación regional puede diferir.'}
            </li>
            <li>
              <strong>{isEn ? 'Services not covered:' : 'Servicios no cubiertos:'}</strong>{' '}
              {isEn
                ? 'Supermarket index does not capture ~50% of CPI (services, rents, health, education).'
                : 'Índice de supermercados no captura ~50% del CPI (servicios, alquileres, salud, educación).'}
            </li>
          </ul>
        </div>

        {/* References */}
        <div className="mt-8 bg-white rounded-lg border border-gray-200 p-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            {isEn ? 'References' : 'Referencias'}
          </h2>
          <div className="space-y-3 text-sm text-gray-700">
            <p>
              <strong>Cavallo, A., & Rigobon, R. (2016).</strong> &quot;The Billion Prices Project: Using online
              prices for measurement and research.&quot; <em>Journal of Economic Perspectives</em>, 30(2), 151-178.
            </p>
            <p>
              <strong>Bok, B., Caratelli, D., Giannone, D., Sbordone, A. M., & Tambalotti, A. (2018).</strong>
              {' '}&quot;Macroeconomic nowcasting and forecasting with big data.&quot;{' '}
              <em>Annual Review of Economics</em>, 10, 615-643.
            </p>
            <p>
              <strong>Koop, G., & Korobilis, D. (2012).</strong> &quot;Forecasting inflation using dynamic model
              averaging.&quot; <em>International Economic Review</em>, 53(3), 867-886.
            </p>
            <p>
              <strong>Giannone, D., Monti, F., & Reichlin, L. (2009).</strong> &quot;Incorporating conjunctural
              analysis in structural models.&quot; In <em>Wiley Handbook in Applied Econometrics</em>, 41-57.
            </p>
          </div>
        </div>

        {/* Code Link */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-600 mb-2">
            {isEn ? 'Source code available in the ' : 'Código fuente disponible en el '}
            <a
              href="https://github.com/btorressz/nexus"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium hover:underline" style={{ color: '#C65D3E' }}
            >
              {isEn ? 'NEXUS repository' : 'repositorio NEXUS'}
            </a>
          </p>
          <p className="text-xs text-gray-500">
            {isEn ? 'See:' : 'Ver:'}{' '}
            <code className="bg-gray-100 px-2 py-1 rounded">src/models/dfm.py</code>,{' '}
            <code className="bg-gray-100 px-2 py-1 rounded">src/ingestion/midagri.py</code>,{' '}
            <code className="bg-gray-100 px-2 py-1 rounded">scripts/build_daily_index.py</code>
          </p>
        </div>
      </div>
    </div>
  );
}
