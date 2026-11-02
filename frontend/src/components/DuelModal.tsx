"use client";

import React, { useState, useEffect } from "react";
import { Swords, Copy, Check, Link2, MessageSquare, ArrowRight, X, AlertCircle } from "lucide-react";
import { encodeDuelCode, decodeDuelCode, formatDuelCard, DecodedDuel } from "@/lib/duelCodec";
import { WordLength } from "@/lib/api";

interface DuelModalProps {
  isOpen: boolean;
  onClose: () => void;
  startWord: string;
  targetWord: string;
  wordLength: WordLength;
  score: number;
  initialTab?: "share" | "join";
  onJoinDuel: (duel: DecodedDuel) => void;
}

export const DuelModal: React.FC<DuelModalProps> = ({
  isOpen,
  onClose,
  startWord,
  targetWord,
  wordLength,
  score,
  initialTab = "share",
  onJoinDuel,
}) => {
  const [activeTab, setActiveTab] = useState<"share" | "join">(initialTab);
  const [roomCodeInput, setRoomCodeInput] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<"code" | "link" | "card" | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setRoomCodeInput("");
      setErrorMessage(null);
      setCopiedType(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  // Generate current room code
  const currentRoomCode = encodeDuelCode(startWord, targetWord, score) || "DUEL4U";
  const originUrl = typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";
  const shortLink = `${originUrl}?duel=${currentRoomCode}`;

  const handleCopy = (type: "code" | "link" | "card", textToCopy: string) => {
    navigator.clipboard.writeText(textToCopy);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2500);
  };

  const handleJoinSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    const decoded = decodeDuelCode(roomCodeInput);
    if (!decoded) {
      setErrorMessage("Invalid room code. Please enter a valid 6-character code (e.g. 10HGU4) or word pair.");
      return;
    }
    onJoinDuel(decoded);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-pop">
      <div className="w-full max-w-md rounded-3xl bg-[#0B101E]/95 backdrop-blur-2xl border border-sky-400/40 shadow-[0_20px_70px_rgba(0,0,0,0.9),0_0_40px_rgba(56,189,248,0.25)] p-6 text-slate-100 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/30">
            <Swords className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white tracking-wide">FRIEND DUEL ROOM</h2>
            <p className="text-[11px] font-bold text-sky-400 uppercase tracking-widest">
              Jackbox-Style 6-Digit Codes
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0F1629]/90 border border-white/10 mb-5">
          <button
            onClick={() => { setActiveTab("share"); setErrorMessage(null); }}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "share"
                ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Share My Duel</span>
          </button>
          <button
            onClick={() => { setActiveTab("join"); setErrorMessage(null); }}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "join"
                ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>Join Room Code</span>
          </button>
        </div>

        {/* TAB 1: SHARE DUEL */}
        {activeTab === "share" && (
          <div className="space-y-4">
            {/* Big Room Code Display */}
            <div className="p-4 rounded-2xl bg-[#0F172A]/80 border border-sky-400/30 text-center relative overflow-hidden group">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
                Your 6-Character Room Code
              </div>
              <div className="text-3xl font-black font-mono tracking-[0.25em] text-sky-300 drop-shadow-[0_0_12px_rgba(56,189,248,0.5)] my-1">
                {currentRoomCode}
              </div>
              <div className="text-xs text-slate-400 font-medium mt-1">
                <span className="font-mono font-bold text-white">{startWord}</span> ➔{" "}
                <span className="font-mono font-bold text-amber-300">{targetWord}</span> • Target:{" "}
                <span className="font-mono font-bold text-sky-300">{score} pts</span>
              </div>
            </div>

            {/* Copy Actions Grid */}
            <div className="grid grid-cols-3 gap-2">
              {/* Copy Code */}
              <button
                onClick={() => handleCopy("code", currentRoomCode)}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-center transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-1.5"
              >
                {copiedType === "code" ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4 text-sky-400" />
                )}
                <span className="text-[11px] font-bold text-slate-200">
                  {copiedType === "code" ? "Copied!" : "Copy Code"}
                </span>
              </button>

              {/* Copy Short Link */}
              <button
                onClick={() => handleCopy("link", shortLink)}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-center transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-1.5"
              >
                {copiedType === "link" ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Link2 className="w-4 h-4 text-amber-400" />
                )}
                <span className="text-[11px] font-bold text-slate-200">
                  {copiedType === "link" ? "Copied!" : "Short Link"}
                </span>
              </button>

              {/* Copy Invite Card */}
              <button
                onClick={() =>
                  handleCopy(
                    "card",
                    formatDuelCard(currentRoomCode, startWord, targetWord, score, wordLength, originUrl)
                  )
                }
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-center transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-1.5"
              >
                {copiedType === "card" ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <MessageSquare className="w-4 h-4 text-purple-400" />
                )}
                <span className="text-[11px] font-bold text-slate-200">
                  {copiedType === "card" ? "Copied!" : "Chat Card"}
                </span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400 text-center leading-relaxed">
              Tell your friend to click <strong className="text-white">"Join Code"</strong> and enter{" "}
              <strong className="text-sky-300 font-mono">#{currentRoomCode}</strong> on their device.
            </p>
          </div>
        )}

        {/* TAB 2: JOIN DUEL */}
        {activeTab === "join" && (
          <form onSubmit={handleJoinSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 text-left">
                Enter 6-Character Room Code or Word Pair:
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={roomCodeInput}
                  onChange={(e) => {
                    setRoomCodeInput(e.target.value.toUpperCase());
                    setErrorMessage(null);
                  }}
                  placeholder="e.g. 10HGU4 or LADS-OOZE"
                  maxLength={12}
                  className="w-full px-4 py-3.5 rounded-2xl bg-[#0F172A] border border-white/15 focus:border-sky-400 focus:outline-none text-white font-mono font-black text-center text-xl tracking-[0.2em] uppercase placeholder:text-slate-600 placeholder:text-sm placeholder:tracking-normal placeholder:font-sans transition-all"
                  autoFocus
                />
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-300 text-xs flex items-center gap-2 animate-pop">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-sky-500 hover:brightness-110 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-500/25 transition-all active:scale-95 cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              <span>Enter Duel Room</span>
            </button>

            <p className="text-[11px] text-slate-400 text-center">
              Type the 6-character code your friend shared to play their exact puzzle and beat their score!
            </p>
          </form>
        )}
      </div>
    </div>
  );
};

