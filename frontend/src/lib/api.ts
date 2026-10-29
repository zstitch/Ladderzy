import {
  generateRandomPuzzle,
  validateMove,
  getHint,
  solvePuzzle,
  PREDEFINED_GAMES,
  THEMES_LIST,
  PuzzleState,
  MoveValidation,
  HintResponse,
  SolverResult,
  WordLength,
} from "./gameEngine";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

let isBackendAvailable = false;

export async function checkBackendStatus(): Promise<{
  connected: boolean;
  totalWords?: number;
  engine: "python" | "typescript";
}> {
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`${API_BASE_URL}/api/status`, {
      signal: controller.signal,
    });
    clearTimeout(id);
    if (res.ok) {
      const data = await res.json();
      isBackendAvailable = true;
      return {
        connected: true,
        totalWords: data.total_words,
        engine: "python",
      };
    }
  } catch {
    // backend unavailable, fallback
  }
  isBackendAvailable = false;
  return {
    connected: false,
    totalWords: 1851,
    engine: "typescript",
  };
}

export async function fetchRandomPuzzle(
  difficulty: "easy" | "medium" | "hard",
  theme?: string | null,
  wordLength: WordLength = 4
): Promise<PuzzleState> {
  if (wordLength === 4 && isBackendAvailable) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/puzzle/random`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          difficulty,
          theme: theme === "all" ? null : theme,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.start_word && data.target_word && data.start_word.length === 4 && data.target_word.length === 4) {
          return {
            startWord: data.start_word,
            targetWord: data.target_word,
            estimatedSteps: data.estimated_steps,
            difficulty: data.difficulty,
            theme: data.theme,
            mode: "random",
          };
        }
      }
    } catch {
      // Fallback below
    }
  }
  return generateRandomPuzzle(difficulty, theme, wordLength);
}

export async function apiValidateMove(
  currentWord: string,
  nextWord: string,
  targetWord?: string
): Promise<MoveValidation> {
  if (currentWord.length === 4 && isBackendAvailable) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_word: currentWord,
          next_word: nextWord,
          target_word: targetWord,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return {
          isValid: data.is_valid,
          error: data.error,
          word: data.word,
          diffIndex: data.diff_index,
          isTarget: data.is_target,
        };
      }
    } catch {
      // Fallback
    }
  }
  return validateMove(currentWord, nextWord, targetWord);
}

export async function apiGetHint(
  currentWord: string,
  targetWord: string
): Promise<HintResponse> {
  if (currentWord.length === 4 && isBackendAvailable) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/hint`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_word: currentWord,
          target_word: targetWord,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return {
          similarWords: data.similar_words,
          nextBestWord: data.next_best_word,
          remainingSteps: data.remaining_steps,
          letterHint: data.letter_hint,
        };
      }
    } catch {
      // Fallback
    }
  }
  return getHint(currentWord, targetWord);
}

export async function apiSolvePuzzle(
  startWord: string,
  targetWord: string
): Promise<SolverResult> {
  if (startWord.length === 4 && isBackendAvailable) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/solve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          start_word: startWord,
          target_word: targetWord,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return {
          solvable: data.solvable,
          path: data.path,
          steps: data.steps,
          message: data.message,
        };
      }
    } catch {
      // Fallback
    }
  }
  return solvePuzzle(startWord, targetWord);
}

export { PREDEFINED_GAMES, THEMES_LIST };
export type { WordLength };
