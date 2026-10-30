import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36";

interface FetchRecord {
  key: string;
  url: string | null;
  ok: boolean;
  httpCode?: string;
  bytes?: number;
  sha256?: string;
  file?: string;
  note?: string;
}

export function fetchPdfs(): { records: FetchRecord[]; outputPath: string } {
  const root = process.cwd();
  const auditPath = path.join(root, "data", "eval", "source-audit.json");
  const audit = JSON.parse(fs.readFileSync(auditPath, "utf-8")) as {
    items: Array<{ key: string; actualPdfUrl: string | null }>;
  };
  const pdfDir = path.join(root, "data", "pdfs");
  fs.mkdirSync(pdfDir, { recursive: true });

  const records: FetchRecord[] = audit.items.map((item) => {
    if (!item.actualPdfUrl) {
      return {
        key: item.key,
        url: null,
        ok: false,
        note: "No actualPdfUrl captured during source audit (RBI page blocked or no PDF link).",
      };
    }
    const dest = path.join(pdfDir, `${item.key}.pdf`);
    try {
      const code = execSync(
        `curl -sL -A "${UA}" --max-time 120 -o "${dest}" -w "%{http_code}" "${item.actualPdfUrl}"`,
        { encoding: "utf-8", timeout: 150000 }
      ).trim();
      const buf = fs.readFileSync(dest);
      // RBI sometimes returns an HTML error page with 200; guard by magic bytes
      const isPdf = buf.subarray(0, 5).toString() === "%PDF-";
      if (code !== "200" || !isPdf) {
        fs.rmSync(dest, { force: true });
        return {
          key: item.key,
          url: item.actualPdfUrl,
          ok: false,
          httpCode: code,
          note: isPdf ? `HTTP ${code}` : "Response was not a PDF (bot-check HTML page).",
        };
      }
      return {
        key: item.key,
        url: item.actualPdfUrl,
        ok: true,
        httpCode: code,
        bytes: buf.length,
        sha256: crypto.createHash("sha256").update(buf).digest("hex"),
        file: `data/pdfs/${item.key}.pdf`,
      };
    } catch (e: any) {
      return { key: item.key, url: item.actualPdfUrl, ok: false, note: String(e?.message || e) };
    }
  });

  const outDir = path.join(root, "data", "eval");
  fs.mkdirSync(outDir, { recursive: true });
  const outputPath = path.join(outDir, "pdf-fetch.json");
  fs.writeFileSync(
    outputPath,
    JSON.stringify({ fetchedAt: new Date().toISOString(), records }, null, 2),
    "utf-8"
  );
  return { records, outputPath };
}

async function main() {
  const { records, outputPath } = fetchPdfs();
  console.log(`[pdf:fetch] -> ${outputPath}`);
  for (const r of records) {
    console.log(
      ` - ${r.key}: ${r.ok ? `OK ${r.bytes} bytes sha ${r.sha256?.slice(0, 12)}...` : `SKIP (${r.note || r.httpCode})`}`
    );
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error("[pdf:fetch] Fatal:", e);
    process.exit(1);
  });
}
