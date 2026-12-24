'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';

const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DFD6';
const SERIF = 'var(--font-serif, Georgia, serif)';

export default function SobreQhawarinaPage() {
  const en = useLocale() === 'en';
  const P = ({ children }: { children: React.ReactNode }) => (
    <p className="mb-5" style={{ fontSize: '1.125rem', lineHeight: 1.65, color: '#3A3D4A' }}>{children}</p>
  );
  const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <Link href={href} className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>{children}</Link>
  );

  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <article className="max-w-[720px] mx-auto px-6 pt-12 pb-16">
        <h1 className="mb-8" style={{ fontFamily: SERIF, fontSize: 'clamp(2.2rem, 5vw, 3rem)', lineHeight: 1.1 }}>
          {en ? 'About Qhawarina' : 'Sobre Qhawarina'}
        </h1>

        <P>
          {en
            ? 'Qhawarina started in 2026 to answer a simple question: what is happening in Peru before the official figures come out?'
            : 'Qhawarina nació en 2026 para responder una pregunta sencilla: ¿qué está pasando en el Perú antes de que salgan las cifras oficiales?'}
        </P>
        <P>
          {en
            ? 'Here you can see how much food costs in Lima’s wholesale markets, how prices change in supermarkets, and how much the economy and prices could grow by the end of each period. You can also follow the temperature of the sea off Peru and dengue in every department.'
            : 'Aquí puedes ver cuánto cuestan los alimentos en los mercados mayoristas de Lima, cómo cambian los precios en los supermercados y cuánto podrían crecer la economía y los precios al cierre de cada periodo. También puedes seguir la temperatura del mar frente al Perú y el dengue en cada departamento.'}
        </P>
        <P>
          {en
            ? 'Qhawarina’s estimates are always kept apart from official figures. Every indicator says where it comes from, when it was last updated and, where it applies, how it was calculated.'
            : 'Las estimaciones de Qhawarina se distinguen siempre de las cifras oficiales. Cada indicador dice de dónde sale, cuándo se actualizó y, cuando corresponde, cómo se calculó.'}
        </P>
        <P>
          {en ? 'The name comes from the Quechua verb qhaway, to look.' : 'El nombre viene del verbo quechua qhaway, mirar.'}
        </P>

        <h2 className="mt-12 mb-4 pt-6" style={{ fontFamily: SERIF, fontSize: '1.75rem', borderTop: `1px solid ${RULE}` }}>
          {en ? 'Who is behind it' : 'Quién está detrás'}
        </h2>
        <P>
          {en
            ? 'I am Carlos César Chávez Padilla, a Peruvian economist from Barranca, and I built Qhawarina.'
            : 'Soy Carlos César Chávez Padilla, economista peruano de Barranca, y construí Qhawarina.'}
        </P>
        <P>
          {en
            ? 'I made this site so that economic information about Peru is easier to find, to understand and to use. It is an independent centre for economic studies: it does not belong to any institution I work or have worked for.'
            : 'Hice esta página para que la información económica del Perú sea más fácil de encontrar, de entender y de usar. Es un centro de estudios económicos independiente: no pertenece a ninguna institución en la que trabajo o he trabajado.'}
        </P>

        <h2 className="mt-12 mb-4 pt-6" style={{ fontFamily: SERIF, fontSize: '1.75rem', borderTop: `1px solid ${RULE}` }}>
          {en ? 'The Observatorio de Datos del Perú' : 'El Observatorio de Datos del Perú'}
        </h2>
        <P>
          {en
            ? 'Qhawarina tells what is happening now. Its sister project, the '
            : 'Qhawarina cuenta lo que está pasando ahora. Su proyecto hermano, el '}
          <a href="https://peruobservatorio.onrender.com/" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>Observatorio de Datos del Perú</a>
          {en
            ? ', shows how the country has changed over two decades: income, poverty, employment, health, education and elections, with more than two hundred charts built from INEI household surveys and censuses. I built both, and the pages on '
            : ', muestra cómo ha cambiado el país en dos décadas: ingresos, pobreza, empleo, salud, educación y elecciones, con más de doscientos gráficos hechos con las encuestas de hogares y los censos del INEI. Construí los dos, y las páginas de '}
          <A href="/estadisticas/hogares">{en ? 'income, poverty and spending' : 'ingresos, pobreza y gasto'}</A>
          {en ? ' and ' : ' y '}
          <A href="/estadisticas/departamentos">{en ? 'Explore your department' : 'Explora tu departamento'}</A>
          {en ? ' use its figures.' : ' usan sus cifras.'}
        </P>

        <h2 className="mt-12 mb-4 pt-6" style={{ fontFamily: SERIF, fontSize: '1.75rem', borderTop: `1px solid ${RULE}` }}>
          {en ? 'Data and methods' : 'Datos y metodología'}
        </h2>
        <P>
          {en ? 'You can ' : 'Puedes '}
          <A href="/datos">{en ? 'download the series' : 'descargar las series'}</A>
          {en ? ', read ' : ', leer '}
          <A href="/metodologia">{en ? 'how each indicator is calculated' : 'cómo se calcula cada indicador'}</A>
          {en ? ' and look at the code on ' : ' y revisar el código en '}
          <a href="https://github.com/cesarchavezp29/qhawarina" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>GitHub</a>.
          {en
            ? ' The figures that come from other sources (INEI, BCRP, MIDAGRI, NOAA, the Ministry of Health, the supermarkets) belong to those sources.'
            : ' Las cifras que vienen de otras fuentes (INEI, BCRP, MIDAGRI, NOAA, el Ministerio de Salud, los supermercados) pertenecen a esas fuentes.'}
        </P>

        <h2 className="mt-12 mb-4 pt-6" style={{ fontFamily: SERIF, fontSize: '1.75rem', borderTop: `1px solid ${RULE}` }}>
          {en ? 'Contact' : 'Contacto'}
        </h2>
        <P>
          {en
            ? 'If you find an error, have a question or want to suggest an indicator, write to me at '
            : 'Si encuentras un error, tienes una pregunta o quieres sugerir un indicador, escríbeme a '}
          <a href="mailto:cchavezp@qhawarina.pe" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>cchavezp@qhawarina.pe</a>.
        </P>
        <p className="text-[14px] mt-10" style={{ color: SOFT }}>
          {en ? 'Qhawarina is also on ' : 'Qhawarina también está en '}
          <a href="https://x.com/qhawarinape" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">X</a>
          {en ? ' and ' : ' y '}
          <a href="https://www.instagram.com/qhawarinape/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Instagram</a>
          {en ? ' as @qhawarinape, on ' : ' como @qhawarinape, en '}
          <a href="https://www.tiktok.com/@qhawarina" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">TikTok</a>
          {en ? ' as @qhawarina, and on ' : ' como @qhawarina, y en '}
          <a href="https://www.facebook.com/profile.php?id=61597679744093" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Facebook</a>.
        </p>
      </article>
    </div>
  );
}
