import { useCallback, useEffect, useMemo, useState } from "react";
import { tokenize } from "@rsvp/core";
import { Reader } from "./reader/Reader.js";
import { Controls, WPM_MAX, WPM_MIN } from "./reader/Controls.js";
import { StaticView } from "./reader/StaticView.js";
import { SourcePanel } from "./SourcePanel.js";
import { useRsvpPlayer } from "./reader/useRsvpPlayer.js";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion.js";
import { clearSession, loadSession, saveSession } from "./persistence.js";

const clampWpm = (w: number) => Math.min(WPM_MAX, Math.max(WPM_MIN, w));

interface Doc {
  text: string;
  title: string;
}

export function App() {
  const reducedMotion = usePrefersReducedMotion();
  const restored = useMemo(() => loadSession(), []);

  const [doc, setDoc] = useState<Doc | null>(
    restored ? { text: restored.text, title: restored.title } : null
  );
  const [wpm, setWpm] = useState(restored?.wpm ?? 320);
  const [resumeIndex, setResumeIndex] = useState(restored?.index ?? 0);
  // null = follow the OS reduced-motion preference; true/false = user override.
  const [manualOverride, setManualOverride] = useState<boolean | null>(null);
  const [showText, setShowText] = useState(false);

  const manualMode = manualOverride ?? reducedMotion;

  const stream = useMemo(() => (doc ? tokenize(doc.text) : null), [doc]);
  const controller = useRsvpPlayer(stream, clampWpm(wpm), resumeIndex);
  const { state } = controller;
  const token = stream?.tokens[state.index];

  const loadDoc = useCallback((text: string, title: string) => {
    setResumeIndex(0);
    setShowText(false);
    setDoc({ text, title });
  }, []);

  const reset = useCallback(() => {
    setDoc(null);
    setResumeIndex(0);
    clearSession();
  }, []);

  // Never auto-advance in manual mode — pause immediately if it gets toggled on.
  useEffect(() => {
    if (manualMode) controller.pause();
  }, [manualMode, controller]);

  // Persist position + speed so a reload resumes where you stopped.
  useEffect(() => {
    if (doc && stream) {
      saveSession({
        title: doc.title,
        text: doc.text,
        index: state.index,
        wpm,
        updatedAt: Date.now(),
      });
    }
  }, [doc, stream, state.index, wpm]);

  // Keyboard controls (ignored while typing in a field).
  useEffect(() => {
    if (!stream) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      switch (e.key) {
        case " ":
          e.preventDefault();
          manualMode ? controller.stepNext() : controller.toggle();
          break;
        case "ArrowRight":
          e.preventDefault();
          manualMode ? controller.stepNext() : controller.rewind(-5);
          break;
        case "ArrowLeft":
          e.preventDefault();
          manualMode ? controller.stepPrev() : controller.rewind(5);
          break;
        case "ArrowUp":
          e.preventDefault();
          setWpm((w) => clampWpm(w + 10));
          break;
        case "ArrowDown":
          e.preventDefault();
          setWpm((w) => clampWpm(w - 10));
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stream, manualMode, controller]);

  return (
    <div className="app">
      <header className="app__header">
        <div>
          <h1 className="app__title">RSVP Reader</h1>
          <p className="app__subtitle">One word at a time, anchored where your eye lands.</p>
        </div>
        {doc && <div className="app__doc" title={doc.title}>{doc.title}</div>}
      </header>

      {!stream ? (
        <SourcePanel onLoad={loadDoc} />
      ) : (
        <>
          <Reader
            token={token}
            total={state.total}
            index={state.index}
            placeholder="Press Play to begin"
            onSeek={controller.seekTo}
          />

          <Controls
            controller={controller}
            wpm={clampWpm(wpm)}
            onWpmChange={(w) => setWpm(clampWpm(w))}
            manualMode={manualMode}
            disabled={state.total === 0}
          />

          <div className="controls">
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={!manualMode}
                onChange={(e) => setManualOverride(!e.target.checked)}
              />
              Auto-advance{" "}
              {reducedMotion && (
                <span className="note">(off by default — you’ve asked for reduced motion)</span>
              )}
            </label>
            <div className="spacer" />
            <button className="btn" onClick={() => setShowText((v) => !v)}>
              {showText ? "Hide full text" : "Show full text"}
            </button>
            <button className="btn" onClick={reset}>
              Load different text
            </button>
          </div>

          {/* Always rendered for assistive tech; visually toggled for everyone else. */}
          <div className={showText ? "" : "sr-only"}>
            <StaticView stream={stream} index={state.index} />
          </div>

          <p
            className="sr-only"
            role="status"
            aria-live="polite"
          >
            {state.status === "playing"
              ? "Playing"
              : state.status === "finished"
              ? "Finished"
              : "Paused"}
            , word {state.index + 1} of {state.total}
          </p>
        </>
      )}

      <footer className="note">
        Text is tokenized and read entirely on your device — nothing is uploaded. The
        anchor position and pacing are tunable heuristics, not validated reading science.
      </footer>
    </div>
  );
}
