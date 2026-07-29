import { useCallback, useEffect, useRef, useState } from "react";
import {
  RsvpPlayer,
  createRafTicker,
  type PlayerState,
  type TokenStream,
  type TimingOptions,
} from "@rsvp/core";

export interface RsvpController {
  state: PlayerState;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  rewind: (count?: number) => void;
  restart: () => void;
  seekTo: (index: number) => void;
  setTimingOptions: (options: Omit<TimingOptions, "wpm">) => void;
  getTotalTimeMs: () => number;
  getElapsedTimeMs: () => number;
  /** Manual single-word steps — used in the reduced-motion / no-auto-advance mode. */
  stepNext: () => void;
  stepPrev: () => void;
}

const idle = (wpm: number): PlayerState => ({
  status: "idle",
  index: 0,
  wpm,
  total: 0,
});

/**
 * Owns an RsvpPlayer instance for the given token stream and mirrors its state
 * into React. The player is rebuilt only when the stream itself changes; WPM
 * changes are applied in place via setWpm so the current word is preserved.
 */
export function useRsvpPlayer(
  stream: TokenStream | null,
  wpm: number,
  startIndex = 0,
  timingOptions: Omit<TimingOptions, "wpm"> = {},
): RsvpController {
  const playerRef = useRef<RsvpPlayer | null>(null);
  const [state, setState] = useState<PlayerState>(() => idle(wpm));

  // startIndex is only meaningful at construction time; capture it in a ref so a
  // later resume value doesn't force the player to rebuild and lose position.
  const startIndexRef = useRef(startIndex);
  startIndexRef.current = startIndex;

  useEffect(() => {
    if (!stream || stream.tokens.length === 0) {
      playerRef.current = null;
      setState(idle(wpm));
      return;
    }
    const player = new RsvpPlayer(stream, {
      timing: { wpm: Math.max(1, wpm), ...timingOptions },
      ticker: createRafTicker(),
    });
    if (startIndexRef.current > 0) player.seekTo(startIndexRef.current);
    playerRef.current = player;
    setState(player.getState());
    const unsubscribe = player.subscribe(setState);
    return () => {
      player.pause();
      unsubscribe();
      playerRef.current = null;
    };
    // Rebuild only on stream change — wpm is synced by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream]);

  useEffect(() => {
    if (wpm > 0) playerRef.current?.setWpm(wpm);
  }, [wpm]);

  useEffect(() => {
    if (stream && stream.tokens.length > 0) {
      playerRef.current?.setTimingOptions(timingOptions);
    }
  }, [timingOptions, stream]);

  const play = useCallback(() => playerRef.current?.play(), []);
  const pause = useCallback(() => playerRef.current?.pause(), []);
  const toggle = useCallback(() => playerRef.current?.toggle(), []);
  const rewind = useCallback(
    (count?: number) => playerRef.current?.rewind(count),
    [],
  );
  const restart = useCallback(() => playerRef.current?.restart(), []);
  const seekTo = useCallback(
    (index: number) => playerRef.current?.seekTo(index),
    [],
  );
  const setTimingOptions = useCallback(
    (options: Omit<TimingOptions, "wpm">) =>
      playerRef.current?.setTimingOptions(options),
    [],
  );
  const getTotalTimeMs = useCallback(
    () => playerRef.current?.getTotalTime() ?? 0,
    [],
  );
  const getElapsedTimeMs = useCallback(
    () => playerRef.current?.getElapsedTime() ?? 0,
    [],
  );
  const stepNext = useCallback(() => {
    const p = playerRef.current;
    if (p) p.seekTo(p.getState().index + 1);
  }, []);
  const stepPrev = useCallback(() => {
    const p = playerRef.current;
    if (p) p.seekTo(p.getState().index - 1);
  }, []);

  return {
    state,
    play,
    pause,
    toggle,
    rewind,
    restart,
    seekTo,
    setTimingOptions,
    getTotalTimeMs,
    getElapsedTimeMs,
    stepNext,
    stepPrev,
  };
}
