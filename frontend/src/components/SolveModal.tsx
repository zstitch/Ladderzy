"use client";

import React from "react";
import { X, Sparkles, ArrowDown, Flag, Target, Compass } from "lucide-react";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-pop">
      <div className="w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl p-6 text-slate-100 relative max-h-[90vh] flex flex-col">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white">Optimal BFS Ladder Path</h3>
            <p className="text-xs text-slate-400">
              Shortest transformation path in the dictionary
            </p>
          </div>
        </div>

        {/* Solver Results */}
        {solverResult && solverResult.solvable ? (
          <div className="flex-1 overflow-y-auto pr-1 space-y-3">
            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400">Total Steps Required:</span>
              <span className="font-mono font-black text-emerald-400 text-sm">
                {solverResult.steps} steps
              </span>
            </div>

            {/* Vertical Ladder Steps */}
            <div className="flex flex-col items-center gap-1.5 py-2">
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
                      className={`w-full max-w-xs p-2.5 rounded-xl border flex items-center justify-between font-mono font-bold transition-all ${
                        isStart
                          ? "bg-cyan-950/70 border-cyan-500/60 text-cyan-200"
                          : isTarget
                          ? "bg-amber-950/70 border-amber-500/60 text-amber-200"
                          : "bg-slate-800/90 border-slate-700 text-white"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold text-slate-400 w-8">
                          {isStart ? "START" : isTarget ? "GOAL" : `#${idx}`}
                        </span>
                        <div className="flex gap-1">
                          {word.split("").map((ch, charI) => (
                            <span
                              key={charI}
                              className={`w-6 h-7 rounded flex items-center justify-center font-black text-sm ${
                                charI === diffIdx
                                  ? "bg-amber-500 text-slate-950 shadow-sm"
                                  : "bg-slate-900 text-slate-200"
                              }`}
                            >
                              {ch}
                            </span>
                          ))}
                        </div>
                      </div>

                      {diffIdx !== -1 && prevWord && (
                        <span className="text-[11px] text-slate-400">
                          {prevWord[diffIdx]} ➔ <span className="text-amber-400 font-bold">{word[diffIdx]}</span>
                        </span>
                      )}
                    </div>

                    {idx < solverResult.path.length - 1 && (
                      <ArrowDown className="w-3.5 h-3.5 text-slate-600 my-0.5" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-rose-950/30 border border-rose-500/30 text-center">
            <p className="text-sm font-semibold text-rose-300">
              {solverResult?.message || "No valid path found between these words."}
            </p>
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="py-2 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
