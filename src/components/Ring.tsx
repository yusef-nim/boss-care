import type { CSSProperties } from "react";
import { useCountUp } from "../hooks";

export default function Ring({ cycleDay, avg, periodLen, showFertile }: { cycleDay: number; avg: number; periodLen: number; showFertile: boolean }) {
  const R = 50, C = 2 * Math.PI * R, ov = avg - 14;
  const arcs = [
    { a: 0, b: Math.min(1, periodLen / avg), color: "#cabbe3" },
    ...(showFertile ? [{ a: Math.max(0, (ov - 6) / avg), b: Math.min(1, (ov + 1) / avg), color: "#f2c9b8" }] : []),
  ];
  const shown = useCountUp(cycleDay);
  const angle = Math.min(1, Math.max(0, (cycleDay - 0.5) / avg)) * 360;
  return (
    <div className="ring-svg">
      <svg viewBox="0 0 120 120" width="117" height="117" role="img" aria-label={`Cycle day ${cycleDay} of ${avg}`}>
        <g className="ring-fade">
          <g transform="rotate(-90 60 60)">
            <circle cx="60" cy="60" r={R} fill="none" stroke="#ece7f3" strokeWidth="9" />
            {arcs.map((s, i) => (
              <circle key={i} cx="60" cy="60" r={R} fill="none" stroke={s.color} strokeWidth="9"
                strokeDasharray={`${Math.max(0, (s.b - s.a) * C)} ${C}`} strokeDashoffset={-s.a * C} />
            ))}
          </g>
        </g>
        <g className="ring-marker" style={{ "--angle": `${angle}deg` } as CSSProperties}>
          <circle className="ring-halo" cx="60" cy="10" r="7" fill="#acd0b5" />
          <circle cx="60" cy="10" r="6" fill="#8cb18a" stroke="#fff" strokeWidth="2.5" />
        </g>
      </svg>
      <div className="ring-center"><strong>{shown}</strong><span>day</span></div>
    </div>
  );
}
