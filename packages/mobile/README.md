# @rsvp/mobile — planned, not yet built

This is an intentional placeholder, not a working app. The shared engine
(`@rsvp/core`) is framework-agnostic specifically so a React Native / Expo view
layer can sit on the same tokenizer, ORP logic, timing scheduler, and playback
state machine that the web app uses.

It is **not implemented yet, on purpose.** Two runtime assumptions the core
depends on are unverified on React Native's Hermes engine, and per this project's
honesty rules we don't build around unverified APIs:

1. **`requestAnimationFrame`** — the core's browser ticker (`createRafTicker`)
   relies on it. RN provides an rAF, but its timing characteristics under load on
   a real device need measuring before the drift-free scheduler can be trusted
   there. A native-driver or `setInterval`-with-timestamp ticker may be needed
   instead — verify on target hardware.
2. **`Intl.Segmenter`** — only relevant if we move ORP from code-point to true
   grapheme-cluster handling. Availability in current Hermes is uncertain; confirm
   against current docs before depending on it.

## When it's built, the shape is:

- A custom `Ticker` implementation for RN (instead of `createRafTicker`), injected
  into `RsvpPlayer` exactly like the web app does.
- A native reader view rendering the same `{ pre, anchor, post }` split from
  `token.text` / `token.orp`.
- File ingestion via an RN document-picker + on-device PDF/EPUB parsing — the
  specific libraries must be confirmed to exist and work on-device before use.
- The same `prefers-reduced-motion` / manual-advance accessibility gates, mapped
  to the OS "reduce motion" setting.

Until those are verified, the web app in `../web` is the usable build.
