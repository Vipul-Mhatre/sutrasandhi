import { NextResponse } from "next/server";
import { attachEvidence } from "@/src/server/pipeline/action-plan";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: remediationId } = await params;
  const body = await request.json().catch(() => ({}));

  const evidenceType = body.evidenceType || "document_link";
  const title = body.title || "Evidence Document / Sign-Off Attestation";
  const referenceUri = body.referenceUri || `docs/remediation/${remediationId}_evidence.pdf`;
  const attachedBy = body.attachedBy || "Compliance Officer";

  try {
    const result = await attachEvidence(remediationId, {
      evidenceType,
      title,
      referenceUri,
      attachedBy,
    });
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
