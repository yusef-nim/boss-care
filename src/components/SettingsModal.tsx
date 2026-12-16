import { Leaf, ShieldCheck, X } from "lucide-react";

export type Settings = { fertility: boolean };

export default function SettingsModal({ settings, onChange, onClose }: { settings: Settings; onChange: (s: Settings) => void; onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head"><div><span className="section-label">PREFERENCES</span><h2>Settings</h2></div><button onClick={onClose} aria-label="Close"><X size={20} /></button></div>
        <p className="modal-intro">Choose what Boss Care shows you.</p>
        <div className="setting-row">
          <div className="setting-icon"><Leaf size={18} /></div>
          <div className="setting-text">
            <strong>Fertile window &amp; ovulation</strong>
            <p>Advanced. Shows estimated fertile days and ovulation on the Overview, the cycle ring and the calendar. These are estimates only and are not a method of contraception.</p>
          </div>
          <button role="switch" aria-checked={settings.fertility} aria-label="Show fertile window and ovulation" className={`switch ${settings.fertility ? "on" : ""}`} onClick={() => onChange({ ...settings, fertility: !settings.fertility })}><span /></button>
        </div>
        <div className="setting-row">
          <div className="setting-icon"><ShieldCheck size={18} /></div>
          <div className="setting-text"><strong>Your data</strong><p>Everything you log stays in this browser on this device. Use Reports → Save backup to keep a copy or move to another device.</p></div>
        </div>
        <div className="modal-actions"><button className="primary-btn" onClick={onClose}>Done</button></div>
      </div>
    </div>
  );
}
