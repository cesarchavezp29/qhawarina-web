"use client";

import TopicIcon from "../TopicIcon";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import LanguageSwitcher from "../LanguageSwitcher";

const chevron = (open: boolean) => (
  <svg
    className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
    fill="none" viewBox="0 0 24 24" stroke="currentColor"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);

const dropdownStyle = {
  background: "#fff",
  border: "1px solid #E8E4DC",
};

type Item = { href: string; es: string; en: string; noteEs?: string; noteEn?: string };
type Group = { es: string; en: string; items: Item[] };
type Menu = { key: string; es: string; en: string; groups: Group[] };

// Site architecture: content first. Routes are unchanged; only the navigation is organised here.
// Each menu is split into groups with a plain heading; each link says in a few words what it shows.
const MENUS: Menu[] = [
  { key: "economia", es: "Economía", en: "Economy", groups: [
    { es: "Crecimiento", en: "Growth", items: [
      { href: "/estadisticas/pbi", es: "Crecimiento económico", en: "Economic growth",
        noteEs: "Cuánto crece la economía peruana", noteEn: "How fast Peru's economy grows" },
      { href: "/estadisticas/pbi/sectores", es: "Crecimiento por sectores", en: "Growth by sector",
        noteEs: "Minería, agro, comercio, construcción y más", noteEn: "Mining, farming, trade, construction" },
      { href: "/estadisticas/pbi/mapas", es: "Crecimiento por departamentos", en: "Growth by department",
        noteEs: "Mapa del crecimiento regional", noteEn: "Map of regional growth" },
    ] },
    { es: "Trabajo", en: "Work", items: [
      { href: "/estadisticas/empleo", es: "Empleo e ingresos laborales", en: "Jobs and earnings",
        noteEs: "Desempleo, ocupación e ingresos en Lima", noteEn: "Unemployment, jobs and earnings in Lima" },
      { href: "/estadisticas/mercado-laboral", es: "Indicador semanal del mercado laboral", en: "Weekly labour market indicator",
        noteEs: "Cómo van las condiciones del empleo, semana a semana", noteEn: "How job conditions are doing, week by week" },
      { href: "/estadisticas/salario-minimo", es: "Salario mínimo", en: "Minimum wage",
        noteEs: "Qué pasó con los salarios en cada aumento", noteEn: "What happened to wages at each rise" },
    ] },
    { es: "Finanzas", en: "Finance", items: [
      { href: "/estadisticas/intervenciones", es: "Dólar y tipo de cambio", en: "Dollar and exchange rate",
        noteEs: "Precio del dólar y operaciones del BCRP", noteEn: "The dollar and Central Bank operations" },
      { href: "/estadisticas/tasas", es: "Tasas de interés", en: "Interest rates",
        noteEs: "Tasa del BCRP y bonos del Estado", noteEn: "Central Bank rate and government bonds" },
      { href: "/estadisticas/bolsa", es: "Bolsa de Lima", en: "Lima stock exchange",
        noteEs: "Evolución del índice bursátil", noteEn: "The stock index over time" },
      { href: "/estadisticas/expectativas", es: "Expectativas económicas", en: "Economic expectations",
        noteEs: "Inflación, crecimiento y dólar esperados", noteEn: "Expected inflation, growth and dollar" },
    ] },
    { es: "Agenda", en: "Agenda", items: [
      { href: "/estadisticas/calendario", es: "Calendario económico", en: "Economic calendar",
        noteEs: "Fechas de publicación de las cifras", noteEn: "Release dates of the figures" },
    ] },
  ] },
  { key: "precios", es: "Precios e inflación", en: "Prices and inflation", groups: [
    { es: "Inflación", en: "Inflation", items: [
      { href: "/estadisticas/inflacion/tiempo-real", es: "Inflación de este mes", en: "This month's inflation",
        noteEs: "Estimación diaria en Lima", noteEn: "Daily estimate for Lima" },
      { href: "/estadisticas/inflacion", es: "Inflación oficial", en: "Official inflation",
        noteEs: "Cifras publicadas por el INEI", noteEn: "Figures published by INEI" },
      { href: "/estadisticas/inflacion/categorias", es: "Inflación por rubros", en: "Inflation by category",
        noteEs: "Las doce divisiones de consumo", noteEn: "The twelve consumption divisions" },
      { href: "/estadisticas/inflacion/mapas", es: "Inflación por ciudades", en: "Inflation by city",
        noteEs: "Compara las ciudades del Perú", noteEn: "Compare Peru's cities" },
      { href: "/estadisticas/electricidad", es: "Precio de la electricidad", en: "Electricity prices",
        noteEs: "Recibo de luz en cada zona del Perú", noteEn: "Electricity bill in each area of Peru" },
      { href: "/estadisticas/agua", es: "Precio del agua", en: "Water prices",
        noteEs: "Recibo de agua en cada ciudad", noteEn: "Water bill in each city" },
    ] },
    { es: "Supermercados", en: "Supermarkets", items: [
      { href: "/estadisticas/precios-diarios", es: "Precios en supermercados", en: "Supermarket prices",
        noteEs: "Evolución de precios por categoría", noteEn: "Price changes by category" },
      { href: "/precios", es: "Productos de supermercado", en: "Supermarket products",
        noteEs: "Busca productos, marcas y precios", noteEn: "Search products, brands and prices" },
    ] },
    { es: "Mercados", en: "Markets", items: [
      { href: "/estadisticas/precios-supermercados", es: "Precio habitual en supermercados", en: "Usual price in supermarkets",
        noteEs: "Envasados en Plaza Vea, Metro y Wong frente al INEI", noteEn: "Packaged goods in Plaza Vea, Metro and Wong against INEI" },
      { href: "/estadisticas/precios-diarios/mayoristas", es: "Precios en mercados mayoristas", en: "Wholesale market prices",
        noteEs: "Evolución de precios de alimentos", noteEn: "Food price changes" },
      { href: "/estadisticas/precios-diarios/mayoristas/productos", es: "Productos de mercados mayoristas", en: "Wholesale market products",
        noteEs: "Precios diarios por alimento", noteEn: "Daily prices by food" },
      { href: "/canasta", es: "Calculadora de canasta", en: "Basket calculator",
        noteEs: "Personaliza y compara tu canasta", noteEn: "Build and compare your basket" },
    ] },
  ] },
  { key: "riesgos", es: "Índice de riesgos", en: "Risk indices", groups: [
    { es: "Índice de riesgos", en: "Risk indices", items: [
      { href: "/estadisticas/riesgo-politico", es: "Riesgo político", en: "Political risk",
        noteEs: "Crisis de gabinete, paros y elecciones en las noticias", noteEn: "Cabinet crises, strikes and elections in the news" },
      { href: "/estadisticas/riesgo-economico", es: "Riesgo económico", en: "Economic risk",
        noteEs: "Desastres, bloqueos y alzas de precios en las noticias", noteEn: "Disasters, blockades and price rises in the news" },
    ] },
  ] },
  { key: "sociedad", es: "Sociedad", en: "Society", groups: [
    { es: "Pobreza", en: "Poverty", items: [
      { href: "/estadisticas/pobreza", es: "Pobreza en el Perú", en: "Poverty in Peru",
        noteEs: "Evolución anual y estimación del año", noteEn: "Yearly series and this year's estimate" },
      { href: "/estadisticas/pobreza/trimestral", es: "Pobreza por trimestre", en: "Poverty by quarter",
        noteEs: "Evolución trimestral de la pobreza", noteEn: "Quarterly poverty series" },
      { href: "/estadisticas/pobreza/mapas", es: "Pobreza por departamentos", en: "Poverty by department",
        noteEs: "Compara las tasas entre departamentos", noteEn: "Compare rates across departments" },
      { href: "/estadisticas/pobreza/distritos", es: "Pobreza por distritos", en: "Poverty by district",
        noteEs: "Busca la tasa estimada de tu distrito", noteEn: "Find your district's estimated rate" },
      { href: "/estadisticas/hogares/movilidad", es: "Entradas y salidas de la pobreza", en: "Moving in and out of poverty",
        noteEs: "Quiénes salen o caen cada año", noteEn: "Who leaves or falls in each year" },
    ] },
    { es: "Hogares", en: "Households", items: [
      { href: "/estadisticas/hogares", es: "Ingresos de los hogares", en: "Household income",
        noteEs: "Cuánto dinero reciben los hogares", noteEn: "How much households receive" },
      { href: "/estadisticas/hogares/desigualdad", es: "Desigualdad de ingresos", en: "Income inequality",
        noteEs: "Cómo se reparten los ingresos", noteEn: "How income is distributed" },
      { href: "/estadisticas/hogares/gasto", es: "Gasto de los hogares", en: "Household spending",
        noteEs: "En qué gastan las familias", noteEn: "What families spend on" },
    ] },
    { es: "Territorio", en: "Territory", items: [
      { href: "/estadisticas/departamentos", es: "Perú por departamentos", en: "Peru by department",
        noteEs: "Indicadores de cada departamento", noteEn: "Indicators for each department" },
      { href: "/observatorio/luces-nocturnas", es: "Luces nocturnas", en: "Nighttime lights",
        noteEs: "Iluminación nocturna vista por satélite", noteEn: "Night lighting seen by satellite" },
    ] },
  ] },
  { key: "observatorio", es: "Clima y salud", en: "Climate and health", groups: [
    { es: "Clima", en: "Climate", items: [
      { href: "/estadisticas/el-nino", es: "Fenómeno El Niño", en: "El Niño",
        noteEs: "Temperatura del mar frente al Perú", noteEn: "Sea temperature off Peru" },
      { href: "/estadisticas/lluvias", es: "Lluvias por departamentos", en: "Rainfall by department",
        noteEs: "Lluvias del mes frente a lo normal", noteEn: "Monthly rainfall against normal" },
    ] },
    { es: "Salud", en: "Health", items: [
      { href: "/estadisticas/dengue", es: "Dengue en el Perú", en: "Dengue in Peru",
        noteEs: "Casos semanales por departamento", noteEn: "Weekly cases by department" },
    ] },
  ] },
  { key: "simuladores", es: "Simuladores", en: "Simulators", groups: [
    { es: "Simuladores", en: "Simulators", items: [
      { href: "/simuladores/salario-minimo", es: "Salario mínimo", en: "Minimum wage",
        noteEs: "Tú decides cuánto sube", noteEn: "You decide how much it rises" },
      { href: "/simuladores/politica-monetaria", es: "Política monetaria", en: "Monetary policy",
        noteEs: "Tú fijas la tasa del BCRP", noteEn: "You set the central bank rate" },
    ] },
  ] },
  { key: "nosotros", es: "Sobre Qhawarina", en: "About", groups: [
    { es: "Qhawarina", en: "Qhawarina", items: [
      { href: "/sobre-nosotros", es: "El proyecto y contacto", en: "The project and contact" },
    ] },
    { es: "Publicaciones", en: "Publications", items: [
      { href: "/publicaciones", es: "Notas e investigaciones", en: "Notes and research" },
      { href: "/publicaciones#hilos", es: "Hilos", en: "Threads" },
      { href: "/publicaciones#documentos-de-trabajo", es: "Documentos de trabajo", en: "Working papers" },
    ] },
    { es: "Datos", en: "Data", items: [
      { href: "/datos", es: "Descargar datos", en: "Download data" },
      { href: "/metodologia", es: "Cómo se calculan las cifras", en: "How the figures are made" },
    ] },
  ] },
];

const itemsOf = (m: Menu) => m.groups.flatMap(g => g.items);

export default function Header() {
  // a dropdown with several columns can be wider than the space to the right of its button: shift it left so it stays on screen
  const keepInView = (el: HTMLDivElement | null) => {
    if (!el) return;
    el.style.left = "0px";
    const over = el.getBoundingClientRect().right - (window.innerWidth - 12);
    if (over > 0) el.style.left = `${-over}px`;
  };

  const isEn = useLocale() === "en";
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState<string | null>(null);

  const closeMobile = () => { setIsMobileOpen(false); setMobileOpen(null); setOpen(null); };

  const navBtn =
    "text-sm font-medium transition-colors px-3 py-2 rounded-sm hover:bg-[#fdf3f0] flex items-center gap-1 whitespace-nowrap";
  const ink = { color: "#2D3142" };
  const active = { color: "#C65D3E", fontWeight: 600 };

  // The current page belongs to the item with the longest matching route.
  const matches = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const current = MENUS.flatMap(itemsOf).filter(i => matches(i.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const label = (x: { es: string; en: string }) => (isEn ? x.en : x.es);

  return (
    <header style={{ background: "#ffffff", borderBottom: "1px solid #E8E4DC", position: "sticky", top: 0, zIndex: 50 }}>
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14">

          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/" onClick={closeMobile} className="flex items-center gap-2">
              <Image src="/logo-q-64.png" alt="Q" width={32} height={32} className="flex-shrink-0" />
              <span
                className="hidden sm:inline text-xl font-bold tracking-wide"
                style={{ color: "#C65D3E", fontFamily: "var(--font-outfit, sans-serif)" }}
              >
                QHAWARINA
              </span>
            </Link>
          </div>

          {/* Desktop nav */}
          <nav className="hidden xl:flex items-center space-x-1">
            {MENUS.map(menu => {
              const isOpen = open === menu.key;
              const inMenu = itemsOf(menu).some(i => i.href === current);
              return (
                <div key={menu.key} className="relative" onMouseEnter={() => setOpen(menu.key)} onMouseLeave={() => setOpen(null)}>
                  <button onClick={() => setOpen(isOpen ? null : menu.key)} className={navBtn} style={inMenu ? active : ink}
                    aria-expanded={isOpen} aria-haspopup="true">
                    {label(menu)}
                    {chevron(isOpen)}
                  </button>
                  {isOpen && (
                    <div ref={keepInView} className={`absolute left-0 mt-0 rounded-md shadow-lg z-50 py-2 ${menu.groups.length > 1 ? "flex" : "w-72"}`}
                      style={dropdownStyle}>
                      {menu.groups.map((g, gi) => (
                        <div key={g.es} style={{ width: menu.groups.length > 2 ? 224 : 256, ...(gi ? { borderLeft: "1px solid #F0ECE4" } : {}) }}>
                          {menu.groups.length > 1 && (
                            <div className="px-4 pt-1.5 pb-0.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "#8D99AE" }}>
                              {label(g)}
                            </div>
                          )}
                          {g.items.map(item => (
                            <Link key={item.href} href={item.href} onClick={closeMobile}
                              className="flex items-start gap-2.5 px-4 py-1.5 transition-colors hover:bg-[#fdf3f0]"
                              style={item.href === current ? { background: "#fdf3f0" } : undefined}>
                              <TopicIcon href={item.href} size={26} className="mt-0.5" />
                              <span className="min-w-0">
                                <span className="block text-sm" style={item.href === current ? active : ink}>{label(item)}</span>
                                {item.noteEs && (
                                  <span className="block text-xs" style={{ color: "#6B7280" }}>{isEn ? item.noteEn : item.noteEs}</span>
                                )}
                              </span>
                            </Link>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <LanguageSwitcher />
          </nav>

          {/* Mobile: language + hamburger */}
          <div className="flex items-center gap-2 xl:hidden">
            <LanguageSwitcher />
            <button
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              className="p-2 rounded-md transition-colors hover:bg-[#fdf3f0]"
              style={ink}
              aria-label={isEn ? "Open menu" : "Abrir menú"}
            >
              {isMobileOpen ? (
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileOpen && (
        <div style={{ borderTop: "1px solid #E8E4DC", background: "#fff" }}>
          <div className="px-4 py-3 space-y-1">
            {MENUS.map(menu => {
              const isOpen = mobileOpen === menu.key;
              return (
                <div key={menu.key}>
                  <button
                    onClick={() => setMobileOpen(isOpen ? null : menu.key)}
                    className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-sm hover:bg-[#fdf3f0] transition-colors"
                    style={itemsOf(menu).some(i => i.href === current) ? active : ink}
                  >
                    {label(menu)}
                    {chevron(isOpen)}
                  </button>
                  {isOpen && (
                    <div className="pl-4 mt-1 space-y-0.5">
                      {menu.groups.map(g => (
                        <div key={g.es}>
                          {menu.groups.length > 1 && (
                            <div className="px-3 pt-2 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "#8D99AE" }}>
                              {label(g)}
                            </div>
                          )}
                          {g.items.map(item => (
                            <Link key={item.href} href={item.href} onClick={closeMobile}
                              className="flex items-center gap-2.5 px-3 py-1.5 text-sm rounded-sm hover:bg-[#fdf3f0] transition-colors"
                              style={item.href === current ? active : ink}>
                              <TopicIcon href={item.href} size={24} />
                              {label(item)}
                            </Link>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
