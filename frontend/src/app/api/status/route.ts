import { NextResponse } from "next/server";
import { THEMES_LIST } from "@/lib/gameEngine";
import wordData from "@/data/wordData.json";

export async function GET() {
  return NextResponse.json({
    status: "online",
    total_words: (wordData.common_words as string[]).length,
    themes: THEMES_LIST,
    difficulties: ["easy", "medium", "hard"],
  });
}
