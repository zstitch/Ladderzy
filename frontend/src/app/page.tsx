"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { ArrowLeft, Volume2, VolumeX, HelpCircle, BarChart3 } from "lucide-react";
import { Header } from "@/components/Header";
import { WordLadder } from "@/components/WordLadder";
import { Keyboard } from "@/components/Keyboard";
import { ModeSelector } from "@/components/ModeSelector";
import { LobbyScreen } from "@/components/LobbyScreen";
import { GameControls } from "@/components/GameControls";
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
  findShortestPathBFS,
  isValidWord,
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

export default function Home() {
  // Screen Stage State: "lobby" for mode/puzzle selection, "game" for focused play arena
  const [currentScreen, setCurrentScreen] = useState<"lobby" | "game">("lobby");

  // Mode & Configuration State
  const [mode, setMode] = useState<"random" | "classic" | "custom">("random");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null);

  // Puzzle State
  const [startWord, setStartWord] = useState<string>("COLD");
  const [targetWord, setTargetWord] = useState<string>("WARM");
  const [estimatedSteps, setEstimatedSteps] = useState<number>(4);
  const [path, setPath] = useState<string[]>(["COLD"]);
  const [movesLeft, setMovesLeft] = useState<number>(MAX_MOVES);

  // Active Input State
  const [currentInput, setCurrentInput] = useState<string[]>(["", "", "", ""]);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shakeInput, setShakeInput] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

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
        // LocalStorage access fallback
      }
    }
  }, []);

  // Save stats when updated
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
    setPath([startWord]);
    setMovesLeft(MAX_MOVES);
    setCurrentInput(["", "", "", ""]);
    setFocusedIndex(0);
    setErrorMessage(null);
    setIsWon(false);
    setIsGameOver(false);
  };

  // Trigger error shake animation
  const triggerError = (msg: string) => {
    sounds.playInvalidMove();
    setErrorMessage(msg);
    setShakeInput(true);
    setTimeout(() => setShakeInput(false), 450);
  };

  // Handle typing inside letter input boxes
  const handleInputChange = (index: number, char: string) => {
    sounds.playKeystroke();
    setErrorMessage(null);
    const nextInput = [...currentInput];
    nextInput[index] = char;
    setCurrentInput(nextInput);

    if (char && index < 3) {
      setFocusedIndex(index + 1);
    }
  };

  // Keyboard navigation & Enter key submit
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      if (!currentInput[index] && index > 0) {
        setFocusedIndex(index - 1);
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
    } else if (e.key === "ArrowRight" && index < 3) {
      setFocusedIndex(index + 1);
    } else if (e.key === "Enter") {
      handleSubmitMove();
    }
  };

  // Handle submitting a move
  const handleSubmitMove = async () => {
    if (isWon || isGameOver) return;

    const fullWord = currentInput.join("").trim();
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

    // Check Victory
    if (newWord.toUpperCase() === targetWord.toUpperCase()) {
      setIsWon(true);
      sounds.playVictory();
      const movesUsed = newPath.length - 1;
      const isOptimal = movesUsed <= estimatedSteps;
      updateStats(true, isOptimal);

      // If classic game, record completion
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

  // Virtual keyboard typing handlers
  const handleVirtualChar = (char: string) => {
    handleInputChange(focusedIndex, char);
  };

  const handleVirtualBackspace = () => {
    if (!currentInput[focusedIndex] && focusedIndex > 0) {
      setFocusedIndex(focusedIndex - 1);
      const nextInput = [...currentInput];
      nextInput[focusedIndex - 1] = "";
      setCurrentInput(nextInput);
    } else {
      const nextInput = [...currentInput];
      nextInput[focusedIndex] = "";
      setCurrentInput(nextInput);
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
    }
  };

  // Open Optimal Solver
  const handleOpenSolver = async () => {
    const result = await apiSolvePuzzle(startWord, targetWord);
    setSolverResult(result);
    setIsSolveOpen(true);
  };

  // Select a classic game from level browser
  const handleSelectClassicGame = (
    start: string,
    target: string,
    diff: "easy" | "medium" | "hard"
  ) => {
    const optPath = findShortestPathBFS(start, target);
    setStartWord(start);
    setTargetWord(target);
    setEstimatedSteps(optPath ? optPath.length - 1 : 4);
    setDifficulty(diff);
    setPath([start]);
    setMovesLeft(MAX_MOVES);
    setCurrentInput(["", "", "", ""]);
    setFocusedIndex(0);
    setErrorMessage(null);
    setIsWon(false);
    setIsGameOver(false);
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
    setCurrentScreen("game");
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
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col justify-between selection:bg-cyan-500 selection:text-white">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-b from-indigo-600/15 via-cyan-600/10 to-transparent blur-3xl rounded-full" />
        <div className="absolute bottom-10 -left-20 w-80 h-80 bg-cyan-600/10 blur-3xl rounded-full" />
        <div className="absolute bottom-10 -right-20 w-80 h-80 bg-amber-600/10 blur-3xl rounded-full" />
      </div>

      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 pb-12">
        {currentScreen === "lobby" ? (
          <LobbyScreen
            mode={mode}
            onSelectMode={setMode}
            difficulty={difficulty}
            onSelectDifficulty={(diff) => {
              setDifficulty(diff);
              if (mode === "random") initPuzzle(diff, selectedTheme);
            }}
            selectedTheme={selectedTheme}
            onSelectTheme={(theme) => {
              setSelectedTheme(theme);
              if (mode === "random") initPuzzle(difficulty, theme);
            }}
            completedClassicGames={completedClassicGames}
            onSelectClassicGame={handleSelectClassicGame}
            customStart={customStart}
            customTarget={customTarget}
            onCustomStartChange={setCustomStart}
            onCustomTargetChange={setCustomTarget}
            onSolveCustom={handleSolveCustom}
            stats={stats}
            onOpenRules={() => setIsRulesOpen(true)}
            onOpenStats={() => setIsStatsOpen(true)}
            startWordPreview={startWord}
            targetWordPreview={targetWord}
            estimatedStepsPreview={estimatedSteps}
            onStartGame={() => setCurrentScreen("game")}
            backendConnected={backendConnected}
            engineType={engineType}
          />
        ) : (
          <div className="w-full flex flex-col items-center animate-pop">
            {/* Focused Game Arena Header Bar */}
            <div className="w-full max-w-2xl flex items-center justify-between mb-4 pt-4 px-1">
              <button
                onClick={() => setCurrentScreen("lobby")}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-all text-xs font-bold shadow-md cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Menu / Modes</span>
              </button>

              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-xs font-bold text-slate-300 flex items-center gap-2 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  <span className="capitalize">{mode} Mode</span>
                  <span className="text-slate-600">•</span>
                  <span className="font-mono text-cyan-400 font-black">{startWord} → {targetWord}</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    sounds.enabled = next;
                  }}
                  className="p-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
                  title={soundEnabled ? "Mute Sound" : "Enable Sound"}
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4 text-cyan-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                </button>
                <button
                  onClick={() => setIsRulesOpen(true)}
                  className="p-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
                  title="Game Rules"
                >
                  <HelpCircle className="w-4 h-4 text-indigo-400" />
                </button>
                <button
                  onClick={() => setIsStatsOpen(true)}
                  className="p-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
                  title="Statistics"
                >
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                </button>
              </div>
            </div>

            {/* Controls Bar */}
            <GameControls
              movesLeft={movesLeft}
              maxMoves={MAX_MOVES}
              estimatedSteps={estimatedSteps}
              onOpenHint={handleOpenHint}
              onRestartRound={handleRestartRound}
              onOpenSolver={handleOpenSolver}
              isWon={isWon}
              isGameOver={isGameOver}
            />

            {/* Central Word Ladder */}
            <WordLadder
              startWord={startWord}
              targetWord={targetWord}
              path={path}
              currentInput={currentInput}
              inputRef={inputRef}
              focusedIndex={focusedIndex}
              onInputChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocusBox={setFocusedIndex}
              onSubmit={handleSubmitMove}
              errorMessage={errorMessage}
              shakeInput={shakeInput}
              maxMoves={MAX_MOVES}
              movesLeft={movesLeft}
              isWon={isWon}
              isGameOver={isGameOver}
            />

            {/* Virtual On-Screen Keyboard */}
            <Keyboard
              onCharClick={handleVirtualChar}
              onBackspace={handleVirtualBackspace}
              onEnter={handleSubmitMove}
              disabled={isWon || isGameOver}
            />

            {/* Bottom Quick Return to Lobby Link */}
            <div className="mt-4 mb-2">
              <button
                onClick={() => setCurrentScreen("lobby")}
                className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1.5 transition-colors font-medium cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Mode Selection</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="w-full text-center py-4 border-t border-slate-900 text-xs text-slate-500 relative z-10">
        <p>Word Ladder Game • Built with Next.js & Tailwind CSS • BFS Optimal Solver Engine</p>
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
