import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import crypto from "crypto";

interface ManifestEntry {
  key: string;
  title: string;
  rbi_ref: string;
  source_url: string;
  local_file: string;
  sha256: string;
  [k: string]: any;
}

interface SourceAuditItem {
  key: string;
  claimedTitle: string;
  claimedRef: string;
  sourceUrl: string;
  httpCode: string;
  actualRbiTitle: string | null;
  actualPdfUrl: string | null;
  titleMatch: boolean;
  localFile: string;
  actualLocalSha256: string | null;
  manifestSha256: string;
  shaMatch: boolean;
  sourceVerified: boolean;
  note: string;
}

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36";

function fetchRbiPage(url: string, outPath: string): string {
  try {
    const code = execSync(
      `curl -sL -A "${UA}" -o "${outPath}" -w "%{http_code}" "${url}"`,
      { encoding: "utf-8", timeout: 60000 }
    ).trim();
    return code;
  } catch {
    return "FETCH_ERROR";
  }
}

function extractActual(html: string): { title: string | null; pdf: string | null } {
  const altMatch = html.match(/alt='PDF - (.*?)'/);
  const pdfMatch = html.match(/href="(https:\/\/rbidocs[^"]+\.PDF)"/i);
  return {
    title: altMatch ? altMatch[1].slice(0, 200) : null,
    pdf: pdfMatch ? pdfMatch[1] : null,
  };
}

export function auditSources(): { items: SourceAuditItem[]; outputPath: string } {
  const root = process.cwd();
  const manifestPath = path.join(root, "data", "corpus", "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as ManifestEntry[];
  const tmpDir = "/tmp/opencode";
  fs.mkdirSync(tmpDir, { recursive: true });

  const items: SourceAuditItem[] = manifest.map((e) => {
    const outPath = path.join(tmpDir, `rbi_${e.key}.html`);
    const httpCode = fetchRbiPage(e.source_url, outPath);
    let actualTitle: string | null = null;
    let actualPdf: string | null = null;
    try {
      const html = fs.readFileSync(outPath, "utf-8");
      const ext = extractActual(html);
      actualTitle = ext.title;
      actualPdf = ext.pdf;
    } catch {}

    const titleMatch =
      !!actualTitle &&
      (actualTitle.toLowerCase().includes(e.rbi_ref.toLowerCase().slice(0, 12)) ||
        e.title.toLowerCase().includes((actualTitle || "").toLowerCase().slice(0, 30)));

    let actualLocalSha: string | null = null;
    try {
      const buf = fs.readFileSync(path.join(root, e.local_file));
      actualLocalSha = crypto.createHash("sha256").update(buf).digest("hex");
    } catch {}

    const shaMatch = actualLocalSha === e.sha256;
    const sourceVerified = titleMatch && shaMatch;
    return {
      key: e.key,
      claimedTitle: e.title,
      claimedRef: e.rbi_ref,
      sourceUrl: e.source_url,
      httpCode,
      actualRbiTitle: actualTitle,
      actualPdfUrl: actualPdf,
      titleMatch,
      localFile: e.local_file,
      actualLocalSha256: actualLocalSha,
      manifestSha256: e.sha256,
      shaMatch,
      sourceVerified,
      note: sourceVerified
        ? "Source URL content matches claimed document and local hash matches manifest."
        : "MISMATCH: source_url points to an unrelated RBI notification and/or manifest sha is a placeholder. Local JSON is synthetic demo data, not byte-identical RBI PDF text.",
    };
  });

  const outDir = path.join(root, "data", "eval");
  fs.mkdirSync(outDir, { recursive: true });
  const outputPath = path.join(outDir, "source-audit.json");
  fs.writeFileSync(
    outputPath,
    JSON.stringify(
      { auditedAt: new Date().toISOString(), items },
      null,
      2
    ),
    "utf-8"
  );
  return { items, outputPath };
}

async function main() {
  const { items, outputPath } = auditSources();
  console.log(`[audit-source] Checked ${items.length} entries -> ${outputPath}`);
  for (const i of items) {
    console.log(
      ` - ${i.key}: HTTP ${i.httpCode} shaMatch=${i.shaMatch} titleMatch=${i.titleMatch} verified=${i.sourceVerified}`
    );
    console.log(`   actual RBI: ${(i.actualRbiTitle || "NONE").slice(0, 100)}`);
  }
  const allOk = items.every((i) => i.sourceVerified);
  if (!allOk) console.log("[audit-source] RESULT: sources NOT verified (see notes).");
}

if (require.main === module) {
  main().catch((e) => {
    console.error("[audit-source] Fatal:", e);
    process.exit(1);
  });
}
