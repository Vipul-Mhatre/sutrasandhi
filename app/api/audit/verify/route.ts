import { NextResponse } from "next/server";
import { verifyChain } from "@/src/server/audit/chain";

export async function POST() {
  const result = verifyChain();
  return NextResponse.json(result);
}

