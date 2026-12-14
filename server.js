/*
   server.js: tiny local web server (no installs needed)
   Run:  node server.js     (or: npm start)
   Then open http://localhost:5500 in your browser.
*/
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 5500;

// use the same security headers as the live site (from vercel.json), so problems show up locally first.
// HTTPS-only rules are skipped because this local server is plain http.
const SECURITY = {};
try {
  const v = JSON.parse(fs.readFileSync(path.join(__dirname, "vercel.json"), "utf8"));
  for (const h of (v.headers || []).flatMap((x) => x.headers)) {
    if (h.key === "Strict-Transport-Security") continue;
    SECURITY[h.key] = h.value.replace(/;\s*upgrade-insecure-requests/, "");
  }
} catch (_) {}
const ROOT = __dirname;

// file extension -> content type the browser needs
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".pdf": "application/pdf",
};

http
  .createServer((req, res) => {
    let urlPath = decodeURIComponent(req.url.split("?")[0]);

    // /api/track and /api/stats run the same files Vercel runs on the live site
    const api = urlPath.match(/^\/api\/([a-z]+)$/);
    if (api) {
      const file = path.join(ROOT, "api", api[1] + ".js");
      if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
      return Promise.resolve(require(file)(req, res)).catch(() => { res.statusCode = 500; res.end(); });
    }
    if (urlPath.startsWith("/api/")) { res.writeHead(404); return res.end(); }
    if (urlPath === "/stats") urlPath = "/stats.html";
    if (urlPath.endsWith("/")) urlPath += "index.html";
    const filePath = path.join(ROOT, urlPath);

    // safety: never serve files outside this folder
    if (!filePath.startsWith(ROOT)) { res.writeHead(403); return res.end("Forbidden"); }

    fs.readFile(filePath, (err, data) => {
      if (err) { res.writeHead(404); return res.end("404: file not found"); }
      res.writeHead(200, { ...SECURITY, "Content-Type": TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream" });
      res.end(data);
    });
  })
  .listen(PORT, () => {
    console.log(`\n  ⛏️  Ayush's portfolio is running!`);
    console.log(`  👉 Open http://localhost:${PORT}\n  (press Ctrl + C to stop)\n`);
  });
