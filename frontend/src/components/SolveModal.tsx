"use client";

import React from "react";
import { X, ArrowDown, Compass } from "lucide-react";
import { SolverResult } from "@/lib/gameEngine";

interface SolveModalProps {
  isOpen: boolean;
  onClose: () => void;
  startWord: string;
  targetWord: string;
  solverResult: SolverResult | null;
}

export const SolveModal: React.FC<SolveModalProps> = ({
  isOpen,
  onClose,
  startWord,
  targetWord,
  solverResult,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-pop">
      <div className="w-full max-w-lg rounded-3xl bg-[#0B101E]/95 backdrop-blur-2xl border border-amber-400/35 shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_35px_rgba(245,158,11,0.12)] p-6 text-slate-100 relative max-h-[90vh] flex flex-col">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
          aria-label="Close Solver"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-400/30 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-black text-white tracking-wide">Optimal BFS Ladder Path</h3>
              <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-400">
                SOLVER
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Shortest transformation path in the dictionary
            </p>
          </div>
        </div>

        {/* Solver Results */}
        {solverResult && solverResult.solvable ? (
          <div className="flex-1 overflow-y-auto pr-1 space-y-3">
            <div className="p-3.5 rounded-2xl bg-[#0F1629]/80 border border-amber-400/30 flex items-center justify-between text-xs shadow-inner">
              <span className="text-slate-300 font-medium">Total Steps Required:</span>
              <span className="font-mono font-black text-amber-400 text-sm">
                {solverResult.steps} steps optimal
              </span>
            </div>

            {/* Vertical Ladder Steps */}
            <div className="flex flex-col items-center gap-2 py-2">
              {solverResult.path.map((word, idx) => {
                const isStart = idx === 0;
                const isTarget = idx === solverResult.path.length - 1;
                const prevWord = idx > 0 ? solverResult.path[idx - 1] : null;

                let diffIdx = -1;
                if (prevWord) {
                  for (let i = 0; i < 4; i++) {
                    if (prevWord[i] !== word[i]) {
                      diffIdx = i;
                      break;
                    }
                  }
                }

                return (
                  <React.Fragment key={`solve-step-${idx}`}>
                    <div
                      className={`w-full max-w-sm p-3 rounded-2xl border flex items-center justify-between font-mono font-bold transition-all shadow-md ${
                        isStart
                          ? "bg-sky-500/15 border-sky-400/50 text-sky-200"
                          : isTarget
                          ? "bg-amber-500/15 border-amber-400/50 text-amber-200"
                          : "bg-[#161F33]/80 border-white/10 text-white"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded ${
                            isStart
                              ? "bg-sky-400/20 text-sky-300 border border-sky-400/40"
                              : isTarget
                              ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                              : "bg-white/5 text-slate-400"
                          }`}
                        >
                          {isStart ? "START" : isTarget ? "GOAL" : `STEP ${idx}`}
                        </span>
                        <div className="flex gap-1.5">
                          {word.split("").map((ch, charI) => (
                            <span
                              key={charI}
                              className={`w-7 h-8 rounded-lg flex items-center justify-center font-black text-sm ${
                                charI === diffIdx
                                  ? "bg-amber-400 text-slate-950 shadow-[0_0_8px_rgba(245,158,11,0.4)]"
                                  : "bg-black/40 text-slate-200 border border-white/5"
                              }`}
                            >
                              {ch}
                            </span>
                          ))}
                        </div>
                      </div>

                      {diffIdx !== -1 && prevWord && (
                        <span className="text-xs text-slate-400">
                          {prevWord[diffIdx]} ➔ <span className="text-amber-400 font-bold">{word[diffIdx]}</span>
                        </span>
                      )}
                    </div>

                    {idx < solverResult.path.length - 1 && (
                      <ArrowDown className="w-3.5 h-3.5 text-amber-400/60 my-0.5" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center">
            <p className="text-sm font-semibold text-rose-300">
              {solverResult?.message || "No valid path found between these words."}
            </p>
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-[#D99B38] via-[#E5A93C] to-[#D99B38] hover:brightness-110 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 cursor-pointer transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
