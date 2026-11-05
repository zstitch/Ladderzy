import { NextRequest, NextResponse } from "next/server";
import { solvePuzzle } from "@/lib/gameEngine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { start_word, target_word } = body;
    const result = solvePuzzle(start_word || "", target_word || "");
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error solving puzzle";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
