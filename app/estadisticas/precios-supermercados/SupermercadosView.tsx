'use client';

import Link from 'next/link';
import { LiveChart } from '../../components/home/HomeLive';
import MultiLineChart from '../../components/MultiLineChart';
import { num } from '../../lib/fmt';

interface Data {
  metadata: { last_day: string; freeze_commit: string; splice_last: string };
  daily: { d: string; usual: number; day: number; offer: number | null }[];
  monthly: { m: string; ours: number; inei: number | null; ours_change: number | null; inei_change: number | null }[];
  by_class: { code: string; es: string; en: string; month: string; change_pct: number }[];
}
const INK = '#2D3142', SOFT = '#5F605B', TERRA = '#C65D3E', RULE = '#E4DFD6';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const MEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MCORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const MSHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso: string, en: boolean) => { const [y, m, d] = iso.split('-').map(Number); return en ? `${MEN[m - 1]} ${d}, ${y}` : `${d} de ${MES[m - 1]} de ${y}`; };
const mon = (ym: string, en: boolean) => { const m = +ym.slice(5, 7); return en ? MEN[m - 1] : MES[m - 1]; };
const sg = (v: number, en: boolean, d = 1) => { const r = Math.round(v * 10 ** d) / 10 ** d; return `${r > 0 ? '+' : r < 0 ? '−' : ''}${num(en, Math.abs(r), d)}%`; };

export default function SupermercadosView({ data, en }: { data: Data; en: boolean }) {
  const D = data.daily, last = D[D.length - 1];
  const M = data.monthly;
  const cur = M[M.length - 1], prevFull = M.filter(x => x.inei_change != null).pop()!;
  const yearAgoTxt = M[0];
  const sinceApril = (last.usual / 100 - 1) * 100;
  const usualPts = D.map(p => ({ d: p.d, v: p.usual }));
  const offers = D.slice(-7).map(p => p.offer).filter((v): v is number => v != null);
  const offer7 = offers.length ? offers.reduce((a, b) => a + b, 0) / offers.length : null;
  const dayPts = D.map(p => ({ d: p.d, v: p.day }));
  const mx = M.map(x => (en ? MSHORT : MCORTO)[+x.m.slice(5, 7) - 1]);
  const cls = [...data.by_class].sort((a, b) => b.change_pct - a.change_pct);
  const maxAbs = Math.max(...cls.map(c => Math.abs(c.change_pct)), 0.5);
  return (
    <div style={{ background: '#FAF8F4', color: INK }}>
      <div className="max-w-[1100px] mx-auto px-6 pt-10 pb-16">
        <nav className="text-sm mb-8" style={{ color: SOFT }}><Link href="/estadisticas" className="hover:underline">{en ? 'Statistics' : 'Estadísticas'}</Link></nav>
        <p className="text-[13px] tracking-[0.14em] uppercase font-bold mb-3" style={{ color: TERRA }}>{en ? 'Prices · Lima' : 'Precios · Lima'}</p>
        <h1 className="text-balance mb-3" style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4.6vw, 3.1rem)', lineHeight: 1.1 }}>
          {en ? 'Prices in online supermarkets' : 'Precios en supermercados en línea'}
        </h1>
        <p className="text-[17px] mb-6 max-w-2xl" style={{ color: '#3A3D4A', lineHeight: 1.5 }}>
          {en ? 'How much the prices of packaged products change in Plaza Vea, Metro and Wong, read every day from their online catalogues: groceries, drinks, cleaning and personal care.'
            : 'Cuánto cambian los precios de los productos envasados en Plaza Vea, Metro y Wong, leídos cada día en sus catálogos en línea: abarrotes, bebidas, limpieza y cuidado personal.'}
        </p>
        <div className="flex flex-wrap items-baseline gap-x-4 mb-1">
          <span style={{ fontFamily: SERIF, fontSize: 'clamp(3.5rem, 10vw, 6rem)', lineHeight: 1 }}>{sg(cur.ours_change ?? 0, en)}</span>
          <span className="text-[17px] max-w-xl" style={{ color: '#3A3D4A' }}>
            {en ? `the usual price in ${mon(cur.m, en)} so far, against the ${mon(M[M.length - 2].m, en)} average.`
              : `el precio habitual en lo que va de ${mon(cur.m, en)}, frente al promedio de ${mon(M[M.length - 2].m, en)}.`}
          </span>
        </div>
        <p className="text-[14px] mb-10" style={{ color: SOFT }}>
          {en ? `Data to ${day(last.d, en)}. Since April 2026: ${sg(sinceApril, en)}.` : `Datos al ${day(last.d, en)}. Desde abril de 2026: ${sg(sinceApril, en)}.`}
        </p>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? 'The usual price, day by day' : 'El precio habitual, día a día'}</h2>
          <p className="text-[15px] mb-4 max-w-3xl" style={{ color: SOFT, lineHeight: 1.55 }}>
            {en ? 'For each product, the usual price is the one it was sold at most often over the last four weeks. A one-day offer does not move it, a new regular price does. Index, April 2026 = 100.'
              : 'Para cada producto, el precio habitual es el que más se repitió en las últimas cuatro semanas. Una oferta de un día no lo mueve, un nuevo precio regular sí. Índice, abril de 2026 = 100.'}
          </p>
          <p className="text-[14px] mb-3 max-w-3xl" style={{ color: SOFT, lineHeight: 1.55 }}>
            {en ? `Up to ${day(data.metadata.splice_last, en)} the line is a reconstruction: the final method applied afterwards to the stored catalogues. From the next day each point is the one produced that day, written in a record that is never recalculated. Only that second stretch is evaluated in 2027.`
              : `Hasta el ${day(data.metadata.splice_last, en)} la línea es una reconstrucción: el método final aplicado después a los catálogos guardados. Desde el día siguiente cada punto es el que se produjo ese día, escrito en un registro que no se vuelve a calcular. Solo ese segundo tramo se evalúa en 2027.`}
          </p>
          <LiveChart id="usual-price" points={usualPts} en={en} dec={2} height={320}
            vLine={D.some(p => p.d > data.metadata.splice_last) ? { d: D.find(p => p.d > data.metadata.splice_last)!.d, label: en ? 'from here, produced each day' : 'desde aquí, producido cada día' } : undefined}
            cite={{ what: en ? 'Usual-price index of packaged products in online supermarkets in Lima (April 2026 = 100)' : 'Índice de precio habitual de productos envasados en supermercados en línea de Lima (abril de 2026 = 100)',
              source: en ? 'Qhawarina, with the online catalogues of Plaza Vea, Metro and Wong' : 'Qhawarina, con los catálogos en línea de Plaza Vea, Metro y Wong' }} />
        </section>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? 'Compared with the INEI consumer price index' : 'Comparado con el índice de precios del INEI'}</h2>
          <p className="text-[15px] mb-4 max-w-3xl" style={{ color: SOFT, lineHeight: 1.55 }}>
            {en ? `Monthly average of the usual price and the INEI index for the same seven groups of products in Lima, with INEI's weights. April 2026 = 100. In ${mon(prevFull.m, en)} the usual price moved ${sg(prevFull.ours_change ?? 0, en, 2)} and INEI ${sg(prevFull.inei_change ?? 0, en, 2)}.`
              : `Promedio del mes del precio habitual y del índice del INEI para los mismos siete grupos de productos en Lima, con los pesos del INEI. Abril de 2026 = 100. En ${mon(prevFull.m, en)} el precio habitual varió ${sg(prevFull.ours_change ?? 0, en, 2)} y el INEI ${sg(prevFull.inei_change ?? 0, en, 2)}.`}
          </p>
          <MultiLineChart id="usual-vs-inei" x={mx} en={en} dec={1} height={300}
            series={[
              { key: 'ours', label: en ? 'Usual price' : 'Precio habitual', color: TERRA, values: M.map(x => x.ours) },
              { key: 'inei', label: 'INEI', color: INK, values: M.map(x => x.inei) },
            ]} />
          <p className="text-[14px] mt-3 max-w-3xl" style={{ color: SOFT, lineHeight: 1.55 }}>
            {en ? `The comparison starts in ${mon(yearAgoTxt.m, en)} 2026, with months computed afterwards. The total looks close to INEI's partly because errors offset each other: only bread and cereals match INEI group by group. Whether the series matches INEI month by month will be judged on January to July 2027, with a rule fixed beforehand.`
              : `La comparación empieza en ${mon(yearAgoTxt.m, en)} de 2026, con meses calculados después. El total se parece al del INEI en parte porque los errores se compensan: grupo por grupo solo pan y cereales coincide. Si la serie coincide con el INEI mes a mes se evaluará con enero a julio de 2027, con una regla fijada antes.`}
          </p>
        </section>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? 'The price of the day' : 'El precio del día'}</h2>
          <p className="text-[15px] mb-4 max-w-3xl" style={{ color: SOFT, lineHeight: 1.55 }}>
            {en ? 'What products actually cost each day, offers included, as a 7-day average and on the same scale. It falls with big promotions (Fiestas Patrias, Black Friday) and goes back to the usual price when they end.'
              : 'Lo que costaron los productos cada día, con ofertas, en promedio de 7 días y en la misma escala. Baja con las grandes promociones (Fiestas Patrias, Black Friday) y vuelve al precio habitual cuando terminan.'}
            {offer7 != null && (en ? ` In the last 7 days, on average ${num(en, offer7, 0)}% of products were on offer, at least 1% below their usual price.`
              : ` En los últimos 7 días, en promedio ${num(en, offer7, 0)}% de los productos estaba en oferta, al menos 1% por debajo de su precio habitual.`)}
          </p>
          <LiveChart id="day-price" points={dayPts} en={en} dec={2} height={280} color="#6E7491"
            cite={{ what: en ? 'Price of the day of packaged products in online supermarkets in Lima, 7-day average (April 2026 = 100)' : 'Precio del día de productos envasados en supermercados en línea de Lima, promedio de 7 días (abril de 2026 = 100)',
              source: en ? 'Qhawarina, with the online catalogues of Plaza Vea, Metro and Wong' : 'Qhawarina, con los catálogos en línea de Plaza Vea, Metro y Wong' }} />
        </section>

        <section className="mb-12">
          <h2 className="mb-1" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? `By group, ${mon(cls[0].month, en)} so far` : `Por grupo, en lo que va de ${mon(cls[0].month, en)}`}</h2>
          <p className="text-[15px] mb-4" style={{ color: SOFT }}>{en ? 'Change of the usual price against the previous month.' : 'Cambio del precio habitual frente al mes anterior.'}</p>
          <div className="max-w-2xl">
            {cls.map(c => (
              <div key={c.code} className="flex items-center gap-3 py-1.5" style={{ borderBottom: `1px solid ${RULE}` }}>
                <span className="w-44 text-[15px] shrink-0">{en ? c.en : c.es}</span>
                <span className="flex-1 relative h-4">
                  <span className="absolute top-0 h-4 rounded-sm" style={{ left: c.change_pct >= 0 ? '50%' : `${50 - (Math.abs(c.change_pct) / maxAbs) * 50}%`, width: `${(Math.abs(c.change_pct) / maxAbs) * 50}%`, background: c.change_pct >= 0 ? TERRA : '#1F776C' }} />
                  <span className="absolute top-[-2px] bottom-[-2px]" style={{ left: '50%', width: 1, background: SOFT, opacity: 0.5 }} />
                </span>
                <span className="w-16 text-right tabular-nums text-[15px]">{sg(c.change_pct, en)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="max-w-3xl">
          <h2 className="mb-2" style={{ fontFamily: SERIF, fontSize: '1.6rem' }}>{en ? 'What this series is and is not' : 'Qué es y qué no es esta serie'}</h2>
          <p className="text-[16px] mb-3" style={{ lineHeight: 1.6 }}>
            {en ? 'It measures prices in three online supermarkets in Lima, not the prices of markets, bodegas or the whole country, and it leaves out fresh food. Its seven groups are about 14% of the INEI basket, and every product weighs the same however much it sells. It is not the official inflation figure: that is published by INEI.'
              : 'Mide precios en tres supermercados en línea de Lima, no los de mercados, bodegas ni de todo el país, y deja fuera los alimentos frescos. Sus siete grupos son cerca de 14% de la canasta del INEI, y cada producto pesa lo mismo, se venda mucho o poco. No es la cifra oficial de inflación: esa la publica el INEI.'}
          </p>
          <p className="text-[16px] mb-3" style={{ lineHeight: 1.6 }}>
            {en ? `The method was fixed on December 18, 2026 (commit ${data.metadata.freeze_commit}) and is not changed while it is being evaluated. If between January and July 2027 it matches INEI month by month better than a simple rule does, it will be compared with INEI saying how much it matched and in which months. If not, it stays as what it is today, prices in online supermarkets, and the INEI line leaves the chart.`
              : `El método quedó fijado el 18 de diciembre de 2026 (commit ${data.metadata.freeze_commit}) y no se cambia mientras se evalúa. Si entre enero y julio de 2027 coincide con el INEI mes a mes mejor que una regla simple, se comparará con el INEI diciendo cuánto coincidió y en qué meses. Si no, queda como lo que es hoy, precios en supermercados en línea, y la línea del INEI sale del gráfico.`}
          </p>
          <p className="text-[15px] mt-6">
            <Link href="/metodologia/precios-supermercados" className="font-semibold underline underline-offset-4" style={{ color: TERRA }}>
              {en ? 'How it is calculated (methods note, in Spanish)' : 'Cómo se calcula'}</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
