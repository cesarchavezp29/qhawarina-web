'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { DATA_SECTIONS } from './catalog';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function DatosPage() {
  const en = useLocale() === 'en';
  const [q, setQ] = useState('');
  const [sec, setSec] = useState('all');
  const total = DATA_SECTIONS.reduce((s, x) => s + x.files.length, 0);
  const shown = useMemo(() => {
    const w = plain(q.trim());
    return DATA_SECTIONS.filter(s => sec === 'all' || s.id === sec)
      .map(s => ({ ...s, files: s.files.filter(f => !w || plain(`${f.name} ${f.description}`).includes(w)) }))
      .filter(s => s.files.length);
  }, [q, sec]);
  const chip = (on: boolean) => ({ background: on ? TERRA : 'white', color: on ? 'white' : INK, border: `1px solid ${on ? TERRA : RULE}`, fontWeight: on ? 700 : 400 });
  const btn = { border: `1px solid ${INK}`, color: INK };

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Data' : 'Datos'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{en ? 'Download the figures behind each chart' : 'Descarga las cifras detrás de cada gráfico'}</h1>
        <p className="text-[17px] max-w-3xl mb-7" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en
            ? `${total} files, free and without registration. Most come in CSV, which opens in Excel or Google Sheets, and all of them in JSON. They are rewritten every night with the latest figures.`
            : `${total} archivos, gratis y sin registro. La mayoría viene en CSV, que se abre en Excel o en Google Sheets, y todos en JSON. Se reescriben cada noche con las cifras más recientes.`}
        </p>
        <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={en ? 'Search: inflation, poverty, dollar…' : 'Busca: inflación, pobreza, dólar…'} aria-label={en ? 'Search the data' : 'Buscar en los datos'}
          className="w-full max-w-xl text-[17px] px-4 py-3 rounded-lg outline-none mb-4" style={{ background: 'white', border: `1.5px solid ${INK}` }} />
        <div className="flex flex-wrap gap-2 mb-9" role="group">
          <button onClick={() => setSec('all')} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(sec === 'all')}>{en ? 'Everything' : 'Todo'}</button>
          {DATA_SECTIONS.map(s => <button key={s.id} onClick={() => setSec(s.id)} className="text-[15px] px-3.5 py-1.5 rounded-full" style={chip(sec === s.id)}>{en ? s.title_en : s.title}</button>)}
        </div>

        {shown.length === 0 && <p className="text-[16px] mb-10" style={{ color: SOFT }}>{en ? 'No file matches that search.' : 'Ningún archivo coincide con esa búsqueda.'}</p>}
        {shown.map(s => (
          <section key={s.id} className="mb-10">
            <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? s.title_en : s.title}</h2>
            {s.files.map(f => (
              <div key={`${f.file}-${f.name}`} className="grid grid-cols-1 sm:grid-cols-[1fr,auto] gap-x-6 gap-y-2 items-center py-3.5" style={{ borderTop: `1px solid ${RULE}` }}>
                <div>
                  <p className="text-[17px] font-bold">{f.name}</p>
                  <p className="text-[15px] mt-0.5" style={{ color: '#3A3D4A', lineHeight: 1.5 }}>{f.description}{f.rows ? <span style={{ color: SOFT }}> · {f.rows}</span> : null}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {f.csvFile && <a href={`/assets/data/${f.csvFile}`} download className="text-[14px] font-bold px-3.5 py-1.5 rounded-full" style={{ background: INK, color: 'white' }}>CSV</a>}
                  <a href={`/assets/data/${f.file}`} download className="text-[14px] font-bold px-3.5 py-1.5 rounded-full" style={f.csvFile ? btn : { background: INK, color: 'white' }}>{f.format}</a>
                </div>
              </div>
            ))}
          </section>
        ))}

        <section className="pt-5 max-w-3xl" style={{ borderTop: `1px solid ${RULE}` }}>
          <h2 className="text-[16px] font-bold mb-2">{en ? 'Using and citing' : 'Uso y cita'}</h2>
          <p className="text-[15px] mb-3" style={{ color: '#3A3D4A', lineHeight: 1.6 }}>
            {en
              ? 'Qhawarina\u2019s own indices, estimates and calculations can be used freely with attribution (CC BY 4.0). The figures of INEI, the Central Bank, MIDAGRI, the Ministry of Health, NASA and NOAA belong to those institutions: cite them as the source and Qhawarina as where you took them from. When you quote a figure, give the date you downloaded it, because estimates change as new data arrive.'
              : 'Los índices, estimaciones y cálculos propios de Qhawarina se pueden usar libremente citando la fuente (CC BY 4.0). Las cifras del INEI, el Banco Central, el MIDAGRI, el Ministerio de Salud, la NASA y la NOAA pertenecen a esas instituciones: cítalas como fuente y a Qhawarina como el lugar de donde las tomaste. Cuando cites una cifra, pon la fecha de descarga, porque las estimaciones cambian a medida que llegan datos nuevos.'}
          </p>
          <p className="text-[15px]" style={{ color: '#3A3D4A' }}>
            {en ? 'Suggested: ' : 'Sugerencia: '}<span style={{ color: SOFT }}>Qhawarina (2026). {en ? 'Peru\u2019s economy, day by day' : 'La economía peruana, día a día'}. qhawarina.pe/datos.</span>{' '}
            <Link href="/metodologia" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'How each figure is made' : 'Cómo se hace cada cifra'}</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
