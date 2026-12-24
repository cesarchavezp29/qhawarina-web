'use client';

import Link from "next/link";
import Image from "next/image";
import { useLocale } from "next-intl";

const SOCIAL = [
  { name: "X", user: "@qhawarinape", href: "https://x.com/qhawarinape",
    icon: <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /> },
  { name: "Instagram", user: "@qhawarinape", href: "https://www.instagram.com/qhawarinape/",
    icon: <g fill="none" stroke="currentColor" strokeWidth="2"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="17.4" cy="6.6" r="0.6" fill="currentColor" /></g> },
  { name: "TikTok", user: "@qhawarina", href: "https://www.tiktok.com/@qhawarina",
    icon: <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" /> },
  { name: "Facebook", user: "Qhawarina", href: "https://www.facebook.com/profile.php?id=61597679744093",
    icon: <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073c0 6.026 4.388 11.021 10.125 11.927v-8.437H7.078v-3.49h3.047V9.413c0-3.026 1.792-4.697 4.533-4.697 1.313 0 2.686.236 2.686.236v2.971h-1.513c-1.491 0-1.956.931-1.956 1.886v2.264h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" /> },
];

export default function Footer() {
  const isEn = useLocale() === "en";
  const currentYear = new Date().getFullYear();

  const investigacionLinks = isEn ? [
    ["/estadisticas/pbi",               "Economic growth"],
    ["/estadisticas/empleo",            "Jobs and earnings"],
    ["/estadisticas/intervenciones",    "Dollar and exchange rate"],
    ["/estadisticas/pobreza",           "Poverty in Peru"],
    ["/estadisticas/departamentos",     "Peru by department"],
    ["/estadisticas/riesgo-politico",   "Political risk index"],
    ["/estadisticas/riesgo-economico",  "Economic risk index"],
    ["/estadisticas/calendario",        "Economic calendar"],
  ] : [
    ["/estadisticas/pbi",               "Crecimiento económico"],
    ["/estadisticas/empleo",            "Empleo e ingresos laborales"],
    ["/estadisticas/intervenciones",    "Dólar y tipo de cambio"],
    ["/estadisticas/pobreza",           "Pobreza en el Perú"],
    ["/estadisticas/departamentos",     "Perú por departamentos"],
    ["/estadisticas/riesgo-politico",   "Índice de riesgo político"],
    ["/estadisticas/riesgo-economico",  "Índice de riesgo económico"],
    ["/estadisticas/calendario",        "Calendario económico"],
  ];

  const publicacionesLinks = isEn ? [
    ["/estadisticas/inflacion/tiempo-real",          "This month's inflation"],
    ["/estadisticas/inflacion",                      "Official inflation"],
    ["/estadisticas/precios-diarios",                "Supermarket prices"],
    ["/estadisticas/precios-supermercados",          "Usual price in supermarkets"],
    ["/estadisticas/precios-diarios/mayoristas",     "Wholesale market prices"],
    ["/estadisticas/el-nino",                        "El Niño"],
    ["/estadisticas/dengue",                         "Dengue in Peru"],
  ] : [
    ["/estadisticas/inflacion/tiempo-real",          "Inflación de este mes"],
    ["/estadisticas/inflacion",                      "Inflación oficial"],
    ["/estadisticas/precios-diarios",                "Precios en supermercados"],
    ["/estadisticas/precios-supermercados",          "Precio habitual en supermercados"],
    ["/estadisticas/precios-diarios/mayoristas",     "Precios en mercados mayoristas"],
    ["/estadisticas/el-nino",                        "Fenómeno El Niño"],
    ["/estadisticas/dengue",                         "Dengue en el Perú"],
  ];

  const datosLinks = isEn ? [
    ["/datos",       "Download data"],
    ["/metodologia", "Sources and methods"],
    ["/publicaciones", "Notes and research"],
  ] : [
    ["/datos",       "Descargar datos"],
    ["/metodologia", "Fuentes y metodología"],
    ["/publicaciones", "Notas e investigaciones"],
  ];

  const institucionalLinks = isEn ? [
    ["/sobre-nosotros", "About Qhawarina"],
    ["/feed.xml",       "RSS feed"],
  ] : [
    ["/sobre-nosotros", "Sobre Qhawarina"],
    ["/feed.xml",       "Feed RSS"],
  ];

  const linkStyle = { color: "#C9CEDA" };

  return (
    <footer style={{ background: "#2D3142", borderTop: "1px solid #3d4258", marginTop: 64 }}>
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-8">

          {/* Col 1: Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2 mb-3">
              <Image src="/logo-q-64.png" alt="Q" width={32} height={32} className="flex-shrink-0" />
              <span className="text-xl font-bold tracking-wide"
                style={{ color: "#C65D3E", fontFamily: "var(--font-outfit, sans-serif)" }}>
                QHAWARINA
              </span>
            </Link>
            <p className="text-sm leading-relaxed mb-3" style={{ color: "#C9CEDA" }}>
              {isEn
                ? "Independent centre for economic studies, founded by Carlos César Chávez Padilla."
                : "Centro de estudios económicos independiente, fundado por Carlos César Chávez Padilla."}
            </p>
            <p className="text-xs mb-4" style={{ color: "#9AA1B4" }}>
              {isEn ? "Qhawarina's own indicators are under CC BY 4.0. Third-party data belong to their sources." : "Los indicadores propios de Qhawarina se publican bajo CC BY 4.0. Los datos de terceros pertenecen a sus fuentes."}
            </p>
            {/* Social */}
            <ul className="mb-4 space-y-2">
              {SOCIAL.map(({ name, user, href, icon }) => (
                <li key={name}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm transition-colors hover:text-[#C65D3E]" style={linkStyle}>
                    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{icon}</svg>
                    {name} {user}
                  </a>
                </li>
              ))}
            </ul>
            <a
              href="https://github.com/cesarchavezp29/qhawarina"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm transition-colors hover:text-[#C65D3E]"
              style={linkStyle}
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
              </svg>
              GitHub
            </a>
            <a href="https://peruobservatorio.onrender.com/" target="_blank" rel="noopener noreferrer"
              className="block mt-2 text-sm transition-colors hover:text-[#C65D3E]" style={linkStyle}>
              Observatorio de Datos del Perú
            </a>
          </div>

          {/* Col 2: Investigación */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "#FAF8F4" }}>
              {isEn ? "Economy and society" : "Economía y sociedad"}
            </h3>
            <ul className="space-y-2">
              {investigacionLinks.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-sm transition-colors hover:text-[#C65D3E]" style={linkStyle}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Publicaciones */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "#FAF8F4" }}>
              {isEn ? "Prices, climate and health" : "Precios, clima y salud"}
            </h3>
            <ul className="space-y-2">
              {publicacionesLinks.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-sm transition-colors hover:text-[#C65D3E]" style={linkStyle}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Datos */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "#FAF8F4" }}>
              {isEn ? "Data" : "Datos"}
            </h3>
            <ul className="space-y-2">
              {datosLinks.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-sm transition-colors hover:text-[#C65D3E]" style={linkStyle}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 5: Institucional */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "#FAF8F4" }}>
              {isEn ? "About" : "Qhawarina"}
            </h3>
            <ul className="space-y-2">
              {institucionalLinks.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-sm transition-colors hover:text-[#C65D3E]" style={linkStyle}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 pt-4" style={{ borderTop: "1px solid #3d4258" }}>
              <a
                href="mailto:cchavezp@qhawarina.pe"
                className="text-[13px] sm:text-sm break-all transition-colors hover:text-[#C65D3E]"
                style={linkStyle}
              >
                cchavezp@qhawarina.pe
              </a>
            </div>
          </div>

        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2"
          style={{ borderTop: "1px solid #3d4258" }}>
          <p className="text-sm" style={{ color: "#9AA1B4" }}>
            © {currentYear} Qhawarina
          </p>
          <p className="text-sm" style={{ color: "#9AA1B4" }}>
            {isEn ? "Estimates are Qhawarina's own, not official figures." : "Las estimaciones son de Qhawarina, no cifras oficiales."}
          </p>
        </div>
      </div>
    </footer>
  );
}
