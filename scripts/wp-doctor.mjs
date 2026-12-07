/**
 * Diagnostics for the WordPress plugin install problem.
 *
 *   npm run wp:doctor
 *
 * Checks:
 *  1. ZIP archives in wordpress/ — invalid entry names (backslashes) are the
 *     usual reason WordPress says "файл плагина не найден".
 *  2. The REST endpoint — 200 / 401 / 404 tells whether the plugin is active.
 *  3. Whether WP_API_TOKEN matches the server (only visible as 401 vs 200).
 *
 * The script never prints the token itself.
 */

import fs from "node:fs";
import path from "node:path";
import { readZipEntryNames } from "./lib/zip.mjs";

async function loadEnvFiles() {
  for (const file of [".env.local", ".env"]) {
    let text;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      const [, key, raw] = match;
      if (process.env[key] !== undefined) continue;
      let value = raw.trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      process.env[key] = value;
    }
  }
}

const problems = [];
const notes = [];

// 1. ZIP archives -----------------------------------------------------

const wpDir = path.resolve("wordpress");
const zips = fs.existsSync(wpDir)
  ? fs.readdirSync(wpDir).filter((name) => name.toLowerCase().endsWith(".zip"))
  : [];

if (zips.length === 0) {
  problems.push("В wordpress/ нет ZIP-архивов — соберите их: npm run wp:pack");
}

for (const zip of zips) {
  const file = path.join(wpDir, zip);
  let names;
  try {
    names = readZipEntryNames(file);
  } catch (error) {
    problems.push(`${zip}: архив повреждён (${error.message})`);
    continue;
  }

  const backslash = names.filter((name) => name.includes("\\"));
  const hasFolder = names.some((name) => name.startsWith("akrapro-content/akrapro-content.php"));
  const hasFlat = names.includes("akrapro-content.php");

  if (backslash.length > 0) {
    problems.push(
      `${zip}: ${backslash.length} записей с обратными слешами (WordPress не сможет распаковать) — ` +
        `пример: ${backslash[0].replace(/\\/g, "\\\\")}. Пересоберите: npm run wp:pack`
    );
  } else if (hasFolder) {
    notes.push(`${zip}: корректный архив плагина (akrapro-content/akrapro-content.php).`);
  } else if (hasFlat) {
    notes.push(`${zip}: flat-архив (файлы в корне) — только как запасной вариант.`);
  } else {
    problems.push(`${zip}: akrapro-content.php не найден внутри архива.`);
  }
}

// 2. Endpoint ---------------------------------------------------------

await loadEnvFiles();

const endpoint = process.env.WP_API_URL?.trim();
const token = process.env.WP_API_TOKEN?.trim();

if (!endpoint) {
  problems.push("WP_API_URL не задан в .env.local — сайт использует локальный контент.");
} else {
  const call = async (headers) => {
    try {
      const response = await fetch(endpoint, {
        headers: { Accept: "application/json", "User-Agent": "akrapro-doctor/1.0", ...headers },
        signal: AbortSignal.timeout(20_000),
        redirect: "follow",
      });
      const text = await response.text();
      let body = text;
      try {
        body = JSON.stringify(JSON.parse(text));
      } catch {
        body = text.slice(0, 200);
      }
      return { status: response.status, body };
    } catch (error) {
      return { status: 0, body: error instanceof Error ? error.message : String(error) };
    }
  };

  const anonymous = await call({});
  console.log(`\n[wp:doctor] ${endpoint}`);
  console.log(`  без токена: HTTP ${anonymous.status} ${anonymous.body.slice(0, 160)}`);

  if (anonymous.status === 0) {
    problems.push("Эндпоинт недоступен (сеть/домен). Проверьте DNS и HTTPS.");
  } else if (anonymous.status === 404) {
    problems.push(
      "Эндпоинт вернул 404: плагин не активен, файл плагина отсутствует ИЛИ сломаны постоянные ссылки."
    );
  } else if (anonymous.status === 200) {
    notes.push("Плагин активен, токен не требуется.");
  } else if (anonymous.status === 401) {
    notes.push("Плагин активен, но включён токен (AKRAPRO_CONTENT_TOKEN в wp-config.php).");

    if (!token) {
      problems.push("WP_API_TOKEN не задан в .env.local.");
    } else {
      const authenticated = await call({
        Authorization: `Bearer ${token}`,
        "X-Akrapro-Token": token,
      });
      console.log(`  с токеном:  HTTP ${authenticated.status} ${authenticated.body.slice(0, 160)}`);
      if (authenticated.status === 200) {
        notes.push("Токен из .env.local принят сервером.");
      } else if (authenticated.status === 401) {
        problems.push(
          "Токен из .env.local НЕ совпадает с AKRAPRO_CONTENT_TOKEN в wp-config.php. " +
            "Либо приведите значения к одному, либо закомментируйте define(...) в wp-config.php."
        );
      } else {
        problems.push(`Неожиданный ответ с токеном: HTTP ${authenticated.status}.`);
      }
    }
  } else {
    problems.push(`Неожиданный ответ эндпоинта: HTTP ${anonymous.status}.`);
  }
}

// Report --------------------------------------------------------------

console.log("\n--- Проверки ---");
for (const note of notes) console.log(`  OK   ${note}`);
for (const problem of problems) console.log(`  FAIL ${problem}`);

if (problems.length > 0) {
  console.log("\nИтог: есть проблемы, см. docs/wordpress.md §6 и docs/HANDOFF.md.");
  process.exitCode = 1;
} else {
  console.log("\nИтог: всё в порядке.");
}
