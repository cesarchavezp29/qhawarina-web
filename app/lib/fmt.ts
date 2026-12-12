/* Numbers as each language writes them: 136,679 and 0.87 in English, 136.679 and 0,87 in Spanish. */
const swap = (s: string) => s.replace(/[.,]/g, c => (c === '.' ? ',' : '.'));

export function num(en: boolean, v: number, dec = 0): string {
  const s = v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return en ? s : swap(s);
}

/** A figure already formatted the English way ("136,679", "+6.4 °C", "S/ 3.476"), shown in the reader's language. */
export function loc(en: boolean, text: string): string {
  return en ? text : text.replace(/\d[\d.,]*\d/g, swap);
}
