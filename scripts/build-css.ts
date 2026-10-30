import { compile } from "tailwindcss";
import { Scanner } from "@tailwindcss/oxide";
import fs from "fs";
import path from "path";

/**
 * Builds the complete Tailwind CSS bundle deterministically using
 * the local tailwindcss v4 compile engine and @tailwindcss/oxide scanner.
 */
export async function buildCss(): Promise<string> {
  const root = process.cwd();
  const input = fs.readFileSync(path.join(root, "app", "globals.css"), "utf-8");

  const compiler = await compile(input, {
    base: root,
    loadStylesheet: async (id: string, base: string) => {
      let resolved = id;
      if (id === "tailwindcss") {
        resolved = path.join(root, "node_modules", "tailwindcss", "index.css");
      } else if (id.startsWith("./") || id.startsWith("../")) {
        resolved = path.resolve(base, id);
      } else {
        resolved = path.resolve(root, "node_modules", id);
      }
      return {
        path: resolved,
        base: path.dirname(resolved),
        content: fs.readFileSync(resolved, "utf-8"),
      };
    },
  });

  const scanner = new Scanner({
    sources: [
      {
        base: root,
        pattern: "{app,src}/**/*.{ts,tsx,js,jsx}",
        negated: false,
      },
    ],
  });

  const candidates = scanner.scan();
  const compiledCss = compiler.build(candidates);

  const outputPath = path.join(root, "app", "tailwind.compiled.css");
  fs.writeFileSync(outputPath, compiledCss, "utf-8");
  console.log(`[build:css] Successfully generated ${outputPath} (${compiledCss.length} bytes, ${candidates.length} candidates)`);

  return compiledCss;
}

if (require.main === module) {
  buildCss().catch((err) => {
    console.error("[build:css] Error:", err);
    process.exit(1);
  });
}
