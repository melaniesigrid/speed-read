import type { RsvpController } from "./useRsvpPlayer.js";

interface ControlsProps {
  controller: RsvpController;
  wpm: number;
  onWpmChange: (wpm: number) => void;
  /** When true, auto-advance is disabled and the user steps word-by-word. */
  manualMode: boolean;
  disabled: boolean;
}

export const WPM_MIN = 100;
export const WPM_MAX = 800;

export function Controls({ controller, wpm, onWpmChange, manualMode, disabled }: ControlsProps) {
  const { state, toggle, rewind, restart, stepNext, stepPrev } = controller;
  const playing = state.status === "playing";
  const atEnd = state.total > 0 && state.index >= state.total - 1;

  return (
    <div className="controls">
      <div className="controls__group">
        {manualMode ? (
          <>
            <button
              className="btn"
              onClick={stepPrev}
              disabled={disabled || state.index === 0}
            >
              ‹ Prev
            </button>
            <button
              className="btn btn--primary"
              onClick={stepNext}
              disabled={disabled || atEnd}
            >
              Next word ›
            </button>
          </>
        ) : (
          <>
            <button className="btn" onClick={() => rewind()} disabled={disabled}>
              ↺ Back 5
            </button>
            <button
              className="btn btn--primary"
              onClick={toggle}
              disabled={disabled}
              aria-pressed={playing}
            >
              {playing ? "Pause" : atEnd ? "Replay" : "Play"}
            </button>
          </>
        )}
        <button className="btn" onClick={restart} disabled={disabled}>
          Restart
        </button>
      </div>

      <div className="spacer" />

      <label className="wpm">
        <span>Speed</span>
        <input
          type="range"
          min={WPM_MIN}
          max={WPM_MAX}
          step={10}
          value={wpm}
          disabled={disabled}
          aria-label="Words per minute"
          onChange={(e) => onWpmChange(Number(e.target.value))}
        />
        <span className="wpm__value">
          <b>{wpm}</b> wpm
        </span>
      </label>
    </div>
  );
}
