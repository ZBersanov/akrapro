/**
 * Pulls content from a headless WordPress endpoint and writes
 * lib/wp.generated.json. Runs automatically before `npm run build`.
 *
 * Env:
 *   WP_API_URL   — e.g. https://admin.akrapro.ru/wp-json/akrapro/v1/content
 *   WP_API_TOKEN — optional shared secret (sent as X-Akrapro-Token + Bearer)
 *
 * If WP_API_URL is not set, the site keeps the built-in defaults in
 * lib/content.ts. If the request fails, the previous generated file is kept
 * so a temporary WordPress outage cannot break a deploy.
 */

import fs from "node:fs/promises";
import path from "node:path";

const OUTPUT = path.resolve("lib/wp.generated.json");
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Minimal .env loader for the standalone prebuild script. Next.js loads these
 * files for itself, but `node scripts/pull-wordpress.mjs` is a separate process.
 */
async function loadEnvFile(file) {
  try {
    const text = await fs.readFile(file, "utf8");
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
      process.env[key] = value.replace(/\\n/g, "\n");
    }
  } catch {
    // File is optional.
  }
}

await loadEnvFile(".env.local");
await loadEnvFile(".env");

const BLOCKED_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const URL_KEYS = new Set([
  "src",
  "poster",
  "image",
  "href",
  "mapUrl",
  "mapEmbed",
  "ytChannel",
  "phoneHref",
]);

function isSrcSetKey(key) {
  return key === "srcSet" || key === "srcset" || /SrcSet$/.test(key);
}

function cleanString(value, key) {
  const cleaned = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
  const limited = cleaned.slice(0, 20_000);
  if (!limited) {
    // Empty plain text is allowed (e.g. suffix), but empty URLs/IDs are not.
    return URL_KEYS.has(key) || isSrcSetKey(key) || key === "phoneHref" || key === "whatsapp" || key === "id"
      ? undefined
      : "";
  }

  if (key === "image" || key === "src" || key === "poster") {
    if (limited.startsWith("/")) return limited;
    try {
      const url = new URL(limited);
      return url.protocol === "https:" ? limited : undefined;
    } catch {
      return undefined;
    }
  }

  if (isSrcSetKey(key)) {
    // Older plugin versions passed srcset through esc_url_raw(), which turned
    // spaces/commas into %20/%2C. Decode them before validating.
    const decoded = limited.replace(/%20/gi, " ").replace(/%2C/gi, ", ");
    const valid =
      /^(?:\/(?:[^\s,]+)|https:\/\/[^\s,]+)(?:\s+\d+w)?(?:,\s*(?:\/(?:[^\s,]+)|https:\/\/[^\s,]+)(?:\s+\d+w)?)*$/.test(
        decoded
      );
    return valid ? decoded : undefined;
  }

  if (key === "href") {
    if (limited.startsWith("#") || limited.startsWith("/") || limited.startsWith("tel:")) {
      return limited;
    }
    try {
      const url = new URL(limited);
      return url.protocol === "https:" ? limited : undefined;
    } catch {
      return undefined;
    }
  }

  if (key === "phoneHref") {
    return /^tel:[+0-9()\-\s]{3,30}$/.test(limited) ? limited : undefined;
  }

  if (key === "whatsapp") {
    return /^[0-9]{10,15}$/.test(limited) ? limited : undefined;
  }

  if (key === "mapUrl" || key === "mapEmbed" || key === "ytChannel") {
    try {
      const url = new URL(limited);
      return url.protocol === "https:" ? limited : undefined;
    } catch {
      return undefined;
    }
  }

  if (key === "id") {
    return /^[A-Za-z0-9_-]{1,64}$/.test(limited) ? limited : undefined;
  }

  return limited;
}

function sanitize(value, key = "", depth = 0) {
  if (depth > 8) return null;

  if (typeof value === "string") return cleanString(value, key);
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean") return value;
  if (value === null) return null;

  if (Array.isArray(value)) {
    return value
      .slice(0, 300)
      .map((item) => sanitize(item, key, depth + 1))
      .filter((item) => item !== undefined);
  }

  if (typeof value === "object") {
    const result = {};
    const entries = Object.entries(value).slice(0, 200);

    for (const [childKey, childValue] of entries) {
      if (BLOCKED_KEYS.has(childKey)) continue;
      const sanitized = sanitize(childValue, childKey, depth + 1);
      if (sanitized !== null && sanitized !== undefined) result[childKey] = sanitized;
    }

    return result;
  }

  return undefined;
}

function unwrap(payload) {
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    if (payload.data && typeof payload.data === "object" && !Array.isArray(payload.data)) {
      return payload.data;
    }
    if (payload.content && typeof payload.content === "object" && !Array.isArray(payload.content)) {
      return payload.content;
    }
  }
  return payload;
}

async function readExisting() {
  try {
    const raw = await fs.readFile(OUTPUT, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && Object.keys(parsed).length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

async function write(content) {
  await fs.mkdir(path.dirname(OUTPUT), { recursive: true });
  await fs.writeFile(OUTPUT, `${JSON.stringify(content, null, 2)}\n`, "utf8");
}

async function main() {
  const endpoint = process.env.WP_API_URL?.trim();

  if (!endpoint) {
    if (!(await readExisting())) await write({});
    console.log("[wp] WP_API_URL is not set — using local content defaults.");
    return;
  }

  let url;
  try {
    url = new URL(endpoint);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("bad protocol");
  } catch {
    console.warn("[wp] WP_API_URL is not a valid URL — keeping current content.");
    return;
  }

  try {
    const headers = {
      Accept: "application/json",
      "User-Agent": "akrapro-build/1.0",
    };
    const token = process.env.WP_API_TOKEN?.trim();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
      headers["X-Akrapro-Token"] = token;
    }

    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(15_000),
      redirect: "follow",
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const contentLength = Number(response.headers.get("content-length") || 0);
    if (contentLength > MAX_BYTES) {
      throw new Error("response is too large");
    }

    const text = await response.text();
    if (text.length > MAX_BYTES) {
      throw new Error("response is too large");
    }

    const parsed = JSON.parse(text);
    const payload = unwrap(parsed);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new Error("response is not a JSON object");
    }

    const safe = sanitize(payload);
    await write(safe);
    console.log(`[wp] Content updated: ${Object.keys(safe).join(", ")}`);
  } catch (error) {
    const fallback = await readExisting();
    if (!fallback) await write({});
    console.warn(
      `[wp] Could not load WordPress content (${error instanceof Error ? error.message : error}). ` +
        (fallback ? "Keeping the previous content." : "Using local defaults.")
    );
  }
}

await main();
