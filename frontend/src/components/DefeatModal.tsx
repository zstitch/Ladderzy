"use client";

import React, { useState } from "react";
import { AlertCircle, RotateCcw, Sparkles, ArrowRight, Eye } from "lucide-react";
import { findShortestPathBFS } from "@/lib/gameEngine";

interface DefeatModalProps {
  isOpen: boolean;
  startWord: string;
  targetWord: string;
  path: string[];
  onTryAgain: () => void;
  onNewPuzzle: () => void;
}

export const DefeatModal: React.FC<DefeatModalProps> = ({
  isOpen,
  startWord,
  targetWord,
  path,
  onTryAgain,
  onNewPuzzle,
}) => {
  const [showSolution, setShowSolution] = useState(false);

  if (!isOpen) return null;

  const optimalSolution = findShortestPathBFS(startWord, targetWord);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-pop">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border-2 border-rose-500/50 shadow-2xl p-6 text-center text-slate-100">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center mb-3">
          <AlertCircle className="w-8 h-8" />
        </div>

        <h2 className="text-2xl font-black text-white tracking-tight">
          GAME OVER
        </h2>
        <p className="text-xs font-semibold text-rose-400 mt-1 uppercase tracking-wider">
          No Moves Remaining
        </p>

        <div className="my-4 p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-left text-xs space-y-2">
          <div>
            <span className="text-slate-400">Target Word: </span>
            <span className="font-mono font-extrabold text-amber-400 text-sm">
              {targetWord}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Your Progress: </span>
            <span className="font-mono text-slate-300">
              {path.join(" ➔ ")}
            </span>
          </div>
        </div>

        {/* Option to reveal optimal solution */}
        {!showSolution ? (
          <button
            onClick={() => setShowSolution(true)}
            className="w-full mb-4 py-2 px-3 rounded-xl bg-indigo-950/70 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-500/40 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Show Optimal BFS Solution</span>
          </button>
        ) : (
          <div className="mb-4 p-3 rounded-xl bg-slate-950 border border-indigo-500/50 text-left animate-pop">
            <div className="text-[11px] font-bold text-indigo-400 mb-1.5 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-yellow-300" /> Optimal Solution ({optimalSolution ? optimalSolution.length - 1 : 0} steps):
            </div>
            <div className="flex flex-wrap gap-1 items-center">
              {optimalSolution?.map((w, idx) => (
                <React.Fragment key={`opt-${idx}`}>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono font-bold text-xs">
                    {w}
                  </span>
                  {idx < optimalSolution.length - 1 && (
                    <ArrowRight className="w-3 h-3 text-slate-600" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={onTryAgain}
            className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition-all active:scale-95"
          >
            <RotateCcw className="w-4 h-4 text-slate-400" />
            <span>Try Again</span>
          </button>

          <button
            onClick={onNewPuzzle}
            className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/25 transition-all active:scale-95"
          >
            <span>New Puzzle</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
