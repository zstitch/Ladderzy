import wordData from "../data/wordData.json";

export interface ThemeInfo {
  id: string;
  name: string;
  icon: string;
  wordCount: number;
  sampleWords: string[];
}

export interface PuzzleState {
  startWord: string;
  targetWord: string;
  estimatedSteps: number;
  difficulty: "easy" | "medium" | "hard";
  theme?: string | null;
  mode: "random" | "classic";
}

export interface MoveValidation {
  isValid: boolean;
  error?: string;
  word?: string;
  diffIndex?: number;
  isTarget?: boolean;
}

export interface HintResponse {
  similarWords: string[];
  nextBestWord: string | null;
  remainingSteps: number | null;
  letterHint: string | null;
}

export interface SolverResult {
  solvable: boolean;
  path: string[];
  steps: number;
  message?: string;
}

export type WordLength = 3 | 4 | 5;

export const OBSCURE_WORDS_BLOCKLIST: Set<string> = new Set([
  "opt", "ops", "nth", "ect", "etc", "tat", "tsk", "qat", "suq",
  "ugh", "umm", "ted", "par", "ire", "jut", "ode", "roe", "rad",
]);

const COMMON_WORDS_SET: Set<string> = new Set(
  (wordData.common_words as string[])
    .map((w) => w.toLowerCase())
    .filter((w) => !OBSCURE_WORDS_BLOCKLIST.has(w))
);

const EXTRA_WORDS_BY_LENGTH: Record<WordLength, string[]> = {
  3: ["cat", "cot", "cog", "dog", "sun", "sin", "sir", "air", "aim", "arm", "are", "ace", "ice", "sue", "cue", "due"],
  4: [],
  5: ["juise", "guise", "joice", "voice", "juice", "juicy"],
};

const WORDS_BY_LENGTH: Record<WordLength, Set<string>> = {
  3: new Set([
    ...((wordData as any).words_by_length?.["3"] || [])
      .map((w: string) => w.toLowerCase())
      .filter((w: string) => !OBSCURE_WORDS_BLOCKLIST.has(w)),
    ...EXTRA_WORDS_BY_LENGTH[3],
  ]),
  4: COMMON_WORDS_SET,
  5: new Set([
    ...((wordData as any).words_by_length?.["5"] || [])
      .map((w: string) => w.toLowerCase())
      .filter((w: string) => !OBSCURE_WORDS_BLOCKLIST.has(w)),
    ...EXTRA_WORDS_BY_LENGTH[5],
  ]),
};

const PREDEFINED_GAMES_BY_LENGTH: Record<WordLength, Record<"easy" | "medium" | "hard", [string, string][]>> =
  (wordData as any).predefined_games_by_length || {
    3: { easy: [], medium: [], hard: [] },
    4: wordData.predefined_games as Record<"easy" | "medium" | "hard", [string, string][]>,
    5: { easy: [], medium: [], hard: [] },
  };

const THEMED_WORDS: Record<string, string[]> = wordData.themes as Record<string, string[]>;

export const PREDEFINED_GAMES: Record<"easy" | "medium" | "hard", [string, string][]> =
  wordData.predefined_games as Record<"easy" | "medium" | "hard", [string, string][]>;

export const THEMES_LIST: ThemeInfo[] = [
  {
    id: "all",
    name: "All Words",
    icon: "🌐",
    wordCount: COMMON_WORDS_SET.size,
    sampleWords: ["COLD", "WARM", "GOLD", "LEAD", "MOON", "BEAR"],
  },
  {
    id: "animals",
    name: "Animals",
    icon: "🐾",
    wordCount: (THEMED_WORDS["animals"] || []).length,
    sampleWords: ["BEAR", "BIRD", "DEER", "DUCK", "FROG", "LION"],
  },
  {
    id: "colors",
    name: "Colors",
    icon: "🎨",
    wordCount: (THEMED_WORDS["colors"] || []).length,
    sampleWords: ["BLUE", "CYAN", "GOLD", "GRAY", "PINK", "ROSE"],
  },
  {
    id: "food",
    name: "Food",
    icon: "🍕",
    wordCount: (THEMED_WORDS["food"] || []).length,
    sampleWords: ["BAKE", "BEEF", "CAKE", "DISH", "FISH", "MEAL"],
  },
  {
    id: "nature",
    name: "Nature",
    icon: "🌿",
    wordCount: (THEMED_WORDS["nature"] || []).length,
    sampleWords: ["BARK", "DAWN", "LAKE", "MIST", "POND", "WIND"],
  },
  {
    id: "common",
    name: "Common",
    icon: "📚",
    wordCount: (THEMED_WORDS["common"] || []).length,
    sampleWords: ["BACK", "CARD", "DEEP", "EAST", "FIRE", "HOPE"],
  },
];

export function isOneLetterDifference(w1: string, w2: string): boolean {
  if (w1.length !== w2.length) return false;
  let diff = 0;
  for (let i = 0; i < w1.length; i++) {
    if (w1[i] !== w2[i]) diff++;
    if (diff > 1) return false;
  }
  return diff === 1;
}

export function isValidWord(word: string, length?: WordLength): boolean {
  const w = word.toLowerCase().trim();
  if (OBSCURE_WORDS_BLOCKLIST.has(w)) return false;
  const len = (length || (w.length as WordLength)) as WordLength;
  const pool = WORDS_BY_LENGTH[len] || COMMON_WORDS_SET;
  return pool.has(w);
}

export function getWordNeighbors(word: string): string[] {
  const w = word.toLowerCase().trim();
  const len = w.length as WordLength;
  const pool = WORDS_BY_LENGTH[len] || COMMON_WORDS_SET;
  const neighbors: string[] = [];
  for (const candidate of pool) {
    if (isOneLetterDifference(w, candidate)) {
      neighbors.push(candidate);
    }
  }
  return neighbors;
}

export function findShortestPathBFS(startWord: string, targetWord: string): string[] | null {
  const start = startWord.toLowerCase().trim();
  const target = targetWord.toLowerCase().trim();

  if (start === target) return [start.toUpperCase()];
  if (!isValidWord(start) || !isValidWord(target)) return null;

  const queue: string[][] = [[start]];
  const visited = new Set<string>([start]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const current = path[path.length - 1];

    for (const neighbor of getWordNeighbors(current)) {
      if (neighbor === target) {
        return [...path, target].map((w) => w.toUpperCase());
      }
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push([...path, neighbor]);
      }
    }
  }

  return null;
}

export function findReachableWords(
  startWord: string,
  minDist: number,
  maxDist: number
): Map<string, number> {
  const start = startWord.toLowerCase().trim();
  const reachable = new Map<string, number>();

  if (!isValidWord(start)) return reachable;

  const visited = new Map<string, number>();
  visited.set(start, 0);
  const queue: string[] = [start];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const dist = visited.get(current)!;

    if (dist >= maxDist) continue;

    for (const neighbor of getWordNeighbors(current)) {
      if (!visited.has(neighbor)) {
        const nextDist = dist + 1;
        visited.set(neighbor, nextDist);
        queue.push(neighbor);

        if (nextDist >= minDist && nextDist <= maxDist) {
          reachable.set(neighbor, nextDist);
        }
      }
    }
  }

  return reachable;
}

function countMatchingPositions(w1: string, w2: string): number {
  let matches = 0;
  const len = Math.min(w1.length, w2.length);
  for (let i = 0; i < len; i++) {
    if (w1[i].toLowerCase() === w2[i].toLowerCase()) {
      matches++;
    }
  }
  return matches;
}

export function generateRandomPuzzle(
  difficulty: "easy" | "medium" | "hard" = "medium",
  theme?: string | null,
  wordLength: WordLength = 4
): PuzzleState {
  const diffRanges: Record<string, [number, number]> = {
    easy: [3, 4],
    medium: [5, 6],
    hard: [6, 8],
  };

  const [minDist, maxDist] = diffRanges[difficulty] || [4, 6];
  const lengthPool = WORDS_BY_LENGTH[wordLength] || COMMON_WORDS_SET;

  let pool: string[] = Array.from(lengthPool);
  if (wordLength === 4 && theme && theme !== "all" && THEMED_WORDS[theme.toLowerCase()]) {
    const themed = THEMED_WORDS[theme.toLowerCase()].filter((w) => COMMON_WORDS_SET.has(w));
    if (themed.length >= 8) {
      pool = themed;
    }
  }

  // Shuffle pool to pick random start words with at least 2 neighbors
  const shuffledStarts = [...pool].sort(() => Math.random() - 0.5);

  // Quick BFS attempt limit to prevent any UI freezing (max 15 attempts)
  const maxAttempts = Math.min(15, shuffledStarts.length);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const startCandidate = shuffledStarts[attempt];
    const neighbors = getWordNeighbors(startCandidate);
    if (neighbors.length < 2) continue;

    const reachable = findReachableWords(startCandidate, minDist, maxDist);
    if (reachable.size === 0) continue;

    const candidateTargets: string[] = [];
    reachable.forEach((dist, word) => {
      if (getWordNeighbors(word).length >= 2) {
        candidateTargets.push(word);
      }
    });

    if (candidateTargets.length > 0) {
      let targetCandidates = candidateTargets;
      if (theme && theme !== "all" && pool.length > 0) {
        const themedTargets = candidateTargets.filter((w) => pool.includes(w));
        if (themedTargets.length > 0) {
          targetCandidates = themedTargets;
        }
      }

      // Enforce rule: startWord and targetWord may share at most 1 letter in the same index position
      // (For 3L and 4L: prefer 0, max 1; for 5L: max 1)
      const maxAllowed = wordLength === 5 ? 1 : 0;
      let nonBoringTargets = targetCandidates.filter((w) => countMatchingPositions(startCandidate, w) <= maxAllowed);
      if (nonBoringTargets.length === 0) {
        nonBoringTargets = targetCandidates.filter((w) => countMatchingPositions(startCandidate, w) <= 1);
      }
      if (nonBoringTargets.length > 0) {
        targetCandidates = nonBoringTargets;
      }

      const chosenTarget = targetCandidates[Math.floor(Math.random() * targetCandidates.length)];
      const optimalPath = findShortestPathBFS(startCandidate, chosenTarget);
      const steps = optimalPath ? optimalPath.length - 1 : reachable.get(chosenTarget) || minDist;

      // Hard check: ensure generated words match wordLength
      if (startCandidate.length === wordLength && chosenTarget.length === wordLength) {
        return {
          startWord: startCandidate.toUpperCase(),
          targetWord: chosenTarget.toUpperCase(),
          estimatedSteps: steps,
          difficulty,
          theme,
          mode: "random",
        };
      }
    }
  }

  // Fallback to verified curated puzzles for this EXACT word length ONLY (never 4L when 3L/5L is requested)
  const gamesForLen = PREDEFINED_GAMES_BY_LENGTH[wordLength];
  const predefinedPool = (gamesForLen && gamesForLen[difficulty] && gamesForLen[difficulty].length > 0)
    ? gamesForLen[difficulty]
    : (gamesForLen && gamesForLen.medium && gamesForLen.medium.length > 0)
    ? gamesForLen.medium
    : (gamesForLen && gamesForLen.easy && gamesForLen.easy.length > 0)
    ? gamesForLen.easy
    : null;

  if (predefinedPool && predefinedPool.length > 0) {
    const [fbStart, fbTarget] = predefinedPool[Math.floor(Math.random() * predefinedPool.length)];
    const fbPath = findShortestPathBFS(fbStart, fbTarget);
    return {
      startWord: fbStart.toUpperCase(),
      targetWord: fbTarget.toUpperCase(),
      estimatedSteps: fbPath ? fbPath.length - 1 : (difficulty === "easy" ? 3 : difficulty === "medium" ? 5 : 7),
      difficulty,
      theme: null,
      mode: "random",
    };
  }

  // Extreme fallback if something is missing, strictly respecting wordLength
  const anyWords = Array.from(lengthPool);
  const fbStart = anyWords[0] || (wordLength === 3 ? "CAT" : wordLength === 5 ? "BEACH" : "COLD");
  const fbTarget = anyWords[1] || (wordLength === 3 ? "DOG" : wordLength === 5 ? "PLATE" : "WARM");
  return {
    startWord: fbStart.toUpperCase(),
    targetWord: fbTarget.toUpperCase(),
    estimatedSteps: 3,
    difficulty,
    theme: null,
    mode: "random",
  };
}

export function validateMove(
  currentWord: string,
  inputWord: string,
  targetWord?: string
): MoveValidation {
  const curr = currentWord.trim().toLowerCase();
  const next = inputWord.trim().toLowerCase();

  if (next.length !== curr.length) {
    return { isValid: false, error: `Word must be exactly ${curr.length} letters.` };
  }

  if (!/^[a-z]+$/.test(next)) {
    return { isValid: false, error: "Use letters A-Z only." };
  }

  if (!isValidWord(next)) {
    return { isValid: false, error: `'${next.toUpperCase()}' is not in the dictionary.` };
  }

  if (curr === next) {
    return { isValid: false, error: "Word cannot be identical to current word." };
  }

  if (!isOneLetterDifference(curr, next)) {
    return { isValid: false, error: "You must change exactly one letter." };
  }

  let diffIndex = -1;
  for (let i = 0; i < curr.length; i++) {
    if (curr[i] !== next[i]) {
      diffIndex = i;
      break;
    }
  }

  const isTarget = targetWord ? next === targetWord.trim().toLowerCase() : false;

  return {
    isValid: true,
    word: next.toUpperCase(),
    diffIndex,
    isTarget,
  };
}

export function getHint(currentWord: string, targetWord: string): HintResponse {
  const curr = currentWord.trim().toLowerCase();
  const target = targetWord.trim().toLowerCase();

  const neighbors = getWordNeighbors(curr)
    .slice(0, 10)
    .map((w) => w.toUpperCase());

  const optimalPath = findShortestPathBFS(curr, target);

  let nextBestWord: string | null = null;
  let remainingSteps: number | null = null;
  let letterHint: string | null = null;

  if (optimalPath && optimalPath.length > 1) {
    const nextStep = optimalPath[1].toLowerCase();
    nextBestWord = nextStep.toUpperCase();
    remainingSteps = optimalPath.length - 1;

    for (let i = 0; i < curr.length; i++) {
      if (curr[i] !== nextStep[i]) {
        letterHint = `Change letter #${i + 1}: '${curr[i].toUpperCase()}' → '${nextStep[i].toUpperCase()}'`;
        break;
      }
    }
  }

  return {
    similarWords: neighbors,
    nextBestWord,
    remainingSteps,
    letterHint,
  };
}

export function solvePuzzle(startWord: string, targetWord: string): SolverResult {
  const path = findShortestPathBFS(startWord, targetWord);
  if (!path) {
    return {
      solvable: false,
      path: [],
      steps: 0,
      message: "No valid ladder exists between these words in the dictionary.",
    };
  }
  return {
    solvable: true,
    path,
    steps: path.length - 1,
  };
}
