import { NextResponse } from "next/server";
import { SYNTHETIC_SCENARIOS } from "./scenarios";
import { analyzeSyntheticLogs } from "./service";

export async function GET() {
  return NextResponse.json({ scenarios: SYNTHETIC_SCENARIOS }, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { logs?: unknown };
    const logs = typeof body.logs === "string" ? body.logs : "";

    if (!logs.trim()) {
      return NextResponse.json(
        { error: "Please paste sample or synthetic log lines to analyze." },
        { status: 400 }
      );
    }

    if (logs.length > 40000) {
      return NextResponse.json(
        { error: "Sample log payload exceeds 40,000 characters." },
        { status: 400 }
      );
    }

    const result = await analyzeSyntheticLogs(logs);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[Watch API Error]", error);
    return NextResponse.json(
      { error: "Failed to analyze synthetic logs." },
      { status: 500 }
    );
  }
}
