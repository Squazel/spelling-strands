# Spelling Strands Release Notes

---

## v0.2 — May 2, 2026

### Updates

- **Rectangular board presets**: Grid sizes now map to explicit dimensions:
  - small: 6 rows x 4 cols
  - medium: 8 rows x 6 cols
  - large: 10 rows x 8 cols
- **UI clarity for sizes**: Grid-size dropdown now displays dimensions directly in option labels.
- **Target selection + supplementation**: Target words are selected randomly from eligible lists, and General-list words can be added when needed to fill all board cells exactly.
- **Spangram optionality**: Puzzle generation no longer fails when a spangram is not placeable.
- **Generation retry behavior**: Full puzzle generation now retries from scratch up to 3 times before showing an in-grid guidance banner.
- **Dictionary validation threshold**: Non-target dictionary words now require minimum length 4.
- **Submission duplicate handling**: Already-guessed words (target or dictionary) no longer grant score or hint-point progress.
- **Found-word ordering**: Found words now display in the exact order discovered.
- **Selection controls**: Tapping/clicking the current end cell submits; tapping any earlier selected cell truncates path to that point.
- **Selection reset reliability**: Selection state is now fully cleared between submissions, including tap-submit cases.
- **Invalid submission feedback**: Invalid paths flash red briefly before being cleared.
- **Hint points UI refresh**: Replaced text chips with an interactive hint progress bar:
  - 0 points = 0% fill
  - hint cost = 100% fill (capped)
  - yellow while filling, green when full
  - clicking the bar triggers `Use Hint`
- **Hint progression polish**:
  - stage 2 now uses a light filled first-letter cell treatment
  - stage 3 replay is free after first reveal (no extra hint points consumed)
  - order-stage animation duplication removed to prevent overlapping visual cycles
- **Hint economy update**: Finding target words no longer awards hint points; hint points are earned from valid non-target dictionary words only.
- **Hint limits**: Max hints per game increased to 50.

---

## v0.1 — May 2, 2026

Initial playable release.

### Features

- **Full-grid adjacency placement**: All board cells are filled exclusively by target words. No filler letters. Each word is placed as a connected path using 8-direction adjacency (horizontal, vertical, diagonal).
- **Spangram**: One target word per puzzle whose path spans from one board edge to the opposite edge (top↔bottom or left↔right). The puzzle generator retries to achieve exactly one spangram per board.
- **Word source**: Words loaded from `data/words.txt` — a local file with ~30 sections across 5 difficulty levels and 7 themes.
- **Two word modes**:
  - `theme` — words drawn from a selected theme at a chosen difficulty level range.
  - `random` — words drawn from the full pool across all themes and levels.
- **Three grid sizes**: small, medium, large.
- **On-grid hint system** with 3 progressive stages:
  1. Circle/outline all cells of the target word.
  2. Flash the first cell.
  3. Flash all cells in path order.
- **Bonus scoring for valid non-target words**: Any valid English word (from `data/dictionary.txt`, ~100k words) earns hint points even if it is not a target word.
- **Viewport-fit layout**: Board and panels fit within the viewport with no page scroll. Responsive for mobile widths.
- **Local data only**: No network requests. Works via `file://` with `--allow-file-access-from-files` flag, or via a local HTTP server.

### Known Limitations

- Grid generation may occasionally fail to place all words (especially at small grid sizes with long words) and will show an error.
- Spangram detection is best-effort; rare boards may have zero or more than one spangram.
- No persistent scoring or puzzle history between sessions.
