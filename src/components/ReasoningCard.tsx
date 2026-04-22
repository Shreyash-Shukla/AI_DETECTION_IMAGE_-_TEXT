"use client";
import { getScoreColor } from "./ScoreDial";

interface Signal {
  signal: string;
  score: number;
  contribution: number;
  description: string;
}

export default function ReasoningCard({ signals }: { signals: Signal[] }) {
  return (
    <div className="animate-fade-in">
      <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Signal Breakdown</h3>
      <div className="space-y-4">
        {signals.map((s, i) => {
          const color = getScoreColor(s.score);
          const weight = Math.round(s.contribution * 100);
          return (
            <div
              key={i}
              className="bg-white rounded-xl border border-slate-100 p-4 hover:border-slate-200 transition-colors"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-semibold text-slate-700">{s.signal}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">{weight}% weight</span>
                  <span
                    className="text-sm font-bold tabular-nums"
                    style={{ color }}
                  >
                    {s.score}
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-500 mb-2.5 leading-relaxed">{s.description}</p>
              {/* Score bar */}
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full signal-bar"
                  style={{
                    width: `${s.score}%`,
                    backgroundColor: color,
                    opacity: 0.8,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
