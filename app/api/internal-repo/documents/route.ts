import { NextResponse } from "next/server";
import { getInternalDocuments, addInternalDocument, getOwnershipRegister } from "@/src/server/pipeline/internal-repo";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || undefined;
  const docs = await getInternalDocuments(category);
  const owners = getOwnershipRegister();

  return NextResponse.json({
    total: docs.length,
    documents: docs,
    owners,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const created = await addInternalDocument(body);
    return NextResponse.json({ success: true, document: created }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to add internal document" }, { status: 400 });
  }
}
