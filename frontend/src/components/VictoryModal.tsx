"use client";

import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { Trophy, Star, Sparkles, ArrowRight, Share2, Check, Medal, Timer, Lightbulb, Swords } from "lucide-react";

interface VictoryModalProps {
  isOpen: boolean;
  path: string[];
  estimatedSteps: number;
  finalScore: number | null;
  elapsedSeconds: number;
  hintsUsed: number;
  usedSolution: boolean;
  onNextPuzzle: () => void;
  onPlayAgain: () => void;
  challengeDuel?: {
    challengerName: string;
    challengerScore: number;
  } | null;
  playerName?: string;
  playerAvatar?: string;
  onShareChallenge?: () => void;
  copiedChallenge?: boolean;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  isOpen,
  path,
  estimatedSteps,
  finalScore,
  elapsedSeconds,
  hintsUsed,
  usedSolution,
  onNextPuzzle,
  onPlayAgain,
  challengeDuel,
  playerName,
  playerAvatar,
  onShareChallenge,
  copiedChallenge,
}) => {
  const [copied, setCopied] = useState(false);

  const movesUsed = path.length - 1;
  const isOptimal = movesUsed <= estimatedSteps;
  const isGreat = movesUsed <= estimatedSteps + 2;
  const starsCount = isOptimal ? 3 : isGreat ? 2 : 1;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  useEffect(() => {
    if (isOpen) {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#f59e0b", "#fbbf24", "#38bdf8", "#10b981"],
      });
      const timer = setTimeout(() => {
        confetti({ particleCount: 50, angle: 60, spread: 55, origin: { x: 0 } });
        confetti({ particleCount: 50, angle: 120, spread: 55, origin: { x: 1 } });
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const scoreColor = finalScore === null ? "text-amber-400" :
    finalScore === 0 ? "text-slate-500" :
    finalScore >= 700 ? "text-amber-400" :
    finalScore >= 400 ? "text-sky-400" : "text-slate-300";

  const handleShare = () => {
    const score = finalScore !== null ? `${finalScore} pts` : "—";
    const playerPrefix = playerName ? `${playerAvatar || "👑"} ${playerName} - ` : "";
    const text =
      `🎉 ${playerPrefix}Word Ladder PRO Solved!\n` +
      `Ladder: ${path[0]} ➔ ${path[path.length - 1]}\n` +
      `Moves: ${movesUsed} (Optimal: ~${estimatedSteps})\n` +
      `Time: ${formatTime(elapsedSeconds)}\n` +
      `Score: ${score}\n` +
      `Rating: ${"⭐".repeat(starsCount)}\n` +
      `Path: ${path.join(" ➔ ")}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-pop">
      <div className="w-full max-w-md rounded-3xl bg-[#0B101E]/95 backdrop-blur-2xl border border-amber-400/50 shadow-[0_20px_70px_rgba(0,0,0,0.9),0_0_40px_rgba(245,158,11,0.25)] p-6 text-center text-slate-100 relative">
        {/* Trophy Icon */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-[#D99B38] via-[#F5B74F] to-[#D99B38] flex items-center justify-center shadow-lg shadow-amber-500/35 mb-3 animate-bounce">
          <Trophy className="w-9 h-9 text-slate-950" />
        </div>

        <h2 className="text-2xl font-black text-white tracking-wide">CONGRATULATIONS!</h2>
        <p className="text-xs font-bold text-amber-400 mt-1 uppercase tracking-widest">
          {playerName ? `${playerAvatar || "👑"} ${playerName} • Puzzle Solved!` : "Word Ladder Solved!"}
        </p>

        {/* Star Rating */}
        <div className="flex items-center justify-center gap-1.5 my-3.5">
          {[1, 2, 3].map((star) => (
            <Star
              key={star}
              className={`w-7 h-7 transition-all ${
                star <= starsCount
                  ? "text-amber-400 fill-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.7)] scale-110"
                  : "text-slate-700"
              }`}
            />
          ))}
        </div>

        {/* Score Card */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="p-2.5 rounded-xl bg-[#0F1629]/80 border border-amber-400/20 text-center">
            <Medal className="w-3.5 h-3.5 text-amber-400 mx-auto mb-1" />
            <div className={`text-lg font-black font-mono ${scoreColor}`}>
              {usedSolution ? "0" : (finalScore ?? "—")}
            </div>
            <div className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Score</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0F1629]/80 border border-sky-400/20 text-center">
            <div className="text-[11px] text-sky-400 font-mono mb-1">⚡</div>
            <div className="text-lg font-black font-mono text-white">{movesUsed}</div>
            <div className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Steps</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0F1629]/80 border border-purple-400/20 text-center">
            <Timer className="w-3.5 h-3.5 text-purple-400 mx-auto mb-1" />
            <div className="text-lg font-black font-mono text-white">{formatTime(elapsedSeconds)}</div>
            <div className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Time</div>
          </div>
        </div>

        {/* Rating label */}
        <div className="text-xs font-bold px-3 py-1.5 rounded-full inline-flex items-center gap-1.5 bg-[#0F1629]/80 border border-amber-400/30 text-amber-300 mb-3 shadow-sm">
          {usedSolution ? (
            <span>Solution viewed — score not counted</span>
          ) : isOptimal ? (
            <><Sparkles className="w-3.5 h-3.5 text-amber-400" /> Optimal or better than {estimatedSteps} steps!</>
          ) : (
            <span>Solved in {movesUsed} moves (Optimal: ~{estimatedSteps} steps)</span>
          )}
        </div>

        {/* Challenge Duel Outcome Card */}
        {challengeDuel && (
          <div className={`p-3 rounded-2xl border mb-3 text-center transition-all ${
            (finalScore ?? 0) > challengeDuel.challengerScore
              ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
              : (finalScore ?? 0) === challengeDuel.challengerScore
              ? "bg-sky-500/15 border-sky-400/50 text-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.2)]"
              : "bg-amber-500/15 border-amber-400/40 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.15)]"
          }`}>
            <div className="text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5">
              {(finalScore ?? 0) > challengeDuel.challengerScore ? (
                <><Trophy className="w-4 h-4 text-emerald-400" /> DUEL VICTORY!</>
              ) : (finalScore ?? 0) === challengeDuel.challengerScore ? (
                <><Swords className="w-4 h-4 text-sky-400" /> DUEL TIED!</>
              ) : (
                <><Swords className="w-4 h-4 text-amber-400" /> CLOSE MATCH!</>
              )}
            </div>
            <div className="text-[11px] mt-1 font-medium">
              {(finalScore ?? 0) > challengeDuel.challengerScore ? (
                <>You defeated <strong className="text-white">{challengeDuel.challengerName}</strong>! ({finalScore} vs {challengeDuel.challengerScore} pts)</>
              ) : (finalScore ?? 0) === challengeDuel.challengerScore ? (
                <>You matched <strong className="text-white">{challengeDuel.challengerName}</strong>&apos;s score ({finalScore} pts)!</>
              ) : (
                <><strong className="text-white">{challengeDuel.challengerName}</strong> still leads with {challengeDuel.challengerScore} pts (you: {finalScore ?? 0} pts).</>
              )}
            </div>
          </div>
        )}

        {/* Hints used indicator */}
        {hintsUsed > 0 && (
          <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1 mb-3">
            <Lightbulb className="w-3 h-3 text-amber-400/60" />
            {hintsUsed} hint{hintsUsed > 1 ? "s" : ""} used (−{hintsUsed * 200} pts)
          </div>
        )}

        {/* Solution Ladder Preview */}
        <div className="p-3.5 rounded-2xl bg-[#0F172A]/70 border border-white/10 max-h-40 overflow-y-auto mb-5 text-left shadow-inner">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Your Winning Path:</div>
          <div className="flex flex-wrap items-center gap-1.5">
            {path.map((word, idx) => (
              <React.Fragment key={`path-${idx}`}>
                <span className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs ${
                  idx === 0
                    ? "bg-sky-500/20 text-sky-200 border border-sky-400/40"
                    : idx === path.length - 1
                    ? "bg-amber-500/20 text-amber-200 border border-amber-400/40"
                    : "bg-white/5 border border-white/10 text-slate-200"
                }`}>{word}</span>
                {idx < path.length - 1 && <ArrowRight className="w-3 h-3 text-slate-500" />}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            {onShareChallenge && (
              <button
                onClick={onShareChallenge}
                className="py-2.5 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-sky-400/30 transition-all active:scale-95 cursor-pointer shadow-sm"
              >
                {copiedChallenge ? (
                  <><Check className="w-4 h-4 text-emerald-400" /><span className="text-emerald-400">Copied!</span></>
                ) : (
                  <><Swords className="w-4 h-4 text-sky-400" /><span>⚔️ Duel Code</span></>
                )}
              </button>
            )}
            <button
              onClick={handleShare}
              className={`py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-white/10 transition-all active:scale-95 cursor-pointer ${
                onShareChallenge ? "" : "col-span-2"
              }`}
            >
              {copied ? (
                <><Check className="w-4 h-4 text-emerald-400" /><span className="text-emerald-400">Copied!</span></>
              ) : (
                <><Share2 className="w-4 h-4 text-amber-400" /><span>Share Path</span></>
              )}
            </button>
          </div>
          <button
            onClick={onNextPuzzle}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#D99B38] via-[#E5A93C] to-[#D99B38] hover:brightness-110 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/25 transition-all active:scale-95 cursor-pointer"
          >
            <span>Next Puzzle</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
