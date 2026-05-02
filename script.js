const STORAGE_KEY = "spelling-strands-config";

const GRID_PRESETS = {
  small: { side: 6, targetCount: 6 },
  medium: { side: 7, targetCount: 8 },
  large: { side: 8, targetCount: 10 }
};

const HINT_COST = {
  always: 0,
  easy: 1,
  normal: 3,
  hard: 5
};

const HINT_STAGES = ["letters", "first-letter", "order"];

const DEFAULT_CONFIG = {
  wordMode: "theme",
  selectedTheme: "any",
  levelMin: 1,
  levelMax: 5,
  gridSize: "medium",
  colorMode: "single",
  allowAnyWordHints: true,
  hintDifficulty: "normal",
  maxHintsPerGame: 5,
  hintProgressionEnabled: true
};

const state = {
  config: { ...DEFAULT_CONFIG },
  data: {
    themes: [],
    wordPool: [],
    dictionary: new Set()
  },
  game: {
    themeName: "",
    side: 7,
    gridLetters: [],
    currentPath: [],
    pathSet: new Set(),
    drawing: false,
    activePointerId: null,
    pathChangedByDrag: false,
    targetWords: [],
    targetSet: new Set(),
    targetWordPaths: new Map(),
    spangram: null,
    foundWords: new Set(),
    foundWordPaths: new Map(),
    foundCellIndices: new Map(),
    score: 0,
    hintPoints: 0,
    hintsUsed: 0,
    hintVisual: null,
    solvedAnyWordForHints: new Set(),
    revealedStagesByWord: {}
  }
};

const ui = {
  optionsForm: document.querySelector("#options-form"),
  resetOptionsButton: document.querySelector("#reset-options"),
  grid: document.querySelector("#grid"),
  currentWord: document.querySelector("#current-word"),
  submitWord: document.querySelector("#submit-word"),
  clearPath: document.querySelector("#clear-path"),
  useHint: document.querySelector("#use-hint"),
  foundWords: document.querySelector("#found-words"),
  statusMessage: document.querySelector("#status-message"),
  stats: document.querySelector("#stats"),
  roundTitle: document.querySelector("#round-title")
};

init();

async function init() {
  await loadWordData();
  state.config = loadConfig();
  applyConfigToForm(state.config);
  syncLevelBounds();
  populateThemeOptions();
  applyModeVisibility();
  wireEvents();
  startNewGame();
}

async function loadWordData() {
  const wordsText = await fetchTextSafe("data/words.txt");
  const parsedThemes = parseWordsText(wordsText || "");

  if (!parsedThemes.length) {
    console.error("Failed to load data/words.txt or file contains no valid themes.");
  }

  state.data.themes = parsedThemes;
  state.data.wordPool = buildWordPool(parsedThemes);

  const dictionaryText = await fetchTextSafe("data/dictionary.txt");
  const parsedDictionaryWords = parseDictionaryText(dictionaryText);
  if (!parsedDictionaryWords.length) {
    console.error("Failed to load data/dictionary.txt or file is empty.");
  }
  state.data.dictionary = new Set(parsedDictionaryWords);
}

function fetchTextSafe(path) {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", path, true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        if (xhr.status === 200 || xhr.status === 0) {
          resolve(xhr.responseText);
        } else {
          console.error(`Failed to load ${path}: status ${xhr.status}`);
          resolve("");
        }
      }
    };
    xhr.onerror = function () {
      console.error(`Error loading ${path}`);
      resolve("");
    };
    xhr.send(null);
  });
}

function parseWordsText(rawText) {
  if (!rawText.trim()) {
    return [];
  }

  const headingPattern = /^\[\s*Lv\s*(\d+)\s*(.*?)\s*\]$/i;
  const lines = rawText.split(/\r?\n/);
  const themes = [];
  let current = null;

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return;
    }

    const headingMatch = trimmed.match(headingPattern);
    if (headingMatch) {
      const level = Number.parseInt(headingMatch[1], 10);
      // Theme name is everything after "Lv <number>" inside [ ... ]
      const themeName = headingMatch[2].trim();
      current = {
        id: buildThemeId(level, themeName, themes.length),
        level: Number.isFinite(level) ? level : 1,
        theme: themeName || "General",
        words: []
      };
      themes.push(current);
      return;
    }

    if (!current) {
      return;
    }

    const normalized = normalizeWord(trimmed);
    if (normalized.length >= 3) {
      current.words.push(normalized);
    }
  });

  return themes
    .map((theme) => {
      const uniqueWords = [...new Set(theme.words)];
      return {
        ...theme,
        words: uniqueWords
      };
    })
    .filter((theme) => theme.words.length > 0);
}

function normalizeThemes(input) {
  if (!Array.isArray(input)) {
    return [];
  }

  return input
    .map((entry, index) => {
      const words = normalizeWordList(entry.words);
      const levelRaw = Number.parseInt(entry.level, 10);
      const level = Number.isFinite(levelRaw) ? levelRaw : 1;
      const theme = String(entry.theme || "Untitled Theme").trim() || "Untitled Theme";
      return {
        id: buildThemeId(level, theme, index),
        level,
        theme,
        words
      };
    })
    .filter((entry) => entry.words.length > 0);
}

function buildThemeId(level, theme, index) {
  const slug = String(theme || "theme")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `lv${level}-${slug || "theme"}-${index}`;
}

function normalizeThemeKey(themeName) {
  return String(themeName || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function parseDictionaryText(rawText) {
  if (!rawText.trim()) {
    return [];
  }

  const unique = new Set();
  rawText.split(/\r?\n/).forEach((line) => {
    const normalized = normalizeWord(line);
    if (normalized.length > 0) {
      unique.add(normalized);
    }
  });

  return [...unique];
}

function normalizeWordList(words) {
  if (!Array.isArray(words)) {
    return [];
  }

  const unique = new Set();
  words.forEach((word) => {
    const normalized = normalizeWord(word);
    if (normalized.length >= 3) {
      unique.add(normalized);
    }
  });

  return [...unique];
}

function buildWordPool(themes) {
  const pool = new Set();
  themes.forEach((theme) => {
    theme.words.forEach((word) => {
      pool.add(word);
    });
  });
  return [...pool];
}

function normalizeWord(word) {
  return String(word || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}

function loadConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return validateConfig(saved);
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

function validateConfig(raw) {
  const config = { ...DEFAULT_CONFIG, ...(raw || {}) };

  if (!Object.hasOwn(GRID_PRESETS, config.gridSize)) {
    config.gridSize = DEFAULT_CONFIG.gridSize;
  }

  if (!["theme", "random"].includes(config.wordMode)) {
    config.wordMode = DEFAULT_CONFIG.wordMode;
  }

  if (!["single", "rainbow"].includes(config.colorMode)) {
    config.colorMode = DEFAULT_CONFIG.colorMode;
  }

  if (!["always", "easy", "normal", "hard"].includes(config.hintDifficulty)) {
    config.hintDifficulty = DEFAULT_CONFIG.hintDifficulty;
  }

  config.allowAnyWordHints = Boolean(config.allowAnyWordHints);

  const parsedHints = Number.parseInt(config.maxHintsPerGame, 10);
  config.maxHintsPerGame = Number.isFinite(parsedHints)
    ? Math.max(0, Math.min(20, parsedHints))
    : DEFAULT_CONFIG.maxHintsPerGame;

  const parsedLevelMin = Number.parseInt(config.levelMin, 10);
  const parsedLevelMax = Number.parseInt(config.levelMax, 10);
  config.levelMin = Number.isFinite(parsedLevelMin) ? Math.max(1, Math.min(20, parsedLevelMin)) : DEFAULT_CONFIG.levelMin;
  config.levelMax = Number.isFinite(parsedLevelMax) ? Math.max(1, Math.min(20, parsedLevelMax)) : DEFAULT_CONFIG.levelMax;

  if (config.levelMin > config.levelMax) {
    [config.levelMin, config.levelMax] = [config.levelMax, config.levelMin];
  }

  config.selectedTheme = String(config.selectedTheme || "any").trim() || "any";

  config.hintProgressionEnabled = config.hintProgressionEnabled !== false;

  return config;
}

function applyConfigToForm(config) {
  const form = ui.optionsForm;
  form.elements.wordMode.value = config.wordMode;
  form.elements.selectedTheme.value = config.selectedTheme;
  form.elements.levelMin.value = String(config.levelMin);
  form.elements.levelMax.value = String(config.levelMax);
  form.elements.gridSize.value = config.gridSize;
  form.elements.colorMode.value = config.colorMode;
  form.elements.allowAnyWordHints.checked = config.allowAnyWordHints;
  form.elements.hintDifficulty.value = config.hintDifficulty;
  form.elements.maxHintsPerGame.value = String(config.maxHintsPerGame);
  form.elements.hintProgressionEnabled.checked = config.hintProgressionEnabled !== false;
}

function readConfigFromForm() {
  const form = ui.optionsForm;
  return validateConfig({
    wordMode: form.elements.wordMode.value,
    selectedTheme: form.elements.selectedTheme.value,
    levelMin: Number.parseInt(form.elements.levelMin.value, 10),
    levelMax: Number.parseInt(form.elements.levelMax.value, 10),
    gridSize: form.elements.gridSize.value,
    colorMode: form.elements.colorMode.value,
    allowAnyWordHints: form.elements.allowAnyWordHints.checked,
    hintDifficulty: form.elements.hintDifficulty.value,
    maxHintsPerGame: Number.parseInt(form.elements.maxHintsPerGame.value, 10),
    hintProgressionEnabled: form.elements.hintProgressionEnabled.checked
  });
}

function saveConfig(config) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

function populateThemeOptions() {
  const select = ui.optionsForm.elements.selectedTheme;
  const previous = state.config.selectedTheme;
  const filtered = getFilteredThemes(state.config.levelMin, state.config.levelMax);

  select.innerHTML = "";

  const anyOption = document.createElement("option");
  anyOption.value = "any";
  anyOption.textContent = "Any theme";
  select.appendChild(anyOption);

  const distinctThemes = new Map();
  filtered.forEach((theme) => {
    const key = normalizeThemeKey(theme.theme);
    if (!key) {
      return;
    }
    if (!distinctThemes.has(key)) {
      distinctThemes.set(key, theme.theme.trim());
    }
  });

  [...distinctThemes.entries()]
    .sort((a, b) => a[1].localeCompare(b[1]))
    .forEach(([key, label]) => {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = label;
    select.appendChild(option);
  });

  const exists = previous === "any" || distinctThemes.has(previous);
  select.value = exists ? previous : "any";
  state.config.selectedTheme = select.value;
}

function getFilteredThemes(levelMin, levelMax) {
  return state.data.themes.filter((theme) => theme.level >= levelMin && theme.level <= levelMax);
}

function syncLevelBounds() {
  const minEl = ui.optionsForm.elements.levelMin;
  const maxEl = ui.optionsForm.elements.levelMax;
  const minVal = Number.parseInt(minEl.value, 10) || 1;
  const maxVal = Number.parseInt(maxEl.value, 10) || 5;
  maxEl.min = String(minVal);
  minEl.max = String(maxVal);
}

function applyModeVisibility() {
  const wordMode = ui.optionsForm.elements.wordMode.value;
  const themeLabel = ui.optionsForm.elements.selectedTheme.closest("label");
  if (themeLabel) {
    themeLabel.hidden = wordMode !== "theme";
  }
}

function wireEvents() {
  ui.optionsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    state.config = readConfigFromForm();
    populateThemeOptions();
    saveConfig(state.config);
    startNewGame();
  });

  ui.optionsForm.elements.wordMode.addEventListener("change", () => {
    applyModeVisibility();
  });

  ui.optionsForm.elements.levelMin.addEventListener("change", () => {
    syncLevelBounds();
    state.config = readConfigFromForm();
    populateThemeOptions();
    saveConfig(state.config);
  });

  ui.optionsForm.elements.levelMax.addEventListener("change", () => {
    syncLevelBounds();
    state.config = readConfigFromForm();
    populateThemeOptions();
    saveConfig(state.config);
  });

  ui.resetOptionsButton.addEventListener("click", () => {
    state.config = { ...DEFAULT_CONFIG };
    applyConfigToForm(state.config);
    populateThemeOptions();
    applyModeVisibility();
    saveConfig(state.config);
    startNewGame();
  });

  ui.submitWord.addEventListener("click", submitCurrentWord);
  ui.clearPath.addEventListener("click", clearCurrentPath);
  ui.useHint.addEventListener("click", useHint);

  ui.grid.addEventListener("pointerdown", onGridPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUpOrCancel);
  window.addEventListener("pointercancel", onPointerUpOrCancel);
}

function startNewGame() {
  const preset = GRID_PRESETS[state.config.gridSize];
  const cellCount = preset.side * preset.side;
  const source = chooseSourceWords(state.config.wordMode);

  if (!source.words.length) {
    state.game = {
      ...state.game,
      themeName: "No words",
      side: preset.side,
      gridLetters: Array.from({ length: cellCount }, () => ""),
      currentPath: [],
      pathSet: new Set(),
      drawing: false,
      activePointerId: null,
      pathChangedByDrag: false,
      targetWords: [],
      targetSet: new Set(),
      targetWordPaths: new Map(),
      spangram: null,
      foundWords: new Set(),
      foundWordPaths: new Map(),
      foundCellIndices: new Map(),
      score: 0,
      hintPoints: 0,
      hintsUsed: 0,
      hintVisual: null,
      solvedAnyWordForHints: new Set(),
      revealedStagesByWord: {}
    };
    renderAll();
    setStatus("No words match the selected level/theme filters.", "warn");
    return;
  }

  const built = buildFilledGridFromWordList(source.words, preset.side, preset.targetCount);
  if (!built) {
    state.game = {
      ...state.game,
      themeName: "No words",
      side: preset.side,
      gridLetters: Array.from({ length: cellCount }, () => ""),
      currentPath: [],
      pathSet: new Set(),
      drawing: false,
      activePointerId: null,
      pathChangedByDrag: false,
      targetWords: [],
      targetSet: new Set(),
      targetWordPaths: new Map(),
      spangram: null,
      foundWords: new Set(),
      foundWordPaths: new Map(),
      foundCellIndices: new Map(),
      score: 0,
      hintPoints: 0,
      hintsUsed: 0,
      hintVisual: null,
      solvedAnyWordForHints: new Set(),
      revealedStagesByWord: {}
    };
    renderAll();
    setStatus("Could not build a full-grid adjacent word layout. Try New Game.", "warn");
    return;
  }

  const targets = built.words;
  const spangram = built.spangramWord
    || (targets.length ? [...targets].sort((a, b) => b.length - a.length)[0] : null);
  const gridLetters = built.gridLetters;
  const targetWordPaths = built.targetWordPaths;

  state.game = {
    themeName: source.themeName,
    side: preset.side,
    gridLetters,
    currentPath: [],
    pathSet: new Set(),
    drawing: false,
    activePointerId: null,
    pathChangedByDrag: false,
    targetWords: targets,
    targetSet: new Set(targets),
    targetWordPaths,
    spangram,
    foundWords: new Set(),
    foundWordPaths: new Map(),
    foundCellIndices: new Map(),
    score: 0,
    hintPoints: 0,
    hintsUsed: 0,
    hintVisual: null,
    solvedAnyWordForHints: new Set(),
    revealedStagesByWord: {}
  };

  renderAll();
  setStatus("New puzzle ready.", "good");
}

function chooseSourceWords(wordMode) {
  const filteredThemes = getFilteredThemes(state.config.levelMin, state.config.levelMax);
  const activeThemes = filteredThemes.length ? filteredThemes : state.data.themes;

  if (wordMode === "theme") {
    if (state.config.selectedTheme !== "any") {
      const selectedPool = activeThemes.filter(
        (theme) => normalizeThemeKey(theme.theme) === state.config.selectedTheme
      );

      if (selectedPool.length) {
        return {
          themeName: selectedPool[0].theme,
          words: buildWordPool(selectedPool)
        };
      }
    }

    // Pick a random distinct theme name and pool words across matching levels.
    const grouped = new Map();
    activeThemes.forEach((theme) => {
      const key = normalizeThemeKey(theme.theme);
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key).push(theme);
    });

    const groupEntries = [...grouped.entries()];
    if (!groupEntries.length) {
      return { themeName: "No words", words: [] };
    }

    const [_, groupThemes] = randomItem(groupEntries);
    return {
      themeName: groupThemes[0].theme,
      words: buildWordPool(groupThemes)
    };
  }

  const poolFromFiltered = buildWordPool(filteredThemes);
  const words = poolFromFiltered.length ? poolFromFiltered : state.data.wordPool;
  return {
    themeName: "Random",
    words
  };
}

function buildFilledGridFromWordList(wordSource, side, minWordCount) {
  const cellCount = side * side;
  const candidates = [...new Set(wordSource)].filter((word) => word.length >= 3 && word.length <= cellCount);

  if (!candidates.length) {
    return null;
  }

  const wordsByLength = new Map();
  candidates.forEach((word) => {
    const len = word.length;
    if (!wordsByLength.has(len)) {
      wordsByLength.set(len, []);
    }
    wordsByLength.get(len).push(word);
  });

  for (let attempt = 0; attempt < 260; attempt += 1) {
    const selected = pickWordsToExactCellCount(wordsByLength, cellCount, minWordCount);
    if (!selected || !selected.length) {
      continue;
    }

    const placement = buildGridFromSelectedWords(selected, side);
    if (placement) {
      return {
        words: shuffle(selected),
        gridLetters: placement.gridLetters,
        targetWordPaths: placement.targetWordPaths,
        spangramWord: placement.spangramWord
      };
    }
  }

  return null;
}

function pickWordsToExactCellCount(wordsByLength, cellCount, minWordCount) {
  const lengths = [...wordsByLength.keys()].sort((a, b) => b - a);
  const usedWords = new Set();
  const selected = [];

  function pickRandomUnusedWord(length) {
    const bucket = wordsByLength.get(length) || [];
    if (!bucket.length) {
      return null;
    }

    const start = Math.floor(Math.random() * bucket.length);
    for (let i = 0; i < bucket.length; i += 1) {
      const word = bucket[(start + i) % bucket.length];
      if (!usedWords.has(word)) {
        return word;
      }
    }

    return null;
  }

  function canFinish(remaining, countSoFar) {
    if (remaining === 0) {
      return countSoFar >= minWordCount;
    }
    return remaining >= 3;
  }

  function backtrack(remaining, countSoFar) {
    if (remaining === 0) {
      return countSoFar >= minWordCount;
    }

    if (remaining < 3) {
      return false;
    }

    const lengthChoices = shuffle(
      lengths.filter((len) => len <= remaining && canFinish(remaining - len, countSoFar + 1))
    );

    for (const len of lengthChoices) {
      const word = pickRandomUnusedWord(len);
      if (!word) {
        continue;
      }

      usedWords.add(word);
      selected.push(word);

      if (backtrack(remaining - len, countSoFar + 1)) {
        return true;
      }

      selected.pop();
      usedWords.delete(word);
    }

    return false;
  }

  return backtrack(cellCount, 0) ? selected : null;
}

function buildGridFromSelectedWords(targetWords, side) {
  const cellCount = side * side;
  let fallbackPlacement = null;

  for (let boardAttempt = 0; boardAttempt < 140; boardAttempt += 1) {
    const grid = Array(cellCount).fill("");
    const targetWordPaths = new Map();
    let ok = true;

    const placementOrder = [...targetWords].sort((a, b) => b.length - a.length);
    for (const word of placementOrder) {
      const path = placeWordAsAdjacentPath(word, side, grid);
      if (!path) {
        ok = false;
        break;
      }

      targetWordPaths.set(word, path);
      for (let i = 0; i < path.length; i += 1) {
        grid[path[i]] = word[i];
      }
    }

    if (ok) {
      const spangramCandidates = findSpangramCandidates(targetWordPaths, side);
      if (spangramCandidates.length === 1) {
        return {
          gridLetters: grid,
          targetWordPaths,
          spangramWord: spangramCandidates[0]
        };
      }

      if (!fallbackPlacement && spangramCandidates.length > 0) {
        fallbackPlacement = {
          gridLetters: [...grid],
          targetWordPaths: new Map(targetWordPaths),
          spangramWord: spangramCandidates[0]
        };
      }

      continue;
    }
  }

  return fallbackPlacement;
}

function findSpangramCandidates(targetWordPaths, side) {
  const candidates = [];

  for (const [word, path] of targetWordPaths) {
    if (!path || path.length < 2) {
      continue;
    }

    const start = path[0];
    const end = path[path.length - 1];
    if (touchesOppositeEdges(start, end, side)) {
      candidates.push(word);
    }
  }

  return candidates;
}

function touchesOppositeEdges(a, b, side) {
  const edgeA = getEdgeFlags(a, side);
  const edgeB = getEdgeFlags(b, side);

  const topBottom = (edgeA.top && edgeB.bottom) || (edgeA.bottom && edgeB.top);
  const leftRight = (edgeA.left && edgeB.right) || (edgeA.right && edgeB.left);

  return topBottom || leftRight;
}

function getEdgeFlags(index, side) {
  const row = Math.floor(index / side);
  const col = index % side;
  return {
    top: row === 0,
    bottom: row === side - 1,
    left: col === 0,
    right: col === side - 1
  };
}

function placeWordAsAdjacentPath(word, side, grid) {
  const cellCount = side * side;
  const emptyCells = [];
  for (let i = 0; i < cellCount; i += 1) {
    if (!grid[i]) {
      emptyCells.push(i);
    }
  }

  const starts = shuffle(emptyCells);

  for (const start of starts) {
    const path = [start];
    const used = new Set(path);
    if (extendPathForWord(1, word.length, side, grid, path, used)) {
      return path;
    }
  }

  return null;
}

function extendPathForWord(depth, wordLength, side, grid, path, used) {
  if (depth >= wordLength) {
    return true;
  }

  const current = path[path.length - 1];
  const neighbors = shuffle(getAdjacentIndices(current, side));

  for (const next of neighbors) {
    if (used.has(next) || grid[next]) {
      continue;
    }

    used.add(next);
    path.push(next);

    if (extendPathForWord(depth + 1, wordLength, side, grid, path, used)) {
      return true;
    }

    path.pop();
    used.delete(next);
  }

  return false;
}

function getAdjacentIndices(index, side) {
  const row = Math.floor(index / side);
  const col = index % side;
  const indices = [];

  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) {
        continue;
      }

      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < side && nc >= 0 && nc < side) {
        indices.push(nr * side + nc);
      }
    }
  }

  return indices;
}

function renderAll() {
  renderRoundTitle();
  renderStats();
  renderGrid();
  renderCurrentWord();
  renderFoundWords();
}

function renderRoundTitle() {
  const { levelMin, levelMax } = state.config;
  const levelStr = levelMin === levelMax ? `Level ${levelMin}` : `Level ${levelMin} to ${levelMax}`;
  const themeStr = state.game.themeName || "Random";
  ui.roundTitle.textContent = `${levelStr} — ${themeStr}`;
}

function renderStats() {
  const found = state.game.foundWords.size;
  const total = state.game.targetWords.length;
  const nextHintCost = getHintCost(state.config.hintDifficulty);

  ui.stats.innerHTML = "";

  const stats = [
    `Found: ${found}/${total}`,
    `Score: ${state.game.score}`,
    `Hint points: ${state.game.hintPoints}`,
    `Hint cost: ${nextHintCost}`,
    `Hints used: ${state.game.hintsUsed}/${state.config.maxHintsPerGame}`
  ];

  stats.forEach((value) => {
    const chip = document.createElement("span");
    chip.textContent = value;
    ui.stats.appendChild(chip);
  });
}

function renderGrid() {
  ui.grid.innerHTML = "";
  ui.grid.style.setProperty("--size", String(state.game.side));
  ui.grid.dataset.colorMode = state.config.colorMode;

  const hintVisual = state.game.hintVisual;
  const hintIndices = hintVisual?.indices || [];
  const hintIndexSet = new Set(hintIndices);
  const hintStage = hintVisual?.stage;
  const firstHintIndex = hintIndices.length ? hintIndices[0] : -1;

  state.game.gridLetters.forEach((letter, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cell";
    button.textContent = letter;
    button.dataset.index = String(index);

    if (state.game.pathSet.has(index)) {
      button.classList.add("in-path");
      if (state.config.colorMode === "rainbow") {
        const order = state.game.currentPath.indexOf(index);
        button.style.setProperty("--hue", String((order * 33 + 20) % 360));
      }
    }

    const foundType = state.game.foundCellIndices.get(index);
    if (foundType === "spangram") {
      button.classList.add("found-spangram");
    } else if (foundType === "found") {
      button.classList.add("found-target");
    }

    if (hintIndexSet.has(index)) {
      button.classList.add("hint-circle");

      if (hintStage === "first-letter" && index === firstHintIndex) {
        button.classList.add("hint-flash-first");
      }

      if (hintStage === "order") {
        const order = hintIndices.indexOf(index);
        if (order >= 0) {
          button.classList.add("hint-flash-order");
          button.style.setProperty("--hint-order", String(order));
        }
      }
    }

    ui.grid.appendChild(button);
  });

  renderPathLines();
}

function renderPathLines() {
  const svg = document.getElementById("path-svg");
  if (!svg) return;
  svg.innerHTML = "";

  const svgRect = svg.getBoundingClientRect();
  if (!svgRect.width) return;
  const cells = ui.grid.querySelectorAll(".cell");

  function getCellCenter(cellIndex) {
    const cell = cells[cellIndex];
    if (!cell) return null;
    const r = cell.getBoundingClientRect();
    return { x: r.left + r.width / 2 - svgRect.left, y: r.top + r.height / 2 - svgRect.top };
  }

  function drawPath(indices, stroke, width) {
    for (let i = 0; i < indices.length - 1; i++) {
      const a = getCellCenter(indices[i]);
      const b = getCellCenter(indices[i + 1]);
      if (!a || !b) continue;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", a.x); line.setAttribute("y1", a.y);
      line.setAttribute("x2", b.x); line.setAttribute("y2", b.y);
      line.setAttribute("stroke", stroke);
      line.setAttribute("stroke-width", width);
      line.setAttribute("stroke-linecap", "round");
      svg.appendChild(line);
    }
  }

  // Found word lines (drawn first, behind active path)
  for (const [word, indices] of state.game.foundWordPaths) {
    drawPath(indices, word === state.game.spangram ? "#c99a10" : "#3a9e5e", "4");
  }

  // Active path on top
  if (state.game.currentPath.length >= 2) {
    drawPath(state.game.currentPath, "#4da8d4", "5");
  }
}

function renderCurrentWord() {
  const word = buildCurrentWord();
  ui.currentWord.textContent = word || "-";
}

function renderFoundWords() {
  ui.foundWords.innerHTML = "";

  const found = [...state.game.foundWords].sort((a, b) => a.localeCompare(b));

  if (!found.length) {
    const item = document.createElement("li");
    item.textContent = "No solved words yet.";
    ui.foundWords.appendChild(item);
    return;
  }

  found.forEach((word) => {
    const item = document.createElement("li");
    if (word === state.game.spangram) {
      item.classList.add("spangram-word");
      item.textContent = `✨ ${word}`;
    } else {
      item.textContent = word;
    }
    ui.foundWords.appendChild(item);
  });
}

function onGridPointerDown(event) {
  const cell = event.target.closest(".cell");
  if (!cell) {
    return;
  }

  event.preventDefault();

  const index = Number.parseInt(cell.dataset.index, 10);
  if (!Number.isInteger(index)) {
    return;
  }

  if (ui.grid.setPointerCapture) {
    try {
      ui.grid.setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture errors; drag still works from global pointer events.
    }
  }

  state.game.drawing = true;
  state.game.activePointerId = event.pointerId;
  state.game.pathChangedByDrag = false;

  processCellSelection(index, false);
}

function onPointerMove(event) {
  if (!state.game.drawing || state.game.activePointerId !== event.pointerId) {
    return;
  }

  const cell = getCellFromCoordinates(event.clientX, event.clientY);
  if (!cell) {
    return;
  }

  const index = Number.parseInt(cell.dataset.index, 10);
  if (!Number.isInteger(index)) {
    return;
  }

  processCellSelection(index, true);
}

function onPointerUpOrCancel(event) {
  if (!state.game.drawing || state.game.activePointerId !== event.pointerId) {
    return;
  }

  const dragged = state.game.pathChangedByDrag;
  const pathLength = state.game.currentPath.length;

  state.game.drawing = false;
  state.game.activePointerId = null;
  state.game.pathChangedByDrag = false;

  if (!dragged || !pathLength) return;

  if (pathLength < 3) {
    setStatus("Words must be at least 3 letters long.", "warn");
    clearCurrentPath();
    return;
  }

  submitCurrentWord();
}

function getCellFromCoordinates(clientX, clientY) {
  const element = document.elementFromPoint(clientX, clientY);
  if (!element) {
    return null;
  }
  return element.closest(".cell");
}

function processCellSelection(index, fromDrag) {
  const path = state.game.currentPath;

  if (!path.length) {
    addToPath(index);
    return;
  }

  const last = path[path.length - 1];
  if (index === last) {
    if (!fromDrag) {
      removeLastPathCell();
    }
    return;
  }

  const previous = path[path.length - 2];
  if (fromDrag && index === previous) {
    removeLastPathCell();
    state.game.pathChangedByDrag = true;
    return;
  }

  if (isAdjacent(last, index) && !state.game.pathSet.has(index)) {
    addToPath(index);
    if (fromDrag) {
      state.game.pathChangedByDrag = true;
    }
    return;
  }

  if (!fromDrag) {
    clearCurrentPath();
    addToPath(index);
  }
}

function addToPath(index) {
  state.game.currentPath.push(index);
  state.game.pathSet.add(index);
  renderGrid();
  renderCurrentWord();
}

function removeLastPathCell() {
  const removed = state.game.currentPath.pop();
  if (Number.isInteger(removed)) {
    state.game.pathSet.delete(removed);
  }
  renderGrid();
  renderCurrentWord();
}

function clearCurrentPath() {
  state.game.currentPath = [];
  state.game.pathSet = new Set();
  renderGrid();
  renderCurrentWord();
}

function buildCurrentWord() {
  return state.game.currentPath.map((index) => state.game.gridLetters[index]).join("");
}

function submitCurrentWord() {
  const word = buildCurrentWord();

  if (word.length < 3) {
    setStatus("Word must be at least 3 letters.", "warn");
    return;
  }

  if (state.game.foundWords.has(word)) {
    setStatus("Word already found.", "warn");
    clearCurrentPath();
    return;
  }

  if (state.game.targetSet.has(word)) {
    handleFoundTargetWord(word);
    return;
  }

  if (state.config.allowAnyWordHints && state.data.dictionary.has(word)) {
    handleFoundValidNonTargetWord(word);
    return;
  }

  setStatus("Not a valid puzzle word.", "warn");
  clearCurrentPath();
}

function handleFoundTargetWord(word) {
  const isSpangram = word === state.game.spangram;

  // Record which cell indices belong to this found word so they persist on the grid
  const pathSnapshot = [...state.game.currentPath];
  state.game.foundWordPaths.set(word, pathSnapshot);
  pathSnapshot.forEach((idx) => {
    state.game.foundCellIndices.set(idx, isSpangram ? "spangram" : "found");
  });

  state.game.foundWords.add(word);
  if (state.game.hintVisual?.word === word) {
    state.game.hintVisual = null;
  }
  state.game.score += word.length * 10;
  earnHintPoint(word, true);
  const done = state.game.foundWords.size === state.game.targetWords.length;

  let msg;
  if (done) {
    msg = "Puzzle solved! Start a new game for another round.";
  } else if (isSpangram) {
    msg = `✨ Spangram: "${word}" — the theme word!`;
  } else {
    msg = `Found: ${word}`;
  }

  setStatus(msg, "good");
  clearCurrentPath();
  renderAll();
}

function handleFoundValidNonTargetWord(word) {
  state.game.score += Math.max(5, word.length * 2);
  earnHintPoint(word, false);
  setStatus(`Valid dictionary word: ${word}. Hint progress increased.`, "good");

  clearCurrentPath();
  renderAll();
}

function earnHintPoint(word, isTargetWord) {
  if (isTargetWord) {
    state.game.hintPoints += 1;
    return;
  }

  if (!state.config.allowAnyWordHints) {
    return;
  }

  if (state.game.solvedAnyWordForHints.has(word)) {
    return;
  }

  state.game.solvedAnyWordForHints.add(word);
  state.game.hintPoints += 1;
}

function useHint() {
  if (state.game.hintsUsed >= state.config.maxHintsPerGame) {
    setStatus("No hints remaining in this game.", "warn");
    return;
  }

  const cost = getHintCost(state.config.hintDifficulty);
  if (cost > 0 && state.game.hintPoints < cost) {
    setStatus(`Need ${cost} hint points to use a hint.`, "warn");
    return;
  }

  const unsolved = state.game.targetWords.filter((word) => !state.game.foundWords.has(word));
  if (!unsolved.length) {
    setStatus("All target words are solved.", "good");
    return;
  }

  const word = unsolved[0];
  const previousStage = state.game.revealedStagesByWord[word] ?? -1;
  const effectiveStages = state.config.hintProgressionEnabled ? HINT_STAGES : [HINT_STAGES[0]];
  const stageIndex = Math.min(previousStage + 1, effectiveStages.length - 1);
  const stage = effectiveStages[stageIndex];
  const indices = state.game.targetWordPaths.get(word) || [];

  state.game.revealedStagesByWord[word] = stageIndex;
  state.game.hintVisual = { word, stage, indices };
  state.game.hintPoints -= cost;
  state.game.hintsUsed += 1;

  const hintText = buildHintText(word, stage);
  setStatus(`Hint used: ${hintText}`, "good");
  renderAll();
}

function getHintCost(difficulty) {
  return difficulty in HINT_COST ? HINT_COST[difficulty] : HINT_COST.normal;
}

function buildHintText(word, stage) {
  if (stage === "letters") {
    return `Hint for ${word}: letters highlighted on the grid.`;
  }

  if (stage === "first-letter") {
    return `Hint for ${word}: first highlighted letter is flashing.`;
  }

  return `Hint for ${word}: highlighted letters are flashing in order.`;
}

function setStatus(text, tone) {
  ui.statusMessage.textContent = text;
  ui.statusMessage.classList.remove("status-good", "status-warn");
  if (tone === "good") {
    ui.statusMessage.classList.add("status-good");
  }
  if (tone === "warn") {
    ui.statusMessage.classList.add("status-warn");
  }
}

function isAdjacent(a, b) {
  const side = state.game.side;
  const rowA = Math.floor(a / side);
  const colA = a % side;
  const rowB = Math.floor(b / side);
  const colB = b % side;

  const rowDiff = Math.abs(rowA - rowB);
  const colDiff = Math.abs(colA - colB);

  return rowDiff <= 1 && colDiff <= 1;
}

function shuffle(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function randomLetter() {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  return alphabet[Math.floor(Math.random() * alphabet.length)];
}
