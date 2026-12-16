import { useState } from "react";
import { Check, Droplet, X } from "lucide-react";
import { MOODS, SYMPTOMS, parse, type Daily } from "../lib/cycle";

export default function DayModal({ date, initial, badge, onSave, onClose }: {
  date: string; initial?: Daily; badge?: string; onSave: (d: Daily | null) => void; onClose: () => void;
}) {
  const [mood, setMood] = useState<string | undefined>(initial?.mood);
  const [symptoms, setSymptoms] = useState<string[]>(initial?.symptoms || []);
  const [water, setWater] = useState(initial?.water || 0);
  const [note, setNote] = useState(initial?.note || "");
  const toggle = (s: string) => setSymptoms(symptoms.includes(s) ? symptoms.filter(x => x !== s) : [...symptoms, s]);
  const empty = !mood && !symptoms.length && !water && !note.trim();
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="section-label">DAILY CHECK-IN</span>
            <h2>{parse(date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</h2>
            {badge && <span className="day-badge">{badge}</span>}
          </div>
          <button onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <label>How are you feeling?</label>
        <div className="mood-row">
          {MOODS.map(m => (
            <button key={m.k} className={`mood-btn ${mood === m.k ? "selected" : ""}`} onClick={() => setMood(mood === m.k ? undefined : m.k)}>
              <span>{m.e}</span><small>{m.l}</small>
            </button>
          ))}
        </div>
        <label>Symptoms</label>
        <div className="symptom-grid">
          {SYMPTOMS.map(s => (
            <button key={s} className={symptoms.includes(s) ? "symptom selected" : "symptom"} onClick={() => toggle(s)}>
              {symptoms.includes(s) && <Check size={14} />}{s}
            </button>
          ))}
        </div>
        <label>Water <span className="optional">{water} of 8 glasses</span></label>
        <div className="drops">
          {Array.from({ length: 8 }).map((_, i) => (
            <button key={i} className={`drop ${i < water ? "on" : ""}`} onClick={() => setWater(water === i + 1 ? i : i + 1)} aria-label={`${i + 1} glasses`}>
              <Droplet size={20} />
            </button>
          ))}
        </div>
        <label>Note <span className="optional">optional</span>
          <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Anything you want to remember..." />
        </label>
        <div className="modal-actions">
          {initial && <button className="secondary-btn" onClick={() => onSave(null)}>Clear day</button>}
          <button className="secondary-btn" onClick={onClose}>Cancel</button>
          <button className="primary-btn" onClick={() => onSave(empty ? null : { date, mood, symptoms, water, note: note.trim() || undefined })}>Save <Check size={16} /></button>
        </div>
      </div>
    </div>
  );
}
