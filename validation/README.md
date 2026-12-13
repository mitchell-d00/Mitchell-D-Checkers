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

## Touch and grab follow-up

Interaction work followed Mitchell's direction to use Lords and Domains and
Puzzle Parlour as references. The complete referenced sources, pins and
applicable patterns are described in `interaction-references.json`.

At source `31c68ea13a6244870cf318ceee0c3a42c4741481`, the first touch runner passed
5 checks and stopped on the sixth, a cancellation check. The separate diagnostic
trace shows the preceding reset tap had no click event, so the fixture still
contained one move. Cancellation itself left that move count and board unchanged
and removed the ghost marble. This was an invalid test-baseline assumption,
not an established application cancellation defect. Both initial outputs remain.

The corrected runner compares the board and move count immediately before and
after cancellation. It passed 14/14 touch checks, including grab/drop, cancelled
drag, two-finger zoom, point anchoring, one-finger panning, no accidental move and
normal taps afterward. The full browser suite separately repeated 136/136.
These are Chromium touch-emulation observations, not actual iPad hardware tests.

Pointer-event-capable browsers receive board-specific pinch/pan/grab handling.
Without that API, native panning and the zoom buttons remain available. All
application code and gesture handling stay embedded in the single HTML release.

## Portable save boundary

The complete 2,000-move Chinese-checkers record passed UI import and export
unchanged after network was disabled. Its pretty JSON export is 93,115 bytes,
below the 100,000-byte import cap. Reproduce with the same local server:

```sh
python tools/portability_check.py --url http://127.0.0.1:3000/index.html --output /tmp/checkers-portable-new
```

The fixture contains repeated legally reversible hop cycles. It tests save
transport at the supported move limit, not the quality of a 2,000-move game.

## Publication

Game PR #1 merged at `90dd3c967a53fac25581a5b9badac0bbf028e753`. All hosted
rules/build, browser and touch jobs passed on the candidate and merged main.
The Pages creation API returned HTTP 403 (`Resource not accessible by integration`);
the site was not configured at this closeout. This is a hosting permission
limit, not a successful deployment. See README for the remaining settings step.

### Published successor check · 13 December 2026

Pages activation is complete. The public root returned HTTP 200 and matched
the tested 68,581-byte HTML, SHA-256
`56f358102981cd5efe6b7a80b746e3d98c39831371637d3df8b453264f4eecd2`.
The new replay again passed 21 native groups, 136 browser assertions and
14 touch-emulation checks. See [publication record](publication-20261213/SCOPE.md).
The earlier activation failure remains historical, rather than the current state.

## Optional captures and king-movement clarification

The new checkers setting defaults to compulsory captures. With it off, a
player may make a normal move despite an available capture. A started jump
chain still has to finish, and crowning still ends the turn. Kings have
always had forward and backward moves/captures; the earlier description
incorrectly bundled jump distance into “one square at a time.” The wording
now distinguishes ordinary moves from jumping over a piece.

Each save records its capture rule; earlier saves default to compulsory.
Undo, autosave, named saves, imports, hints and workers use the active game's
rule. A changed setting applies only when starting a new game.

`tools/capture_rule_check.py` reaches a real capture-choice position by legal
play, then tests both rules, save compatibility and mobile input. Repeat:

```sh
python tools/capture_rule_check.py --url http://127.0.0.1:3000/index.html --output /tmp/checkers-rule-new
```

Raw outputs and exact source hashes are retained in `optional-captures/`.
The initial browser attempt found a stale preview listener on port 3000
that returned empty responses. It did not run application assertions.
A separate preview on port 3001 served verified source bytes for the rerun.
No rule test was weakened to work around that environment stop.

### Optional-capture build published

The merged optional-capture build is now verified live: 70,648 bytes,
matching the tested source exactly. Both games publish from main at /.
[Readback and scope](static-publication-20261213/README.md) retain the new
publication separately from the earlier successful build and later empty response.
