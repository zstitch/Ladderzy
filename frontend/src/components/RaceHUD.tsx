"use client";

import React from "react";
import { Flag, Trophy, Users, LogOut, Copy, Check } from "lucide-react";
import { RacerPlayer, RaceRoomState } from "@/lib/realtimeRace";

interface RaceHUDProps {
  roomState: RaceRoomState;
  onLeaveRace: () => void;
}

export const RaceHUD: React.FC<RaceHUDProps> = ({ roomState, onLeaveRace }) => {
  const [copied, setCopied] = React.useState(false);

  if (roomState.status === "idle" || roomState.status === "lobby") {
    return null;
  }

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomState.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const estimatedSteps = Math.max(1, roomState.estimatedSteps || 4);
  const localPlayer = roomState.players.find((p) => p.isLocal);
  const isLocalFinished = localPlayer?.finishedTime !== null;

  return (
    <div className="w-full max-w-4xl mx-auto mb-5 p-3.5 sm:p-4 rounded-2xl bg-[#090D1A]/90 backdrop-blur-xl border border-sky-400/40 shadow-[0_10px_35px_rgba(0,0,0,0.7),0_0_25px_rgba(56,189,248,0.2)] animate-fade-in relative z-20">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10 text-xs">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* Live Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-bold tracking-wider uppercase text-[10px] animate-pulse">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            LIVE RACE
          </div>

          {/* Room Code Badge */}
          <button
            onClick={handleCopyCode}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-200 hover:bg-sky-500/25 transition-all cursor-pointer font-mono font-bold"
            title="Click to copy room code"
          >
            <span>ROOM #{roomState.code}</span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3 h-3 text-sky-400/70" />
            )}
          </button>

          {/* Player Count */}
          <div className="flex items-center gap-1 text-slate-400 font-medium text-[11px]">
            <Users className="w-3.5 h-3.5 text-slate-500" />
            <span>{roomState.players.length} Racers</span>
          </div>
        </div>

        {/* Goal Indicator & Exit */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 font-mono text-slate-300 text-xs">
            <span className="text-white font-bold">{roomState.startWord}</span>
            <span className="text-sky-400">➔</span>
            <span className="text-amber-300 font-bold">{roomState.targetWord}</span>
          </div>

          <button
            onClick={onLeaveRace}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            title="Leave Race"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Remote Winner Announcement Banner (Local player still racing) */}
      {roomState.winner && !isLocalFinished && (
        <div className="mb-3 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-between gap-2 text-xs text-amber-200 animate-pulse">
          <div className="flex items-center gap-2">
            <span className="text-base leading-none">🏆</span>
            <span>
              <strong className="text-amber-300 font-bold">{roomState.winner.nickname}</strong> finished 1st! Complete your ladder to place on the podium!
            </span>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider bg-amber-400/20 border border-amber-400/30 px-2 py-0.5 rounded text-amber-300 font-bold shrink-0">
            Race In Progress
          </span>
        </div>
      )}

      {/* Race Tracks */}
      <div className="space-y-3 pt-1">
        {roomState.players.map((player) => {
          const isFinished = player.finishedTime !== null;
          // Progress calculation: ratio of steps taken vs estimated steps
          const progressPercent = isFinished
            ? 100
            : Math.min(88, Math.max(0, (player.stepsCount / estimatedSteps) * 75));

          return (
            <div key={player.id} className="relative">
              {/* Player Info Row */}
              <div className="flex items-center justify-between text-xs mb-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-base leading-none">{player.avatar}</span>
                  <span
                    className={`font-bold ${
                      player.isLocal ? "text-amber-300" : "text-slate-200"
                    }`}
                  >
                    {player.nickname} {player.isLocal && "(YOU)"}
                  </span>
                  {player.rank && (
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40">
                      {player.rank === 1
                        ? "🥇 1st"
                        : player.rank === 2
                        ? "🥈 2nd"
                        : player.rank === 3
                        ? "🥉 3rd"
                        : `#${player.rank}`}
                    </span>
                  )}
                </div>

                <div className="font-mono text-[11px] text-slate-400 flex items-center gap-2">
                  {player.currentWord && !isFinished && (
                    <span className="text-sky-300 bg-sky-500/10 px-1.5 py-0.2 rounded border border-sky-400/20">
                      {player.currentWord}
                    </span>
                  )}
                  {isFinished ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <Trophy className="w-3 h-3" />
                      {player.finishedTime}s ({player.stepsCount} steps)
                    </span>
                  ) : (
                    <span>{player.stepsCount} steps</span>
                  )}
                </div>
              </div>

              {/* Progress Track Bar */}
              <div className="relative h-3 w-full rounded-full bg-slate-950/80 border border-white/10 overflow-hidden shadow-inner">
                {/* Track guides */}
                <div className="absolute inset-0 flex justify-between px-2 items-center pointer-events-none opacity-20">
                  <div className="w-0.5 h-full bg-white/40" />
                  <div className="w-0.5 h-full bg-white/40" />
                  <div className="w-0.5 h-full bg-white/40" />
                </div>

                {/* Progress Fill */}
                <div
                  className={`h-full rounded-full transition-all duration-300 ease-out ${
                    isFinished
                      ? "bg-gradient-to-r from-emerald-500 to-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.5)]"
                      : player.isLocal
                      ? "bg-gradient-to-r from-sky-500 to-indigo-500"
                      : "bg-gradient-to-r from-slate-600 to-slate-400"
                  }`}
                  style={{ width: `${Math.max(4, progressPercent)}%` }}
                />

                {/* Moving Racer Indicator */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 -ml-2 text-xs transition-all duration-300 ease-out select-none pointer-events-none drop-shadow"
                  style={{ left: `${Math.min(96, Math.max(2, progressPercent))}%` }}
                >
                  {isFinished ? "🏁" : player.avatar}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

