import { createClient } from "@supabase/supabase-js";

// ── Types matching the `scans` table schema ──────────────────────────
export interface ScanRow {
  id: string;
  user_id: string;
  type: "text" | "image";
  score: number;
  reasoning: SignalResult[];
  content_snippet: string;
  created_at: string;
}

export interface SignalResult {
  signal: string;
  contribution: number;
  description: string;
}

// ── Server-side client (bypasses RLS via service role key) ───────────
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ── Client-side client (respects RLS) ───────────────────────────────
export const supabaseClient = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
