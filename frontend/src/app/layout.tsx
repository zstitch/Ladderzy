import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Word Ladder PRO | 4-Letter Word Puzzle & BFS Solver",
  description:
    "Transform starting words into target words one letter at a time using BFS pathfinding. Guaranteed solvable puzzles, intelligent hints, and themed word lists.",
  keywords: [
    "word ladder",
    "word game",
    "puzzle game",
    "BFS algorithm",
    "word puzzle",
    "vocabulary game",
    "word ladder solver",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full">
      <body className="min-h-full bg-[#0B0E17] text-slate-100 antialiased selection:bg-amber-500 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
