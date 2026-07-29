import { TokenStream, Token, PlayerState, PlaybackStatus } from "./types.js";
import { TimingOptions, buildSchedule, indexAtElapsed } from "./timing.js";

/**
 * A monotonic clock returning milliseconds. Injected for portability + testing.
 * On the web, `performance.now()` is appropriate; in tests a fake clock is used.
 */
export type Clock = () => number;

/**
 * Drives repeated callbacks (one per animation frame, typically). Injected so the
 * core stays framework-agnostic and unit-testable with a manual ticker.
 */
export interface Ticker {
  start(cb: () => void): void;
  stop(): void;
}

const defaultClock: Clock = () =>
  typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now();

export interface RsvpPlayerOptions {
  timing: Omit<TimingOptions, "wpm"> & { wpm: number };
  clock?: Clock;
  ticker: Ticker;
}

type Listener = (state: PlayerState) => void;

/**
 * Playback state machine.
 *
 * Position model: we track `elapsedAtAnchor` (reading-time consumed up to the
 * last anchor point) and `anchorTimestamp` (wall-clock time at that anchor). On
 * each tick, elapsed = elapsedAtAnchor + (clock() - anchorTimestamp), and the
 * current token is derived from the cumulative schedule. This makes pause/resume
 * and WPM changes exact, and prevents drift accumulation.
 *
 * Resume is token-exact: the resume point is simply `state.index`.
 */
export class RsvpPlayer {
  private stream: TokenStream;
  private timing: TimingOptions;
  private clock: Clock;
  private ticker: Ticker;

  private schedule: number[];
  private listeners = new Set<Listener>();

  private status: PlaybackStatus = "idle";
  private index = 0;
  private elapsedAtAnchor = 0;
  private anchorTimestamp = 0;

  constructor(stream: TokenStream, options: RsvpPlayerOptions) {
    this.stream = stream;
    this.timing = { ...options.timing };
    this.clock = options.clock ?? defaultClock;
    this.ticker = options.ticker;
    this.schedule = buildSchedule(stream.tokens, this.timing);
  }

  // --- introspection ---------------------------------------------------------

  getState(): PlayerState {
    return {
      status: this.status,
      index: this.index,
      wpm: this.timing.wpm,
      total: this.stream.tokens.length,
    };
  }

  getCurrentToken(): Token | undefined {
    return this.stream.tokens[this.index];
  }

  /** Token-level position for persistence/resume. */
  getResumePoint(): { index: number } {
    return { index: this.index };
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // --- controls --------------------------------------------------------------

  play(): void {
    if (this.stream.tokens.length === 0) return;
    if (this.status === "playing" || this.status === "finished") return;
    this.anchorTimestamp = this.clock();
    this.status = "playing";
    this.emit();
    this.ticker.start(() => this.tick());
  }

  pause(): void {
    if (this.status !== "playing") return;
    this.elapsedAtAnchor += this.clock() - this.anchorTimestamp;
    this.status = "paused";
    this.ticker.stop();
    this.emit();
  }

  toggle(): void {
    if (this.status === "playing") this.pause();
    else this.play();
  }

  /** Jump to an absolute token index. Keeps playing if already playing. */
  seekTo(target: number): void {
    const total = this.stream.tokens.length;
    if (total === 0) return;
    const clamped = Math.max(0, Math.min(target, total - 1));
    this.index = clamped;
    this.elapsedAtAnchor = clamped > 0 ? this.schedule[clamped - 1] : 0;
    this.anchorTimestamp = this.clock();
    if (this.status === "finished") this.status = "paused";
    this.emit();
  }

  /** Step back by `count` tokens (default 5) — a "rewind" control. */
  rewind(count = 5): void {
    this.seekTo(this.index - count);
  }

  restart(): void {
    this.seekTo(0);
  }

  /**
   * Change WPM mid-playback. Rebuilds the schedule and re-anchors at the current
   * token so the displayed word is preserved and only the pace forward changes.
   */
  setWpm(wpm: number): void {
    if (wpm <= 0) throw new Error("wpm must be > 0");
    this.timing = { ...this.timing, wpm };
    this.schedule = buildSchedule(this.stream.tokens, this.timing);
    this.elapsedAtAnchor = this.index > 0 ? this.schedule[this.index - 1] : 0;
    this.anchorTimestamp = this.clock();
    this.emit();
  }

  setTimingOptions(options: Omit<TimingOptions, "wpm">): void {
    this.timing = { ...this.timing, ...options };
    this.schedule = buildSchedule(this.stream.tokens, this.timing);
    this.elapsedAtAnchor = this.index > 0 ? this.schedule[this.index - 1] : 0;
    this.anchorTimestamp = this.clock();
    this.emit();
  }

  getTotalTime(): number {
    return this.schedule[this.schedule.length - 1] ?? 0;
  }

  getElapsedTime(): number {
    const extra =
      this.status === "playing" ? this.clock() - this.anchorTimestamp : 0;
    return Math.max(0, this.elapsedAtAnchor + extra);
  }

  // --- internals -------------------------------------------------------------

  /** Public for unit testing with a manual ticker; harmless to call directly. */
  tick(): void {
    if (this.status !== "playing") return;
    const elapsed =
      this.elapsedAtAnchor + (this.clock() - this.anchorTimestamp);
    const idx = indexAtElapsed(this.schedule, elapsed);

    if (idx >= this.stream.tokens.length) {
      this.index = this.stream.tokens.length - 1; // keep last word visible
      this.status = "finished";
      this.ticker.stop();
      this.emit();
      return;
    }
    if (idx !== this.index) {
      this.index = idx;
      this.emit();
    }
  }

  private emit(): void {
    const snapshot = this.getState();
    for (const l of this.listeners) l(snapshot);
  }
}
