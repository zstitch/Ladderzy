import { NextRequest, NextResponse } from "next/server";
import { generateRandomPuzzle } from "@/lib/gameEngine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const difficulty = body.difficulty || "medium";
    const theme = body.theme || null;
    const puzzle = generateRandomPuzzle(difficulty, theme);
    return NextResponse.json(puzzle);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error generating puzzle";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
