import Link from 'next/link';
import { getLocale } from 'next-intl/server';
// The notes listed here are the ones that exist. Nothing is announced before it is published.
import notes from '../../public/assets/columnas/index.json';
import threads from '../../public/assets/media/hilos/index.json';
import papers from '../../public/assets/papers/index.json';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

interface Note { slug: string; title: string; date: string; excerpt?: string }
interface Thread { slug: string; title: string; date: string; posts: { text: string; media: string | null }[] }
interface Paper { file: string; title: string; author: string; date: string; summary_es: string; summary_en: string }

export default async function PublicacionesPage() {
  const en = (await getLocale()) === 'en';
  const list = [...(notes as Note[])].sort((a, b) => b.date.localeCompare(a.date));
  const day = (d: string) => en ? `${MON[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}, ${d.slice(0, 4)}` : `${Number(d.slice(8, 10))} de ${MES[Number(d.slice(5, 7)) - 1]} de ${d.slice(0, 4)}`;
  const month = (d: string) => { const m = Number(d.slice(5, 7)) - 1; return en ? `${MON[m]} ${d.slice(0, 4)}` : `${MES[m]} de ${d.slice(0, 4)}`; };
  const hilos = [...(threads as Thread[])].sort((a, b) => b.date.localeCompare(a.date));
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
          {en ? 'The notes, threads and working papers that Qhawarina has made with its data.' : 'Las notas, los hilos y los documentos de trabajo que Qhawarina ha hecho con sus datos.'}
        </p>

        <section id="notas" className="mb-12 scroll-mt-28">
          <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'Notes' : 'Notas'}</h2>
          {list.map(n => (
            <Link key={n.slug} href={`/columnas/${n.slug}`} className="block py-5 group" style={{ borderTop: `1px solid ${RULE}` }}>
              <p className="text-[13px] mb-1" style={{ color: SOFT }}>{day(n.date)}</p>
              <h2 className="group-hover:underline underline-offset-4" style={{ fontFamily: SERIF, fontSize: '1.5rem', lineHeight: 1.2 }}>{n.title}</h2>
              {n.excerpt && <p className="text-[16px] mt-1.5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{n.excerpt}</p>}
            </Link>
          ))}
          <div style={{ borderTop: `1px solid ${RULE}` }} />
        </section>

        <section id="hilos" className="mb-12 scroll-mt-28">
          <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'Threads' : 'Hilos'}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-9">
            {hilos.map(t => {
              const image = t.posts.find(p => p.media?.endsWith('.png'))?.media;
              return (
                <Link key={t.slug} href={`/publicaciones/hilos/${t.slug}`} className="block group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {image && <img src={image} alt="" loading="lazy" className="w-full aspect-video object-cover object-top" style={{ border: `1px solid ${RULE}` }} />}
                  <p className="text-[13px] mt-3 mb-1" style={{ color: SOFT }}>{day(t.date)}</p>
                  <h3 className="group-hover:underline underline-offset-4" style={{ fontFamily: SERIF, fontSize: '1.25rem', lineHeight: 1.25 }}>{t.title}</h3>
                </Link>
              );
            })}
          </div>
        </section>

        <section id="documentos-de-trabajo" className="mb-12 scroll-mt-28">
          <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.7rem' }}>{en ? 'Working papers' : 'Documentos de trabajo'}</h2>
          {(papers as Paper[]).map(p => (
            <a key={p.file} href={p.file} target="_blank" rel="noopener noreferrer" className="block py-5 group" style={{ borderTop: `1px solid ${RULE}` }}>
              <p className="text-[13px] mb-1" style={{ color: SOFT }}>{p.author}, {month(p.date)}</p>
              <h3 className="group-hover:underline underline-offset-4" style={{ fontFamily: SERIF, fontSize: '1.5rem', lineHeight: 1.2 }}>{p.title}</h3>
              <p className="text-[16px] mt-1.5 max-w-3xl" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>{en ? p.summary_en : p.summary_es}</p>
              <p className="text-[15px] mt-2 underline underline-offset-4" style={{ color: LINK }}>{en ? 'Read the PDF' : 'Leer el PDF'}</p>
            </a>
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
