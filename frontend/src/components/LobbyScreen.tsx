"use client";

import React, { useState } from "react";
import {
  Shuffle,
  Trophy,
  Compass,
  HelpCircle,
  BarChart3,
  CheckCircle2,
  Wand2,
  Sun,
  Moon,
  Flame,
  ArrowRight,
} from "lucide-react";
import { THEMES_LIST, PREDEFINED_GAMES } from "@/lib/gameEngine";
import { UserStats } from "./StatsModal";

type LobbyTheme = "paper" | "arcade";

interface LobbyScreenProps {
  mode: "random" | "classic" | "custom";
  onSelectMode: (mode: "random" | "classic" | "custom") => void;
  difficulty: "easy" | "medium" | "hard";
  onSelectDifficulty: (diff: "easy" | "medium" | "hard") => void;
  selectedTheme: string | null;
  onSelectTheme: (themeId: string | null) => void;
  completedClassicGames: Record<string, boolean>;
  onSelectClassicGame: (start: string, target: string, diff: "easy" | "medium" | "hard", index: number) => void;
  customStart: string;
  customTarget: string;
  onCustomStartChange: (val: string) => void;
  onCustomTargetChange: (val: string) => void;
  onSolveCustom: () => void;
  stats: UserStats;
  onOpenRules: () => void;
  onOpenStats: () => void;
  startWordPreview: string;
  targetWordPreview: string;
  estimatedStepsPreview: number;
  onStartGame: () => void;
  backendConnected: boolean;
  engineType: "python" | "typescript";
}

const VOCAB_TAGS: { id: string; label: string }[] = [
  { id: "all", label: "ALL WORDS" },
  { id: "animals", label: "ANIMALS" },
  { id: "colors", label: "COLORS" },
  { id: "food", label: "FOOD" },
  { id: "nature", label: "NATURE" },
  { id: "common", label: "COMMON" },
];

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  mode,
  onSelectMode,
  difficulty,
  onSelectDifficulty,
  selectedTheme,
  onSelectTheme,
  completedClassicGames,
  onSelectClassicGame,
  customStart,
  customTarget,
  onCustomStartChange,
  onCustomTargetChange,
  onSolveCustom,
  stats,
  onOpenRules,
  onOpenStats,
  startWordPreview,
  targetWordPreview,
  estimatedStepsPreview,
  onStartGame,
  backendConnected,
  engineType,
}) => {
  const [theme, setTheme] = useState<LobbyTheme>("paper");

  const isPaper = theme === "paper";

  // Theme-derived classes
  const pageBg = isPaper ? "bg-[#F7F4EB] text-stone-900" : "bg-[#18181B] text-zinc-100";
  const cardBg = isPaper
    ? "bg-white border-2 border-stone-900 shadow-[4px_4px_0px_0px_#1c1917]"
    : "bg-[#27272A] border-2 border-zinc-950 shadow-[4px_4px_0px_0px_#09090b]";
  const subSurface = isPaper
    ? "bg-[#EFECE6] text-stone-700 border border-stone-300"
    : "bg-zinc-800 text-zinc-400 border border-zinc-700";
  const activeAccent = isPaper
    ? "bg-emerald-700 text-white border-stone-900"
    : "bg-amber-400 text-zinc-950 border-zinc-950";
  const headerBorder = isPaper ? "border-stone-300" : "border-zinc-800";
  const mutedText = isPaper ? "text-stone-500" : "text-zinc-500";
  const labelText = isPaper ? "text-stone-600" : "text-zinc-400";
  const keycapBase = isPaper
    ? "bg-white border-2 border-stone-900 border-b-4 text-stone-900"
    : "bg-zinc-800 border-2 border-zinc-600 border-b-4 text-zinc-100";
  const keycapStart = isPaper
    ? "bg-emerald-50 border-2 border-emerald-800 border-b-4 text-emerald-900"
    : "bg-amber-400/20 border-2 border-amber-500 border-b-4 text-amber-300";
  const keycapEnd = isPaper
    ? "bg-amber-50 border-2 border-amber-700 border-b-4 text-amber-900"
    : "bg-emerald-400/20 border-2 border-emerald-500 border-b-4 text-emerald-300";
  const ctaBg = isPaper
    ? "bg-emerald-600 hover:bg-emerald-500 text-white"
    : "bg-amber-400 hover:bg-amber-300 text-zinc-950";
  const btnBase = isPaper
    ? "bg-[#EFECE6] hover:bg-stone-200 border border-stone-300 text-stone-700"
    : "bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300";
  const segActive = isPaper
    ? "bg-emerald-700 text-white border-2 border-stone-900"
    : "bg-amber-400 text-zinc-950 border-2 border-zinc-950";
  const segInactive = isPaper
    ? "bg-[#EFECE6] text-stone-600 border-2 border-stone-300 hover:bg-stone-200"
    : "bg-zinc-800 text-zinc-400 border-2 border-zinc-700 hover:bg-zinc-700";
  const classicActive = isPaper
    ? "bg-emerald-50 border-2 border-emerald-700 text-stone-900 ring-1 ring-emerald-600"
    : "bg-amber-400/10 border-2 border-amber-400 text-zinc-100 ring-1 ring-amber-400";
  const classicInactive = isPaper
    ? "bg-[#EFECE6] border-2 border-stone-300 hover:border-stone-400 text-stone-700"
    : "bg-zinc-800 border-2 border-zinc-700 hover:border-zinc-600 text-zinc-300";
  const inputStyle = isPaper
    ? "bg-[#EFECE6] border-2 border-stone-400 text-stone-900 focus:border-emerald-600"
    : "bg-zinc-900 border-2 border-zinc-700 text-zinc-100 focus:border-amber-400";
  const solveBtn = isPaper
    ? "bg-stone-100 hover:bg-stone-200 border-2 border-stone-400 text-stone-800"
    : "bg-zinc-800 hover:bg-zinc-700 border-2 border-zinc-600 text-zinc-200";

  const renderKeycap = (letter: string, variant: "start" | "end") => {
    const cls = variant === "start" ? keycapStart : keycapEnd;
    return (
      <div
        key={letter + variant}
        className={`w-11 h-11 sm:w-12 sm:h-12 font-mono font-bold text-lg flex items-center justify-center rounded-lg ${cls}`}
      >
        {letter}
      </div>
    );
  };

  return (
    <div className={`min-h-screen ${pageBg} transition-colors duration-300`}>
      <div className="w-full max-w-xl mx-auto px-4 py-6 sm:py-10">
        {/* ── TOP HEADER ── */}
        <div className={`flex items-center justify-between mb-6 pb-4 border-b ${headerBorder}`}>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              WORD LADDER
            </h1>
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded border-2 tracking-wider ${
                isPaper ? "border-stone-900 text-stone-900" : "border-zinc-400 text-zinc-300"
              }`}
            >
              PRO
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {stats.currentStreak > 0 && (
              <div className={`hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${subSurface}`}>
                <Flame className="w-3.5 h-3.5" />
                <span>{stats.currentStreak}</span>
              </div>
            )}
            <button
              onClick={() => setTheme(isPaper ? "arcade" : "paper")}
              title={isPaper ? "Switch to Arcade theme" : "Switch to Paper theme"}
              className={`p-2 rounded-lg transition-all cursor-pointer ${btnBase}`}
            >
              {isPaper ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button onClick={onOpenStats} title="Stats" className={`p-2 rounded-lg transition-all cursor-pointer ${btnBase}`}>
              <BarChart3 className="w-4 h-4" />
            </button>
            <button onClick={onOpenRules} title="Rules" className={`p-2 rounded-lg transition-all cursor-pointer ${btnBase}`}>
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── MAIN CARD ── */}
        <div className={`rounded-2xl p-5 sm:p-6 mb-6 ${cardBg}`}>

          {/* ── CENTERPIECE 3D TILE PREVIEW ── */}
          <div className="flex flex-col items-center mb-6 pt-1">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="flex gap-1">
                {startWordPreview.split("").map((ch, i) => renderKeycap(ch, "start"))}
              </div>
              <ArrowRight className={`w-5 h-5 ${mutedText}`} />
              <div className="flex gap-1">
                {targetWordPreview.split("").map((ch, i) => renderKeycap(ch, "end"))}
              </div>
            </div>
            <p className={`mt-2.5 font-mono text-xs ${mutedText}`}>
              ~{estimatedStepsPreview} steps optimal
            </p>
          </div>

          {/* ── GAME MODE SEGMENTED BAR ── */}
          <div className="grid grid-cols-3 gap-1.5 mb-5">
            {([
              { id: "random", label: "Random", sub: "Endless", icon: Shuffle },
              { id: "classic", label: "Classic", sub: "15 Levels", icon: Trophy },
              { id: "custom", label: "Custom", sub: "Solver", icon: Compass },
            ] as const).map((m) => {
              const isActive = mode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => onSelectMode(m.id)}
                  className={`py-2 px-2 rounded-lg font-bold text-xs flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                    isActive ? segActive : segInactive
                  }`}
                >
                  <m.icon className="w-4 h-4" />
                  <span>{m.label}</span>
                  <span className="text-[10px] font-medium opacity-70">{m.sub}</span>
                </button>
              );
            })}
          </div>

          {/* ── MODE-SPECIFIC CONFIG ── */}

          {/* RANDOM */}
          {mode === "random" && (
            <div className="space-y-4">
              {/* Difficulty */}
              <div>
                <label className={`text-[11px] font-bold uppercase tracking-wider block mb-2 ${labelText}`}>
                  Difficulty
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {([
                    { id: "easy", label: "Easy 3-4" },
                    { id: "medium", label: "Medium 4-6" },
                    { id: "hard", label: "Hard 6-8" },
                  ] as const).map((d) => (
                    <button
                      key={d.id}
                      onClick={() => onSelectDifficulty(d.id)}
                      className={`py-2 px-3 rounded-lg font-mono font-bold text-xs text-center transition-all cursor-pointer border-2 ${
                        difficulty === d.id ? activeAccent : subSurface
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Vocabulary Theme */}
              <div>
                <label className={`text-[11px] font-bold uppercase tracking-wider block mb-2 ${labelText}`}>
                  Vocabulary
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {VOCAB_TAGS.map((tag) => {
                    const isSelected = tag.id === "all" ? selectedTheme === null : selectedTheme === tag.id;
                    return (
                      <button
                        key={tag.id}
                        onClick={() => onSelectTheme(tag.id === "all" ? null : tag.id)}
                        className={`px-3 py-1.5 rounded-lg font-mono font-bold text-[11px] tracking-wider transition-all cursor-pointer border-2 ${
                          isSelected ? activeAccent : subSurface
                        }`}
                      >
                        {tag.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* CLASSIC */}
          {mode === "classic" && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className={`text-[11px] font-bold uppercase tracking-wider ${labelText}`}>
                  Select Level
                </label>
                <div className="flex gap-1">
                  {(["easy", "medium", "hard"] as const).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => onSelectDifficulty(diff)}
                      className={`px-2.5 py-1 rounded-md font-mono font-bold text-[11px] capitalize transition-all cursor-pointer border ${
                        difficulty === diff ? activeAccent : subSurface
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                {PREDEFINED_GAMES[difficulty].map(([start, target], idx) => {
                  const gameKey = `${start}-${target}`;
                  const isCompleted = completedClassicGames[gameKey];
                  const isSelected = startWordPreview === start && targetWordPreview === target;
                  return (
                    <button
                      key={idx}
                      onClick={() => onSelectClassicGame(start, target, difficulty, idx)}
                      className={`p-2.5 rounded-lg text-left flex items-center justify-between transition-all cursor-pointer ${
                        isSelected ? classicActive : classicInactive
                      }`}
                    >
                      <div>
                        <div className={`text-[10px] font-bold uppercase mb-0.5 ${mutedText}`}>
                          Level {idx + 1}
                        </div>
                        <div className="font-mono font-bold tracking-wider text-xs">
                          {start} → {target}
                        </div>
                      </div>
                      {isCompleted ? (
                        <CheckCircle2 className={`w-4 h-4 ${isPaper ? "text-emerald-600" : "text-emerald-400"}`} />
                      ) : (
                        <div className={`w-2 h-2 rounded-full ${isPaper ? "bg-stone-300" : "bg-zinc-600"}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* CUSTOM */}
          {mode === "custom" && (
            <div className="space-y-4">
              <p className={`text-xs ${mutedText}`}>
                Enter any valid 4-letter words:
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`text-[11px] font-bold uppercase tracking-wider block mb-1.5 ${labelText}`}>
                    Start
                  </label>
                  <input
                    id="custom-start"
                    type="text"
                    maxLength={4}
                    value={customStart}
                    onChange={(e) => onCustomStartChange(e.target.value.toUpperCase())}
                    placeholder="LEAD"
                    className={`w-full rounded-lg px-3 py-2.5 font-mono text-center text-lg font-bold tracking-widest focus:outline-none ${inputStyle}`}
                  />
                </div>
                <div>
                  <label className={`text-[11px] font-bold uppercase tracking-wider block mb-1.5 ${labelText}`}>
                    Target
                  </label>
                  <input
                    id="custom-target"
                    type="text"
                    maxLength={4}
                    value={customTarget}
                    onChange={(e) => onCustomTargetChange(e.target.value.toUpperCase())}
                    placeholder="GOLD"
                    className={`w-full rounded-lg px-3 py-2.5 font-mono text-center text-lg font-bold tracking-widest focus:outline-none ${inputStyle}`}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={onSolveCustom}
                  className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${solveBtn}`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Solve with BFS</span>
                </button>
              </div>
            </div>
          )}

          {/* ── TACTILE 3D CTA BUTTON ── */}
          <button
            onClick={onStartGame}
            className={`w-full font-mono font-bold text-base uppercase tracking-wider py-4 rounded-xl border-2 border-zinc-950 shadow-[0_5px_0_0_#09090b] hover:-translate-y-0.5 active:translate-y-[3px] active:shadow-[0_2px_0_0_#09090b] transition-all cursor-pointer mt-6 ${ctaBg}`}
          >
            PLAY PUZZLE →
          </button>
        </div>

        {/* ── MINIMAL FOOTER STATUS ── */}
        <div className="text-center">
          <span className={`inline-flex items-center gap-2 font-mono text-[11px] ${mutedText}`}>
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                backendConnected ? "bg-emerald-500 animate-pulse" : "bg-zinc-500"
              }`}
            />
            <span>
              {backendConnected ? "BFS Engine Online • Port 8000" : "Client-Side BFS Active"}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
};
