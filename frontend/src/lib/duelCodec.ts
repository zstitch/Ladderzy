import wordData from "../data/wordData.json";
import { WordLength, OBSCURE_WORDS_BLOCKLIST } from "./gameEngine";

// Build deterministic sorted word arrays for index-based 6-character room codes
const buildSortedList = (len: WordLength): string[] => {
  const raw: string[] =
    len === 4
      ? [...((wordData as any).words_by_length?.["4"] || []), ...((wordData as any).common_words || [])]
      : (wordData as any).words_by_length?.[String(len)] || [];

  const set = new Set<string>();
  for (const w of raw) {
    const clean = w.toLowerCase().trim();
    if (clean.length === len && !OBSCURE_WORDS_BLOCKLIST.has(clean)) {
      set.add(clean);
    }
  }
  return Array.from(set).sort();
};

const SORTED_WORDS: Record<WordLength, string[]> = {
  3: buildSortedList(3),
  4: buildSortedList(4),
  5: buildSortedList(5),
};

const OFFSETS = {
  3: 0,
  4: SORTED_WORDS[3].length * SORTED_WORDS[3].length,
  5: SORTED_WORDS[3].length * SORTED_WORDS[3].length + SORTED_WORDS[4].length * SORTED_WORDS[4].length,
};

export interface DecodedDuel {
  startWord: string;
  targetWord: string;
  wordLength: WordLength;
  score: number;
  code: string;
}

/**
 * Encodes startWord, targetWord, and score into a compact 6-character Base36 room code.
 * Example: 'LADS', 'OOZE', 1000 => '10HGU4'
 */
export function encodeDuelCode(
  startWord: string,
  targetWord: string,
  score: number = 1000
): string | null {
  const s = startWord.toLowerCase().trim();
  const t = targetWord.toLowerCase().trim();
  const len = s.length as WordLength;

  if (t.length !== len || (len !== 3 && len !== 4 && len !== 5)) return null;

  const list = SORTED_WORDS[len];
  if (!list) return null;

  const idx1 = list.indexOf(s);
  const idx2 = list.indexOf(t);
  if (idx1 === -1 || idx2 === -1) return null;

  const pairIndex = OFFSETS[len] + idx1 * list.length + idx2;
  const clampedScore = Math.min(1000, Math.max(100, Math.round(score)));
  // 51 discrete score steps (0 to 50, each step = 20 pts)
  const scoreStep = Math.min(50, Math.max(0, Math.round(clampedScore / 20)));
  const composite = BigInt(pairIndex) * BigInt(51) + BigInt(scoreStep);

  return composite.toString(36).toUpperCase().padStart(6, "0");
}

/**
 * Decodes a 6-character room code (e.g. '10HGU4' or '#10HGU4')
 * OR human-readable word pair (e.g. 'LADS-OOZE' or 'LADS OOZE').
 */
export function decodeDuelCode(input: string): DecodedDuel | null {
  if (!input) return null;
  const clean = input.toUpperCase().trim().replace(/^#/, "");

  // 1. Check for human-readable word pair: "LADS-OOZE", "COLD WARM", "CAT/DOG"
  const pairMatch = clean.match(/^([A-Z]{3,5})[\s\-_➔/]+([A-Z]{3,5})$/);
  if (pairMatch) {
    const s = pairMatch[1];
    const t = pairMatch[2];
    const len = s.length as WordLength;
    if (s.length === t.length && (len === 3 || len === 4 || len === 5)) {
      const list = SORTED_WORDS[len];
      if (list && list.includes(s.toLowerCase()) && list.includes(t.toLowerCase())) {
        const generatedCode = encodeDuelCode(s, t, 1000) || clean;
        return {
          startWord: s,
          targetWord: t,
          wordLength: len,
          score: 1000,
          code: generatedCode,
        };
      }
    }
  }

  // 2. Decode 6-character Base36 code
  if (/^[0-9A-Z]{4,8}$/.test(clean)) {
    try {
      const composite = BigInt(parseInt(clean, 36));
      const scoreStep = Number(composite % BigInt(51));
      const score = Math.min(1000, Math.max(100, scoreStep * 20));
      const pairIndex = Number(composite / BigInt(51));

      let len: WordLength = 3;
      let localPair = pairIndex;
      if (pairIndex >= OFFSETS[5]) {
        len = 5;
        localPair = pairIndex - OFFSETS[5];
      } else if (pairIndex >= OFFSETS[4]) {
        len = 4;
        localPair = pairIndex - OFFSETS[4];
      }

      const list = SORTED_WORDS[len];
      if (!list) return null;

      const idx1 = Math.floor(localPair / list.length);
      const idx2 = localPair % list.length;

      if (idx1 >= list.length || idx2 >= list.length) return null;

      return {
        startWord: list[idx1].toUpperCase(),
        targetWord: list[idx2].toUpperCase(),
        wordLength: len,
        score,
        code: clean,
      };
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Generates formatted social card text for pasting into WhatsApp, Discord, iMessage, etc.
 */
export function formatDuelCard(
  code: string,
  startWord: string,
  targetWord: string,
  score: number,
  wordLength: number,
  originUrl?: string
): string {
  const shortLink = originUrl ? `${originUrl}?duel=${code}` : `?duel=${code}`;
  return (
    `⚔️ WORD LADDER DUEL CHALLENGE\n` +
    `Room Code: #${code}\n` +
    `Ladder: ${startWord} ➔ ${targetWord} (${wordLength} Letters)\n` +
    `🎯 Target Score to Beat: ${score} pts\n\n` +
    `👉 Join Room: ${shortLink}`
  );
}
