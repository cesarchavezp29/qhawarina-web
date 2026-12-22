'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';

interface SearchItemBase {
  title_es: string;
  subtitle_es: string;
  title_en: string;
  subtitle_en: string;
  href: string;
  icon: string;
  keywords: string[];
}

interface SearchItem {
  title: string;
  subtitle: string;
  href: string;
  icon: string;
  keywords: string[];
}

const SEARCH_INDEX: SearchItemBase[] = [
  // The site's current pages, in the order of the header menu. Keep in step with Header.tsx.
  { title_es: "Inicio", subtitle_es: "La economía peruana, día a día", title_en: "Home", subtitle_en: "Peru's economy, day by day", href: "/", icon: '', keywords: ["inicio", "home", "portada"] },
  { title_es: "Estadísticas", subtitle_es: "Todos los indicadores en un lugar", title_en: "Statistics", subtitle_en: "All indicators in one place", href: "/estadisticas", icon: '', keywords: ["estadisticas", "indicadores", "statistics"] },
  { title_es: "PBI y crecimiento", subtitle_es: "Cuánto crece la economía y la estimación del trimestre en curso", title_en: "GDP and growth", subtitle_en: "How fast the economy grows and the estimate for the current quarter", href: "/estadisticas/pbi", icon: '', keywords: ["pbi", "gdp", "crecimiento", "economia", "growth"] },
  { title_es: "PBI: evolución", subtitle_es: "El crecimiento trimestre a trimestre", title_en: "GDP: over time", subtitle_en: "Growth quarter by quarter", href: "/estadisticas/pbi/graficos", icon: '', keywords: ["pbi", "serie", "historico", "evolucion"] },
  { title_es: "PBI por sectores", subtitle_es: "Minería, construcción, pesca, comercio y los demás", title_en: "GDP by sector", subtitle_en: "Mining, construction, fishing, trade and the rest", href: "/estadisticas/pbi/sectores", icon: '', keywords: ["sectores", "mineria", "construccion", "pesca", "manufactura", "sectors"] },
  { title_es: "Economía por departamento", subtitle_es: "Producción, electricidad, crédito e impuestos por región", title_en: "Economy by department", subtitle_en: "Output, electricity, credit and taxes by region", href: "/estadisticas/pbi/mapas", icon: '', keywords: ["regional", "departamentos", "mapa", "region"] },
  { title_es: "Inflación oficial", subtitle_es: "La inflación del INEI y la estimación de Qhawarina para el mes", title_en: "Official inflation", subtitle_en: "INEI inflation and the Qhawarina estimate for the month", href: "/estadisticas/inflacion", icon: '', keywords: ["inflacion", "ipc", "precios", "inflation", "cpi"] },
  { title_es: "Inflación en tiempo real", subtitle_es: "Precios de supermercados día a día", title_en: "Inflation in real time", subtitle_en: "Supermarket prices day by day", href: "/estadisticas/inflacion/tiempo-real", icon: '', keywords: ["tiempo real", "diario", "inflacion"] },
  { title_es: "Inflación: evolución", subtitle_es: "La inflación mes a mes desde hace años", title_en: "Inflation: over time", subtitle_en: "Inflation month by month over the years", href: "/estadisticas/inflacion/graficos", icon: '', keywords: ["inflacion", "serie", "historico"] },
  { title_es: "Inflación por categorías", subtitle_es: "Alimentos, energía, servicios y el resto", title_en: "Inflation by category", subtitle_en: "Food, energy, services and the rest", href: "/estadisticas/inflacion/categorias", icon: '', keywords: ["categorias", "alimentos", "energia", "subyacente", "core"] },
  { title_es: "Inflación por ciudades", subtitle_es: "Las 26 ciudades que mide el INEI", title_en: "Inflation by city", subtitle_en: "The 26 cities INEI measures", href: "/estadisticas/inflacion/mapas", icon: '', keywords: ["ciudades", "regional", "mapa", "cities"] },
  { title_es: "Tu canasta", subtitle_es: "Cuánto cuesta lo que compras", title_en: "Your basket", subtitle_en: "What your shopping costs", href: "/canasta", icon: '', keywords: ["canasta", "compras", "basket"] },
  { title_es: "Precios en supermercados", subtitle_es: "Índice diario de tres supermercados de Lima", title_en: "Supermarket prices", subtitle_en: "Daily index from three Lima supermarkets", href: "/estadisticas/precios-diarios", icon: '', keywords: ["supermercados", "precios diarios", "plaza vea", "metro", "wong"] },
  { title_es: "Supermercados, producto por producto", subtitle_es: "Busca un producto y mira su precio", title_en: "Supermarkets, product by product", subtitle_en: "Look up a product and its price", href: "/precios", icon: '', keywords: ["producto", "precio", "buscar"] },
  { title_es: "Precio habitual en supermercados", subtitle_es: "Envasados en Plaza Vea, Metro y Wong frente al IPC del INEI", title_en: "Usual price in supermarkets", subtitle_en: "Packaged goods in Plaza Vea, Metro and Wong against INEI's CPI", href: "/estadisticas/precios-supermercados", icon: '', keywords: ["supermercado", "precio habitual", "plaza vea", "metro", "wong", "envasados", "ipc"] },
  { title_es: "Precios mayoristas", subtitle_es: "Mercados mayoristas de Lima (MIDAGRI)", title_en: "Wholesale prices", subtitle_en: "Lima wholesale markets (MIDAGRI)", href: "/estadisticas/precios-diarios/mayoristas", icon: '', keywords: ["mayoristas", "midagri", "papa", "pollo", "limon", "wholesale"] },
  { title_es: "Mayoristas, producto por producto", subtitle_es: "El precio de cada producto en los mercados mayoristas", title_en: "Wholesale, product by product", subtitle_en: "Each product's price in wholesale markets", href: "/estadisticas/precios-diarios/mayoristas/productos", icon: '', keywords: ["mayoristas", "producto"] },
  { title_es: "Empleo y salarios", subtitle_es: "Empleo e ingresos en Lima", title_en: "Jobs and wages", subtitle_en: "Jobs and earnings in Lima", href: "/estadisticas/empleo", icon: '', keywords: ["empleo", "trabajo", "salarios", "ingresos", "jobs"] },
  { title_es: "Dólar y mercados financieros", subtitle_es: "Tipo de cambio, Banco Central, tasas y bolsa", title_en: "Dollar and financial markets", subtitle_en: "Exchange rate, Central Bank, rates and stocks", href: "/estadisticas/intervenciones", icon: '', keywords: ["dolar", "tipo de cambio", "bcrp", "tasas", "bolsa", "fx"] },
  { title_es: "Calendario económico", subtitle_es: "Qué cifras salen en los próximos meses", title_en: "Economic calendar", subtitle_en: "Which figures come out in the next months", href: "/estadisticas/calendario", icon: '', keywords: ["calendario", "fechas", "inei", "bcrp", "calendar"] },
  { title_es: "Ingresos, desigualdad y gasto", subtitle_es: "Cómo viven los hogares según la ENAHO", title_en: "Income, inequality and spending", subtitle_en: "How households live, from ENAHO", href: "/estadisticas/hogares", icon: '', keywords: ["hogares", "ingresos", "desigualdad", "gasto", "enaho"] },
  { title_es: "Pobreza", subtitle_es: "La pobreza medida por el INEI y la estimación de Qhawarina", title_en: "Poverty", subtitle_en: "Poverty measured by INEI and the Qhawarina estimate", href: "/estadisticas/pobreza", icon: '', keywords: ["pobreza", "poverty"] },
  { title_es: "Pobreza: evolución", subtitle_es: "La pobreza trimestre a trimestre", title_en: "Poverty: over time", subtitle_en: "Poverty quarter by quarter", href: "/estadisticas/pobreza/trimestral", icon: '', keywords: ["pobreza", "trimestral", "quarterly"] },
  { title_es: "Pobreza por departamento", subtitle_es: "Mapa de 2004 a 2025", title_en: "Poverty by department", subtitle_en: "Map from 2004 to 2025", href: "/estadisticas/pobreza/mapas", icon: '', keywords: ["pobreza", "departamentos", "mapa", "regional"] },
  { title_es: "Pobreza por distrito", subtitle_es: "Los 1.891 distritos del país", title_en: "Poverty by district", subtitle_en: "All 1,891 districts", href: "/estadisticas/pobreza/distritos", icon: '', keywords: ["pobreza", "distritos", "distrital", "districts"] },
  { title_es: "Perú por departamentos", subtitle_es: "Compara dos departamentos en varios temas", title_en: "Peru by department", subtitle_en: "Compare two departments across topics", href: "/estadisticas/departamentos", icon: '', keywords: ["departamentos", "regiones", "comparar"] },
  { title_es: "El Niño y temperatura del mar", subtitle_es: "El mar frente a la costa peruana", title_en: "El Niño and sea temperature", subtitle_en: "The sea off the Peruvian coast", href: "/estadisticas/el-nino", icon: '', keywords: ["nino", "el nino", "mar", "temperatura", "enso"] },
  { title_es: "Dengue por departamento", subtitle_es: "Casos semana a semana", title_en: "Dengue by department", subtitle_en: "Cases week by week", href: "/estadisticas/dengue", icon: '', keywords: ["dengue", "salud", "casos"] },
  { title_es: "Luces nocturnas", subtitle_es: "Cómo se ilumina el Perú de noche, visto por satélite", title_en: "Nighttime lights", subtitle_en: "How Peru lights up at night, seen by satellite", href: "/observatorio/luces-nocturnas", icon: '', keywords: ["luces", "satelite", "nasa", "noche", "lights"] },
  { title_es: "Simuladores", subtitle_es: "Decide el salario mínimo o la tasa del BCRP", title_en: "Simulators", subtitle_en: "Set the minimum wage or the central bank rate", href: "/simuladores", icon: '', keywords: ["simuladores", "tasa", "bcrp", "politica monetaria", "salario minimo", "simulators"] },
  { title_es: "Salario mínimo", subtitle_es: "Quiénes ganan cerca del mínimo y qué pasó con los aumentos", title_en: "Minimum wage", subtitle_en: "Who earns near the minimum and what past rises did", href: "/estadisticas/salario-minimo", icon: '', keywords: ["salario minimo", "remuneracion", "sueldo", "minimum wage"] },
  { title_es: "Notas e investigaciones", subtitle_es: "Textos hechos con estas cifras", title_en: "Notes and research", subtitle_en: "Pieces written with these figures", href: "/publicaciones", icon: '', keywords: ["publicaciones", "notas", "columnas", "investigacion", "hilos", "documentos de trabajo", "papers", "threads", "working papers"] },
  { title_es: "Descargar datos", subtitle_es: "Las cifras en CSV y JSON, gratis", title_en: "Download data", subtitle_en: "The figures in CSV and JSON, free", href: "/datos", icon: '', keywords: ["datos", "descarga", "csv", "json", "download"] },
  { title_es: "Metodología", subtitle_es: "Cómo se hace cada cifra", title_en: "Methodology", subtitle_en: "How each figure is made", href: "/metodologia", icon: '', keywords: ["metodologia", "metodo", "fuentes", "methodology"] },
  { title_es: "El proyecto y contacto", subtitle_es: "Qué es Qhawarina y cómo escribirle", title_en: "The project and contact", subtitle_en: "What Qhawarina is and how to reach it", href: "/sobre-nosotros", icon: '', keywords: ["nosotros", "contacto", "about"] },
];

function resolveIndex(isEn: boolean): SearchItem[] {
  return SEARCH_INDEX.map(item => ({
    title: isEn ? item.title_en : item.title_es,
    subtitle: isEn ? item.subtitle_en : item.subtitle_es,
    href: item.href,
    icon: item.icon,
    keywords: item.keywords,
  }));
}

// Accents and capitals are ignored: "inflacion" finds "Inflación".
const fold = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function highlight(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;
  const idx = fold(text).indexOf(fold(query.trim()));   // fold keeps one character per character, so positions match
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded px-0.5" style={{ background: '#F6E7DD', color: '#2D3142' }}>{text.slice(idx, idx + query.trim().length)}</mark>
      {text.slice(idx + query.trim().length)}
    </>
  );
}

function score(item: SearchItem, query: string): number {
  const q = fold(query.trim()), title = fold(item.title);
  if (title === q) return 100;
  if (title.startsWith(q)) return 80;
  if (title.includes(q)) return 60;
  if (fold(item.subtitle).includes(q)) return 40;
  if (item.keywords.some(k => fold(k).includes(q))) return 20;
  return 0;
}

export default function SearchModal() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const isEn = useLocale() === 'en';

  const searchIndex = resolveIndex(isEn);

  const results = query.trim()
    ? searchIndex.map(item => ({ item, s: score(item, query) }))
        .filter(x => x.s > 0)
        .sort((a, b) => b.s - a.s)
        .slice(0, 8)
        .map(x => x.item)
    : searchIndex.slice(0, 6);

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setSelectedIdx(0);
  }, []);

  const navigate = useCallback((href: string) => {
    router.push(href);
    close();
  }, [router, close]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(prev => !prev);
      }
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [close]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  useEffect(() => { setSelectedIdx(0); }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx(i => Math.min(i + 1, results.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIdx(i => Math.max(i - 1, 0)); }
    if (e.key === 'Enter' && results[selectedIdx]) navigate(results[selectedIdx].href);
  };

  return (
    <>
      {/* Trigger button (used in Header) */}
      <button
        id="search-trigger"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-500 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-lg transition-colors"
        aria-label={isEn ? 'Search (Ctrl+K)' : 'Buscar (Ctrl+K)'}
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
        </svg>
        <span className="hidden lg:inline">{isEn ? 'Search' : 'Buscar'}</span>
        <kbd className="hidden lg:inline text-xs bg-white border border-gray-300 rounded px-1.5 py-0.5 font-mono">⌘K</kbd>
      </button>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={close} />

          {/* Panel */}
          <div className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden">
            {/* Search input */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
              <svg className="w-5 h-5 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
              </svg>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isEn ? 'Search pages, indicators, data...' : 'Buscar páginas, indicadores, datos...'}
                className="flex-1 text-base text-gray-900 placeholder-gray-400 outline-none bg-transparent"
              />
              {query && (
                <button onClick={() => setQuery('')} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
              <kbd className="text-xs text-gray-400 bg-gray-100 border border-gray-200 rounded px-1.5 py-0.5 font-mono shrink-0">Esc</kbd>
            </div>

            {/* Results */}
            <ul className="max-h-80 overflow-y-auto py-2">
              {results.length === 0 && (
                <li className="px-4 py-6 text-center text-gray-400 text-sm">
                  {isEn
                    ? `No results found for "${query}"`
                    : `No se encontraron resultados para "${query}"`}
                </li>
              )}
              {results.map((item, i) => (
                <li key={item.href}>
                  <button
                    onClick={() => navigate(item.href)}
                    onMouseEnter={() => setSelectedIdx(i)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${i === selectedIdx ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                  >
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${i === selectedIdx ? 'text-blue-800' : 'text-gray-900'}`}>
                        {highlight(item.title, query)}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{item.subtitle}</p>
                    </div>
                    {i === selectedIdx && (
                      <svg className="w-4 h-4 text-blue-500 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    )}
                  </button>
                </li>
              ))}
            </ul>

            {/* Footer hint */}
            <div className="px-4 py-2 border-t border-gray-100 flex items-center gap-4 text-xs text-gray-400">
              <span><kbd className="bg-gray-100 border border-gray-200 rounded px-1 font-mono">↑↓</kbd> {isEn ? 'navigate' : 'navegar'}</span>
              <span><kbd className="bg-gray-100 border border-gray-200 rounded px-1 font-mono">↵</kbd> {isEn ? 'open' : 'abrir'}</span>
              <span><kbd className="bg-gray-100 border border-gray-200 rounded px-1 font-mono">Esc</kbd> {isEn ? 'close' : 'cerrar'}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
