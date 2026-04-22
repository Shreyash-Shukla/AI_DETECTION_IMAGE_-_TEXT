"use client";

interface SkeletonLoaderProps {
  className?: string;
  count?: number;
}

export default function SkeletonLoader({ className = "", count = 1 }: SkeletonLoaderProps) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`skeleton rounded-lg ${className}`} />
      ))}
    </>
  );
}

/** Skeleton for the result card */
export function ResultSkeleton() {
  return (
    <div className="animate-fade-in bg-white rounded-2xl border border-slate-200 p-8 space-y-6">
      {/* Score dial skeleton */}
      <div className="flex justify-center">
        <div className="skeleton w-40 h-40 rounded-full" />
      </div>
      <div className="skeleton h-6 w-32 mx-auto rounded-md" />
      {/* Signal bars skeleton */}
      <div className="space-y-4 pt-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="skeleton h-4 w-40 rounded-md" />
            <div className="skeleton h-3 w-full rounded-md" />
            <div className="skeleton h-2 w-3/4 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Skeleton for sidebar items */
export function SidebarSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="space-y-2 p-3">
          <div className="skeleton h-4 w-3/4 rounded-md" />
          <div className="flex items-center gap-2">
            <div className="skeleton h-5 w-10 rounded-full" />
            <div className="skeleton h-3 w-20 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}
