"use client";
import { SidebarSkeleton } from "./SkeletonLoader";

interface ScanItem {
  id: string;
  type: "text" | "image";
  score: number;
  reasoning: { signal: string; score: number; contribution: number; description: string }[];
  content_snippet: string;
  created_at: string;
}

interface SidebarProps {
  scans: ScanItem[];
  loading: boolean;
  selectedId: string | null;
  onSelect: (scan: ScanItem) => void;
  isOpen: boolean;
  onClose: () => void;
}

function getScoreBadgeClass(score: number): string {
  if (score <= 40) return "bg-green-100 text-green-700";
  if (score <= 70) return "bg-yellow-100 text-yellow-700";
  return "bg-red-100 text-red-700";
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function Sidebar({ scans, loading, selectedId, onSelect, isOpen, onClose }: SidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}

      <aside
        className={`
          fixed lg:sticky top-0 left-0 z-50 lg:z-auto
          h-screen w-72 bg-white border-r border-slate-200
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
          flex flex-col
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-600">Scan History</h2>
          <button onClick={onClose} className="lg:hidden p-1 rounded hover:bg-slate-100">
            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scan list */}
        <div className="flex-1 overflow-y-auto sidebar-scroll">
          {loading ? (
            <SidebarSkeleton />
          ) : scans.length === 0 ? (
            <div className="p-6 text-center">
              <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-slate-50 flex items-center justify-center">
                <svg className="w-6 h-6 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <p className="text-sm text-slate-400">No scans yet</p>
              <p className="text-xs text-slate-300 mt-1">Upload text or an image to get started</p>
            </div>
          ) : (
            <div className="p-2">
              {scans.map((scan) => (
                <button
                  key={scan.id}
                  onClick={() => { onSelect(scan); onClose(); }}
                  className={`
                    w-full text-left p-3 rounded-xl mb-1 transition-all duration-150
                    ${selectedId === scan.id
                      ? "bg-indigo-50 border border-indigo-100"
                      : "hover:bg-slate-50 border border-transparent"
                    }
                  `}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-slate-700 truncate flex-1 font-medium">
                      {scan.content_snippet || "Untitled scan"}
                    </p>
                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded-md shrink-0 ${getScoreBadgeClass(scan.score)}`}>
                      {scan.score}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${scan.type === "text" ? "bg-blue-50 text-blue-500" : "bg-purple-50 text-purple-500"}`}>
                      {scan.type}
                    </span>
                    <span className="text-[10px] text-slate-300">{formatDate(scan.created_at)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
