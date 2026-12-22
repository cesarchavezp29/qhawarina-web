import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale } from 'next-intl/server';
// Every thread posted on X, kept by scripts/archive_thread.py of the pipeline.
import threads from '../../../../public/assets/media/hilos/index.json';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DED5', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';

interface Post { text: string; media: string | null }
interface Thread { slug: string; title: string; date: string; status_id: string; posts: Post[] }
const find = (slug: string) => (threads as Thread[]).find(t => t.slug === slug);

export function generateStaticParams() {
  return (threads as Thread[]).map(t => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = find((await params).slug);
  if (!t) return {};
  const image = t.posts.find(p => p.media?.endsWith('.png'))?.media;
  const description = clean(t.posts[0].text).slice(0, 200);
  return {
    title: `${t.title} | Qhawarina`, description,
    alternates: { canonical: `https://qhawarina.pe/publicaciones/hilos/${t.slug}` },
    openGraph: { title: t.title, description, type: 'article', ...(image ? { images: [`https://qhawarina.pe${image}`] } : {}) },
    twitter: { card: 'summary_large_image', title: t.title, description, ...(image ? { images: [`https://qhawarina.pe${image}`] } : {}) },
  };
}

/** The bare address of the site closes many posts: here the reader is already on it. */
function clean(text: string) {
  return text.replace(/\s*https:\/\/qhawarina\.pe\/?(?=\s|$)/g, '').trim();
}

function Body({ text }: { text: string }) {
  return <>{clean(text).split(/((?:https:\/\/)?qhawarina\.pe\/[^\s]+)/g).map((s, i) => {
    const m = s.match(/^(?:https:\/\/)?qhawarina\.pe(\/[^\s]+)$/);
    return m ? <Link key={i} href={m[1]} className="underline underline-offset-4 break-words" style={{ color: LINK }}>qhawarina.pe{m[1]}</Link> : s;
  })}</>;
}

export default async function ThreadPage({ params }: { params: Promise<{ slug: string }> }) {
  const t = find((await params).slug);
  if (!t) notFound();
  const en = (await getLocale()) === 'en';
  const day = new Date(`${t.date}T12:00:00`).toLocaleDateString(en ? 'en-US' : 'es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <article className="max-w-[820px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3"><Link href="/publicaciones#hilos" className="hover:underline underline-offset-4" style={{ color: TERRA }}>{en ? 'Publications · Threads' : 'Publicaciones · Hilos'}</Link></p>
        <h1 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(1.9rem, 4.2vw, 2.7rem)', lineHeight: 1.12 }}>{t.title}</h1>
        <p className="text-[15px] mb-8" style={{ color: SOFT }}>
          {en ? `Published on ${day}. The figures are those of that day.` : `Publicado el ${day}. Las cifras son las de ese día.`}
          {t.status_id && <>{' '}<a href={`https://x.com/qhawarinape/status/${t.status_id}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: LINK }}>{en ? 'See it on X' : 'Ver en X'}</a></>}
        </p>
        {t.posts.map((p, i) => (
          <section key={i} className="pt-7 pb-8" style={{ borderTop: `1px solid ${RULE}` }}>
            <p className="text-[18px] whitespace-pre-line" style={{ lineHeight: 1.6 }}><Body text={p.text} /></p>
            {p.media && (p.media.endsWith('.mp4')
              ? <video src={p.media} controls muted playsInline preload="metadata" aria-label={clean(p.text)} className="w-full h-auto mt-5" />
              // eslint-disable-next-line @next/next/no-img-element
              : <img src={p.media} alt={clean(p.text)} loading={i ? 'lazy' : 'eager'} className="w-full h-auto mt-5" />)}
          </section>
        ))}
      </article>
    </div>
  );
}
