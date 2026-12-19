'use client';

/* Rainfall by department, split out of the El Niño page (organization spec, Clima y salud). */
import Link from 'next/link';
import { useLocale } from 'next-intl';
import LluviasSection from '../el-nino/LluviasSection';
import SeaLoop from '../../components/home/SeaLoop';
import RainIntro from './RainIntro';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', LINK = '#A9432B';
const SERIF = 'var(--font-serif, Georgia, serif)';

export default function LluviasPage() {
  const en = useLocale() === 'en';
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <RainIntro />
      <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-16">
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Climate and health' : 'Clima y salud'}</p>
        <h1 className="text-balance mb-2" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'Rainfall by department' : 'Lluvias por departamentos'}
        </h1>
        <p className="text-[17px] max-w-3xl mb-8" style={{ color: '#3A3D4A', lineHeight: 1.55 }}>
          {en ? 'Monthly rainfall against the historical average.' : 'Precipitaciones mensuales frente al promedio histórico.'}
        </p>
        <div className="max-w-3xl mb-10">
          <p className="text-[13px] tracking-[0.1em] uppercase font-bold mb-2" style={{ color: TERRA, fontFamily: SERIF }}>{en ? 'The last year, week by week' : 'El último año, semana a semana'}</p>
          <SeaLoop en={en} />
        </div>
        <LluviasSection en={en} />
        <p className="text-[14px] mt-8" style={{ color: SOFT }}>
          {en ? 'Source: CHIRPS (satellite and rain gauges). ' : 'Fuente: CHIRPS (satélite y pluviómetros). '}
          <Link href="/estadisticas/el-nino" className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'El Niño: sea temperature' : 'Fenómeno El Niño: temperatura del mar'}</Link>{' · '}
          <a href="/assets/data/rainfall_departments.json" download className="font-semibold underline underline-offset-4" style={{ color: LINK }}>{en ? 'Download the data' : 'Descargar los datos'}</a>
        </p>
      </div>
    </div>
  );
}
