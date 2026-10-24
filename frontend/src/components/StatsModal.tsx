"use client";

import React from "react";
import { X, BarChart3, Trophy, Flame, Star, Trash2 } from "lucide-react";

export interface UserStats {
  played: number;
  won: number;
  currentStreak: number;
  bestStreak: number;
  optimalWins: number;
}

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: UserStats;
  onResetStats: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({
  isOpen,
  onClose,
  stats,
  onResetStats,
}) => {
  if (!isOpen) return null;

  const winRate = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-pop">
      <div className="w-full max-w-md rounded-3xl bg-[#0B101E]/95 backdrop-blur-2xl border border-amber-400/35 shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_35px_rgba(245,158,11,0.12)] p-6 text-slate-100 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
          aria-label="Close Statistics"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-400/30 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-black text-white tracking-wide">Your Statistics</h3>
              <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-400">
                PRO
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Player performance history</p>
          </div>
        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="p-4 rounded-2xl bg-[#0F172A]/70 border border-white/10 text-center shadow-inner hover:border-amber-400/30 transition-colors">
            <div className="text-3xl font-mono font-black text-white">{stats.played}</div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-1">
              Played
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#0F172A]/70 border border-white/10 text-center shadow-inner hover:border-amber-400/30 transition-colors">
            <div className="text-3xl font-mono font-black text-emerald-400">{winRate}%</div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-1">
              Win Rate
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#0F172A]/70 border border-white/10 text-center shadow-inner hover:border-amber-400/30 transition-colors">
            <div className="text-3xl font-mono font-black text-amber-400 flex items-center justify-center gap-1.5">
              <Flame className="w-6 h-6 text-amber-500 fill-amber-500/30" />
              <span>{stats.currentStreak}</span>
            </div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-1">
              Streak
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#0F172A]/70 border border-white/10 text-center shadow-inner hover:border-amber-400/30 transition-colors">
            <div className="text-3xl font-mono font-black text-amber-300 flex items-center justify-center gap-1.5">
              <Trophy className="w-6 h-6 text-amber-400" />
              <span>{stats.bestStreak}</span>
            </div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-1">
              Best Streak
            </div>
          </div>
        </div>

        {/* Optimal Wins Banner */}
        <div className="p-3.5 rounded-2xl bg-[#0F1629]/80 border border-amber-400/30 flex items-center justify-between text-xs mb-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Star className="w-4 h-4 fill-amber-400" />
            </div>
            <span className="text-slate-200 font-bold">Optimal 3-Star Solutions</span>
          </div>
          <span className="font-mono font-black text-amber-300 text-base">
            {stats.optimalWins}
          </span>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between">
          <button
            onClick={onResetStats}
            className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset Stats</span>
          </button>

          <button
            onClick={onClose}
            className="py-2 px-5 rounded-xl bg-gradient-to-r from-[#D99B38] via-[#E5A93C] to-[#D99B38] hover:brightness-110 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 cursor-pointer transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
