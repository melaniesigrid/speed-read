# @rsvp/core

**The framework-agnostic engine behind the RSVP reader.** No UI, no DOM — pure
logic that the web app (and a future React Native app) sit on top of.

It turns text into a stream of words, picks the letter to anchor each word on
(the ORP), schedules how long each word stays on screen, and drives
play / pause / rewind / speed changes without clock drift.

## Modules

| Module            | Responsibility                                                        |
| ----------------- | --------------------------------------------------------------------- |
| `tokenize.ts`     | Lossless, Unicode-aware tokenizer (+ `detokenize` round-trip).        |
| `orp.ts`          | ORP anchor index (heuristic, tunable, code-point aware).              |
| `timing.ts`       | Per-token dwell + cumulative schedule + elapsed→index lookup.         |
| `player.ts`       | Playback state machine (play/pause/seek/rewind/setWpm), drift-free.   |
| `tickers.ts`      | `requestAnimationFrame` ticker for the browser (separate, optional).  |
| `persistence.ts`  | Interface only — local-first now, cloud sync layers in later.         |
| `types.ts`        | Shared data model (`Token`, `TokenStream`, `PlayerState`).            |

## Develop

```bash
npm run build      # tsc -> dist/ (what the web app imports)
npm test           # 40 unit tests (vitest)
npm run typecheck  # tsc --noEmit, strict
```

## Use

```ts
import { tokenize, RsvpPlayer, createRafTicker } from "@rsvp/core";

const stream = tokenize("Reading one word at a time, anchored at the ORP.");
const player = new RsvpPlayer(stream, {
  timing: { wpm: 400 },
  ticker: createRafTicker(), // browser; tests inject a manual ticker
});

player.subscribe((state) => {
  const token = stream.tokens[state.index];
  // split with Array.from(token.text), highlight chars[token.orp]
});

player.play();
```

## Grounded vs. heuristic (read before trusting numbers)

**Grounded / mechanical:** lossless tokenization, code-point-safe indexing, base
dwell = `60000 / wpm`, drift-corrected scheduling, token-exact resume.

**Heuristic — tunable, not authoritative:**

- The ORP position (`pivotFraction` 0.3, `maxPivotIndex` 4) — an anchor rule to
  tune against real reading, not a cited constant.
- All timing factors (long-word penalty, sentence/clause pauses, dwell floor).
- Sentence/clause detection is punctuation-based and **over-flags abbreviations**
  ("U.S.A.") and decimals. Documented, not solved.

## Verify before relying (platform/runtime)

- `Intl.Segmenter` for true grapheme clusters: standard API, but availability in
  React Native's Hermes engine is unconfirmed.
- `requestAnimationFrame` / `performance.now()`: present in browsers; confirm RN
  behaviour on your target.
- Drift-free scheduling is correct by design but not yet empirically profiled —
  measure under real load on target devices.
