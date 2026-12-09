const LOCALE = 'nb-NO';

export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h >= 5 && h < 10) return 'God morgen';
  if (h >= 10 && h < 17) return 'God dag';
  if (h >= 17 && h < 23) return 'God kveld';
  return 'God natt';
}

export function longDate(date = new Date()): string {
  const s = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function clock(ts: number): string {
  return new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' }).format(ts);
}

export function grams(n: number): string {
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 }).format(Math.round(n));
}

const nf = (decimals: number) => new Intl.NumberFormat(LOCALE, { maximumFractionDigits: decimals, minimumFractionDigits: 0 });

/** Tall med norsk desimalkomma og mellomrom som tusenskille (smalt mellomrom erstattes med vanlig). */
export function num(n: number, decimals = 0): string {
  return nf(decimals).format(n).replace(/ | /g, ' ');
}

/** Gram: hele gram fra 20 g, ellers én desimal. */
export function g(n: number): string {
  return n >= 20 ? num(Math.round(n)) : num(Math.round(n * 10) / 10, 1);
}

export function pct(n: number, decimals = 1): string {
  return `${num(n, decimals)} %`;
}

export function ratioText(r: [number, number, number]): string {
  return r.join(':');
}

export function weekdayClock(ts: number, now = Date.now()): string {
  const d = new Date(ts);
  const today = new Date(now);
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(today)) / 86_400_000);
  const c = clock(ts);
  if (diff === 0) return `i dag ${c}`;
  if (diff === 1) return `i morgen ${c}`;
  if (diff === -1) return `i går ${c}`;
  const wd = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' }).format(d);
  return `${wd} ${c}`;
}

/** «om 2 t 15 min» / «for 3 t siden». */
export function relative(ms: number): string {
  const abs = Math.abs(ms);
  const mins = Math.round(abs / 60_000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const d = Math.floor(h / 24);
  const body = d >= 2 ? `${d} døgn` : h === 0 ? `${m} min` : m === 0 || h >= 10 ? `${h} t` : `${h} t ${m} min`;
  return ms >= 0 ? `om ${body}` : `for ${body} siden`;
}
