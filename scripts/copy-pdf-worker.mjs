import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const pkgDir = path.dirname(require.resolve("pdfjs-dist/package.json"));

await mkdir("public", { recursive: true });
await copyFile(
  path.join(pkgDir, "build", "pdf.worker.min.mjs"),
  path.join("public", "pdf.worker.min.mjs")
);
console.log("Copied the PDF worker to public/");