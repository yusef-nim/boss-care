import { useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, CalendarDays, ChevronRight, ClipboardList, Download, Droplet, Droplets, Info, Leaf, Pencil, Plus, Sparkles, Thermometer, Trash2, Upload, Zap } from "lucide-react";
import { toast } from "sonner";
import Ring from "../components/Ring";
import { useCountUp } from "../hooks";
import type { ToolKind } from "../components/ToolModal";
import {
  MOODS, confidence, forecastLabel, formatDate, futureMarks, getPhase, iso, parse, todayIso, topSymptoms,
  type Daily, type Log, type Prediction, type Stats,
} from "../lib/cycle";

export type Ctx = {
  logs: Log[];                 // newest first
  daily: Daily[];
  stats: Stats;
  pred: Prediction | null;
  setActive: (s: string) => void;
  openLog: () => void;
  openDay: (date: string) => void;
  patchDaily: (date: string, patch: Partial<Daily>) => void;
  setTool: (t: ToolKind) => void;
  fertility: boolean;          // advanced setting: show fertile window & ovulation
};

const rv = (n: number) => ({ "--d": n } as CSSProperties);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function insight(stats: Stats, pred: Prediction | null, fertility: boolean) {
  if (!pred) return { title: "Start your story", text: "Log your first period and Boss Care will start predicting your next one." };
  const d = pred.daysUntil, today = todayIso();
  if (d < -14) return { title: "Time to update your log", text: "Your last logged period was a while ago. Add your latest period to refresh predictions." };
  if (d < 0) return { title: "Running a little late", text: `Your period is ${plural(-d, "day")} later than predicted. Stress, travel and routine changes can shift timing. Log it when it starts.` };
  if (d <= 3) return { title: "Period coming up", text: d === 0 ? "Your period is expected today. Keep supplies handy." : `Your period is expected in ${plural(d, "day")}. A good moment to pack supplies and plan some rest.` };
  if (fertility && today >= iso(pred.fertileStart) && today <= iso(pred.fertileEnd)) return { title: "In your fertile window", text: `Estimated fertile window: ${formatDate(pred.fertileStart)} – ${formatDate(pred.fertileEnd)}. These are estimates and should not be used as contraception.` };
  if (stats.consistency !== null) return { title: "A small pattern worth noticing", text: `Your last ${stats.lens.length} cycles varied by ${plural(stats.spread!, "day")}. ${stats.sd! <= 2 ? "That is very regular." : "Some variation is completely normal."}` };
  return { title: "Keep logging", text: "Log at least 3 periods to unlock personalised patterns." };
}

function Tool({ icon, color, title, text, action }: { icon: ReactNode; color: string; title: string; text: string; action: () => void }) {
  return <button className="tool-card" onClick={action}><div className={`tool-icon ${color}`}>{icon}</div><div><strong>{title}</strong><p>{text}</p></div><ArrowRight size={16} /></button>;
}

export function Overview({ c }: { c: Ctx }) {
  const { logs, daily, stats, pred } = c;
  const today = todayIso();
  const todayEntry = daily.find(d => d.date === today);
  const phase = pred ? getPhase(pred.cycleDay, stats.avgCycle, stats.avgPeriod, c.fertility) : null;
  const note = insight(stats, pred, c.fertility);
  const water = todayEntry?.water || 0;
  return <>
    <section className="hero-grid">
      <div className="forecast-card reveal" style={rv(0)}>
        <div className="card-top"><span className="section-label">NEXT PERIOD</span><span className="confidence"><span className="confidence-dot" /> {confidence(stats)}</span></div>
        {pred ? <>
          <div className="forecast-date">{formatDate(pred.next)} <span>· {forecastLabel(pred)}</span></div>
          <p className="muted">Based on {stats.lens.length ? `your last ${plural(stats.lens.length, "cycle")}` : "a typical 28-day cycle"}, your next period is likely to begin around this date.</p>
          {c.fertility && <div className="fertile-line"><Leaf size={14} /> Fertile window <strong>{formatDate(pred.fertileStart)} – {formatDate(pred.fertileEnd)}</strong> · ovulation ~{formatDate(pred.ovulation)}</div>}
          <div className="forecast-footer">
            <div className="mini-stat"><span>Cycle day</span><strong>{pred.cycleDay} <small>/ {stats.avgCycle}</small></strong></div>
            <div className="mini-stat"><span>Typical length</span><strong>{stats.avgCycle} <small>days</small></strong></div>
            <button className="text-btn" onClick={() => c.setActive("Calendar")}>View calendar <ArrowRight size={15} /></button>
          </div>
        </> : <div className="empty-state">
          <CalendarDays size={22} /><strong>No predictions yet</strong><span>Log the start of your last period to see when your next one is likely to start.</span>
          <button className="secondary-btn" onClick={c.openLog}>Log a period <Plus size={14} /></button>
        </div>}
      </div>
      <div className="ring-card reveal" style={rv(1)}>
        <div className="card-top"><span className="section-label">CYCLE AT A GLANCE</span><span className="icon-btn" title="Colours show your period, fertile window and today"><Info size={16} /></span></div>
        {pred && phase ? <div className="ring-wrap">
          <Ring cycleDay={pred.cycleDay} avg={stats.avgCycle} periodLen={stats.avgPeriod} showFertile={c.fertility} />
          <div className="phase-copy"><strong>{phase.title}</strong><p>{phase.text}</p>
            <div className="phase-key"><span className="key-dot lavender" /> Period {c.fertility && <><span className="key-dot peach" /> Fertile window </>}<span className="key-dot green" /> Today</div></div>
        </div> : <p className="muted" style={{ marginTop: 20 }}>Your cycle ring appears here after you log a period.</p>}
      </div>
    </section>

    <section className="section-block reveal" style={rv(2)}>
      <div className="section-heading"><div><h2>Today’s check-in</h2><p>{todayEntry?.symptoms.length ? `Noted: ${todayEntry.symptoms.join(", ")}` : "Tap how you feel. It takes a second."}</p></div>
        <button className="text-btn" onClick={() => c.openDay(today)}>Add details <ArrowRight size={15} /></button></div>
      <div className="checkin-card">
        <div className="mood-row">
          {MOODS.map(m => <button key={m.k} className={`mood-btn ${todayEntry?.mood === m.k ? "selected" : ""}`} onClick={() => c.patchDaily(today, { mood: todayEntry?.mood === m.k ? undefined : m.k })}><span>{m.e}</span><small>{m.l}</small></button>)}
        </div>
        <div className="water-row"><span>Water</span>
          <div className="drops">{Array.from({ length: 8 }).map((_, i) => <button key={i} className={`drop ${i < water ? "on" : ""}`} aria-label={`${i + 1} glasses`} onClick={() => c.patchDaily(today, { water: water === i + 1 ? i : i + 1 })}><Droplet size={18} /></button>)}</div>
          <strong>{water}/8</strong></div>
      </div>
    </section>

    <section className="section-block reveal" style={rv(3)}>
      <div className="section-heading"><div><h2>Recent cycles</h2><p>Your last 3 logged periods</p></div><button className="text-btn" onClick={() => c.setActive("Calendar")}>See all <ArrowRight size={15} /></button></div>
      <div className="cycle-list">{logs.length ? logs.slice(0, 3).map((log, i) => {
        const older = logs[i + 1]; const len = older ? Math.round((parse(log.start).getTime() - parse(older.start).getTime()) / 864e5) : null;
        return <div className="cycle-row" key={log.id}><div className="cycle-number">{String(i + 1).padStart(2, "0")}</div>
          <div className="cycle-main"><strong>{formatDate(parse(log.start))} – {log.end ? formatDate(parse(log.end)) : "ongoing"}</strong><span>{log.symptoms.length ? log.symptoms.join(" · ") : "No symptoms noted"}</span></div>
          <span className="flow-badge"><Droplets size={13} /> {log.flow} flow</span><span className="cycle-length">{len ? `${len} days` : "—"}</span><ChevronRight size={17} className="row-arrow" /></div>;
      }) : <div className="empty-state"><CalendarDays size={22} /><strong>No periods logged yet</strong><span>Start with today’s period to begin your personal cycle history.</span><button className="secondary-btn" onClick={c.openLog}>Log today <Plus size={14} /></button></div>}</div>
    </section>

    <section className="insight-strip reveal" style={rv(4)}>
      <div className="insight-icon"><Sparkles size={19} /></div><div><strong>{note.title}</strong><p>{note.text}</p></div>
      <button className="subtle-btn" onClick={() => c.setActive("Insights")}>View insights <ArrowRight size={15} /></button>
    </section>

    <section className="section-block tools-section reveal" style={rv(5)}>
      <div className="section-heading"><div><h2>Tools for your cycle</h2><p>Small things that can make a difference</p></div></div>
      <div className="tool-grid">
        <Tool icon={<Thermometer />} color="lavender" title="Symptom guide" text="Understand common symptoms and when to seek support." action={() => c.setTool("symptoms")} />
        <Tool icon={<ClipboardList />} color="peach" title="Period prep list" text="A simple checklist for feeling ready, wherever you are." action={() => c.setTool("prep")} />
        <Tool icon={<Leaf />} color="mint" title="Self-care ideas" text="Gentle suggestions for rest, movement, and relief." action={() => c.setTool("selfcare")} />
      </div>
    </section>
  </>;
}

export function CalendarView({ c, onEdit, onDelete }: { c: Ctx; onEdit: (l: Log) => void; onDelete: (id: number) => void }) {
  const { logs, daily, stats } = c;
  const [month, setMonth] = useState(() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1); });
  const marks = futureMarks(stats);
  const today = todayIso();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const first = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const title = month.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const moodOf = (k?: string) => MOODS.find(m => m.k === k)?.e;
  return <div className="calendar-view">
    <div className="calendar-head"><div><h2>{title}</h2><p>Tap a day to add a mood, symptoms or notes.</p></div></div>
    <div className="calendar-card">
      <div className="month-nav"><button aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button><strong>{title}</strong><button aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button></div>
      <div className="weekdays">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(t => <span key={t}>{t}</span>)}</div>
      <div className="calendar-grid" key={title}>
        {Array.from({ length: first }).map((_, i) => <span className="empty-day" key={`e${i}`} />)}
        {Array.from({ length: days }).map((_, i) => {
          const ds = iso(new Date(month.getFullYear(), month.getMonth(), i + 1));
          const isPeriod = logs.some(l => ds >= l.start && ds <= (l.end || l.start));
          const isFirst = !isPeriod && marks.first.has(ds), isPred = !isPeriod && marks.periodDays.has(ds);
          const isOv = c.fertility && marks.ovulation.has(ds), isFertile = c.fertility && !isPeriod && !isPred && marks.fertile.has(ds);
          const entry = daily.find(d => d.date === ds);
          const cls = ["cal-day", isPeriod && "period-day", isPred && "predicted-day", isFirst && "forecast-day", isFertile && "fertile-day", isOv && "ovulation-day", ds === today && "today"].filter(Boolean).join(" ");
          return <button key={ds} className={cls} style={{ "--i": i } as CSSProperties} onClick={() => c.openDay(ds)}>
            <span>{i + 1}</span>{isPeriod && <i />}{isFirst && <small>predicted</small>}{isOv && !isFirst && <small>ovulation</small>}
            {entry && <em className="cal-mood">{moodOf(entry.mood) || "•"}</em>}
          </button>;
        })}
      </div>
      <div className="calendar-legend"><span><i className="legend-period" /> Period</span><span><i className="legend-forecast" /> Predicted</span>{c.fertility && <span><i className="legend-fertile" /> Fertile window</span>}<span><i className="legend-today" /> Today</span></div>
      {c.fertility && <p className="muted" style={{ marginTop: 14, fontSize: 10 }}>Fertile window and ovulation are estimates. They are not a method of contraception.</p>}
    </div>
    <div className="entries-card">
      <div className="section-heading"><div><h2>Saved entries</h2><p>Edit or remove any period you have logged.</p></div></div>
      {logs.length ? logs.map(log => <div className="entry-row" key={log.id}>
        <div className="entry-date"><strong>{formatDate(parse(log.start))}</strong><span>to {log.end ? formatDate(parse(log.end)) : "ongoing"}</span></div>
        <div className="entry-details"><span className="flow-badge"><Droplets size={13} /> {log.flow} flow</span><span>{log.symptoms.length ? log.symptoms.join(" · ") : "No symptoms noted"}{log.note ? ` — “${log.note}”` : ""}</span></div>
        <button className="entry-action" onClick={() => onEdit(log)}><Pencil size={14} /> Edit</button>
        <button className="entry-action delete" onClick={() => onDelete(log.id)}><Trash2 size={14} /> Delete</button>
      </div>) : <div className="empty-state compact"><ClipboardList size={21} /><strong>Your saved entries will appear here</strong><span>Log your first period to start building a history.</span></div>}
    </div>
  </div>;
}

function Metric({ label, value, detail, icon, i }: { label: string; value: string; detail: string; icon: ReactNode; i: number }) {
  return <div className="metric-card reveal" style={rv(i)}><div className="metric-icon">{icon}</div><span>{label}</span><strong>{value}</strong><p>{detail}</p></div>;
}

function Score({ value }: { value: number | null }) {
  const n = useCountUp(value ?? 0);
  return <div className="consistency-score"><strong>{value === null ? "—" : n}</strong><span>consistency score</span></div>;
}

export function InsightsView({ c }: { c: Ctx }) {
  const { logs, daily, stats } = c;
  const syms = topSymptoms(logs, daily).slice(0, 5);
  const max = syms[0]?.[1] || 1;
  const cutoff = iso(new Date(Date.now() - 30 * 864e5));
  const moods = MOODS.map(m => ({ ...m, n: daily.filter(d => d.mood === m.k && d.date >= cutoff).length }));
  const headline = stats.consistency === null ? "Keep logging" : stats.consistency >= 80 ? "Consistency is a strength" : "Your cycle varies a little";
  const sub = stats.consistency === null ? "Log at least 3 periods to see your consistency score." : "Based on how much your recent cycle lengths differ.";
  return <div className="insights-view">
    <div className="insight-summary reveal"><div><span className="section-label">YOUR PATTERNS</span><h2>{headline}</h2><p>{sub}</p></div><Score value={stats.consistency} /></div>
    <div className="metric-grid">
      <Metric i={1} label="Average cycle" value={`${stats.avgCycle} days`} detail={stats.lens.length ? `Based on ${plural(stats.lens.length, "cycle")}` : "Typical default. Log more to personalise"} icon={<CalendarDays />} />
      <Metric i={2} label="Average period" value={`${stats.avgPeriod} days`} detail="Your typical bleeding window" icon={<Droplets />} />
      <Metric i={3} label="Cycle variation" value={stats.spread === null ? "—" : `${stats.spread} day${stats.spread === 1 ? "" : "s"}`} detail={stats.spread === null ? "Needs 3+ logged periods" : stats.sd! <= 2 ? "Low variation · predictable" : "Some variation · still normal"} icon={<Zap />} />
    </div>
    <div className="chart-card reveal" style={rv(4)}>
      <div className="section-heading"><div><h2>Cycle length over time</h2><p>Small variations are completely normal.</p></div><span className="chart-legend"><i /> Cycle length</span></div>
      {stats.recent.length ? <div className="bar-chart">{stats.recent.map((p, i) => <div className="bar-col" key={p.start}><span>{p.len}</span><div className="bar" style={{ height: `${p.len * 3}px`, "--i": i } as CSSProperties} /><small>{parse(p.start).toLocaleDateString("en-US", { month: "short" })}</small></div>)}</div>
        : <div className="empty-state compact"><CalendarDays size={21} /><strong>No cycle lengths yet</strong><span>Log two or more periods to see your cycle lengths here.</span></div>}
    </div>
    <div className="chart-card reveal" style={rv(5)}>
      <div className="section-heading"><div><h2>Most common symptoms</h2><p>From your period logs and daily check-ins.</p></div></div>
      {syms.length ? <div className="hbars">{syms.map(([name, n], i) => <div className="hbar" key={name}><span>{name}</span><div className="hbar-track"><div className="hbar-fill" style={{ width: `${(n / max) * 100}%`, "--i": i } as CSSProperties} /></div><b>{n}</b></div>)}</div>
        : <div className="empty-state compact"><Thermometer size={21} /><strong>Nothing logged yet</strong><span>Add symptoms in a daily check-in to see patterns.</span></div>}
    </div>
    <div className="chart-card reveal" style={rv(6)}>
      <div className="section-heading"><div><h2>Mood, last 30 days</h2><p>How many days you felt each way.</p></div></div>
      <div className="mood-summary">{moods.map(m => <div key={m.k}><span>{m.e}</span><strong>{m.n}</strong><small>{m.l}</small></div>)}</div>
    </div>
  </div>;
}

export function ReportsView({ c, topSymptom, onGenerate, onExport, onBackup, onImport }: { c: Ctx; topSymptom?: string; onGenerate: () => void; onExport: () => void; onBackup: () => void; onImport: (f: File) => void }) {
  const { logs, stats } = c;
  return <div className="reports-view">
    <div className="report-hero"><div><span className="section-label">PERSONAL REPORTS</span><h2>Make your data work for you.</h2><p>Turn your cycle history into a clear, easy-to-share summary for yourself or a healthcare conversation.</p></div><div className="report-hero-icon"><ClipboardList size={38} /></div></div>
    <div className="report-actions">
      <div className="report-action-card"><div className="report-action-icon lavender"><Sparkles /></div><div><strong>Cycle summary</strong><p>Key patterns from your recent cycles.</p></div><button className="secondary-btn" onClick={onGenerate}>Generate report <ArrowRight size={15} /></button></div>
      <div className="report-action-card"><div className="report-action-icon mint"><Download /></div><div><strong>Quick export</strong><p>Download a simple text summary.</p></div><button className="secondary-btn" onClick={onExport}>Export summary <Download size={15} /></button></div>
      <div className="report-action-card"><div className="report-action-icon peach"><Upload /></div><div><strong>Backup &amp; restore</strong><p>Your data lives only in this browser. Save a backup file, or load one on another device.</p></div>
        <div className="backup-btns"><button className="secondary-btn" onClick={onBackup}>Save backup <Download size={15} /></button>
          <label className="secondary-btn file-btn">Restore <Upload size={15} /><input type="file" accept="application/json,.json" onChange={e => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ""; }} /></label></div></div>
    </div>
    <div className="report-preview"><div className="preview-top"><span>REPORT PREVIEW</span><span>Updated today</span></div><h3>Boss Care personal summary</h3>
      <div className="preview-stats"><div><span>Periods logged</span><strong>{logs.length}</strong></div><div><span>Average cycle</span><strong>{stats.avgCycle} days</strong></div><div><span>Typical period</span><strong>{stats.avgPeriod} days</strong></div></div>
      {topSymptom && <p className="muted" style={{ marginTop: 14 }}>Most common symptom: <b>{topSymptom}</b></p>}
      <div className="preview-note"><Info size={15} /> This report is for personal reference and is not medical advice.</div></div>
  </div>;
}

