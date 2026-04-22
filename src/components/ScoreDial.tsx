"use client";
import { useEffect, useState } from "react";

interface ScoreDialProps {
  score: number;
  size?: number;
}

function getScoreColor(score: number): string {
  if (score <= 40) return "#22c55e"; // green
  if (score <= 70) return "#eab308"; // yellow
  return "#ef4444"; // red
}

function getScoreLabel(score: number): string {
  if (score <= 40) return "Likely Human";
  if (score <= 70) return "Uncertain";
  return "Likely AI";
}

function getScoreBgClass(score: number): string {
  if (score <= 40) return "bg-green-50 text-green-700";
  if (score <= 70) return "bg-yellow-50 text-yellow-700";
  return "bg-red-50 text-red-700";
}

export default function ScoreDial({ score, size = 160 }: ScoreDialProps) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (animatedScore / 100) * circumference;
  const color = getScoreColor(score);
  const label = getScoreLabel(score);
  const bgClass = getScoreBgClass(score);

  useEffect(() => {
    // Animate the score counting up
    let frame: number;
    const duration = 1200;
    const start = performance.now();
    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(eased * score));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  return (
    <div className="flex flex-col items-center gap-3 animate-fade-in">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="transform -rotate-90" style={{ width: size, height: size }}>
          {/* Background circle */}
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="8" />
          {/* Score arc */}
          <circle
            cx="50" cy="50" r={radius} fill="none"
            stroke={color} strokeWidth="8" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeOffset}
            className="score-dial-circle"
          />
        </svg>
        {/* Score text in center */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-bold text-slate-800">{animatedScore}</span>
          <span className="text-xs text-slate-400 font-medium">/ 100</span>
        </div>
      </div>
      <span className={`px-4 py-1.5 rounded-full text-sm font-semibold ${bgClass}`}>
        {label}
      </span>
    </div>
  );
}

export { getScoreColor, getScoreLabel };
