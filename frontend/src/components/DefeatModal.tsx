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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-pop">
      <div className="w-full max-w-md rounded-3xl bg-[#0B101E]/95 backdrop-blur-2xl border border-rose-500/40 shadow-[0_20px_70px_rgba(0,0,0,0.9),0_0_40px_rgba(244,63,94,0.15)] p-6 text-center text-slate-100 relative">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mb-3">
          <AlertCircle className="w-8 h-8" />
        </div>

        <h2 className="text-2xl font-black text-white tracking-wide">
          GAME OVER
        </h2>
        <p className="text-xs font-bold text-rose-400 mt-1 uppercase tracking-widest">
          No Moves Remaining
        </p>

        <div className="my-4 p-4 rounded-2xl bg-[#0F172A]/70 border border-white/10 text-left text-xs space-y-2.5 shadow-inner">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-medium">Target Word:</span>
            <span className="font-mono font-black text-amber-400 text-sm px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/30">
              {targetWord}
            </span>
          </div>
          <div>
            <div className="text-slate-400 font-medium mb-1">Your Progress:</div>
            <div className="font-mono text-slate-300 text-xs flex flex-wrap gap-1 items-center">
              {path.map((w, idx) => (
                <React.Fragment key={idx}>
                  <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-200">
                    {w}
                  </span>
                  {idx < path.length - 1 && <span className="text-slate-500">→</span>}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {/* Option to reveal optimal solution */}
        {!showSolution ? (
          <button
            onClick={() => setShowSolution(true)}
            className="w-full mb-4 py-2.5 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-400/40 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Eye className="w-4 h-4 text-amber-400" />
            <span>Show Optimal BFS Solution</span>
          </button>
        ) : (
          <div className="mb-4 p-3.5 rounded-2xl bg-[#0F1629]/90 border border-amber-400/30 text-left animate-pop shadow-md">
            <div className="text-[11px] font-bold text-amber-300 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Optimal Solution ({optimalSolution ? optimalSolution.length - 1 : 0} steps):
            </div>
            <div className="flex flex-wrap gap-1.5 items-center">
              {optimalSolution?.map((w, idx) => (
                <React.Fragment key={`opt-${idx}`}>
                  <span
                    className={`px-2 py-0.5 rounded font-mono font-bold text-xs ${
                      idx === 0
                        ? "bg-sky-500/20 text-sky-200 border border-sky-400/40"
                        : idx === optimalSolution.length - 1
                        ? "bg-amber-500/20 text-amber-200 border border-amber-400/40"
                        : "bg-white/5 border border-white/10 text-slate-200"
                    }`}
                  >
                    {w}
                  </span>
                  {idx < optimalSolution.length - 1 && (
                    <ArrowRight className="w-3 h-3 text-slate-500" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onTryAgain}
            className="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-white/10 transition-all active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-amber-400" />
            <span>Try Again</span>
          </button>

          <button
            onClick={onNewPuzzle}
            className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#D99B38] via-[#E5A93C] to-[#D99B38] hover:brightness-110 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/25 transition-all active:scale-95 cursor-pointer"
          >
            <span>New Puzzle</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
