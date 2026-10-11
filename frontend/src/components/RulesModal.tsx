"use client";

import React from "react";
import { X, HelpCircle, Check, AlertCircle, Sparkles, BookOpen } from "lucide-react";

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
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
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white">How to Play Word Ladder</h3>
            <p className="text-xs text-slate-400">
              Invented by Lewis Carroll in 1877
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs leading-relaxed text-slate-300">
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
            <h4 className="font-bold text-white mb-1.5 flex items-center gap-1.5 text-sm">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              The Objective
            </h4>
            <p>
              Transform the <span className="text-cyan-400 font-bold">START WORD</span> into the{" "}
              <span className="text-amber-400 font-bold">TARGET WORD</span> by altering exactly one letter at a time within 10 moves!
            </p>
          </div>

          <div>
            <h4 className="font-bold text-white mb-2 text-sm">Core Game Rules</h4>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Change exactly one letter</strong> each move. (e.g. COLD ➔ CORD is valid; COLD ➔ CARD is invalid because 2 letters changed).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Every step must be a <strong>valid 4-letter English word</strong> from the 1,851 common words dictionary.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  You have a maximum of <strong>10 moves</strong> to bridge the ladder.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Invalid attempts do not penalize</strong> your move counter.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Asking for a <strong>Hint</strong> never consumes a move!
                </span>
              </li>
            </ul>
          </div>

          {/* Example Walkthrough */}
          <div className="p-3.5 rounded-2xl bg-indigo-950/40 border border-indigo-500/30">
            <h4 className="font-bold text-indigo-300 mb-2">Example Walkthrough:</h4>
            <div className="font-mono text-[11px] space-y-1 text-slate-300">
              <div className="flex items-center gap-2">
                <span className="text-cyan-400 font-bold">COLD</span>
                <span className="text-slate-500">➔</span>
                <span className="text-white font-bold">CORD</span>
                <span className="text-slate-400 text-[10px]">(changed L to R)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white font-bold">CORD</span>
                <span className="text-slate-500">➔</span>
                <span className="text-white font-bold">WORD</span>
                <span className="text-slate-400 text-[10px]">(changed C to W)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white font-bold">WORD</span>
                <span className="text-slate-500">➔</span>
                <span className="text-white font-bold">WARD</span>
                <span className="text-slate-400 text-[10px]">(changed O to A)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white font-bold">WARD</span>
                <span className="text-slate-500">➔</span>
                <span className="text-amber-400 font-bold">WARM</span>
                <span className="text-slate-400 text-[10px]">(changed D to M)</span>
              </div>
            </div>
            <div className="mt-2 text-[11px] text-emerald-400 font-bold">
              🎉 Solved in 4 optimal steps!
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="py-2 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-all shadow-md"
          >
            I&apos;m Ready to Play!
          </button>
        </div>
      </div>
    </div>
  );
};
