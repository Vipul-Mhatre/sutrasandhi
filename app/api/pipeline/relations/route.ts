import { NextResponse } from "next/server";
import { extractAndStoreRelations } from "@/src/server/pipeline/relations";

export async function POST() {
  try {
    const stats = await extractAndStoreRelations();
    return NextResponse.json({ success: true, stats });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
