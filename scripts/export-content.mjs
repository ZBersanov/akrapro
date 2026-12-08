/**
 * Exports the current site content (lib/content.ts + lib/wp.generated.json)
 * into one JSON document for the WordPress plugin settings page.
 *
 *   npm run wp:template   → wordpress/content-template.json
 *
 * Paste that file into "Настройки → Akrapro Content" and save. Arrays
 * (services, works, media.episodes, school.courses, shop.products, nav,
 * marquee, trust) replace the local lists entirely, so the template contains
 * every item.
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const CONTENT_TS = path.resolve("lib/content.ts");
const TEMP_JS = path.resolve("lib/.__content-export.cjs");
const OUTPUT = path.resolve("wordpress/content-template.json");
const DEFAULTS = path.resolve("wordpress/akrapro-content/defaults.json");

const source = fs.readFileSync(CONTENT_TS, "utf8");
const { outputText } = ts.transpileModule(source, {
  fileName: CONTENT_TS,
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
});

let content;
try {
  fs.writeFileSync(TEMP_JS, outputText, "utf8");
  const require = createRequire(import.meta.url);
  content = require(TEMP_JS);
} finally {
  fs.rmSync(TEMP_JS, { force: true });
}

const document = {
  site: content.site,
  nav: content.nav,
  hero: content.hero,
  marquee: content.marquee,
  services: content.services,
  works: content.works,
  media: content.media,
  school: content.school,
  shop: content.shop,
  trust: content.trust,
  ytChannel: content.ytChannel,
};

fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, `${JSON.stringify(document, null, 2)}\n`, "utf8");
fs.writeFileSync(DEFAULTS, `${JSON.stringify(document, null, 2)}\n`, "utf8");

const bytes = fs.statSync(OUTPUT).size;
console.log(`[wp:template] ${path.relative(process.cwd(), OUTPUT)} — ${(bytes / 1024).toFixed(1)} КБ`);
console.log(
  `[wp:template] услуги: ${document.services.length}, работы: ${document.works.length}, ` +
    `ролики: ${document.media.episodes.length}, курсы: ${document.school.courses.length}`
);
console.log("[wp:template] Вставьте файл в «Настройки → Akrapro Content» и сохраните.");
