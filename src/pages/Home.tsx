import { useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Droplets,
  Download,
  HeartPulse,
  Pencil,
  Trash2,
  Info,
  Leaf,
  Menu,
  Plus,
  ShieldCheck,
  Sparkles,
  Thermometer,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

const formatDate = (date: Date) => date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const todayIso = () => iso(new Date());
const addDays = (date: Date, days: number) => { const d = new Date(date); d.setDate(d.getDate() + days); return d; };

type Log = { id: number; start: string; end?: string; flow: string; symptoms: string[]; note?: string };
const seedLogs: Log[] = [];

export default function Home() {
  const [active, setActive] = useState("Overview");
  const [logs, setLogs] = useState<Log[]>(() => { try { return JSON.parse(localStorage.getItem("boss-care-logs") || "null") || seedLogs; } catch { return seedLogs; } });
  const [showLog, setShowLog] = useState(false);
  const [editingLog, setEditingLog] = useState<Log | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [tool, setTool] = useState<ToolKind | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [toastShown, setToastShown] = useState(false);


  const latest = logs.length ? new Date(logs[0].start + "T12:00:00") : new Date(todayIso() + "T12:00:00");
  const avgCycle = logs.length > 1 ? Math.round(logs.slice(0, -1).reduce((sum, l, i) => sum + Math.round((new Date(logs[i].start).getTime() - new Date(logs[i + 1].start).getTime()) / 86400000), 0) / (logs.length - 1)) : 28;
  const nextPeriod = addDays(latest, avgCycle);
  const daysUntil = Math.max(0, Math.ceil((nextPeriod.getTime() - Date.now()) / 86400000));
  const cycleDay = Math.min(28, Math.max(1, Math.floor((Date.now() - latest.getTime()) / 86400000) + 1));

  const saveLogs = (next: Log[]) => { setLogs(next); localStorage.setItem("boss-care-logs", JSON.stringify(next)); };
  const navItems = [
    { label: "Overview", icon: Activity },
    { label: "Calendar", icon: CalendarDays },
    { label: "Insights", icon: BarChart3 },
    { label: "Reports", icon: ClipboardList },
  ];

  const handleExport = () => {
    const text = `Boss Care summary\nAverage cycle: ${avgCycle} days\nNext period: ${formatDate(nextPeriod)}\nCycles logged: ${logs.length}\n\nRecent cycles:\n${logs.map(l => `${l.start} — ${l.end || "ongoing"} · ${l.flow}`).join("\n")}`;
    const blob = new Blob([text], { type: "text/plain" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "cyclecare-summary.txt"; a.click(); URL.revokeObjectURL(url); toast.success("Your summary is ready to download");
  };

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Droplets size={19} strokeWidth={2.5} /></div><span>Boss Care</span></div>
      <div className="top-actions"><div className="privacy-pill"><ShieldCheck size={15} /> Your data stays yours</div><button className="avatar">MC</button><button className="mobile-menu" onClick={() => setMobileNav(!mobileNav)}><Menu size={20} /></button></div>
    </header>
    <div className="layout">
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <nav>{navItems.map(({ label, icon: Icon }) => <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => { setActive(label); setMobileNav(false); }}><Icon size={18} /><span>{label}</span>{label === "Reports" && <span className="new-dot" />}</button>)}</nav>
        <div className="sidebar-bottom"><div className="help-card" role="button" style={{ cursor: "pointer" }} onClick={() => { setTool("symptoms"); setMobileNav(false); }}><div className="help-icon"><HeartPulse size={18} /></div><div><strong>Need a little support?</strong><p>Explore care tips and guidance.</p></div><ChevronRight size={16} /></div><button className="settings-link"><CircleHelp size={17} /> Help & privacy</button><div className="profile"><div className="profile-avatar">MC</div><div><strong>MC</strong><span>Personal space</span></div><ChevronRight size={16} /></div></div>
      </aside>
      <main className="content">
        <div className="page-heading"><div><div className="eyebrow">{active === "Overview" ? new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "Your cycle space"}</div><h1>{active === "Overview" ? "Good morning, MC" : active}</h1><p>{active === "Overview" ? "Here’s a gentle look at where you are in your cycle." : "Understand your patterns with clarity and care."}</p></div><button className="primary-btn" onClick={() => setShowLog(true)}><Plus size={18} /> Log period</button></div>

        {active === "Overview" && <>
          <section className="hero-grid">
            <div className="forecast-card"><div className="card-top"><span className="section-label">NEXT PERIOD</span><span className="confidence"><span className="confidence-dot" /> High confidence</span></div><div className="forecast-date">{formatDate(nextPeriod)} <span>· in {daysUntil} days</span></div><p className="muted">Based on your recent cycles, your next period is likely to begin around this date.</p><div className="forecast-footer"><div className="mini-stat"><span>Cycle day</span><strong>{cycleDay} <small>/ {avgCycle}</small></strong></div><div className="mini-stat"><span>Typical length</span><strong>{avgCycle} <small>days</small></strong></div><button className="text-btn" onClick={() => setActive("Calendar")}>View calendar <ArrowRight size={15} /></button></div></div>
            <div className="ring-card"><div className="card-top"><span className="section-label">CYCLE AT A GLANCE</span><button className="icon-btn"><Info size={16} /></button></div><div className="ring-wrap"><div className="cycle-ring"><div><strong>{cycleDay}</strong><span>day</span></div></div><div className="phase-copy"><strong>Follicular phase</strong><p>Energy may start to rise. A good time for fresh starts and movement.</p><div className="phase-key"><span className="key-dot lavender" /> Period <span className="key-dot peach" /> Fertile window <span className="key-dot green" /> Today</div></div></div></div>
          </section>
          <section className="section-block"><div className="section-heading"><div><h2>Recent cycles</h2><p>Your last 3 logged cycles</p></div><button className="text-btn" onClick={() => setActive("Calendar")}>See all <ArrowRight size={15} /></button></div><div className="cycle-list">{logs.length ? logs.slice(0, 3).map((log, i) => <div className="cycle-row" key={log.id}><div className="cycle-number">{String(i + 1).padStart(2, "0")}</div><div className="cycle-main"><strong>{formatDate(new Date(log.start + "T12:00:00"))} – {log.end ? formatDate(new Date(log.end + "T12:00:00")) : "ongoing"}</strong><span>{log.symptoms.length ? log.symptoms.join(" · ") : "No symptoms noted"}</span></div><span className="flow-badge"><Droplets size={13} /> {log.flow} flow</span><span className="cycle-length">{i === 0 ? avgCycle : 28} days</span><ChevronRight size={17} className="row-arrow" /></div>) : <div className="empty-state"><CalendarDays size={22} /><strong>No periods logged yet</strong><span>Start with today’s period to begin your personal cycle history.</span><button className="secondary-btn" onClick={() => setShowLog(true)}>Log today <Plus size={14} /></button></div>}</div></section>
          <section className="insight-strip"><div className="insight-icon"><Sparkles size={19} /></div><div><strong>A small pattern worth noticing</strong><p>Your cycles have been consistent within 2 days over the last 3 months.</p></div><button className="subtle-btn" onClick={() => setActive("Insights")}>View insights <ArrowRight size={15} /></button></section>
          <section className="section-block tools-section"><div className="section-heading"><div><h2>Tools for your cycle</h2><p>Small things that can make a difference</p></div><button className="text-btn" onClick={() => toast("More tools are coming soon")}>Browse all <ArrowRight size={15} /></button></div><div className="tool-grid"><Tool icon={<Thermometer />} color="lavender" title="Symptom guide" text="Understand common symptoms and when to seek support." action={() => setTool("symptoms")} /><Tool icon={<ClipboardList />} color="peach" title="Period prep list" text="A simple checklist for feeling ready, wherever you are." action={() => setTool("prep")} /><Tool icon={<Leaf />} color="mint" title="Self-care ideas" text="Gentle suggestions for rest, movement, and relief." action={() => setTool("selfcare")} /></div></section>
        </>}
        {active === "Calendar" && <CalendarView logs={logs} nextPeriod={nextPeriod} onLog={() => { setEditingLog(null); setShowLog(true); }} onEdit={(log) => { setEditingLog(log); setShowLog(true); }} onDelete={(id) => { saveLogs(logs.filter(log => log.id !== id)); toast.success("Entry deleted"); }} />}
        {active === "Insights" && <InsightsView logs={logs} avgCycle={avgCycle} />}
        {active === "Reports" && <ReportsView logs={logs} avgCycle={avgCycle} onGenerate={() => setShowReport(true)} onExport={handleExport} />}
      </main>
    </div>
    {showLog && <LogModal initialLog={editingLog || undefined} onClose={() => { setShowLog(false); setEditingLog(null); }} onSave={(log) => { saveLogs(editingLog ? logs.map(item => item.id === log.id ? log : item) : [log, ...logs]); setShowLog(false); setEditingLog(null); toast.success(editingLog ? "Entry updated" : "Period logged"); }} />}
    {tool && <ToolModal kind={tool} onClose={() => setTool(null)} />}
    {showReport && <ReportModal logs={logs} avgCycle={avgCycle} nextPeriod={nextPeriod} onClose={() => setShowReport(false)} onExport={handleExport} />}
    {!toastShown && <div className="privacy-banner"><ShieldCheck size={16} /><span>Boss Care is private by design. Your entries are stored securely in your personal space.</span><button onClick={() => setToastShown(true)}><X size={14} /></button></div>}
  </div>;
}

function Tool({ icon, color, title, text, action }: { icon: React.ReactNode; color: string; title: string; text: string; action: () => void }) { return <button className="tool-card" onClick={action}><div className={`tool-icon ${color}`}>{icon}</div><div><strong>{title}</strong><p>{text}</p></div><ArrowRight size={16} /></button>; }

function CalendarView({ logs, nextPeriod, onLog, onEdit, onDelete }: { logs: Log[]; nextPeriod: Date; onLog: () => void; onEdit: (log: Log) => void; onDelete: (id: number) => void }) { const [month, setMonth] = useState(() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1); }); const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(); const first = new Date(month.getFullYear(), month.getMonth(), 1).getDay(); const titles = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]; return <div className="calendar-view"><div className="calendar-head"><div><h2>{month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2><p>Tap a day to add notes or symptoms.</p></div><button className="primary-btn" onClick={onLog}><Plus size={18} /> Log period</button></div><div className="calendar-card"><div className="month-nav"><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button><strong>{month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</strong><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button></div><div className="weekdays">{titles.map(t => <span key={t}>{t}</span>)}</div><div className="calendar-grid">{Array.from({ length: first }).map((_, i) => <span className="empty-day" key={`e${i}`} />)}{Array.from({ length: days }).map((_, i) => { const date = new Date(month.getFullYear(), month.getMonth(), i + 1); const dateStr = iso(date); const isPeriod = logs.some(l => dateStr >= l.start && dateStr <= (l.end || l.start)); const isForecast = dateStr === iso(nextPeriod); const isToday = dateStr === todayIso(); return <button key={i} className={`cal-day ${isPeriod ? "period-day" : ""} ${isForecast ? "forecast-day" : ""} ${isToday ? "today" : ""}`}><span>{i + 1}</span>{isPeriod && <i />}{isForecast && <small>predicted</small>}</button>; })}</div><div className="calendar-legend"><span><i className="legend-period" /> Period</span><span><i className="legend-forecast" /> Predicted</span><span><i className="legend-today" /> Today</span></div></div><div className="entries-card"><div className="section-heading"><div><h2>Saved entries</h2><p>Edit or remove any period you have logged.</p></div></div>{logs.length ? logs.map(log => <div className="entry-row" key={log.id}><div className="entry-date"><strong>{formatDate(new Date(log.start + "T12:00:00"))}</strong><span>to {log.end ? formatDate(new Date(log.end + "T12:00:00")) : "ongoing"}</span></div><div className="entry-details"><span className="flow-badge"><Droplets size={13} /> {log.flow} flow</span><span>{log.symptoms.length ? log.symptoms.join(" · ") : "No symptoms noted"}</span></div><button className="entry-action" onClick={() => onEdit(log)}><Pencil size={14} /> Edit</button><button className="entry-action delete" onClick={() => onDelete(log.id)}><Trash2 size={14} /> Delete</button></div>) : <div className="empty-state compact"><ClipboardList size={21} /><strong>Your saved entries will appear here</strong><span>Log your first period to start building a history.</span></div>}</div></div>; }

function InsightsView({ logs, avgCycle }: { logs: Log[]; avgCycle: number }) { return <div className="insights-view"><div className="insight-summary"><div><span className="section-label">YOUR PATTERNS</span><h2>Consistency is a strength</h2><p>Your cycle data is building a clearer picture with every log.</p></div><div className="consistency-score"><strong>92</strong><span>consistency score</span></div></div><div className="metric-grid"><Metric label="Average cycle" value={`${avgCycle} days`} detail={`Based on ${logs.length} logged cycles`} icon={<CalendarDays />} /><Metric label="Average period" value="5 days" detail="Your typical bleeding window" icon={<Droplets />} /><Metric label="Cycle variation" value="± 2 days" detail="Low variation · predictable" icon={<Zap />} /></div><div className="chart-card"><div className="section-heading"><div><h2>Cycle length over time</h2><p>Small variations are completely normal.</p></div><span className="chart-legend"><i /> Cycle length</span></div><div className="bar-chart">{[30, 28, 29, 27, 29, 28].map((n, i) => <div className="bar-col" key={i}><span>{n}</span><div className="bar" style={{ height: `${n * 3}px` }} /><small>{["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][i]}</small></div>)}</div></div></div>; }
function Metric({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: React.ReactNode }) { return <div className="metric-card"><div className="metric-icon">{icon}</div><span>{label}</span><strong>{value}</strong><p>{detail}</p></div>; }
function ReportsView({ logs, avgCycle, onGenerate, onExport }: { logs: Log[]; avgCycle: number; onGenerate: () => void; onExport: () => void }) { return <div className="reports-view"><div className="report-hero"><div><span className="section-label">PERSONAL REPORTS</span><h2>Make your data work for you.</h2><p>Turn your cycle history into a clear, easy-to-share summary for yourself or a healthcare conversation.</p></div><div className="report-hero-icon"><ClipboardList size={38} /></div></div><div className="report-actions"><div className="report-action-card"><div className="report-action-icon lavender"><Sparkles /></div><div><strong>Cycle summary</strong><p>Key patterns from your recent cycles.</p></div><button className="secondary-btn" onClick={onGenerate}>Generate report <ArrowRight size={15} /></button></div><div className="report-action-card"><div className="report-action-icon mint"><Download /></div><div><strong>Quick export</strong><p>Download a simple text summary.</p></div><button className="secondary-btn" onClick={onExport}>Export data <Download size={15} /></button></div></div><div className="report-preview"><div className="preview-top"><span>REPORT PREVIEW</span><span>Updated today</span></div><h3>Boss Care personal summary</h3><div className="preview-stats"><div><span>Cycles tracked</span><strong>{logs.length}</strong></div><div><span>Average cycle</span><strong>{avgCycle} days</strong></div><div><span>Typical period</span><strong>5 days</strong></div></div><div className="preview-note"><Info size={15} /> This report is for personal reference and is not medical advice.</div></div></div>; }

function LogModal({ initialLog, onClose, onSave }: { initialLog?: Log; onClose: () => void; onSave: (log: Log) => void }) { const [start, setStart] = useState(initialLog?.start || todayIso()); const [end, setEnd] = useState(initialLog?.end || ""); const [flow, setFlow] = useState(initialLog?.flow || "Medium"); const [symptoms, setSymptoms] = useState<string[]>(initialLog?.symptoms || []); const symptomOptions = ["Cramps", "Fatigue", "Headache", "Bloating", "Mood changes", "Tender breasts"]; const toggle = (s: string) => setSymptoms(symptoms.includes(s) ? symptoms.filter(x => x !== s) : [...symptoms, s]); const suggestedEnd = start ? iso(addDays(new Date(`${start}T12:00:00`), 4)) : ""; const effectiveEnd = end || suggestedEnd; return <div className="modal-backdrop"><div className="modal"><div className="modal-head"><div><span className="section-label">{initialLog ? "EDIT ENTRY" : "NEW ENTRY"}</span><h2>{initialLog ? "Edit your period" : "Log your period"}</h2></div><button onClick={onClose}><X /></button></div><p className="modal-intro">Keeping a simple record helps your predictions become more personal over time.</p><label>Start date<input type="date" value={start} onChange={e => setStart(e.target.value)} /></label><label>End date <span className="optional">optional · defaults to 5 days</span><input type="date" value={end} placeholder={suggestedEnd} onChange={e => setEnd(e.target.value)} />{!end && suggestedEnd && <span className="date-hint">We’ll use {formatDate(new Date(`${suggestedEnd}T12:00:00`))} unless you choose another date.</span>}</label><label>Flow</label><div className="segmented">{["Light", "Medium", "Heavy"].map(f => <button className={flow === f ? "selected" : ""} onClick={() => setFlow(f)} key={f}>{f}</button>)}</div><label>How are you feeling?</label><div className="symptom-grid">{symptomOptions.map(s => <button className={symptoms.includes(s) ? "symptom selected" : "symptom"} onClick={() => toggle(s)} key={s}>{symptoms.includes(s) && <Check size={14} />}{s}</button>)}</div><label>Note <span className="optional">optional</span><textarea placeholder="Anything you want to remember..." /></label><div className="modal-actions"><button className="secondary-btn" onClick={onClose}>Cancel</button><button className="primary-btn" onClick={() => onSave({ id: initialLog?.id || Date.now(), start, end: effectiveEnd, flow, symptoms })}>{initialLog ? "Save changes" : "Save entry"} <Check size={16} /></button></div></div></div>; }

function ReportModal({ logs, avgCycle, nextPeriod, onClose, onExport }: { logs: Log[]; avgCycle: number; nextPeriod: Date; onClose: () => void; onExport: () => void }) { return <div className="modal-backdrop"><div className="modal report-modal"><div className="modal-head"><div><span className="section-label">YOUR REPORT</span><h2>Cycle summary</h2></div><button onClick={onClose}><X /></button></div><div className="generated-badge"><Sparkles size={15} /> Generated just now</div><div className="generated-report"><h3>Boss Care personal summary</h3><p className="report-date">{new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p><div className="report-row"><span>Cycles tracked</span><strong>{logs.length}</strong></div><div className="report-row"><span>Average cycle length</span><strong>{avgCycle} days</strong></div><div className="report-row"><span>Next period estimate</span><strong>{formatDate(nextPeriod)}</strong></div><div className="report-row"><span>Most common symptom</span><strong>Cramps</strong></div><div className="report-callout"><HeartPulse size={16} /> Your recent cycles look consistent. Keep logging to make your personal insights even more accurate.</div></div><div className="modal-actions"><button className="secondary-btn" onClick={onClose}>Done</button><button className="primary-btn" onClick={() => { onExport(); onClose(); }}>Download report <Download size={16} /></button></div></div></div>; }

type ToolKind = "symptoms" | "prep" | "selfcare";

const symptomGuide = [
  ["Cramps", "Lower-belly pain just before or during a period is very common. Heat, gentle movement and over-the-counter pain relief you can safely take usually help."],
  ["Bloating & tender breasts", "Hormone shifts can cause fluid retention and soreness in the days before a period. It typically eases once bleeding starts."],
  ["Mood changes & fatigue", "Feeling more emotional, irritable or tired before a period is common. Sleep, food and light activity can soften it."],
  ["Headaches", "Hormone changes can trigger headaches. Water, regular meals and rest can help."],
  ["Spotting", "Light bleeding between periods happens occasionally and is often harmless, but note it if it keeps happening."],
];
const seekSupport = [
  "Soaking through a pad or tampon every hour for several hours in a row",
  "Bleeding that lasts longer than 7 days",
  "Pain that is severe or stops you from your normal day",
  "Periods that stop for 3 months or more (and you are not pregnant)",
  "Cycles that are often shorter than 21 days or longer than 35 days",
  "Fever, dizziness or feeling very unwell, especially while using a tampon",
];
const prepItems = [
  "Pads, tampons or a cup packed in your bag",
  "Spare underwear and a small pouch for emergencies",
  "Pain relief you can safely take, within easy reach",
  "A heat pack or hot water bottle ready at home",
  "Comfortable clothes and a dark-coloured layer",
  "Water bottle and a snack you like",
  "Rest time or lighter plans noted in your calendar",
];
const selfCare = [
  ["Rest", "Go to bed a little earlier and give yourself permission to slow down."],
  ["Gentle movement", "Walking, stretching or yoga can ease cramps and lift your mood."],
  ["Warmth", "A heat pack, warm bath or warm drink can relax tense muscles."],
  ["Eat steadily", "Regular meals with iron-rich foods (beans, leafy greens, lean meat) and plenty of water."],
  ["Be kind to your mind", "Lower your expectations on hard days. Journaling or a quiet break can help."],
];

function ToolModal({ kind, onClose }: { kind: ToolKind; onClose: () => void }) {
  const [checked, setChecked] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("boss-care-prep") || "[]"); } catch { return []; } });
  const toggle = (item: string) => { const next = checked.includes(item) ? checked.filter(i => i !== item) : [...checked, item]; setChecked(next); localStorage.setItem("boss-care-prep", JSON.stringify(next)); };
  const titles = { symptoms: "Symptom guide", prep: "Period prep list", selfcare: "Self-care ideas" };
  return <div className="modal-backdrop" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}>
    <div className="modal-head"><div><span className="section-label">TOOLS FOR YOUR CYCLE</span><h2>{titles[kind]}</h2></div><button onClick={onClose} aria-label="Close"><X size={20} /></button></div>
    {kind === "symptoms" && <>
      <p className="modal-intro">Common things many people notice around their period. Everyone is different.</p>
      <div className="tool-list">{symptomGuide.map(([t, d]) => <div key={t} className="tool-item"><strong>{t}</strong><p>{d}</p></div>)}</div>
      <div className="report-callout"><Info size={14} /><span><b>When to seek support.</b> Talk to a doctor or nurse if you notice any of these:</span></div>
      <ul className="tool-bullets">{seekSupport.map(i => <li key={i}>{i}</li>)}</ul>
      <p className="muted">This is general information, not medical advice or a diagnosis.</p>
    </>}
    {kind === "prep" && <>
      <p className="modal-intro">Tick things off as you get ready. Your checklist is saved on this device.</p>
      <div className="tool-list">{prepItems.map(i => <label key={i} className="prep-item"><input type="checkbox" checked={checked.includes(i)} onChange={() => toggle(i)} /><span className={checked.includes(i) ? "done" : ""}>{i}</span></label>)}</div>
      <div className="modal-actions"><button className="secondary-btn" onClick={() => { setChecked([]); localStorage.removeItem("boss-care-prep"); }}>Reset list</button></div>
    </>}
    {kind === "selfcare" && <>
      <p className="modal-intro">Gentle ideas to try. Pick whatever feels right today.</p>
      <div className="tool-list">{selfCare.map(([t, d]) => <div key={t} className="tool-item"><strong>{t}</strong><p>{d}</p></div>)}</div>
    </>}
  </div></div>;
}
