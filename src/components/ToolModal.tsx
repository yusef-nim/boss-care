import { useState } from "react";
import { Info, X } from "lucide-react";

export type ToolKind = "symptoms" | "prep" | "selfcare";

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

export default function ToolModal({ kind, onClose }: { kind: ToolKind; onClose: () => void }) {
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
