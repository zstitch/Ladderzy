"use client";

import React, { useEffect } from "react";
import { Zap } from "lucide-react";
import { sounds } from "@/lib/soundEffects";

interface RaceCountdownProps {
  countdown: number; // 3, 2, 1, 0
  startWord: string;
  targetWord: string;
}

export const RaceCountdown: React.FC<RaceCountdownProps> = ({
  countdown,
  startWord,
  targetWord,
}) => {
  useEffect(() => {
    if (countdown > 0) {
      sounds.playKeystroke();
    } else if (countdown === 0) {
      sounds.playValidMove();
    }
  }, [countdown]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in pointer-events-auto">
      <div className="text-center">
        {/* Subtitle */}
        <div className="text-xs font-bold text-sky-400 uppercase tracking-widest mb-3 flex items-center justify-center gap-1.5">
          <Zap className="w-4 h-4 text-amber-400 animate-bounce" />
          <span>MATCH STARTING</span>
        </div>

        {/* Big Countdown Number */}
        <div className="relative">
          <div className="text-8xl sm:text-9xl font-black font-mono text-transparent bg-clip-text bg-gradient-to-b from-white via-amber-300 to-amber-500 drop-shadow-[0_0_40px_rgba(245,158,11,0.6)] animate-pop">
            {countdown > 0 ? countdown : "GO!"}
          </div>
        </div>

        {/* Word Targets Preview */}
        <div className="mt-6 px-6 py-2.5 rounded-2xl bg-[#090D1A]/90 border border-sky-400/40 inline-flex items-center gap-3 text-sm font-mono shadow-xl">
          <span className="text-white font-bold">{startWord}</span>
          <span className="text-sky-400">➔</span>
          <span className="text-amber-300 font-bold">{targetWord}</span>
        </div>

        <p className="text-xs text-slate-400 mt-4 tracking-wide font-medium">
          Transform words one letter at a time • First to reach the target wins!
        </p>
      </div>
    </div>
  );
};

