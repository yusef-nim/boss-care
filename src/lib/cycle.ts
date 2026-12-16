export type Log = { id: number; start: string; end?: string; flow: string; symptoms: string[]; note?: string };
export type Daily = { date: string; mood?: string; symptoms: string[]; water: number; note?: string };

export const MOODS = [
  { k: "great", e: "😄", l: "Great" },
  { k: "good", e: "🙂", l: "Good" },
  { k: "okay", e: "😐", l: "Okay" },
  { k: "low", e: "😔", l: "Low" },
  { k: "rough", e: "😣", l: "Rough" },
];
export const SYMPTOMS = ["Cramps", "Fatigue", "Headache", "Bloating", "Mood swings", "Tender breasts", "Acne", "Nausea", "Backache", "Cravings", "Spotting"];

const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => new Date(s + "T12:00:00");
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const todayIso = () => iso(new Date());
export const diffDays = (a: string, b: string) => Math.round((parse(a).getTime() - parse(b).getTime()) / 864e5);
export const formatDate = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
const mean = (a: number[]) => a.reduce((s, n) => s + n, 0) / a.length;

export type Stats = {
  sorted: Log[];            // oldest first
  recent: { len: number; start: string }[]; // last 6 cycle lengths
  lens: number[];
  avgCycle: number;
  avgPeriod: number;
  spread: number | null;    // max - min cycle length
  sd: number | null;
  consistency: number | null; // 0-100, needs 3+ cycles
};

export function getStats(logs: Log[]): Stats {
  const sorted = [...logs].sort((a, b) => a.start.localeCompare(b.start));
  const pairs: { len: number; start: string }[] = [];
  sorted.forEach((l, i) => {
    if (i === 0) return;
    const len = diffDays(l.start, sorted[i - 1].start);
    if (len >= 15 && len <= 60) pairs.push({ len, start: l.start }); // ignore spotting / long gaps
  });
  const recent = pairs.slice(-6);
  const lens = recent.map(p => p.len);
  const avgCycle = lens.length ? Math.round(mean(lens)) : 28;
  const periodLens = sorted.map(l => diffDays(l.end || l.start, l.start) + 1).filter(n => n >= 1 && n <= 14);
  const avgPeriod = periodLens.length ? Math.round(mean(periodLens)) : 5;
  const sd = lens.length > 1 ? Math.sqrt(mean(lens.map(n => (n - mean(lens)) ** 2))) : null;
  const spread = lens.length > 1 ? Math.max(...lens) - Math.min(...lens) : null;
  const consistency = lens.length >= 3 && sd !== null ? Math.max(0, Math.min(100, Math.round(100 - sd * 10))) : null;
  return { sorted, recent, lens, avgCycle, avgPeriod, spread, sd, consistency };
}

export type Prediction = { next: Date; ovulation: Date; fertileStart: Date; fertileEnd: Date; daysUntil: number; cycleDay: number };

export function predict(stats: Stats): Prediction | null {
  const latest = stats.sorted[stats.sorted.length - 1];
  if (!latest) return null;
  const next = addDays(parse(latest.start), stats.avgCycle);
  const ovulation = addDays(next, -14);
  return {
    next, ovulation,
    fertileStart: addDays(ovulation, -5), fertileEnd: addDays(ovulation, 1),
    daysUntil: diffDays(iso(next), todayIso()),
    cycleDay: Math.max(1, diffDays(todayIso(), latest.start) + 1),
  };
}

// Predicted dates for the next few cycles, used to colour the calendar.
export function futureMarks(stats: Stats, count = 3) {
  const periodDays = new Set<string>(), first = new Set<string>(), fertile = new Set<string>(), ovulation = new Set<string>();
  const latest = stats.sorted[stats.sorted.length - 1];
  if (latest) for (let k = 1; k <= count; k++) {
    const start = addDays(parse(latest.start), stats.avgCycle * k);
    first.add(iso(start));
    for (let d = 0; d < stats.avgPeriod; d++) periodDays.add(iso(addDays(start, d)));
    const ov = addDays(start, -14);
    ovulation.add(iso(ov));
    for (let d = -5; d <= 1; d++) fertile.add(iso(addDays(ov, d)));
  }
  return { periodDays, first, fertile, ovulation };
}

export type PhaseKey = "menstrual" | "follicular" | "fertile" | "ovulation" | "luteal" | "late";
export function getPhase(cycleDay: number, avg: number, periodLen: number, fertility = true): { key: PhaseKey; title: string; text: string } {
  const ov = avg - 14;
  if (cycleDay > avg) return { key: "late", title: "Period may be late", text: "Timing shifts with stress, travel and routine. Log your period when it starts." };
  if (cycleDay <= periodLen) return { key: "menstrual", title: "Menstrual phase", text: "Your period is here. Rest, warmth and iron-rich foods can help you feel better." };
  const inWindow = cycleDay >= ov - 5 && cycleDay <= ov + 1;
  if (!fertility && inWindow) return cycleDay <= ov
    ? { key: "follicular", title: "Follicular phase", text: "Energy may start to rise. A good time for fresh starts and movement." }
    : { key: "luteal", title: "Luteal phase", text: "You may feel more tired or sensitive as your period approaches. Go gently." };
  if (cycleDay === ov) return { key: "ovulation", title: "Estimated ovulation", text: "Ovulation is likely around now. Many people feel more energetic and social." };
  if (cycleDay >= ov - 5 && cycleDay <= ov + 1) return { key: "fertile", title: "Fertile window", text: "Chances of pregnancy are higher in these days. These are estimates, not contraception." };
  if (cycleDay < ov - 5) return { key: "follicular", title: "Follicular phase", text: "Energy may start to rise. A good time for fresh starts and movement." };
  return { key: "luteal", title: "Luteal phase", text: "You may feel more tired or sensitive as your period approaches. Go gently." };
}

export function forecastLabel(pred: Prediction | null) {
  if (!pred) return "";
  const d = pred.daysUntil;
  if (d > 1) return `in ${d} days`;
  if (d === 1) return "tomorrow";
  if (d === 0) return "today";
  if (d >= -14) return `${-d} day${d === -1 ? "" : "s"} late`;
  return "update your log";
}

export function confidence(stats: Stats) {
  if (stats.lens.length >= 3 && (stats.sd ?? 99) <= 3) return "High confidence";
  if (stats.lens.length >= 1) return "Medium confidence";
  return "Based on a 28-day cycle";
}

export function topSymptoms(logs: Log[], daily: Daily[]) {
  const counts = new Map<string, number>();
  const add = (s: string) => counts.set(s, (counts.get(s) || 0) + 1);
  logs.forEach(l => l.symptoms.forEach(add));
  daily.forEach(d => d.symptoms.forEach(add));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

// Backup file validation
const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
export function sanitizeBackup(raw: unknown): { logs: Log[]; daily: Daily[] } {
  const j = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const strs = (a: unknown) => (Array.isArray(a) ? a.filter((s): s is string => typeof s === "string").slice(0, 20) : []);
  const logs: Log[] = (Array.isArray(j.logs) ? j.logs : []).filter((l: any) => l && isDate(l.start)).map((l: any, i: number) => ({
    id: Number(l.id) || Date.now() + i, start: l.start, end: isDate(l.end) ? l.end : undefined,
    flow: ["Light", "Medium", "Heavy"].includes(l.flow) ? l.flow : "Medium", symptoms: strs(l.symptoms),
    note: typeof l.note === "string" ? l.note.slice(0, 1000) : undefined,
  }));
  const daily: Daily[] = (Array.isArray(j.daily) ? j.daily : []).filter((d: any) => d && isDate(d.date)).map((d: any) => ({
    date: d.date, mood: MOODS.some(m => m.k === d.mood) ? d.mood : undefined, symptoms: strs(d.symptoms),
    water: Math.max(0, Math.min(12, Math.round(Number(d.water) || 0))), note: typeof d.note === "string" ? d.note.slice(0, 1000) : undefined,
  }));
  return { logs: logs.sort((a, b) => b.start.localeCompare(a.start)), daily };
}
