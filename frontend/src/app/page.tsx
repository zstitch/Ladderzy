"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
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
  Menu,
  Sun,
  Zap,
  CheckCircle2,
  Layers,
  Sparkles,
} from "lucide-react";

import { HintModal } from "@/components/HintModal";
import { VictoryModal } from "@/components/VictoryModal";
import { DefeatModal } from "@/components/DefeatModal";
import { SolveModal } from "@/components/SolveModal";
import { RulesModal } from "@/components/RulesModal";
import { StatsModal, UserStats } from "@/components/StatsModal";

import {
  checkBackendStatus,
  fetchRandomPuzzle,
  apiValidateMove,
  apiGetHint,
  apiSolvePuzzle,
} from "@/lib/api";
import {
  HintResponse,
  SolverResult,
  PREDEFINED_GAMES,
  THEMES_LIST,
  findShortestPathBFS,
  isValidWord,
  getWordNeighbors,
} from "@/lib/gameEngine";
import { sounds } from "@/lib/soundEffects";

const MAX_MOVES = 10;

const DEFAULT_STATS: UserStats = {
  played: 0,
  won: 0,
  currentStreak: 0,
  bestStreak: 0,
  optimalWins: 0,
};

// Flatten predefined games into 15 unique indexed levels
const ALL_CLASSIC_LEVELS = [
  ...PREDEFINED_GAMES.easy.slice(0, 5).map(([s, t], i) => ({
    id: i + 1,
    start: s.toUpperCase(),
    target: t.toUpperCase(),
    difficulty: "easy" as const,
  })),
  ...PREDEFINED_GAMES.medium.slice(0, 5).map(([s, t], i) => ({
    id: i + 6,
    start: s.toUpperCase(),
    target: t.toUpperCase(),
    difficulty: "medium" as const,
  })),
  ...PREDEFINED_GAMES.hard.slice(0, 5).map(([s, t], i) => ({
    id: i + 11,
    start: s.toUpperCase(),
    target: t.toUpperCase(),
    difficulty: "hard" as const,
  })),
];

export default function Home() {
  // Mode & Configuration State
  const [mode, setMode] = useState<"random" | "classic" | "custom">("random");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null);
  const [selectedLevelId, setSelectedLevelId] = useState<number>(1);

  // Puzzle State
  const [startWord, setStartWord] = useState<string>("COLD");
  const [targetWord, setTargetWord] = useState<string>("WARM");
  const [estimatedSteps, setEstimatedSteps] = useState<number>(4);
  const [path, setPath] = useState<string[]>(["COLD"]);
  const [movesLeft, setMovesLeft] = useState<number>(MAX_MOVES);

  // Active Move Input State
  const [currentInput, setCurrentInput] = useState<string[]>(["", "", "", ""]);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shakeInput, setShakeInput] = useState<boolean>(false);
  const inputRefs = [
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
  ];

  // Game Condition State
  const [isWon, setIsWon] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);

  // Backend / Sound State
  const [backendConnected, setBackendConnected] = useState<boolean>(false);
  const [engineType, setEngineType] = useState<"python" | "typescript">("typescript");
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Custom Mode Inputs
  const [customStart, setCustomStart] = useState<string>("LEAD");
  const [customTarget, setCustomTarget] = useState<string>("GOLD");

  // Modals State
  const [hintData, setHintData] = useState<HintResponse | null>(null);
  const [isHintOpen, setIsHintOpen] = useState<boolean>(false);
  const [isVictoryOpen, setIsVictoryOpen] = useState<boolean>(false);
  const [isDefeatOpen, setIsDefeatOpen] = useState<boolean>(false);
  const [isSolveOpen, setIsSolveOpen] = useState<boolean>(false);
  const [solverResult, setSolverResult] = useState<SolverResult | null>(null);
  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
  const [isStatsOpen, setIsStatsOpen] = useState<boolean>(false);

  // Persistence State
  const [stats, setStats] = useState<UserStats>(DEFAULT_STATS);
  const [completedClassicGames, setCompletedClassicGames] = useState<Record<string, boolean>>({});

  // Check backend health & Load stats on mount
  useEffect(() => {
    checkBackendStatus().then((res) => {
      setBackendConnected(res.connected);
      setEngineType(res.engine);
    });

    if (typeof window !== "undefined") {
      try {
        const savedStats = localStorage.getItem("word_ladder_stats");
        if (savedStats) setStats(JSON.parse(savedStats));

        const savedClassic = localStorage.getItem("word_ladder_completed_classic");
        if (savedClassic) setCompletedClassicGames(JSON.parse(savedClassic));
      } catch {
        // Fallback for private mode
      }
    }
  }, []);

  // Save stats helper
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

  // Initialize a new puzzle
  const initPuzzle = useCallback(
    async (diff: "easy" | "medium" | "hard", theme?: string | null) => {
      const puzzle = await fetchRandomPuzzle(diff, theme);
      setStartWord(puzzle.startWord);
      setTargetWord(puzzle.targetWord);
      setEstimatedSteps(puzzle.estimatedSteps);
      setPath([puzzle.startWord]);
      setMovesLeft(MAX_MOVES);
      setCurrentInput(["", "", "", ""]);
      setFocusedIndex(0);
      setErrorMessage(null);
      setIsWon(false);
      setIsGameOver(false);
    },
    []
  );

  // Initialize on first load
  useEffect(() => {
    initPuzzle("medium", null);
  }, [initPuzzle]);

  // Restart current round back to start
  const handleRestartRound = () => {
    sounds.playKeystroke();
    setPath([startWord]);
    setMovesLeft(MAX_MOVES);
    setCurrentInput(["", "", "", ""]);
    setFocusedIndex(0);
    setErrorMessage(null);
    setIsWon(false);
    setIsGameOver(false);
    inputRefs[0]?.current?.focus();
  };

  // Trigger error shake animation
  const triggerError = (msg: string) => {
    sounds.playInvalidMove();
    setErrorMessage(msg);
    setShakeInput(true);
    setTimeout(() => setShakeInput(false), 450);
  };

  // Handle typing inside letter input boxes
  const handleInputChange = (index: number, val: string) => {
    const rawChar = val.replace(/[^a-zA-Z]/g, "").toUpperCase();
    const char = rawChar ? rawChar.slice(-1) : "";
    if (char) {
      sounds.playKeystroke();
    }
    setErrorMessage(null);
    setCurrentInput((prev) => {
      const next = [...prev];
      next[index] = char;
      return next;
    });

    if (char && index < 3) {
      const nextIdx = index + 1;
      setFocusedIndex(nextIdx);
      inputRefs[nextIdx]?.current?.focus();
      inputRefs[nextIdx]?.current?.select();
    }
  };

  // Keyboard navigation & Enter key submit
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      sounds.playKeystroke();
      if (!currentInput[index] && index > 0) {
        const prevIdx = index - 1;
        setFocusedIndex(prevIdx);
        inputRefs[prevIdx]?.current?.focus();
        inputRefs[prevIdx]?.current?.select();
        setCurrentInput((prev) => {
          const next = [...prev];
          next[prevIdx] = "";
          return next;
        });
      } else {
        setCurrentInput((prev) => {
          const next = [...prev];
          next[index] = "";
          return next;
        });
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      setFocusedIndex(index - 1);
      inputRefs[index - 1]?.current?.focus();
      inputRefs[index - 1]?.current?.select();
    } else if (e.key === "ArrowRight" && index < 3) {
      e.preventDefault();
      setFocusedIndex(index + 1);
      inputRefs[index + 1]?.current?.focus();
      inputRefs[index + 1]?.current?.select();
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleSubmitMove();
    }
  };

  // Global physical keyboard capture (when NOT focused on an input element)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      // If user is already focused on an input or textarea, let the input handle it directly
      if (activeTag === "input" || activeTag === "textarea") {
        return;
      }
      if (isWon || isGameOver || isHintOpen || isVictoryOpen || isDefeatOpen || isSolveOpen || isRulesOpen || isStatsOpen) {
        return;
      }

      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        sounds.playKeystroke();
        setErrorMessage(null);
        const char = e.key.toUpperCase();
        
        let targetIdx = focusedIndex;
        if (targetIdx < 0 || targetIdx > 3) targetIdx = 0;

        setCurrentInput((prev) => {
          const next = [...prev];
          next[targetIdx] = char;
          return next;
        });

        if (targetIdx < 3) {
          const nextIdx = targetIdx + 1;
          setFocusedIndex(nextIdx);
          inputRefs[nextIdx]?.current?.focus();
          inputRefs[nextIdx]?.current?.select();
        } else {
          inputRefs[targetIdx]?.current?.focus();
        }
      } else if (e.key === "Backspace") {
        e.preventDefault();
        sounds.playKeystroke();
        setCurrentInput((prev) => {
          const next = [...prev];
          if (!next[focusedIndex] && focusedIndex > 0) {
            next[focusedIndex - 1] = "";
            setFocusedIndex(focusedIndex - 1);
            inputRefs[focusedIndex - 1]?.current?.focus();
          } else {
            next[focusedIndex] = "";
            inputRefs[focusedIndex]?.current?.focus();
          }
          return next;
        });
      } else if (e.key === "Enter") {
        e.preventDefault();
        handleSubmitMove();
      } else if (e.key === "ArrowLeft" && focusedIndex > 0) {
        e.preventDefault();
        setFocusedIndex(focusedIndex - 1);
        inputRefs[focusedIndex - 1]?.current?.focus();
        inputRefs[focusedIndex - 1]?.current?.select();
      } else if (e.key === "ArrowRight" && focusedIndex < 3) {
        e.preventDefault();
        setFocusedIndex(focusedIndex + 1);
        inputRefs[focusedIndex + 1]?.current?.focus();
        inputRefs[focusedIndex + 1]?.current?.select();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [
    focusedIndex,
    isWon,
    isGameOver,
    isHintOpen,
    isVictoryOpen,
    isDefeatOpen,
    isSolveOpen,
    isRulesOpen,
    isStatsOpen,
    currentInput,
    path,
    movesLeft,
    targetWord,
  ]);

  // Handle submitting a move
  const handleSubmitMove = async () => {
    if (isWon || isGameOver) return;

    const fullWord = currentInput.join("").trim().toUpperCase();
    if (fullWord.length !== 4) {
      triggerError("Please type a 4-letter word.");
      return;
    }

    const currentWord = path[path.length - 1];
    const validation = await apiValidateMove(currentWord, fullWord, targetWord);

    if (!validation.isValid) {
      triggerError(validation.error || "Invalid word transformation.");
      return;
    }

    // Valid move!
    sounds.playValidMove();
    const newWord = validation.word!;
    const newPath = [...path, newWord];
    const newMovesLeft = movesLeft - 1;

    setPath(newPath);
    setMovesLeft(newMovesLeft);
    setCurrentInput(["", "", "", ""]);
    setFocusedIndex(0);
    setErrorMessage(null);
    inputRefs[0]?.current?.focus();

    // Check Victory
    if (newWord.toUpperCase() === targetWord.toUpperCase()) {
      setIsWon(true);
      sounds.playVictory();
      const movesUsed = newPath.length - 1;
      const isOptimal = movesUsed <= estimatedSteps;
      updateStats(true, isOptimal);

      if (mode === "classic") {
        const key = `${startWord}_${targetWord}`;
        setCompletedClassicGames((prev) => {
          const updated = { ...prev, [key]: true };
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem("word_ladder_completed_classic", JSON.stringify(updated));
            } catch {}
          }
          return updated;
        });
      }

      setTimeout(() => setIsVictoryOpen(true), 400);
      return;
    }

    // Check Defeat (out of moves)
    if (newMovesLeft <= 0) {
      setIsGameOver(true);
      sounds.playDefeat();
      updateStats(false, false);
      setTimeout(() => setIsDefeatOpen(true), 400);
    }
  };

  // Generate a random valid 1-letter neighbor word for the active input
  const handleRandomValidWord = () => {
    const currentWord = path[path.length - 1];
    const neighbors = getWordNeighbors(currentWord);
    if (neighbors.length > 0) {
      const randomWord = neighbors[Math.floor(Math.random() * neighbors.length)].toUpperCase();
      setCurrentInput(randomWord.split(""));
      setFocusedIndex(3);
      setErrorMessage(null);
      sounds.playKeystroke();
      inputRefs[3]?.current?.focus();
    } else {
      triggerError("No valid neighboring words found.");
    }
  };

  // Open Hint
  const handleOpenHint = async () => {
    const currentWord = path[path.length - 1];
    sounds.playHint();
    const hint = await apiGetHint(currentWord, targetWord);
    setHintData(hint);
    setIsHintOpen(true);
  };

  // Autofill word from hint
  const handleApplyWordFromHint = (word: string) => {
    if (word.length === 4) {
      setCurrentInput(word.toUpperCase().split(""));
      setFocusedIndex(3);
      inputRefs[3]?.current?.focus();
    }
  };

  // Open Optimal Solver
  const handleOpenSolver = async () => {
    sounds.playHint();
    const result = await apiSolvePuzzle(startWord, targetWord);
    setSolverResult(result);
    setIsSolveOpen(true);
  };

  // Select a classic game from level list
  const handleSelectClassicGame = (lvlId: number) => {
    const lvl = ALL_CLASSIC_LEVELS.find((l) => l.id === lvlId) || ALL_CLASSIC_LEVELS[0];
    const optPath = findShortestPathBFS(lvl.start, lvl.target);
    setSelectedLevelId(lvl.id);
    setMode("classic");
    setStartWord(lvl.start);
    setTargetWord(lvl.target);
    setDifficulty(lvl.difficulty);
    setEstimatedSteps(optPath ? optPath.length - 1 : 4);
    setPath([lvl.start]);
    setMovesLeft(MAX_MOVES);
    setCurrentInput(["", "", "", ""]);
    setFocusedIndex(0);
    setErrorMessage(null);
    setIsWon(false);
    setIsGameOver(false);
    inputRefs[0]?.current?.focus();
  };

  // Custom play handler
  const handlePlayCustom = () => {
    const start = customStart.toUpperCase().trim();
    const target = customTarget.toUpperCase().trim();

    if (!isValidWord(start)) {
      triggerError(`'${start}' is not in the dictionary.`);
      return;
    }
    if (!isValidWord(target)) {
      triggerError(`'${target}' is not in the dictionary.`);
      return;
    }

    const optPath = findShortestPathBFS(start, target);
    if (!optPath) {
      triggerError("No valid ladder exists between these words!");
      return;
    }

    sounds.playValidMove();
    setStartWord(start);
    setTargetWord(target);
    setEstimatedSteps(optPath.length - 1);
    setPath([start]);
    setMovesLeft(MAX_MOVES);
    setCurrentInput(["", "", "", ""]);
    setFocusedIndex(0);
    setErrorMessage(null);
    setIsWon(false);
    setIsGameOver(false);
    inputRefs[0]?.current?.focus();
  };

  const handleResetStats = () => {
    setStats(DEFAULT_STATS);
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("word_ladder_stats");
      } catch {}
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden text-slate-100 select-none bg-[url('/bg.png')] bg-cover bg-center bg-no-repeat bg-fixed flex flex-col justify-between">
      {/* Subtle Atmospheric Overlay */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#070A12]/40 via-transparent to-[#070A12]/50 pointer-events-none z-0" />

      {/* 2. TOP NAVIGATION BAR */}
      <header className="relative z-10 w-full">
        <div className="max-w-[1380px] mx-auto px-6 pt-4 pb-3 flex items-center justify-between">
          {/* Left: Interlocking golden squares SVG + bold WORD LADDER + PRO badge */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center">
              <svg
                className="w-7 h-7 text-amber-500 drop-shadow-[0_0_10px_rgba(245,158,11,0.45)]"
                viewBox="0 0 28 28"
                fill="none"
              >
                <rect
                  x="2"
                  y="2"
                  width="14"
                  height="14"
                  rx="3.5"
                  className="stroke-amber-400 fill-amber-500/25"
                  strokeWidth="2.5"
                />
                <rect
                  x="12"
                  y="12"
                  width="14"
                  height="14"
                  rx="3.5"
                  className="stroke-amber-300 fill-amber-400/35"
                  strokeWidth="2.5"
                />
              </svg>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-wider text-white drop-shadow-sm">
                WORD LADDER
              </span>
              <span className="text-amber-400 border border-amber-400/50 bg-amber-500/10 text-[10px] px-2 py-0.5 rounded font-mono font-bold tracking-widest shadow-[0_0_12px_rgba(245,158,11,0.2)]">
                PRO
              </span>
            </div>
          </div>

          {/* Right: 3 translucent icon buttons + Menu button */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                sounds.enabled = next;
              }}
              className="bg-[#0F1526]/55 backdrop-blur-md border border-white/10 rounded-xl p-2.5 text-slate-200 hover:border-amber-400/50 hover:text-amber-400 transition-colors cursor-pointer shadow-sm"
              title={soundEnabled ? "Mute Sound" : "Enable Sound"}
              aria-label="Toggle Sound"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            <button
              onClick={() => setIsStatsOpen(true)}
              className="bg-[#0F1526]/55 backdrop-blur-md border border-white/10 rounded-xl p-2.5 text-slate-200 hover:border-amber-400/50 hover:text-amber-400 transition-colors cursor-pointer shadow-sm"
              title="Statistics"
              aria-label="Statistics"
            >
              <BarChart3 className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsRulesOpen(true)}
              className="bg-[#0F1526]/55 backdrop-blur-md border border-white/10 rounded-xl p-2.5 text-slate-200 hover:border-amber-400/50 hover:text-amber-400 transition-colors cursor-pointer shadow-sm"
              title="Rules"
              aria-label="Rules"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              onClick={handleRestartRound}
              className="px-4 py-2 rounded-xl bg-[#0F1526]/55 backdrop-blur-md border border-white/10 flex items-center gap-2 text-xs font-semibold text-slate-200 hover:border-amber-400/50 hover:text-white transition-colors cursor-pointer shadow-sm"
            >
              <Menu className="w-4 h-4 text-amber-400" />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* 3. 3-COLUMN GRID WITH SHORTER, EQUAL-HEIGHT SIDEBARS */}
      <main className="relative z-10 max-w-[1380px] w-full mx-auto px-6 py-4 grid grid-cols-12 gap-6 items-start flex-1">
        {/* COLUMN 1: LEFT NAVIGATION CARD (Height locked to exactly 450px) */}
        <aside className="col-span-12 lg:col-span-3">
          <div className="bg-[#0B101E]/45 backdrop-blur-xl border border-white/10 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.45)] lg:h-[450px] flex flex-col justify-between p-4 overflow-hidden">
            {/* Top Nav List */}
            <div className="space-y-2">
              {/* 1. Play */}
              <button
                onClick={() => {
                  setMode("random");
                  initPuzzle(difficulty, selectedTheme);
                }}
                className={`w-full text-left rounded-xl p-3 flex items-center justify-between transition-all cursor-pointer ${
                  mode === "random"
                    ? "bg-gradient-to-r from-amber-500/20 to-amber-500/5 border border-amber-400/60 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.12)]"
                    : "hover:bg-white/5 text-slate-200 border border-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Gamepad2 className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">Play</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Solve word ladders</div>
                  </div>
                </div>
                {mode === "random" && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_6px_#f59e0b]" />
                )}
              </button>

              {/* 2. Levels */}
              <button
                onClick={() => {
                  setMode("classic");
                  handleSelectClassicGame(selectedLevelId);
                }}
                className={`w-full text-left rounded-xl p-3 flex items-center justify-between transition-all cursor-pointer ${
                  mode === "classic"
                    ? "bg-gradient-to-r from-amber-500/20 to-amber-500/5 border border-amber-400/60 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.12)]"
                    : "hover:bg-white/5 text-slate-200 border border-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">Levels</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">15 handpicked levels</div>
                  </div>
                </div>
                {mode === "classic" ? (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_6px_#f59e0b]" />
                ) : (
                  <span className="text-[10px] font-mono text-slate-400 font-bold px-1.5 py-0.5 rounded bg-white/5">
                    15
                  </span>
                )}
              </button>

              {/* 3. Statistics */}
              <button
                onClick={() => setIsStatsOpen(true)}
                className="w-full text-left rounded-xl p-3 hover:bg-white/5 text-slate-200 flex items-center justify-between transition-all cursor-pointer border border-transparent"
              >
                <div className="flex items-center gap-3">
                  <BarChart3 className="w-4 h-4 text-slate-300" />
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">Statistics</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Track your progress</div>
                  </div>
                </div>
                <span className="text-[11px] font-mono font-bold text-amber-400/90">
                  {stats.won}W
                </span>
              </button>

              {/* 4. How to Play */}
              <button
                onClick={() => setIsRulesOpen(true)}
                className="w-full text-left rounded-xl p-3 hover:bg-white/5 text-slate-200 flex items-center justify-between transition-all cursor-pointer border border-transparent"
              >
                <div className="flex items-center gap-3">
                  <HelpCircle className="w-4 h-4 text-slate-300" />
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">How to Play</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Learn the rules</div>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>

            {/* Bottom Quote Footer */}
            <div className="border-t border-white/10 pt-3 px-2 flex items-center gap-2">
              <span className="text-amber-400 text-base font-serif font-black leading-none">“</span>
              <p className="text-xs text-slate-400 italic">
                Change one letter. Find the ladder.
              </p>
            </div>
          </div>
        </aside>

        {/* COLUMN 2: TALLER CENTER GAMEPLAY CABINET */}
        <section className="col-span-12 lg:col-span-6">
          <div className="bg-[#0B101E]/55 backdrop-blur-xl border border-amber-400/35 rounded-2xl shadow-[0_12px_45px_rgba(0,0,0,0.6),0_0_25px_rgba(245,158,11,0.08)] p-5 space-y-4">
            {/* 1. Top HUD Bar */}
            <div className="bg-[#0F1629]/60 border border-white/10 rounded-xl p-3 flex items-center justify-between shadow-inner">
              {/* Left: Moves Left */}
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 border border-amber-400/40 flex items-center justify-center shadow-[0_0_10px_rgba(245,158,11,0.2)]">
                  <Zap className="w-4 h-4 fill-amber-400/20" />
                </div>
                <div>
                  <div className="text-[9px] uppercase font-bold tracking-wider text-slate-400">
                    MOVES LEFT
                  </div>
                  <div className="text-xs font-black text-white font-mono">
                    {movesLeft} <span className="text-slate-500 font-normal">/ {MAX_MOVES}</span>
                  </div>
                </div>
              </div>

              {/* Center: Optimal Target */}
              <div className="flex items-center gap-3 px-3 border-x border-white/10">
                <div className="text-center">
                  <div className="text-[9px] uppercase font-bold tracking-wider text-slate-400">
                    OPTIMAL TARGET
                  </div>
                  <div className="text-xs font-black text-amber-400 font-mono">
                    ~{estimatedSteps} steps
                  </div>
                </div>
              </div>

              {/* Right: 3 Action Buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleOpenHint}
                  className="border border-amber-400/60 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                  title="Get an intelligent AI hint"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                  <span>Hint</span>
                </button>

                <button
                  onClick={handleRestartRound}
                  className="bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 hover:border-white/20 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                  title="Restart round"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-300" />
                  <span className="hidden sm:inline">Restart</span>
                </button>

                <button
                  onClick={handleOpenSolver}
                  className="bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 hover:border-white/20 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                  title="View full BFS optimal solution"
                >
                  <Eye className="w-3.5 h-3.5 text-slate-300" />
                  <span className="hidden sm:inline">Solution</span>
                </button>
              </div>
            </div>

            {/* 2. Start Word & Target Word Side-by-Side Showcase */}
            <div className="grid grid-cols-11 gap-3 items-center">
              {/* Start Word Box */}
              <div className="col-span-5 bg-[#0F172A]/60 border border-sky-400/25 rounded-xl p-3.5 shadow-lg flex flex-col items-center">
                <div className="w-full text-[10px] font-bold tracking-wider text-sky-400 uppercase mb-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Flag className="w-3 h-3" />
                    <span>START WORD</span>
                  </span>
                  {path.length > 1 && (
                    <span className="text-[9px] text-slate-400 font-normal">step 0</span>
                  )}
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  {startWord
                    .slice(0, 4)
                    .split("")
                    .map((char, i) => (
                      <div
                        key={i}
                        className="w-11 h-13 rounded-xl bg-[#162238]/80 border border-sky-400/70 shadow-[0_0_12px_rgba(56,189,248,0.2)] text-white font-mono text-lg font-bold flex items-center justify-center transition-transform hover:scale-105"
                      >
                        {char}
                      </div>
                    ))}
                </div>
              </div>

              {/* Center Arrow */}
              <div className="col-span-1 flex flex-col items-center justify-center">
                <div
                  className="w-8 h-8 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-slate-300 text-sm font-bold shadow-md hover:border-amber-400 transition-colors"
                  title={`${estimatedSteps} optimal steps`}
                >
                  →
                </div>
                <div className="text-[11px] text-slate-400 text-center font-medium leading-tight whitespace-nowrap mt-1 hidden sm:block">
                  ~{estimatedSteps} steps optimal
                </div>
              </div>

              {/* Target Word Box */}
              <div className="col-span-5 bg-[#1C161D]/60 border border-amber-400/25 rounded-xl p-3.5 shadow-lg flex flex-col items-center">
                <div className="w-full text-[10px] font-bold tracking-wider text-amber-400 uppercase mb-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Target className="w-3 h-3" />
                    <span>TARGET WORD (GOAL)</span>
                  </span>
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  {targetWord
                    .slice(0, 4)
                    .split("")
                    .map((char, i) => (
                      <div
                        key={i}
                        className="w-11 h-13 rounded-xl bg-[#2C2118]/80 border border-amber-400/70 shadow-[0_0_12px_rgba(245,158,11,0.2)] text-white font-mono text-lg font-bold flex items-center justify-center transition-transform hover:scale-105"
                      >
                        {char}
                      </div>
                    ))}
                </div>
              </div>
            </div>

            {/* Path Breadcrumbs if user made moves */}
            {path.length > 1 && (
              <div className="bg-[#0F172A]/50 border border-white/10 rounded-xl px-3.5 py-2 flex items-center gap-2 overflow-x-auto text-xs text-slate-300">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider shrink-0">
                  Current:
                </span>
                {path.map((w, idx) => (
                  <React.Fragment key={idx}>
                    <span
                      className={`font-mono font-bold px-2 py-0.5 rounded ${
                        idx === path.length - 1
                          ? "bg-sky-500/20 text-sky-300 border border-sky-400/50"
                          : idx === 0
                          ? "text-slate-400"
                          : "text-slate-300"
                      }`}
                    >
                      {w}
                    </span>
                    {idx < path.length - 1 && <span className="text-slate-600">→</span>}
                  </React.Fragment>
                ))}
              </div>
            )}

            {/* 3. Your Next Move Input Box */}
            <div className="bg-[#0F172A]/60 border border-white/10 rounded-xl p-4 space-y-3.5 shadow-md">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Pencil className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-xs font-bold text-slate-200 tracking-wider uppercase">
                    YOUR NEXT MOVE
                  </span>
                  {path.length > 1 && (
                    <span className="text-xs text-sky-400 font-mono font-semibold">
                      (from {path[path.length - 1]})
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-400">
                  Change 1 letter only • {movesLeft} moves left
                </div>
              </div>

              {/* Input Row */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div
                  className={`flex items-center justify-center gap-2.5 mx-auto ${
                    shakeInput ? "animate-shake" : ""
                  }`}
                >
                  {[0, 1, 2, 3].map((index) => {
                    const isFocused = focusedIndex === index;
                    return (
                      <input
                        key={index}
                        ref={(el) => {
                          inputRefs[index].current = el;
                        }}
                        type="text"
                        maxLength={2}
                        value={currentInput[index]}
                        onChange={(e) => handleInputChange(index, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, index)}
                        onClick={(e) => {
                          setFocusedIndex(index);
                          (e.target as HTMLInputElement).select();
                        }}
                        onFocus={(e) => {
                          setFocusedIndex(index);
                          e.target.select();
                        }}
                        className={`w-13 h-14 rounded-xl bg-[#161F33]/80 text-xl font-mono font-bold text-white flex items-center justify-center text-center uppercase focus:outline-none transition-all cursor-text ${
                          isFocused
                            ? "border-2 border-sky-400 shadow-[0_0_15px_rgba(56,189,248,0.35)]"
                            : "border border-white/15 hover:border-white/30"
                        }`}
                        aria-label={`Letter ${index + 1}`}
                      />
                    );
                  })}
                </div>

                {/* Right-aligned Random / Valid word button */}
                <button
                  onClick={handleRandomValidWord}
                  type="button"
                  className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-slate-200 hover:border-amber-400/50 hover:text-amber-300 transition-all cursor-pointer whitespace-nowrap font-medium flex items-center gap-1.5 shadow-sm"
                  title="Generate a valid single-letter variation of current word"
                >
                  <Shuffle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Random / Valid word</span>
                </button>
              </div>

              {/* Error message */}
              {errorMessage && (
                <div className="text-rose-400 text-xs font-semibold text-center flex items-center justify-center gap-1.5 animate-shake bg-rose-500/10 border border-rose-500/30 rounded-lg py-1.5">
                  <span>⚠️</span>
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                onClick={handleSubmitMove}
                type="button"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D99B38] via-[#E5A93C] to-[#D99B38] hover:brightness-110 text-slate-950 font-bold text-sm tracking-wide shadow-lg cursor-pointer transition-all flex items-center justify-center gap-2"
              >
                <span>Submit Move</span>
                <span className="text-base">→</span>
              </button>
            </div>

            {/* 4. Bottom Inline Mode & Word Selector */}
            <div className="grid grid-cols-12 gap-4 pt-2 border-t border-white/10">
              {/* Left (col-span-6): GAME MODE */}
              <div className="col-span-12 md:col-span-6 space-y-2">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Layers className="w-3 h-3 text-amber-400" />
                  <span>GAME MODE</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => {
                      setMode("random");
                      initPuzzle(difficulty, selectedTheme);
                    }}
                    className={`p-2 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                      mode === "random"
                        ? "border border-amber-400/70 bg-amber-500/15 text-amber-300 shadow-sm"
                        : "bg-white/5 border border-white/10 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <span className="text-xs font-bold leading-tight">Random</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">Endless</span>
                  </button>

                  <button
                    onClick={() => {
                      setMode("classic");
                      handleSelectClassicGame(selectedLevelId);
                    }}
                    className={`p-2 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                      mode === "classic"
                        ? "border border-amber-400/70 bg-amber-500/15 text-amber-300 shadow-sm"
                        : "bg-white/5 border border-white/10 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <span className="text-xs font-bold leading-tight">Classic</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">15 Levels</span>
                  </button>

                  <button
                    onClick={() => {
                      setMode("custom");
                    }}
                    className={`p-2 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                      mode === "custom"
                        ? "border border-amber-400/70 bg-amber-500/15 text-amber-300 shadow-sm"
                        : "bg-white/5 border border-white/10 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <span className="text-xs font-bold leading-tight">Custom</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">Solver</span>
                  </button>
                </div>
              </div>

              {/* Right (col-span-6): Contextual Controls */}
              <div className="col-span-12 md:col-span-6 space-y-2">
                {mode === "custom" ? (
                  <div>
                    <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
                      <span>START & TARGET WORDS</span>
                      <button
                        onClick={handlePlayCustom}
                        className="text-amber-400 hover:underline font-bold text-[10px] cursor-pointer"
                      >
                        Play →
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        id="custom-start"
                        type="text"
                        maxLength={4}
                        value={customStart}
                        onChange={(e) => setCustomStart(e.target.value.toUpperCase())}
                        placeholder="Start: LEAD"
                        className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase text-white focus:outline-none focus:border-amber-400/70"
                      />
                      <input
                        id="custom-target"
                        type="text"
                        maxLength={4}
                        value={customTarget}
                        onChange={(e) => setCustomTarget(e.target.value.toUpperCase())}
                        placeholder="Target: GOLD"
                        className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase text-white focus:outline-none focus:border-amber-400/70"
                      />
                    </div>
                  </div>
                ) : mode === "classic" ? (
                  <div>
                    <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
                      <span>SELECT LEVEL (1-15)</span>
                      <span className="text-amber-400 text-[10px] font-mono">
                        Level {selectedLevelId}
                      </span>
                    </div>
                    <select
                      value={selectedLevelId}
                      onChange={(e) => handleSelectClassicGame(Number(e.target.value))}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-amber-400/70 cursor-pointer"
                    >
                      {ALL_CLASSIC_LEVELS.map((lvl) => {
                        const isDone = completedClassicGames[`${lvl.start}_${lvl.target}`];
                        return (
                          <option key={lvl.id} value={lvl.id} className="bg-[#0B101E] text-white">
                            Level {lvl.id}: {lvl.start} → {lvl.target} ({lvl.difficulty}){" "}
                            {isDone ? "✓" : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                ) : (
                  <div>
                    <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
                      <span>DIFFICULTY & THEME</span>
                      <button
                        onClick={() => initPuzzle(difficulty, selectedTheme)}
                        className="text-amber-400 hover:underline font-bold text-[10px] cursor-pointer"
                      >
                        New ↺
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={difficulty}
                        onChange={(e) => {
                          const diff = e.target.value as "easy" | "medium" | "hard";
                          setDifficulty(diff);
                          initPuzzle(diff, selectedTheme);
                        }}
                        className="bg-white/5 border border-white/10 rounded-xl px-2.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-400/70 cursor-pointer"
                      >
                        <option value="easy" className="bg-[#0B101E] text-white">Easy (3-4)</option>
                        <option value="medium" className="bg-[#0B101E] text-white">Medium (5-6)</option>
                        <option value="hard" className="bg-[#0B101E] text-white">Hard (7+)</option>
                      </select>

                      <select
                        value={selectedTheme || "all"}
                        onChange={(e) => {
                          const th = e.target.value === "all" ? null : e.target.value;
                          setSelectedTheme(th);
                          initPuzzle(difficulty, th);
                        }}
                        className="bg-white/5 border border-white/10 rounded-xl px-2.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-400/70 cursor-pointer"
                      >
                        {THEMES_LIST.map((theme) => (
                          <option key={theme.id} value={theme.id} className="bg-[#0B101E] text-white">
                            {theme.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* COLUMN 3: RIGHT HOW-IT-WORKS & EXAMPLE CARD (Height locked to exactly 450px) */}
        <aside className="col-span-12 lg:col-span-3">
          <div className="bg-[#0B101E]/45 backdrop-blur-xl border border-white/10 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.45)] lg:h-[450px] flex flex-col justify-between p-4 overflow-hidden">
            {/* Top Section (HOW IT WORKS) */}
            <div>
              <div className="text-xs font-bold tracking-wider uppercase text-slate-200 mb-2.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>HOW IT WORKS</span>
              </div>
              <div className="space-y-2.5 text-xs text-slate-300">
                {/* 1 */}
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-white/10 text-[11px] font-bold flex items-center justify-center shrink-0 text-slate-200">
                    1
                  </div>
                  <p className="text-xs text-slate-300 leading-tight">
                    Change one letter per move
                  </p>
                </div>

                {/* 2 */}
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-white/10 text-[11px] font-bold flex items-center justify-center shrink-0 text-slate-200">
                    2
                  </div>
                  <p className="text-xs text-slate-300 leading-tight">
                    Each intermediate word must be valid
                  </p>
                </div>

                {/* 3 */}
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-white/10 text-[11px] font-bold flex items-center justify-center shrink-0 text-slate-200">
                    3
                  </div>
                  <p className="text-xs text-slate-300 leading-tight">
                    Reach the target word in as few moves as possible
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Section (EXAMPLE) */}
            <div>
              <div className="text-xs font-bold tracking-wider uppercase text-slate-200 mb-2 pt-2 border-t border-white/10">
                EXAMPLE
              </div>

              {/* 4 compact stacked word pills connected by tiny vertical connector dots */}
              <div className="space-y-1.5">
                <div className="bg-white/5 border border-white/10 rounded-lg py-1.5 text-center font-mono text-xs font-bold tracking-widest text-slate-200">
                  COLD
                </div>
                <div className="flex justify-center -my-0.5">
                  <span className="w-1 h-1 rounded-full bg-slate-500" />
                </div>
                <div className="bg-white/5 border border-white/10 rounded-lg py-1.5 text-center font-mono text-xs font-bold tracking-widest text-slate-200">
                  CORD
                </div>
                <div className="flex justify-center -my-0.5">
                  <span className="w-1 h-1 rounded-full bg-slate-500" />
                </div>
                <div className="bg-white/5 border border-white/10 rounded-lg py-1.5 text-center font-mono text-xs font-bold tracking-widest text-slate-200">
                  CARD
                </div>
                <div className="flex justify-center -my-0.5">
                  <span className="w-1 h-1 rounded-full bg-slate-500" />
                </div>
                <div className="bg-amber-500/20 border border-amber-400/60 text-amber-300 rounded-lg py-1.5 text-center font-mono text-xs font-bold tracking-widest">
                  WARD
                </div>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 w-full py-2.5 text-center text-[11px] text-slate-400 border-t border-white/10 bg-[#070A12]/40 backdrop-blur-sm">
        <p>Word Ladder PRO • BFS Pathfinding Engine • 100% Solvable Puzzles</p>
      </footer>

      {/* MODALS */}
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
        onNextPuzzle={() => {
          setIsVictoryOpen(false);
          initPuzzle(difficulty, selectedTheme);
        }}
        onPlayAgain={() => {
          setIsVictoryOpen(false);
          handleRestartRound();
        }}
      />

      <DefeatModal
        isOpen={isDefeatOpen}
        startWord={startWord}
        targetWord={targetWord}
        path={path}
        onTryAgain={() => {
          setIsDefeatOpen(false);
          handleRestartRound();
        }}
        onNewPuzzle={() => {
          setIsDefeatOpen(false);
          initPuzzle(difficulty, selectedTheme);
        }}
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
    </div>
  );
}
