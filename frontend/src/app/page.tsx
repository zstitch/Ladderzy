"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  Trophy,
  Gamepad2,
  BarChart3,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Eye,
  Flag,
  Target,
  ArrowRight,
  Pencil,
  Shuffle,
  Volume2,
  VolumeX,
  Zap,
  Sparkles,
  Layers,
  Timer,
  Medal,
  Undo2,
  AlertTriangle,
  Swords,
  Check,
  KeyRound,
  User,
  LogOut,
} from "lucide-react";

import { HintModal } from "@/components/HintModal";
import { VictoryModal } from "@/components/VictoryModal";
import { SolveModal } from "@/components/SolveModal";
import { RulesModal } from "@/components/RulesModal";
import { StatsModal, UserStats } from "@/components/StatsModal";
import { DuelModal } from "@/components/DuelModal";
import { LiveRaceModal } from "@/components/LiveRaceModal";
import { RaceHUD } from "@/components/RaceHUD";
import { RaceCountdown } from "@/components/RaceCountdown";
import { RacePodiumModal } from "@/components/RacePodiumModal";
import { AuthModal, PlayerProfile } from "@/components/AuthModal";
import { decodeDuelCode, encodeDuelCode, DecodedDuel } from "@/lib/duelCodec";
import {
  RealtimeRaceManager,
  RaceRoomState,
  RacerPlayer,
  generateRoomCode,
} from "@/lib/realtimeRace";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";

import {
  checkBackendStatus,
  fetchRandomPuzzle,
  apiValidateMove,
  apiGetHint,
  apiSolvePuzzle,
  WordLength,
} from "@/lib/api";
import {
  HintResponse,
  SolverResult,
  THEMES_LIST,
  findShortestPathBFS,
  isValidWord,
  getWordNeighbors,
} from "@/lib/gameEngine";
import { sounds } from "@/lib/soundEffects";
import { CURATED_LEVELS } from "@/lib/levels";

// ─── Scoring Constants ────────────────────────────────────────────────────────
const BASE_SCORE = 1000;
const EXTRA_STEP_PENALTY = 150;
const TIME_PENALTY_PER_SEC = 5;
const HINT_PENALTY = 200;
const SCORE_FLOOR = 100;

// ─── Leaderboard seed profiles ────────────────────────────────────────────────
interface LeaderboardEntry {
  rank: number;
  name: string;
  score: number;
  steps: number;
  timeSeconds: number;
  isPlayer?: boolean;
}

const SEED_ENTRIES_BY_LENGTH: Record<WordLength, Omit<LeaderboardEntry, "rank">[]> = {
  3: [
    { name: "LexiMaster", score: 960, steps: 3, timeSeconds: 8 },
    { name: "NovaSolve",  score: 890, steps: 3, timeSeconds: 18 },
    { name: "Aryan",      score: 820, steps: 4, timeSeconds: 15 },
    { name: "Zeynep",     score: 760, steps: 4, timeSeconds: 25 },
    { name: "WordWizard", score: 710, steps: 5, timeSeconds: 30 },
  ],
  4: [
    { name: "LexiMaster", score: 940, steps: 4, timeSeconds: 12 },
    { name: "NovaSolve",  score: 870, steps: 4, timeSeconds: 28 },
    { name: "Aryan",      score: 810, steps: 5, timeSeconds: 22 },
    { name: "Zeynep",     score: 755, steps: 5, timeSeconds: 38 },
    { name: "WordWizard", score: 690, steps: 6, timeSeconds: 45 },
  ],
  5: [
    { name: "LexiMaster", score: 910, steps: 5, timeSeconds: 19 },
    { name: "NovaSolve",  score: 850, steps: 5, timeSeconds: 34 },
    { name: "Aryan",      score: 790, steps: 6, timeSeconds: 29 },
    { name: "Zeynep",     score: 730, steps: 6, timeSeconds: 42 },
    { name: "WordWizard", score: 660, steps: 7, timeSeconds: 52 },
  ],
};

function buildLeaderboard(
  playerScore: number | null,
  playerSteps: number,
  playerTime: number,
  playerName: string,
  len: WordLength = 4
): LeaderboardEntry[] {
  const seedPool = SEED_ENTRIES_BY_LENGTH[len] || SEED_ENTRIES_BY_LENGTH[4];
  const entries: Omit<LeaderboardEntry, "rank">[] = [...seedPool];

  if (playerScore !== null) {
    // Insert player entry
    entries.push({
      name: playerName || "YOU",
      score: playerScore,
      steps: playerSteps,
      timeSeconds: playerTime,
      isPlayer: true,
    });
  }

  // Sort by score descending, stable
  entries.sort((a, b) => b.score - a.score);

  const ranked = entries.map((e, i) => ({ ...e, rank: i + 1 }));
  const playerRanked = ranked.find((e) => e.isPlayer);

  // If player is within top 5, return top 5
  if (!playerRanked || playerRanked.rank <= 5) {
    return ranked.slice(0, 5);
  }

  // If player is outside top 5, show top 4 + player entry so the player ALWAYS sees their own score & rank
  return [...ranked.slice(0, 4), playerRanked];
}

const DEFAULT_STATS: UserStats = {
  played: 0,
  won: 0,
  currentStreak: 0,
  bestStreak: 0,
  optimalWins: 0,
};

// ─── Scoring helper ───────────────────────────────────────────────────────────
function computeScore(stepsTaken: number, optimalSteps: number, elapsedSeconds: number, hintsUsed: number, usedSolution: boolean): number {
  if (usedSolution) return 0;
  const extraStepPenalty = Math.max(0, stepsTaken - optimalSteps) * EXTRA_STEP_PENALTY;
  const timePenalty = elapsedSeconds * TIME_PENALTY_PER_SEC;
  const hintPenalty = hintsUsed * HINT_PENALTY;
  return Math.max(SCORE_FLOOR, BASE_SCORE - extraStepPenalty - timePenalty - hintPenalty);
}

// ─── Rank badge helper ────────────────────────────────────────────────────────
function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <span className="text-[11px] font-black text-amber-400 font-mono">#1</span>;
  if (rank === 2) return <span className="text-[11px] font-black text-sky-300 font-mono">#2</span>;
  if (rank === 3) return <span className="text-[11px] font-black text-orange-400 font-mono">#3</span>;
  return <span className="text-[11px] font-bold text-slate-400 font-mono">#{rank}</span>;
}

// ─── Challenge Duel Interface ─────────────────────────────────────────────────
export interface ChallengeDuel {
  challengerName: string;
  challengerScore: number;
  startWord: string;
  targetWord: string;
  wordLength: WordLength;
  roomCode?: string;
}

function WordLadderGame() {
  const searchParams = useSearchParams();

  // ── Duel & Live Race Challenge State ───────────────────────────────────────
  const [challengeDuel, setChallengeDuel] = useState<ChallengeDuel | null>(null);
  const [challengeToast, setChallengeToast] = useState<string | null>(null);
  const [copiedChallenge, setCopiedChallenge] = useState<boolean>(false);
  const [isDuelModalOpen, setIsDuelModalOpen] = useState<boolean>(false);
  const [duelModalInitialTab, setDuelModalInitialTab] = useState<"share" | "join">("share");
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);

  // ── Live Race Room State ───────────────────────────────────────────────────
  const [raceRoomState, setRaceRoomState] = useState<RaceRoomState>({
    code: "",
    status: "idle",
    hostId: "",
    wordLength: 4,
    startWord: "",
    targetWord: "",
    estimatedSteps: 4,
    startTime: null,
    countdown: 3,
    players: [],
    winner: null,
  });
  const raceManagerRef = useRef<RealtimeRaceManager | null>(null);
  const [raceModalInitialTab, setRaceModalInitialTab] = useState<"host" | "join" | "offline">("host");

  // ── Mode & Curated Levels State ────────────────────────────────────────────
  const [currentLevelIndex, setCurrentLevelIndex] = useState<number>(0);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">(CURATED_LEVELS[0].difficulty);
  const [wordLength, setWordLength] = useState<WordLength>(CURATED_LEVELS[0].wordLength);
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null);

  // ── Puzzle State ───────────────────────────────────────────────────────────
  const [startWord, setStartWord] = useState<string>(CURATED_LEVELS[0].start);
  const [targetWord, setTargetWord] = useState<string>(CURATED_LEVELS[0].target);
  const [estimatedSteps, setEstimatedSteps] = useState<number>(CURATED_LEVELS[0].optimalSteps);
  const [stepHistory, setStepHistory] = useState<string[]>([CURATED_LEVELS[0].start]);
  const path = stepHistory;
  const setPath = setStepHistory;

  // ── Input State ────────────────────────────────────────────────────────────
  const [currentInput, setCurrentInput] = useState<string[]>(Array(CURATED_LEVELS[0].wordLength).fill(""));
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shakeInput, setShakeInput] = useState<boolean>(false);
  const [successGlow, setSuccessGlow] = useState<boolean>(false);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);
  const inputTileRefs = useRef<(HTMLButtonElement | null)[]>(Array(CURATED_LEVELS[0].wordLength).fill(null));
  const autoSubmitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Scoring / Timer State ──────────────────────────────────────────────────
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [hintsUsed, setHintsUsed] = useState<number>(0);
  const hintsUsedRef = useRef<number>(0);
  const [usedSolution, setUsedSolution] = useState<boolean>(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const [userProfile, setUserProfile] = useState<PlayerProfile | null>(null);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState<boolean>(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const effectivePlayerName = userProfile
    ? `${userProfile.avatar} ${userProfile.nickname}`
    : "YOU";
  const [bestScoresByLength, setBestScoresByLength] = useState<
    Record<WordLength, { score: number; steps: number; time: number } | null>
  >({ 3: null, 4: null, 5: null });
  const currentBest = bestScoresByLength[wordLength] || (wordLength === 4 ? bestScoresByLength[4] : null);
  const bestScore = currentBest?.score ?? null;
  const bestSteps = currentBest?.steps ?? 0;
  const bestTime = currentBest?.time ?? 0;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Game Condition ─────────────────────────────────────────────────────────
  const [isWon, setIsWon] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);

  // ── Solution Confirm ───────────────────────────────────────────────────────
  const [showSolveConfirm, setShowSolveConfirm] = useState<boolean>(false);

  // ── Backend / Sound ────────────────────────────────────────────────────────
  const [backendConnected, setBackendConnected] = useState<boolean>(false);
  const [engineType, setEngineType] = useState<"python" | "typescript">("typescript");
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // ── Modals ─────────────────────────────────────────────────────────────────
  const [hintData, setHintData] = useState<HintResponse | null>(null);
  const [isHintOpen, setIsHintOpen] = useState<boolean>(false);
  const [isVictoryOpen, setIsVictoryOpen] = useState<boolean>(false);
  const [isSolveOpen, setIsSolveOpen] = useState<boolean>(false);
  const [solverResult, setSolverResult] = useState<SolverResult | null>(null);
  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
  const [isStatsOpen, setIsStatsOpen] = useState<boolean>(false);

  // ── Persistence ────────────────────────────────────────────────────────────
  const [stats, setStats] = useState<UserStats>(DEFAULT_STATS);

  // ── Live score preview (ticks down) ───────────────────────────────────────
  const stepsTaken = path.length - 1;
  const liveScore = computeScore(stepsTaken, estimatedSteps, elapsedSeconds, hintsUsed, usedSolution);

  // ── Leaderboard (Live dynamic sync while playing / on victory) ──────────────
  const isRoundActive = timerActive || stepsTaken > 0 || hintsUsed > 0 || isWon || finalScore !== null;
  const currentLeaderboardScore = isRoundActive
    ? (finalScore !== null ? finalScore : liveScore)
    : bestScore;
  const currentLeaderboardSteps = isRoundActive
    ? stepsTaken
    : (bestScore !== null ? bestSteps : 0);
  const currentLeaderboardTime = isRoundActive
    ? elapsedSeconds
    : (bestScore !== null ? bestTime : 0);

  const leaderboardEntries = buildLeaderboard(
    currentLeaderboardScore,
    currentLeaderboardSteps,
    currentLeaderboardTime,
    effectivePlayerName,
    wordLength
  );

  // ── Format seconds → MM:SS ─────────────────────────────────────────────────
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  // ── Backend health check & load state ─────────────────────────────────────
  useEffect(() => {
    checkBackendStatus().then((res) => {
      setBackendConnected(res.connected);
      setEngineType(res.engine);
    });

    if (typeof window !== "undefined") {
      try {
        const savedUser = localStorage.getItem("wordladder_user");
        if (savedUser) {
          setUserProfile(JSON.parse(savedUser));
        }

        const savedStats = localStorage.getItem("word_ladder_stats");
        if (savedStats) setStats(JSON.parse(savedStats));

        const loaded: Record<WordLength, { score: number; steps: number; time: number } | null> = { 3: null, 4: null, 5: null };
        ([3, 4, 5] as WordLength[]).forEach((len) => {
          const saved = localStorage.getItem(`word_ladder_best_score_${len}`);
          if (saved) {
            try { loaded[len] = JSON.parse(saved); } catch {}
          }
        });
        const legacy = localStorage.getItem("word_ladder_best_score");
        if (legacy && !loaded[4]) {
          try { loaded[4] = JSON.parse(legacy); } catch {}
        }
        setBestScoresByLength(loaded);
      } catch {
        // Private mode fallback
      }
    }

    // Supabase auth session listener
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session?.user) {
          const u = data.session.user;
          const meta = u.user_metadata || {};
          const nick = meta.nickname || meta.full_name || u.email?.split("@")[0] || "Player";
          const av = meta.avatar || "⚡";
          const profile: PlayerProfile = {
            id: u.id,
            nickname: nick,
            avatar: av,
            email: u.email,
            isGuest: false,
          };
          setUserProfile(profile);
          try {
            localStorage.setItem("wordladder_user", JSON.stringify(profile));
          } catch {}
        }
      });

      const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
        if (session?.user) {
          const u = session.user;
          const meta = u.user_metadata || {};
          const nick = meta.nickname || meta.full_name || u.email?.split("@")[0] || "Player";
          const av = meta.avatar || "⚡";
          const profile: PlayerProfile = {
            id: u.id,
            nickname: nick,
            avatar: av,
            email: u.email,
            isGuest: false,
          };
          setUserProfile(profile);
          try {
            localStorage.setItem("wordladder_user", JSON.stringify(profile));
          } catch {}
        } else if (event === "SIGNED_OUT") {
          setUserProfile(null);
          try {
            localStorage.removeItem("wordladder_user");
          } catch {}
        }
      });

      return () => {
        authSub.subscription.unsubscribe();
      };
    }
  }, []);

  // ── Profile Dropdown Click-Outside & Escape Listener ───────────────────────
  useEffect(() => {
    if (!isProfileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isProfileMenuOpen]);

  // ── Realtime Race Manager Lifecycle ───────────────────────────────────────
  useEffect(() => {
    let playerId = "player-" + Math.random().toString(36).substring(2, 8);
    if (typeof window !== "undefined") {
      const storedId = localStorage.getItem("wordladder_race_player_id");
      if (storedId) {
        playerId = storedId;
      } else {
        localStorage.setItem("wordladder_race_player_id", playerId);
      }
    }

    const localPlayer: RacerPlayer = {
      id: userProfile?.id || playerId,
      nickname: userProfile?.nickname || "Racer",
      avatar: userProfile?.avatar || "⚡",
      isHost: false,
      ready: true,
      currentWord: "",
      stepsCount: 0,
      finishedTime: null,
      rank: null,
      isLocal: true,
    };

    const manager = new RealtimeRaceManager(localPlayer, (newState) => {
      setRaceRoomState(newState);
    });
    raceManagerRef.current = manager;

    // Auto-join room if URL has ?room=... or ?party=... on mount
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const roomParam = urlParams.get("room") || urlParams.get("party");
      if (roomParam && !roomParam.includes("-") && roomParam.length <= 8) {
        setRaceModalInitialTab("join");
        setIsDuelModalOpen(true);
        manager.joinRoom(roomParam.trim().toUpperCase(), false);
      }
    }

    return () => {
      manager.leaveRoom();
    };
  }, [userProfile?.id, userProfile?.nickname, userProfile?.avatar]);

  // ── Timer: start on first valid move, stop on win/gameover ────────────────
  useEffect(() => {
    // Always clear first to prevent duplicate intervals
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (timerActive && !isWon && !isGameOver) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [timerActive, isWon, isGameOver]);

  // ── wordLength ref: always holds latest value, no stale closure risk ─────
  const wordLengthRef = useRef<WordLength>(wordLength);
  useEffect(() => { wordLengthRef.current = wordLength; }, [wordLength]);

  // ── Reset game state helper ────────────────────────────────────────────────
  // Takes len explicitly so it never reads stale state
  const resetGameState = useCallback((newStart: string, len: WordLength) => {
    // Cancel any pending auto-submit
    if (autoSubmitTimer.current) {
      clearTimeout(autoSubmitTimer.current);
      autoSubmitTimer.current = null;
    }
    // Stop timer immediately
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setStepHistory([newStart]);
    setCurrentInput(Array(len).fill(""));
    inputTileRefs.current = Array(len).fill(null);
    setFocusedIndex(0);
    setErrorMessage(null);
    setShakeInput(false);
    setSuccessGlow(false);
    setIsWon(false);
    setIsGameOver(false);
    setTimerActive(false);
    setElapsedSeconds(0);
    setHintsUsed(0);
    hintsUsedRef.current = 0;
    setUsedSolution(false);
    setFinalScore(null);
    setShowSolveConfirm(false);
    setTimeout(() => {
      inputTileRefs.current[0]?.focus();
      mobileInputRef.current?.focus();
    }, 10);
  // No wordLength dep: len is always passed explicitly
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Curated Level Loader ───────────────────────────────────────────────────
  const loadLevel = useCallback(
    (index: number) => {
      const clampedIndex = Math.max(0, Math.min(index, CURATED_LEVELS.length - 1));
      const lvl = CURATED_LEVELS[clampedIndex];
      setCurrentLevelIndex(clampedIndex);
      wordLengthRef.current = lvl.wordLength;
      setWordLength(lvl.wordLength);
      setDifficulty(lvl.difficulty);
      setStartWord(lvl.start);
      setTargetWord(lvl.target);
      setEstimatedSteps(lvl.optimalSteps);
      setChallengeDuel(null);
      resetGameState(lvl.start, lvl.wordLength);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("word_ladder_current_level", clampedIndex.toString());
        } catch {}
      }
    },
    [resetGameState]
  );

  // ── Synchronize Board when Race Starts ────────────────────────────────────
  useEffect(() => {
    if (raceRoomState.status === "racing" && raceRoomState.startWord) {
      wordLengthRef.current = raceRoomState.wordLength;
      setWordLength(raceRoomState.wordLength);
      setStartWord(raceRoomState.startWord);
      setTargetWord(raceRoomState.targetWord);
      setEstimatedSteps(raceRoomState.estimatedSteps);
      resetGameState(raceRoomState.startWord, raceRoomState.wordLength);
      setTimerActive(true);
    }
  }, [
    raceRoomState.status,
    raceRoomState.startWord,
    raceRoomState.targetWord,
    raceRoomState.wordLength,
    raceRoomState.estimatedSteps,
    resetGameState,
  ]);

  // ── Save stats helper ──────────────────────────────────────────────────────
  const updateStats = useCallback((wonGame: boolean, isOptimal: boolean) => {
    setStats((prev) => {
      const newPlayed = prev.played + 1;
      const newWon = wonGame ? prev.won + 1 : prev.won;
      const newStreak = wonGame ? prev.currentStreak + 1 : 0;
      const newBestStreak = Math.max(prev.bestStreak, newStreak);
      const newOptimal = isOptimal ? prev.optimalWins + 1 : prev.optimalWins;

      const updated = {
        played: newPlayed,
        won: newWon,
        currentStreak: newStreak,
        bestStreak: newBestStreak,
        optimalWins: newOptimal,
      };

      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("word_ladder_stats", JSON.stringify(updated));
        } catch {}
      }

      return updated;
    });
  }, []);

  // ── Save best score to localStorage per word length ───────────────────────
  const saveBestScore = useCallback((score: number, steps: number, time: number, len: WordLength = wordLengthRef.current) => {
    setBestScoresByLength((prev) => {
      const existing = prev[len];
      if (existing && existing.score >= score) return prev;
      const updated = { ...prev, [len]: { score, steps, time } };
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(`word_ladder_best_score_${len}`, JSON.stringify({ score, steps, time }));
          if (len === 4) {
            localStorage.setItem("word_ladder_best_score", JSON.stringify({ score, steps, time }));
          }
        } catch {}
      }
      return updated;
    });
  }, []);

  // ── Unified Puzzle Generator Controller ────────────────────────────────────
  // targetLength is passed explicitly so it NEVER reads asynchronous or stale state
  const generateNewPuzzle = useCallback(
    async (
      targetLength: WordLength,
      targetDiff: "easy" | "medium" | "hard" = difficulty,
      theme?: string | null
    ) => {
      wordLengthRef.current = targetLength;
      setWordLength(targetLength);
      setDifficulty(targetDiff);
      setChallengeDuel(null);

      const puzzle = await fetchRandomPuzzle(targetDiff, theme ?? selectedTheme, targetLength);

      let finalStart = puzzle.startWord;
      let finalTarget = puzzle.targetWord;
      let finalSteps = puzzle.estimatedSteps;

      // Strict guard: both start and target must match targetLength exactly
      // and share at most 1 matching letter in the exact same index position
      const countMatching = (s1: string, s2: string) => {
        let count = 0;
        for (let i = 0; i < Math.min(s1.length, s2.length); i++) {
          if (s1[i].toUpperCase() === s2[i].toUpperCase()) count++;
        }
        return count;
      };

      if (
        !finalStart ||
        !finalTarget ||
        finalStart.length !== targetLength ||
        finalTarget.length !== targetLength ||
        countMatching(finalStart, finalTarget) > 1
      ) {
        console.warn(
          `Puzzle length mismatch or >1 matching letters! Expected ${targetLength}, got start=${finalStart?.length}, target=${finalTarget?.length}. Using curated fallback.`
        );
        const { generateRandomPuzzle: fallbackGenerator } = await import("@/lib/gameEngine");
        const fallback = fallbackGenerator(targetDiff, theme ?? selectedTheme, targetLength);
        finalStart = fallback.startWord;
        finalTarget = fallback.targetWord;
        finalSteps = fallback.estimatedSteps;
      }

      setStartWord(finalStart);
      setTargetWord(finalTarget);
      setEstimatedSteps(finalSteps);
      resetGameState(finalStart, targetLength);
    },
    [difficulty, selectedTheme, resetGameState]
  );

  // Backward-compatible alias
  const initPuzzle = useCallback(
    (diff: "easy" | "medium" | "hard", theme?: string | null, len?: WordLength) => {
      return generateNewPuzzle(len ?? wordLengthRef.current, diff, theme);
    },
    [generateNewPuzzle]
  );

  // ── First load — fires ONCE, checks for URL challenge params ────────────────
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    // 1. Check for 6-character room code / duel parameter (?duel=10HGU4 or ?code=10HGU4)
    const duelParam = searchParams.get("duel") || searchParams.get("code");
    if (duelParam) {
      const decoded = decodeDuelCode(duelParam);
      if (decoded) {
        const bfsPath = findShortestPathBFS(decoded.startWord, decoded.targetWord);
        if (bfsPath && bfsPath.length > 1) {
          setChallengeDuel({
            challengerName: `Room #${decoded.code}`,
            challengerScore: decoded.score,
            startWord: decoded.startWord,
            targetWord: decoded.targetWord,
            wordLength: decoded.wordLength,
            roomCode: decoded.code,
          });

          wordLengthRef.current = decoded.wordLength;
          setWordLength(decoded.wordLength);
          setStartWord(decoded.startWord);
          setTargetWord(decoded.targetWord);
          setEstimatedSteps(bfsPath.length - 1);
          resetGameState(decoded.startWord, decoded.wordLength);
          return;
        }
      }
    }

    // Check for live race room param (?room=RACE49 or ?party=RACE49)
    const liveRoomParam = searchParams.get("room") || searchParams.get("party");
    if (liveRoomParam && !liveRoomParam.includes("-") && liveRoomParam.length <= 8) {
      setRaceModalInitialTab("join");
      setIsDuelModalOpen(true);
      raceManagerRef.current?.joinRoom(liveRoomParam.trim().toUpperCase(), false);
    }

    // 2. Read legacy challenge duel query parameters: ?start=COLD&end=WARM&by=Zeynep&score=910&len=4
    const startParam = searchParams.get("start");
    const endParam = searchParams.get("end") || searchParams.get("target");
    const byParam = searchParams.get("by");
    const scoreParam = searchParams.get("score");
    const lenParam = searchParams.get("len");

    if (startParam && endParam) {
      const cleanStart = startParam.trim().toUpperCase();
      const cleanEnd = endParam.trim().toUpperCase();
      const rawLen = lenParam ? parseInt(lenParam, 10) : cleanStart.length;
      const detectedLen = (rawLen === 3 || rawLen === 4 || rawLen === 5 ? rawLen : cleanStart.length) as WordLength;

      if (
        (detectedLen === 3 || detectedLen === 4 || detectedLen === 5) &&
        cleanStart.length === detectedLen &&
        cleanEnd.length === detectedLen &&
        isValidWord(cleanStart, detectedLen) &&
        isValidWord(cleanEnd, detectedLen)
      ) {
        const bfsPath = findShortestPathBFS(cleanStart, cleanEnd);
        if (bfsPath && bfsPath.length > 1) {
          const parsedScore = scoreParam ? parseInt(scoreParam, 10) : 800;
          const challengerScore = isNaN(parsedScore) ? 800 : parsedScore;
          const challengerName = byParam ? decodeURIComponent(byParam.trim()) : "A Friend";

          setChallengeDuel({
            challengerName,
            challengerScore,
            startWord: cleanStart,
            targetWord: cleanEnd,
            wordLength: detectedLen,
          });

          wordLengthRef.current = detectedLen;
          setWordLength(detectedLen);
          setStartWord(cleanStart);
          setTargetWord(cleanEnd);
          setEstimatedSteps(bfsPath.length - 1);
          resetGameState(cleanStart, detectedLen);
          return;
        }
      }
    }

    // Default: load saved curated level so it NEVER changes randomly on refresh!
    if (typeof window !== "undefined") {
      try {
        const savedLevelStr = localStorage.getItem("word_ladder_current_level");
        if (savedLevelStr !== null) {
          const parsed = parseInt(savedLevelStr, 10);
          if (!isNaN(parsed) && parsed >= 0 && parsed < CURATED_LEVELS.length) {
            loadLevel(parsed);
            return;
          }
        }
      } catch {}
    }
    loadLevel(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, loadLevel]);

  // ── Live Race & In-Game Duel Modal Handlers ────────────────────────────────
  const handleOpenRaceModal = useCallback((tab: "host" | "join" | "offline" = "host") => {
    setRaceModalInitialTab(tab);
    setDuelModalInitialTab(tab === "offline" ? "share" : tab === "host" ? "share" : "join");
    setIsDuelModalOpen(true);
  }, []);

  const handleOpenShareDuel = useCallback(() => {
    handleOpenRaceModal("host");
  }, [handleOpenRaceModal]);

  const handleOpenJoinDuel = useCallback(() => {
    handleOpenRaceModal("join");
  }, [handleOpenRaceModal]);

  const handleCreateRaceRoom = useCallback(async (len: WordLength) => {
    const code = generateRoomCode();
    await raceManagerRef.current?.joinRoom(code, true, len);
  }, []);

  const handleJoinRaceRoom = useCallback(async (code: string) => {
    const success = await raceManagerRef.current?.joinRoom(code, false);
    if (success) {
      setChallengeToast(`🏁 Joined Race Room #${code}!`);
      setTimeout(() => setChallengeToast(null), 3000);
    }
  }, []);

  const handleStartRace = useCallback(async (len: WordLength) => {
    const puzzle = await fetchRandomPuzzle("medium", null, len);
    let sWord = puzzle.startWord;
    let tWord = puzzle.targetWord;
    let steps = puzzle.estimatedSteps;

    if (!sWord || !tWord || sWord.length !== len || tWord.length !== len) {
      const { generateRandomPuzzle: fallbackGen } = await import("@/lib/gameEngine");
      const fallback = fallbackGen("medium", null, len);
      sWord = fallback.startWord;
      tWord = fallback.targetWord;
      steps = fallback.estimatedSteps;
    }

    raceManagerRef.current?.startRace(sWord, tWord, steps);
  }, []);

  const handleRematch = useCallback(async () => {
    const len = raceRoomState.wordLength || 4;
    const puzzle = await fetchRandomPuzzle("medium", null, len);
    let sWord = puzzle.startWord;
    let tWord = puzzle.targetWord;
    let steps = puzzle.estimatedSteps;

    if (!sWord || !tWord || sWord.length !== len || tWord.length !== len) {
      const { generateRandomPuzzle: fallbackGen } = await import("@/lib/gameEngine");
      const fallback = fallbackGen("medium", null, len);
      sWord = fallback.startWord;
      tWord = fallback.targetWord;
      steps = fallback.estimatedSteps;
    }

    raceManagerRef.current?.startRace(sWord, tWord, steps);
  }, [raceRoomState.wordLength]);

  const handleLeaveRace = useCallback(() => {
    raceManagerRef.current?.leaveRoom();
  }, []);

  const handleUpdateRaceProfile = useCallback((name: string, av: string) => {
    raceManagerRef.current?.updateLocalProfile(name, av);
  }, []);

  const handleJoinDuelFromModal = useCallback(
    (duel: DecodedDuel) => {
      const bfsPath = findShortestPathBFS(duel.startWord, duel.targetWord);
      if (!bfsPath || bfsPath.length <= 1) {
        setChallengeToast("Unsolvable puzzle pair");
        setTimeout(() => setChallengeToast(null), 2500);
        return;
      }

      setChallengeDuel({
        challengerName: `Room #${duel.code}`,
        challengerScore: duel.score,
        startWord: duel.startWord,
        targetWord: duel.targetWord,
        wordLength: duel.wordLength,
        roomCode: duel.code,
      });

      wordLengthRef.current = duel.wordLength;
      setWordLength(duel.wordLength);
      setStartWord(duel.startWord);
      setTargetWord(duel.targetWord);
      setEstimatedSteps(bfsPath.length - 1);
      resetGameState(duel.startWord, duel.wordLength);

      setChallengeToast(`⚔️ Entered Duel Room #${duel.code}!`);
      setTimeout(() => setChallengeToast(null), 3000);
    },
    [resetGameState]
  );

  // ── Restart round ──────────────────────────────────────────────────────────
  const handleRestartRound = () => {
    sounds.playKeystroke();
    // Use wordLengthRef so we always get the current length, never stale
    resetGameState(startWord, wordLengthRef.current);
    mobileInputRef.current?.focus();
  };

  // ── Error shake ────────────────────────────────────────────────────────────
  const triggerError = useCallback((msg: string, clearLastBox = false) => {
    sounds.playInvalidMove();
    setErrorMessage(msg);
    setShakeInput(true);
    setTimeout(() => {
      setShakeInput(false);
      // Anti-stuck fix: clear last typed letter so inputs never stay full+frozen
      if (clearLastBox) {
        setCurrentInput((prev) => {
          const next = [...prev];
          // Find last filled box from the end
          for (let i = wordLength - 1; i >= 0; i--) {
            if (next[i]) { next[i] = ""; break; }
          }
          return next;
        });
        // Move focus back to last empty box
        setFocusedIndex((prev) => Math.max(0, prev - 1));
      }
    }, 380);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordLength]);

  // ── Char input ─────────────────────────────────────────────────────────────
  const handleCharInput = useCallback((rawChar: string) => {
    if (isWon || isGameOver || isHintOpen || isVictoryOpen || isSolveOpen || isRulesOpen || isStatsOpen || raceRoomState.status === "countdown") return;
    const char = rawChar.toUpperCase();
    if (!/^[A-Z]$/.test(char)) return;

    // Start timer on first keypress
    setTimerActive(true);

    sounds.playKeystroke();
    setErrorMessage(null);

    setCurrentInput((prev) => {
      const idx = Math.max(0, Math.min(wordLength - 1, focusedIndex));
      const next = [...prev];
      next[idx] = char;

      // Schedule auto-submit when all boxes filled
      const allFilled = next.length === wordLength && next.every((c) => c && c.length === 1);
      if (allFilled) {
        // Cancel any pending submit
        if (autoSubmitTimer.current) clearTimeout(autoSubmitTimer.current);
        autoSubmitTimer.current = setTimeout(() => {
          // Use the latest `next` captured in this closure
          autoSubmitTimer.current = null;
          handleSubmitMoveRef.current?.(next);
        }, 100);
      }

      return next;
    });

    setFocusedIndex((prev) => (prev < wordLength - 1 ? prev + 1 : wordLength - 1));
  }, [isWon, isGameOver, isHintOpen, isVictoryOpen, isSolveOpen, isRulesOpen, isStatsOpen, focusedIndex, wordLength]);

  // ── Backspace ──────────────────────────────────────────────────────────────
  const handleBackspaceInput = useCallback(() => {
    if (isWon || isGameOver || isHintOpen || isVictoryOpen || isSolveOpen || isRulesOpen || isStatsOpen || raceRoomState.status === "countdown") return;
    // Cancel any pending auto-submit
    if (autoSubmitTimer.current) {
      clearTimeout(autoSubmitTimer.current);
      autoSubmitTimer.current = null;
    }
    sounds.playKeystroke();
    setErrorMessage(null);

    setCurrentInput((prev) => {
      const next = [...prev];
      const idx = Math.max(0, Math.min(wordLength - 1, focusedIndex));
      if (next[idx]) {
        // Current box has content: clear it, keep focus
        next[idx] = "";
      } else if (idx > 0) {
        // Current box empty: move back and clear previous
        next[idx - 1] = "";
        setFocusedIndex(idx - 1);
      }
      return next;
    });
  }, [isWon, isGameOver, isHintOpen, isVictoryOpen, isSolveOpen, isRulesOpen, isStatsOpen, focusedIndex, wordLength]);

  // ── Undo last move ─────────────────────────────────────────────────────────
  const handleUndo = useCallback(() => {
    if (isWon || isGameOver || stepHistory.length <= 1) return;
    sounds.playKeystroke();
    setStepHistory((prev) => prev.slice(0, -1));
    setCurrentInput(Array(wordLength).fill(""));
    setFocusedIndex(0);
    setErrorMessage(null);
    setTimeout(() => {
      inputTileRefs.current[0]?.focus();
      mobileInputRef.current?.focus();
    }, 10);
  }, [isWon, isGameOver, stepHistory.length, wordLength]);

  // ── Submit Move (accepts optional pre-captured input array for auto-submit) ──
  // We store the latest submit handler in a ref so auto-submit closures can call it.
  const handleSubmitMoveRef = useRef<((input?: string[]) => Promise<void>) | null>(null);

  const handleSubmitMove = useCallback(async (inputOverride?: string[]) => {
    if (isWon || isGameOver) return;

    // Use override (from auto-submit closure) or current state
    const inputToUse = inputOverride ?? currentInput;
    const fullWord = inputToUse.join("").trim().toUpperCase();
    if (fullWord.length !== wordLength) {
      triggerError(`Please type a ${wordLength}-letter word.`);
      return;
    }

    const currentWord = stepHistory[stepHistory.length - 1];
    const validation = await apiValidateMove(currentWord, fullWord, targetWord);

    if (!validation.isValid) {
      // Anti-stuck: clear last letter so the user can retype
      triggerError(validation.error || "Invalid word.", true);
      return;
    }

    // Start timer on first valid move
    setTimerActive(true);

    // ── Success glow flash ──────────────────────────────────────────────────
    sounds.playValidMove();
    setSuccessGlow(true);
    setTimeout(() => setSuccessGlow(false), 600);

    const newWord = validation.word!;
    const newStepHistory = [...stepHistory, newWord];

    setStepHistory(newStepHistory);

    if (raceRoomState.status === "racing") {
      raceManagerRef.current?.broadcastMove(newWord, newStepHistory.length - 1);
    }

    setCurrentInput(Array(wordLength).fill(""));
    setFocusedIndex(0);
    setErrorMessage(null);
    // Auto-focus box 0 so player can type next move without touching mouse
    setTimeout(() => {
      inputTileRefs.current[0]?.focus();
      mobileInputRef.current?.focus();
    }, 10);

    // Check Victory
    if (newWord.toUpperCase() === targetWord.toUpperCase()) {
      setIsWon(true);
      setTimerActive(false);
      sounds.playVictory();

      const movesUsed = newStepHistory.length - 1;
      const isOptimal = movesUsed <= estimatedSteps;
      updateStats(true, isOptimal);

      // Compute final score
      const effectiveHints = Math.max(hintsUsed, hintsUsedRef.current);
      const score = computeScore(movesUsed, estimatedSteps, elapsedSeconds, effectiveHints, usedSolution);
      setFinalScore(score);

      // Update leaderboard best if new personal best
      if (bestScore === null || score > bestScore) {
        saveBestScore(score, movesUsed, elapsedSeconds);
      }

      // Save next level in linear progression so refreshing never loses progress
      if (typeof window !== "undefined") {
        try {
          const nextIdx = (currentLevelIndex + 1) % CURATED_LEVELS.length;
          localStorage.setItem("word_ladder_current_level", nextIdx.toString());
        } catch {}
      }

      if (raceRoomState.status === "racing") {
        raceManagerRef.current?.broadcastFinish(elapsedSeconds, movesUsed);
      } else {
        setTimeout(() => setIsVictoryOpen(true), 400);
      }
      return;
    }

    // No defeat — game is open-ended now.
  }, [
    isWon, isGameOver, currentInput, path, targetWord, estimatedSteps,
    updateStats, startWord, elapsedSeconds, hintsUsed, usedSolution,
    bestScore, saveBestScore, triggerError, currentLevelIndex,
  ]);

  // Keep ref in sync with latest handler
  useEffect(() => {
    handleSubmitMoveRef.current = handleSubmitMove;
  }, [handleSubmitMove]);

  // ── Global keyboard ────────────────────────────────────────────────────────
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag === "input" || activeTag === "textarea") return;
      if (isWon || isGameOver || isHintOpen || isVictoryOpen || isSolveOpen || isRulesOpen || isStatsOpen || showSolveConfirm) return;

      // Undo shortcut: Ctrl+Z / Cmd+Z
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
        return;
      }

      // Ignore other modifier key combinations
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleCharInput(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspaceInput();
      } else if (e.key === "Enter") {
        e.preventDefault();
        handleSubmitMove(undefined);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setFocusedIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setFocusedIndex((prev) => Math.min(wordLength - 1, prev + 1));
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [
    handleCharInput, handleBackspaceInput, handleSubmitMove, handleUndo,
    isWon, isGameOver, isHintOpen, isVictoryOpen, isSolveOpen, isRulesOpen, isStatsOpen, showSolveConfirm, wordLength,
  ]);

  // ── Auto-Step (Smart Pathfinding with Fallback) ───────────────────────────
  const handleAutoStep = () => {
    if (isWon || isGameOver) return;
    const currentWord = path[path.length - 1];
    if (!currentWord || currentWord.toUpperCase() === targetWord.toUpperCase()) return;

    let nextCandidate: string | null = null;

    // 1. Try BFS optimal path first
    const bfsPath = findShortestPathBFS(currentWord, targetWord);
    if (bfsPath && bfsPath.length >= 2) {
      nextCandidate = bfsPath[1].toUpperCase();
    } else {
      // 2. Fallback to valid neighbor
      const neighbors = getWordNeighbors(currentWord);
      if (neighbors.length > 0) {
        nextCandidate = neighbors[Math.floor(Math.random() * neighbors.length)].toUpperCase();
      }
    }

    if (nextCandidate) {
      // Start timer immediately and apply -200 pts penalty
      setTimerActive(true);
      setHintsUsed((prev) => prev + 1);
      hintsUsedRef.current += 1;

      const letters = nextCandidate.split("");
      setCurrentInput(letters);
      setFocusedIndex(wordLength - 1);
      setErrorMessage(null);
      sounds.playKeystroke();
      mobileInputRef.current?.focus();
      // Schedule auto-submit like typing does
      if (autoSubmitTimer.current) clearTimeout(autoSubmitTimer.current);
      autoSubmitTimer.current = setTimeout(() => {
        autoSubmitTimer.current = null;
        handleSubmitMoveRef.current?.(letters);
      }, 100);
    } else {
      triggerError("No valid neighboring words found.");
    }
  };

  // ── Hint ───────────────────────────────────────────────────────────────────
  const handleOpenHint = async () => {
    const currentWord = path[path.length - 1];
    sounds.playHint();
    const hint = await apiGetHint(currentWord, targetWord);
    setHintData(hint);
    setHintsUsed((prev) => prev + 1);
    hintsUsedRef.current += 1;
    setIsHintOpen(true);
  };

  // ── Apply word from hint ───────────────────────────────────────────────────
  const handleApplyWordFromHint = (word: string) => {
    if (word.length === wordLength) {
      setCurrentInput(word.toUpperCase().split(""));
      setFocusedIndex(wordLength - 1);
      mobileInputRef.current?.focus();
    }
  };

  // ── 1. Word Length Controller ──────────────────────────────────────────────
  const handleWordLengthChange = (newLen: WordLength) => {
    wordLengthRef.current = newLen;
    setWordLength(newLen);
    const matchIdx = CURATED_LEVELS.findIndex(
      (l) => l.wordLength === newLen && l.difficulty === difficulty
    );
    if (matchIdx !== -1) {
      loadLevel(matchIdx);
    } else {
      const lenIdx = CURATED_LEVELS.findIndex((l) => l.wordLength === newLen);
      if (lenIdx !== -1) {
        loadLevel(lenIdx);
      } else {
        generateNewPuzzle(newLen, difficulty);
      }
    }
  };

  // ── 2. Difficulty Controller ───────────────────────────────────────────────
  const handleDifficultyChange = (newDiff: "easy" | "medium" | "hard") => {
    setDifficulty(newDiff);
    // Find curated level with this EXACT word length and new difficulty
    const matchIdx = CURATED_LEVELS.findIndex(
      (l) => l.difficulty === newDiff && l.wordLength === wordLengthRef.current
    );
    if (matchIdx !== -1) {
      loadLevel(matchIdx);
    } else {
      // NEVER change word length on difficulty toggle! Generate puzzle for current length!
      generateNewPuzzle(wordLengthRef.current, newDiff);
    }
  };

  // ── 3. New Puzzle Controller ───────────────────────────────────────────────
  const handleNewPuzzle = () => {
    generateNewPuzzle(wordLengthRef.current, difficulty);
  };

  // ── Solution (with confirmation gate) ─────────────────────────────────────
  const handleSolutionClick = () => {
    if (path.length === 1) {
      handleConfirmSolution();
    } else {
      setShowSolveConfirm(true);
    }
  };

  const handleConfirmSolution = async () => {
    setShowSolveConfirm(false);
    setUsedSolution(true);
    setFinalScore(0);
    sounds.playHint();
    const result = await apiSolvePuzzle(startWord, targetWord);
    setSolverResult(result);
    setIsSolveOpen(true);
  };

  const handleResetStats = () => {
    setStats(DEFAULT_STATS);
    if (typeof window !== "undefined") {
      try { localStorage.removeItem("word_ladder_stats"); } catch {}
    }
  };

  // ── Letter-match highlight check ───────────────────────────────────────────
  const currentWord = path[path.length - 1];
  const getLetterMatchStyle = (letterIndex: number) => {
    if (
      letterIndex < currentWord.length &&
      letterIndex < targetWord.length &&
      currentWord[letterIndex] === targetWord[letterIndex]
    ) {
      return "border-amber-400/70 shadow-[0_0_10px_rgba(245,158,11,0.35)] bg-amber-500/10";
    }
    return "";
  };

  // ─── RENDER ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen w-full relative overflow-x-hidden text-slate-100 select-none bg-[url('/bg.png')] bg-cover bg-center bg-no-repeat bg-fixed flex flex-col justify-between">
      {/* Toast Alert */}
      {challengeToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-slate-900/95 border border-sky-400/50 text-sky-200 text-xs font-bold shadow-[0_10px_35px_rgba(0,0,0,0.8),0_0_20px_rgba(56,189,248,0.3)] backdrop-blur-xl flex items-center gap-2 animate-pop">
          <Swords className="w-4 h-4 text-sky-400" />
          <span>{challengeToast}</span>
        </div>
      )}

      {/* Atmospheric overlay */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#070A12]/40 via-transparent to-[#070A12]/50 pointer-events-none z-0" />

      {/* ── TOP NAV BAR ─────────────────────────────────────────────────── */}
      <header className="relative z-30 w-full">
        <div className="max-w-[1380px] mx-auto px-6 pt-4 pb-3 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center">
              <svg className="w-7 h-7 text-amber-500 drop-shadow-[0_0_10px_rgba(245,158,11,0.45)]" viewBox="0 0 28 28" fill="none">
                <rect x="2" y="2" width="14" height="14" rx="3.5" className="stroke-amber-400 fill-amber-500/25" strokeWidth="2.5" />
                <rect x="12" y="12" width="14" height="14" rx="3.5" className="stroke-amber-300 fill-amber-400/35" strokeWidth="2.5" />
              </svg>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-wider text-white drop-shadow-sm">WORD LADDER</span>
              <span className="text-amber-400 border border-amber-400/50 bg-amber-500/10 text-[10px] px-2 py-0.5 rounded font-mono font-bold tracking-widest shadow-[0_0_12px_rgba(245,158,11,0.2)]">PRO</span>
            </div>
          </div>

          {/* Right icon buttons */}
          <div className="flex items-center gap-2.5">
            <button
              id="btn-sound-toggle"
              onClick={() => { const next = !soundEnabled; setSoundEnabled(next); sounds.enabled = next; }}
              className="bg-[#0F1526]/55 backdrop-blur-md border border-white/10 rounded-xl p-2.5 text-slate-200 hover:border-amber-400/50 hover:text-amber-400 transition-colors cursor-pointer shadow-sm"
              title={soundEnabled ? "Mute Sound" : "Enable Sound"}
              aria-label="Toggle Sound"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            <button
              id="btn-stats-open"
              onClick={() => setIsStatsOpen(true)}
              className="bg-[#0F1526]/55 backdrop-blur-md border border-white/10 rounded-xl p-2.5 text-slate-200 hover:border-amber-400/50 hover:text-amber-400 transition-colors cursor-pointer shadow-sm"
              title="Statistics"
              aria-label="Statistics"
            >
              <BarChart3 className="w-4 h-4" />
            </button>

            <button
              id="btn-join-code-nav"
              onClick={() => handleOpenRaceModal("host")}
              className="bg-[#0F1526]/55 backdrop-blur-md border border-sky-400/40 rounded-xl px-2.5 py-2 text-sky-300 hover:border-sky-400/70 hover:text-white transition-all cursor-pointer shadow-sm flex items-center gap-1.5 text-xs font-bold"
              title="Play / Race with Friends"
              aria-label="Friends Race"
            >
              <Swords className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Play Friends</span>
            </button>

            {userProfile ? (
              <div className="relative z-40" ref={profileMenuRef}>
                <button
                  id="btn-user-profile"
                  onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                  className="bg-[#0F1526]/80 backdrop-blur-md border border-amber-400/50 hover:border-amber-400 rounded-xl px-2.5 py-1.5 text-white transition-all cursor-pointer shadow-sm flex items-center gap-1.5 text-xs font-bold"
                  title="Player Profile Menu"
                  aria-expanded={isProfileMenuOpen}
                  aria-haspopup="true"
                >
                  <span className="text-sm leading-none">{userProfile.avatar}</span>
                  <span className="max-w-[100px] truncate leading-none text-amber-300 font-mono">
                    {userProfile.nickname}
                  </span>
                </button>

                {/* Floating Profile Dropdown Menu */}
                {isProfileMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-[#0B101E]/95 backdrop-blur-2xl border border-amber-400/40 shadow-[0_12px_40px_rgba(0,0,0,0.8),0_0_20px_rgba(245,158,11,0.2)] p-2.5 text-slate-100 z-50 animate-pop">
                    {/* Header: Avatar, Nickname, Badge */}
                    <div className="flex items-center gap-3 p-2 rounded-xl bg-white/5 border border-white/10 mb-2">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-xl shadow-inner shrink-0">
                        {userProfile.avatar}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-amber-300 truncate font-mono">
                          {userProfile.nickname}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                          {userProfile.email ? (
                            <span>{userProfile.email}</span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[9px] font-bold">
                              Guest Player
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Menu Actions */}
                    <div className="space-y-1">
                      <button
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          setIsAuthOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:text-white hover:bg-amber-500/15 hover:border hover:border-amber-400/30 transition-all text-left cursor-pointer"
                      >
                        <User className="w-4 h-4 text-amber-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div>Edit Profile</div>
                          <div className="text-[10px] text-slate-400 font-normal">Change name & avatar</div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          setIsStatsOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:text-white hover:bg-sky-500/15 hover:border hover:border-sky-400/30 transition-all text-left cursor-pointer"
                      >
                        <BarChart3 className="w-4 h-4 text-sky-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div>View Statistics</div>
                          <div className="text-[10px] text-slate-400 font-normal">Win rate & best streaks</div>
                        </div>
                      </button>

                      <div className="my-1 border-t border-white/10" />

                      <button
                        onClick={async () => {
                          setIsProfileMenuOpen(false);
                          if (isSupabaseConfigured && supabase) {
                            try {
                              await supabase.auth.signOut();
                            } catch {}
                          }
                          try {
                            localStorage.removeItem("wordladder_user");
                          } catch {}
                          setUserProfile(null);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:text-rose-200 hover:bg-rose-500/15 hover:border hover:border-rose-400/30 transition-all text-left cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 text-rose-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div>Sign Out</div>
                          <div className="text-[10px] text-rose-300/60 font-normal">Clear profile & sign out</div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                id="btn-auth-open"
                onClick={() => setIsAuthOpen(true)}
                className="bg-amber-500/15 border border-amber-400/40 rounded-xl px-2.5 py-1.5 text-amber-300 hover:border-amber-400/70 hover:text-white transition-all cursor-pointer shadow-sm flex items-center gap-1.5 text-xs font-bold"
                title="Sign in to save progress"
                aria-label="Sign in"
              >
                <span className="text-sm leading-none">👤</span>
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}

            <button
              id="btn-rules-open"
              onClick={() => setIsRulesOpen(true)}
              className="bg-[#0F1526]/55 backdrop-blur-md border border-white/10 rounded-xl p-2.5 text-slate-200 hover:border-amber-400/50 hover:text-amber-400 transition-colors cursor-pointer shadow-sm"
              title="Rules"
              aria-label="Rules"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* ── LIVE MULTIPLAYER RACE HUD ── */}
      <RaceHUD roomState={raceRoomState} onLeaveRace={handleLeaveRace} />

      {/* ── 3-COLUMN GRID ─────────────────────────────────────────────────── */}
      <main className="relative z-10 max-w-[1380px] w-full mx-auto px-6 py-4 grid grid-cols-12 gap-6 items-start flex-1">

        {/* ═══ COLUMN 1: LEFT SIDEBAR ══════════════════════════════════════ */}
        <aside className="col-span-12 lg:col-span-3">
          <div className="bg-[#0B101E]/45 backdrop-blur-xl border border-white/10 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.45)] h-[460px] lg:h-[460px] flex flex-col justify-between p-4 overflow-hidden">

            {/* Nav Cards */}
            <div className="space-y-2 shrink-0">
              <button
                id="nav-play"
                onClick={() => loadLevel(currentLevelIndex)}
                className="w-full text-left rounded-xl p-3 flex items-center justify-between transition-all cursor-pointer bg-gradient-to-r from-amber-500/20 to-amber-500/5 border border-amber-400/60 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.12)]"
                title="Solo Play (Current Level)"
              >
                <div className="flex items-center gap-3">
                  <Gamepad2 className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">Solo Play</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Solve endless ladders</div>
                  </div>
                </div>
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_6px_#f59e0b]" />
              </button>

              <button
                id="nav-race"
                onClick={() => handleOpenRaceModal("host")}
                className="w-full text-left rounded-xl p-3 flex items-center justify-between transition-all cursor-pointer hover:bg-white/5 text-slate-200 border border-transparent hover:border-sky-400/40"
                title="Host or join a real-time race with friends"
              >
                <div className="flex items-center gap-3">
                  <Swords className="w-4 h-4 text-sky-400" />
                  <div>
                    <div className="text-xs font-bold text-white leading-tight flex items-center gap-1.5">
                      <span>Race Friends</span>
                      <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 font-mono font-bold">
                        LIVE
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Room codes &amp; 1v1 race</div>
                  </div>
                </div>
              </button>
            </div>

            {/* Middle Section: Dynamic Step History or Mission Status */}
            <div className="flex-1 my-3 bg-[#070A14]/60 border border-white/10 rounded-xl p-3 flex flex-col justify-between overflow-hidden shadow-inner backdrop-blur-md">
                {path.length > 1 ? (
                  <div className="flex flex-col h-full justify-between">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_6px_#f59e0b]" />
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-300">
                          LIVE STEP HISTORY
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-400/30 px-1.5 py-0.5 rounded">
                        {path.length - 1} steps
                      </span>
                    </div>

                    <div className="space-y-1.5 overflow-y-auto max-h-[140px] pr-1 scrollbar-thin">
                      {path.map((word, idx) => {
                        const isStart = idx === 0;
                        const isCurrent = idx === path.length - 1;
                        return (
                          <div
                            key={idx}
                            className={`flex items-center justify-between px-2.5 py-1 rounded-lg font-mono text-xs transition-all ${
                              isCurrent
                                ? "bg-amber-500/20 border border-amber-400/60 text-amber-300 font-bold shadow-[0_0_8px_rgba(245,158,11,0.2)]"
                                : isStart
                                ? "bg-sky-500/15 border border-sky-400/30 text-sky-300"
                                : "bg-white/5 border border-white/10 text-slate-300"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-slate-400 font-sans">#{idx}</span>
                              <span className="tracking-widest font-bold">{word}</span>
                            </div>
                            {isCurrent ? (
                              <span className="text-[9px] font-sans font-bold uppercase text-amber-400 tracking-wider">
                                Now
                              </span>
                            ) : isStart ? (
                              <span className="text-[9px] font-sans text-sky-400 uppercase tracking-wider">
                                Start
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] shrink-0 mt-1">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Target className="w-3 h-3 text-amber-400" />
                        Goal:
                      </span>
                      <span className="font-mono font-bold text-amber-400 tracking-wider">
                        {targetWord}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col h-full justify-between">
                    <div className="flex items-center justify-between pb-2 border-b border-white/10 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-300">
                          MISSION STATUS
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-sky-400 bg-sky-500/10 border border-sky-400/30 px-1.5 py-0.5 rounded">
                        READY
                      </span>
                    </div>

                    <div className="space-y-1.5 py-1">
                      <div className="flex items-center justify-between text-xs bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5">
                        <span className="text-slate-400 text-[11px]">Optimal Target</span>
                        <span className="font-mono font-bold text-amber-400">~{estimatedSteps} steps</span>
                      </div>
                      <div className="flex items-center justify-between text-xs bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5">
                        <span className="text-slate-400 text-[11px]">Win Streak</span>
                        <span className="font-mono font-bold text-white flex items-center gap-1">
                          {stats.currentStreak} <span className="text-amber-400">🔥</span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5">
                        <span className="text-slate-400 text-[11px]">Difficulty</span>
                        <span className="font-mono font-bold text-sky-400 uppercase">{difficulty}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5">
                        <span className="text-slate-400 text-[11px]">Best Score</span>
                        <span className="font-mono font-bold text-amber-400">
                          {bestScore !== null ? `${bestScore} pts` : "---"}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] shrink-0">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Target className="w-3 h-3 text-amber-400" />
                        Target:
                      </span>
                      <span className="font-mono font-bold text-amber-400 tracking-wider">
                        {targetWord}
                      </span>
                    </div>
                  </div>
                )}
              </div>

            {/* Footer Quote */}
            <div className="border-t border-white/10 pt-3 px-2 flex items-center gap-2 shrink-0">
              <span className="text-amber-400 text-base font-serif font-black leading-none">"</span>
              <p className="text-xs text-slate-400 italic">Change one letter. Find the ladder.</p>
            </div>
          </div>
        </aside>

        {/* ═══ COLUMN 2: CENTER GAME BOARD ═════════════════════════════════ */}
        <section className="col-span-12 lg:col-span-6 min-w-0">
          {/* ── CHALLENGE DUEL OPPONENT BANNER ──────────────────────── */}
          {challengeDuel && (
            <div className="mb-3 p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 via-sky-500/15 to-purple-500/20 border border-amber-400/40 backdrop-blur-xl shadow-[0_4px_24px_rgba(245,158,11,0.2)] flex items-center justify-between gap-3 animate-pop">
              <div className="flex items-center gap-3 text-left">
                <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shrink-0 shadow-inner">
                  <Swords className="w-4 h-4 text-amber-300" />
                </div>
                <div>
                  <div className="text-[11px] font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                    <span>Friend Duel</span>
                    {challengeDuel.roomCode && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-sky-500/20 text-sky-300 border border-sky-400/30 font-mono font-bold">
                        #{challengeDuel.roomCode}
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-400/20 text-amber-200 border border-amber-400/30 font-mono font-bold">
                      Target: {challengeDuel.challengerScore} pts
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 font-medium">
                    {challengeDuel.roomCode ? (
                      <>Playing Room <strong className="text-white font-mono">#{challengeDuel.roomCode}</strong>. Beat <strong className="text-amber-300">{challengeDuel.challengerScore} pts</strong> to win!</>
                    ) : (
                      <>Challenged by <strong className="text-white">{challengeDuel.challengerName}</strong>! Can you beat their score?</>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setChallengeDuel(null)}
                title="Dismiss Duel Banner"
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          <div className="bg-[#0B101E]/55 backdrop-blur-xl border border-amber-400/35 rounded-2xl shadow-[0_12px_45px_rgba(0,0,0,0.6),0_0_25px_rgba(245,158,11,0.08)] p-4 sm:p-5 space-y-4 min-w-0">

            {/* ── TOP HUD BAR: STEPS / TIME / SCORE ─────────────────── */}
            <div className="bg-[#0F1629]/60 border border-white/10 rounded-xl p-2 sm:p-2.5 flex flex-wrap items-center justify-between shadow-inner gap-2 min-w-0">
              {/* ── METRICS CLUSTER: STEPS / TIME / SCORE ── */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 min-w-0">
                {/* STEPS */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div className="w-7 h-7 rounded-full bg-sky-500/20 text-sky-400 border border-sky-400/40 flex items-center justify-center shrink-0">
                    <Zap className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex flex-col justify-center leading-tight">
                    <div className="flex items-baseline gap-1">
                      <span className="text-xs font-black text-white font-mono">{stepsTaken}</span>
                      <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400">STEPS</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      opt ~{estimatedSteps}
                    </div>
                  </div>
                </div>

                {/* TIME */}
                <div className="flex items-center gap-1.5 sm:gap-2 border-l border-white/10 pl-2 sm:pl-2.5">
                  <div className="w-7 h-7 rounded-full bg-purple-500/20 text-purple-400 border border-purple-400/40 flex items-center justify-center shrink-0">
                    <Timer className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-[9px] uppercase font-bold tracking-wider text-slate-400">TIME</div>
                    <div className={`text-xs font-black font-mono ${timerActive ? "text-white" : "text-slate-500"}`}>
                      {formatTime(elapsedSeconds)}
                    </div>
                  </div>
                </div>

                {/* SCORE */}
                <div className="flex items-center gap-1.5 sm:gap-2 border-l border-white/10 pl-2 sm:pl-2.5">
                  <div className="w-7 h-7 rounded-full bg-amber-500/20 text-amber-400 border border-amber-400/40 flex items-center justify-center shrink-0">
                    <Medal className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-[9px] uppercase font-bold tracking-wider text-slate-400">SCORE</div>
                    <div className="text-xs font-black text-amber-400 font-mono">
                      {usedSolution ? "0" : liveScore} <span className="text-slate-500 font-normal text-[9px]">pts</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── ACTION BUTTONS CLUSTER ── */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 ml-auto">
                <button
                  id="btn-hint"
                  onClick={handleOpenHint}
                  className="border border-amber-400/60 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shadow-sm shrink-0"
                  title={`Get hint (−${HINT_PENALTY} pts)`}
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                  <span>Hint</span>
                </button>

                <button
                  id="btn-restart"
                  onClick={handleRestartRound}
                  className="bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 hover:border-white/20 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shadow-sm shrink-0"
                  title="Restart round"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-300" />
                  <span>Restart</span>
                </button>

                <button
                  id="btn-solution"
                  onClick={handleSolutionClick}
                  className="bg-white/5 border border-white/10 text-slate-200 hover:bg-rose-500/10 hover:border-rose-400/40 hover:text-rose-300 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shadow-sm shrink-0"
                  title="View full BFS solution (awards 0 pts)"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Solution</span>
                </button>
              </div>
            </div>

            {/* ── SOLUTION CONFIRM OVERLAY ───────────────────────────── */}
            {showSolveConfirm && (
              <div className="bg-rose-500/10 border border-rose-400/40 rounded-xl p-3.5 flex flex-col gap-3 animate-pop shadow-md">
                <div className="flex items-center gap-2 text-rose-300">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="text-xs font-bold">Viewing the solution awards <span className="text-rose-400">0 pts</span> and ends scoring.</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowSolveConfirm(false)}
                    className="flex-1 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-xs font-bold hover:bg-white/10 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmSolution}
                    className="flex-1 py-2 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-300 text-xs font-bold hover:bg-rose-500/30 transition-all cursor-pointer"
                  >
                    Show Solution
                  </button>
                </div>
              </div>
            )}

            {/* ── START / TARGET WORD SHOWCASE ──────────────────────── */}
            <div className="grid grid-cols-11 gap-3 items-center">
              {/* Start Word */}
              <div className={`col-span-5 bg-[#0F172A]/60 border border-sky-400/25 rounded-xl shadow-lg flex flex-col items-center min-w-0 ${
                startWord.length === 5 ? "px-2.5 py-3" : "p-3.5"
              }`}>
                <div className="w-full text-[10px] font-bold tracking-wider text-sky-400 uppercase mb-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Flag className="w-3 h-3" />
                    <span>START WORD</span>
                  </span>
                  {path.length > 1 && <span className="text-[9px] text-slate-400 font-normal">step 0</span>}
                </div>
                <div className={`flex items-center justify-center ${
                  startWord.length === 5 ? "gap-2" : "gap-2.5"
                }`}>
                  {startWord.split("").map((char, i) => {
                    const isMatch = i < targetWord.length && char === targetWord[i];
                    return (
                      <div
                        key={i}
                        className={`rounded-xl font-mono font-bold flex items-center justify-center transition-transform hover:scale-105 ${
                          isMatch
                            ? "bg-[#2C2118]/80 border-2 border-amber-400/80 shadow-[0_0_12px_rgba(245,158,11,0.35)] text-amber-300"
                            : "bg-[#162238]/80 border border-sky-400/70 shadow-[0_0_12px_rgba(56,189,248,0.2)] text-white"
                        } ${
                          startWord.length === 5
                            ? "w-10 h-12 text-lg"
                            : "w-12 h-14 text-xl"
                        }`}
                      >
                        {char}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Center Arrow */}
              <div className="col-span-1 flex flex-col items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-slate-300 text-sm font-bold shadow-md hover:border-amber-400 transition-colors" title={`${estimatedSteps} optimal steps`}>
                  →
                </div>
                <div className="text-[11px] text-slate-400 text-center font-medium leading-tight whitespace-nowrap mt-1 hidden sm:block">
                  ~{estimatedSteps} steps
                </div>
              </div>

              {/* Target Word */}
              <div className={`col-span-5 bg-[#1C161D]/60 border border-amber-400/25 rounded-xl shadow-lg flex flex-col items-center min-w-0 ${
                targetWord.length === 5 ? "px-2.5 py-3" : "p-3.5"
              }`}>
                <div className="w-full text-[10px] font-bold tracking-wider text-amber-400 uppercase mb-2.5 flex items-center">
                  <span className="flex items-center gap-1.5">
                    <Target className="w-3 h-3" />
                    <span>TARGET WORD (GOAL)</span>
                  </span>
                </div>
                <div className={`flex items-center justify-center ${
                  targetWord.length === 5 ? "gap-2" : "gap-2.5"
                }`}>
                  {targetWord.split("").map((char, i) => (
                    <div
                      key={i}
                      className={`rounded-xl bg-[#2C2118]/80 border border-amber-400/70 shadow-[0_0_12px_rgba(245,158,11,0.2)] text-white font-mono font-bold flex items-center justify-center transition-transform hover:scale-105 ${
                        targetWord.length === 5
                          ? "w-10 h-12 text-lg"
                          : "w-12 h-14 text-xl"
                      }`}
                    >
                      {char}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ── LIVE STEP HISTORY TRAIL ─────────────────────────────── */}
            <div className="bg-[#0B101E]/55 backdrop-blur-md border border-white/10 rounded-xl px-3.5 py-2.5 shadow-inner">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shrink-0 shadow-[0_0_6px_#f59e0b]" />
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    STEP HISTORY ({stepsTaken} {stepsTaken === 1 ? "step" : "steps"})
                  </span>
                </div>
                {stepHistory.length > 1 && !isWon && !isGameOver && (
                  <span className="text-[9px] text-slate-500 font-mono hidden sm:inline">
                    Ctrl+Z to undo
                  </span>
                )}
                {stepHistory.length === 1 && (
                  <span className="text-[10px] text-slate-400 font-mono italic">
                    Type 1st move below
                  </span>
                )}
              </div>

              {/* Breadcrumb pills chain */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs text-slate-300 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                {stepHistory.map((word, idx) => {
                  const isFirst = idx === 0;
                  const isCurrent = idx === stepHistory.length - 1;

                  let pillStyle = "bg-white/5 text-slate-300 border border-white/10 hover:border-white/20";
                  if (isCurrent && !isFirst) {
                    pillStyle = "bg-amber-500/20 text-amber-300 border-2 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.4)] scale-105 font-bold";
                  } else if (isFirst && isCurrent) {
                    pillStyle = "bg-sky-500/20 text-sky-200 border-2 border-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.35)] font-bold";
                  } else if (isFirst) {
                    pillStyle = "bg-sky-500/15 text-sky-300 border border-sky-400/50 shadow-[0_0_8px_rgba(56,189,248,0.2)] font-bold";
                  }

                  return (
                    <React.Fragment key={idx}>
                      <span className={`font-mono px-2.5 py-1 rounded-lg whitespace-nowrap text-xs transition-all flex items-center gap-1 shrink-0 ${pillStyle}`}>
                        {word}
                        {isCurrent && (
                          <span className={`text-[8px] font-sans uppercase tracking-tight ml-0.5 ${isFirst ? "text-sky-300" : "text-amber-400"}`}>
                            • active
                          </span>
                        )}
                      </span>
                      {idx < stepHistory.length - 1 && (
                        <ArrowRight className="w-3 h-3 text-slate-600 shrink-0 mx-0.5" />
                      )}
                    </React.Fragment>
                  );
                })}

                <span className="text-slate-600 font-mono mx-0.5 shrink-0">→</span>
                <span className="font-mono font-bold px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-300/70 border border-amber-400/30 border-dashed whitespace-nowrap text-xs shrink-0">
                  {targetWord}
                </span>

                {/* ↩ Undo button at the end of the Step History trail */}
                {stepHistory.length > 1 && !isWon && !isGameOver && (
                  <button
                    id="btn-undo"
                    onClick={handleUndo}
                    className="ml-auto sm:ml-2 flex items-center gap-1 text-xs font-bold text-sky-300 hover:text-white bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 hover:border-sky-400/70 px-2.5 py-1 rounded-lg transition-all cursor-pointer shadow-sm active:scale-95 whitespace-nowrap shrink-0"
                    title="Undo last move (Ctrl+Z)"
                    aria-label="Undo last move"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>↩ Undo</span>
                  </button>
                )}
              </div>
            </div>

            {/* ── YOUR NEXT MOVE INPUT BOX ────────────────────────────── */}
            <div className="bg-[#0F172A]/60 border border-white/10 rounded-xl p-4 shadow-md">
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Pencil className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-xs font-bold text-slate-200 tracking-wider uppercase">YOUR NEXT MOVE</span>
                  {path.length > 1 && (
                    <span className="text-xs text-sky-400 font-mono font-semibold">(from {currentWord})</span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400">
                  Change 1 letter • Auto-submits on {wordLength === 3 ? "3rd" : `${wordLength}th`} letter
                </div>
              </div>

              {/* Input tiles + Auto-Step in one centered row */}
              <div className="flex items-center justify-center gap-4">
                <div className={`flex items-center justify-center ${
                  wordLength === 5 ? "gap-2.5" : "gap-3"
                } ${shakeInput ? "animate-shake" : ""}`}>
                  {Array.from({ length: wordLength }, (_, i) => i).map((index) => {
                    const isFocused = focusedIndex === index;
                    const char = currentInput[index];
                    return (
                      <button
                        key={index}
                        id={`input-tile-${index}`}
                        ref={(el) => { inputTileRefs.current[index] = el; }}
                        type="button"
                        onClick={() => { setFocusedIndex(index); mobileInputRef.current?.focus(); }}
                        className={`rounded-xl font-mono font-bold flex items-center justify-center text-center uppercase transition-all cursor-pointer select-none ${
                          wordLength === 5
                            ? "w-12 h-14 text-xl"
                            : "w-14 h-16 text-2xl"
                        } ${
                          successGlow
                            ? "border-2 border-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.55)] scale-105 bg-[#161F33]/80 text-white"
                            : isFocused
                            ? "border-2 border-sky-400 shadow-[0_0_15px_rgba(56,189,248,0.35)] scale-105 bg-[#161F33]/90 text-white"
                            : char
                            ? "border border-white/40 bg-[#161F33]/90 text-white"
                            : "border border-white/15 bg-[#161F33]/80 text-white hover:border-white/30"
                        }`}
                        aria-label={`Letter ${index + 1}: ${char || "empty"}`}
                      >
                        {char ? <span>{char}</span> : <span className="text-slate-600 font-bold">•</span>}
                      </button>
                    );
                  })}
                </div>

                {/* Auto-Step button */}
                <button
                  id="btn-auto-step"
                  onClick={handleAutoStep}
                  type="button"
                  disabled={isWon || isGameOver || path[path.length - 1]?.toUpperCase() === targetWord.toUpperCase()}
                  className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-slate-200 hover:border-amber-400/50 hover:text-amber-300 transition-all cursor-pointer whitespace-nowrap font-medium flex items-center gap-1.5 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Fill input with a valid neighboring word (−200 pts if submitted)"
                >
                  <Shuffle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Auto-Step (−200 pts)</span>
                </button>
              </div>

              {/* Hidden mobile input */}
              <input
                ref={mobileInputRef}
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck="false"
                value=""
                onChange={(e) => { const val = e.target.value; if (val) handleCharInput(val.slice(-1)); }}
                onKeyDown={(e) => {
                  if (e.key === "Backspace") { e.preventDefault(); handleBackspaceInput(); }
                  else if (e.key === "Enter") { e.preventDefault(); handleSubmitMove(undefined); }
                  else if (e.key === "ArrowLeft") { e.preventDefault(); setFocusedIndex((p) => Math.max(0, p - 1)); }
                  else if (e.key === "ArrowRight") { e.preventDefault(); setFocusedIndex((p) => Math.min(wordLength - 1, p + 1)); }
                }}
                className="sr-only opacity-0 absolute pointer-events-none w-0 h-0"
                tabIndex={-1}
                aria-hidden="true"
              />

              {/* Error message */}
              {errorMessage && (
                <div className="mt-3 text-rose-400 text-xs font-semibold text-center flex items-center justify-center gap-1.5 bg-rose-500/10 border border-rose-500/30 rounded-lg py-1.5">
                  <span>⚠️</span>
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            {/* ── BOTTOM: WORD LENGTH & DIFFICULTY CONTROLS ────────────── */}
            <div className="grid grid-cols-12 gap-4 pt-2 border-t border-white/10">
              {/* Word Length */}
              <div className="col-span-12 md:col-span-6 space-y-2">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-3 h-3 text-amber-400" />
                    <span>WORD LENGTH</span>
                  </div>
                  <span className="text-amber-400 font-mono text-[10px] font-bold">{wordLength} Letters</span>
                </div>
                <div id="word-length-selector" className="grid grid-cols-3 gap-2">
                  {([3, 4, 5] as WordLength[]).map((len) => (
                    <button
                      key={len}
                      type="button"
                      id={`len-${len}`}
                      onClick={() => handleWordLengthChange(len)}
                      className={`p-2 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                        wordLength === len
                          ? "border border-amber-400/70 bg-amber-500/15 text-amber-300 shadow-sm"
                          : "bg-white/5 border border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/10"
                      }`}
                      aria-label={`${len} letter words`}
                    >
                      <span className="text-xs font-bold leading-tight">{len} Letters</span>
                      <span className="text-[10px] text-slate-400 mt-0.5">{len}L Mode</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty */}
              <div className="col-span-12 md:col-span-6 space-y-2">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 flex items-center justify-between">
                  <span>DIFFICULTY</span>
                  <button
                    onClick={handleNewPuzzle}
                    className="text-amber-400 hover:underline font-bold text-[10px] cursor-pointer flex items-center gap-1"
                  >
                    <span>New Puzzle</span>
                    <span>↺</span>
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(["easy", "medium", "hard"] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      id={`diff-${diff}`}
                      onClick={() => handleDifficultyChange(diff)}
                      className={`p-2 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all capitalize ${
                        difficulty === diff
                          ? "border border-amber-400/70 bg-amber-500/15 text-amber-300 shadow-sm"
                          : "bg-white/5 border border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/10"
                      }`}
                    >
                      <span className="text-xs font-bold leading-tight">{diff}</span>
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        {diff === "easy" ? "3-4 steps" : diff === "medium" ? "5-6 steps" : "7+ steps"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══ COLUMN 3: RIGHT SIDEBAR (Leaderboard) ════════════════════════ */}
        <aside className="col-span-12 lg:col-span-3">
          <div className="bg-[#0B101E]/45 backdrop-blur-xl border border-white/10 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.45)] h-[460px] lg:h-[460px] flex flex-col justify-between p-4 overflow-hidden">

            {/* ── 🏆 LEADERBOARD CARD ──────────────────────────────── */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
                  <span className="text-xs uppercase font-black tracking-wider text-amber-300" style={{ textShadow: "0 0 12px rgba(245,158,11,0.5)" }}>
                    LEADERBOARD
                  </span>
                </div>
                <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-400 uppercase tracking-wider">
                  GLOBAL
                </span>
              </div>

              {/* Rows — scrollable, min-h-0 so flex-1 can shrink */}
              <div className="flex-1 min-h-0 py-2.5 space-y-1.5 overflow-y-auto scrollbar-thin">
                {leaderboardEntries.map((entry) => {
                  const isPlayer = entry.isPlayer;
                  const rankColors: Record<number, string> = {
                    1: "border-amber-400/50 bg-amber-500/10",
                    2: "border-sky-400/40 bg-sky-500/10",
                    3: "border-orange-400/40 bg-orange-500/10",
                  };
                  const rowClass = isPlayer
                    ? "border-amber-400/70 bg-amber-500/15 shadow-[0_0_8px_rgba(245,158,11,0.2)] animate-pulse-subtle"
                    : rankColors[entry.rank] || "border-white/10 bg-white/5";

                  return (
                    <div
                      key={entry.rank}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 border transition-all ${rowClass}`}
                    >
                      {/* Rank + Name */}
                      <div className="flex items-center gap-2 min-w-0">
                        <RankBadge rank={entry.rank} />
                        <div className="min-w-0">
                          <div className={`text-[11px] font-bold truncate leading-tight ${isPlayer ? "text-amber-300" : "text-slate-200"}`}>
                            {entry.name}
                            {isPlayer && <span className="ml-1 text-[9px] text-amber-400/70">(you)</span>}
                          </div>
                          <div className="text-[9px] text-slate-500 leading-tight font-mono">
                            {entry.steps} steps • {formatTime(entry.timeSeconds)}
                          </div>
                        </div>
                      </div>
                      {/* Score */}
                      <div className={`text-[11px] font-black font-mono shrink-0 ml-1 ${entry.rank === 1 ? "text-amber-400" : isPlayer ? "text-amber-300" : "text-slate-300"}`}>
                        {entry.score}<span className="text-[8px] font-normal text-slate-500 ml-0.5">pt</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* "Your best" footer */}
              {bestScore !== null && (
                <div className="px-3 pb-2 border-t border-white/10 pt-2 flex items-center justify-between shrink-0">
                  <span className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Your best</span>
                  <span className="text-[10px] font-mono font-black text-amber-400">{bestScore} pts</span>
                </div>
              )}
            </div>

            {/* Footer Quote / Scoring Motto */}
            <div className="border-t border-white/10 pt-3 px-2 flex items-center gap-2 shrink-0">
              <Medal className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <p className="text-xs text-slate-400 italic">Speed + Efficiency = High Score</p>
            </div>
          </div>
        </aside>
      </main>

      {/* ── FOOTER ────────────────────────────────────────────────────────── */}
      <footer className="relative z-10 w-full py-2.5 text-center text-[11px] text-slate-400 border-t border-white/10 bg-[#070A12]/40 backdrop-blur-sm">
        <p>Word Ladder PRO • Speed + Efficiency Scoring • BFS Pathfinding Engine • 100% Solvable Puzzles</p>
      </footer>

      {/* ── MODALS ────────────────────────────────────────────────────────── */}
      <HintModal
        isOpen={isHintOpen}
        onClose={() => setIsHintOpen(false)}
        hintData={hintData}
        currentWord={path[path.length - 1]}
        targetWord={targetWord}
        onApplyWord={handleApplyWordFromHint}
      />

      <VictoryModal
        isOpen={isVictoryOpen}
        path={path}
        estimatedSteps={estimatedSteps}
        finalScore={finalScore}
        elapsedSeconds={elapsedSeconds}
        hintsUsed={hintsUsed}
        usedSolution={usedSolution}
        playerName={userProfile?.nickname}
        playerAvatar={userProfile?.avatar}
        onNextPuzzle={() => {
          setIsVictoryOpen(false);
          const nextIdx = (currentLevelIndex + 1) % CURATED_LEVELS.length;
          loadLevel(nextIdx);
        }}
        onPlayAgain={() => { setIsVictoryOpen(false); handleRestartRound(); }}
        challengeDuel={challengeDuel}
        onShareChallenge={handleOpenShareDuel}
        copiedChallenge={copiedChallenge}
      />

      {/* ── REALTIME RACE COUNTDOWN ── */}
      {raceRoomState.status === "countdown" && (
        <RaceCountdown
          countdown={raceRoomState.countdown}
          startWord={raceRoomState.startWord}
          targetWord={raceRoomState.targetWord}
        />
      )}

      {/* ── REALTIME RACE PODIUM / STANDINGS ── */}
      <RacePodiumModal
        isOpen={raceRoomState.status === "podium"}
        roomState={raceRoomState}
        isHost={raceRoomState.players.some((p) => p.isLocal && p.isHost)}
        onRematch={handleRematch}
        onLeave={handleLeaveRace}
      />

      {/* ── LIVE MULTIPLAYER RACE & CODE MODAL ── */}
      <LiveRaceModal
        isOpen={isDuelModalOpen}
        onClose={() => setIsDuelModalOpen(false)}
        roomState={raceRoomState}
        isHost={raceRoomState.players.some((p) => p.isLocal && p.isHost)}
        currentNickname={userProfile?.nickname || "Racer"}
        currentAvatar={userProfile?.avatar || "⚡"}
        onUpdateProfile={handleUpdateRaceProfile}
        onCreateRoom={handleCreateRaceRoom}
        onJoinRoom={handleJoinRaceRoom}
        onStartRace={handleStartRace}
        onLeaveRoom={handleLeaveRace}
        startWord={startWord}
        targetWord={targetWord}
        wordLength={wordLength}
        score={finalScore !== null && finalScore > 0 ? finalScore : liveScore}
        initialTab={raceModalInitialTab}
        onJoinOfflineDuel={handleJoinDuelFromModal}
      />

      <SolveModal
        isOpen={isSolveOpen}
        onClose={() => setIsSolveOpen(false)}
        startWord={startWord}
        targetWord={targetWord}
        solverResult={solverResult}
      />

      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

      <StatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        stats={stats}
        onResetStats={handleResetStats}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        currentUser={userProfile}
        onUserChange={(updated) => setUserProfile(updated)}
      />
    </div>
  );
}

export default function Home() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0E17] flex items-center justify-center text-slate-400 font-mono text-xs">
          Loading Word Ladder PRO...
        </div>
      }
    >
      <WordLadderGame />
    </React.Suspense>
  );
}
