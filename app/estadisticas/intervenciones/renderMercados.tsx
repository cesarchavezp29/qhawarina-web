import { getLocale } from 'next-intl/server';
// Built every night by scripts/export_web_data.py in the data repository from the BCRP daily series.
import data from '../../../public/assets/data/fx_interventions.json';
// Built every night by scripts/export_markets_extended.py: SBS zero-coupon curves and BCRP expectations surveys.
import ext from '../../../public/assets/data/markets_extended.json';
import MercadosView, { type View } from './MercadosView';

type Rec = [string, number][];
const DAILY = ['interbank_rate', 'sbs_soles_2y', 'sbs_breakeven_2y', 'sbs_breakeven_5y', 'spread_peru_10y'];
const MONTHLY = ['exp_inflation_12m', 'exp_gdp_12m', 'exp_fx_12m'];

export async function renderMercados(view: View) {
  const en = (await getLocale()) === 'en';
  const s = (ext as any).series as Record<string, Rec>;
  const meta = (ext as any).meta as Record<string, { last_date: string }>;
  // Only the series the page draws, the daily ones over the last three years (the longest chart span is two years).
  const cut = `${new Date().getFullYear() - 3}-01-01`;
  const extra: Record<string, { d: string; v: number }[]> = {};
  for (const k of DAILY) extra[k] = (s[k] ?? []).filter(([d]) => d >= cut).map(([d, v]) => ({ d, v }));
  for (const k of MONTHLY) extra[k] = (s[k] ?? []).map(([d, v]) => ({ d, v }));
  const last: Record<string, string> = {};
  for (const k of [...DAILY, ...MONTHLY]) last[k] = meta[k]?.last_date ?? '';
  return <MercadosView data={data as any} extra={extra} last={last} en={en} view={view} />;
}
