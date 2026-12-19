import Link from 'next/link';
import { getLocale } from 'next-intl/server';
// The notes listed here are the ones that exist. Nothing is announced before it is published.
import notes from '../../public/assets/columnas/index.json';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

interface Note { slug: string; title: string; date: string; excerpt?: string }

export default async function PublicacionesPage() {
  const en = (await getLocale()) === 'en';
  const list = [...(notes as Note[])].sort((a, b) => b.date.localeCompare(a.date));
  const day = (d: string) => en ? `${MON[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}, ${d.slice(0, 4)}` : `${Number(d.slice(8, 10))} de ${MES[Number(d.slice(5, 7)) - 1]} de ${d.slice(0, 4)}`;
  const more = [
    { href: '/metodologia', es: 'De dónde sale cada cifra', en: 'Where each figure comes from', dEs: 'Cómo se calcula cada indicador, cuáles son oficiales y cuáles son estimaciones, y cuánto se equivocan.', dEn: 'How each indicator is computed, which are official and which are estimates, and how far off they are.' },
    { href: '/datos', es: 'Descargar los datos', en: 'Download the data', dEs: 'Las series detrás de cada gráfico, para usar en una nota o en una hoja de cálculo.', dEn: 'The series behind each chart, to use in a story or a spreadsheet.' },
    { href: 'https://peruobservatorio.onrender.com/', es: 'Observatorio de Datos del Perú', en: 'Peru Data Observatory', dEs: 'Veinte años de encuestas de hogares, empleo y salud, para explorar con filtros propios.', dEn: 'Twenty years of household, employment and health surveys, to explore with your own filters.' },
  ];
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Publications' : 'Publicaciones'}</p>
        <h1 className="text-balance mb-4" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{en ? 'Notes and research' : 'Notas e investigaciones'}</h1>
        <p className="text-[17px] max-w-3xl mb-9" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en ? 'What Qhawarina has written with its own data.' : 'Lo que Qhawarina ha escrito con sus propios datos.'}
        </p>

        <section className="mb-12">
          {list.map(n => (
            <Link key={n.slug} href={`/columnas/${n.slug}`} className="block py-5 group" style={{ borderTop: `1px solid ${RULE}` }}>
              <p className="text-[13px] mb-1" style={{ color: SOFT }}>{day(n.date)}</p>
              <h2 className="group-hover:underline underline-offset-4" style={{ fontFamily: SERIF, fontSize: '1.5rem', lineHeight: 1.2 }}>{n.title}</h2>
              {n.excerpt && <p className="text-[16px] mt-1.5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{n.excerpt}</p>}
            </Link>
          ))}
          <div style={{ borderTop: `1px solid ${RULE}` }} />
        </section>

        <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'To work with the figures' : 'Para trabajar con las cifras'}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {more.map(m => {
            const inner = <><p className="text-[17px] font-bold underline underline-offset-4" style={{ color: LINK }}>{en ? m.en : m.es}</p><p className="text-[15px] mt-1.5" style={{ color: '#3A3D4A', lineHeight: 1.5 }}>{en ? m.dEn : m.dEs}</p></>;
            return m.href.startsWith('http')
              ? <a key={m.href} href={m.href} target="_blank" rel="noopener noreferrer" className="block pt-4" style={{ borderTop: `3px solid ${INK}` }}>{inner}</a>
              : <Link key={m.href} href={m.href} className="block pt-4" style={{ borderTop: `3px solid ${INK}` }}>{inner}</Link>;
          })}
        </div>
      </div>
    </div>
  );
}
