import { NextResponse } from "next/server";
import { getRegulatoryMappings, updateMappingGovernance, updateMatrixRow } from "@/src/server/pipeline/internal-repo";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const circularId = searchParams.get("circularId") || undefined;
  const mappings = await getRegulatoryMappings(circularId);

  return NextResponse.json({
    total: mappings.length,
    mappings,
  });
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { mappingId, action, status, approvedBy, matrixUpdates } = body;

    if (!mappingId) {
      return NextResponse.json({ error: "mappingId is required" }, { status: 400 });
    }

    if (action === "approve") {
      const updated = updateMappingGovernance(mappingId, status || "Approved", approvedBy);
      return NextResponse.json({ success: true, mapping: updated });
    }

    if (action === "update_matrix") {
      const updated = updateMatrixRow(mappingId, matrixUpdates || {});
      return NextResponse.json({ success: true, mapping: updated });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update mapping" }, { status: 500 });
  }
}
