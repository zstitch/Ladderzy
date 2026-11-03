"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Mail,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Zap,
  LogOut,
  ArrowRight,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";

export interface PlayerProfile {
  id: string;
  nickname: string;
  avatar: string;
  email?: string;
  isGuest: boolean;
}

const AVAILABLE_AVATARS = ["⚡", "🔥", "🧠", "👑", "🚀", "🎯"];

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: PlayerProfile | null;
  onUserChange: (user: PlayerProfile | null) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUserChange,
}) => {
  const [nickname, setNickname] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState("⚡");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Sync state with currentUser when opened
  useEffect(() => {
    if (isOpen) {
      if (currentUser) {
        setNickname(currentUser.nickname);
        setSelectedAvatar(currentUser.avatar || "⚡");
      } else {
        setNickname("");
        setSelectedAvatar("⚡");
      }
      setStatusMessage(null);
    }
  }, [isOpen, currentUser]);

  // Handle ESC key to dismiss
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // ── OPTION 1: QUICK GUEST HANDLE ──────────────────────────────────────────
  const handleGuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNick = nickname.trim();
    if (!cleanNick) {
      setStatusMessage({
        type: "error",
        text: "Please enter a nickname or player handle.",
      });
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);

    let assignedId = currentUser?.id || `guest-${Date.now()}`;

    // Attempt anonymous sign-in in Supabase if configured
    if (isSupabaseConfigured && supabase) {
      try {
        const { data } = await supabase.auth.signInAnonymously({
          options: {
            data: {
              nickname: cleanNick,
              avatar: selectedAvatar,
            },
          },
        });
        if (data?.user?.id) {
          assignedId = data.user.id;
        }
      } catch {
        // Fallback to local guest gracefully
      }
    }

    const newProfile: PlayerProfile = {
      id: assignedId,
      nickname: cleanNick,
      avatar: selectedAvatar,
      isGuest: true,
    };

    // Save locally
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("wordladder_user", JSON.stringify(newProfile));
      } catch {}
    }

    onUserChange(newProfile);
    setIsLoading(false);
    onClose();
  };

  // ── OPTION 2: EMAIL MAGIC LINK ────────────────────────────────────
  const handleMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setStatusMessage({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setStatusMessage({
        type: "error",
        text: "Supabase cloud is not configured yet. Please check .env.local keys.",
      });
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          emailRedirectTo:
            typeof window !== "undefined" ? window.location.origin : undefined,
          data: {
            nickname: nickname.trim() || cleanEmail.split("@")[0],
            avatar: selectedAvatar,
          },
        },
      });

      setIsLoading(false);

      if (error) {
        setStatusMessage({ type: "error", text: error.message });
      } else {
        setStatusMessage({
          type: "success",
          text: "Magic link dispatched! Check your inbox to log in.",
        });
        setEmail("");
      }
    } catch (err: any) {
      setIsLoading(false);
      setStatusMessage({
        type: "error",
        text: err?.message || "Failed to dispatch magic link.",
      });
    }
  };

  // ── OPTION 3: GOOGLE OAUTH ────────────────────────────────────────
  const handleGoogleSignIn = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setStatusMessage({
        type: "error",
        text: "Supabase cloud is not configured yet. Please check .env.local keys.",
      });
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo:
            typeof window !== "undefined" ? window.location.origin : undefined,
        },
      });

      if (error) {
        setStatusMessage({ type: "error", text: error.message });
        setIsLoading(false);
      }
    } catch (err: any) {
      setIsLoading(false);
      setStatusMessage({
        type: "error",
        text: err?.message || "Google sign in error.",
      });
    }
  };

  // ── SIGN OUT / RESET PROFILE ──────────────────────────────────────
  const handleSignOut = async () => {
    setIsLoading(true);
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {}
    }
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("wordladder_user");
      } catch {}
    }
    onUserChange(null);
    setNickname("");
    setIsLoading(false);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-pop"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-slate-900/95 backdrop-blur-2xl border border-cyan-500/30 shadow-[0_20px_70px_rgba(0,0,0,0.9),0_0_40px_rgba(6,182,212,0.18)] p-6 text-slate-100 relative"
      >
        {/* Dismiss Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          title="Close (Esc)"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-cyan-950/60 border border-cyan-500/40 text-cyan-400 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Zap className="w-6 h-6 text-cyan-400 fill-cyan-400/20" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white tracking-wide">
              PLAYER IDENTITY & CLOUD SYNC
            </h2>
            <p className="text-[11px] text-slate-400 leading-snug">
              Save your scores, climb the global leaderboard & challenge friends.
            </p>
          </div>
        </div>

        {/* Active Profile Status Badge */}
        {currentUser && (
          <div className="p-3 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">{currentUser.avatar}</span>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>{currentUser.nickname}</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono font-bold">
                    {currentUser.isGuest ? "GUEST" : "CLOUD"}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400">
                  {currentUser.email || "Active on this device"}
                </div>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              disabled={isLoading}
              className="py-1 px-2.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 text-[11px] font-bold border border-white/10 hover:border-rose-400/40 transition-all flex items-center gap-1 cursor-pointer"
              title="Reset profile or sign out"
            >
              <LogOut className="w-3 h-3" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        {/* Status Message (Alert Banner) */}
        {statusMessage && (
          <div
            className={`p-3 rounded-2xl border mb-4 text-xs flex items-start gap-2.5 animate-pop ${
              statusMessage.type === "success"
                ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                : "bg-rose-500/15 border-rose-400/40 text-rose-300"
            }`}
          >
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <span className="leading-relaxed">{statusMessage.text}</span>
          </div>
        )}

        {/* ── OPTION 1: QUICK GUEST HANDLE (Primary & Fastest) ────────────── */}
        <form onSubmit={handleGuestSubmit} className="space-y-3 mb-4">
          <div className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>1-Click Play (Choose Handle & Badge)</span>
          </div>

          {/* Nickname Input */}
          <div>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Enter handle (e.g. Zeynep)..."
              maxLength={16}
              className="w-full bg-slate-950/80 border border-slate-700/60 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-slate-100 placeholder-slate-500 rounded-xl px-4 py-3 text-sm transition-all font-medium"
            />
          </div>

          {/* Selectable Avatar Badges */}
          <div>
            <label className="block text-xs font-semibold tracking-wider text-slate-400 mb-1.5 uppercase">
              SELECT AVATAR BADGE
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {AVAILABLE_AVATARS.map((av) => (
                <button
                  type="button"
                  key={av}
                  onClick={() => setSelectedAvatar(av)}
                  className={`h-11 rounded-xl text-lg flex items-center justify-center transition-all cursor-pointer ${
                    selectedAvatar === av
                      ? "border-cyan-400 ring-2 ring-cyan-500/40 bg-cyan-950/40 shadow-[0_0_12px_rgba(6,182,212,0.35)] scale-105"
                      : "bg-slate-950/60 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/60"
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          {/* Continue as Guest Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-50 text-sm"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
            ) : (
              <>
                <span>Continue as Guest</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-slate-800" />
          <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
            OR SYNC ACROSS DEVICES
          </span>
          <div className="flex-1 h-px bg-slate-800" />
        </div>

        {/* ── OPTION 2: EMAIL MAGIC LINK ──────────────────────────────────── */}
        <form onSubmit={handleMagicLinkSubmit} className="space-y-2 mb-3">
          <div className="relative flex items-center">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email to sync cloud stats..."
              className="w-full bg-slate-950/80 border border-slate-700/60 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-slate-100 placeholder-slate-500 rounded-xl pl-10 pr-44 py-3 text-sm transition-all font-mono"
            />
            <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 pointer-events-none" />
            <button
              type="submit"
              disabled={isLoading}
              className="absolute right-1.5 top-1.5 bottom-1.5 px-3.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-all disabled:opacity-50 cursor-pointer flex items-center gap-1.5 shadow-sm"
            >
              {isLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <span>Send Magic Link ✨</span>
              )}
            </button>
          </div>
        </form>

        {/* ── OPTION 3: GOOGLE OAUTH ──────────────────────────────────────── */}
        <button
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          className="w-full bg-slate-900/80 hover:bg-slate-800/80 border border-slate-700/80 hover:border-slate-500 text-slate-200 transition-all shadow-sm rounded-xl py-3 px-4 font-bold text-xs flex items-center justify-center gap-2.5 active:scale-95 cursor-pointer disabled:opacity-50"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-white" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
          )}
          <span>Continue with Google</span>
        </button>
      </div>
    </div>
  );
};
