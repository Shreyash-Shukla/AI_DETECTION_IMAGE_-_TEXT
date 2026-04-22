/**
 * Result from a single heuristic signal.
 */
export interface SignalResult {
  /** Short name of the signal (e.g. "Burstiness") */
  signal: string;
  /** 0–100 subscale score (higher = more likely AI) */
  score: number;
  /** Weight of this signal in the final score (0–1) */
  contribution: number;
  /** Human-readable description of what was detected */
  description: string;
}

/**
 * Final analysis result combining all signals.
 */
export interface AnalysisResult {
  /** Weighted average score 0–100 */
  score: number;
  /** Individual signal breakdowns */
  reasoning: SignalResult[];
}
