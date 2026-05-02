# Spelling Strands Rules (Draft)

This document defines the intended game rules for the Strands-style mode in this project.

## 1. Scope and Terms

- Board: A rectangular grid of letters.
- Cell: One letter position in the board.
- Target word: A puzzle word the player is expected to find.
- Path: An ordered sequence of selected cells.
- Adjacent: Any of 8 neighbors (horizontal, vertical, diagonal).
- Spangram: A target word whose path touches one edge and the opposite edge of the board.

## 2. Puzzle Setup Rules

### 2.0 Board Sizes

- Supported board presets are:
  - small: 6 rows x 4 cols
  - medium: 8 rows x 6 cols
  - large: 10 rows x 8 cols

### 2.1 Word Source and Filtering

- Candidate words come only from the active word source after applying game options:
  - word mode (theme or random)
  - level range
  - selected theme (if theme mode)
- Candidate words must be normalized to uppercase and minimum length 3.

### 2.2 Target Word Selection

- Target words are selected randomly from the active candidate pool.
- Selection must support replacement attempts (drop and pick different words) until a valid puzzle is found.
- If selected target words do not fill the board exactly, additional words may be selected from General list(s) to complete the board.
- Valid puzzle requirement:
  - The total number of letters across all selected puzzle words equals the total number of board cells exactly.

### 2.3 Board Placement Constraints

- Every selected target word must be placed as a sequential path of adjacent cells.
- Adjacency must allow 8 directions: horizontal, vertical, diagonal.
- No cell reuse is allowed during setup.
  - A cell can belong to at most one target word.
- Crossing is allowed geometrically (paths may cross lines visually), but letter sharing is not allowed.
- Every board cell must be assigned from target words.
  - No filler/random letters outside selected words.

### 2.4 Spangram

- Spangram is not defined by length.
- Spangram must satisfy edge-to-opposite-edge path coverage:
  - The first and last cells of the spangram path should be on opposite board edges.
  - Opposite pairs are top-bottom or left-right.
- Puzzle generation should attempt to place a spangram when possible.
- If no spangram can be placed, the puzzle is still valid.

## 3. Player Input and Guessing Rules

### 3.1 Path Construction

- Player can build a path by drag or tap.
- Path must be sequential and adjacent at each step (8-direction adjacency).
- A cell cannot be selected more than once within the same active path.
- Backtracking by one step is allowed (moving back to immediate previous cell removes last cell).
- Non-adjacent jumps are invalid and must not extend the current path.

### 3.2 Submission Rules

- Submitted word is the letters of the active path in path order.
- Minimum submitted length is 3.
- Tapping/clicking the current final selected cell should submit the current path.
- Duplicate submissions of already-found target words are rejected.
- After submit or reject, active path selection must be fully cleared before the next word attempt.

### 3.3 Guess Validation

- If submitted word is a remaining target word, mark as found.
- If not a target word and allow-any-word-hints is enabled:
  - Accept only if word is in dictionary.
- Otherwise reject as invalid for puzzle progress.
- Finding a target word does not award hint points.

## 4. Hints Rules

- Hints operate on unsolved target words only.
- Hint points are earned from valid non-target dictionary words only.
- Hint progression stages (when enabled):
  1. Highlight/circle all cells of the target word path.
  2. Flash the first cell in that highlighted path.
  3. Flash highlighted cells in path order.
- Hint visuals must reference actual placed cells for the target word.
- Once stage 3 has been reached for a word, re-requesting the hint should replay stage 3 without consuming additional hint points.
- Hint status messages must not reveal the target word name before it is found.
- The Use Hint button should provide a visual signal (green) when a hint is ready to use.

## 5. Visual Modes

- **Single-color mode**: All found (non-spangram) target words are shown in one uniform colour on the grid and in the found-words list.
- **Rainbow mode**: Each found (non-spangram) target word is assigned a unique hue computed at puzzle-start, spread evenly from red (0°) to violet (280°) across the number of non-spangram words. All grid cells, connecting path lines, and the Found Words chip for that word share the same hue. The spangram retains its distinct gold colour in both modes.

## 6. Completion Rules

- Puzzle is solved when all selected target words are found.

## 7. Implementation Validation Checklist

- Setup validation:
  - Target words exactly fill board letter count.
  - Every target word has a valid adjacent path.
  - No cell index appears in more than one target path.
  - All board cells are used by exactly one target path.
- Input validation:
  - Drag/tap path cannot include non-adjacent steps.
  - Drag/tap path cannot reuse cells.
  - Backtracking behavior is consistent.
- Hint validation:
  - Highlighted/animated cells correspond to target path indices.
  - Stage progression order is correct.
