import sharp from "sharp";
import { AnalysisResult, SignalResult } from "./types";

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

// ── Signal 1: EXIF Metadata Check ────────────────────────────────────
// AI images have no camera metadata. Missing make/model/GPS = higher AI score.
async function analyzeExifMetadata(buffer: Buffer): Promise<SignalResult> {
  try {
    const metadata = await sharp(buffer).metadata();
    let cameraIndicators = 0;
    if (metadata.exif) {
      // Parse EXIF data - presence of EXIF block suggests real camera
      try {
        const exifParser = await import("exif-reader");
        const exifData = exifParser.default(metadata.exif);
        if (exifData?.Image?.Make) cameraIndicators++;
        if (exifData?.Image?.Model) cameraIndicators++;
        if (exifData?.GPSInfo?.GPSLatitude) cameraIndicators++;
        if (exifData?.Photo?.DateTimeOriginal) cameraIndicators++;
        if (exifData?.Photo?.FocalLength) cameraIndicators++;
      } catch {
        // EXIF exists but couldn't parse — still counts as partial indicator
        cameraIndicators = 1;
      }
    }
    // Also check for ICC profile (cameras embed these)
    if (metadata.icc) cameraIndicators++;

    let score: number;
    if (cameraIndicators >= 4) score = 10;
    else if (cameraIndicators >= 2) score = 30;
    else if (cameraIndicators >= 1) score = 55;
    else score = 85;

    return {
      signal: "EXIF Metadata", score: clamp(score), contribution: 0.25,
      description: cameraIndicators > 0
        ? `Found ${cameraIndicators} camera indicator(s) in metadata — likely a real photo.`
        : "No camera metadata found — common in AI-generated images.",
    };
  } catch {
    return { signal: "EXIF Metadata", score: 60, contribution: 0.25, description: "Could not parse image metadata." };
  }
}

// ── Signal 2: Noise Pattern Analysis ─────────────────────────────────
// AI images have unnaturally low noise. We compute variance of Laplacian.
async function analyzeNoisePattern(buffer: Buffer): Promise<SignalResult> {
  try {
    const { data, info } = await sharp(buffer)
      .grayscale()
      .resize(256, 256, { fit: "cover" })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const width = info.width;
    // Apply Laplacian-like kernel to detect noise
    let sum = 0;
    let sumSq = 0;
    let count = 0;
    for (let y = 1; y < info.height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const laplacian =
          -4 * data[idx] + data[idx - 1] + data[idx + 1] +
          data[idx - width] + data[idx + width];
        sum += laplacian;
        sumSq += laplacian * laplacian;
        count++;
      }
    }
    const mean = sum / count;
    const variance = sumSq / count - mean * mean;

    // Real photos: variance typically 200-2000+
    // AI images: variance typically <100
    let score: number;
    if (variance < 50) score = 90;
    else if (variance < 150) score = 70;
    else if (variance < 400) score = 45;
    else if (variance < 800) score = 25;
    else score = 10;

    return {
      signal: "Noise Pattern", score: clamp(score), contribution: 0.2,
      description: variance < 150
        ? `Very low pixel noise (variance=${variance.toFixed(0)}) — unnaturally smooth, typical of AI.`
        : `Natural noise levels detected (variance=${variance.toFixed(0)}) — consistent with a real photo.`,
    };
  } catch {
    return { signal: "Noise Pattern", score: 50, contribution: 0.2, description: "Could not analyze noise patterns." };
  }
}

// ── Signal 3: Color Palette Uniformity ───────────────────────────────
// AI images tend to have smoother, more uniform color distributions.
async function analyzeColorUniformity(buffer: Buffer): Promise<SignalResult> {
  try {
    const { data } = await sharp(buffer)
      .resize(128, 128, { fit: "cover" })
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Build simplified color histogram (quantize to 32 bins per channel)
    const bins = 32;
    const histogram = new Array(bins).fill(0);
    for (let i = 0; i < data.length; i += 3) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const luma = Math.floor((0.299 * r + 0.587 * g + 0.114 * b) / 8);
      histogram[Math.min(luma, bins - 1)]++;
    }

    // Compute entropy
    const totalPixels = data.length / 3;
    let entropy = 0;
    for (const count of histogram) {
      if (count > 0) {
        const p = count / totalPixels;
        entropy -= p * Math.log2(p);
      }
    }

    // Low entropy = uniform distribution = AI-like
    // Natural images: entropy ~3.5–4.5, AI: ~2.0–3.0
    let score: number;
    if (entropy < 2.5) score = 85;
    else if (entropy < 3.2) score = 65;
    else if (entropy < 3.8) score = 40;
    else if (entropy < 4.2) score = 25;
    else score = 10;

    return {
      signal: "Color Uniformity", score: clamp(score), contribution: 0.2,
      description: entropy < 3.2
        ? `Low color entropy (${entropy.toFixed(2)}) — smooth color distribution typical of AI.`
        : `Natural color distribution (entropy=${entropy.toFixed(2)}) — consistent with real photography.`,
    };
  } catch {
    return { signal: "Color Uniformity", score: 50, contribution: 0.2, description: "Could not analyze color distribution." };
  }
}

// ── Signal 4: Edge Regularity ────────────────────────────────────────
// AI images have suspiciously smooth edges. Low edge gradient variance = AI.
async function analyzeEdgeRegularity(buffer: Buffer): Promise<SignalResult> {
  try {
    const { data, info } = await sharp(buffer)
      .grayscale()
      .resize(256, 256, { fit: "cover" })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const width = info.width;
    // Sobel-like edge detection
    const edgeMagnitudes: number[] = [];
    for (let y = 1; y < info.height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const gx = -data[idx - width - 1] + data[idx - width + 1]
          - 2 * data[idx - 1] + 2 * data[idx + 1]
          - data[idx + width - 1] + data[idx + width + 1];
        const gy = -data[idx - width - 1] - 2 * data[idx - width] - data[idx - width + 1]
          + data[idx + width - 1] + 2 * data[idx + width] + data[idx + width + 1];
        edgeMagnitudes.push(Math.sqrt(gx * gx + gy * gy));
      }
    }

    // Compute variance of edge magnitudes
    const mean = edgeMagnitudes.reduce((a, b) => a + b, 0) / edgeMagnitudes.length;
    const variance = edgeMagnitudes.reduce((s, v) => s + (v - mean) ** 2, 0) / edgeMagnitudes.length;
    const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;

    let score: number;
    if (cv < 0.5) score = 85;
    else if (cv < 0.8) score = 65;
    else if (cv < 1.2) score = 40;
    else if (cv < 1.6) score = 25;
    else score = 10;

    return {
      signal: "Edge Regularity", score: clamp(score), contribution: 0.2,
      description: cv < 0.8
        ? `Very regular edge patterns (CV=${cv.toFixed(2)}) — suspiciously smooth, typical of AI.`
        : `Natural edge variation (CV=${cv.toFixed(2)}) — consistent with real photography.`,
    };
  } catch {
    return { signal: "Edge Regularity", score: 50, contribution: 0.2, description: "Could not analyze edge patterns." };
  }
}

// ── Signal 5: DCT Frequency Analysis ─────────────────────────────────
// AI images lack high-frequency noise present in real photos.
async function analyzeDCTFrequency(buffer: Buffer): Promise<SignalResult> {
  try {
    const { data, info } = await sharp(buffer)
      .grayscale()
      .resize(256, 256, { fit: "cover" })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const width = info.width;
    // Simplified: measure high-frequency content via adjacent pixel differences
    let lowFreqEnergy = 0;
    let highFreqEnergy = 0;
    const blockSize = 8;
    for (let by = 0; by < info.height - blockSize; by += blockSize) {
      for (let bx = 0; bx < width - blockSize; bx += blockSize) {
        let blockDiffSum = 0;
        let blockAvg = 0;
        let count = 0;
        for (let y = by; y < by + blockSize; y++) {
          for (let x = bx; x < bx + blockSize - 1; x++) {
            const idx = y * width + x;
            blockDiffSum += Math.abs(data[idx] - data[idx + 1]);
            blockAvg += data[idx];
            count++;
          }
        }
        blockAvg /= count;
        highFreqEnergy += blockDiffSum;
        lowFreqEnergy += blockAvg * count;
      }
    }

    const ratio = lowFreqEnergy > 0 ? highFreqEnergy / lowFreqEnergy : 0;

    let score: number;
    if (ratio < 0.02) score = 90;
    else if (ratio < 0.05) score = 70;
    else if (ratio < 0.1) score = 45;
    else if (ratio < 0.15) score = 25;
    else score = 10;

    return {
      signal: "DCT Frequency", score: clamp(score), contribution: 0.15,
      description: ratio < 0.05
        ? `Low high-frequency content (ratio=${ratio.toFixed(3)}) — lacking natural photo noise.`
        : `Normal frequency distribution (ratio=${ratio.toFixed(3)}) — consistent with real photos.`,
    };
  } catch {
    return { signal: "DCT Frequency", score: 50, contribution: 0.15, description: "Could not analyze frequency content." };
  }
}

// ── Main analyzer ────────────────────────────────────────────────────

export async function analyzeImage(buffer: Buffer): Promise<AnalysisResult> {
  const signals = await Promise.all([
    analyzeExifMetadata(buffer),
    analyzeNoisePattern(buffer),
    analyzeColorUniformity(buffer),
    analyzeEdgeRegularity(buffer),
    analyzeDCTFrequency(buffer),
  ]);

  const totalWeight = signals.reduce((sum, s) => sum + s.contribution, 0);
  const weightedScore = signals.reduce((sum, s) => sum + s.score * s.contribution, 0) / totalWeight;
  return { score: clamp(weightedScore), reasoning: signals };
}
