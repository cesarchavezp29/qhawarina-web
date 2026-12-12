"use client";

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

type Item = { href: string; es: string; en: string };
type Menu = { key: string; es: string; en: string; items: Item[] };

// Site architecture: content first. Routes are unchanged; only the navigation is organised here.
const MENUS: Menu[] = [
  { key: "economia", es: "Economía", en: "Economy", items: [
    { href: "/estadisticas/pbi",               es: "PBI y crecimiento",           en: "GDP and growth" },
    { href: "/estadisticas/empleo",            es: "Empleo y salarios",           en: "Jobs and wages" },
    { href: "/estadisticas/intervenciones",    es: "Dólar y mercados financieros", en: "Dollar and financial markets" },
    { href: "/estadisticas/calendario",        es: "Calendario económico",        en: "Economic calendar" },
  ] },
  { key: "precios", es: "Precios e inflación", en: "Prices and inflation", items: [
    { href: "/canasta",                                 es: "Tu canasta",                en: "Your basket" },
    { href: "/estadisticas/inflacion/tiempo-real",      es: "Inflación en tiempo real",  en: "Inflation in real time" },
    { href: "/estadisticas/inflacion",                  es: "Inflación oficial",         en: "Official inflation" },
    { href: "/estadisticas/precios-diarios/mayoristas", es: "Precios mayoristas",        en: "Wholesale prices" },
    { href: "/estadisticas/precios-diarios",            es: "Precios en supermercados",  en: "Supermarket prices" },
    { href: "/precios",                                 es: "Supermercados, producto por producto", en: "Supermarkets, product by product" },
    { href: "/estadisticas/precios-diarios/mayoristas/productos", es: "Mayoristas, producto por producto", en: "Wholesale, product by product" },
  ] },
  { key: "sociedad", es: "Sociedad", en: "Society", items: [
    { href: "/estadisticas/hogares",           es: "Ingresos, desigualdad y gasto", en: "Income, inequality and spending" },
    { href: "/estadisticas/pobreza",           es: "Pobreza",                       en: "Poverty" },
    { href: "/estadisticas/departamentos",     es: "Perú por departamentos",        en: "Peru by department" },
  ] },
  { key: "observatorio", es: "Observatorio", en: "Observatory", items: [
    { href: "/estadisticas/el-nino",          es: "El Niño y temperatura del mar", en: "El Niño and sea temperature" },
    { href: "/estadisticas/dengue",           es: "Dengue por departamento",       en: "Dengue by department" },
    { href: "/observatorio/luces-nocturnas",  es: "Luces nocturnas",               en: "Nighttime lights" },
  ] },
  { key: "publicaciones", es: "Publicaciones", en: "Publications", items: [
    { href: "/publicaciones", es: "Notas e investigaciones", en: "Notes and research" },
    { href: "/simuladores/salario-minimo", es: "Salario mínimo", en: "Minimum wage" },
  ] },
  { key: "datos", es: "Datos", en: "Data", items: [
    { href: "/datos",       es: "Descargar datos", en: "Download data" },
    { href: "/metodologia", es: "Metodología",     en: "Methodology" },
    { href: "/simuladores", es: "Simuladores",     en: "Simulators" },
  ] },
  { key: "nosotros", es: "Sobre Qhawarina", en: "About", items: [
    { href: "/sobre-nosotros", es: "El proyecto y contacto", en: "The project and contact" },
  ] },
];

export default function Header() {
  const isEn = useLocale() === "en";
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState<string | null>(null);

  const closeMobile = () => { setIsMobileOpen(false); setMobileOpen(null); setOpen(null); };

  const navBtn =
    "text-sm font-medium transition-colors px-3 py-2 rounded-sm hover:bg-[#fdf3f0] flex items-center gap-1";
  const ink = { color: "#2D3142" };
  const active = { color: "#C65D3E", fontWeight: 600 };

  // The current page belongs to the item with the longest matching route.
  const matches = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const current = MENUS.flatMap(m => m.items).filter(i => matches(i.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const label = (x: { es: string; en: string }) => (isEn ? x.en : x.es);

  return (
    <header style={{ background: "#ffffff", borderBottom: "1px solid #E8E4DC", position: "sticky", top: 0, zIndex: 50 }}>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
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
          <nav className="hidden lg:flex items-center space-x-1">
            {MENUS.map(menu => {
              const isOpen = open === menu.key;
              const inMenu = menu.items.some(i => i.href === current);
              return (
                <div key={menu.key} className="relative" onMouseEnter={() => setOpen(menu.key)} onMouseLeave={() => setOpen(null)}>
                  <button onClick={() => setOpen(isOpen ? null : menu.key)} className={navBtn} style={inMenu ? active : ink}
                    aria-expanded={isOpen} aria-haspopup="true">
                    {label(menu)}
                    {chevron(isOpen)}
                  </button>
                  {isOpen && (
                    <div className="absolute left-0 mt-0 w-64 rounded-md shadow-lg z-50 py-1" style={dropdownStyle}>
                      {menu.items.map(item => (
                        <Link key={item.href} href={item.href} onClick={closeMobile}
                          className="block px-4 py-2 text-sm transition-colors hover:bg-[#fdf3f0]"
                          style={item.href === current ? { ...active, background: "#fdf3f0" } : ink}>
                          {label(item)}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <LanguageSwitcher />
          </nav>

          {/* Mobile: language + hamburger */}
          <div className="flex items-center gap-2 lg:hidden">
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
                    style={menu.items.some(i => i.href === current) ? active : ink}
                  >
                    {label(menu)}
                    {chevron(isOpen)}
                  </button>
                  {isOpen && (
                    <div className="pl-4 mt-1 space-y-0.5">
                      {menu.items.map(item => (
                        <Link key={item.href} href={item.href} onClick={closeMobile}
                          className="block px-3 py-1.5 text-sm rounded-sm hover:bg-[#fdf3f0] transition-colors"
                          style={item.href === current ? active : ink}>
                          {label(item)}
                        </Link>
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
