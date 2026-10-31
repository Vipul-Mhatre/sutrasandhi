import { NextResponse } from "next/server";
import { ingestCustomDocument, IngestSourcePayload } from "@/src/server/pipeline/sources";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      regulator = "Custom",
      authority,
      jurisdiction,
      region,
      documentType = "Circular",
      pillarKey = "AI_IN_CREDIT_DECISIONING",
      pillarTitle,
      title,
      refNumber,
      versionLabel = "v1 (Original)",
      parentDocId,
      publishedDate,
      effectiveDate,
      inputMode = "paste",
      content = "",
      url = "",
    } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: "Document Title is required." }, { status: 400 });
    }

    let resolvedContent = content;

    // Handle URL fetch mode
    if (inputMode === "url" && url) {
      try {
        const response = await fetch(url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Sutrasandhi-Ingest/1.0",
            Accept: "text/html,application/xhtml+xml,text/plain",
          },
          signal: AbortSignal.timeout(7000),
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch URL: HTTP ${response.status} ${response.statusText}`);
        }

        const htmlText = await response.text();
        resolvedContent = htmlText;
      } catch (err: any) {
        return NextResponse.json(
          { error: `URL Fetch failed: ${err.message}. Please paste the raw text or upload a file directly.` },
          { status: 422 }
        );
      }
    }

    if (!resolvedContent || !resolvedContent.trim()) {
      return NextResponse.json(
        { error: "No regulatory content provided. Please upload a file, paste text, or provide an active URL." },
        { status: 400 }
      );
    }

    const payload: IngestSourcePayload = {
      regulator,
      authority,
      jurisdiction,
      region,
      documentType,
      pillarKey,
      pillarTitle,
      title,
      refNumber: refNumber || `REF-${Date.now().toString(36).toUpperCase()}`,
      versionLabel,
      parentDocId: parentDocId || undefined,
      publishedDate: publishedDate || new Date().toISOString().split("T")[0],
      effectiveDate: effectiveDate || undefined,
      inputMode,
      content: resolvedContent,
      url: url || undefined,
    };

    const result = await ingestCustomDocument(payload);

    return NextResponse.json({
      success: true,
      message: `Document "${payload.title}" successfully ingested into Supabase.`,
      data: result,
    });
  } catch (err: any) {
    console.error("Ingestion API error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to ingest source document." },
      { status: 500 }
    );
  }
}
