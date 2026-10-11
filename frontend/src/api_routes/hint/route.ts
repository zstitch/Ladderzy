import { NextRequest, NextResponse } from "next/server";
import { getHint } from "@/lib/gameEngine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { current_word, target_word } = body;
    const hint = getHint(current_word || "", target_word || "");
    return NextResponse.json(hint);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error getting hint";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
