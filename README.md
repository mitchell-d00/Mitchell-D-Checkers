# Mitchell D Checkers

Three games at one offline-capable table: **Checkers**, **Tic-tac-toe**, and
**Chinese checkers**. Play a friend on the same screen or a local computer.

**[Play Checkers, Tic-tac-toe and Chinese checkers in your browser](https://mitchell-d00.github.io/Mitchell-D-Checkers/)**
· [Source](https://github.com/mitchell-d00/Mitchell-D-Checkers)

## Choose a room

| Game | What you play |
| --- | --- |
| Checkers | American 8×8 rules, twelve men each, compulsory captures by default, optional-capture house mode, multiple jumps and crowned kings. |
| Tic-tac-toe | A separate 3×3 game. Quick plays random legal moves; Club and Challenge search the full tree. |
| Chinese checkers | A full 121-hole star, two players with ten marbles each, steps and multi-hop routes into the opposite triangle. |

All three games keep separate progress. No accounts, purchases, external AI
calls or server inference.

## Make the table yours

- Framed boards, shaped pieces, clear turns, legal destinations, hints and records.
- Full-turn undo, including cancellation of computer work.
- Forced jumps on/off for new checkers games; each save retains its own rule.
- **Ten board palettes and seven piece palettes from Mitchell D Chess**, custom
  colour pickers and contrasting piece outlines.
- Board flip, coordinates, last-move highlighting, light/dark/device appearance,
  sound, animations and reduced-motion support.
- Three local computer settings: Quick, Club and Challenge. Search uses a worker
  when supported; otherwise Quick is used and reported.
- Autosave, twenty named saves, JSON export and legally replayed imports.
- Chinese-checkers pinch zoom up to 300%, finger panning, and marble grab/drop.
  Tap-to-select and zoom buttons remain available.
- Keyboard arrows explore; Enter/Space selects or plays.

Palette values and outline contrast follow
[Mitchell D Chess](https://github.com/mitchell-d00/Mitchell-D-Chess-/blob/facbdb1ab17ef9751fc2abbffc645955db6ddade/src/app/settings.js)
under MIT. Also explore
[Othello](https://mitchell-d00.github.io/AI-Othello/),
[Vegas Baby](https://mitchell-d00.github.io/Vegas-Baby/),
[Puzzle Parlour](https://mitchell-d00.github.io/Puzzle-Parlour/), and
[Nabu](https://nabu-observation-index.games-inc-5395.chatgpt.site/).

Touch tracking adapts the pointer-map, drag threshold and anchored pinch pattern
from [Puzzle Parlour](https://github.com/mitchell-d00/Puzzle-Parlour/blob/490ba918aa703a2a4c3ffe3c0ec4f1a139ba46b0/index.html),
with bounded zoom also informed by [Lords and Domains](https://github.com/mitchell-d00/Lords-and-Domains/blob/345eb43616874726967c64d2b999594497bb4fec/index.html).

## Rules at this table

**Checkers:** Red starts. Men move one square diagonally forward and capture forward. Kings move one
square diagonally forward or backward and can also capture in either direction.
A jump goes over an adjacent opponent and lands in the empty square beyond.

**Forced jumps** starts on: take a capture when one is available. Turn it off
under **Your table**, then press **New game**, for the optional-capture house
rule: you may choose an ordinary legal move instead. In either setting, once
you start a multiple jump, finish its chain with that same piece. Crowning ends the turn. No legal move means a loss.
Club draw rules automatically draw on threefold repetition or forty moves each
without a capture or a man move.

**Tic-tac-toe:** X starts. Three in a row wins; a full board without a line draws.
The full-tree Club/Challenge policy is checked against every possible human
continuation as either side. This claim applies specifically to that policy.

**Chinese checkers:** Red starts below the star. Select a marble to see legal
endpoints. Take one adjacent step, or choose an endpoint reached by a legal
chain of hops over either side's marbles into empty holes. Nothing is captured.
The app executes the route automatically. Dragging a marble onto a legal endpoint
works too; cancelled drags, pinches and pans do not play a move. All six points are usable; this
variant has no extra camp restrictions. Fill the opposite ten-hole triangle
with your marbles to win. This mode currently supports two players.

Names identify logical sides even with custom colours. Checkers uses bounded
lookahead; Chinese checkers uses a distance/arrival heuristic with bounded
lookahead. Both remain unrated. Hints are suggestions, not solved-game claims.

## Play offline and save

Use the browser link or save `index.html` and open it in a browser. Styles,
game code and worker source are embedded; `logo.svg` is only the icon. The
hosted first load needs internet; gameplay after loading needs no network.
Some managed browsers block local files or workers.

**New game** applies the chosen mode, seat and forced-jumps rule. The library holds local copies;
export keeps a portable file. Import checks every move against its saved rule before replacing anything.
Older saves without a rule retain compulsory captures. Optional-capture exports
use version two so earlier builds refuse them rather than silently changing
the rule; reopen them with this version or later.
Browser storage is device/origin-local and can be cleared. Move records are
bounded to 1,000 checkers steps or 2,000 Chinese-checkers moves; the UI stops
recording at the limit rather than silently discarding a save.

## Edit and reproduce

Node.js 20+; no npm dependencies:

```sh
node tools/build.mjs
node tools/build.mjs --check
node --test tests/*.cjs
```

Editable source is in `src/`; root `index.html` is the generated release.
The `.nojekyll` marker tells GitHub Pages to serve this static build directly.
[Validation and browser checks](validation/README.md) retain first outputs and
actual scope. Chromium viewport checks do not establish physical iPad, Safari,
accessibility certification or competitive engine strength.

## License

Original game code and documentation are [MIT licensed](LICENSE).
