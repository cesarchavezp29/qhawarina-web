import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import data from '../../public/assets/data/corrections.json';

const INK = '#2D3142', SOFT = '#5F605B', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';

type Item = { date: string; page: string | null; es: { what: string; text: string }; en: { what: string; text: string } };

export default async function CorreccionesPage() {
  const en = (await getLocale()) === 'en';
  const items = [...(data.items as Item[])].sort((a, b) => b.date.localeCompare(a.date));
  const fmt = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(en ? 'en-GB' : 'es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-3xl mx-auto px-5 py-12">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/metodologia" className="hover:underline">{en ? 'Sources and methods' : 'Fuentes y metodología'}</Link></nav>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{en ? 'Corrections' : 'Correcciones'}</h1>
        <p className="text-[17px] mb-10" style={{ color: '#3A3D4A', lineHeight: 1.6 }}>
          {en
            ? 'This page records every published figure, chart or text that was wrong and every product withdrawn, with what changed, when and where. Routine data updates are not listed.'
            : 'Esta página registra cada cifra, gráfico o texto publicado que estaba mal y cada producto retirado, con qué cambió, cuándo y dónde. Las actualizaciones normales de datos no se listan.'}
        </p>
        <ol>
          {items.map((it, i) => {
            const t = en ? it.en : it.es;
            return (
              <li key={i} className="py-6" style={{ borderTop: `1px solid ${RULE}` }}>
                <p className="text-[13px] mb-1" style={{ color: SOFT }}>{fmt(it.date)}</p>
                <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.35rem' }}>{t.what}</h2>
                <p className="text-[16px]" style={{ lineHeight: 1.6 }}>{t.text}</p>
                {it.page && <Link href={it.page} className="inline-block mt-2 text-[15px] font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Go to the page' : 'Ir a la página'}</Link>}
              </li>
            );
          })}
        </ol>
        <p className="text-[14px] mt-6" style={{ color: SOFT }}>
          {en ? 'Found an error? Write to us through ' : '¿Encontraste un error? Escríbenos desde '}
          <Link href="/sobre-nosotros" className="underline underline-offset-4" style={{ color: LINK }}>{en ? 'About us' : 'Sobre nosotros'}</Link>.
        </p>
      </div>
    </div>
  );
}
