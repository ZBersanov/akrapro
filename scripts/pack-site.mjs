/**
 * Packs the static export (out/) into dist/akrapro-site.zip for upload to
 * shared hosting (Handyhost / ISPmanager). Files sit at the archive root, so
 * the archive can be extracted directly into the site root.
 *
 * Usage: npm run site:pack
 */

import fs from "node:fs";
import path from "node:path";
import { createZip, listFiles } from "./lib/zip.mjs";

const SOURCE = path.resolve("out");
const OUTPUT_DIR = path.resolve("dist");
const OUTPUT = path.join(OUTPUT_DIR, "akrapro-site.zip");

if (!fs.existsSync(path.join(SOURCE, "index.html"))) {
  console.error("[site:pack] out/index.html not found — run `npm run build` first.");
  process.exit(1);
}

const files = listFiles(SOURCE);
if (files.length === 0) {
  console.error("[site:pack] out/ is empty.");
  process.exit(1);
}

fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.writeFileSync(OUTPUT, createZip(files));

const bytes = fs.statSync(OUTPUT).size;
const mb = (bytes / (1024 * 1024)).toFixed(2);
console.log(`[site:pack] ${path.relative(process.cwd(), OUTPUT)} — ${files.length} файлов, ${mb} МБ`);
console.log("[site:pack] Загрузите архив в корень сайта (ISPmanager → Файловый менеджер) и распакуйте.");
