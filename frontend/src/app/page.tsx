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
  ExternalLink,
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

// Flatten predefined games into 15 indexed levels
const ALL_CLASSIC_LEVELS = [
  ...PREDEFINED_GAMES.easy.map(([s, t], i) => ({
    id: i + 1,
    start: s,
    target: t,
    difficulty: "easy" as const,
  })),
  ...PREDEFINED_GAMES.medium.map(([s, t], i) => ({
    id: i + 6,
    start: s,
    target: t,
    difficulty: "medium" as const,
  })),
  ...PREDEFINED_GAMES.hard.map(([s, t], i) => ({
    id: i + 11,
    start: s,
    target: t,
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
    const char = val.slice(-1).toUpperCase();
    sounds.playKeystroke();
    setErrorMessage(null);
    const nextInput = [...currentInput];
    nextInput[index] = char;
    setCurrentInput(nextInput);

    if (char && index < 3) {
      setFocusedIndex(index + 1);
      inputRefs[index + 1]?.current?.focus();
    }
  };

  // Keyboard navigation & Enter key submit
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      if (!currentInput[index] && index > 0) {
        setFocusedIndex(index - 1);
        inputRefs[index - 1]?.current?.focus();
        const nextInput = [...currentInput];
        nextInput[index - 1] = "";
        setCurrentInput(nextInput);
      } else {
        const nextInput = [...currentInput];
        nextInput[index] = "";
        setCurrentInput(nextInput);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      setFocusedIndex(index - 1);
      inputRefs[index - 1]?.current?.focus();
    } else if (e.key === "ArrowRight" && index < 3) {
      setFocusedIndex(index + 1);
      inputRefs[index + 1]?.current?.focus();
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleSubmitMove();
    }
  };

  // Global physical keyboard capture for seamless typing anywhere
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is inside custom input boxes or modal inputs
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      const activeId = (document.activeElement as HTMLElement)?.id;
      if (activeTag === "input" && activeId?.startsWith("custom-")) {
        return;
      }
      if (isWon || isGameOver || isHintOpen || isVictoryOpen || isDefeatOpen || isSolveOpen || isRulesOpen || isStatsOpen) {
        return;
      }

      if (/^[a-zA-Z]$/.test(e.key)) {
        sounds.playKeystroke();
        setErrorMessage(null);
        const char = e.key.toUpperCase();
        setCurrentInput((prev) => {
          const next = [...prev];
          next[focusedIndex] = char;
          return next;
        });
        if (focusedIndex < 3) {
          const nextIdx = focusedIndex + 1;
          setFocusedIndex(nextIdx);
          inputRefs[nextIdx]?.current?.focus();
        }
      } else if (e.key === "Backspace") {
        setCurrentInput((prev) => {
          const next = [...prev];
          if (!next[focusedIndex] && focusedIndex > 0) {
            next[focusedIndex - 1] = "";
            setFocusedIndex(focusedIndex - 1);
            inputRefs[focusedIndex - 1]?.current?.focus();
          } else {
            next[focusedIndex] = "";
          }
          return next;
        });
      } else if (e.key === "Enter") {
        handleSubmitMove();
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

  // Custom solve handler
  const handleSolveCustom = async () => {
    const start = customStart.toUpperCase().trim();
    const target = customTarget.toUpperCase().trim();
    const result = await apiSolvePuzzle(start, target);
    setSolverResult(result);
    setIsSolveOpen(true);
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
    <div className="bg-[#0B0E17] text-slate-100 min-h-screen w-full overflow-x-hidden relative flex flex-col justify-between bg-[radial-gradient(ellipse_at_bottom_left,_rgba(245,158,11,0.12),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(245,158,11,0.10),_transparent_50%)]">
      {/* 2. TOP NAVIGATION BAR */}
      <header className="w-full border-b border-slate-800/80 bg-[#0B0E17]/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1400px] mx-auto px-6 py-4 flex items-center justify-between">
          {/* Left: Interlocking golden squares SVG + bold title + badge */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center">
              <svg
                className="w-7 h-7 text-amber-500 drop-shadow-[0_0_10px_rgba(245,158,11,0.4)]"
                viewBox="0 0 28 28"
                fill="none"
              >
                <rect
                  x="2"
                  y="2"
                  width="14"
                  height="14"
                  rx="3.5"
                  className="stroke-amber-500 fill-amber-500/20"
                  strokeWidth="2.5"
                />
                <rect
                  x="12"
                  y="12"
                  width="14"
                  height="14"
                  rx="3.5"
                  className="stroke-amber-400 fill-amber-400/30"
                  strokeWidth="2.5"
                />
              </svg>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-wider text-white">WORD LADDER</span>
              <span className="text-amber-400 border border-amber-500/50 bg-amber-500/10 text-[10px] px-2 py-0.5 rounded font-mono font-bold tracking-widest shadow-[0_0_12px_rgba(245,158,11,0.2)]">
                PRO
              </span>
            </div>
          </div>

          {/* Right: 3 square icon buttons + Menu button */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                sounds.enabled = next;
              }}
              className="bg-[#161B2B] border border-slate-800 rounded-xl p-2.5 text-slate-300 hover:border-amber-500/50 hover:text-amber-400 transition-colors cursor-pointer shadow-sm"
              title={soundEnabled ? "Sound Effects Enabled" : "Sound Effects Muted"}
              aria-label="Toggle Sound"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>

            <button
              onClick={() => setIsStatsOpen(true)}
              className="bg-[#161B2B] border border-slate-800 rounded-xl p-2.5 text-slate-300 hover:border-amber-500/50 hover:text-amber-400 transition-colors cursor-pointer shadow-sm"
              title="Player Statistics"
              aria-label="Statistics"
            >
              <BarChart3 className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsRulesOpen(true)}
              className="bg-[#161B2B] border border-slate-800 rounded-xl p-2.5 text-slate-300 hover:border-amber-500/50 hover:text-amber-400 transition-colors cursor-pointer shadow-sm"
              title="Game Rules & Guide"
              aria-label="Rules"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                // Quick restart or cycle
                handleRestartRound();
              }}
              className="px-4 py-2 rounded-xl bg-[#161B2B] border border-slate-800 flex items-center gap-2 text-sm font-semibold text-slate-300 hover:border-amber-500/50 hover:text-white transition-colors cursor-pointer shadow-sm"
            >
              <Menu className="w-4 h-4 text-amber-400" />
              <span>Reset Game</span>
            </button>
          </div>
        </div>
      </header>

      {/* 3. UNIFIED 3-COLUMN SINGLE-PAGE GRID */}
      <main className="max-w-[1400px] w-full mx-auto px-6 py-6 grid grid-cols-12 gap-6 items-start flex-1">
        {/* LEFT COLUMN: NAVIGATION SIDEBAR */}
        <aside className="col-span-12 lg:col-span-3">
          <div className="bg-[#121624]/90 backdrop-blur-md border border-slate-800/80 rounded-2xl p-4 flex flex-col justify-between min-h-[560px] shadow-2xl">
            {/* Top Nav Items (4 stacked items) */}
            <div className="space-y-2.5">
              {/* Item 1: Play */}
              <button
                onClick={() => {
                  setMode("random");
                  initPuzzle(difficulty, selectedTheme);
                }}
                className={`w-full text-left rounded-xl p-3.5 flex items-center justify-between transition-all cursor-pointer ${
                  mode === "random"
                    ? "bg-gradient-to-r from-amber-500/20 to-amber-500/5 border border-amber-500/60 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.08)]"
                    : "bg-[#161B2B]/40 border border-slate-800 text-slate-300 hover:border-amber-500/40 hover:bg-[#161B2B]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg ${
                      mode === "random"
                        ? "bg-amber-500/20 text-amber-400"
                        : "bg-slate-800/60 text-slate-400"
                    }`}
                  >
                    <Gamepad2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white leading-tight">Play</div>
                    <div className="text-xs text-slate-400 mt-0.5">Solve word ladders</div>
                  </div>
                </div>
                {mode === "random" && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_#f59e0b]" />
                )}
              </button>

              {/* Item 2: Levels */}
              <button
                onClick={() => {
                  setMode("classic");
                  handleSelectClassicGame(selectedLevelId);
                }}
                className={`w-full text-left rounded-xl p-3.5 flex items-center justify-between transition-all cursor-pointer ${
                  mode === "classic"
                    ? "bg-gradient-to-r from-amber-500/20 to-amber-500/5 border border-amber-500/60 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.08)]"
                    : "bg-[#161B2B]/40 border border-slate-800 text-slate-300 hover:border-amber-500/40 hover:bg-[#161B2B]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg ${
                      mode === "classic"
                        ? "bg-amber-500/20 text-amber-400"
                        : "bg-slate-800/60 text-slate-400"
                    }`}
                  >
                    <Trophy className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white leading-tight">Levels</div>
                    <div className="text-xs text-slate-400 mt-0.5">15 handpicked levels</div>
                  </div>
                </div>
                {mode === "classic" ? (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_#f59e0b]" />
                ) : (
                  <span className="text-[10px] font-mono text-slate-500 font-bold px-1.5 py-0.5 rounded bg-slate-800/80">
                    15
                  </span>
                )}
              </button>

              {/* Item 3: Statistics */}
              <button
                onClick={() => setIsStatsOpen(true)}
                className="w-full text-left rounded-xl p-3.5 flex items-center justify-between bg-[#161B2B]/40 border border-slate-800 text-slate-300 hover:border-amber-500/40 hover:bg-[#161B2B] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-slate-800/60 text-slate-400">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white leading-tight">Statistics</div>
                    <div className="text-xs text-slate-400 mt-0.5">Track your progress</div>
                  </div>
                </div>
                <span className="text-[11px] font-mono font-bold text-amber-400/90">
                  {stats.won}W
                </span>
              </button>

              {/* Item 4: How to Play */}
              <button
                onClick={() => setIsRulesOpen(true)}
                className="w-full text-left rounded-xl p-3.5 flex items-center justify-between bg-[#161B2B]/40 border border-slate-800 text-slate-300 hover:border-amber-500/40 hover:bg-[#161B2B] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-slate-800/60 text-slate-400">
                    <HelpCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white leading-tight">How to Play</div>
                    <div className="text-xs text-slate-400 mt-0.5">Learn the rules</div>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            </div>

            {/* Bottom Quote Box & Status */}
            <div className="space-y-3 pt-4 border-t border-slate-800/80">
              <div className="bg-[#0E121E]/80 border border-slate-800/60 rounded-xl p-3 flex items-start gap-2.5">
                <span className="text-amber-400 text-lg font-serif font-black leading-none">“</span>
                <p className="text-xs text-slate-400 italic leading-relaxed">
                  Change one letter. Find the ladder.
                </p>
              </div>

              {/* Backend status badge */}
              <div className="flex items-center justify-between px-2 text-[11px] text-slate-500">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      backendConnected ? "bg-emerald-400" : "bg-amber-400"
                    }`}
                  />
                  <span>{backendConnected ? "FastAPI Online" : "Client Engine"}</span>
                </div>
                <span className="font-mono text-slate-400 capitalize">{engineType}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* CENTER COLUMN: MAIN GAMEPLAY & CONTROLS */}
        <section className="col-span-12 lg:col-span-6">
          <div className="bg-[#121624]/95 backdrop-blur-md border border-amber-500/30 rounded-2xl p-6 space-y-5 shadow-[0_0_40px_rgba(0,0,0,0.6)] relative">
            {/* 1. Top HUD Bar */}
            <div className="bg-[#171C2E] border border-slate-800 rounded-xl p-3.5 flex items-center justify-between shadow-inner">
              {/* Left: Moves Left */}
              <div className="flex items-center gap-3">
                <div className="bg-amber-500/15 text-amber-400 p-2.5 rounded-full border border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.15)] flex items-center justify-center">
                  <Zap className="w-4 h-4 fill-amber-400/20" />
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    MOVES LEFT
                  </div>
                  <div className="text-sm font-black text-white font-mono">
                    {movesLeft} <span className="text-slate-500 font-normal">/ {MAX_MOVES}</span>
                  </div>
                </div>
              </div>

              {/* Center: Divider + Optimal Target */}
              <div className="hidden sm:flex items-center gap-4 px-3 border-x border-slate-800">
                <div className="text-center">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    OPTIMAL TARGET
                  </div>
                  <div className="text-sm font-black text-amber-400 font-mono">
                    ~{estimatedSteps} steps
                  </div>
                </div>
              </div>

              {/* Right: 3 Action Pills */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={handleOpenHint}
                  className="border border-amber-500/60 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  title="Get an intelligent AI hint"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                  <span>Hint</span>
                </button>

                <button
                  onClick={handleRestartRound}
                  className="bg-[#1E2438] border border-slate-700/70 text-slate-300 hover:border-slate-500 hover:text-white px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  title="Restart round to start word"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Restart</span>
                </button>

                <button
                  onClick={handleOpenSolver}
                  className="bg-[#1E2438] border border-slate-700/70 text-slate-300 hover:border-slate-500 hover:text-white px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  title="View full BFS optimal solution"
                >
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Solution</span>
                </button>
              </div>
            </div>

            {/* 2. Start Word & Target Word Side-by-Side Showcase */}
            <div className="grid grid-cols-11 gap-3 items-center">
              {/* Left Box: START WORD */}
              <div className="col-span-5 bg-[#151A2C] border border-sky-500/25 rounded-xl p-4 shadow-lg flex flex-col items-center">
                <div className="w-full text-[11px] font-bold tracking-wider text-sky-400 uppercase mb-3 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5" />
                    <span>START WORD</span>
                  </span>
                  {path.length > 1 && (
                    <span className="text-[10px] text-slate-400 font-normal">step 0</span>
                  )}
                </div>
                <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                  {startWord
                    .slice(0, 4)
                    .split("")
                    .map((char, i) => (
                      <div
                        key={i}
                        className="w-10 h-12 sm:w-12 sm:h-14 rounded-xl bg-[#1A233A] border border-sky-400/60 shadow-[0_0_12px_rgba(56,189,248,0.2)] text-white font-mono text-lg sm:text-xl font-bold flex items-center justify-center transition-transform hover:scale-105"
                      >
                        {char}
                      </div>
                    ))}
                </div>
              </div>

              {/* Center Arrow */}
              <div className="col-span-1 flex flex-col items-center justify-center">
                <div
                  className="w-9 h-9 rounded-full bg-[#1A2035] border border-slate-700 flex items-center justify-center text-slate-300 font-bold shadow-md hover:border-amber-400 transition-colors"
                  title={`${estimatedSteps} optimal steps`}
                >
                  →
                </div>
                <div className="text-[9px] text-slate-400 text-center font-medium leading-tight whitespace-nowrap mt-1 hidden sm:block">
                  ~{estimatedSteps} steps
                </div>
              </div>

              {/* Right Box: TARGET WORD (GOAL) */}
              <div className="col-span-5 bg-[#1A1826] border border-amber-500/25 rounded-xl p-4 shadow-lg flex flex-col items-center">
                <div className="w-full text-[11px] font-bold tracking-wider text-amber-400 uppercase mb-3 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5" />
                    <span>TARGET WORD</span>
                  </span>
                  <span className="text-[10px] font-mono text-amber-400/70">GOAL</span>
                </div>
                <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                  {targetWord
                    .slice(0, 4)
                    .split("")
                    .map((char, i) => (
                      <div
                        key={i}
                        className="w-10 h-12 sm:w-12 sm:h-14 rounded-xl bg-[#2A221B] border border-amber-400/60 shadow-[0_0_12px_rgba(245,158,11,0.2)] text-white font-mono text-lg sm:text-xl font-bold flex items-center justify-center transition-transform hover:scale-105"
                      >
                        {char}
                      </div>
                    ))}
                </div>
              </div>
            </div>

            {/* Current Path Progress Breadcrumb (if user made moves) */}
            {path.length > 1 && (
              <div className="bg-[#151A2C]/60 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center gap-2 overflow-x-auto text-xs text-slate-300">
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

            {/* 3. Active Move Input Section */}
            <div className="bg-[#151A2C] border border-slate-800 rounded-xl p-5 space-y-4 shadow-md">
              {/* Top row */}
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
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div
                  className={`flex items-center justify-center gap-3 mx-auto ${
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
                        maxLength={1}
                        value={currentInput[index]}
                        onChange={(e) => handleInputChange(index, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, index)}
                        onClick={() => setFocusedIndex(index)}
                        onFocus={() => setFocusedIndex(index)}
                        className={`w-14 h-16 rounded-xl bg-[#1C2237] text-2xl font-mono font-bold text-white flex items-center justify-center text-center uppercase focus:outline-none transition-all cursor-text ${
                          isFocused
                            ? "border-2 border-sky-400 shadow-[0_0_15px_rgba(56,189,248,0.35)]"
                            : "border border-slate-700 hover:border-slate-600"
                        }`}
                        aria-label={`Letter ${index + 1}`}
                      />
                    );
                  })}
                </div>

                {/* Right side inside box: Compact Random / Valid word button */}
                <button
                  onClick={handleRandomValidWord}
                  type="button"
                  className="bg-[#1E253A] border border-slate-700 hover:border-amber-400 hover:text-amber-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 transition-all cursor-pointer whitespace-nowrap font-medium flex items-center gap-1.5 shadow-sm"
                  title="Generate a valid single-letter variation of the current word"
                >
                  <Shuffle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Random / Valid word</span>
                </button>
              </div>

              {/* Error Alert Message */}
              {errorMessage && (
                <div className="text-rose-400 text-xs font-semibold text-center flex items-center justify-center gap-1.5 animate-shake bg-rose-500/10 border border-rose-500/30 rounded-lg py-2">
                  <span>⚠️</span>
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Primary Submit Button */}
              <button
                onClick={handleSubmitMove}
                type="button"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D99B38] via-[#E5A93C] to-[#D99B38] hover:brightness-110 text-slate-950 font-bold text-sm tracking-wide shadow-lg cursor-pointer transition-all flex items-center justify-center gap-2"
              >
                <span>Submit Move</span>
                <span className="text-base">→</span>
              </button>
            </div>

            {/* 4. Bottom Inline Configuration Dock */}
            <div className="grid grid-cols-12 gap-4 pt-3 border-t border-slate-800/80">
              {/* Left (col-span-6): GAME MODE */}
              <div className="col-span-12 md:col-span-6 space-y-2">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Layers className="w-3 h-3 text-amber-400" />
                  <span>GAME MODE</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {/* Mode: Random */}
                  <button
                    onClick={() => {
                      setMode("random");
                      initPuzzle(difficulty, selectedTheme);
                    }}
                    className={`p-2.5 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                      mode === "random"
                        ? "border border-amber-500/70 bg-amber-500/10 text-amber-300 shadow-sm"
                        : "bg-[#161B2B] border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                    }`}
                  >
                    <span className="text-xs font-bold leading-tight">Random</span>
                    <span className="text-[10px] text-slate-500 mt-0.5">Endless</span>
                  </button>

                  {/* Mode: Classic */}
                  <button
                    onClick={() => {
                      setMode("classic");
                      handleSelectClassicGame(selectedLevelId);
                    }}
                    className={`p-2.5 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                      mode === "classic"
                        ? "border border-amber-500/70 bg-amber-500/10 text-amber-300 shadow-sm"
                        : "bg-[#161B2B] border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                    }`}
                  >
                    <span className="text-xs font-bold leading-tight">Classic</span>
                    <span className="text-[10px] text-slate-500 mt-0.5">15 Levels</span>
                  </button>

                  {/* Mode: Custom */}
                  <button
                    onClick={() => {
                      setMode("custom");
                    }}
                    className={`p-2.5 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                      mode === "custom"
                        ? "border border-amber-500/70 bg-amber-500/10 text-amber-300 shadow-sm"
                        : "bg-[#161B2B] border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                    }`}
                  >
                    <span className="text-xs font-bold leading-tight">Custom</span>
                    <span className="text-[10px] text-slate-500 mt-0.5">Solver</span>
                  </button>
                </div>
              </div>

              {/* Right (col-span-6): Contextual Mode Controls */}
              <div className="col-span-12 md:col-span-6 space-y-2">
                {mode === "custom" ? (
                  <div>
                    <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2 flex items-center justify-between">
                      <span>START & TARGET WORDS</span>
                      <button
                        onClick={handlePlayCustom}
                        className="text-amber-400 hover:underline font-bold text-[10px] cursor-pointer"
                      >
                        Load Puzzle →
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <input
                          id="custom-start"
                          type="text"
                          maxLength={4}
                          value={customStart}
                          onChange={(e) => setCustomStart(e.target.value.toUpperCase())}
                          placeholder="START"
                          className="w-full bg-[#181E30] border border-slate-700 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold uppercase text-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <input
                          id="custom-target"
                          type="text"
                          maxLength={4}
                          value={customTarget}
                          onChange={(e) => setCustomTarget(e.target.value.toUpperCase())}
                          placeholder="GOAL"
                          className="w-full bg-[#181E30] border border-slate-700 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold uppercase text-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ) : mode === "classic" ? (
                  <div>
                    <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2 flex items-center justify-between">
                      <span>SELECT LEVEL (1-15)</span>
                      <span className="text-amber-400 text-[10px] font-mono">
                        Level {selectedLevelId}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedLevelId}
                        onChange={(e) => handleSelectClassicGame(Number(e.target.value))}
                        className="w-full bg-[#181E30] border border-slate-700 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none cursor-pointer"
                      >
                        {ALL_CLASSIC_LEVELS.map((lvl) => {
                          const isDone = completedClassicGames[`${lvl.start}_${lvl.target}`];
                          return (
                            <option key={lvl.id} value={lvl.id}>
                              Level {lvl.id}: {lvl.start} → {lvl.target} ({lvl.difficulty}){" "}
                              {isDone ? "✓" : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2 flex items-center justify-between">
                      <span>DIFFICULTY & THEME</span>
                      <button
                        onClick={() => initPuzzle(difficulty, selectedTheme)}
                        className="text-amber-400 hover:underline font-bold text-[10px] cursor-pointer"
                      >
                        New Puzzle ↺
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {/* Difficulty selector */}
                      <select
                        value={difficulty}
                        onChange={(e) => {
                          const diff = e.target.value as "easy" | "medium" | "hard";
                          setDifficulty(diff);
                          initPuzzle(diff, selectedTheme);
                        }}
                        className="bg-[#181E30] border border-slate-700 focus:border-amber-400 rounded-lg px-2 py-1.5 text-xs font-bold text-white focus:outline-none cursor-pointer"
                      >
                        <option value="easy">Easy (3-4 steps)</option>
                        <option value="medium">Medium (5-6 steps)</option>
                        <option value="hard">Hard (7+ steps)</option>
                      </select>

                      {/* Theme selector */}
                      <select
                        value={selectedTheme || "all"}
                        onChange={(e) => {
                          const th = e.target.value === "all" ? null : e.target.value;
                          setSelectedTheme(th);
                          initPuzzle(difficulty, th);
                        }}
                        className="bg-[#181E30] border border-slate-700 focus:border-amber-400 rounded-lg px-2 py-1.5 text-xs font-bold text-white focus:outline-none cursor-pointer"
                      >
                        {THEMES_LIST.map((theme) => (
                          <option key={theme.id} value={theme.id}>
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

        {/* RIGHT COLUMN: HOW IT WORKS & LIVE EXAMPLE */}
        <aside className="col-span-12 lg:col-span-3">
          <div className="bg-[#121624]/90 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 space-y-6 min-h-[560px] shadow-2xl">
            {/* Top Section (HOW IT WORKS) */}
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>HOW IT WORKS</span>
              </div>
              <div className="space-y-3">
                {/* Step 1 */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#1C2237] border border-slate-700 text-xs font-bold text-slate-300 flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Change one letter per move
                  </p>
                </div>

                {/* Step 2 */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#1C2237] border border-slate-700 text-xs font-bold text-slate-300 flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Each intermediate word must be valid
                  </p>
                </div>

                {/* Step 3 */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#1C2237] border border-slate-700 text-xs font-bold text-slate-300 flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Reach the target word in as few moves as possible
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Section (EXAMPLE) */}
            <div className="space-y-3 pt-4 border-t border-slate-800/80">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>EXAMPLE LADDER</span>
                <span className="text-[10px] text-amber-400/80 font-mono">3 steps</span>
              </div>

              {/* 4 vertically stacked word pills connected by tiny vertical line dots */}
              <div className="flex flex-col items-center space-y-1.5 py-1">
                {/* Word 1: COLD */}
                <div className="w-full bg-[#1A2035] border border-slate-800 rounded-xl py-2.5 text-center font-mono text-xs font-bold tracking-widest text-slate-200 shadow-sm">
                  COLD
                </div>
                <div className="w-1 h-3 rounded-full bg-slate-700/80" />

                {/* Word 2: CORD */}
                <div className="w-full bg-[#1A2035] border border-slate-800 rounded-xl py-2.5 text-center font-mono text-xs font-bold tracking-widest text-slate-200 shadow-sm">
                  C<span className="text-amber-400">O</span>RD
                </div>
                <div className="w-1 h-3 rounded-full bg-slate-700/80" />

                {/* Word 3: CARD */}
                <div className="w-full bg-[#1A2035] border border-slate-800 rounded-xl py-2.5 text-center font-mono text-xs font-bold tracking-widest text-slate-200 shadow-sm">
                  C<span className="text-amber-400">A</span>RD
                </div>
                <div className="w-1 h-3 rounded-full bg-slate-700/80" />

                {/* Word 4: WARD */}
                <div className="w-full bg-amber-500/15 border border-amber-500/50 text-amber-400 rounded-xl py-2.5 text-center font-mono text-xs font-bold tracking-widest shadow-[0_0_15px_rgba(245,158,11,0.12)]">
                  <span className="text-amber-300">W</span>ARD
                </div>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* FOOTER */}
      <footer className="w-full border-t border-slate-800/80 py-3 text-center text-xs text-slate-500 bg-[#0B0E17]/80">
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
