"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import BreadcrumbJsonLd from "../components/BreadcrumbJsonLd";

// Design system — matches app/lib/chartTheme.ts
const TERRA = "#C65D3E";
const INK   = "#2D3142";
const INK3  = "#8D99AE";
const BG    = "#FAF8F4";
const SURFACE = "#EDEAE5";
const BORDER  = "#E8E4DF";
const WATERMARK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Ctext transform='rotate(-45 150 150)' x='20' y='160' font-family='sans-serif' font-size='28' font-weight='700' letter-spacing='4' fill='%232D3142' opacity='0.045'%3EQHAWARINA%3C/text%3E%3C/svg%3E")`;

interface DataFile {
  name: string;
  description: string;
  file: string;
  format: "JSON" | "CSV";
  csvFile?: string;  // CSV copy written by scripts/export_csv_downloads.py, next to the JSON
  rows?: string;
}

interface DataSection {
  id: string;
  title: string;
  icon: string;
  badgeStyle: { background: string; color: string };
  description: string;
  files: DataFile[];
}

interface FileMeta {
  size: string;
  updated: string;
}

const DATA_SECTIONS: DataSection[] = [
  {
    "id": "economia",
    "title": "Economía",
    "icon": "📈",
    "badgeStyle": {
      "background": "#F3EEE6",
      "color": "#2D3142"
    },
    "description": "Crecimiento, empleo y mercados financieros. Se actualizan cada noche.",
    "files": [
      {
        "name": "Crecimiento de la economía (PBI)",
        "description": "Crecimiento trimestral oficial del INEI y la estimación de Qhawarina para el trimestre en curso, con el registro de aciertos.",
        "file": "gdp_nowcast.json",
        "format": "JSON",
        "rows": "Trimestral",
        "csvFile": "pbi_trimestral.csv"
      },
      {
        "name": "Empleo en Lima",
        "description": "Desempleo, empleo adecuado, subempleo e ingreso en Lima Metropolitana. INEI, vía Banco Central.",
        "file": "lima_employment.json",
        "format": "JSON",
        "rows": "Mensual",
        "csvFile": "empleo_lima.csv"
      },
      {
        "name": "Dólar, Banco Central, tasas y bolsa",
        "description": "Tipo de cambio, compras y ventas de dólares del Banco Central, tasa de referencia, bonos del Estado y Bolsa de Lima.",
        "file": "fx_interventions.json",
        "format": "JSON",
        "rows": "Diario y mensual desde 2020",
        "csvFile": "dolar_y_mercados_diario.csv"
      },
      {
        "name": "Panel nacional mensual",
        "description": "Todas las series nacionales que usa Qhawarina, en un solo archivo.",
        "file": "panel_national_monthly.csv",
        "format": "CSV",
        "rows": "Mensual"
      },
      {
        "name": "La economía de cada departamento",
        "description": "Crecimiento oficial por departamento (INEI) y cambio de electricidad, crédito y recaudación (BCRP).",
        "file": "department_activity.json",
        "format": "JSON",
        "rows": "Anual y mensual",
        "csvFile": "economia_departamentos.csv"
      },
      {
        "name": "Crecimiento por sector",
        "description": "Crecimiento trimestral de cada sector de la economía. INEI, vía Banco Central.",
        "file": "gdp_sectoral.json",
        "format": "JSON",
        "rows": "Trimestral"
      }
    ]
  },
  {
    "id": "precios",
    "title": "Precios e inflación",
    "icon": "🛒",
    "badgeStyle": {
      "background": "#F6E7DD",
      "color": "#8A3520"
    },
    "description": "Precios recogidos todos los días y la inflación oficial.",
    "files": [
      {
        "name": "Inflación",
        "description": "Inflación mensual oficial del INEI y la estimación de Qhawarina para el mes en curso.",
        "file": "inflation_nowcast.json",
        "format": "JSON",
        "rows": "Mensual",
        "csvFile": "inflacion_mensual.csv"
      },
      {
        "name": "Inflación día a día",
        "description": "Cómo cambia la estimación de inflación del mes cada día, rubro por rubro.",
        "file": "cpi_daily_tracker.json",
        "format": "JSON",
        "rows": "Diario"
      },
      {
        "name": "Precios en supermercados",
        "description": "Índice diario de precios de Plaza Vea, Metro y Wong, total y por rubro.",
        "file": "daily_price_index.json",
        "format": "JSON",
        "rows": "Diario",
        "csvFile": "precios_supermercados_diario.csv"
      },
      {
        "name": "Precios en supermercados, por mes",
        "description": "El mismo índice, en promedios mensuales.",
        "file": "supermarket_monthly_prices.csv",
        "format": "CSV",
        "rows": "Mensual"
      },
      {
        "name": "Precios mayoristas, producto por producto",
        "description": "Precio por kilo de cada alimento en los mercados mayoristas de Lima. MIDAGRI.",
        "file": "midagri_products.json",
        "format": "JSON",
        "rows": "Diario desde 2024",
        "csvFile": "precios_mayoristas_productos.csv"
      },
      {
        "name": "Inflación en 26 ciudades",
        "description": "Inflación del mes y de doce meses en cada ciudad, del informe mensual de precios del INEI.",
        "file": "inflation_cities.json",
        "format": "JSON",
        "rows": "Mensual",
        "csvFile": "inflacion_ciudades.csv"
      },
      {
        "name": "Inflación por grupos",
        "description": "Alimentos, resto de la canasta y medidas de tendencia de la inflación de Lima.",
        "file": "inflation_categories.json",
        "format": "JSON",
        "rows": "Mensual"
      }
    ]
  },
  {
    "id": "sociedad",
    "title": "Sociedad",
    "icon": "🏘️",
    "badgeStyle": {
      "background": "#E3F0EE",
      "color": "#1F776C"
    },
    "description": "Pobreza, ingresos y condiciones de vida, calculados con las encuestas del INEI.",
    "files": [
      {
        "name": "Pobreza por trimestre",
        "description": "Pobreza medida en la ENAHO por trimestre desde 2004 y la estimación de Qhawarina para el año en curso.",
        "file": "poverty_quarterly.json",
        "format": "JSON",
        "rows": "Trimestral",
        "csvFile": "pobreza_trimestral.csv"
      },
      {
        "name": "Pobreza por departamento y año",
        "description": "Pobreza medida en la ENAHO en cada departamento, de 2004 al último año, con su margen de error.",
        "file": "poverty_departments.json",
        "format": "JSON",
        "rows": "Anual",
        "csvFile": "pobreza_departamentos.csv"
      },
      {
        "name": "Pobreza por distrito",
        "description": "Estimación de Qhawarina para los 1.891 distritos.",
        "file": "poverty_districts.csv",
        "format": "CSV",
        "rows": "1.891 distritos"
      },
      {
        "name": "Ingresos, desigualdad y gasto de los hogares",
        "description": "Ingreso por percentil, desigualdad, entradas y salidas de la pobreza y en qué gastan los hogares.",
        "file": "peru_households.json",
        "format": "JSON",
        "rows": "Anual"
      },
      {
        "name": "Perfil de cada departamento",
        "description": "Dieciséis indicadores de ingreso, empleo, educación, servicios y salud por departamento.",
        "file": "peru_departments.json",
        "format": "JSON",
        "rows": "25 departamentos"
      },
      {
        "name": "Salario mínimo: cuánto ganan los trabajadores",
        "description": "Asalariados que ganan menos del mínimo, salario típico y mínimo frente al salario típico, por departamento. ENAHO.",
        "file": "minimum_wage.json",
        "format": "JSON",
        "rows": "Anual",
        "csvFile": "salario_minimo_departamentos.csv"
      },
      {
        "name": "Salario mínimo, trimestre a trimestre",
        "description": "Proporción de asalariados bajo distintos montos en cada trimestre. EPEN.",
        "file": "minimum_wage_epen.json",
        "format": "JSON",
        "rows": "Trimestral",
        "csvFile": "salario_minimo_trimestral.csv"
      }
    ]
  },
  {
    "id": "clima",
    "title": "Clima, salud y satélite",
    "icon": "🌊",
    "badgeStyle": {
      "background": "#E6EEF5",
      "color": "#2D3142"
    },
    "description": "Temperatura del mar y dengue.",
    "files": [
      {
        "name": "Temperatura del mar frente al Perú",
        "description": "Cuánto más caliente o fría está el agua frente a lo normal, día por día. NOAA.",
        "file": "sst_anomaly_map.json",
        "format": "JSON",
        "rows": "Diario"
      },
      {
        "name": "Dengue por departamento",
        "description": "Casos de dengue por departamento en las últimas semanas. Ministerio de Salud.",
        "file": "dengue_map.json",
        "format": "JSON",
        "rows": "Semanal"
      },
      {
        "name": "Luces nocturnas por departamento",
        "description": "Luz nocturna medida por satélite en cada departamento, mes a mes desde 2012, con su promedio de doce meses. NASA.",
        "file": "ntl_departments.json",
        "format": "JSON",
        "rows": "Mensual"
      }
    ]
  }
];

function fmtBytes(bytes: number): string {
  if (bytes <= 0) return "—";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function fmtLastMod(header: string | null, locale: string): string {
  if (!header) return "—";
  return new Date(header).toLocaleDateString(locale === "en" ? "en-US" : "es-PE", {
    month: "short",
    year: "numeric",
  });
}

const DownloadIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

export default function DatosPage() {
  const locale = useLocale();
  const isEn = locale === "en";
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [meta, setMeta] = useState<Record<string, FileMeta>>({});
  const [search, setSearch] = useState("");

  const totalFiles = DATA_SECTIONS.reduce((sum, s) => sum + s.files.length, 0);

  const filteredSections = search.trim()
    ? DATA_SECTIONS.map((s) => ({
        ...s,
        files: s.files.filter(
          (f) =>
            f.name.toLowerCase().includes(search.toLowerCase()) ||
            f.description.toLowerCase().includes(search.toLowerCase()) ||
            f.file.toLowerCase().includes(search.toLowerCase())
        ),
      })).filter((s) => s.files.length > 0)
    : DATA_SECTIONS.filter((s) => !activeSection || s.id === activeSection);

  useEffect(() => {
    const allFiles = Array.from(
      new Set(DATA_SECTIONS.flatMap((s) => s.files.map((f) => f.file)))
    );
    Promise.allSettled(
      allFiles.map(async (filename) => {
        const res = await fetch(`/assets/data/${filename}`, { method: "HEAD" });
        const bytes = parseInt(res.headers.get("content-length") ?? "0", 10);
        const lastMod = res.headers.get("last-modified");
        return { filename, size: fmtBytes(bytes), updated: fmtLastMod(lastMod, locale) };
      })
    ).then((results) => {
      const map: Record<string, FileMeta> = {};
      for (const r of results) {
        if (r.status === "fulfilled") {
          map[r.value.filename] = { size: r.value.size, updated: r.value.updated };
        }
      }
      setMeta(map);
    });
  }, [locale]);

  return (
    <div style={{ background: BG, backgroundImage: WATERMARK }} className="min-h-screen py-12">
      <BreadcrumbJsonLd
        crumbs={[
          { name: "Qhawarina", href: "/" },
          { name: isEn ? "Open Data" : "Datos Abiertos", href: "/datos" },
        ]}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-10">
          <h1 className="text-4xl font-bold mb-4" style={{ color: INK }}>
            {isEn ? "Open Data" : "Datos Abiertos"}
          </h1>
          <p className="text-lg max-w-3xl" style={{ color: INK3 }}>
            {isEn
              ? "All Qhawarina data is freely accessible under the "
              : "Todos los datos de Qhawarina son de acceso libre bajo licencia "}
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              style={{ color: TERRA }}
              className="hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              CC BY 4.0
            </a>
            {isEn
              ? " license. Direct download — no registration, no API key."
              : ". Descarga directo — sin registro, sin API key."}
          </p>

          {/* Search */}
          <div className="mt-6 relative max-w-md">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{ color: INK3 }}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setActiveSection(null); }}
              placeholder={isEn ? "Search the data..." : "Buscar en los datos..."}
              className="w-full pl-9 pr-4 py-2 rounded-lg text-sm outline-none"
              style={{ border: `1px solid ${BORDER}`, background: "#fff", color: INK }}
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color: INK3 }}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Stats bar */}
          <div className="mt-6 flex flex-wrap gap-6">
            {[
              [String(totalFiles), isEn ? "files available" : "archivos disponibles"],
                            ["Diario", isEn ? "update frequency" : "actualización"],
              ["CC BY 4.0", isEn ? "open license" : "licencia abierta"],
            ].map(([val, label]) => (
              <div key={val} className="flex items-center gap-2">
                <span className="text-2xl font-bold" style={{ color: TERRA }}>{val}</span>
                <span style={{ color: INK3 }}>{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick nav */}
        <div className="flex flex-wrap gap-2 mb-10">
          {DATA_SECTIONS.map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(activeSection === section.id ? null : section.id)}
              className="px-4 py-2 rounded-full text-sm font-medium transition-colors border"
              style={
                activeSection === section.id
                  ? { background: SURFACE, borderColor: BORDER, color: INK }
                  : { background: "#fff", borderColor: BORDER, color: INK3 }
              }
            >
              {section.icon} {section.title} ({section.files.length})
            </button>
          ))}
          {activeSection && (
            <button
              onClick={() => setActiveSection(null)}
              className="px-4 py-2 rounded-full text-sm underline"
              style={{ color: INK3 }}
            >
              {isEn ? "Show all" : "Ver todo"}
            </button>
          )}
        </div>

        {/* Sections */}
        <div className="space-y-10">
          {filteredSections.length === 0 && (
            <p className="text-sm py-4" style={{ color: INK3 }}>
              {isEn ? `No datasets found for "${search}".` : `No se encontraron datasets para "${search}".`}
            </p>
          )}
          {filteredSections.map((section) => (
            <div key={section.id}>
              <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl">{section.icon}</span>
                <div>
                  <h2 className="text-2xl font-bold" style={{ color: INK }}>{section.title}</h2>
                  <p className="text-sm" style={{ color: INK3 }}>{section.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {section.files.map((file) => {
                  const fileMeta = meta[file.file];
                  const hasCsv = Boolean(file.csvFile);
                  return (
                    <div
                      key={`${file.file}-${file.name}`}
                      className="rounded-2xl border p-5 hover:shadow-md transition-shadow"
                      style={{ background: SURFACE, borderColor: BORDER }}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold pr-2" style={{ color: INK }}>{file.name}</h3>
                        <span
                          className="shrink-0 text-xs font-mono px-2 py-0.5 rounded font-medium"
                          style={section.badgeStyle}
                        >
                          {hasCsv ? "JSON+CSV" : file.format}
                        </span>
                      </div>

                      <p className="text-sm mb-4 leading-relaxed" style={{ color: INK3 }}>
                        {file.description}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs" style={{ color: INK3 }}>
                          <span>{fileMeta?.size ?? "…"}</span>
                          {file.rows && <><span>·</span><span>{file.rows}</span></>}
                          <span>·</span>
                          <span>
                            {fileMeta
                              ? `${isEn ? "Upd.:" : "Act.:"} ${fileMeta.updated}`
                              : isEn ? "loading…" : "cargando…"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {/* CSV primary button */}
                          {hasCsv && (
                            <a
                              href={`/assets/data/${file.csvFile}`}
                              download={file.csvFile}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium text-white hover:opacity-80 transition-opacity"
                              style={{ backgroundColor: TERRA }}
                            >
                              <DownloadIcon />
                              CSV
                            </a>
                          )}
                          {/* JSON / main format secondary button */}
                          <a
                            href={`/assets/data/${file.file}`}
                            download={file.file}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition-opacity hover:opacity-80 border"
                            style={
                              hasCsv
                                ? { borderColor: BORDER, color: INK3 }
                                : { borderColor: TERRA, color: TERRA, background: "#FDF0EC" }
                            }
                          >
                            <DownloadIcon />
                            {hasCsv ? file.format : (isEn ? "Download" : "Descargar")}
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* License + Citation */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border p-6" style={{ background: SURFACE, borderColor: BORDER }}>
            <h3 className="font-semibold mb-3" style={{ color: INK }}>
              📄 {isEn ? "License" : "Licencia"}
            </h3>
            <p className="text-sm mb-3" style={{ color: INK3 }}>
              {isEn
                ? <><strong style={{ color: INK }}>Creative Commons BY 4.0</strong>. You can freely use, modify and redistribute with attribution.</>
                : <>Todos los datos de Qhawarina están disponibles bajo licencia <strong style={{ color: INK }}>Creative Commons BY 4.0</strong>. Puedes usar, modificar y redistribuir libremente con atribución.</>}
            </p>
            <p className="text-xs" style={{ color: INK3 }}>
              {isEn
                ? "Original data: BCRP, INEI, MIDAGRI (Peruvian public domain). Models and processing: Qhawarina CC BY 4.0."
                : "Datos originales: BCRP, INEI, MIDAGRI (dominio público peruano). Modelos y procesamiento: Qhawarina CC BY 4.0."}
            </p>
          </div>

          <div className="rounded-2xl border p-6" style={{ background: SURFACE, borderColor: BORDER }}>
            <h3 className="font-semibold mb-3" style={{ color: INK }}>
              📖 {isEn ? "How to cite" : "Cómo citar"}
            </h3>
            <div className="rounded p-3 text-xs font-mono leading-relaxed" style={{ background: BG, color: INK3 }}>
              Qhawarina ({new Date().getFullYear()}).{" "}
              {isEn
                ? "Peru's economy, day by day. Data available at qhawarina.pe/datos. License CC BY 4.0."
                : "La economía peruana, día a día. Datos disponibles en qhawarina.pe/datos. Licencia CC BY 4.0."}
            </div>
            <p className="text-xs mt-2" style={{ color: INK3 }}>
              {isEn ? "For academic use, include the download date." : "Para uso académico, incluye la fecha de descarga."}
            </p>
          </div>
        </div>

        {/* API Link */}
        <div
          className="mt-6 rounded-2xl border p-6 flex items-center justify-between"
          style={{ background: SURFACE, borderColor: BORDER }}
        >
          <div>
            <h3 className="font-semibold" style={{ color: INK }}>
              {isEn ? "Need programmatic access?" : "¿Necesitas acceso programático?"}
            </h3>
            <p className="text-sm mt-1" style={{ color: INK3 }}>
              {isEn
                ? "The Qhawarina API allows you to retrieve real-time data with rate limiting and automatic updates."
                : "La API de Qhawarina permite obtener datos en tiempo real con rate limiting y actualización automática."}
            </p>
          </div>
          <Link
            href="/api/docs"
            className="shrink-0 ml-4 px-4 py-2 text-white rounded-lg text-sm font-medium hover:opacity-80 transition-opacity"
            style={{ backgroundColor: TERRA }}
          >
            {isEn ? "View API →" : "Ver API →"}
          </Link>
        </div>
      </div>
    </div>
  );
}
