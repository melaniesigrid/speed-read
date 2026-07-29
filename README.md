# RSVP Reader

**A focused speed-reader. Paste an article or drop in a PDF/EPUB and read it one
word at a time — each word anchored on the letter your eye lands on, so your gaze
never has to move.**

RSVP (_Rapid Serial Visual Presentation_) flashes text word by word in a fixed
spot. Because your eyes stop jumping across lines, you can comfortably run well
past normal reading speed. This repo is a small monorepo with a careful,
framework-agnostic engine plus a polished web app on top of it.

![The RSVP reader: the word “The” shown large with its “h” anchored in amber, focal guides above and below, and play / speed / position controls beneath.](docs/screenshot.png)

## What it does

- **Read anything you paste or upload** — plain text, Markdown, PDF, or EPUB.
  Files are parsed **entirely on your device**; nothing is uploaded.
- **One word at a time, anchored** — each word is shown at a fixed focal point
  with its _Optimal Recognition Point_ letter highlighted (colour **+** weight
  **+** underline, never colour alone).
- **Tune the pace** — 100–800 WPM, with longer dwell on long words and natural
  pauses at clauses and sentence ends. Timing is drift-corrected, not a naive
  interval.
- **Full transport** — play / pause, rewind, restart, scrub to any word, and
  change speed mid-read without losing your place.
- **Resumes where you stopped** — your document, position, and speed are saved
  locally.
- **Accessible by default** — honours `prefers-reduced-motion` (auto-advance off,
  manual word-stepping instead), full keyboard control, and a non-flashing
  full-text view for screen readers.

## Quick start

Requires **Node 18+**. From the repo root:

```bash
npm install
npm run dev
```

Then open the app at **http://localhost:5173**. Paste text or drop a PDF/EPUB and
press **Play**.

Keyboard once a document is loaded:

- <kbd>Space</kbd> play/pause
- <kbd>←</kbd>/<kbd>→</kbd> seek backward/forward
- <kbd>↑</kbd>/<kbd>↓</kbd> increase/decrease speed

### Useful commands

```bash
npm test          # run the engine's unit tests
npm run typecheck # strict type-check every package
npm run build     # production build of the web app
npm run preview   # serve the production build
```

## How it's laid out

```
packages/
├─ core/    @rsvp/core — the engine (no UI): tokenizer, ORP anchor,
│           timing scheduler, drift-free playback state machine. 40 unit tests.
├─ web/     @rsvp/web  — the React + Vite reader you run above.
└─ mobile/  planned React Native layer on the same core (see its README —
            deliberately not built yet; some RN runtime APIs are unverified).
```

The engine is intentionally headless and portable so the same tokenizer, anchor
logic, and scheduler can later back a mobile app. See
[packages/core/README.md](packages/core/README.md) for the API and design notes.

## Project roadmap

This project is growing into a mobile-first RSVP reader with research-backed
defaults, a responsive web UI, and a clean production build deployed from the
`gh-pages` branch.

- `TODO.md`: active work list and planned features.
- `RESEARCH.md`: design and reading science notes.
- `packages/web`: current mobile-first web reader.

## Research and design

This app is built from a practical design perspective:

- RSVP as a focused reading mode, not a magical speed-reading solution.
- ORP anchoring that highlights the optimal recognition point without relying
  on colour alone.
- Mobile-first controls and accessible fallback views for reduced-motion users.

## Honest framing (please read)

This is built to be useful **and** truthful about its limits:

- **No comprehension score.** The research on speed-reading and comprehension is
  genuinely disputed; the app does not show a number it cannot back. Stats (a
  later increment) are derived only from recorded events, never estimated.
- **The anchor position and pacing are tunable heuristics, not validated reading
  science.** They're exposed as options to test against real reading, not shipped
  as established constants.
- **PDF/EPUB extraction has limits.** pdf.js reads a PDF's text layer (scanned,
  image-only PDFs yield little — no OCR). EPUB markup is flattened to plain text.
- **Only read content you have the rights to.** Converting full books or paywalled
  articles raises real copyright questions — prefer your own or properly licensed
  text.
- **Typeface is a deliberate TODO.** The reader uses a refined system stack; a
  distinctive _licensed_ display face is a later choice, so no unlicensed font is
  bundled.

## Status

- ✅ Engine — built, tested (40 passing), typechecks strict.
- ✅ Web app — paste + `.txt`/`.md`/PDF/EPUB upload, full reader, accessibility
  gates, local resume. Verified running in-browser.
- ⏳ Mobile — scaffolded, not implemented (runtime caveats to verify first).
- ⏳ Next up — multi-document library + the events-based stats/streaks layer that
  `core/persistence.ts` already defines the seam for.
