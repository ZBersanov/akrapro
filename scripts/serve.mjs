import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve("out");
const PORT = Number(process.env.PORT || 4300);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

const ALLOWED_EXTENSIONS = new Set(Object.keys(MIME));

function securityHeaders(isHttps) {
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    "media-src 'self'",
    "connect-src 'self'",
    "frame-src 'self' https://yandex.ru https://*.yandex.ru",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "upgrade-insecure-requests",
  ].join("; ");

  return {
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    "X-Permitted-Cross-Domain-Policies": "none",
    ...(isHttps ? { "Strict-Transport-Security": "max-age=31536000; includeSubDomains" } : {}),
  };
}

function cacheControl(pathname) {
  if (pathname.startsWith("/_next/static/")) {
    return "public, max-age=31536000, immutable";
  }
  if (pathname.startsWith("/fonts/")) {
    return "public, max-age=2592000, stale-while-revalidate=86400";
  }
  if (pathname.startsWith("/images/")) {
    return "public, max-age=604800, stale-while-revalidate=86400";
  }

  const ext = path.extname(pathname).toLowerCase();
  if (ext === ".html" || ext === ".txt" || ext === ".xml" || ext === ".json") {
    // A fresh build must be picked up on normal refresh (Ctrl+R) — not only
    // after a hard cache reset. Hashed files under /_next/static stay immutable.
    return "no-store, max-age=0, must-revalidate";
  }

  return "public, max-age=3600, must-revalidate";
}

function safePathname(rawUrl) {
  try {
    const pathname = decodeURIComponent(new URL(rawUrl || "/", "http://localhost").pathname);
    if (pathname.includes("\0") || pathname.includes("\\")) return null;
    if (pathname.split("/").some((segment) => segment.startsWith(".") && segment !== "")) {
      return null;
    }
    return pathname;
  } catch {
    return null;
  }
}

function withinRoot(filePath) {
  return filePath === ROOT || filePath.startsWith(ROOT + path.sep);
}

async function resolveFile(pathname) {
  let target = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
  let filePath = path.resolve(ROOT, `.${target}`);

  if (!withinRoot(filePath)) return null;

  // lstat: never follow symlinks outside of the exported site.
  let stat = await fs.lstat(filePath).catch(() => null);

  if (stat?.isDirectory()) {
    filePath = path.join(filePath, "index.html");
    stat = await fs.lstat(filePath).catch(() => null);
  }

  if (!stat?.isFile() && !path.extname(filePath)) {
    const htmlPath = `${filePath}.html`;
    const htmlStat = await fs.lstat(htmlPath).catch(() => null);
    if (htmlStat?.isFile()) {
      filePath = htmlPath;
      stat = htmlStat;
    } else {
      const indexPath = path.join(filePath, "index.html");
      const indexStat = await fs.lstat(indexPath).catch(() => null);
      if (indexStat?.isFile()) {
        filePath = indexPath;
        stat = indexStat;
      }
    }
  }

  if (!stat?.isFile() || stat.isSymbolicLink()) return null;
  if (!withinRoot(filePath)) return null;
  if (!ALLOWED_EXTENSIONS.has(path.extname(filePath).toLowerCase())) return null;

  return { filePath, stat };
}

async function sendFile(req, res, filePath, stat, status = 200) {
  const ext = path.extname(filePath).toLowerCase();
  const isHttps =
    req.headers["x-forwarded-proto"] === "https" || Boolean(req.socket.encrypted);

  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
  const headers = {
    ...securityHeaders(isHttps),
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": cacheControl(filePath.replaceAll(path.sep, "/").replace(ROOT.replaceAll(path.sep, "/"), "") || "/"),
    ETag: etag,
    "Last-Modified": stat.mtime.toUTCString(),
  };

  if (req.headers["if-none-match"] === etag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }

  const body = await fs.readFile(filePath);
  headers["Content-Length"] = String(body.byteLength);

  res.writeHead(status, headers);
  if (req.method === "HEAD") {
    res.end();
  } else {
    res.end(body);
  }
}

async function notFound(req, res) {
  const notFoundPath = path.join(ROOT, "404.html");
  const stat = await fs.stat(notFoundPath).catch(() => null);

  if (stat?.isFile()) {
    await sendFile(req, res, notFoundPath, stat, 404);
    return;
  }

  const isHttps =
    req.headers["x-forwarded-proto"] === "https" || Boolean(req.socket.encrypted);

  res.writeHead(404, {
    ...securityHeaders(isHttps),
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end("Not found");
}

async function handle(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, {
      Allow: "GET, HEAD",
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end("Method not allowed");
    return;
  }

  const pathname = safePathname(req.url);
  if (pathname === null) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    res.end("Bad request");
    return;
  }

  const resolved = await resolveFile(pathname);
  if (!resolved) {
    await notFound(req, res);
    return;
  }

  await sendFile(req, res, resolved.filePath, resolved.stat);
}

const indexStat = await fs.stat(path.join(ROOT, "index.html")).catch(() => null);
if (!indexStat?.isFile()) {
  console.error("Build output not found. Run `npm run build` first.");
  process.exit(1);
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((error) => {
    console.error("Request failed:", error instanceof Error ? error.message : error);
    if (!res.headersSent) {
      res.writeHead(500, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      });
    }
    res.end("Internal server error");
  });
});

server.headersTimeout = 20_000;
server.requestTimeout = 30_000;

server.on("clientError", (_error, socket) => {
  socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is busy. Set PORT to another value.`);
  } else {
    console.error(error);
  }
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`Akrapro: http://localhost:${PORT}`);
});
