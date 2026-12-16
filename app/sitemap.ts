import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://qhawarina.pe'
  const now = new Date().toISOString()
  return [
    { url: baseUrl, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/estadisticas/pbi`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/estadisticas/inflacion`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/estadisticas/precios-diarios`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/estadisticas/empleo`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/estadisticas/mercado-laboral`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/estadisticas/hogares`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/estadisticas/departamentos`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/canasta`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/estadisticas/dengue`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/precios`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/estadisticas/precios-diarios/mayoristas`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/estadisticas/precios-diarios/mayoristas/productos`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/estadisticas/pobreza`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/estadisticas/intervenciones`, lastModified: now, changeFrequency: 'daily', priority: 0.7 },
    { url: `${baseUrl}/estadisticas/pobreza/distritos`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/estadisticas/calendario`, lastModified: now, changeFrequency: 'weekly', priority: 0.5 },
    { url: `${baseUrl}/columnas`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/publicaciones`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/reportes`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/datos`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/api/docs`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/metodologia`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/metodologia/mercado-laboral`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/metodologia/pobreza`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/correcciones`, lastModified: now, changeFrequency: 'weekly', priority: 0.5 },
    { url: `${baseUrl}/sobre-nosotros`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/simuladores`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/simuladores/salario-minimo`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/simuladores/politica-monetaria`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/columnas/repelentes-dengue`, lastModified: now, changeFrequency: 'daily', priority: 0.7 },
    { url: `${baseUrl}/estadisticas/salario-minimo`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
  ]
}
