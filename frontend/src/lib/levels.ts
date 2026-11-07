import { WordLength } from "./gameEngine";

export interface CuratedLevel {
  id: number;
  start: string;
  target: string;
  wordLength: WordLength;
  optimalSteps: number;
  difficulty: "easy" | "medium" | "hard";
  title?: string;
}

export const CURATED_LEVELS: CuratedLevel[] = [
  { id: 1,  start: "CAT",   target: "DOG",   wordLength: 3, optimalSteps: 3, difficulty: "easy",   title: "Puppy Love" },
  { id: 2,  start: "SUN",   target: "ICE",   wordLength: 3, optimalSteps: 8, difficulty: "medium", title: "Thaw Out" },
  { id: 3,  start: "COLD",  target: "WARM",  wordLength: 4, optimalSteps: 4, difficulty: "easy",   title: "Springtime" },
  { id: 4,  start: "HEAD",  target: "TAIL",  wordLength: 4, optimalSteps: 5, difficulty: "medium", title: "Coin Flip" },
  { id: 5,  start: "FIRE",  target: "BURN",  wordLength: 4, optimalSteps: 5, difficulty: "medium", title: "Wildfire" },
  { id: 6,  start: "BOOK",  target: "READ",  wordLength: 4, optimalSteps: 4, difficulty: "easy",   title: "Library" },
  { id: 7,  start: "LION",  target: "BEAR",  wordLength: 4, optimalSteps: 5, difficulty: "hard",   title: "Wild Safari" },
  { id: 8,  start: "CLOCK", target: "TRAIN", wordLength: 5, optimalSteps: 6, difficulty: "medium", title: "Commute" },
  { id: 9,  start: "BREAD", target: "DRINK", wordLength: 5, optimalSteps: 7, difficulty: "medium", title: "Breakfast" },
  { id: 10, start: "HEART", target: "SMART", wordLength: 5, optimalSteps: 5, difficulty: "medium", title: "Brain & Heart" },
  { id: 11, start: "SMILE", target: "SPACE", wordLength: 5, optimalSteps: 4, difficulty: "medium", title: "Cosmic Grin" },
  { id: 12, start: "BLACK", target: "WHITE", wordLength: 5, optimalSteps: 7, difficulty: "hard",   title: "Monochrome" },
  { id: 13, start: "WATER", target: "JUICE", wordLength: 5, optimalSteps: 5, difficulty: "hard",   title: "Refreshment" },
  { id: 14, start: "SHORE", target: "BOARD", wordLength: 5, optimalSteps: 6, difficulty: "hard",   title: "Surfboard" },
  { id: 15, start: "HOUSE", target: "LIGHT", wordLength: 5, optimalSteps: 12, difficulty: "hard",  title: "Lighthouse" },
];

