/**
 * Core data model for the RSVP reader.
 *
 * Design notes (honest framing):
 * - All character offsets (`start`, `end`) are UTF-16 code-unit indices into the
 *   original `source` string, so `source.slice(start, end)` reproduces the token
 *   text exactly. They are NOT code-point or grapheme indices.
 * - `orp` is a CODE-POINT index (see orp.ts), so a renderer must split the word
 *   with `Array.from(text)` before highlighting `chars[orp]`. This is to survive
 *   surrogate pairs (e.g. emoji). It does not yet account for full grapheme
 *   clusters (combining marks); see orp.ts for the verify-this note.
 */
export interface Token {
  /** Zero-based position in the displayable token stream. */
  index: number;
  /** The word shown in the reader (a maximal run of non-whitespace characters). */
  text: string;
  /** Inclusive start offset into the original source string (UTF-16 code units). */
  start: number;
  /** Exclusive end offset into the original source string (UTF-16 code units). */
  end: number;
  /** Whitespace that followed this token in the source (preserved for lossless round-trip). */
  trailing: string;
  /** Code-point index of the ORP anchor character within `text`. */
  orp: number;
  /**
   * True if the token's last significant character is sentence-ending (. ! ? …).
   * Heuristic: this over-triggers on abbreviations like "U.S.A." — see tokenize.ts.
   */
  endsSentence: boolean;
  /** True if the token's last significant character is clause-ending (, ; : — –). */
  endsClause: boolean;
}

export interface TokenStream {
  tokens: Token[];
  /** Whitespace/characters that preceded the first token (preserved for round-trip). */
  leading: string;
  /** The original source text, retained so offsets stay meaningful. */
  source: string;
}

export type PlaybackStatus = "idle" | "playing" | "paused" | "finished";

export interface PlayerState {
  status: PlaybackStatus;
  /** Index of the currently displayed token. */
  index: number;
  wpm: number;
  /** Total number of tokens in the stream. */
  total: number;
}
