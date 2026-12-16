import { useState } from "react";
import { Check, Download, HeartPulse, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { SYMPTOMS, addDays, formatDate, iso, parse, todayIso, type Log, type Prediction, type Stats } from "../lib/cycle";

export function LogModal({ initialLog, onClose, onSave }: { initialLog?: Log; onClose: () => void; onSave: (log: Log) => void }) {
  const [start, setStart] = useState(initialLog?.start || todayIso());
  const [end, setEnd] = useState(initialLog?.end || "");
  const [flow, setFlow] = useState(initialLog?.flow || "Medium");
  const [symptoms, setSymptoms] = useState<string[]>(initialLog?.symptoms || []);
  const [note, setNote] = useState(initialLog?.note || "");
  const toggle = (s: string) => setSymptoms(symptoms.includes(s) ? symptoms.filter(x => x !== s) : [...symptoms, s]);
  const suggestedEnd = start ? iso(addDays(parse(start), 4)) : "";
  const effectiveEnd = end || suggestedEnd;
  const save = () => {
    if (!start) return toast.error("Please choose a start date");
    if (end && end < start) return toast.error("The end date can’t be before the start date");
    onSave({ id: initialLog?.id || Date.now(), start, end: effectiveEnd, flow, symptoms, note: note.trim() || undefined });
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div><span className="section-label">{initialLog ? "EDIT ENTRY" : "NEW ENTRY"}</span><h2>{initialLog ? "Edit your period" : "Log your period"}</h2></div>
          <button onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <p className="modal-intro">Keeping a simple record helps your predictions become more personal over time.</p>
        <label>Start date<input type="date" value={start} onChange={e => setStart(e.target.value)} /></label>
        <label>End date <span className="optional">optional · defaults to 5 days</span>
          <input type="date" value={end} min={start} onChange={e => setEnd(e.target.value)} />
          {!end && suggestedEnd && <span className="date-hint">We’ll use {formatDate(parse(suggestedEnd))} unless you choose another date.</span>}
        </label>
        <label>Flow</label>
        <div className="segmented">{["Light", "Medium", "Heavy"].map(f => <button className={flow === f ? "selected" : ""} onClick={() => setFlow(f)} key={f}>{f}</button>)}</div>
        <label>How are you feeling?</label>
        <div className="symptom-grid">
          {SYMPTOMS.map(s => <button className={symptoms.includes(s) ? "symptom selected" : "symptom"} onClick={() => toggle(s)} key={s}>{symptoms.includes(s) && <Check size={14} />}{s}</button>)}
        </div>
        <label>Note <span className="optional">optional</span>
          <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Anything you want to remember..." />
        </label>
        <div className="modal-actions">
          <button className="secondary-btn" onClick={onClose}>Cancel</button>
          <button className="primary-btn" onClick={save}>{initialLog ? "Save changes" : "Save entry"} <Check size={16} /></button>
        </div>
      </div>
    </div>
  );
}

export function ReportModal({ logsCount, stats, pred, topSymptom, onClose, onExport }: {
  logsCount: number; stats: Stats; pred: Prediction | null; topSymptom?: string; onClose: () => void; onExport: () => void;
}) {
  const callout = stats.consistency === null
    ? "Keep logging. A few more cycles will make your summary much more accurate."
    : stats.sd! <= 2 ? "Your recent cycles look very regular. Keep logging to keep your predictions sharp."
    : "Your cycle length varies a little. That is common, and it is worth noting if it changes a lot.";
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal report-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head"><div><span className="section-label">YOUR REPORT</span><h2>Cycle summary</h2></div><button onClick={onClose} aria-label="Close"><X /></button></div>
        <div className="generated-badge"><Sparkles size={15} /> Generated just now</div>
        <div className="generated-report">
          <h3>Boss Care personal summary</h3>
          <p className="report-date">{new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
          <div className="report-row"><span>Periods logged</span><strong>{logsCount}</strong></div>
          <div className="report-row"><span>Average cycle length</span><strong>{stats.avgCycle} days</strong></div>
          <div className="report-row"><span>Average period length</span><strong>{stats.avgPeriod} days</strong></div>
          <div className="report-row"><span>Next period estimate</span><strong>{pred ? formatDate(pred.next) : "Not enough data"}</strong></div>
          <div className="report-row"><span>Most common symptom</span><strong>{topSymptom || "None logged yet"}</strong></div>
          <div className="report-callout"><HeartPulse size={16} /> {callout}</div>
        </div>
        <div className="modal-actions">
          <button className="secondary-btn" onClick={onClose}>Done</button>
          <button className="primary-btn" onClick={() => { onExport(); onClose(); }}>Download report <Download size={16} /></button>
        </div>
      </div>
    </div>
  );
}
