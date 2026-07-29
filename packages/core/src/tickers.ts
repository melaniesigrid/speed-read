import { Ticker } from "./player.js";

/**
 * A Ticker backed by requestAnimationFrame, for browser/React-DOM use.
 *
 * Kept in its own module so the core (player.ts) imports cleanly in Node/test
 * environments that have no rAF. `requestAnimationFrame` exists in browsers and
 * React Native provides an implementation, but confirm behaviour on your RN
 * target before relying on it there.
 */
export function createRafTicker(): Ticker {
  let handle = 0;
  let running = false;

  return {
    start(cb: () => void) {
      running = true;
      const loop = () => {
        if (!running) return;
        cb();
        handle = requestAnimationFrame(loop);
      };
      handle = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      if (handle) cancelAnimationFrame(handle);
      handle = 0;
    },
  };
}
