# Spelling Strands Release Notes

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
