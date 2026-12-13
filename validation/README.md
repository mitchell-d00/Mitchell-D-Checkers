# Mitchell D Checkers · first development qualification

Reviewed 13 December 2026. The first two-game source is retained in commit
`86d7a1e` in this repository's branch history. Chinese checkers and Chess palette
options were added separately, with earlier runs retained.

- Twelve native checkers/tic-tac-toe groups passed: captures, forced chains,
  crowning, backward king moves, no-move wins, repetition/quiet-move draws,
  24 seeded playouts and exhaustive full-tree tic-tac-toe defence as either side.
- Seven Chinese-checkers groups passed: unique 121-hole geometry, six camps,
  six-direction steps, multi-hop paths over either side, no captures, all ten
  arrivals, invalid saves and legal computer endpoints. An 80-ply seeded run
  checks every generated hop route's empty landings and occupied midpoints.
- Two Chess-palette/outline-contrast groups passed.
- First two-game HTTP UI run: 92/92 checks across four viewport widths.
- Expanded three-game/Chess-options run: 136/136 across 320, 390, 768 and 1280 CSS
  pixels, including offline worker replies, zoom, game separation and colour
  settings surviving reload.
- Initial direct-file browser attempt stopped before the app loaded because
  managed browser policy blocked `file://`. Those four unexecuted stops remain
  in `browser-first/`. HTTP runs are not reported as direct-file execution.

The browser runner loads the app through local HTTP and disables network during
play. It reenables local HTTP separately for reload checks. These are Chromium
viewport checks; actual iPad hardware, Safari, physical touch usability,
accessibility certification and competitive strength remain unmeasured. The
Chinese-checkers mode is a declared two-player variant, not six-player support.

## Repeat

```sh
node --test tests/*.cjs
node tools/build.mjs --check
python -m pip install playwright==1.62.0
python -m http.server 3000 --bind 127.0.0.1
```

In another terminal, with Chromium installed (override its path if needed):

```sh
python tools/browser_check.py --kind checkers --source . --output /tmp/checkers-qa-new --url http://127.0.0.1:3000/index.html
```

Use a fresh output directory. The runner retains per-viewport assertions,
errors, unexpected network requests, exports, negative imports and unedited
screenshots. Correctness checks, browser runs, hosted CI and live byte readback
are separate observations. Nothing here is a rating or a comparative benchmark.

Final source qualification repeated the expanded suite with the same 136/136 assertions. Exact source hashes and full commit are in `source-freeze.json`.
