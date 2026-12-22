import type { Metadata } from 'next';
import Link from 'next/link';
// The Spanish methodological note of the ISML, exported as blocks by scripts/build_isml_web.py from
// docs/isml/NOTA_METODOLOGICA.md in the data repository.
import note from '../../../public/assets/data/isml_note.json';
import { InputsFigure, RevisionsFigure, ValidationFigure } from './NoteFigures';

export const metadata: Metadata = {
  title: 'Nota metodológica del Indicador Semanal del Mercado Laboral | Qhawarina',
  description: 'Qué datos usa el ISML, cómo leerlo, qué tan bien funciona, cómo se revisa y qué no dice.',
};

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E';
const SERIF = 'var(--font-serif, Georgia, serif)';

export default function NotaMercadoLaboral() {
  const { blocks, figures } = note as unknown as { blocks: { t: string; x: string }[]; figures: any };
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <article className="max-w-[1248px] mx-auto px-6 pt-10 pb-16 [&_p]:!max-w-none">
        <nav className="text-sm mb-8" style={{ color: SOFT }}>
          <Link href="/estadisticas/mercado-laboral" className="hover:underline">Indicador Semanal del Mercado Laboral</Link>
        </nav>
        {blocks.map((b, i) => b.t === 'fig'
          ? (b.x === 'inputs' ? <InputsFigure key={i} f={figures.inputs} /> : b.x === 'revisions' ? <RevisionsFigure key={i} f={figures.revisions} /> : <ValidationFigure key={i} f={figures.validation} />)
          : b.t === 'title'
          ? <h1 key={i} className="text-balance mb-6" style={{ fontFamily: SERIF, fontSize: 'clamp(1.9rem, 4vw, 2.6rem)', lineHeight: 1.15 }}>{b.x}</h1>
          : b.t === 'h'
            ? <h2 key={i} className="mt-8 mb-2" style={{ fontFamily: SERIF, fontSize: '1.45rem' }}>{b.x}</h2>
            : <p key={i} className="text-[16.5px] mb-4" style={{ lineHeight: 1.65 }}>{b.x}</p>)}
        <p className="text-[16px] mt-8"><a href="/assets/papers/isml_peru.pdf" target="_blank" rel="noopener" className="font-semibold underline underline-offset-4" style={{ color: '#A9432B' }}>Leer el paper con el modelo, las tablas y los resultados (PDF, en inglés)</a></p>
        <p className="text-[14px] mt-6" style={{ color: SOFT }}>
          <Link href="/estadisticas/mercado-laboral" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>Volver al indicador</Link>
        </p>
      </article>
    </div>
  );
}
