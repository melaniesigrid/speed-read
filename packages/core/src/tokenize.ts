import { Token, TokenStream } from "./types.js";
import { computeOrp, OrpOptions } from "./orp.js";

/**
 * Tokenizer.
 *
 * Strategy (v1): a token is a maximal run of NON-whitespace characters; the
 * whitespace between/around tokens is preserved so the stream round-trips back
 * to the exact source (`detokenize(tokenize(s)) === s`). Whitespace uses JS
 * `\s` (Unicode-aware, includes NBSP and other Unicode separators).
 *
 * Deliberately NOT done here, with reasons:
 * - We do not split internal hyphens or apostrophes, so "well-known", "don't",
 *   "U.S.A." and "3.14" stay single tokens. Optional splitting of very long
 *   hyphenated compounds can be added as a configurable transform later.
 * - Line-break de-hyphenation (a word broken across lines with a trailing "-")
 *   belongs in the PDF/EPUB ingestion layer, not here.
 */

const SENTENCE_ENDERS = new Set([".", "!", "?", "…"]);
const CLAUSE_ENDERS = new Set([",", ";", ":", "—", "–"]);
// Closing wrappers that may sit after the real terminal punctuation.
const TRAILING_WRAPPERS = new Set(['"', "'", ")", "]", "}", "”", "’", "»", "›", "`"]);

const WHITESPACE = /\s/u;

function lastSignificantChar(text: string): string {
  const chars = Array.from(text);
  let k = chars.length - 1;
  while (k >= 0 && TRAILING_WRAPPERS.has(chars[k])) k--;
  return k >= 0 ? chars[k] : "";
}

/**
 * NOTE: `endsSentence` is a heuristic. It cannot distinguish a real sentence end
 * from an abbreviation ("etc.", "U.S.A.") or a decimal — it will over-flag those.
 * Abbreviation detection is genuinely hard; this is documented, not solved.
 */
function classify(text: string): { endsSentence: boolean; endsClause: boolean } {
  const ch = lastSignificantChar(text);
  if (SENTENCE_ENDERS.has(ch)) return { endsSentence: true, endsClause: false };
  if (CLAUSE_ENDERS.has(ch)) return { endsSentence: false, endsClause: true };
  return { endsSentence: false, endsClause: false };
}

export function tokenize(source: string, orpOpts: OrpOptions = {}): TokenStream {
  const tokens: Token[] = [];
  const n = source.length;

  // Leading whitespace before the first token.
  let i = 0;
  while (i < n && WHITESPACE.test(source[i])) i++;
  const leading = source.slice(0, i);

  let index = 0;
  while (i < n) {
    const wordStart = i;
    while (i < n && !WHITESPACE.test(source[i])) i++;
    const wordEnd = i;
    const text = source.slice(wordStart, wordEnd);

    const wsStart = i;
    while (i < n && WHITESPACE.test(source[i])) i++;
    const trailing = source.slice(wsStart, i);

    const { endsSentence, endsClause } = classify(text);
    tokens.push({
      index,
      text,
      start: wordStart,
      end: wordEnd,
      trailing,
      orp: computeOrp(text, orpOpts),
      endsSentence,
      endsClause,
    });
    index++;
  }

  return { tokens, leading, source };
}

/** Reconstructs the original source from a token stream. Round-trip must be exact. */
export function detokenize(stream: TokenStream): string {
  let out = stream.leading;
  for (const t of stream.tokens) out += t.text + t.trailing;
  return out;
}
