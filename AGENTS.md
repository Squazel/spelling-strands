# AGENTS.md

This repository contains an HTML/CSS/JavaScript word game app ("Spelling Strands").

## Current Product Scope

- Build a Strands-style game using custom school spelling-bee word lists.
- Start with a simple playable baseline, but keep architecture extensible for additional features.
- Randomly assign puzzle words from configured lists.
- Support two word-source modes:
  - `theme`: words are selected from grouped thematic lists.
  - `random`: words are selected from a global random pool.
- Support grid sizes:
  - `small`
  - `medium`
  - `large`
- Support visual modes:
  - `single-color`
  - `rainbow`
- Support hint system options:
  - Allow any valid word to contribute hint progress (requires dictionary source).
  - Adjustable hint difficulty (easier/harder progression rate).
  - Maximum hints per game.
  - Hint progression stages in this order: show letters, then show first letter, then show order.

## Scope For AI Coding Agents

- Focus only on frontend web app work unless a user explicitly asks for backend/server work.
- Prefer small, incremental edits that keep the game playable after each change.
- Keep implementation dependency-light; use vanilla JS by default.
- Do not implement online services by default; if dictionary validation is needed, prefer local data first and keep API integration optional.

## Project Conventions

- Separate concerns clearly:
  - `index.html`: semantic structure only.
  - `styles.css`: all styling, variables, responsive rules, and animations.
  - `script.js`: game state, rules, scoring, input handling, and rendering logic.
- Avoid inline styles and inline script blocks unless explicitly requested.
- Keep functions small and purpose-driven (state updates separate from DOM updates).
- Use clear names for game concepts (for example: `grid`, `currentPath`, `foundWords`, `targetWords`, `score`).

## Configuration Contract

- Keep gameplay options in one centralized config object and persist user choices locally.
- Prefer explicit option keys:
  - `wordMode`: `theme | random`
  - `gridSize`: `small | medium | large`
  - `colorMode`: `single | rainbow`
  - `allowAnyWordHints`: boolean
  - `hintDifficulty`: `easy | normal | hard`
  - `maxHintsPerGame`: number
  - `hintProgression`: ordered array of stages
- Keep random selection seed-capable where practical to support reproducible puzzles.
- Validate config input and fail safely to defaults.

## Recommended File Layout

If missing, prefer this structure:

- `index.html`
- `styles.css`
- `script.js`
- `assets/` (optional: icons/sounds)
- `data/themes.json` (optional: themed word groups)
- `data/word-pool.json` (optional: random-mode word pool)
- `data/dictionary.json` (optional: local dictionary for "any word" validation)

## Word Data Guidance

- Keep spelling-bee lists normalized (trimmed, uppercase/lowercase strategy applied consistently).
- De-duplicate words at load time and log skipped duplicates in development builds.
- Separate puzzle target words from dictionary validation data.
- If external dictionary lookup is added, isolate it behind a small adapter so offline/local mode still works.

## Run And Validate

- Local run: open `index.html` directly for quick UI checks.
- Preferred local server (to avoid fetch/CORS issues with JSON assets):
  - `python -m http.server 5500`
  - then open `http://localhost:5500`
- Validate after changes:
  - No JS console errors.
  - Puzzle interactions work via mouse and keyboard.
  - Layout works on narrow mobile widths and desktop.

## Gameplay And UX Rules

- Preserve deterministic puzzle behavior unless randomness is explicitly required.
- If randomness is used, isolate and seed-capable logic where practical.
- Ensure accessibility basics:
  - Visible focus states.
  - Keyboard navigability for core actions.
  - Sufficient color contrast.
- Do not block the main thread with expensive dictionary scans during input; precompute/index data when needed.

## Hint System Rules

- Centralize hint-point accrual logic in one function/module.
- Prevent hint count from exceeding `maxHintsPerGame`.
- Keep hint difficulty tunable through thresholds, not hardcoded branches spread across handlers.
- Apply hint progression stages in configured order and ensure UI clearly communicates current stage.
- Guard against double-counting the same found word toward hint progress.

## CSS Guidance

- Use CSS variables for colors, spacing, and typography tokens.
- Keep a clear visual direction; avoid default browser styling.
- Ensure responsive design using fluid sizing and at least one mobile breakpoint.

## JavaScript Guidance

- Keep game state in a single object/module to avoid scattered globals.
- Prefer event delegation for repeated interactive elements.
- Guard against duplicate word submissions and invalid paths.
- Centralize win/loss checks and scoring calculations.
- Keep mode-specific behavior (`theme` vs `random`, `single` vs `rainbow`) behind small strategy helpers instead of branching throughout UI code.

## Common Pitfalls

- Fetching local JSON via `file://` may fail; use a local server.
- Touch and mouse events can conflict; unify pointer handling if possible.
- Forgetting to reset transient state (`currentPath`, highlights) after submit/cancel can break turns.
- Mixing target-word validation with dictionary validation can accidentally allow non-target words as puzzle solves.
- External dictionary calls on every input can stall gameplay; cache responses and debounce requests if API mode is enabled.

## Change Discipline

- Do not refactor unrelated code while implementing a targeted request.
- If structure changes are needed, update this file briefly to reflect new conventions.
