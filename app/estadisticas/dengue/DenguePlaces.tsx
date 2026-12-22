'use client';
import { useEffect, useMemo, useState } from 'react';

/* Dengue by province (whole country) and by district (one department at a time), with one measure for map and list at a time.
   Only the year's total is published at this level, so there is no film: what moves is what each weekly report adds to that total. */

export type Level = 'dep' | 'prov' | 'dist';
export type Pick = { level: Level; dep: string; prov?: string; dist?: string };
export interface Place { dep: string; prov: string; dist: string; cases: number; pop: number; deaths: number; inv: number; added: number | null; deathsAdded: number | null }
type Measure = 'added' | 'cases' | 'rate';

const INK = '#2D3142', TERRA = '#C65D3E', RULE = '#E8E4DF', MUTED = '#6B665D', PAPER = '#FFFCF7';
const SERIF = 'var(--font-serif, Georgia, serif)';
const RAMP = ['#F4ECE1', '#F0D2BC', '#E6AC8A', '#D5805B', '#B9553A', '#8E2F1B'];
const BREAKS: Record<'prov' | 'dist', Record<Measure, number[]>> = {
  prov: { added: [10, 50, 200, 800], cases: [50, 250, 1000, 5000], rate: [100, 500, 1500, 3000] },
  dist: { added: [5, 25, 100, 300], cases: [20, 100, 500, 1500], rate: [100, 500, 1500, 3000] },
};
const classOf = (v: number, br: number[]) => { if (v <= 0) return 0; const i = br.findIndex(b => v <= b); return i === -1 ? RAMP.length - 1 : i + 1; };
const ACCENTS: Record<string, string> = { Jose: 'José', Maria: 'María', Martin: 'Martín', Jesus: 'Jesús', Ramon: 'Ramón', Andres: 'Andrés', Tomas: 'Tomás', Nicolas: 'Nicolás', Junin: 'Junín', Huanuco: 'Huánuco',
  Rimac: 'Rímac', Lurin: 'Lurín', Jaen: 'Jaén', Mancora: 'Máncora', Concepcion: 'Concepción', Asuncion: 'Asunción', Angel: 'Ángel', Ancash: 'Áncash', Apurimac: 'Apurímac', Purus: 'Purús', Convencion: 'Convención',
  Victor: 'Víctor', Agustin: 'Agustín', Joaquin: 'Joaquín', Sebastian: 'Sebastián', Simon: 'Simón', Bolivar: 'Bolívar', Union: 'Unión', Viru: 'Virú', Chepen: 'Chepén', Morropon: 'Morropón', Leon: 'León', Paijan: 'Paiján', Rio: 'Río', Perene: 'Perené', Belen: 'Belén' };
export const placeName = (s: string) => s.toLowerCase().split(' ').map(w => { const c = w.charAt(0).toUpperCase() + w.slice(1); return ACCENTS[c] ?? c; }).join(' ')
  .replace(/(?<=\s)(De|Del|La|Las|Los|Y|El)(?=\s|$)/g, w => w.toLowerCase());
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const chip = (on: boolean) => ({ background: on ? INK : 'transparent', color: on ? 'white' : INK, border: `1px solid ${on ? INK : RULE}` });

export function usePlaces() {
  const [data, setData] = useState<{ year: number; week: number; places: Place[] } | null>(null);
  useEffect(() => {
    fetch(`/assets/data/dengue_districts.json?v=${new Date().toISOString().slice(0, 13)}`).then(r => r.json()).then(j => setData({
      year: j.metadata.year, week: j.metadata.cut_week,
      places: j.rows.map((r: any[]) => ({ dep: r[0], prov: r[1], dist: r[2], cases: r[3] ?? 0, pop: r[4] ?? 0, deaths: r[6] ?? 0, inv: r[7] ?? 0, added: r[8] ?? null, deathsAdded: r[9] ?? null })),
    })).catch(() => setData(null));
  }, []);
  return data;
}

/** Writes any place of the country and goes to it, whatever its level. */
export function PlaceSearch({ places, isEn, depName, onPick }: { places: Place[]; isEn: boolean; depName: (d: string) => string; onPick: (p: Pick) => void }) {
  const [q, setQ] = useState('');
  const all = useMemo(() => {
    const deps = [...new Set(places.map(p => p.dep))].map(d => ({ label: depName(d), kind: isEn ? 'Department' : 'Departamento', pick: { level: 'dep', dep: d } as Pick }));
    const provs = [...new Set(places.map(p => `${p.dep}|${p.prov}`))].map(k => { const [d, v] = k.split('|'); return { label: placeName(v), kind: `${isEn ? 'Province' : 'Provincia'}, ${depName(d)}`, pick: { level: 'prov', dep: d, prov: v } as Pick }; });
    const dists = [...places].sort((a, b) => b.pop - a.pop).map(p => ({ label: placeName(p.dist), kind: `${isEn ? 'District' : 'Distrito'}, ${placeName(p.prov)}, ${depName(p.dep)}`, pick: { level: 'dist', dep: p.dep, prov: p.prov, dist: p.dist } as Pick }));
    return [...deps, ...provs, ...dists].map(x => ({ ...x, key: plain(x.label) }));
  }, [places, isEn, depName]);
  const t = plain(q.trim());
  const hits = t.length < 2 ? [] : [...all.filter(x => x.key === t), ...all.filter(x => x.key !== t && x.key.startsWith(t)), ...all.filter(x => !x.key.startsWith(t) && x.key.includes(t))].slice(0, 8);
  const go = (p: Pick) => { onPick(p); setQ(''); };
  return (
    <div className="relative mb-4">
      <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && hits[0]) go(hits[0].pick); if (e.key === 'Escape') setQ(''); }}
        placeholder={isEn ? 'Search your department, province or district' : 'Busca tu departamento, provincia o distrito'} aria-label={isEn ? 'Search a place' : 'Buscar un lugar'}
        className="w-full rounded-xl px-4 py-3 text-base bg-white outline-none focus:ring-2 focus:ring-[#C65D3E]" style={{ border: `1.5px solid ${INK}`, color: INK }} />
      {t.length >= 2 && (
        <ul className="absolute z-20 left-0 right-0 mt-1 rounded-xl overflow-hidden shadow-lg" style={{ background: PAPER, border: `1px solid ${RULE}` }}>
          {hits.map(h => <li key={h.kind + h.label}><button onClick={() => go(h.pick)} className="w-full text-left px-4 py-2 hover:bg-[#FBF6EE]">
            <b>{h.label}</b> <span className="text-sm" style={{ color: MUTED }}>{h.kind}</span></button></li>)}
          {!hits.length && <li className="px-4 py-2 text-sm" style={{ color: MUTED }}>{isEn ? 'No place with that name' : 'No hay un lugar con ese nombre'}</li>}
        </ul>)}
    </div>
  );
}

/** The bars are a question of their own, below the map: what they rank and in which measure. */
export function RankTitle({ what, how }: { what: string; how: string }) {
  return (
    <div className="mt-12 mb-4">
      <h2 className="text-2xl mb-1" style={{ fontFamily: SERIF }}>{what}</h2>
      <p className="text-sm" style={{ color: MUTED }}>{how}</p>
    </div>
  );
}

export function DenguePlaces({ level, data, pick, setPick, isEn, depName, nf }: {
  level: 'prov' | 'dist'; data: { year: number; week: number; places: Place[] }; pick: Pick | null; setPick: (p: Pick) => void;
  isEn: boolean; depName: (d: string) => string; nf: (v: number, dec?: number) => string;
}) {
  const hasAdded = data.places.some(p => p.added != null);
  const [chosen, setMeasure] = useState<Measure>('added');
  const measure: Measure = chosen === 'added' && !hasAdded ? 'cases' : chosen;
  const [shape, setShape] = useState<{ w: number; h: number; items: { key: string; d: string }[] } | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const dep = pick?.dep ?? [...data.places].sort((a, b) => (b.added ?? 0) - (a.added ?? 0))[0].dep;

  useEffect(() => {
    let live = true;
    setShape(null); setHover(null);
    const url = level === 'prov' ? '/assets/geo/peru_provincias.json' : `/assets/geo/dist/${encodeURIComponent(dep)}.json`;
    fetch(url).then(r => r.json()).then(j => live && setShape({ w: j.w, h: j.h,
      items: (level === 'prov' ? j.provinces : j.districts).map((z: any) => ({ key: level === 'prov' ? `${z.dep}|${z.prov}` : `${dep}|${z.prov}|${z.dist}`, d: z.d })) })).catch(() => {});
    return () => { live = false; };
  }, [level, level === 'dist' ? dep : '']);

  // a province is the sum of its districts, cases and people added before dividing
  const areas = useMemo(() => {
    const m: Record<string, Place> = {};
    for (const p of data.places) {
      if (level === 'dist') { if (p.dep === dep) m[`${p.dep}|${p.prov}|${p.dist}`] = p; continue; }
      const k = `${p.dep}|${p.prov}`, a = m[k];
      if (!a) m[k] = { ...p, dist: '' };
      else m[k] = { ...a, cases: a.cases + p.cases, pop: a.pop + p.pop, deaths: a.deaths + p.deaths, inv: a.inv + p.inv,
        added: a.added == null ? p.added : a.added + (p.added ?? 0), deathsAdded: a.deathsAdded == null ? p.deathsAdded : a.deathsAdded + (p.deathsAdded ?? 0) };
    }
    return m;
  }, [data, level, dep]);

  const rate = (a: Place) => (a.pop ? (1e5 * a.cases) / a.pop : 0);
  const val = (a?: Place) => (!a ? 0 : measure === 'rate' ? rate(a) : measure === 'cases' ? a.cases : a.added ?? 0);
  const br = BREAKS[level][measure];
  const label = (a: Place) => placeName(level === 'prov' ? a.prov : a.dist);
  const selKey = pick && pick.level === level ? (level === 'prov' ? `${pick.dep}|${pick.prov}` : `${pick.dep}|${pick.prov}|${pick.dist}`) : null;
  const ranked = Object.entries(areas).filter(([, a]) => val(a) > 0 && (measure !== 'rate' || a.cases >= 20)).sort((a, b) => val(b[1]) - val(a[1]));
  const top = ranked.slice(0, 14), max = Math.max(top.length ? val(top[0][1]) : 1, 1);
  const activeKey = hover ?? (selKey && areas[selKey] ? selKey : top[0]?.[0]);
  const s = activeKey ? areas[activeKey] : null;
  const choose = (k: string) => { const [d, v, z] = k.split('|'); setPick({ level, dep: d, prov: v, dist: z }); };
  const names: Record<Measure, string> = isEn
    ? { added: 'Added in the last report', cases: `Cases in ${data.year}`, rate: 'Per 100 thousand people' }
    : { added: 'Agregados en el último reporte', cases: `Casos de ${data.year}`, rate: 'Por 100 mil habitantes' };
  const MEANS: Record<Measure, string> = isEn
    ? { added: 'Cases that the last weekly report added to the total of the year.', cases: `Cases in ${data.year} so far.`, rate: `Cases in ${data.year} per 100 thousand inhabitants.` }
    : { added: 'Casos que el último reporte semanal agregó al acumulado del año.', cases: `Casos en lo que va de ${data.year}.`, rate: `Casos de ${data.year} por cada 100 mil habitantes.` };
  const deps = useMemo(() => [...new Set(data.places.map(p => p.dep))].sort((a, b) => depName(a).localeCompare(depName(b), 'es')), [data, depName]);
  const cell = (v: string, l: string) => <div><div className="text-3xl font-bold tabular-nums">{v}</div><div className="text-sm" style={{ color: MUTED }}>{l}</div></div>;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {(['added', 'cases', 'rate'] as Measure[]).filter(m => m !== 'added' || hasAdded).map(m => (
          <button key={m} onClick={() => setMeasure(m)} aria-pressed={measure === m} className="px-3 py-1.5 rounded-full text-xs font-semibold" style={chip(measure === m)}>{names[m]}</button>))}
        {level === 'dist' && (
          <select value={dep} onChange={e => setPick({ level: 'dist', dep: e.target.value })} aria-label={isEn ? 'Department' : 'Departamento'}
            className="rounded-full px-3 py-1.5 text-sm font-semibold bg-white" style={{ border: `1px solid ${INK}`, color: INK }}>
            {deps.map(d => <option key={d} value={d}>{depName(d)}</option>)}
          </select>)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.1fr),minmax(0,1fr)] gap-8 items-center">
        <div>
          {shape ? (
            <svg viewBox={`0 0 ${shape.w} ${shape.h}`} className="w-full h-auto" style={{ maxHeight: '40rem' }} role="img" onPointerLeave={() => setHover(null)}
              aria-label={level === 'prov' ? (isEn ? 'Dengue by province' : 'Dengue por provincia') : (isEn ? `Dengue by district, ${depName(dep)}` : `Dengue por distrito, ${depName(dep)}`)}>
              {shape.items.map(z => <path key={z.key} d={z.d} fill={RAMP[classOf(val(areas[z.key]), br)]} stroke={PAPER} strokeWidth={0.6} strokeLinejoin="round" style={{ cursor: 'pointer' }}
                onPointerEnter={e => e.pointerType === 'mouse' && setHover(z.key)} onClick={() => choose(z.key)} />)}
              {shape.items.filter(z => z.key === activeKey).map(z => <path key="on" d={z.d} fill="none" stroke={INK} strokeWidth={2} pointerEvents="none" />)}
            </svg>
          ) : <div style={{ height: '30rem' }} />}
          <div className="flex items-center gap-1 mt-3 text-[11px]" style={{ color: MUTED }}>
            {RAMP.map((c, i) => <div key={c} className="flex-1"><div className="h-2.5" style={{ background: c }} />
              <div className="mt-1 tabular-nums">{i === 0 ? '0' : i === RAMP.length - 1 ? `> ${nf(br[br.length - 1])}` : `≤ ${nf(br[i - 1])}`}</div></div>)}
          </div>
        </div>
        <div className="min-w-0">
          {s && (
            <div className="rounded-2xl px-6 py-5" style={{ background: PAPER, border: `1px solid ${RULE}` }}>
              <p className="text-xs" style={{ color: MUTED }}>{level === 'prov' ? `${isEn ? 'Province' : 'Provincia'} · ${depName(s.dep)}` : `${isEn ? 'District' : 'Distrito'} · ${placeName(s.prov)}, ${depName(s.dep)}`}</p>
              <p className="text-3xl mb-4" style={{ fontFamily: SERIF }}>{label(s)}</p>
              <div className="grid grid-cols-2 gap-5">
                {s.added != null && cell(`${s.added > 0 ? '+' : ''}${nf(s.added)}`, isEn ? 'cases added in the last report' : 'casos agregados en el último reporte')}
                {cell(nf(s.cases), isEn ? `cases in ${data.year}` : `casos en ${data.year}`)}
                {cell(nf(rate(s)), isEn ? 'per 100 thousand people' : 'por 100 mil habitantes')}
                {cell(nf(s.deaths), isEn ? `deaths in ${data.year}` : `muertes en ${data.year}`)}
              </div>
              <p className="text-xs mt-3" style={{ color: MUTED }}>{isEn ? `${nf(s.pop)} inhabitants.` : `${nf(s.pop)} habitantes.`}
                {s.cases > 0 && s.cases < 10 && (isEn ? ' A few cases can change this rate a lot.' : ' Pocos casos pueden cambiar mucho esta tasa.')}</p>
            </div>)}
          <p className="text-sm mt-3" style={{ color: MUTED }}>{isEn ? 'Click the map to see another place.' : 'Haz clic en el mapa para ver otro lugar.'}</p>
        </div>
      </div>
      <RankTitle what={isEn
          ? `${level === 'prov' ? 'Which provinces' : `Which districts of ${depName(dep)}`} ${measure === 'added' ? 'added more cases in the last report' : measure === 'rate' ? 'have more cases for their population' : 'have more cases this year'}?`
          : `${level === 'prov' ? '¿Qué provincias' : `¿Qué distritos de ${depName(dep)}`} ${measure === 'added' ? 'agregaron más casos en el último reporte' : measure === 'rate' ? 'tienen más casos para su población' : 'tienen más casos en el año'}?`}
        how={MEANS[measure] + (measure === 'rate' ? (isEn ? ' Places with 20 cases or more.' : ' Lugares con 20 casos o más.') : '')} />
      {top.map(([k, a]) => (
        <button key={k} onClick={() => choose(k)} className="w-full grid grid-cols-[minmax(0,9rem),1fr,3.5rem] sm:grid-cols-[minmax(0,14rem),1fr,4rem] items-center gap-3 py-1.5 text-left text-sm hover:bg-[#FBF6EE]"
          style={{ background: selKey === k ? '#FBF6EE' : undefined }}>
          <span className="truncate" style={{ fontWeight: selKey === k ? 700 : 500 }}>{label(a)}{level === 'prov' && placeName(a.prov) !== depName(a.dep) && <span style={{ color: MUTED }}> ({depName(a.dep)})</span>}</span>
          <span className="h-3.5 rounded-r" style={{ width: `${Math.max((100 * val(a)) / max, 0.8)}%`, background: TERRA }} />
          <span className="text-right tabular-nums font-bold">{nf(val(a))}</span>
        </button>))}
      {!top.length && <p className="text-sm" style={{ color: MUTED }}>{isEn ? 'Nothing to show for this measure.' : 'No hay casos que mostrar con esta medida.'}</p>}
    </div>
  );
}
