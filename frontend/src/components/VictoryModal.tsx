"use client";

import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { Trophy, Star, Sparkles, ArrowRight, Share2, Check, RefreshCw } from "lucide-react";

interface VictoryModalProps {
  isOpen: boolean;
  path: string[];
  estimatedSteps: number;
  onNextPuzzle: () => void;
  onPlayAgain: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  isOpen,
  path,
  estimatedSteps,
  onNextPuzzle,
  onPlayAgain,
}) => {
  const [copied, setCopied] = useState(false);

  const movesUsed = path.length - 1;
  const isOptimal = movesUsed <= estimatedSteps;
  const isGreat = movesUsed <= estimatedSteps + 2;

  const starsCount = isOptimal ? 3 : isGreat ? 2 : 1;

  useEffect(() => {
    if (isOpen) {
      // Launch celebratory confetti bursts
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#06b6d4", "#6366f1", "#f59e0b", "#10b981"],
      });
      const timer = setTimeout(() => {
        confetti({
          particleCount: 50,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
        });
        confetti({
          particleCount: 50,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
        });
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleShare = () => {
    const text = `🎉 Word Ladder Solved!\n` +
      `Ladder: ${path[0]} ➔ ${path[path.length - 1]}\n` +
      `Moves: ${movesUsed} (Optimal: ~${estimatedSteps})\n` +
      `Rating: ${"⭐".repeat(starsCount)}\n` +
      `Path: ${path.join(" ➔ ")}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-pop">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border-2 border-emerald-500/50 shadow-2xl p-6 text-center text-slate-100 relative">
        {/* Trophy Icon */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30 mb-3 animate-bounce">
          <Trophy className="w-9 h-9 text-slate-950" />
        </div>

        <h2 className="text-2xl font-black text-white tracking-tight">
          CONGRATULATIONS!
        </h2>
        <p className="text-sm font-semibold text-emerald-400 mt-0.5">
          You conquered the Word Ladder!
        </p>

        {/* Star Rating */}
        <div className="flex items-center justify-center gap-1.5 my-3">
          {[1, 2, 3].map((star) => (
            <Star
              key={star}
              className={`w-7 h-7 transition-all ${
                star <= starsCount
                  ? "text-amber-400 fill-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)] scale-110"
                  : "text-slate-700"
              }`}
            />
          ))}
        </div>

        {/* Rating description matching python main.py */}
        <div className="text-xs font-bold px-3 py-1.5 rounded-full inline-block bg-slate-800 text-slate-300 border border-slate-700 mb-4">
          {isOptimal ? (
            <span className="text-amber-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Optimal or better than {estimatedSteps} steps!
            </span>
          ) : (
            <span>Solved in {movesUsed} moves (Optimal: ~{estimatedSteps} steps)</span>
          )}
        </div>

        {/* Solution Ladder Preview */}
        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 max-h-40 overflow-y-auto mb-5 text-left">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            Your Winning Path:
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {path.map((word, idx) => (
              <React.Fragment key={`path-${idx}`}>
                <span
                  className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs ${
                    idx === 0
                      ? "bg-cyan-900/60 text-cyan-200 border border-cyan-500/50"
                      : idx === path.length - 1
                      ? "bg-amber-900/60 text-amber-200 border border-amber-500/50"
                      : "bg-slate-800 text-slate-200"
                  }`}
                >
                  {word}
                </span>
                {idx < path.length - 1 && (
                  <ArrowRight className="w-3 h-3 text-slate-500" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={handleShare}
            className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition-all active:scale-95"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-cyan-400" />
                <span>Share Path</span>
              </>
            )}
          </button>

          <button
            onClick={onNextPuzzle}
            className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/25 transition-all hover:scale-102 active:scale-95"
          >
            <span>Next Puzzle</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
