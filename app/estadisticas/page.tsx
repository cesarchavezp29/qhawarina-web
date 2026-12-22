"use client";

import { useState, useEffect } from "react";
import TopicIcon from '@/app/components/TopicIcon';
import Link from "next/link";
import { useLocale } from "next-intl";
import { motion, MotionConfig } from "framer-motion";
import BreadcrumbJsonLd from "../components/BreadcrumbJsonLd";

const INK = "#2D3142", TERRA = "#C65D3E", TEAL_TEXT = "#1F776C", RULE = "#E8E4DF", MUTED = "#6B665D", PAPER = "#FFFCF7";
const SERIF = "var(--font-serif, Georgia, serif)";
const MONO = "var(--font-mono, ui-monospace, monospace)";

type Json = Record<string, any> | null;
interface Hub { gdp: Json; inflation: Json; tracker: Json; poverty: Json; prices: Json; wholesale: Json; sst: Json; fx: Json; jobs: Json; isml: Json; risk: Json; homes: Json; edition: Json }
interface Card { href: string; title: string; value: string; caption: string; note?: string; color?: string }

const FILES: Record<keyof Hub, string> = {
  gdp: "gdp_nowcast", inflation: "inflation_nowcast", tracker: "cpi_daily_tracker", poverty: "poverty_quarterly",
  prices: "daily_price_index", wholesale: "midagri_daily_index", sst: "sst_anomaly_map", fx: "fx_interventions",
  jobs: "lima_employment", isml: "isml", risk: "risk", homes: "peru_households", edition: "home_edition",
};

export default function EstadisticasPage() {
  const locale = useLocale();
  const isEn = locale === "en";
  const [d, setD] = useState<Hub>({ gdp: null, inflation: null, tracker: null, poverty: null, prices: null, wholesale: null, sst: null, fx: null, jobs: null, isml: null, risk: null, homes: null, edition: null });

  useEffect(() => {
    const v = new Date().toISOString().slice(0, 13);
    (Object.keys(FILES) as (keyof Hub)[]).forEach(k => {
      fetch(`/assets/data/${FILES[k]}.json?v=${v}`)
        .then(r => (r.ok ? r.json() : null))
        .then(j => setD(prev => ({ ...prev, [k]: j })))
        .catch(() => undefined);
    });
  }, []);

  const numLoc = isEn ? "en-US" : "es";
  const num = (v: number | null | undefined, digits = 2, sign = false) =>
    v == null || !Number.isFinite(v) ? "—"
      : new Intl.NumberFormat(numLoc, { minimumFractionDigits: digits, maximumFractionDigits: digits, signDisplay: sign ? "exceptZero" : "auto" }).format(v).replace("-", "−");
  const dateLoc = isEn ? "en-US" : "es-PE";
  const day = (iso?: string | null) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(dateLoc, { day: "numeric", month: "short", year: "numeric" }) : "");
  const monthName = (ym?: string | null) => (ym ? new Date(`${ym}-15T12:00:00`).toLocaleDateString(dateLoc, { month: "long", year: "numeric" }) : "");

  // Poverty: the last official calendar-year rate (fourth-quarter value of the annualised series)
  const lastT4 = (d.poverty?.measured as any[] | undefined)?.filter(q => String(q.quarter).endsWith("T4")).slice(-1)[0];
  const months = d.gdp?.metadata?.official_months_in_quarter;
  const inflValue = d.tracker?.latest?.nowcast ?? d.inflation?.nowcast?.value;
  const inflMonth = d.tracker?.latest?.month ?? d.inflation?.nowcast?.target_period;
  const whole = d.wholesale?.latest?.total?.change_30d;
  const sst = d.sst?.nino12?.latest;
  const hy = d.homes?.years as number[] | undefined;
  const homeYear = hy ? hy[hy.length - 1] : "";
  const homeMedian = hy ? ((d.homes as any).income.median[hy.length - 1] as number) : null;
  const homePoverty = hy ? ((d.homes as any).poverty[hy.length - 1] as number) : null;
  const dengueRaw = (d.edition?.beyond as any[] | undefined)?.find(x => x.topic === "dengue")?.big as string | undefined;
  const dengueBig = dengueRaw ? (isEn ? dengueRaw : dengueRaw.replace(/,/g, ".")) : null;

  const sections: { key: string; title: string; lead: string; cards: Card[] }[] = [
    {
      key: "precios",
      title: isEn ? "Prices and inflation" : "Precios e inflación",
      lead: isEn ? "What prices are doing in Lima, day by day." : "Qué está pasando con los precios en Lima, día a día.",
      cards: [
        { href: "/estadisticas/inflacion/tiempo-real", title: isEn ? "Real-time CPI" : "IPC en tiempo real",
          value: inflValue == null ? "—" : `${num(inflValue)}%`, color: TERRA,
          caption: isEn ? `Estimated monthly inflation, ${monthName(inflMonth)}` : `Inflación mensual estimada, ${monthName(inflMonth)}`,
          note: d.tracker?.latest?.date ? (isEn ? `Estimate as of ${day(d.tracker.latest.date)}` : `Estimación al ${day(d.tracker.latest.date)}`) : undefined },
        { href: "/estadisticas/precios-diarios/mayoristas", title: isEn ? "Wholesale prices" : "Precios mayoristas",
          value: whole == null ? "—" : `${num(whole, 1, true)}%`, color: (whole ?? 0) >= 0 ? TERRA : TEAL_TEXT,
          caption: isEn ? "Fresh food, last 30 days" : "Alimentos frescos, últimos 30 días",
          note: d.wholesale?.latest?.date ? `MIDAGRI · ${day(d.wholesale.latest.date)}` : undefined },
        { href: "/estadisticas/precios-diarios", title: isEn ? "Supermarket prices" : "Precios en supermercados",
          value: d.prices?.latest?.cum_pct == null ? "—" : `${num(d.prices.latest.cum_pct, 1, true)}%`, color: INK,
          caption: isEn ? "Shelf prices since February 2026" : "Precios de góndola desde febrero de 2026",
          note: d.prices?.latest?.date ? day(d.prices.latest.date) : undefined },
        { href: "/estadisticas/inflacion", title: isEn ? "Official inflation" : "Inflación oficial",
          value: d.tracker?.latest?.last_official?.value == null ? "—" : `${num(d.tracker.latest.last_official.value)}%`, color: INK,
          caption: `INEI, ${monthName(d.tracker?.latest?.last_official?.month)}`,
          note: isEn ? "Categories and regions" : "Categorías y regiones" },
      ],
    },
    {
      key: "economia",
      title: isEn ? "Economy" : "Economía",
      lead: isEn ? "Growth, jobs and the dollar." : "Crecimiento, empleo y dólar.",
      cards: [
        { href: "/estadisticas/pbi", title: isEn ? "GDP" : "PBI",
          value: d.gdp?.nowcast?.value == null ? "—" : `${num(d.gdp.nowcast.value)}%`, color: TERRA,
          caption: isEn ? `Estimated annual growth, ${d.gdp?.nowcast?.target_period ?? ""}` : `Crecimiento anual estimado, ${(d.gdp?.nowcast?.target_period ?? "").replace("Q", "T")}`,
          note: months == null ? undefined : gdpNote(d.gdp?.nowcast?.target_period ?? "", months, isEn) },
        { href: "/estadisticas/empleo", title: isEn ? "Employment in Lima" : "Empleo en Lima",
          value: d.jobs?.latest?.unemployment == null ? "—" : `${num(d.jobs.latest.unemployment, 2)}%`, color: INK,
          caption: isEn ? "Unemployment, average of the last three months" : "Desempleo, promedio de los últimos tres meses",
          note: d.jobs?.latest?.month ? (isEn ? `Official INEI figure · ${monthName(d.jobs.latest.month)}` : `Dato oficial del INEI · ${monthName(d.jobs.latest.month)}`) : undefined },
        { href: "/estadisticas/mercado-laboral", title: isEn ? "Weekly labour market" : "Mercado laboral semanal",
          value: d.isml?.latest?.value == null ? "—" : num(d.isml.latest.value, 1), color: INK,
          caption: isEn ? "Weekly indicator, 2023–2025 average = 100" : "Indicador semanal, promedio 2023–2025 = 100",
          note: d.isml?.latest?.week_start ? (isEn ? `Qhawarina estimate · week of ${day(d.isml.latest.week_start)}` : `Estimación de Qhawarina · semana del ${day(d.isml.latest.week_start)}`) : undefined },
        { href: "/estadisticas/intervenciones", title: isEn ? "FX market" : "Mercado cambiario",
          value: d.fx?.latest?.fx == null ? "—" : `S/ ${num(d.fx.latest.fx, 3)}`, color: INK,
          caption: isEn ? "Soles per US dollar" : "Soles por dólar",
          note: d.fx?.latest?.date ? `BCRP · ${day(d.fx.latest.date)}` : undefined },
        { href: "/estadisticas/calendario", title: isEn ? "Economic calendar" : "Calendario económico",
          value: "→", color: MUTED,
          caption: isEn ? "Upcoming official releases" : "Próximas publicaciones oficiales" },
      ],
    },
    {
      key: "riesgos",
      title: isEn ? "Risk indices" : "Índice de riesgos",
      lead: isEn ? "How much political and economic risk the news describes each day." : "Cuánto riesgo político y económico describen las noticias cada día.",
      cards: [
        { href: "/estadisticas/riesgo-politico", title: isEn ? "Political risk" : "Riesgo político",
          value: d.risk?.latest?.irp == null ? "—" : num(d.risk.latest.irp, 0), color: INK,
          caption: isEn ? "In the news, March–November average = 100" : "En las noticias, promedio de marzo a noviembre = 100",
          note: d.risk?.latest?.date ? (isEn ? `Seven-day average · ${day(d.risk.latest.date)}` : `Promedio de siete días · ${day(d.risk.latest.date)}`) : undefined },
        { href: "/estadisticas/riesgo-economico", title: isEn ? "Economic risk" : "Riesgo económico",
          value: d.risk?.latest?.ire == null ? "—" : num(d.risk.latest.ire, 0), color: INK,
          caption: isEn ? "In the news, March–November average = 100" : "En las noticias, promedio de marzo a noviembre = 100",
          note: d.risk?.latest?.date ? (isEn ? `Seven-day average · ${day(d.risk.latest.date)}` : `Promedio de siete días · ${day(d.risk.latest.date)}`) : undefined },
      ],
    },
    {
      key: "sociedad",
      title: isEn ? "Society" : "Sociedad",
      lead: isEn ? "How Peruvians live: income, poverty and each department." : "Cómo viven los peruanos: ingresos, pobreza y cada departamento.",
      cards: [
        { href: "/estadisticas/hogares", title: isEn ? "Income, inequality and spending" : "Ingresos, desigualdad y gasto",
          value: homeMedian == null ? "—" : `S/ ${num(homeMedian, 0)}`, color: INK,
          caption: isEn ? `Household income per member, monthly: half of Peruvians are below it (${homeYear})` : `Ingreso del hogar por miembro, al mes: la mitad de los peruanos está por debajo (${homeYear})`,
          note: "INEI, ENAHO" },
        { href: "/estadisticas/pobreza", title: isEn ? "Poverty" : "Pobreza",
          value: homePoverty == null ? "—" : `${num(homePoverty, 2)}%`, color: INK,
          caption: isEn ? `Monetary poverty, ${homeYear}` : `Pobreza monetaria, ${homeYear}`,
          note: isEn ? "Official INEI figure" : "Dato oficial del INEI" },
        { href: "/estadisticas/departamentos", title: isEn ? "Peru by department" : "Perú por departamentos",
          value: "25", color: INK,
          caption: isEn ? "departments on the map, with poverty, income, jobs, health and dengue" : "departamentos en el mapa, con pobreza, ingresos, empleo, salud y dengue" },
      ],
    },
    {
      key: "observatorio",
      title: isEn ? "Observatory" : "Observatorio",
      lead: isEn ? "The sea, dengue and the country seen from space." : "El mar, el dengue y el país visto desde el espacio.",
      cards: [
        { href: "/estadisticas/el-nino", title: isEn ? "El Niño and sea temperature" : "El Niño y temperatura del mar",
          value: sst == null ? "—" : `${num(sst, 1, true)} °C`, color: (sst ?? 0) >= 0 ? TERRA : "#2166AC",
          caption: isEn ? "Sea off northern Peru, against normal" : "Mar frente al norte del Perú, frente a lo normal",
          note: d.sst?.metadata?.last_date ? `NOAA · ${day(d.sst.metadata.last_date)}` : undefined },
        { href: "/estadisticas/dengue", title: isEn ? "Dengue by department" : "Dengue por departamento",
          value: dengueBig ?? "—", color: INK,
          caption: isEn ? "Cases reported so far this year to the Ministry of Health" : "Casos notificados en lo que va del año al Ministerio de Salud",
          note: "CDC-MINSA" },
        { href: "/observatorio/luces-nocturnas", title: isEn ? "Nighttime lights" : "Luces nocturnas",
          value: "→", color: MUTED,
          caption: isEn ? "Economic activity seen from satellites" : "Actividad económica vista desde satélites" },
      ],
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen pb-14" style={{ backgroundColor: "#FAF8F4", color: INK }}>
        <BreadcrumbJsonLd crumbs={[{ name: "Qhawarina", href: "/" }, { name: isEn ? "Statistics" : "Estadísticas", href: "/estadisticas" }]} />
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <header className="mb-10">
            <span className="text-xs tracking-[0.18em] uppercase font-semibold" style={{ color: TERRA, fontFamily: MONO }}>
              {isEn ? "Qhawarina · Indicators" : "Qhawarina · Indicadores"}
            </span>
            <h1 className="text-4xl sm:text-5xl mt-3 mb-2 text-balance" style={{ fontFamily: SERIF }}>
              {isEn ? "The Peruvian economy, day by day" : "La economía peruana, día a día"}
            </h1>
            <p className="text-base max-w-2xl" style={{ color: "#4A4E5C" }}>
              {isEn
                ? "Estimates by Qhawarina and official figures side by side, each with its date and source."
                : "Estimaciones de Qhawarina y cifras oficiales lado a lado, cada una con su fecha y su fuente."}
            </p>
          </header>

          {sections.map(sec => (
            <section key={sec.key} className="mb-10">
              <div className="flex flex-wrap items-baseline gap-x-4 mb-4 pb-2" style={{ borderBottom: `1px solid ${RULE}` }}>
                <h2 className="text-2xl" style={{ fontFamily: SERIF }}>{sec.title}</h2>
                <p className="text-sm" style={{ color: MUTED }}>{sec.lead}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {sec.cards.map((c, i) => (
                  <motion.div key={c.href} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i, duration: 0.3 }} whileHover={{ y: -3 }}>
                    <Link href={c.href} className="block h-full rounded-2xl p-5 transition-shadow hover:shadow-md" style={{ background: PAPER, border: `1px solid ${RULE}` }}>
                      <div className="flex items-center gap-2.5 mb-3"><TopicIcon href={c.href} size={34} /><span className="text-[11px] uppercase tracking-wide" style={{ color: MUTED }}>{c.title}</span></div>
                      <div className="leading-none mb-3" style={{ fontFamily: SERIF, fontSize: "2.4rem", color: c.color ?? INK }}>{c.value}</div>
                      <div className="text-sm" style={{ color: INK }}>{c.caption}</div>
                      {c.note && <div className="text-xs mt-1" style={{ color: MUTED }}>{c.note}</div>}
                    </Link>
                  </motion.div>
                ))}
              </div>
            </section>
          ))}

          <p className="text-xs" style={{ color: MUTED }}>
            {isEn
              ? "Estimates are preliminary figures by Qhawarina and are not official statistics."
              : "Las estimaciones son cifras preliminares de Qhawarina y no son estadísticas oficiales."}{" "}
            <Link href="/metodologia" className="underline">{isEn ? "Methodology" : "Metodología"}</Link>
          </p>
        </div>
      </div>
    </MotionConfig>
  );
}

/* How many months of the quarter INEI has already published, said with the month names. */
function gdpNote(q: string, known: number, en: boolean): string {
  const es = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"];
  const enm = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const m0 = 3 * (Number(q.slice(-1)) - 1);
  if (!Number.isFinite(m0)) return "";
  const m = (en ? enm : es).slice(m0, m0 + 3);
  if (known <= 0) return en ? `INEI has not yet published ${m[0]}, ${m[1]} or ${m[2]}` : `El INEI aún no publica ${m[0]}, ${m[1]} ni ${m[2]}`;
  if (known === 1) return en ? `Includes INEI's ${m[0]}; ${m[1]} and ${m[2]} to come` : `Incluye ${m[0]} del INEI; faltan ${m[1]} y ${m[2]}`;
  if (known === 2) return en ? `Includes INEI's ${m[0]} and ${m[1]}; ${m[2]} to come` : `Incluye ${m[0]} y ${m[1]} del INEI; falta ${m[2]}`;
  return en ? "All three months published by INEI" : "Los tres meses ya publicados por el INEI";
}
