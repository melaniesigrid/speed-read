/*
 * Lightweight local-first persistence for the web app.
 *
 * v1 keeps the single most-recent document and a token-exact resume index in
 * localStorage, so a reload drops you back where you were. This deliberately
 * mirrors the shape of @rsvp/core's ReadingPosition seam; a fuller multi-document
 * store + session stats (streaks, words-read) is the next increment.
 */
export interface SavedSession {
  title: string;
  text: string;
  /** Token-exact resume position from RsvpPlayer.getResumePoint(). */
  index: number;
  wpm: number;
  timingPreset?: string;
  manualOverride?: boolean | null;
  updatedAt: number;
}

const KEY = "rsvp.session.v1";

export function loadSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedSession>;
    if (typeof parsed.text !== "string" || typeof parsed.index !== "number")
      return null;
    return {
      title: parsed.title ?? "Untitled",
      text: parsed.text,
      index: parsed.index,
      wpm: typeof parsed.wpm === "number" ? parsed.wpm : 320,
      timingPreset:
        typeof parsed.timingPreset === "string"
          ? parsed.timingPreset
          : undefined,
      manualOverride:
        typeof parsed.manualOverride === "boolean"
          ? parsed.manualOverride
          : null,
      updatedAt: parsed.updatedAt ?? 0,
    };
  } catch {
    return null;
  }
}

export function saveSession(session: SavedSession): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Storage may be unavailable (private mode / quota). Resume is a nicety, not
    // a guarantee — fail silently rather than interrupt reading.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
