# Spelling Strands Action and Development Plan

## Goal
Ship a polished Strands-style spelling game in small, safe iterations while keeping the app playable at every stage.

## Phase 1: Baseline Playable Loop

- [x] Create HTML, CSS, and JS app skeleton
- [x] Add configurable options UI for word mode, grid size, color mode, and hint settings
- [x] Load themed list, random pool, and dictionary data from local JSON
- [x] Generate randomized puzzle words and letter grid from selected mode
- [x] Implement pointer-based path selection and adjacency rules
- [x] Implement submit, clear, and basic status messaging
- [x] Track found words, score, and simple win condition
- [x] Persist options to localStorage

## Phase 2: Hint System Completion

- [x] Make hint progression per target word fully explicit in UI
- [x] Show visual hint overlays on grid for revealed letters/order cues
- [ ] Tune hint difficulty thresholds based on playtests
- [x] Ensure max-hint cap behavior is clear and tested across edge cases
- [x] Add robust duplicate-prevention for any-word hint credit

## Phase 3: Data and Puzzle Quality

- [x] Add larger real spelling-bee lists grouped by grade/theme
- [ ] Add load-time duplicate reporting for development mode
- [ ] Add deterministic seed support for reproducible puzzles
- [ ] Improve puzzle generation so selected words fit cleaner letter distributions
- [ ] Add safeguards against overly short/easy or overly dense target sets

## Phase 4: UX, Accessibility, and Controls

- [ ] Add full keyboard grid navigation and path building
- [ ] Add stronger focus states and ARIA feedback for key actions
- [ ] Improve touch interactions on small phones and tablets
- [x] Add optional animations for reveals, found words, and hint events
- [ ] Add in-app help panel explaining modes and hint rules

## Phase 5: Validation and QA

- [ ] Manual pass on desktop (Chrome, Edge, Firefox)
- [ ] Manual pass on narrow mobile widths
- [ ] Verify no console errors in all modes
- [ ] Verify theme and random mode both produce playable rounds
- [ ] Verify small, medium, and large grid sizing/interaction
- [ ] Verify single-color and rainbow color rendering
- [ ] Verify hint behavior with allow-any-word enabled and disabled
- [ ] Verify max hints per game is never exceeded

## Suggested Weekly Execution Checklist

- [ ] Pick one feature slice small enough to finish in one session
- [ ] Implement with minimal file changes and no unrelated refactors
- [ ] Run local server and perform interaction sanity checks
- [ ] Confirm no regressions in existing options
- [ ] Update AGENTS.md if implementation conventions changed
- [ ] Commit with a focused message tied to the feature slice

## Immediate Next Tasks

1. Add visible target-word count and hidden target placeholders to improve player guidance.
2. Add keyboard path entry so gameplay is accessible without pointer input.
3. Improve hint feed by tagging each hint with word length and stage name.
4. Add optional seeded game ID display for replay/debugging.
5. Tune hint difficulty thresholds based on playtests.
