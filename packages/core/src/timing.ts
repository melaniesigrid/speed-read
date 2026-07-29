import { Token } from "./types.js";

/**
 * Timing model.
 *
 * Base dwell = 60000 / wpm milliseconds per word. On top of that we add:
 * - extra time for long words, and
 * - a pause multiplier on clause- and sentence-ending tokens.
 *
 * Honesty note: every factor below (longWordFactor, baseWordLength,
 * sentence/clause multipliers) is a HEURISTIC tuning knob, not a value derived
 * from a citable source. They are exposed so they can be tuned against real
 * reading rather than hard-coded as if they were established.
 *
 * Why this shape and not `setInterval`: a naive interval that fires once per word
 * accumulates drift, because timer callbacks are not exact and word durations
 * vary. Instead we precompute a cumulative schedule of absolute "reading-time"
 * offsets (see buildSchedule) and, at playback, map elapsed wall-clock time onto
 * that schedule (see player.ts). Error is then bounded by callback frequency and
 * does NOT accumulate. This timing approach should still be verified under real
 * load on target devices.
 */
export interface TimingOptions {
  wpm: number;
  /** Extra dwell per character beyond baseWordLength, as a fraction of base. Heuristic default 0.05. */
  longWordFactor?: number;
  /** Word length at/under which no long-word penalty applies. Heuristic default 6. */
  baseWordLength?: number;
  /** Multiplier applied to sentence-ending tokens. Heuristic default 2.0. */
  sentencePauseFactor?: number;
  /** Multiplier applied to clause-ending tokens. Heuristic default 1.5. */
  clausePauseFactor?: number;
  /** Floor in ms so very high WPM does not produce sub-perceptible flashes. Heuristic default 60. */
  minDwellMs?: number;
}

export function dwellMs(token: Token, opts: TimingOptions): number {
  if (opts.wpm <= 0) throw new Error("wpm must be > 0");

  const base = 60000 / opts.wpm;
  const len = Array.from(token.text).length;

  const longWordFactor = opts.longWordFactor ?? 0.05;
  const baseWordLength = opts.baseWordLength ?? 6;
  const minDwell = opts.minDwellMs ?? 60;

  let ms = base * (1 + Math.max(0, len - baseWordLength) * longWordFactor);

  if (token.endsSentence) ms *= opts.sentencePauseFactor ?? 2.0;
  else if (token.endsClause) ms *= opts.clausePauseFactor ?? 1.5;

  return Math.max(ms, minDwell);
}

/**
 * Returns, for each token i, the cumulative reading-time (ms) at which that token
 * FINISHES. Strictly increasing. schedule[total-1] is the total reading time.
 */
export function buildSchedule(tokens: Token[], opts: TimingOptions): number[] {
  const ends = new Array<number>(tokens.length);
  let acc = 0;
  for (let i = 0; i < tokens.length; i++) {
    acc += dwellMs(tokens[i], opts);
    ends[i] = acc;
  }
  return ends;
}

/**
 * Given a cumulative `schedule` and elapsed reading-time, returns the index of the
 * token that should currently be displayed. Returns schedule.length when elapsed
 * is past the end (i.e. finished). Binary search; O(log n).
 */
export function indexAtElapsed(schedule: number[], elapsed: number): number {
  let lo = 0;
  let hi = schedule.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (schedule[mid] > elapsed) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
