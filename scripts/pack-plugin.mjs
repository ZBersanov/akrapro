/**
 * Builds the WordPress plugin ZIPs with correct forward-slash entry names.
 *
 * Why this exists: PowerShell 5.1's `Compress-Archive` (and .NET Framework's
 * `ZipFile.CreateFromDirectory`) writes entry names with backslashes on
 * Windows. That violates the ZIP spec (APPNOTE 4.4.17.1: "/" only) and makes
 * WordPress unzip the archive into a single oddly named file instead of a
 * folder — the plugin list then reports "файл плагина не найден".
 *
 * Outputs (next to the source folder):
 *   wordpress/akrapro-content-<version>.zip        akrapro-content/... inside
 *   wordpress/akrapro-content-<version>-flat.zip   plugin files in the archive root
 *
 * Usage: npm run wp:pack
 */

import fs from "node:fs";
import path from "node:path";
import { createZip, listFiles } from "./lib/zip.mjs";

const SOURCE = path.resolve("wordpress/akrapro-content");
const SLUG = "akrapro-content";
const OUTPUT_DIR = path.resolve("wordpress");

function readVersion() {
  const php = fs.readFileSync(path.join(SOURCE, `${SLUG}.php`), "utf8");
  const match = php.match(/^\s*\*\s*Version:\s*(.+)$/m);
  if (!match) throw new Error(`No "Version:" header in ${SLUG}.php`);
  return match[1].trim();
}

const version = readVersion();
const files = listFiles(SOURCE);
if (!files.some((file) => file.name === `${SLUG}.php`)) {
  throw new Error(`${SLUG}.php is missing in ${SOURCE}`);
}

const targets = [
  {
    file: path.join(OUTPUT_DIR, `${SLUG}-${version}.zip`),
    entries: files.map((file) => ({ name: `${SLUG}/${file.name}`, abs: file.abs })),
  },
  {
    file: path.join(OUTPUT_DIR, `${SLUG}-${version}-flat.zip`),
    entries: files.map((file) => ({ name: file.name, abs: file.abs })),
  },
];

for (const target of targets) {
  fs.writeFileSync(target.file, createZip(target.entries));
  const size = fs.statSync(target.file).size;
  console.log(`[wp:pack] ${path.relative(process.cwd(), target.file)} (${size} bytes)`);
  for (const entry of target.entries) console.log(`          ${entry.name}`);
}

console.log(`[wp:pack] Plugin version ${version}. Upload the non-flat ZIP in "Плагины → Добавить новый → Загрузить плагин".`);
