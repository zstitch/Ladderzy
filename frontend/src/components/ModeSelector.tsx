"use client";

import React from "react";
import { Sparkles, Trophy, Shuffle, Compass, CheckCircle2, ChevronRight, Play } from "lucide-react";
import { THEMES_LIST, PREDEFINED_GAMES } from "@/lib/gameEngine";

interface ModeSelectorProps {
  currentMode: "random" | "classic" | "custom";
  onSelectMode: (mode: "random" | "classic" | "custom") => void;
  difficulty: "easy" | "medium" | "hard";
  onSelectDifficulty: (diff: "easy" | "medium" | "hard") => void;
  selectedTheme: string | null;
  onSelectTheme: (themeId: string | null) => void;
  onNewRandomPuzzle: () => void;
  onSelectClassicGame: (start: string, target: string, diff: "easy" | "medium" | "hard", index: number) => void;
  completedClassicGames: Record<string, boolean>;
  customStart: string;
  customTarget: string;
  onCustomStartChange: (val: string) => void;
  onCustomTargetChange: (val: string) => void;
  onPlayCustom: () => void;
  onSolveCustom: () => void;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  currentMode,
  onSelectMode,
  difficulty,
  onSelectDifficulty,
  selectedTheme,
  onSelectTheme,
  onNewRandomPuzzle,
  onSelectClassicGame,
  completedClassicGames,
  customStart,
  customTarget,
  onCustomStartChange,
  onCustomTargetChange,
  onPlayCustom,
  onSolveCustom,
}) => {
  return (
    <div className="w-full max-w-2xl mx-auto glass-panel rounded-2xl p-3.5 sm:p-5 mb-5 shadow-2xl">
      {/* Primary Mode Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950/70 rounded-xl mb-4 border border-slate-800">
        <button
          onClick={() => onSelectMode("random")}
          className={`py-2 px-2.5 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${
            currentMode === "random"
              ? "bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-md shadow-indigo-600/30"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>Random</span>
        </button>

        <button
          onClick={() => onSelectMode("classic")}
          className={`py-2 px-2.5 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${
            currentMode === "classic"
              ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-purple-600/30"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>Classic</span>
        </button>

        <button
          onClick={() => onSelectMode("custom")}
          className={`py-2 px-2.5 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${
            currentMode === "custom"
              ? "bg-gradient-to-r from-amber-600 to-rose-600 text-white shadow-md shadow-amber-600/30"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Custom & Solver</span>
        </button>
      </div>

      {/* RANDOM MODE CONTROLS */}
      {currentMode === "random" && (
        <div className="space-y-3.5 animate-pop">
          {/* Difficulty Selection */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Difficulty
            </span>
            <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
              {(["easy", "medium", "hard"] as const).map((diff) => {
                const isSel = difficulty === diff;
                const labels = {
                  easy: "Easy (3-4)",
                  medium: "Medium (4-6)",
                  hard: "Hard (6-8)",
                };
                const colors = {
                  easy: "from-emerald-600 to-teal-700 text-emerald-100",
                  medium: "from-amber-600 to-orange-700 text-amber-100",
                  hard: "from-rose-600 to-pink-700 text-rose-100",
                };

                return (
                  <button
                    key={diff}
                    onClick={() => onSelectDifficulty(diff)}
                    className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all ${
                      isSel
                        ? `bg-gradient-to-r ${colors[diff]} shadow-sm scale-102`
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    }`}
                  >
                    {labels[diff]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Theme (Optional)
              </span>
              <span className="text-[11px] text-slate-400">
                Word pool preference
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {THEMES_LIST.map((theme) => {
                const isSelected =
                  (theme.id === "all" && !selectedTheme) ||
                  selectedTheme === theme.id;

                return (
                  <button
                    key={theme.id}
                    onClick={() =>
                      onSelectTheme(theme.id === "all" ? null : theme.id)
                    }
                    className={`p-2 rounded-xl border text-center transition-all ${
                      isSelected
                        ? "bg-cyan-950/60 border-cyan-400/80 text-cyan-200 shadow-md shadow-cyan-500/20 scale-105"
                        : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                    }`}
                  >
                    <div className="text-base sm:text-lg mb-0.5">{theme.icon}</div>
                    <div className="text-[11px] font-bold truncate">
                      {theme.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* New Puzzle Button */}
          <div className="pt-2">
            <button
              onClick={onNewRandomPuzzle}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-600 hover:from-cyan-400 hover:to-sky-500 text-white font-black text-sm shadow-lg shadow-cyan-500/20 transition-all hover:scale-[1.01] active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-yellow-300" />
              <span>Generate New Puzzle</span>
            </button>
          </div>
        </div>
      )}

      {/* CLASSIC MODE PUZZLE LIST */}
      {currentMode === "classic" && (
        <div className="space-y-3 animate-pop">
          {/* Difficulty selector for Classic */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Classic Level Packs
            </span>
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              {(["easy", "medium", "hard"] as const).map((diff) => (
                <button
                  key={diff}
                  onClick={() => onSelectDifficulty(diff)}
                  className={`py-1 px-3 rounded-lg text-xs font-bold capitalize transition-all ${
                    difficulty === diff
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          {/* Puzzle Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto p-1 pr-1.5">
            {PREDEFINED_GAMES[difficulty].map(([start, target], idx) => {
              const gameKey = `${start.toUpperCase()}_${target.toUpperCase()}`;
              const isCompleted = !!completedClassicGames[gameKey];

              return (
                <button
                  key={`game-${idx}`}
                  onClick={() =>
                    onSelectClassicGame(start.toUpperCase(), target.toUpperCase(), difficulty, idx)
                  }
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-indigo-500/60 text-left transition-all group"
                >
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 mb-0.5">
                      LEVEL #{idx + 1}
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-1">
                      <span>{start.toUpperCase()}</span>
                      <ChevronRight className="w-3 h-3 text-slate-500 group-hover:text-cyan-400" />
                      <span className="text-amber-400">{target.toUpperCase()}</span>
                    </div>
                  </div>
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-slate-600 group-hover:text-indigo-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* CUSTOM & SOLVER MODE */}
      {currentMode === "custom" && (
        <div className="space-y-3.5 animate-pop">
          <div className="text-xs text-slate-400">
            Enter any two 4-letter English words to play your own custom ladder or let the BFS algorithm find the optimal shortest transformation path!
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-cyan-400 mb-1">
                Start Word
              </label>
              <input
                type="text"
                maxLength={4}
                value={customStart}
                onChange={(e) =>
                  onCustomStartChange(
                    e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase()
                  )
                }
                placeholder="COLD"
                className="w-full py-2 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-black text-center text-lg uppercase tracking-widest focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/30 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-amber-400 mb-1">
                Target Word
              </label>
              <input
                type="text"
                maxLength={4}
                value={customTarget}
                onChange={(e) =>
                  onCustomTargetChange(
                    e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase()
                  )
                }
                placeholder="WARM"
                className="w-full py-2 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-black text-center text-lg uppercase tracking-widest focus:border-amber-400 focus:ring-2 focus:ring-amber-500/30 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={onPlayCustom}
              disabled={customStart.length !== 4 || customTarget.length !== 4}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Play This Ladder</span>
            </button>

            <button
              onClick={onSolveCustom}
              disabled={customStart.length !== 4 || customTarget.length !== 4}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
              <span>Solve with BFS</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
