// Readable names for MIDAGRI products. The original name stays in the data and in the downloads;
// this only changes what a reader sees: parenthesised qualifiers and "a/b" alternatives are dropped,
// missing accents are restored, and the first letter is capitalised.
const ACCENTS: Record<string, string> = {
  canchan: 'canchán', morron: 'morrón', cajon: 'cajón', platano: 'plátano', limon: 'limón', melon: 'melón',
  maiz: 'maíz', aji: 'ají', pina: 'piña', jamaica: 'jamaica',
};

export function publicName(name: string): string {
  let s = name.replace(/\([^)]*\)?[^\s/]*/g, ' ');           // "(criolla/serrana)" and unclosed "(rojo-moro-negro"
  s = s.split('/')[0];                                 // "Manzana cte/para agua" -> "Manzana cte"
  s = s.replace(/\s+-\s+.*$/, '');                     // "Limón dulce - selva" keeps the variety before the dash
  s = s.replace(/\s+/g, ' ').trim();
  s = s.split(' ').map(w => ACCENTS[w.toLowerCase()] ?? w).join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const MARKETS: Record<string, string> = { GMML: 'Gran Mercado Mayorista', MMF2: 'Mercado de Frutas', AVES: 'aves' };

/** Public names for a whole list: when two products would share a name, the qualifier that tells them
 *  apart is added back ("Pollo vivo, granja"), or else the market ("Maracuyá costa, Mercado de Frutas"). */
export function publicNames(products: { id: string; name: string; market?: string }[]): Record<string, string> {
  const base = Object.fromEntries(products.map(p => [p.id, publicName(p.name)]));
  const groups: Record<string, typeof products> = {};
  for (const p of products) (groups[base[p.id]] ??= []).push(p);
  for (const [name, ps] of Object.entries(groups)) {
    if (ps.length < 2) continue;
    const quals = ps.map(p => (p.name.match(/\(([^)]*)\)/)?.[1] ?? '').trim());
    const distinct = new Set(quals).size === ps.length && quals.every(Boolean);
    ps.forEach((p, i) => { base[p.id] = `${name}, ${distinct ? quals[i] : MARKETS[p.market ?? ''] ?? p.market ?? p.id}`; });
  }
  return base;
}
