import { NextResponse } from "next/server";
import { analyzeWithDecode } from "./service";
import type { DecodeRequest } from "./types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<DecodeRequest>;
    const input = typeof body.input === "string" ? body.input.trim() : "";

    if (!input) {
      return NextResponse.json(
        { error: "Please provide a CVE ID, code snippet, or stack trace to decode." },
        { status: 400 }
      );
    }

    if (input.length > 15000) {
      return NextResponse.json(
        { error: "Input exceeds 15,000 characters. Please submit a focused snippet." },
        { status: 400 }
      );
    }

    const depth = body.depth === "eli5" ? "eli5" : "technical";
    const result = await analyzeWithDecode({
      input,
      depth,
      inputType: body.inputType,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[Decode API Error]", error);
    return NextResponse.json(
      { error: "Failed to analyze input safely. Please try again." },
      { status: 500 }
    );
  }
}
