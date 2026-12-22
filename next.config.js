const withNextIntl = require('next-intl/plugin')(
  // Specify the path to our i18n config file
  './i18n.ts'
);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['plotly.js'],
  async redirects() {
    // the two old risk pages are now one
    return [
      { source: '/estadisticas/inflacion/precios-alta-frecuencia', destination: '/estadisticas/precios-diarios', permanent: true },
      { source: '/estadisticas/riesgo-politico', destination: '/estadisticas/riesgo', permanent: false },
      { source: '/estadisticas/riesgo-politico/:path*', destination: '/estadisticas/riesgo', permanent: false },
      { source: '/estadisticas/riesgo-economico', destination: '/estadisticas/riesgo', permanent: false },
      { source: '/estadisticas/riesgo-economico/:path*', destination: '/estadisticas/riesgo', permanent: false },
      // Paid plans and institutional offers were announced but do not exist as services (2026-12-12)
      { source: '/pricing', destination: '/sobre-nosotros', permanent: false },
      { source: '/institucional', destination: '/sobre-nosotros', permanent: false },
      { source: '/prensa', destination: '/sobre-nosotros', permanent: false },
      // one methodology page for the whole site; the old per-indicator ones described models no longer in use
      { source: '/estadisticas/pobreza/metodologia', destination: '/metodologia/pobreza', permanent: false },
      { source: '/estadisticas/pbi/metodologia', destination: '/metodologia#pbi', permanent: false },
      { source: '/estadisticas/inflacion/metodologia', destination: '/metodologia#inflacion', permanent: false },
      // the old reports page mixed suspended indices with superseded estimates; the statistics hub is the live summary
      { source: '/reportes', destination: '/estadisticas', permanent: false },
      // night lights: one page with four compartments
      { source: '/observatorio/luces-nocturnas/mapa', destination: '/observatorio/luces-nocturnas#donde', permanent: false },
      { source: '/observatorio/luces-nocturnas/tendencias', destination: '/observatorio/luces-nocturnas#cambio', permanent: false },
      { source: '/observatorio/luces-nocturnas/brechas', destination: '/observatorio/luces-nocturnas#donde', permanent: false },
      { source: '/observatorio/luces-nocturnas/nowcasting', destination: '/observatorio/luces-nocturnas#sirve', permanent: false },
      { source: '/observatorio/luces-nocturnas/metodologia', destination: '/observatorio/luces-nocturnas#sirve', permanent: false },
      // macro simulators: one page with three compartments
      { source: '/simuladores/impacto-macro', destination: '/simuladores', permanent: false },
      { source: '/simuladores/impacto-macro/crecimiento-pobreza', destination: '/simuladores#crecimiento', permanent: false },
      { source: '/simuladores/impacto-macro/politica-monetaria', destination: '/simuladores#tasa', permanent: false },
      { source: '/simuladores/impacto-macro/tipo-cambio', destination: '/simuladores#dolar', permanent: false },
      { source: '/simuladores/impacto-macro/:path*', destination: '/simuladores', permanent: false },
      { source: '/escenarios', destination: '/simuladores', permanent: false },
      // one list of notes: /publicaciones. The notes themselves keep their /columnas/<slug> addresses
      { source: '/columnas', destination: '/publicaciones', permanent: false },
      // minimum wage: one page with three compartments; the old pages carried figures since withdrawn
      { source: '/simuladores/salario-minimo/evidencia', destination: '/estadisticas/salario-minimo#aumentos', permanent: false },
      { source: '/simuladores/salario-minimo/distribucion', destination: '/estadisticas/salario-minimo#aumentos', permanent: false },
      { source: '/simuladores/salario-minimo/kaitz', destination: '/estadisticas/salario-minimo#salarios', permanent: false },
      { source: '/simuladores/salario-minimo/simulador', destination: '/estadisticas/salario-minimo#explorar', permanent: false },
      { source: '/simuladores/salario-minimo/metodologia', destination: '/estadisticas/salario-minimo', permanent: false },
      // the old evolution page drew the model's own copy of the official series, which differed from INEI's
      { source: '/estadisticas/pobreza/graficos', destination: '/estadisticas/pobreza/trimestral', permanent: false },
      { source: '/correcciones', destination: '/', permanent: false },
      { source: '/columnas/inflacion-alimentos-febrero-2026', destination: '/publicaciones', permanent: false },
      { source: '/columnas/qhawarina-centro-investigacion-peru', destination: '/publicaciones', permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

module.exports = withNextIntl(nextConfig);
