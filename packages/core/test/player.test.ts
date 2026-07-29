import { describe, it, expect, beforeEach } from "vitest";
import { tokenize } from "../src/tokenize.js";
import { RsvpPlayer, Ticker, Clock } from "../src/player.js";

/** Manual ticker: stores the callback so the test can fire ticks deterministically. */
function makeManualTicker(): Ticker & { fire(): void; isRunning(): boolean } {
  let cb: (() => void) | null = null;
  let running = false;
  return {
    start(c) {
      cb = c;
      running = true;
    },
    stop() {
      running = false;
    },
    fire() {
      if (running && cb) cb();
    },
    isRunning() {
      return running;
    },
  };
}

describe("RsvpPlayer", () => {
  // 3 plain four-letter words => 200ms each at 300 wpm; schedule [200,400,600].
  const stream = tokenize("alfa bravo delta");
  let now: number;
  let clock: Clock;
  let ticker: ReturnType<typeof makeManualTicker>;
  let player: RsvpPlayer;

  beforeEach(() => {
    now = 0;
    clock = () => now;
    ticker = makeManualTicker();
    player = new RsvpPlayer(stream, { timing: { wpm: 300 }, clock, ticker });
  });

  it("starts idle at index 0", () => {
    expect(player.getState()).toMatchObject({
      status: "idle",
      index: 0,
      total: 3,
    });
    expect(player.getCurrentToken()?.text).toBe("alfa");
  });

  it("advances tokens as wall-clock elapses (drift-corrected)", () => {
    player.play();
    expect(player.getState().status).toBe("playing");

    now = 0;
    ticker.fire();
    expect(player.getState().index).toBe(0);

    now = 250; // past 200 -> token 1
    ticker.fire();
    expect(player.getState().index).toBe(1);

    now = 450; // past 400 -> token 2
    ticker.fire();
    expect(player.getState().index).toBe(2);
  });

  it("finishes at the end and keeps the last word visible", () => {
    player.play();
    now = 700; // past 600
    ticker.fire();
    expect(player.getState()).toMatchObject({ status: "finished", index: 2 });
    expect(ticker.isRunning()).toBe(false);
  });

  it("pause preserves position; resume continues from the same elapsed", () => {
    player.play();
    now = 250;
    ticker.fire();
    expect(player.getState().index).toBe(1);

    now = 300;
    player.pause();
    expect(player.getState().status).toBe("paused");

    // Long real-time gap while paused must NOT advance the reader.
    now = 10000;
    player.play();
    ticker.fire();
    expect(player.getState().index).toBe(1); // resumed exactly where paused

    now = 10150; // +150 reading-time from elapsed 300 -> 450 -> token 2
    ticker.fire();
    expect(player.getState().index).toBe(2);
  });

  it("setWpm preserves the current word and re-times forward", () => {
    player.play();
    now = 250;
    ticker.fire();
    expect(player.getState().index).toBe(1);

    now = 300;
    player.setWpm(600); // base now 100ms; schedule [100,200,300]; anchor at token 1
    expect(player.getState().index).toBe(1);

    now = 300;
    ticker.fire();
    expect(player.getState().index).toBe(1);

    now = 450; // +150 from anchored elapsed(100) -> 250 -> token 2
    ticker.fire();
    expect(player.getState().index).toBe(2);
  });

  it("updates the timing options while preserving current index", () => {
    player.play();
    now = 250;
    ticker.fire();
    expect(player.getState().index).toBe(1);

    player.setTimingOptions({
      clausePauseFactor: 2.0,
      sentencePauseFactor: 2.5,
      longWordFactor: 0.1,
    });
    expect(player.getState().index).toBe(1);

    now = 300;
    ticker.fire();
    expect(player.getState().index).toBe(1);
  });

  it("reports elapsed reading time correctly", () => {
    player.play();
    now = 250;
    ticker.fire();
    expect(player.getElapsedTime()).toBe(250);

    now = 450;
    ticker.fire();
    expect(player.getElapsedTime()).toBe(450);

    player.pause();
    now = 1000;
    expect(player.getElapsedTime()).toBe(450);
  });

  it("seekTo and rewind move to exact token positions", () => {
    player.seekTo(2);
    expect(player.getResumePoint()).toEqual({ index: 2 });
    player.rewind(1);
    expect(player.getResumePoint()).toEqual({ index: 1 });
    player.seekTo(999);
    expect(player.getResumePoint()).toEqual({ index: 2 }); // clamped
    player.seekTo(-5);
    expect(player.getResumePoint()).toEqual({ index: 0 }); // clamped
  });

  it("notifies subscribers on state change", () => {
    const states: number[] = [];
    const unsub = player.subscribe((s) => states.push(s.index));
    player.play();
    now = 250;
    ticker.fire();
    unsub();
    expect(states).toContain(1);
  });

  it("does nothing on an empty stream", () => {
    const empty = new RsvpPlayer(tokenize(""), {
      timing: { wpm: 300 },
      clock,
      ticker,
    });
    empty.play();
    expect(empty.getState().status).toBe("idle");
    expect(empty.getCurrentToken()).toBeUndefined();
  });
});
