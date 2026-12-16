import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactElement } from 'react';
// The Spanish methodological note on poverty, exported as blocks by scripts/build_poverty_note.py from
// docs/poverty/NOTA_METODOLOGICA.md in the data repository.
import note from '../../../public/assets/data/pobreza_note.json';
import { MedicionFigure, MargenFigure, MensualFigure, PronosticoFigure, EncuestaFigure, DistritosFigure } from './NoteFigures';

export const metadata: Metadata = {
  title: 'Nota metodológica de pobreza | Qhawarina',
  description: 'Cómo se mide la pobreza monetaria, cuánto margen de error tiene cada cifra, cómo se estima el año en curso y por distrito, y qué tan bien ha funcionado.',
};

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E';
const SERIF = 'var(--font-serif, Georgia, serif)';

const FIG: Record<string, (f: any) => ReactElement> = {
  medicion: f => <MedicionFigure f={f} />, margen: f => <MargenFigure f={f} />, mensual: f => <MensualFigure f={f} />,
  pronostico: f => <PronosticoFigure f={f} />, encuesta: f => <EncuestaFigure f={f} />, distritos: f => <DistritosFigure f={f} />,
};

export default function NotaPobreza() {
  const { blocks, figures } = note as unknown as { blocks: { t: string; x: string }[]; figures: Record<string, any> };
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <article className="max-w-[760px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}>
          <Link href="/estadisticas/pobreza" className="hover:underline">Pobreza</Link>
        </nav>
        {blocks.map((b, i) => b.t === 'fig'
          ? <div key={i}>{FIG[b.x]?.(figures[b.x])}</div>
          : b.t === 'title'
          ? <h1 key={i} className="text-balance mb-6" style={{ fontFamily: SERIF, fontSize: 'clamp(1.9rem, 4vw, 2.6rem)', lineHeight: 1.15 }}>{b.x}</h1>
          : b.t === 'h'
            ? <h2 key={i} className="mt-8 mb-2" style={{ fontFamily: SERIF, fontSize: '1.45rem' }}>{b.x}</h2>
            : <p key={i} className="text-[16.5px] mb-4" style={{ lineHeight: 1.65 }}>{b.x}</p>)}
        <p className="text-[14px] mt-10" style={{ color: SOFT }}>
          <Link href="/estadisticas/pobreza" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>Volver a pobreza</Link>
        </p>
      </article>
    </div>
  );
}
