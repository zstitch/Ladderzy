"use client";

import React, { useState, useEffect } from "react";
import {
  Swords,
  Copy,
  Check,
  Link2,
  MessageSquare,
  ArrowRight,
  X,
  AlertCircle,
  Users,
  Play,
  Sparkles,
  Zap,
} from "lucide-react";
import { WordLength } from "@/lib/api";
import { RacerPlayer, RaceRoomState } from "@/lib/realtimeRace";
import { encodeDuelCode, decodeDuelCode, formatDuelCard, DecodedDuel } from "@/lib/duelCodec";

interface LiveRaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomState: RaceRoomState;
  isHost: boolean;
  currentNickname: string;
  currentAvatar: string;
  onUpdateProfile: (nickname: string, avatar: string) => void;
  onCreateRoom: (wordLength: WordLength) => void;
  onJoinRoom: (code: string) => void;
  onStartRace: (wordLength: WordLength) => void;
  onLeaveRoom: () => void;
  // Offline fallback props
  startWord: string;
  targetWord: string;
  wordLength: WordLength;
  score: number;
  initialTab?: "host" | "join" | "offline";
  onJoinOfflineDuel: (duel: DecodedDuel) => void;
}

const AVATAR_OPTIONS = ["⚡", "🔥", "🚀", "👑", "🎯", "🦊", "🐯", "💎"];

export const LiveRaceModal: React.FC<LiveRaceModalProps> = ({
  isOpen,
  onClose,
  roomState,
  isHost,
  currentNickname,
  currentAvatar,
  onUpdateProfile,
  onCreateRoom,
  onJoinRoom,
  onStartRace,
  onLeaveRoom,
  startWord,
  targetWord,
  wordLength,
  score,
  initialTab = "host",
  onJoinOfflineDuel,
}) => {
  const [activeTab, setActiveTab] = useState<"host" | "join" | "offline">(initialTab);
  const [joinCodeInput, setJoinCodeInput] = useState<string>("");
  const [nicknameInput, setNicknameInput] = useState<string>(currentNickname || "Racer");
  const [selectedAvatar, setSelectedAvatar] = useState<string>(currentAvatar || "⚡");
  const [selectedWordLength, setSelectedWordLength] = useState<WordLength>(wordLength || 4);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<"code" | "link" | "card" | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setJoinCodeInput("");
      setErrorMessage(null);
      setCopiedType(null);
      if (currentNickname) setNicknameInput(currentNickname);
      if (currentAvatar) setSelectedAvatar(currentAvatar);
    }
  }, [isOpen, initialTab, currentNickname, currentAvatar]);

  if (!isOpen) return null;

  const originUrl =
    typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";
  const liveRoomCode = roomState.code || "RACE49";
  const liveShortLink = `${originUrl}?room=${liveRoomCode}`;

  // Offline deterministic fallback code
  const offlineRoomCode = encodeDuelCode(startWord, targetWord, score) || "DUEL4U";
  const offlineShortLink = `${originUrl}?duel=${offlineRoomCode}`;

  const handleCopy = (type: "code" | "link" | "card", text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2500);
  };

  const handleJoinSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);

    const clean = joinCodeInput.toUpperCase().trim().replace(/^#/, "");
    if (!clean) {
      setErrorMessage("Please enter a room code.");
      return;
    }

    // Save profile update
    onUpdateProfile(nicknameInput.trim() || "Racer", selectedAvatar);

    // If it's a 6-character room code, join the live room
    if (/^[0-9A-Z]{4,8}$/.test(clean)) {
      onJoinRoom(clean);
      return;
    }

    // Check offline pair or fallback
    const offlineDecoded = decodeDuelCode(clean);
    if (offlineDecoded) {
      onJoinOfflineDuel(offlineDecoded);
      onClose();
      return;
    }

    setErrorMessage("Invalid code. Please enter a valid room code (e.g. RACE49).");
  };

  const handleCreateRoomClick = (len: WordLength) => {
    setSelectedWordLength(len);
    onUpdateProfile(nicknameInput.trim() || "Racer", selectedAvatar);
    onCreateRoom(len);
  };

  const isInLobby = roomState.status === "lobby" && roomState.code;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-pop">
      <div className="w-full max-w-lg rounded-3xl bg-[#0B101E]/95 backdrop-blur-2xl border border-sky-400/40 shadow-[0_20px_70px_rgba(0,0,0,0.9),0_0_40px_rgba(56,189,248,0.25)] p-6 text-slate-100 relative">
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
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 via-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/30">
            <Swords className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white tracking-wide">FRIEND RACE ROOM</h2>
            <p className="text-[11px] font-bold text-sky-400 uppercase tracking-widest flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-400" />
              Live Real-Time Multiplayer
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#0F1629]/90 border border-white/10 mb-5">
          <button
            onClick={() => {
              setActiveTab("host");
              setErrorMessage(null);
            }}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "host"
                ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Host Race</span>
          </button>
          <button
            onClick={() => {
              setActiveTab("join");
              setErrorMessage(null);
            }}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "join"
                ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>Join Code</span>
          </button>
          <button
            onClick={() => {
              setActiveTab("offline");
              setErrorMessage(null);
            }}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "offline"
                ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Offline Duel</span>
          </button>
        </div>

        {/* ── TAB 1: HOST RACE ROOM ── */}
        {activeTab === "host" && (
          <div className="space-y-4">
            {!isInLobby ? (
              // Step 1: Configure & Create
              <div className="space-y-4">
                {/* Word length buttons */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                    Select Puzzle Word Length:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {([3, 4, 5] as WordLength[]).map((len) => (
                      <button
                        key={len}
                        onClick={() => setSelectedWordLength(len)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-black transition-all cursor-pointer ${
                          selectedWordLength === len
                            ? "bg-sky-500/20 border-sky-400 text-sky-300 shadow-md shadow-sky-500/20"
                            : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                        }`}
                      >
                        {len} LETTERS
                      </button>
                    ))}
                  </div>
                </div>

                {/* Nickname & Avatar config */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Your Racer Name & Avatar:
                  </label>
                  <div className="flex gap-2">
                    {/* Avatar picker */}
                    <div className="flex items-center gap-1 bg-[#0F172A] border border-white/15 rounded-xl px-2">
                      {AVATAR_OPTIONS.slice(0, 4).map((av) => (
                        <button
                          key={av}
                          type="button"
                          onClick={() => setSelectedAvatar(av)}
                          className={`p-1.5 rounded-lg text-lg transition-transform cursor-pointer ${
                            selectedAvatar === av ? "scale-125 bg-white/20" : "opacity-60 hover:opacity-100"
                          }`}
                        >
                          {av}
                        </button>
                      ))}
                    </div>

                    <input
                      type="text"
                      value={nicknameInput}
                      onChange={(e) => setNicknameInput(e.target.value)}
                      placeholder="Your Nickname"
                      maxLength={15}
                      className="flex-1 px-3 py-2.5 rounded-xl bg-[#0F172A] border border-white/15 focus:border-sky-400 focus:outline-none text-white text-sm font-bold"
                    />
                  </div>
                </div>

                {/* Create Room Button */}
                <button
                  onClick={() => handleCreateRoomClick(selectedWordLength)}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-sky-500 hover:brightness-110 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-500/25 transition-all active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Create Live Race Room</span>
                </button>
              </div>
            ) : (
              // Step 2: In-Lobby Room Controls
              <div className="space-y-4">
                {/* Glowing Room Code Display */}
                <div className="p-4 rounded-2xl bg-[#0F172A]/90 border border-sky-400/40 text-center relative overflow-hidden">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-0.5">
                    Live Room Code
                  </div>
                  <div className="text-3xl font-black font-mono tracking-[0.25em] text-sky-300 drop-shadow-[0_0_12px_rgba(56,189,248,0.5)] my-1">
                    #{liveRoomCode}
                  </div>
                  <div className="text-xs text-slate-400 font-medium">
                    Mode: <strong className="text-white">{roomState.wordLength} Letters</strong> • Tell
                    friends to enter this code!
                  </div>
                </div>

                {/* Copy Actions Grid */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleCopy("code", liveRoomCode)}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-center transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-1"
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

                  <button
                    onClick={() => handleCopy("link", liveShortLink)}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-center transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-1"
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

                  <button
                    onClick={() =>
                      handleCopy(
                        "card",
                        `🏁 Join my Word Ladder Live Race!\nRoom Code: #${liveRoomCode}\n👉 Join: ${liveShortLink}`
                      )
                    }
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-center transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-1"
                  >
                    {copiedType === "card" ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <MessageSquare className="w-4 h-4 text-purple-400" />
                    )}
                    <span className="text-[11px] font-bold text-slate-200">
                      {copiedType === "card" ? "Copied!" : "Invite Card"}
                    </span>
                  </button>
                </div>

                {/* Connected Racers Roster */}
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-sky-400" /> Racers in Lobby:
                    </span>
                    <span className="text-sky-300 font-mono">{roomState.players.length} connected</span>
                  </div>

                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {roomState.players.map((p) => (
                      <div
                        key={p.id}
                        className="px-3 py-2 rounded-xl bg-[#0F172A] border border-white/10 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base leading-none">{p.avatar}</span>
                          <span className="font-bold text-white">
                            {p.nickname} {p.isLocal && "(YOU)"}
                          </span>
                          {p.isHost && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-300 font-bold">
                              HOST
                            </span>
                          )}
                        </div>
                        <span className="text-emerald-400 font-bold text-[10px] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          READY
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Host Start Button */}
                {isHost ? (
                  <button
                    onClick={() => {
                      onStartRace(selectedWordLength);
                      onClose();
                    }}
                    className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:brightness-110 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/30 transition-all active:scale-95 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-slate-950 text-slate-950" />
                    <span>START RACE NOW</span>
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-400 text-center animate-pulse">
                    Waiting for the host to start the race...
                  </div>
                )}

                <button
                  onClick={onLeaveRoom}
                  className="w-full py-2 text-xs font-bold text-slate-400 hover:text-rose-400 transition-colors cursor-pointer text-center"
                >
                  Leave Room & Return to Solo
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: JOIN WITH ROOM CODE ── */}
        {activeTab === "join" && (
          <form onSubmit={handleJoinSubmit} className="space-y-4">
            {/* Nickname & Avatar config */}
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Your Racer Name & Avatar:
              </label>
              <div className="flex gap-2">
                <div className="flex items-center gap-1 bg-[#0F172A] border border-white/15 rounded-xl px-2">
                  {AVATAR_OPTIONS.slice(0, 4).map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => setSelectedAvatar(av)}
                      className={`p-1.5 rounded-lg text-lg transition-transform cursor-pointer ${
                        selectedAvatar === av ? "scale-125 bg-white/20" : "opacity-60 hover:opacity-100"
                      }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={nicknameInput}
                  onChange={(e) => setNicknameInput(e.target.value)}
                  placeholder="Your Nickname"
                  maxLength={15}
                  className="flex-1 px-3 py-2.5 rounded-xl bg-[#0F172A] border border-white/15 focus:border-sky-400 focus:outline-none text-white text-sm font-bold"
                />
              </div>
            </div>

            {/* Room Code input */}
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Enter 6-Character Room Code:
              </label>
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => {
                  setJoinCodeInput(e.target.value.toUpperCase());
                  setErrorMessage(null);
                }}
                placeholder="e.g. RACE49"
                maxLength={10}
                className="w-full px-4 py-3.5 rounded-2xl bg-[#0F172A] border border-white/15 focus:border-sky-400 focus:outline-none text-white font-mono font-black text-center text-xl tracking-[0.2em] uppercase placeholder:text-slate-600 placeholder:text-sm placeholder:tracking-normal placeholder:font-sans transition-all"
                autoFocus
              />
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-300 text-xs flex items-center gap-2 animate-pop">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-sky-500 hover:brightness-110 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-500/25 transition-all active:scale-95 cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              <span>Enter Race Room</span>
            </button>

            <p className="text-[11px] text-slate-400 text-center">
              Type the code your friend shared to join their live room and race in real-time!
            </p>
          </form>
        )}

        {/* ── TAB 3: OFFLINE DUEL CODE ── */}
        {activeTab === "offline" && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#0F172A]/80 border border-sky-400/30 text-center">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
                Offline Challenge Code
              </div>
              <div className="text-3xl font-black font-mono tracking-[0.25em] text-sky-300 drop-shadow-[0_0_12px_rgba(56,189,248,0.5)] my-1">
                {offlineRoomCode}
              </div>
              <div className="text-xs text-slate-400 font-medium mt-1">
                <span className="font-mono font-bold text-white">{startWord}</span> ➔{" "}
                <span className="font-mono font-bold text-amber-300">{targetWord}</span> • Target:{" "}
                <span className="font-mono font-bold text-sky-300">{score} pts</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleCopy("code", offlineRoomCode)}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-center transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
              >
                {copiedType === "code" ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4 text-sky-400" />
                )}
                <span className="text-xs font-bold text-slate-200">
                  {copiedType === "code" ? "Copied!" : "Copy Code"}
                </span>
              </button>

              <button
                onClick={() => handleCopy("link", offlineShortLink)}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-center transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
              >
                {copiedType === "link" ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Link2 className="w-4 h-4 text-amber-400" />
                )}
                <span className="text-xs font-bold text-slate-200">
                  {copiedType === "link" ? "Copied!" : "Copy Link"}
                </span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400 text-center leading-relaxed">
              For playing asynchronously without an internet connection or real-time presence.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

