"use client";

import React, { useEffect } from "react";
import confetti from "canvas-confetti";
import { Trophy, Medal, RotateCcw, LogOut, ArrowRight, Sparkles } from "lucide-react";
import { RaceRoomState } from "@/lib/realtimeRace";

interface RacePodiumModalProps {
  isOpen: boolean;
  roomState: RaceRoomState;
  isHost: boolean;
  onRematch: () => void;
  onLeave: () => void;
}

export const RacePodiumModal: React.FC<RacePodiumModalProps> = ({
  isOpen,
  roomState,
  isHost,
  onRematch,
  onLeave,
}) => {
  useEffect(() => {
    if (isOpen) {
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.6 },
        colors: ["#f59e0b", "#38bdf8", "#10b981", "#a855f7"],
      });
    }
  }, [isOpen]);

  if (!isOpen || roomState.status !== "podium") return null;

  // Sort players by rank (1st first), then by steps/finished status
  const sortedPlayers = [...roomState.players].sort((a, b) => {
    if (a.rank !== null && b.rank !== null) return a.rank - b.rank;
    if (a.rank !== null) return -1;
    if (b.rank !== null) return 1;
    return a.stepsCount - b.stepsCount;
  });

  const winner = roomState.winner || sortedPlayers[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-pop">
      <div className="w-full max-w-md rounded-3xl bg-[#0B101E]/95 backdrop-blur-2xl border border-amber-400/50 shadow-[0_20px_70px_rgba(0,0,0,0.9),0_0_40px_rgba(245,158,11,0.25)] p-6 text-center text-slate-100 relative">
        {/* Trophy Header */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 flex items-center justify-center shadow-lg shadow-amber-500/35 mb-3 animate-bounce">
          <Trophy className="w-9 h-9 text-slate-950" />
        </div>

        <h2 className="text-2xl font-black text-white tracking-wide">RACE FINISHED!</h2>
        <p className="text-xs font-bold text-amber-400 mt-1 uppercase tracking-widest">
          {winner ? `${winner.nickname} Won the Race!` : "Match Complete!"}
        </p>

        {/* Word Ladder Solved Banner */}
        <div className="my-3 px-4 py-1.5 rounded-xl bg-white/5 border border-white/10 inline-flex items-center gap-2 font-mono text-xs">
          <span className="text-white font-bold">{roomState.startWord}</span>
          <span className="text-sky-400">➔</span>
          <span className="text-amber-300 font-bold">{roomState.targetWord}</span>
        </div>

        {/* Podium Standings List */}
        <div className="space-y-2 my-4">
          {sortedPlayers.map((player, idx) => {
            const isWinner = player.rank === 1;
            const isLocal = player.isLocal;

            return (
              <div
                key={player.id}
                className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
                  isWinner
                    ? "bg-amber-500/15 border-amber-400/60 shadow-[0_0_15px_rgba(245,158,11,0.2)]"
                    : "bg-[#0F1629]/80 border-white/10"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-xl bg-white/10 flex items-center justify-center font-black text-xs font-mono">
                    {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`}
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>{player.avatar}</span>
                      <span className={isLocal ? "text-amber-300" : ""}>{player.nickname}</span>
                      {isLocal && (
                        <span className="text-[9px] uppercase px-1 rounded bg-amber-400/20 text-amber-300">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {player.finishedTime !== null ? `Finished in ${player.finishedTime}s` : "In progress"}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-sky-300">
                    {player.stepsCount} steps
                  </div>
                  {isWinner && (
                    <div className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">
                      Winner 👑
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Host Rematch Controls / Guest Waiting */}
        <div className="pt-2 space-y-2">
          {isHost ? (
            <button
              onClick={onRematch}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:brightness-110 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/30 transition-all active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-slate-950" />
              <span>Play Next Race (Rematch)</span>
            </button>
          ) : (
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-400 flex items-center justify-center gap-2 animate-pulse">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Waiting for host to start next round...</span>
            </div>
          )}

          <button
            onClick={onLeave}
            className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave Race Room</span>
          </button>
        </div>
      </div>
    </div>
  );
};

