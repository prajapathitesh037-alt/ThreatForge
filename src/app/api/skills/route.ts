import { NextResponse } from "next/server";
import { getAllSkills } from "@/skills";

export async function GET() {
  const skills = getAllSkills();
  return NextResponse.json({ skills }, { status: 200 });
}
