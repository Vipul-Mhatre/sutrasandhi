import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { runEvaluation } from "@/scripts/eval";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rerun = searchParams.get("rerun") === "true";

  const resultsPath = path.join(process.cwd(), "data", "eval", "results.json");

  if (!rerun && fs.existsSync(resultsPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(resultsPath, "utf-8"));
      return NextResponse.json(data);
    } catch {
      // Fallback to recalculating
    }
  }

  const result = await runEvaluation();
  return NextResponse.json(result);
}

export async function POST() {
  const result = await runEvaluation();
  return NextResponse.json(result);
}
