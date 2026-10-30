import { NextResponse } from "next/server";
import { generatePolicyRedraft } from "@/src/server/pipeline/redraft";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const policyId = searchParams.get("policyId") || "pol-credit-risk";

  try {
    const report = await generatePolicyRedraft(policyId);
    return NextResponse.json(report);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
