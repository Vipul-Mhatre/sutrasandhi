import { NextResponse } from "next/server";
import { verifyChain } from "@/src/server/audit/chain";

export async function POST() {
  const result = await verifyChain();
  return NextResponse.json(result);
}
