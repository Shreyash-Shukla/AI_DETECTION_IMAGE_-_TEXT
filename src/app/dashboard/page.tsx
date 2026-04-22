"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import UploadPanel from "@/components/UploadPanel";
import ResultCard from "@/components/ResultCard";
import { ResultSkeleton } from "@/components/SkeletonLoader";

interface ScanItem {
  id: string;
  type: "text" | "image";
  score: number;
  reasoning: { signal: string; score: number; contribution: number; description: string }[];
  content_snippet: string;
  created_at: string;
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [scans, setScans] = useState<ScanItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedScan, setSelectedScan] = useState<ScanItem | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (status === "unauthenticated") router.push("/");
  }, [status, router]);

  // Fetch scan history
  const fetchHistory = useCallback(async () => {
    try {
      setHistoryLoading(true);
      const res = await fetch("/api/history");
      if (res.ok) {
        const data = await res.json();
        setScans(data);
      }
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) fetchHistory();
  }, [session, fetchHistory]);

  // Analyze text
  const handleAnalyzeText = async (text: string) => {
    setAnalyzing(true);
    setError(null);
    setSelectedScan(null);
    try {
      const res = await fetch("/api/analyze/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed.");
      const newScan: ScanItem = {
        id: data.id,
        type: "text",
        score: data.score,
        reasoning: data.reasoning,
        content_snippet: text.substring(0, 100),
        created_at: new Date().toISOString(),
      };
      setSelectedScan(newScan);
      setScans((prev) => [newScan, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setAnalyzing(false);
    }
  };

  // Analyze image
  const handleAnalyzeImage = async (file: File) => {
    setAnalyzing(true);
    setError(null);
    setSelectedScan(null);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/analyze/image", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed.");
      const newScan: ScanItem = {
        id: data.id,
        type: "image",
        score: data.score,
        reasoning: data.reasoning,
        content_snippet: file.name.substring(0, 100),
        created_at: new Date().toISOString(),
      };
      setSelectedScan(newScan);
      setScans((prev) => [newScan, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setAnalyzing(false);
    }
  };

  // Handle sidebar scan selection
  const handleSelectScan = (scan: ScanItem) => {
    setSelectedScan(scan);
    setError(null);
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

      <div className="flex">
        {/* Sidebar */}
        <Sidebar
          scans={scans}
          loading={historyLoading}
          selectedId={selectedScan?.id || null}
          onSelect={handleSelectScan}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Main content */}
        <main className="flex-1 min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-8">
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Upload Panel */}
            <UploadPanel
              onAnalyzeText={handleAnalyzeText}
              onAnalyzeImage={handleAnalyzeImage}
              isLoading={analyzing}
            />

            {/* Error */}
            {error && (
              <div className="animate-fade-in flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </div>
            )}

            {/* Loading skeleton */}
            {analyzing && <ResultSkeleton />}

            {/* Result card */}
            {!analyzing && selectedScan && (
              <ResultCard
                score={selectedScan.score}
                reasoning={selectedScan.reasoning}
                type={selectedScan.type}
                snippet={selectedScan.content_snippet}
              />
            )}

            {/* Empty state */}
            {!analyzing && !selectedScan && !error && (
              <div className="text-center py-16">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
                  <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <p className="text-sm text-slate-400">Paste text or upload an image to analyze</p>
                <p className="text-xs text-slate-300 mt-1">Results will appear here</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
