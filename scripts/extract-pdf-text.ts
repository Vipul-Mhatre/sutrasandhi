import fs from "fs";
import path from "path";
import crypto from "crypto";

// pdfjs-dist legacy build works in Node without DOM shims for text extraction.
// Imported lazily so `pdf:extract` degrades gracefully when no PDFs are present.
async function extractPdfPages(pdfPath: string): Promise<{ pages: string[] }> {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const buf = fs.readFileSync(pdfPath);
  const doc = await getDocument({ data: new Uint8Array(buf), useSystemFonts: true }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    pages.push((tc.items as any[]).map((it) => it.str || "").join(" ").replace(/\s+/g, " ").trim());
  }
  await (doc as any).destroy?.().catch(() => {});
  return { pages };
}

interface DocPages {
  key: string;
  file: string;
  pdfSha256: string;
  numPages: number;
  totalChars: number;
  pages: Array<{ page: number; chars: number; text: string }>;
}

export async function extractAll(): Promise<{ docs: DocPages[]; outputPath: string }> {
  const root = process.cwd();
  const pdfDir = path.join(root, "data", "pdfs");

  // Validate filenames against manifest keys before parsing anything.
  // Expected: data/pdfs/<manifest-key>.pdf, e.g. data/pdfs/doc-ecl-2026.pdf
  const manifestPath = path.join(root, "data", "corpus", "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as Array<{ key: string }>;
  const validKeys = new Set(manifest.map((m) => `${m.key}.pdf`));
  if (fs.existsSync(pdfDir)) {
    const unknown = fs
      .readdirSync(pdfDir)
      .filter((x) => x.toLowerCase().endsWith(".pdf") && !validKeys.has(x));
    if (unknown.length > 0) {
      throw new Error(
        `[pdf:extract] Unknown PDF filename(s): ${unknown.join(", ")}. ` +
          `Rename to match manifest keys: ${[...validKeys].join(", ")}. ` +
          `Files go in data/pdfs/ (e.g. data/pdfs/doc-ecl-2026.pdf).`
      );
    }
  }

  const docs: DocPages[] = [];
  if (fs.existsSync(pdfDir)) {
    for (const f of fs.readdirSync(pdfDir).filter((x) => x.endsWith(".pdf")).sort()) {
      const full = path.join(pdfDir, f);
      const buf = fs.readFileSync(full);
      const { pages } = await extractPdfPages(full);
      docs.push({
        key: path.basename(f, ".pdf"),
        file: `data/pdfs/${f}`,
        pdfSha256: crypto.createHash("sha256").update(buf).digest("hex"),
        numPages: pages.length,
        totalChars: pages.reduce((a, t) => a + t.length, 0),
        pages: pages.map((text, i) => ({ page: i + 1, chars: text.length, text })),
      });
    }
  }
  const outDir = path.join(root, "data", "eval");
  fs.mkdirSync(outDir, { recursive: true });
  const outputPath = path.join(outDir, "pdf-pages.json");
  fs.writeFileSync(outputPath, JSON.stringify({ extractedAt: new Date().toISOString(), docs }, null, 2), "utf-8");
  return { docs, outputPath };
}

async function main() {
  const { docs, outputPath } = await extractAll();
  console.log(`[pdf:extract] -> ${outputPath}`);
  if (docs.length === 0) {
    console.log(" - no PDFs in data/pdfs/ (RBI CDN bot-blocked; drop PDFs manually to enable grounding).");
  }
  for (const d of docs) {
    console.log(` - ${d.key}: ${d.numPages} pages, ${d.totalChars} chars`);
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error("[pdf:extract] Fatal:", e);
    process.exit(1);
  });
}
