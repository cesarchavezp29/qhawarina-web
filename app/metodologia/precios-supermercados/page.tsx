import type { Metadata } from 'next';
import Link from 'next/link';
// Methods note of the usual-price index, exported as blocks by scripts/export_usual_price_web.py from
// docs/price_index/NOTA_METODOLOGICA.md in the data repository.
import note from '../../../public/assets/data/usual_price_note.json';

export const metadata: Metadata = {
  title: 'Nota metodológica del precio habitual en supermercados | Qhawarina',
  description: 'Cómo se calcula el índice de precio habitual en supermercados en línea, qué se vio en 2026 y cómo se evaluará en 2027.',
};

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E';
const SERIF = 'var(--font-serif, Georgia, serif)';

export default function NotaPreciosSupermercados() {
  const { blocks } = note as unknown as { blocks: { t: string; x: string }[] };
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <article className="max-w-[760px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}>
          <Link href="/estadisticas/precios-supermercados" className="hover:underline">Precios en supermercados en línea</Link>
        </nav>
        {blocks.map((b, i) => b.t === 'title'
          ? <h1 key={i} className="text-balance mb-6" style={{ fontFamily: SERIF, fontSize: 'clamp(1.9rem, 4vw, 2.6rem)', lineHeight: 1.15 }}>{b.x}</h1>
          : b.t === 'h'
            ? <h2 key={i} className="mt-8 mb-2" style={{ fontFamily: SERIF, fontSize: '1.45rem' }}>{b.x}</h2>
            : <p key={i} className="text-[16.5px] mb-4" style={{ lineHeight: 1.65 }}>{b.x}</p>)}
        <p className="text-[14px] mt-10" style={{ color: SOFT }}>
          <Link href="/estadisticas/precios-supermercados" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>Volver a la serie</Link>
        </p>
      </article>
    </div>
  );
}
