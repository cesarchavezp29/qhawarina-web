'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { motion, MotionConfig } from 'framer-motion';
import PageSkeleton from '../../../components/PageSkeleton';

interface Day {
  date: string;
  month: string;
  nowcast: number;
  official: number | null;
  vintage: 'live' | 'backfill';
  model?: string;
}

interface PriceRow { name: string; unit: string; source: string; price: number; price_date: string; change_pct: number }

interface Tracker {
  metadata: { generated_at: string };
  daily: Day[];
  latest: {
    date: string; month: string; nowcast: number; vintage?: string; model?: string;
    contributions: Record<string, number>;
    contributions_all?: Record<string, number>;
    class_names?: Record<string, string>;
    change_since_previous_day?: { total: number; drivers: { code: string; change: number }[] };
    implied_12m?: number;
    last_official?: { month: string; value: number };
    prices?: PriceRow[];
  };
}

const INK = '#2D3142';
const TERRA = '#C65D3E';
const TEAL = '#2A9D8F';
const TEAL_TEXT = '#1F776C';
const RULE = '#E8E4DF';
const MUTED = '#6B665D';
const PAPER = '#FFFCF7';
const SERIF = 'var(--font-serif, Georgia, serif)';
const MONO = 'var(--font-mono, ui-monospace, monospace)';
const EASE = [0.22, 1, 0.36, 1] as const;

const CLASS_NAMES: Record<string, [string, string]> = {
  '01.1.1': ['Pan y cereales', 'Bread and cereals'],
  '01.1.2': ['Carne y pollo', 'Meat and poultry'],
  '01.1.3': ['Pescados y mariscos', 'Fish and seafood'],
  '01.1.4': ['Leche, queso y huevos', 'Milk, cheese and eggs'],
  '01.1.6': ['Frutas', 'Fruit'],
  '01.1.7': ['Hortalizas y tubérculos', 'Vegetables and tubers'],
  '04.1.1': ['Alquileres', 'Rents'],
  '04.5.1': ['Electricidad', 'Electricity'],
  '04.5.2': ['Gas', 'Gas'],
  '07.2.2': ['Combustibles', 'Vehicle fuels'],
  '07.3.2': ['Pasajes terrestres', 'Road fares'],
  '07.3.3': ['Pasajes aéreos', 'Air fares'],
  '08.3': ['Telefonía e internet', 'Phone and internet'],
  '11.1.1': ['Restaurantes', 'Restaurants'],
  other: ['Otros productos y servicios', 'Other goods and services'],
};

function Section({ n, title, sub, children }: { n: string; title: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.3, ease: EASE }} className="mb-10"
    >
      <div className="flex items-baseline gap-3 mb-1">
        <span className="text-xs font-semibold" style={{ color: TERRA, fontFamily: MONO }}>{n}</span>
        <h2 className="text-2xl text-balance" style={{ fontFamily: SERIF, color: INK }}>{title}</h2>
      </div>
      {sub && <p className="text-sm mb-4 ml-8" style={{ color: MUTED }}>{sub}</p>}
      {children}
    </motion.section>
  );
}

/* ── How the estimate has moved: every day, told apart by what it is ───────── */
function EstimatePath({ rows, fmt, isEn }: { rows: Day[]; fmt: (v: number) => string; isEn: boolean }) {
  const W = 760, H = 250, L = 46, R = 74, T = 26, B = 30;
  const [hover, setHover] = useState<number | null>(null);
  const pts = rows.map(r => ({ d: Number(r.date.slice(8)), v: r.nowcast, live: r.vintage === 'live', fallback: r.model === 'random_walk' }));
  const first = pts[0].d, last = pts[pts.length - 1];
  const span = Math.max(last.d - first, 6);
  const vals = pts.map(p => p.v);
  const lo = Math.floor((Math.min(...vals) - 0.04) * 10) / 10;
  const hi = Math.ceil((Math.max(...vals) + 0.04) * 10) / 10;
  const x = (d: number) => L + ((d - first) / span) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const step = (hi - lo) > 0.45 ? 0.2 : 0.1;
  const ticks: number[] = [];
  for (let t = lo; t <= hi + 1e-9; t += step) ticks.push(Math.round(t * 10) / 10);
  // one segment per pair of days: solid when both ends were published live, dashed otherwise
  const segs = pts.slice(1).map((p, i) => ({ a: pts[i], b: p, live: pts[i].live && p.live }));
  const active = hover != null ? pts.find(p => p.d === hover) ?? null : null;
  const pick = (clientX: number, el: SVGSVGElement) => {
    const box = el.getBoundingClientRect();
    const px = ((clientX - box.left) / box.width) * W;
    setHover(Math.max(first, Math.min(last.d, Math.round(first + ((px - L) / (W - L - R)) * span))));
  };
  const earlyEnd = Math.min(4, last.d);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none touch-pan-y" role="img" tabIndex={0}
        aria-label={isEn ? 'Estimate of the monthly change by date of calculation' : 'Estimación de la variación mensual según la fecha de cálculo'}
        onMouseLeave={() => setHover(null)} onMouseMove={e => pick(e.clientX, e.currentTarget)}
        onTouchStart={e => pick(e.touches[0].clientX, e.currentTarget)} onTouchMove={e => pick(e.touches[0].clientX, e.currentTarget)}
        onKeyDown={e => {
          if (e.key === 'ArrowRight') setHover(h => Math.min(last.d, (h ?? last.d - 1) + 1));
          if (e.key === 'ArrowLeft') setHover(h => Math.max(first, (h ?? last.d) - 1));
        }}>
        {first <= 4 && (
          <g>
            <rect x={x(first) - 10} y={T - 8} width={x(earlyEnd) - x(first) + 20} height={H - T - B + 8} fill="#EFEAE2" rx="6" />
            <text x={x(first) - 4} y={T + 6} fontSize="10.5" fill="#6B665D">{isEn ? 'Limited early information' : 'Información inicial limitada'}</text>
          </g>
        )}
        {ticks.map(t => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#DDD7CD" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11.5" fill="#6B665D">{fmt(t).replace('+', '')}</text>
          </g>
        ))}
        {pts.filter(p => p.d === first || p.d === last.d || p.d % 5 === 0).map(p => (
          <text key={p.d} x={x(p.d)} y={H - 8} textAnchor="middle" fontSize="11.5" fill="#6B665D">{p.d}</text>
        ))}
        {segs.map((sg, i) => (
          <line key={i} x1={x(sg.a.d)} y1={y(sg.a.v)} x2={x(sg.b.d)} y2={y(sg.b.v)} stroke={TERRA} strokeWidth="2.5"
            strokeLinecap="round" strokeDasharray={sg.live ? undefined : '5 5'} />
        ))}
        {pts.map(p => (
          <circle key={p.d} cx={x(p.d)} cy={y(p.v)} r={p.live ? 5.5 : 4} fill={p.live ? TERRA : PAPER} stroke={p.fallback ? INK : TERRA} strokeWidth="2" />
        ))}
        {!active && <text x={x(last.d) + 12} y={y(last.v) + 4} fontSize="13.5" fill={TERRA} fontWeight="700">{fmt(last.v).replace('+', '')}</text>}
        {active && <line x1={x(active.d)} x2={x(active.d)} y1={T} y2={H - B} stroke={INK} opacity="0.3" pointerEvents="none" />}
      </svg>
      {active && (
        <div className="absolute pointer-events-none rounded-lg px-3 py-2 text-xs shadow-md"
          style={{ left: `${(x(active.d) / W) * 100}%`, top: `${(y(active.v) / H) * 100}%`,
            transform: `translate(${x(active.d) > W * 0.6 ? '-110%' : '12px'}, -120%)`, background: PAPER, border: `1px solid ${RULE}`, color: INK }}>
          <div style={{ color: '#6B665D' }}>
            {isEn ? `Day ${active.d}` : `Día ${active.d}`} · {active.fallback ? (isEn ? 'backup model' : 'modelo de respaldo') : active.live ? (isEn ? 'published that day' : 'publicada ese día') : (isEn ? 'rebuilt later' : 'reconstruida después')}
          </div>
          <div className="text-base font-bold" style={{ color: TERRA }}>{fmt(active.v).replace('+', '')}</div>
        </div>
      )}
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs mt-2 ml-11" style={{ color: '#6B665D' }}>
        <span className="inline-flex items-center gap-1.5">
          <svg width="26" height="10"><line x1="1" y1="5" x2="25" y2="5" stroke={TERRA} strokeWidth="2.5" /><circle cx="13" cy="5" r="4" fill={TERRA} /></svg>
          {isEn ? 'Published that day' : 'Publicada ese día'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="26" height="10"><line x1="1" y1="5" x2="25" y2="5" stroke={TERRA} strokeWidth="2.5" strokeDasharray="4 4" /><circle cx="13" cy="5" r="3.5" fill={PAPER} stroke={TERRA} strokeWidth="2" /></svg>
          {isEn ? 'Rebuilt later with that day\'s prices' : 'Reconstruida después con los precios de ese día'}
        </span>
      </div>
    </div>
  );
}

/* ── Track record: one row per month, our closing estimate against INEI ─────── */
function TrackRecord({ months, fmt, monthLabel }: { months: { month: string; est: number; official: number }[]; fmt: (v: number) => string; monthLabel: (m: string) => string }) {
  const rows = [...months].reverse();                       // latest month first
  const W = 760, ROW = 34, L = 96, R = 96, T = 26, B = 8;
  const H = T + rows.length * ROW + B;
  const vals = rows.flatMap(m => [m.est, m.official]);
  const lo = Math.min(0, Math.floor(Math.min(...vals) * 2) / 2), hi = Math.ceil((Math.max(...vals) + 0.05) * 2) / 2;
  const x = (v: number) => L + ((v - lo) / (hi - lo)) * (W - L - R);
  const ticks: number[] = [];
  for (let t = lo; t <= hi + 1e-9; t += 0.5) ticks.push(Math.round(t * 10) / 10);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img">
      {ticks.map(t => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={T - 6} y2={H - B} stroke={t === 0 ? INK : '#DDD7CD'} strokeOpacity={t === 0 ? 0.5 : 1} />
          <text x={x(t)} y={T - 12} textAnchor="middle" fontSize="11.5" fill="#6B665D">{fmt(t).replace('+', '')}</text>
        </g>
      ))}
      {rows.map((m, i) => {
        const cy = T + i * ROW + ROW / 2;
        const left = Math.min(m.est, m.official), right = Math.max(m.est, m.official);
        const estLeft = m.est <= m.official;
        return (
          <g key={m.month}>
            <text x={L - 14} y={cy + 4} textAnchor="end" fontSize="12.5" fill={INK}>{monthLabel(m.month)}</text>
            <line x1={x(left)} x2={x(right)} y1={cy} y2={cy} stroke={INK} strokeWidth="3" opacity="0.22" strokeLinecap="round" />
            <circle cx={x(m.official)} cy={cy} r="6.5" fill={INK} />
            <circle cx={x(m.est)} cy={cy} r="6.5" fill={TERRA} stroke={PAPER} strokeWidth="2" />
            <text x={x(left) - 11} y={cy + 4} textAnchor="end" fontSize="11.5" fontWeight="700" fill={estLeft ? TERRA : INK}>{fmt(estLeft ? m.est : m.official).replace('+', '')}</text>
            <text x={x(right) + 11} y={cy + 4} fontSize="11.5" fontWeight="700" fill={estLeft ? INK : TERRA}>{fmt(estLeft ? m.official : m.est).replace('+', '')}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function IpcTiempoRealPage() {
  const isEn = useLocale() === 'en';
  const loc = isEn ? 'en-US' : 'es-PE';
  const numLoc = isEn ? 'en-US' : 'es';   // decimal comma in Spanish, as INEI writes it
  const [data, setData] = useState<Tracker | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(`/assets/data/cpi_daily_tracker.json?v=${Date.now()}`)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: Tracker) => { if (!d?.latest || !Array.isArray(d.daily) || !d.daily.length) throw new Error('shape'); setData(d); })
      .catch(() => setFailed(true));
  }, []);

  const nf = useMemo(() => ({
    pct: new Intl.NumberFormat(numLoc, { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' }),
    pct1: new Intl.NumberFormat(numLoc, { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' }),
    plain: new Intl.NumberFormat(numLoc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  }), [numLoc]);
  const pct = (v: number) => `${nf.pct.format(v).replace('-', '−')}%`;
  const pp = (v: number) => nf.pct.format(v).replace('-', '−');
  const level = (v: number) => (v < 0 ? pct(v) : pct(v).replace('+', ''));   // a level carries no plus sign

  const view = useMemo(() => {
    if (!data) return null;
    const byMonth = new Map<string, Day[]>();
    data.daily.forEach(d => { byMonth.set(d.month, [...(byMonth.get(d.month) ?? []), d]); });
    const current = byMonth.get(data.latest.month) ?? [];
    const past = Array.from(byMonth.values())
      .filter(rows => rows[0].official != null)
      .map(rows => ({ month: rows[0].month, est: rows[rows.length - 1].nowcast, official: rows[0].official as number }))
      .sort((a, b) => a.month.localeCompare(b.month));
    const mae = past.length ? past.reduce((s, m) => s + Math.abs(m.est - m.official), 0) / past.length : null;

    const all = data.latest.contributions_all ?? data.latest.contributions;
    const sorted = Object.entries(all).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    const shown = sorted.slice(0, 8);
    const rest = data.latest.nowcast - shown.reduce((s, [, v]) => s + v, 0);
    const bars = [...shown.sort((a, b) => b[1] - a[1]), ['other', rest] as [string, number]];
    return { current, past, mae, bars };
  }, [data]);

  if (failed) return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#FAF8F4' }}>
      <p className="text-red-500 font-medium">{isEn ? 'Error loading data.' : 'Error cargando datos.'}</p>
    </div>
  );
  if (!data || !view) return <PageSkeleton cards={2} />;

  const L = data.latest;
  const monthName = (m: string, opts: Intl.DateTimeFormatOptions = { month: 'long' }) =>
    new Date(`${m}-15T12:00:00`).toLocaleDateString(loc, opts).toLowerCase();
  const className = (code: string) => {
    if (CLASS_NAMES[code]) return CLASS_NAMES[code][isEn ? 1 : 0];
    const raw = (L.class_names?.[code] ?? code).toLowerCase();
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  };
  const asOf = new Date(`${L.date}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
  const updatedAt = data.metadata.generated_at.slice(11, 16);  // written by the pipeline in Lima time
  const ageDays = (Date.now() - new Date(`${L.date}T23:59:59`).getTime()) / 86400000;
  const fresh = ageDays < 1.5;
  const up = L.nowcast >= 0;
  const month = monthName(L.month);

  const top = view.bars.filter(b => b[0] !== 'other')[0];
  const topShare = top && L.nowcast > 0 && top[1] > 0 ? Math.round((top[1] / L.nowcast) * 100) : null;
  const chg = L.change_since_previous_day;
  const chgText = (() => {
    if (!chg) return null;
    if (Math.abs(chg.total) < 0.005) return isEn ? 'The estimate did not change since yesterday.' : 'La estimación no cambió desde ayer.';
    const names = chg.drivers.filter(d => Math.sign(d.change) === Math.sign(chg.total)).slice(0, 2).map(d => className(d.code).toLowerCase());
    const verb = chg.total > 0 ? (isEn ? 'rose' : 'subió') : (isEn ? 'fell' : 'bajó');
    const why = names.length ? (isEn ? `, mainly because of ${names.join(' and ')}` : `, sobre todo por ${names.join(' y ')}`) : '';
    return isEn ? `The estimate ${verb} ${pp(Math.abs(chg.total)).replace('+', '')} pp since yesterday${why}.`
      : `La estimación ${verb} ${pp(Math.abs(chg.total)).replace('+', '')} pp desde ayer${why}.`;
  })();

  const barMax = Math.max(...view.bars.map(b => b[1]), 0.01);
  const barMin = Math.min(...view.bars.map(b => b[1]), 0);
  const zero = (-barMin / (barMax - barMin)) * 100;

  const prices = [...(L.prices ?? [])].sort((a, b) => b.change_pct - a.change_pct);
  const priceMax = Math.max(...prices.map(p => Math.abs(p.change_pct)), 1);
  const firstEst = view.current[0]?.nowcast, drift = firstEst != null ? L.nowcast - firstEst : 0;
  const pathTitle = Math.abs(drift) < 0.03
    ? (isEn ? `The estimate for ${month} has barely moved` : `La estimación de ${month} casi no se ha movido`)
    : drift < 0
      ? (isEn ? `The estimate for ${month} has come down since the start of the month` : `La estimación de ${month} bajó desde el inicio del mes`)
      : (isEn ? `The estimate for ${month} has gone up since the start of the month` : `La estimación de ${month} subió desde el inicio del mes`);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen pb-14" style={{ backgroundColor: '#FAF8F4', color: INK }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">

          <nav className="text-sm mb-8" style={{ color: MUTED }}>
            <Link href="/estadisticas" className="hover:underline">{isEn ? 'Statistics' : 'Estadísticas'}</Link>
            {' / '}
            <Link href="/estadisticas/inflacion" className="hover:underline">{isEn ? 'Inflation' : 'Inflación'}</Link>
          </nav>

          {/* The news */}
          <motion.header initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="mb-10">
            <div className="flex items-center gap-2 mb-4">
              {fresh && (
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60" style={{ background: TERRA }} />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5" style={{ background: TERRA }} />
                </span>
              )}
              <span className="text-xs tracking-[0.18em] uppercase font-semibold" style={{ color: TERRA, fontFamily: MONO }}>
                {isEn ? 'Qhawarina · Inflation in Lima' : 'Qhawarina · Inflación en Lima'}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl mb-2 text-balance" style={{ fontFamily: SERIF }}>
              {isEn ? `How much will prices ${up ? 'rise' : 'fall'} in ${month}?` : `¿Cuánto ${up ? 'subirán' : 'bajarán'} los precios en ${month}?`}
            </h1>
            <div className="leading-none my-3" style={{ fontFamily: SERIF, fontSize: 'clamp(4.5rem, 14vw, 8rem)', color: TERRA, letterSpacing: '-0.02em' }}>
              {level(L.nowcast)}
            </div>
            <p className="text-base" style={{ color: '#4A4E5C' }}>
              {isEn ? `Estimate of the monthly inflation as of ${asOf}.` : `Estimación de la inflación mensual al ${asOf}.`}{' '}
              <span style={{ color: MUTED }}>{isEn ? 'Preliminary figure by Qhawarina, not an official INEI figure.' : 'Cifra preliminar de Qhawarina, no es una cifra oficial del INEI.'}</span>
            </p>
            {L.model === 'random_walk' && (
              <p className="text-sm mt-2 font-semibold" style={{ color: '#8A6218' }}>
                {isEn ? 'Today the daily sources were not available: the figure repeats the last official change.' : 'Hoy no hubo fuentes diarias disponibles: la cifra repite la última variación oficial.'}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px mt-6 rounded-2xl overflow-hidden" style={{ background: RULE, border: `1px solid ${RULE}` }}>
              {[
                L.last_official && { k: isEn ? `Official inflation, ${monthName(L.last_official.month)}` : `Inflación oficial de ${monthName(L.last_official.month)}`, v: level(L.last_official.value), c: INK },
                L.implied_12m != null && { k: isEn ? 'Implied inflation, last 12 months' : 'Inflación estimada de los últimos 12 meses', v: `${nf.plain.format(L.implied_12m)}%`, c: INK },
                chg && { k: isEn ? 'Change in our estimate since yesterday' : 'Cambio de nuestra estimación desde ayer', v: Math.abs(chg.total) < 0.005 ? (isEn ? 'no change' : 'sin cambio') : `${pp(chg.total)} pp`, c: Math.abs(chg.total) < 0.005 ? INK : chg.total > 0 ? TERRA : TEAL_TEXT },
              ].filter(Boolean).map((s: any) => (
                <div key={s.k} className="px-5 py-4" style={{ background: PAPER }}>
                  <div className="text-[11px] uppercase tracking-wide mb-1" style={{ color: MUTED }}>{s.k}</div>
                  <div className="text-xl font-bold" style={{ color: s.c }}>{s.v}</div>
                </div>
              ))}
            </div>
            <p className="text-lg mt-5 max-w-2xl text-balance" style={{ fontFamily: SERIF }}>
              {topShare != null && top && (isEn
                ? `${className(top[0])} account for about ${topShare}% of the rise expected this month. `
                : `${className(top[0])} explican cerca del ${topShare}% del aumento estimado para este mes. `)}
              {chgText}
            </p>
          </motion.header>

          <Section n="01" title={top && top[1] > 0
              ? (isEn ? `${className(top[0])} lead the price rise of ${month}` : `${className(top[0])} lideran el aumento de precios de ${month}`)
              : (isEn ? `Why prices are ${up ? 'rising' : 'falling'}` : `¿Por qué ${up ? 'suben' : 'bajan'} los precios?`)}
            sub={isEn ? 'Contribution of each group to the monthly inflation, in percentage points.' : 'Aporte de cada rubro a la inflación del mes, en puntos porcentuales.'}>
            <div className="rounded-3xl p-5 sm:p-7" style={{ background: PAPER, border: `1px solid ${RULE}` }}>
              {view.bars.map(([code, v], i) => (
                <div key={code} className="grid grid-cols-1 sm:grid-cols-[13rem,1fr,3.5rem] items-center gap-x-3 gap-y-1 py-1.5">
                  <span className="text-sm" style={{ color: code === 'other' ? MUTED : INK }}>{className(code)}</span>
                  <div className="relative h-7 order-3 sm:order-none">
                    <div className="absolute -inset-y-1.5 w-px" style={{ left: `${zero}%`, background: INK, opacity: 0.6 }} />
                    <motion.div className="absolute inset-y-1 rounded"
                      style={{ background: code === 'other' ? '#B8B2A7' : v >= 0 ? TERRA : TEAL, ...(v >= 0 ? { left: `${zero}%` } : { right: `${100 - zero}%` }) }}
                      initial={{ width: 0 }} whileInView={{ width: `${(Math.abs(v) / (barMax - barMin)) * 100}%` }} viewport={{ once: true }}
                      transition={{ delay: 0.02 * i, duration: 0.35, ease: EASE }} />
                  </div>
                  <span className="text-sm font-bold sm:text-right tabular-nums" style={{ color: code === 'other' ? MUTED : v >= 0 ? TERRA : TEAL_TEXT }}>{pp(v)}</span>
                </div>
              ))}
              <div className="flex justify-between items-baseline mt-3 pt-3" style={{ borderTop: `1px solid ${RULE}` }}>
                <span className="text-sm font-semibold">{isEn ? 'Estimated inflation of the month' : 'Inflación estimada del mes'}</span>
                <span className="text-xl font-bold tabular-nums" style={{ color: TERRA }}>{level(L.nowcast)}</span>
              </div>
            </div>
          </Section>

          {prices.length > 0 && (
            <Section n="02" title={isEn ? 'Prices that are moving the most' : 'Los precios que más se mueven'}
              sub={isEn ? `Latest price and change so far in ${month} against the same days of the previous month.` : `Último precio y cambio en lo que va de ${month} frente a los mismos días del mes anterior.`}>
              <div className="rounded-3xl overflow-hidden" style={{ background: PAPER, border: `1px solid ${RULE}` }}>
                {prices.map((p, i) => (
                  <motion.div key={p.name} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.03 * i, duration: 0.35 }}
                    className="grid grid-cols-[1fr,auto,5.5rem] sm:grid-cols-[1fr,7rem,9rem,5.5rem] items-center gap-3 px-5 sm:px-7 py-3"
                    style={{ borderTop: i ? `1px solid ${RULE}` : undefined }}>
                    <div>
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-xs" style={{ color: MUTED }}>{p.unit} · {p.source}</div>
                    </div>
                    <div className="text-right tabular-nums font-semibold">S/ {nf.plain.format(p.price)}</div>
                    <div className="hidden sm:block relative h-2 rounded" style={{ background: '#F0ECE6' }}>
                      <div className="absolute inset-y-0 rounded" style={{ width: `${(Math.abs(p.change_pct) / priceMax) * 100}%`, background: p.change_pct >= 0 ? TERRA : TEAL }} />
                    </div>
                    <div className="text-right tabular-nums font-bold" style={{ color: p.change_pct >= 0 ? TERRA : TEAL_TEXT }}>
                      {nf.pct1.format(p.change_pct).replace('-', '−')}%
                    </div>
                  </motion.div>
                ))}
              </div>
            </Section>
          )}

          {view.current.length > 1 && (
            <Section n="03" title={pathTitle}
              sub={isEn ? 'Each point is the estimate for the whole month, computed that day. It is not the inflation of that day.' : 'Cada punto es la estimación para todo el mes, calculada ese día. No es la inflación de ese día.'}>
              <div className="rounded-3xl p-5 sm:p-7" style={{ background: PAPER, border: `1px solid ${RULE}` }}>
                <EstimatePath rows={view.current} fmt={pct} isEn={isEn} />
              </div>
            </Section>
          )}

          {view.past.length > 0 && (
            <Section n="04" title={isEn ? 'How close did we get to the official figure?' : '¿Qué tan cerca estuvimos del dato oficial?'}
              sub={isEn ? 'Our estimate at the end of each month against the figure INEI published afterwards.' : 'Nuestra estimación al cierre de cada mes frente a la cifra que el INEI publicó después.'}>
              <div className="rounded-3xl p-5 sm:p-7" style={{ background: PAPER, border: `1px solid ${RULE}` }}>
                <div className="flex flex-wrap items-end justify-between gap-4 mb-2">
                  <div className="flex gap-5 text-xs" style={{ color: MUTED }}>
                    <span className="inline-flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: TERRA }} />Qhawarina</span>
                    <span className="inline-flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: INK }} />INEI</span>
                  </div>
                  {view.mae != null && (
                    <div className="text-right">
                      <div className="text-[11px] uppercase tracking-wide" style={{ color: MUTED }}>{isEn ? `Mean absolute error, ${view.past.length} months` : `Error absoluto medio, ${view.past.length} meses`}</div>
                      <div className="text-xl font-bold">{nf.plain.format(view.mae)} pp</div>
                    </div>
                  )}
                </div>
                <TrackRecord months={view.past} fmt={pct} monthLabel={m => monthName(m, { month: 'long' })} />
                <p className="text-xs mt-2" style={{ color: MUTED }}>
                  {isEn
                    ? 'Historical simulation: these estimates were rebuilt afterwards with the prices available each day and were not published on those dates. The record published day by day starts on 10 December 2026.'
                    : 'Simulación histórica: estas estimaciones se reconstruyeron después con los precios disponibles cada día y no se publicaron en esas fechas. El registro publicado día a día empieza el 10 de diciembre de 2026.'}
                </p>
              </div>
            </Section>
          )}

          <Section n="05" title={isEn ? 'How we build the estimate' : 'Cómo se construye nuestra estimación'}>
            <div className="ml-8">
              <p className="leading-relaxed max-w-2xl mb-3" style={{ color: '#4A4E5C' }}>
                {isEn
                  ? 'Every day Qhawarina estimates how much consumer prices in Lima will change during the current month. We use the official INEI weights and add the information of the day: wholesale food markets, chicken and egg prices, fresh fish in supermarkets, fuel and gas cylinder prices registered at Osinergmin, and the electricity tariff in force. For goods and services without daily information we use their latest or seasonal pattern.'
                  : 'Qhawarina estima cada día cuánto cambiarán los precios al consumidor de Lima durante el mes en curso. Usamos las ponderaciones oficiales del INEI y sumamos la información del día: mercados mayoristas de alimentos, precios del pollo y el huevo, pescado fresco en supermercados, combustibles y balón de gas registrados en Osinergmin, y la tarifa eléctrica vigente. Para los productos y servicios sin información diaria usamos su patrón más reciente o el de su temporada.'}
              </p>
              <p className="leading-relaxed max-w-2xl mb-5" style={{ color: '#4A4E5C' }}>
                {isEn
                  ? 'Estimates published in real time are kept unchanged, so they can later be compared with the official figures. Historical reconstructions are identified separately.'
                  : 'Las estimaciones publicadas en tiempo real se conservan sin modificaciones, para poder compararlas después con las cifras oficiales. Las reconstrucciones históricas se identifican por separado.'}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <a href="/assets/data/cpi_daily_tracker.json" download
                  className="text-sm px-4 py-2 rounded-full font-semibold transition-transform hover:-translate-y-0.5"
                  style={{ background: TERRA, color: 'white' }}>
                  {isEn ? 'Download the record of estimates' : 'Descargar el registro de estimaciones'}
                </a>
                <Link href="/estadisticas/inflacion/metodologia" className="text-sm px-4 py-2 rounded-full font-semibold" style={{ border: `1px solid ${RULE}`, color: INK }}>
                  {isEn ? 'Methodology' : 'Metodología'}
                </Link>
                {['INEI', 'MIDAGRI', 'Osinergmin'].map(s => (
                  <span key={s} className="text-xs px-3 py-1.5 rounded-full font-semibold" style={{ background: '#F3EEE6', color: INK, fontFamily: MONO }}>{s}</span>
                ))}
              </div>
              <p className="text-xs mt-4" style={{ color: MUTED }}>
                {isEn ? `Last update: ${asOf}, ${updatedAt} (Lima time).` : `Última actualización: ${asOf}, ${updatedAt} (hora de Lima).`}
              </p>
            </div>
          </Section>
        </div>
      </div>
    </MotionConfig>
  );
}
