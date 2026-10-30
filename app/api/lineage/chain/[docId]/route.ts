import { NextResponse } from "next/server";
import { resolveChain } from "@/src/server/pipeline/relations";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ docId: string }> }
) {
  const { docId } = await params;

  try {
    const chain = await resolveChain(docId);
    return NextResponse.json({ chain });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 404 });
  }
}
