import { AnalysisResult, SignalResult } from "./types";

// ── Utility helpers ──────────────────────────────────────────────────

function splitSentences(text: string): string[] {
  return text.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 0);
}

function splitWords(text: string): string[] {
  return text.toLowerCase().split(/\s+/).map((w) => w.replace(/[^a-z0-9']/g, "")).filter((w) => w.length > 0);
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

// ── Signal 1: Burstiness ─────────────────────────────────────────────
// Humans vary sentence length wildly; AI is uniform. Low variance = high AI score.
function analyzeBurstiness(text: string): SignalResult {
  const sentences = splitSentences(text);
  if (sentences.length < 3) {
    return { signal: "Burstiness", score: 50, contribution: 0.2, description: "Not enough sentences to analyze burstiness." };
  }
  const lengths = sentences.map((s) => s.split(/\s+/).length);
  const sd = stdDev(lengths);
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const cv = mean > 0 ? sd / mean : 0;
  let score: number;
  if (cv < 0.15) score = 90;
  else if (cv < 0.25) score = 75;
  else if (cv < 0.35) score = 55;
  else if (cv < 0.5) score = 35;
  else if (cv < 0.65) score = 20;
  else score = 10;
  return {
    signal: "Burstiness", score: clamp(score), contribution: 0.2,
    description: cv < 0.3
      ? `Sentence lengths are very uniform (CV=${cv.toFixed(2)}), suggesting AI-generated text.`
      : `Sentence lengths vary naturally (CV=${cv.toFixed(2)}), suggesting human writing.`,
  };
}

// ── Signal 2: Vocabulary Richness (TTR) ──────────────────────────────
// Type-Token Ratio: unique words / total words. Low TTR = higher AI score.
function analyzeVocabularyRichness(text: string): SignalResult {
  const words = splitWords(text);
  if (words.length < 10) {
    return { signal: "Vocabulary Richness", score: 50, contribution: 0.15, description: "Not enough words to analyze vocabulary richness." };
  }
  const uniqueWords = new Set(words);
  const ttr = uniqueWords.size / words.length;
  const expectedTtr = 0.8 - 0.0006 * words.length;
  const ratio = ttr / Math.max(expectedTtr, 0.3);
  let score: number;
  if (ratio < 0.6) score = 85;
  else if (ratio < 0.75) score = 70;
  else if (ratio < 0.9) score = 50;
  else if (ratio < 1.05) score = 30;
  else score = 15;
  return {
    signal: "Vocabulary Richness", score: clamp(score), contribution: 0.15,
    description: ttr < 0.4
      ? `Low vocabulary diversity (TTR=${ttr.toFixed(2)}). Text reuses words heavily, common in AI text.`
      : `Healthy vocabulary diversity (TTR=${ttr.toFixed(2)}). Word choice appears natural.`,
  };
}

// ── Signal 3: Filler Phrase Detection ────────────────────────────────
// Detects common AI filler phrases. More matches = higher AI score.
const AI_FILLER_PHRASES = [
  "it is important to note", "it's important to note", "it is worth noting",
  "in conclusion", "in summary", "moreover", "furthermore", "certainly",
  "as an ai", "as a language model", "delve into", "delve deeper",
  "it's crucial", "it is crucial", "navigating the", "landscape of",
  "in today's world", "in the realm of", "plays a crucial role",
  "tapestry of", "multifaceted", "nuanced", "comprehensive overview",
  "embark on", "foster a", "leveraging", "paradigm", "underscores the",
];

function analyzeFillerPhrases(text: string): SignalResult {
  const lowerText = text.toLowerCase();
  const wordCount = splitWords(text).length;
  if (wordCount < 10) {
    return { signal: "Filler Phrases", score: 50, contribution: 0.2, description: "Not enough text to analyze filler phrases." };
  }
  const matched: string[] = [];
  for (const phrase of AI_FILLER_PHRASES) {
    if (lowerText.includes(phrase)) matched.push(phrase);
  }
  const per100 = (matched.length / wordCount) * 100;
  let score: number;
  if (per100 > 3) score = 95;
  else if (per100 > 2) score = 80;
  else if (per100 > 1) score = 65;
  else if (per100 > 0.5) score = 45;
  else if (matched.length > 0) score = 30;
  else score = 10;
  return {
    signal: "Filler Phrases", score: clamp(score), contribution: 0.2,
    description: matched.length > 0
      ? `Found ${matched.length} AI-typical phrase(s): "${matched.slice(0, 3).join('", "')}".`
      : "No common AI filler phrases detected.",
  };
}

// ── Signal 4: Punctuation Variance ───────────────────────────────────
// AI uses punctuation uniformly. Diverse punctuation = more human.
function analyzePunctuationVariance(text: string): SignalResult {
  const patterns = [/\./g, /,/g, /!/g, /\?/g, /;/g, /:/g, /[—–-]{2,}|—|–/g, /[()]/g];
  const counts = patterns.map((p) => (text.match(p) || []).length);
  const total = counts.reduce((a, b) => a + b, 0);
  if (total < 5) {
    return { signal: "Punctuation Variance", score: 50, contribution: 0.15, description: "Not enough punctuation to analyze." };
  }
  const typesUsed = counts.filter((c) => c > 0).length;
  const dominance = Math.max(...counts) / total;
  let score: number;
  if (typesUsed <= 2 && dominance > 0.7) score = 80;
  else if (typesUsed <= 3 && dominance > 0.6) score = 60;
  else if (typesUsed >= 5) score = 15;
  else if (typesUsed >= 4) score = 30;
  else score = 50;
  return {
    signal: "Punctuation Variance", score: clamp(score), contribution: 0.15,
    description: typesUsed <= 3
      ? `Only ${typesUsed} punctuation types used — uniform, AI-like pattern.`
      : `${typesUsed} punctuation types used — diverse, human-like pattern.`,
  };
}

// ── Signal 5: Average Sentence Length ────────────────────────────────
// AI writes consistent medium-length sentences (15–20 words).
function analyzeAvgSentenceLength(text: string): SignalResult {
  const sentences = splitSentences(text);
  if (sentences.length < 3) {
    return { signal: "Sentence Length", score: 50, contribution: 0.15, description: "Not enough sentences to analyze." };
  }
  const lengths = sentences.map((s) => s.split(/\s+/).length);
  const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const sd = stdDev(lengths);
  const inSweetSpot = avg >= 14 && avg <= 22;
  const lowVar = sd < 5;
  let score: number;
  if (inSweetSpot && lowVar) score = 85;
  else if (inSweetSpot && sd < 8) score = 60;
  else if (!inSweetSpot && lowVar) score = 45;
  else score = 20;
  return {
    signal: "Sentence Length", score: clamp(score), contribution: 0.15,
    description: `Avg ${avg.toFixed(1)} words/sentence (SD=${sd.toFixed(1)}). ${inSweetSpot && lowVar ? "Falls in typical AI range." : "Appears natural."}`,
  };
}

// ── Signal 6: Perplexity Proxy (Bigram Predictability) ───────────────
// High bigram repetition = predictable = AI-like.
function analyzePerplexityProxy(text: string): SignalResult {
  const words = splitWords(text);
  if (words.length < 20) {
    return { signal: "Perplexity Proxy", score: 50, contribution: 0.15, description: "Not enough words to analyze predictability." };
  }
  const bigrams = new Map<string, number>();
  for (let i = 0; i < words.length - 1; i++) {
    const b = `${words[i]} ${words[i + 1]}`;
    bigrams.set(b, (bigrams.get(b) || 0) + 1);
  }
  const uniqueBigrams = bigrams.size;
  const repeatedBigrams = Array.from(bigrams.values()).filter((c) => c > 1).length;
  const repetitionRatio = repeatedBigrams / uniqueBigrams;
  const uniquenessRatio = uniqueBigrams / (words.length - 1);
  let score: number;
  if (repetitionRatio > 0.3 && uniquenessRatio < 0.7) score = 85;
  else if (repetitionRatio > 0.2) score = 65;
  else if (repetitionRatio > 0.1) score = 45;
  else if (uniquenessRatio > 0.9) score = 15;
  else score = 30;
  return {
    signal: "Perplexity Proxy", score: clamp(score), contribution: 0.15,
    description: repetitionRatio > 0.2
      ? `High bigram repetition (${(repetitionRatio * 100).toFixed(1)}%) — predictable, typical of AI.`
      : `Low bigram repetition (${(repetitionRatio * 100).toFixed(1)}%) — varied and natural.`,
  };
}

// ── Main analyzer ────────────────────────────────────────────────────

export function analyzeText(text: string): AnalysisResult {
  const signals = [
    analyzeBurstiness(text),
    analyzeVocabularyRichness(text),
    analyzeFillerPhrases(text),
    analyzePunctuationVariance(text),
    analyzeAvgSentenceLength(text),
    analyzePerplexityProxy(text),
  ];
  const totalWeight = signals.reduce((sum, s) => sum + s.contribution, 0);
  const weightedScore = signals.reduce((sum, s) => sum + s.score * s.contribution, 0) / totalWeight;
  return { score: clamp(weightedScore), reasoning: signals };
}
