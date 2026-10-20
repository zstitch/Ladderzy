"use client";

import React from "react";
import {
  Shuffle,
  Trophy,
  Compass,
  Play,
  Flame,
  HelpCircle,
  BarChart3,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Lock,
  Layers,
  Wand2,
} from "lucide-react";
import { THEMES_LIST, PREDEFINED_GAMES } from "@/lib/gameEngine";
import { UserStats } from "./StatsModal";

interface LobbyScreenProps {
  mode: "random" | "classic" | "custom";
  onSelectMode: (mode: "random" | "classic" | "custom") => void;
  difficulty: "easy" | "medium" | "hard";
  onSelectDifficulty: (diff: "easy" | "medium" | "hard") => void;
  selectedTheme: string | null;
  onSelectTheme: (themeId: string | null) => void;
  completedClassicGames: Record<string, boolean>;
  onSelectClassicGame: (start: string, target: string, diff: "easy" | "medium" | "hard", index: number) => void;
  customStart: string;
  customTarget: string;
  onCustomStartChange: (val: string) => void;
  onCustomTargetChange: (val: string) => void;
  onSolveCustom: () => void;
  stats: UserStats;
  onOpenRules: () => void;
  onOpenStats: () => void;
  startWordPreview: string;
  targetWordPreview: string;
  estimatedStepsPreview: number;
  onStartGame: () => void;
  backendConnected: boolean;
  engineType: "python" | "typescript";
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  mode,
  onSelectMode,
  difficulty,
  onSelectDifficulty,
  selectedTheme,
  onSelectTheme,
  completedClassicGames,
  onSelectClassicGame,
  customStart,
  customTarget,
  onCustomStartChange,
  onCustomTargetChange,
  onSolveCustom,
  stats,
  onOpenRules,
  onOpenStats,
  startWordPreview,
  targetWordPreview,
  estimatedStepsPreview,
  onStartGame,
  backendConnected,
  engineType,
}) => {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 sm:py-10 animate-pop">
      {/* Top Bar with Brand & Quick Actions */}
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-purple-600 p-0.5 shadow-lg shadow-cyan-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center font-black text-cyan-400 text-lg">
              W
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                WORD <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400">LADDER</span>
              </h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                PRO
              </span>
            </div>
            <p className="text-xs text-slate-400">Step by step BFS puzzle challenge</p>
          </div>
        </div>

        {/* Quick Stat Chips & Modals */}
        <div className="flex items-center gap-2 sm:gap-3">
          {stats.currentStreak > 0 && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold">
              <Flame className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>{stats.currentStreak} Streak</span>
            </div>
          )}

          <button
            onClick={onOpenStats}
            title="View Statistics"
            className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-all text-xs font-semibold flex items-center gap-1.5"
          >
            <BarChart3 className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">Stats</span>
          </button>

          <button
            onClick={onOpenRules}
            title="How to Play"
            className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-all text-xs font-semibold flex items-center gap-1.5"
          >
            <HelpCircle className="w-4 h-4 text-indigo-400" />
            <span className="hidden sm:inline">Rules</span>
          </button>
        </div>
      </div>

      {/* Main Mode Selection Cards */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
            Step 1: Choose Game Mode
          </span>
          <span className="text-xs text-slate-500">Pick a format to begin</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Card 1: Random Adventure */}
          <div
            onClick={() => onSelectMode("random")}
            className={`cursor-pointer rounded-2xl p-4 transition-all duration-200 border text-left relative overflow-hidden ${
              mode === "random"
                ? "bg-slate-900/90 border-cyan-500/60 neon-glow-cyan"
                : "bg-slate-900/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  mode === "random"
                    ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                <Shuffle className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                Endless
              </span>
            </div>
            <h3 className="text-sm font-bold text-white mb-1">Random Puzzle</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-3">
              Infinite solvable puzzles generated with BFS graph pathfinding.
            </p>
            <div className="text-[11px] font-semibold text-cyan-400 flex items-center gap-1">
              <span>Dynamic word pairs</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          {/* Card 2: Classic Challenges */}
          <div
            onClick={() => onSelectMode("classic")}
            className={`cursor-pointer rounded-2xl p-4 transition-all duration-200 border text-left relative overflow-hidden ${
              mode === "classic"
                ? "bg-slate-900/90 border-purple-500/60 neon-glow-purple"
                : "bg-slate-900/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  mode === "classic"
                    ? "bg-purple-500 text-slate-950 shadow-md shadow-purple-500/30"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                <Trophy className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
                15 Levels
              </span>
            </div>
            <h3 className="text-sm font-bold text-white mb-1">Classic Levels</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-3">
              Hand-curated classic challenges ranging from easy warm-ups to hard.
            </p>
            <div className="text-[11px] font-semibold text-purple-400 flex items-center gap-1">
              <span>Curated ladders</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          {/* Card 3: Custom Sandbox */}
          <div
            onClick={() => onSelectMode("custom")}
            className={`cursor-pointer rounded-2xl p-4 transition-all duration-200 border text-left relative overflow-hidden ${
              mode === "custom"
                ? "bg-slate-900/90 border-amber-500/60 neon-glow-amber"
                : "bg-slate-900/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  mode === "custom"
                    ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                <Compass className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                Sandbox
              </span>
            </div>
            <h3 className="text-sm font-bold text-white mb-1">Custom & Solver</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-3">
              Type any two 4-letter words to play or let AI reveal the shortest path.
            </p>
            <div className="text-[11px] font-semibold text-amber-400 flex items-center gap-1">
              <span>Full control & AI solver</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </div>
      </div>

      {/* Step 2: Configure Selected Mode */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6 mb-8 border border-slate-800">
        <span className="text-xs font-bold tracking-wider text-slate-400 uppercase block mb-4">
          Step 2: Puzzle Settings
        </span>

        {/* RANDOM MODE CONFIG */}
        {mode === "random" && (
          <div className="space-y-6">
            {/* Difficulty */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-2.5">
                Select Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  { id: "easy", name: "Easy", steps: "3–4 steps", color: "from-emerald-500/20 to-teal-500/10 border-emerald-500/40 text-emerald-300" },
                  { id: "medium", name: "Medium", steps: "4–6 steps", color: "from-cyan-500/20 to-blue-500/10 border-cyan-500/40 text-cyan-300" },
                  { id: "hard", name: "Hard", steps: "6–8 steps", color: "from-rose-500/20 to-purple-500/10 border-rose-500/40 text-rose-300" },
                ].map((d) => (
                  <button
                    key={d.id}
                    onClick={() => onSelectDifficulty(d.id as any)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      difficulty === d.id
                        ? `bg-gradient-to-br ${d.color} shadow-lg ring-1 ring-cyan-400/50`
                        : "bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <div className="text-xs font-bold text-white mb-0.5">{d.name}</div>
                    <div className="text-[11px] opacity-75">{d.steps}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Themes */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-2.5">
                Vocabulary Theme (Optional)
              </label>
              <div className="flex flex-wrap gap-2">
                {THEMES_LIST.map((theme) => {
                  const isSelected =
                    theme.id === "all" ? selectedTheme === null : selectedTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      onClick={() => onSelectTheme(theme.id === "all" ? null : theme.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-all ${
                        isSelected
                          ? "bg-indigo-600/30 border-indigo-400/60 text-indigo-200 shadow-md shadow-indigo-600/20"
                          : "bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-300"
                      }`}
                    >
                      <span>{theme.icon}</span>
                      <span>{theme.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* CLASSIC MODE CONFIG */}
        {mode === "classic" && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-semibold text-slate-300">
                Select a Challenge Level
              </label>
              {/* Difficulty Tabs */}
              <div className="flex gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[11px]">
                {(["easy", "medium", "hard"] as const).map((diff) => (
                  <button
                    key={diff}
                    onClick={() => onSelectDifficulty(diff)}
                    className={`px-2.5 py-1 rounded-md font-semibold capitalize transition-all ${
                      difficulty === diff
                        ? "bg-purple-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
              {PREDEFINED_GAMES[difficulty].map(([start, target], idx) => {
                const gameKey = `${start}-${target}`;
                const isCompleted = completedClassicGames[gameKey];
                const isSelected = startWordPreview === start && targetWordPreview === target;

                return (
                  <button
                    key={idx}
                    onClick={() => onSelectClassicGame(start, target, difficulty, idx)}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                      isSelected
                        ? "bg-purple-600/20 border-purple-400 text-white ring-1 ring-purple-400"
                        : "bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300"
                    }`}
                  >
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase mb-0.5">
                        Level {idx + 1}
                      </div>
                      <div className="font-mono font-bold tracking-wider text-xs">
                        {start} → {target}
                      </div>
                    </div>
                    {isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <div className="w-2 h-2 rounded-full bg-slate-700" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* CUSTOM MODE CONFIG */}
        {mode === "custom" && (
          <div className="space-y-4">
            <p className="text-xs text-slate-400">
              Type any valid 4-letter English words for your custom ladder challenge:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  Start Word
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={customStart}
                  onChange={(e) => onCustomStartChange(e.target.value.toUpperCase())}
                  placeholder="e.g. LEAD"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 font-mono text-center text-lg font-bold text-white tracking-widest focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  Target Word
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={customTarget}
                  onChange={(e) => onCustomTargetChange(e.target.value.toUpperCase())}
                  placeholder="e.g. GOLD"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 font-mono text-center text-lg font-bold text-white tracking-widest focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={onSolveCustom}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-amber-300 flex items-center gap-1.5 transition-all"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Calculate Shortest Path with AI</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Step 3: Enter Arena CTA */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800 shadow-2xl">
        <div className="flex items-center gap-4 text-center sm:text-left">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400 mb-0.5">Selected Puzzle:</div>
            <div className="flex items-center gap-2 font-mono text-base sm:text-lg font-black text-white tracking-widest">
              <span className="text-cyan-400">{startWordPreview}</span>
              <span className="text-slate-500">→</span>
              <span className="text-emerald-400">{targetWordPreview}</span>
              <span className="text-xs font-sans text-slate-400 font-normal ml-2">
                (~{estimatedStepsPreview} steps optimal)
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={onStartGame}
          className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 hover:from-cyan-400 hover:via-indigo-500 hover:to-purple-500 text-white font-black text-sm tracking-wide uppercase flex items-center justify-center gap-2.5 shadow-xl shadow-indigo-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <Play className="w-4 h-4 fill-white" />
          <span>Enter Game Arena</span>
        </button>
      </div>

      {/* Engine Status Tag */}
      <div className="mt-8 text-center">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/60 border border-slate-800/80 text-[11px] text-slate-400">
          <span
            className={`w-2 h-2 rounded-full ${
              backendConnected ? "bg-emerald-400" : "bg-cyan-400 animate-pulse"
            }`}
          />
          <span>Solver Engine: {backendConnected ? "FastAPI Python BFS (Port 8000)" : "TypeScript Client-Side BFS"}</span>
        </span>
      </div>
    </div>
  );
};
