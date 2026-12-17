import { readFileSync } from 'fs';
import { join } from 'path';
import { NextResponse } from 'next/server';
import { num } from '../lib/fmt';

const BASE = 'https://qhawarina.pe';

function readJson(filename: string): Record<string, unknown> {
  try {
    const p = join(process.cwd(), 'public', 'assets', 'data', filename);
    return JSON.parse(readFileSync(p, 'utf-8'));
  } catch {
    return {};
  }
}

function escXml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function item(title: string, link: string, description: string, pubDate: string) {
  return `  <item>
    <title>${escXml(title)}</title>
    <link>${escXml(link)}</link>
    <guid isPermaLink="true">${escXml(link)}</guid>
    <description>${escXml(description)}</description>
    <pubDate>${new Date(pubDate).toUTCString()}</pubDate>
  </item>`;
}

export async function GET() {
  const gdp = readJson('gdp_nowcast.json') as {
    nowcast?: { target_period?: string; value?: number };
    metadata?: { generated_at?: string };
  };
  const inf = readJson('inflation_nowcast.json') as {
    nowcast?: { target_period?: string; value?: number };
    metadata?: { generated_at?: string };
  };
  const pov = readJson('poverty_quarterly.json') as {
    metadata?: { generated_at?: string; measured_through?: string };
    nowcast?: Array<{ quarter?: string; nowcast?: number; lower?: number; upper?: number }>;
  };

  const now = new Date().toUTCString();

  const gdpDate = gdp.metadata?.generated_at ?? new Date().toISOString();
  const infDate = inf.metadata?.generated_at ?? new Date().toISOString();
  const povDate = pov.metadata?.generated_at ?? new Date().toISOString();

  const comma = (v: number, d: number) => num(false, v, d);      // same rounding as the pages
  const gdpVal = gdp.nowcast?.value != null
    ? `${gdp.nowcast.value > 0 ? '+' : ''}${comma(Number(gdp.nowcast.value), 1)}%`
    : 'N/D';
  const infVal = inf.nowcast?.value != null
    ? `${comma(Number(inf.nowcast.value), 2)}% en el mes`
    : 'N/D';
  // the poverty estimate of the current year is its fourth quarter: the four-quarter rate equals the calendar year
  const povLast = (pov.nowcast ?? []).filter(q => q.quarter?.endsWith('T4')).slice(-1)[0];
  const povYear = povLast?.quarter?.slice(0, 4) ?? '';
  const povVal = povLast?.nowcast != null ? `${comma(povLast.nowcast, 1)}%` : 'N/D';
  const povRange = povLast?.lower != null && povLast?.upper != null ? ` (entre ${comma(povLast.lower, 1)}% y ${comma(povLast.upper, 1)}%)` : '';

  const items = [
    item(
      `Estimación del PBI ${gdp.nowcast?.target_period ?? ''}: ${gdpVal}`,
      `${BASE}/estadisticas/pbi`,
      `Crecimiento del PBI estimado por Qhawarina para ${gdp.nowcast?.target_period ?? 'el trimestre actual'}: ${gdpVal} frente al mismo trimestre del año anterior. Se calcula con los datos mensuales que el INEI y el BCRP ya publicaron.`,
      gdpDate,
    ),
    item(
      `Estimación de la inflación ${inf.nowcast?.target_period ?? ''}: ${infVal}`,
      `${BASE}/estadisticas/inflacion`,
      `Inflación de Lima estimada por Qhawarina para ${inf.nowcast?.target_period ?? 'el mes actual'}: ${infVal}. Suma las clases del IPC con los pesos del INEI y usa precios diarios de mercados, supermercados y combustibles.`,
      infDate,
    ),
    item(
      `Estimación de la pobreza ${povYear}: ${povVal}`,
      `${BASE}/estadisticas/pobreza`,
      `Pobreza monetaria nacional estimada por Qhawarina para ${povYear || 'el año actual'}: ${povVal}${povRange}. El último dato medido por el INEI (ENAHO) llega a ${pov.metadata?.measured_through ?? 'su último trimestre'}.`,
      povDate,
    ),
  ].sort((a, b) => {
    const da = a.match(/<pubDate>(.*?)<\/pubDate>/)?.[1] ?? '';
    const db = b.match(/<pubDate>(.*?)<\/pubDate>/)?.[1] ?? '';
    return new Date(db).getTime() - new Date(da).getTime();
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Qhawarina: datos de la economía peruana</title>
  <link>${BASE}</link>
  <description>Estimaciones de PBI, inflación y pobreza del Perú, actualizadas cada día con datos oficiales y precios diarios.</description>
  <language>es-PE</language>
  <lastBuildDate>${now}</lastBuildDate>
  <atom:link href="${BASE}/feed.xml" rel="self" type="application/rss+xml"/>
  <image>
    <url>${BASE}/opengraph-image</url>
    <title>Qhawarina</title>
    <link>${BASE}</link>
  </image>
${items.join('\n')}
</channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}
