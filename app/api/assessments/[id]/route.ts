import { NextResponse } from "next/server";
import { calculatePortfolioExposure } from "@/src/server/assessment/exposure";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await params;

  try {
    const report = await calculatePortfolioExposure(eventId || "evt-ecl-2026");
    return NextResponse.json(report);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
