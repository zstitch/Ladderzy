"use client";

import React, { useRef, useEffect } from "react";
import { ArrowDown, Check, AlertCircle, Flag, Target } from "lucide-react";

interface WordLadderProps {
  startWord: string;
  targetWord: string;
  path: string[];
  currentInput: string[];
  inputRef: React.MutableRefObject<HTMLInputElement | null>;
  focusedIndex: number;
  onInputChange: (index: number, char: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>, index: number) => void;
  onFocusBox: (index: number) => void;
  onSubmit: () => void;
  errorMessage: string | null;
  shakeInput: boolean;
  maxMoves: number;
  movesLeft: number;
  isWon: boolean;
  isGameOver: boolean;
}

export const WordLadder: React.FC<WordLadderProps> = ({
  startWord,
  targetWord,
  path,
  currentInput,
  inputRef,
  focusedIndex,
  onInputChange,
  onKeyDown,
  onFocusBox,
  onSubmit,
  errorMessage,
  shakeInput,
  maxMoves,
  movesLeft,
  isWon,
  isGameOver,
}) => {
  const currentWord = path[path.length - 1] || startWord;
  const inputBoxesRef = useRef<(HTMLInputElement | null)[]>([]);

  // Find which letter changed between word A and word B
  const getDiffIndex = (prev: string, curr: string): number => {
    if (!prev || !curr || prev.length !== 4 || curr.length !== 4) return -1;
    for (let i = 0; i < 4; i++) {
      if (prev[i].toUpperCase() !== curr[i].toUpperCase()) return i;
    }
    return -1;
  };

  useEffect(() => {
    // Focus the active box
    if (!isWon && !isGameOver && inputBoxesRef.current[focusedIndex]) {
      inputBoxesRef.current[focusedIndex]?.focus();
    }
  }, [focusedIndex, isWon, isGameOver]);

  return (
    <div className="relative w-full max-w-md mx-auto my-4 sm:my-6 flex flex-col items-center">
      {/* Decorative vertical ladder rails */}
      <div className="ladder-rail-left hidden sm:block" />
      <div className="ladder-rail-right hidden sm:block" />

      {/* START WORD RUNG */}
      <div className="w-full flex flex-col items-center mb-3">
        <div className="flex items-center gap-2 mb-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
          <Flag className="w-3.5 h-3.5" />
          <span>Starting Word</span>
        </div>
        <div className="flex items-center justify-center gap-2 sm:gap-3 p-2.5 rounded-2xl bg-cyan-950/40 border-2 border-cyan-500/50 shadow-lg shadow-cyan-500/10 neon-glow-cyan w-full">
          {startWord.split("").map((letter, idx) => (
            <div
              key={`start-${idx}`}
              className="w-12 h-14 sm:w-14 sm:h-16 rounded-xl bg-gradient-to-b from-cyan-600 to-cyan-800 text-white font-black text-2xl sm:text-3xl flex items-center justify-center shadow-inner tracking-wider select-none border border-cyan-400/30"
            >
              {letter}
            </div>
          ))}
        </div>
      </div>

      {/* COMPLETED STEPS IN THE LADDER */}
      {path.slice(1).map((word, stepIdx) => {
        const prevWord = path[stepIdx];
        const changedIndex = getDiffIndex(prevWord, word);
        const stepNum = stepIdx + 1;

        return (
          <div
            key={`step-${stepIdx}-${word}`}
            className="w-full flex flex-col items-center my-2 animate-pop"
          >
            {/* Step rung connector */}
            <div className="h-4 w-0.5 bg-slate-700 my-0.5 relative">
              <div className="absolute -left-1 top-1 w-2.5 h-0.5 bg-slate-600" />
            </div>

            <div className="w-full flex items-center justify-between px-2 mb-1 text-[11px] font-semibold text-slate-400">
              <span className="bg-slate-800/80 px-2 py-0.5 rounded-full border border-slate-700/60 text-slate-300">
                Move #{stepNum}
              </span>
              <span className="text-emerald-400 flex items-center gap-1 font-medium">
                <Check className="w-3 h-3" /> Valid move
              </span>
            </div>

            <div className="flex items-center justify-center gap-2 sm:gap-3 p-2 rounded-xl bg-slate-900/90 border border-slate-800 w-full shadow-md">
              {word.split("").map((letter, letterIdx) => {
                const isChanged = letterIdx === changedIndex;
                return (
                  <div
                    key={`step-${stepIdx}-${letterIdx}`}
                    className={`w-11 h-13 sm:w-13 sm:h-15 rounded-xl font-black text-xl sm:text-2xl flex items-center justify-center select-none transition-all ${
                      isChanged
                        ? "bg-gradient-to-b from-amber-500 to-amber-700 text-white border-2 border-amber-300 shadow-md shadow-amber-500/30 scale-105"
                        : "bg-slate-800 text-slate-300 border border-slate-700/60"
                    }`}
                  >
                    {letter}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* ACTIVE INPUT RUNG (When game is still active) */}
      {!isWon && !isGameOver && (
        <div
          className={`w-full flex flex-col items-center my-3 transition-transform ${
            shakeInput ? "animate-shake" : ""
          }`}
        >
          {/* Connector down to active input */}
          <div className="h-4 w-0.5 bg-indigo-500/60 my-0.5 relative">
            <div className="absolute -left-1 top-1 w-2.5 h-0.5 bg-indigo-400" />
          </div>

          <div className="w-full flex items-center justify-between px-2 mb-1.5 text-xs font-semibold">
            <span className="text-indigo-300 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping inline-block" />
              Enter Next Move ({movesLeft} moves left)
            </span>
            <span className="text-slate-400 text-[11px]">Change 1 letter</span>
          </div>

          {/* 4 Interactive Letter Input Tiles */}
          <div className="flex items-center justify-center gap-2 sm:gap-3 p-2.5 rounded-2xl bg-indigo-950/40 border-2 border-indigo-500/60 shadow-xl shadow-indigo-500/10 w-full">
            {[0, 1, 2, 3].map((index) => {
              const char = currentInput[index] || "";
              const currentWordChar = currentWord[index] || "";
              const isModified = char !== "" && char.toUpperCase() !== currentWordChar.toUpperCase();
              const isFocused = focusedIndex === index;

              return (
                <div key={`input-${index}`} className="relative">
                  <input
                    ref={(el) => {
                      inputBoxesRef.current[index] = el;
                      if (index === 0) inputRef.current = el;
                    }}
                    type="text"
                    maxLength={1}
                    value={char}
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck="false"
                    onFocus={() => onFocusBox(index)}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase();
                      onInputChange(index, val ? val.slice(-1) : "");
                    }}
                    onKeyDown={(e) => onKeyDown(e, index)}
                    className={`w-12 h-14 sm:w-14 sm:h-16 rounded-xl text-center font-black text-2xl sm:text-3xl uppercase tracking-wider outline-none transition-all cursor-text select-all ${
                      isFocused
                        ? "bg-indigo-600 text-white border-2 border-white ring-4 ring-indigo-500/40 shadow-lg scale-105"
                        : isModified
                        ? "bg-amber-600 text-white border border-amber-400/80"
                        : "bg-slate-800 text-slate-200 border border-slate-700/80 hover:border-slate-500"
                    }`}
                  />
                  {/* Subtle indicator of current character if empty */}
                  {!char && (
                    <span className="absolute inset-0 flex items-center justify-center text-slate-600 font-bold text-lg pointer-events-none select-none">
                      {currentWordChar}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Error Message Toast */}
          {errorMessage && (
            <div className="mt-2.5 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-semibold animate-pop">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Submit Action Button */}
          <button
            onClick={onSubmit}
            className="mt-3.5 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <span>Submit Move</span>
            <ArrowDown className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* LADDER CONNECTOR TO TARGET */}
      <div className="h-5 w-0.5 bg-slate-700/80 my-1 relative">
        <div className="absolute -left-1 top-2 w-2.5 h-0.5 bg-slate-600" />
      </div>

      {/* TARGET WORD RUNG */}
      <div className="w-full flex flex-col items-center mt-1">
        <div className="flex items-center gap-2 mb-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
          <Target className="w-3.5 h-3.5" />
          <span>Target Word (Goal)</span>
        </div>
        <div className="flex items-center justify-center gap-2 sm:gap-3 p-2.5 rounded-2xl bg-amber-950/40 border-2 border-amber-500/50 shadow-lg shadow-amber-500/10 neon-glow-amber w-full">
          {targetWord.split("").map((letter, idx) => (
            <div
              key={`target-${idx}`}
              className="w-12 h-14 sm:w-14 sm:h-16 rounded-xl bg-gradient-to-b from-amber-600 to-amber-800 text-white font-black text-2xl sm:text-3xl flex items-center justify-center shadow-inner tracking-wider select-none border border-amber-400/30"
            >
              {letter}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
