"use client";

import React from "react";
import { Delete, CornerDownLeft } from "lucide-react";
import { sounds } from "@/lib/soundEffects";

interface KeyboardProps {
  onCharClick: (char: string) => void;
  onBackspace: () => void;
  onEnter: () => void;
  disabled?: boolean;
}

const KEYBOARD_ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "BACKSPACE"],
];

export const Keyboard: React.FC<KeyboardProps> = ({
  onCharClick,
  onBackspace,
  onEnter,
  disabled = false,
}) => {
  return (
    <div className="w-full max-w-lg mx-auto p-2 sm:p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 shadow-xl my-4">
      {KEYBOARD_ROWS.map((row, rowIdx) => (
        <div key={`row-${rowIdx}`} className="flex justify-center gap-1 sm:gap-1.5 my-1">
          {row.map((key) => {
            const isEnter = key === "ENTER";
            const isBackspace = key === "BACKSPACE";
            const isSpecial = isEnter || isBackspace;

            return (
              <button
                key={key}
                disabled={disabled}
                onClick={() => {
                  sounds.playKeystroke();
                  if (isEnter) onEnter();
                  else if (isBackspace) onBackspace();
                  else onCharClick(key);
                }}
                className={`h-10 sm:h-12 rounded-lg font-bold text-xs sm:text-sm select-none transition-all active:scale-95 flex items-center justify-center ${
                  isSpecial
                    ? isEnter
                      ? "px-3 sm:px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[11px] sm:text-xs shadow-md shadow-indigo-600/30"
                      : "px-2.5 sm:px-3 bg-slate-700 hover:bg-slate-600 text-slate-200"
                    : "w-8 sm:w-10 bg-slate-800 hover:bg-slate-700 text-slate-100 hover:text-white border border-slate-700/60 shadow-sm"
                } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
              >
                {isEnter ? (
                  <span className="flex items-center gap-1">
                    <span>ENTER</span>
                    <CornerDownLeft className="w-3.5 h-3.5" />
                  </span>
                ) : isBackspace ? (
                  <Delete className="w-4 h-4 text-slate-300" />
                ) : (
                  key
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
};
