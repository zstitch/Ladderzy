import { NextRequest, NextResponse } from "next/server";
import { validateMove } from "@/lib/gameEngine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { current_word, next_word, target_word } = body;
    const result = validateMove(current_word || "", next_word || "", target_word);
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error validating move";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
