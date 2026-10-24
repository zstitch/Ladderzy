"use client";

import React from "react";
import { X, Check, Sparkles, BookOpen, ArrowRight } from "lucide-react";

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-pop">
      <div className="w-full max-w-lg rounded-3xl bg-[#0B101E]/95 backdrop-blur-2xl border border-amber-400/35 shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_35px_rgba(245,158,11,0.12)] p-6 text-slate-100 relative max-h-[90vh] flex flex-col">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
          aria-label="Close Rules"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-400/30 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-black text-white tracking-wide">How to Play Word Ladder</h3>
              <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-400">
                PRO
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Invented by Lewis Carroll in 1877
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs leading-relaxed text-slate-300">
          {/* Objective Box */}
          <div className="p-4 rounded-2xl bg-[#0F172A]/70 border border-white/10 shadow-inner">
            <h4 className="font-bold text-white mb-1.5 flex items-center gap-2 text-sm">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>The Objective</span>
            </h4>
            <p className="text-slate-300 leading-normal">
              Transform the{" "}
              <span className="text-sky-300 font-mono font-bold px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/30">
                START WORD
              </span>{" "}
              into the{" "}
              <span className="text-amber-300 font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/30">
                TARGET WORD
              </span>{" "}
              by altering exactly one letter at a time within 10 moves!
            </p>
          </div>

          {/* Rules List */}
          <div className="bg-[#0F172A]/50 border border-white/10 rounded-2xl p-4">
            <h4 className="font-bold text-white mb-2.5 text-sm uppercase tracking-wider text-[11px] text-amber-400">
              Core Game Rules
            </h4>
            <ul className="space-y-2.5">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Change exactly one letter</strong> each move. (e.g. COLD ➔ CORD is valid; COLD ➔ CARD is invalid because 2 letters changed).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Every step must be a <strong className="text-white">valid 4-letter English word</strong> from the 1,851 common words dictionary.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  You have a maximum of <strong className="text-white">10 moves</strong> to bridge the ladder.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Invalid attempts do not penalize</strong> your move counter.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Asking for an <strong className="text-amber-400">AI Hint</strong> never consumes a move!
                </span>
              </li>
            </ul>
          </div>

          {/* Example Walkthrough */}
          <div className="p-4 rounded-2xl bg-[#0F1629]/80 border border-amber-400/30 shadow-md">
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                Example Walkthrough
              </h4>
              <span className="text-[10px] text-slate-400 font-mono">4 optimal steps</span>
            </div>
            <div className="font-mono text-xs space-y-1.5 text-slate-300">
              <div className="flex items-center gap-2">
                <span className="text-sky-300 font-bold px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40">COLD</span>
                <span className="text-slate-500 font-sans">➔</span>
                <span className="text-white font-bold px-2 py-0.5 rounded bg-white/5 border border-white/10">CORD</span>
                <span className="text-slate-400 text-[10px] font-sans">(changed L to R)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white font-bold px-2 py-0.5 rounded bg-white/5 border border-white/10">CORD</span>
                <span className="text-slate-500 font-sans">➔</span>
                <span className="text-white font-bold px-2 py-0.5 rounded bg-white/5 border border-white/10">WORD</span>
                <span className="text-slate-400 text-[10px] font-sans">(changed C to W)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white font-bold px-2 py-0.5 rounded bg-white/5 border border-white/10">WORD</span>
                <span className="text-slate-500 font-sans">➔</span>
                <span className="text-white font-bold px-2 py-0.5 rounded bg-white/5 border border-white/10">WARD</span>
                <span className="text-slate-400 text-[10px] font-sans">(changed O to A)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white font-bold px-2 py-0.5 rounded bg-white/5 border border-white/10">WARD</span>
                <span className="text-slate-500 font-sans">➔</span>
                <span className="text-amber-300 font-bold px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40">WARM</span>
                <span className="text-slate-400 text-[10px] font-sans">(changed D to M)</span>
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-white/10 text-xs text-amber-400 font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Solved in 4 optimal steps!</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-[#D99B38] via-[#E5A93C] to-[#D99B38] hover:brightness-110 text-slate-950 font-extrabold text-xs tracking-wider uppercase shadow-lg shadow-amber-500/25 cursor-pointer transition-all flex items-center gap-1.5 active:scale-98"
          >
            <span>I&apos;m Ready to Play!</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
