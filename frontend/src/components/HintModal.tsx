"use client";

import React from "react";
import { X, Lightbulb, Sparkles, ArrowRight } from "lucide-react";
import { HintResponse } from "@/lib/gameEngine";

interface HintModalProps {
  isOpen: boolean;
  onClose: () => void;
  hintData: HintResponse | null;
  currentWord: string;
  targetWord: string;
  onApplyWord: (word: string) => void;
}

export const HintModal: React.FC<HintModalProps> = ({
  isOpen,
  onClose,
  hintData,
  currentWord,
  targetWord,
  onApplyWord,
}) => {
  if (!isOpen || !hintData) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-pop">
      <div className="w-full max-w-md rounded-3xl bg-[#0B101E]/95 backdrop-blur-2xl border border-amber-400/35 shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_35px_rgba(245,158,11,0.12)] p-6 text-slate-100 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
          aria-label="Close Hint"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-400/30 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
            <Lightbulb className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-black text-white tracking-wide">Smart AI Hint</h3>
              <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-400">
                BFS
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              From{" "}
              <span className="text-sky-300 font-mono font-bold px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/30">
                {currentWord}
              </span>{" "}
              toward{" "}
              <span className="text-amber-300 font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/30">
                {targetWord}
              </span>
            </p>
          </div>
        </div>

        {/* Optimal Path Recommendation */}
        {hintData.nextBestWord && (
          <div className="p-4 rounded-2xl bg-[#0F1629]/80 border border-amber-400/30 mb-4 shadow-md">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Optimal Next Step
              </span>
              {hintData.remainingSteps && (
                <span className="text-[11px] font-mono font-semibold text-slate-400">
                  ~{hintData.remainingSteps} steps to target
                </span>
              )}
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/10">
              <div className="text-xs text-slate-300 font-medium">
                {hintData.letterHint || "Recommended word:"}
              </div>
              <button
                onClick={() => {
                  onApplyWord(hintData.nextBestWord!);
                  onClose();
                }}
                className="py-2 px-4 rounded-xl bg-gradient-to-r from-[#D99B38] via-[#E5A93C] to-[#D99B38] hover:brightness-110 text-slate-950 font-extrabold text-xs shadow-md shadow-amber-500/20 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <span>Use &apos;{hintData.nextBestWord}&apos;</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Valid Immediate Neighbors */}
        <div className="bg-[#0F172A]/60 border border-white/10 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-300 mb-2 flex items-center justify-between">
            <span>Possible 1-letter valid words:</span>
            <span className="text-[11px] font-mono text-amber-400 font-bold">
              {hintData.similarWords.length} available
            </span>
          </div>
          {hintData.similarWords.length > 0 ? (
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-1">
              {hintData.similarWords.map((word) => (
                <button
                  key={word}
                  onClick={() => {
                    onApplyWord(word);
                    onClose();
                  }}
                  className="py-1.5 px-3 rounded-xl bg-white/5 hover:bg-amber-500/15 border border-white/10 hover:border-amber-400/50 text-slate-200 hover:text-amber-300 text-xs font-mono font-bold transition-all cursor-pointer"
                >
                  {word}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">
              No immediate one-letter words found.
            </p>
          )}
        </div>

        <div className="mt-5 pt-3 border-t border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="py-2 px-5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white font-semibold text-xs transition-all cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
