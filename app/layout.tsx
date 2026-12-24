import type { Metadata } from "next";
import { DM_Serif_Display, Outfit, Source_Sans_3, DM_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import BackToTop from "./components/BackToTop";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";

const dmSerif = DM_Serif_Display({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});
const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});
const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});
const dmMono = DM_Mono({
  weight: ["300", "400", "500"],
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const viewport = { themeColor: '#FAF8F4' };

export const metadata: Metadata = {
  title: "Qhawarina — Datos económicos de alta frecuencia para el Perú",
  description: "Precios diarios, riesgo político, nowcast de PBI y pobreza para el Perú. Datos abiertos, metodología transparente, actualización diaria.",
  keywords: "Peru GDP, nowcasting, inflation, poverty, economic indicators, BCRP, INEI",
  manifest: "/manifest.json",
  icons: {
    icon: '/favicon.png',
    shortcut: '/favicon.png',
    apple: '/apple-touch-icon.png',
  },
  alternates: {
    types: { 'application/rss+xml': '/feed.xml' },
    languages: { 'es-PE': 'https://qhawarina.pe', 'en': 'https://qhawarina.pe' },
  },

  appleWebApp: { capable: true, statusBarStyle: "default", title: "Qhawarina" },
  openGraph: {
    title: "Qhawarina — Datos económicos de alta frecuencia para el Perú",
    description: "Precios diarios, riesgo político, nowcast de PBI y pobreza para el Perú. Datos abiertos, actualización diaria.",
    url: "https://qhawarina.pe",
    siteName: "Qhawarina",
    locale: "es_PE",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Qhawarina - Nowcasting Económico para Perú" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Qhawarina — Datos económicos de alta frecuencia para el Perú",
    description: "Precios diarios, riesgo político, nowcast de PBI y pobreza para el Perú. Datos abiertos, actualización diaria.",
    images: ["/opengraph-image"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ResearchOrganization",
  "name": "Qhawarina",
  "url": "https://qhawarina.pe",
  "description": "Centro de investigación en datos económicos de alta frecuencia para el Perú",
  "founder": {
    "@type": "Person",
    "name": "Carlos César Chávez Padilla",
    "jobTitle": "Fundador y Director",
  },
  "foundingDate": "2026",
  "areaServed": "Peru",
  "knowsAbout": ["GDP nowcasting", "inflation tracking", "poverty estimation", "political risk"],
  "sameAs": ["https://github.com/cesarchavezp29/qhawarina", "https://x.com/qhawarinape", "https://www.instagram.com/qhawarinape/", "https://www.tiktok.com/@qhawarina", "https://www.facebook.com/profile.php?id=61597679744093"],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <body className={`${dmSerif.variable} ${outfit.variable} ${sourceSans.variable} ${dmMono.variable} font-sans`}>
        {/* Google Analytics 4 */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-GPS8W83784"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-GPS8W83784');
          `}
        </Script>

        <NextIntlClientProvider locale={locale} messages={messages}>
          {/* JSON-LD structured data */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
          <Header />
          <main className="min-h-screen">{children}</main>
          <Footer />
          <BackToTop />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
