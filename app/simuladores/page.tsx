import Link from 'next/link';
import { getLocale } from 'next-intl/server';

const INK = '#2D3142', TERRA = '#C65D3E', RULE = '#E4DED5';
const SERIF = 'var(--font-serif, Georgia, serif)';
const CARDS = [
  { href: '/simuladores/salario-minimo', es: 'Salario mínimo', en: 'Minimum wage', tes: 'Tú decides cuánto sube. Mira cuántos trabajadores ganan cerca de ese monto y en qué departamentos están.', ten: 'You decide how much it rises. See how many workers earn close to that amount and where they are.' },
  { href: '/simuladores/politica-monetaria', es: 'Política monetaria', en: 'Monetary policy', tes: 'Tú diriges el BCRP. Fija la tasa de interés en un momento real y compárala con lo que hizo el Banco.', ten: 'You run the central bank. Set the interest rate at a real moment and compare it with what the Bank did.' },
];

export default async function SimuladoresPage() {
  const en = (await getLocale()) === 'en';
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-20">
        <h1 className="mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>{en ? 'Simulators' : 'Simuladores'}</h1>
        <p className="text-[17px] mb-8" style={{ color: '#3A3D4A' }}>{en ? 'You make the decision and the data answer.' : 'Tú tomas la decisión y los datos responden.'}</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CARDS.map(c => (
            <Link key={c.href} href={c.href} className="block p-8 rounded-2xl transition-transform hover:-translate-y-1" style={{ background: 'white', border: `1px solid ${RULE}` }}>
              <h2 className="mb-3" style={{ fontFamily: SERIF, fontSize: '1.9rem', lineHeight: 1.15 }}>{en ? c.en : c.es}</h2>
              <p className="text-[16px] mb-5" style={{ lineHeight: 1.55 }}>{en ? c.ten : c.tes}</p>
              <span className="text-[16px] font-semibold" style={{ color: TERRA }}>{en ? 'Play' : 'Jugar'} →</span>
            </Link>))}
        </div>
      </div>
    </div>
  );
}
