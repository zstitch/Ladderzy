"use client";

import React from "react";
import { Volume2, VolumeX, BarChart2, HelpCircle, Sparkles, Server, Zap } from "lucide-react";
import { sounds } from "@/lib/soundEffects";

interface HeaderProps {
  backendConnected: boolean;
  engineType: "python" | "typescript";
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenRules: () => void;
  onOpenStats: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  backendConnected,
  engineType,
  soundEnabled,
  onToggleSound,
  onOpenRules,
  onOpenStats,
}) => {
  return (
    <header className="w-full max-w-5xl mx-auto flex items-center justify-between py-4 px-4 sm:px-6 border-b border-slate-800/80 mb-4 sm:mb-6">
      {/* Brand & Logo */}
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-gradient-to-br from-cyan-500 via-indigo-600 to-amber-500 p-[2px] shadow-lg shadow-indigo-500/20">
          <div className="h-full w-full bg-slate-950 rounded-[10px] flex items-center justify-center">
            <span className="text-xl sm:text-2xl font-black bg-gradient-to-tr from-cyan-400 via-sky-300 to-amber-300 bg-clip-text text-transparent">
              WL
            </span>
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-1.5">
              Word Ladder
              <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 text-cyan-300 border border-cyan-500/30">
                PRO
              </span>
            </h1>
          </div>
          <p className="text-xs text-slate-400 hidden sm:block">
            Transform words 1 letter at a time • 1,851 common words
          </p>
        </div>
      </div>

      {/* Status & Action Controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Backend Status Pill */}
        <div
          title={
            backendConnected
              ? "FastAPI Python backend connected on port 8000"
              : "High-performance integrated Next.js engine active"
          }
          className="hidden md:flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700/60 text-slate-300"
        >
          {backendConnected ? (
            <>
              <Server className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span className="text-emerald-300 font-medium">Python API Online</span>
            </>
          ) : (
            <>
              <Zap className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-slate-300 font-medium">Local Engine (1,851 words)</span>
            </>
          )}
        </div>

        {/* Audio Mute/Unmute */}
        <button
          onClick={onToggleSound}
          title={soundEnabled ? "Mute audio" : "Unmute audio"}
          className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-all hover:scale-105 active:scale-95"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
          ) : (
            <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500" />
          )}
        </button>

        {/* Stats Button */}
        <button
          onClick={onOpenStats}
          title="Game Statistics"
          className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5"
        >
          <BarChart2 className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
          <span className="text-xs font-semibold hidden sm:inline">Stats</span>
        </button>

        {/* Rules & Help */}
        <button
          onClick={onOpenRules}
          title="How to play"
          className="p-2 sm:p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5"
        >
          <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400" />
          <span className="text-xs font-semibold hidden sm:inline">Rules</span>
        </button>
      </div>
    </header>
  );
};
