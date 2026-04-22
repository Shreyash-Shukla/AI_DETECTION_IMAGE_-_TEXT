"use client";
import ScoreDial from "./ScoreDial";
import ReasoningCard from "./ReasoningCard";

interface Signal {
  signal: string;
  score: number;
  contribution: number;
  description: string;
}

interface ResultCardProps {
  score: number;
  reasoning: Signal[];
  type: "text" | "image";
  snippet?: string;
}

export default function ResultCard({ score, reasoning, type, snippet }: ResultCardProps) {
  return (
    <div className="animate-fade-in bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${type === "text" ? "bg-blue-50 text-blue-600" : "bg-purple-50 text-purple-600"}`}>
          {type === "text" ? (
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          ) : (
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          )}
          {type === "text" ? "Text Analysis" : "Image Analysis"}
        </span>
        {snippet && <span className="truncate max-w-[200px]">{snippet}</span>}
      </div>

      {/* Score Dial */}
      <ScoreDial score={score} />

      {/* Divider */}
      <div className="border-t border-slate-100" />

      {/* Reasoning */}
      <ReasoningCard signals={reasoning} />
    </div>
  );
}
