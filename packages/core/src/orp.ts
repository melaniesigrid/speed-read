/**
 * Optimal Recognition Point (ORP) anchor calculation.
 *
 * IMPORTANT — honesty note: the exact ORP-positioning rule is NOT a verified
 * constant. The idea of an anchor slightly left of a word's centre is associated
 * with the Spritz approach, but I do not have a verifiable published formula to
 * cite, and the brief explicitly says to treat any specific positioning rule as
 * a heuristic to derive and TEST empirically. The defaults below are therefore a
 * tunable starting point, not a claim of correctness. Adjust `pivotFraction` and
 * `maxPivotIndex` against real reader testing before treating them as settled.
 *
 * The return value is a CODE-POINT index. A renderer should split with
 * `Array.from(word)` and highlight `chars[orp]`. This survives surrogate pairs
 * (emoji) but does NOT merge combining marks into grapheme clusters. If you need
 * true grapheme handling, `Intl.Segmenter` is the standard API — but verify its
 * availability on your target runtimes first (I am not certain it is supported in
 * React Native's Hermes engine; confirm in current docs before relying on it).
 */
export interface OrpOptions {
  /** Fraction of the word (0..1) the anchor sits at. Heuristic default 0.3. */
  pivotFraction?: number;
  /** Upper bound on the anchor index, so it does not drift right on long words. Heuristic default 4. */
  maxPivotIndex?: number;
}

const DEFAULT_PIVOT_FRACTION = 0.3;
const DEFAULT_MAX_PIVOT_INDEX = 4;

export function computeOrp(word: string, opts: OrpOptions = {}): number {
  const chars = Array.from(word); // code-point aware
  const n = chars.length;
  if (n <= 1) return 0;

  const fraction = opts.pivotFraction ?? DEFAULT_PIVOT_FRACTION;
  const maxIndex = opts.maxPivotIndex ?? DEFAULT_MAX_PIVOT_INDEX;

  const raw = Math.round((n - 1) * fraction);
  return Math.min(raw, maxIndex, n - 1);
}
