"use client";

import React from "react";
import { X, Lightbulb, Sparkles, ArrowRight, Check } from "lucide-react";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-pop">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-5 text-slate-100 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-2 rounded-xl bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Smart Word Hint</h3>
            <p className="text-xs text-slate-400">
              Moving from <span className="text-cyan-400 font-bold">{currentWord}</span> toward{" "}
              <span className="text-amber-400 font-bold">{targetWord}</span>
            </p>
          </div>
        </div>

        {/* Optimal Path Recommendation */}
        {hintData.nextBestWord && (
          <div className="p-3.5 rounded-xl bg-indigo-950/50 border border-indigo-500/40 mb-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-yellow-300" /> Optimal Next Step
              </span>
              {hintData.remainingSteps && (
                <span className="text-[11px] font-semibold text-indigo-400">
                  ~{hintData.remainingSteps} steps to target
                </span>
              )}
            </div>
            <div className="flex items-center justify-between mt-2">
              <div className="text-xs text-slate-300 font-medium">
                {hintData.letterHint || "Recommended word:"}
              </div>
              <button
                onClick={() => {
                  onApplyWord(hintData.nextBestWord!);
                  onClose();
                }}
                className="py-1 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1 active:scale-95"
              >
                <span>Use &apos;{hintData.nextBestWord}&apos;</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* Valid Immediate Neighbors */}
        <div>
          <div className="text-xs font-bold text-slate-300 mb-2">
            Possible 1-letter valid words ({hintData.similarWords.length}):
          </div>
          {hintData.similarWords.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
              {hintData.similarWords.map((word) => (
                <button
                  key={word}
                  onClick={() => {
                    onApplyWord(word);
                    onClose();
                  }}
                  className="py-1 px-2.5 rounded-lg bg-slate-800 hover:bg-indigo-700/80 border border-slate-700 hover:border-indigo-400 text-slate-200 hover:text-white text-xs font-mono font-bold transition-all"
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

        <div className="mt-5 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="py-1.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-all"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
