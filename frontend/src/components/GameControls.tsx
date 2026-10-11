"use client";

import React from "react";
import { Lightbulb, RotateCcw, Eye, Compass, AlertTriangle } from "lucide-react";

interface GameControlsProps {
  movesLeft: number;
  maxMoves: number;
  estimatedSteps: number;
  onOpenHint: () => void;
  onRestartRound: () => void;
  onOpenSolver: () => void;
  isWon: boolean;
  isGameOver: boolean;
}

export const GameControls: React.FC<GameControlsProps> = ({
  movesLeft,
  maxMoves,
  estimatedSteps,
  onOpenHint,
  onRestartRound,
  onOpenSolver,
  isWon,
  isGameOver,
}) => {
  const isLowMoves = movesLeft <= 3 && movesLeft > 0;
  const isLastMove = movesLeft === 1;

  return (
    <div className="w-full max-w-md mx-auto my-3 flex flex-col gap-2.5">
      {/* Moves Indicator & Status Bar */}
      <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-md">
        {/* Moves Left Counter */}
        <div className="flex items-center gap-2.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg transition-all ${
              isLastMove
                ? "bg-rose-600 text-white animate-bounce shadow-lg shadow-rose-600/40"
                : isLowMoves
                ? "bg-amber-600 text-white animate-pulse"
                : "bg-indigo-900/80 text-indigo-300 border border-indigo-700/60"
            }`}
          >
            {movesLeft}
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Moves Left
            </div>
            <div className="text-xs font-semibold text-slate-200">
              Max {maxMoves} moves
            </div>
          </div>
        </div>

        {/* Optimal Benchmark */}
        <div className="text-right">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Optimal Target
          </div>
          <div className="text-xs font-extrabold text-cyan-400">
            ~{estimatedSteps} steps
          </div>
        </div>
      </div>

      {/* Warning banner when low moves */}
      {isLowMoves && !isWon && !isGameOver && (
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold animate-pop ${
            isLastMove
              ? "bg-rose-950/80 border border-rose-500/80 text-rose-200"
              : "bg-amber-950/80 border border-amber-500/80 text-amber-200"
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {isLastMove
              ? "⚠️ Warning: This is your LAST move remaining!"
              : `⚠️ Warning: Only ${movesLeft} moves left! Think carefully.`}
          </span>
        </div>
      )}

      {/* Action Buttons Toolbar */}
      <div className="grid grid-cols-3 gap-2">
        {/* Hint Button */}
        <button
          onClick={onOpenHint}
          disabled={isWon || isGameOver}
          className="py-2.5 px-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-yellow-300 hover:text-yellow-200 border border-yellow-500/30 hover:border-yellow-400/60 font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          <Lightbulb className="w-4 h-4 text-yellow-400" />
          <span>Hint</span>
        </button>

        {/* Restart Round */}
        <button
          onClick={onRestartRound}
          className="py-2.5 px-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/80 font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-sm"
        >
          <RotateCcw className="w-4 h-4 text-slate-400" />
          <span>Restart</span>
        </button>

        {/* Optimal Solution Reveal */}
        <button
          onClick={onOpenSolver}
          className="py-2.5 px-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-indigo-300 hover:text-indigo-200 border border-indigo-500/30 hover:border-indigo-400/60 font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-sm"
        >
          <Eye className="w-4 h-4 text-indigo-400" />
          <span>Solution</span>
        </button>
      </div>
    </div>
  );
};
