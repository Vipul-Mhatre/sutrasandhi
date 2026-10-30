import { NextResponse } from "next/server";
import { closeRemediationItem } from "@/src/server/pipeline/action-plan";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: remediationId } = await params;
  const body = await request.json().catch(() => ({}));
  const closedBy = body.closedBy || "Meera Nair (Head of Regulatory Compliance)";

  try {
    const result = await closeRemediationItem(remediationId, closedBy);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
