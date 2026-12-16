import { useMemo, useState } from "react";
import { Activity, BarChart3, CalendarDays, ChevronRight, ClipboardList, Droplets, HeartPulse, Menu, Plus, Settings as SettingsIcon, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import ToolModal, { type ToolKind } from "../components/ToolModal";
import DayModal from "../components/DayModal";
import SettingsModal, { type Settings } from "../components/SettingsModal";
import { LogModal, ReportModal } from "../components/Modals";
import { CalendarView, InsightsView, Overview, ReportsView, type Ctx } from "./Views";
import { useLocalState } from "../hooks";
import { formatDate, getStats, predict, sanitizeBackup, todayIso, topSymptoms, type Daily, type Log } from "../lib/cycle";

const navItems = [
  { label: "Overview", icon: Activity },
  { label: "Calendar", icon: CalendarDays },
  { label: "Insights", icon: BarChart3 },
  { label: "Reports", icon: ClipboardList },
];

const download = (name: string, text: string, type: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
};

export default function Home() {
  const [active, setActive] = useState("Overview");
  const [logs, setLogs] = useLocalState<Log[]>("boss-care-logs", []);
  const [daily, setDaily] = useLocalState<Daily[]>("boss-care-daily", []);
  const [settings, setSettings] = useLocalState<Settings>("boss-care-settings", { fertility: false });
  const [showSettings, setShowSettings] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [editingLog, setEditingLog] = useState<Log | null>(null);
  const [dayOpen, setDayOpen] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [tool, setTool] = useState<ToolKind | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [toastShown, setToastShown] = useState(false);

  const stats = useMemo(() => getStats(logs), [logs]);
  const pred = useMemo(() => predict(stats), [stats]);
  const logsDesc = useMemo(() => [...logs].sort((a, b) => b.start.localeCompare(a.start)), [logs]);
  const topSymptom = topSymptoms(logs, daily)[0]?.[0];

  const saveLogs = (next: Log[]) => setLogs([...next].sort((a, b) => b.start.localeCompare(a.start)));
  const saveDay = (date: string, entry: Daily | null) =>
    setDaily(prev => { const rest = prev.filter(d => d.date !== date); return entry ? [...rest, entry].sort((a, b) => b.date.localeCompare(a.date)) : rest; });
  const patchDaily = (date: string, patch: Partial<Daily>) => {
    const cur = daily.find(d => d.date === date) || { date, symptoms: [], water: 0 };
    const next = { ...cur, ...patch };
    saveDay(date, !next.mood && !next.symptoms.length && !next.water && !next.note ? null : next);
  };

  const ctx: Ctx = { logs: logsDesc, daily, stats, pred, setActive, openLog: () => { setEditingLog(null); setShowLog(true); }, openDay: setDayOpen, patchDaily, setTool, fertility: !!settings.fertility };

  const handleExport = () => {
    const text = `Boss Care summary\nGenerated: ${new Date().toLocaleDateString()}\nAverage cycle: ${stats.avgCycle} days\nAverage period: ${stats.avgPeriod} days\nNext period: ${pred ? formatDate(pred.next) : "not enough data"}\nPeriods logged: ${logs.length}\n\nRecent periods:\n${logsDesc.map(l => `${l.start} to ${l.end || "ongoing"} · ${l.flow}${l.symptoms.length ? " · " + l.symptoms.join(", ") : ""}`).join("\n")}`;
    download("boss-care-summary.txt", text, "text/plain");
    toast.success("Your summary is ready to download");
  };
  const handleBackup = () => {
    download(`boss-care-backup-${todayIso()}.json`, JSON.stringify({ app: "boss-care", version: 1, exportedAt: new Date().toISOString(), logs, daily }, null, 2), "application/json");
    toast.success("Backup saved");
  };
  const handleImport = async (file: File) => {
    try {
      const { logs: l, daily: d } = sanitizeBackup(JSON.parse(await file.text()));
      if (!l.length && !d.length) return toast.error("That file doesn’t contain any Boss Care data");
      if (!window.confirm(`Replace the data on this device with the backup (${l.length} periods, ${d.length} daily check-ins)?`)) return;
      setLogs(l); setDaily(d); toast.success("Backup restored");
    } catch { toast.error("Couldn’t read that file"); }
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const dayBadge = (date: string) => logs.some(l => date >= l.start && date <= (l.end || l.start)) ? "Period day" : undefined;

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Droplets size={19} strokeWidth={2.5} /></div><span>Boss Care</span></div>
      <div className="top-actions"><div className="privacy-pill"><ShieldCheck size={15} /> Your data stays yours</div><button className="avatar">Yusef</button>
        <button className="mobile-menu" onClick={() => setMobileNav(!mobileNav)} aria-label="Menu">{mobileNav ? <X size={22} /> : <Menu size={22} />}</button></div>
    </header>
    <div className="layout">
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <nav>{navItems.map(({ label, icon: Icon }) => <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => { setActive(label); setMobileNav(false); }}><Icon size={18} /><span>{label}</span></button>)}</nav>
        <div className="sidebar-bottom">
          <div className="help-card" role="button" style={{ cursor: "pointer" }} onClick={() => { setTool("symptoms"); setMobileNav(false); }}><div className="help-icon"><HeartPulse size={18} /></div><div><strong>Need a little support?</strong><p>Explore care tips and guidance.</p></div><ChevronRight size={16} /></div>
          <button className="settings-link" onClick={() => { setShowSettings(true); setMobileNav(false); }}><SettingsIcon size={17} /> Settings</button>
          <div className="profile"><div className="profile-avatar">Yusef</div><div><strong>Yusef</strong><span>Personal space</span></div><ChevronRight size={16} /></div>
        </div>
      </aside>
      <main className="content">
        <div className="page-heading"><div>
          <div className="eyebrow">{active === "Overview" ? new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "Your cycle space"}</div>
          <h1>{active === "Overview" ? `${greeting}, Boss` : active}</h1>
          <p>{active === "Overview" ? "Here’s a gentle look at where you are in your cycle." : "Understand your patterns with clarity and care."}</p></div>
          <button className="primary-btn" onClick={ctx.openLog}><Plus size={18} /> Log period</button></div>
        {active === "Overview" && <Overview c={ctx} />}
        {active === "Calendar" && <CalendarView c={ctx} onEdit={l => { setEditingLog(l); setShowLog(true); }} onDelete={id => { if (window.confirm("Delete this entry?")) { saveLogs(logs.filter(l => l.id !== id)); toast.success("Entry deleted"); } }} />}
        {active === "Insights" && <InsightsView c={ctx} />}
        {active === "Reports" && <ReportsView c={ctx} topSymptom={topSymptom} onGenerate={() => setShowReport(true)} onExport={handleExport} onBackup={handleBackup} onImport={handleImport} />}
      </main>
    </div>
    {showLog && <LogModal initialLog={editingLog || undefined} onClose={() => { setShowLog(false); setEditingLog(null); }}
      onSave={log => { saveLogs(editingLog ? logs.map(i => i.id === log.id ? log : i) : [log, ...logs]); setShowLog(false); setEditingLog(null); toast.success(editingLog ? "Entry updated" : "Period logged"); }} />}
    {dayOpen && <DayModal key={dayOpen} date={dayOpen} initial={daily.find(d => d.date === dayOpen)} badge={dayBadge(dayOpen)} onClose={() => setDayOpen(null)}
      onSave={entry => { saveDay(dayOpen, entry); setDayOpen(null); toast.success(entry ? "Check-in saved" : "Day cleared"); }} />}
    {showSettings && <SettingsModal settings={settings} onChange={setSettings} onClose={() => setShowSettings(false)} />}
    {tool && <ToolModal kind={tool} onClose={() => setTool(null)} />}
    {showReport && <ReportModal logsCount={logs.length} stats={stats} pred={pred} topSymptom={topSymptom} onClose={() => setShowReport(false)} onExport={handleExport} />}
    {!toastShown && <div className="privacy-banner"><ShieldCheck size={16} /><span>Boss Care is private by design. Your entries are stored only in this browser.</span><button onClick={() => setToastShown(true)} aria-label="Dismiss"><X size={14} /></button></div>}
  </div>;
}
