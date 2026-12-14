// GET /api/stats: the numbers for the private /stats page.
// Only answers when the request carries the secret key (header "x-stats-key")
// that matches the STATS_KEY environment variable set on Vercel.
const crypto = require("crypto");
const store = require("./_store");

const sha = (s) => crypto.createHash("sha256").update(String(s)).digest();
const json = (res, code, body) => {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
};
const pairs = (arr) => { const o = {}; for (let i = 0; i < (arr || []).length; i += 2) o[arr[i]] = +arr[i + 1]; return o; };
const day = (offset) => new Date(Date.now() + 5.5 * 3600e3 - offset * 864e5).toISOString().slice(0, 10);

module.exports = async (req, res) => {
  if (req.method !== "GET") return json(res, 405, { error: "GET only" });
  const key = process.env.STATS_KEY || (process.env.VERCEL ? "" : "local-preview");
  const given = req.headers["x-stats-key"] || "";
  // compare hashes in constant time so the key can't be guessed letter by letter
  if (!key || !crypto.timingSafeEqual(sha(given), sha(key))) return json(res, 401, { error: "Wrong key" });
  if (!store.ready()) return json(res, 503, { error: "Storage is not connected yet. See README: Visitor stats." });

  const days = [...Array(14).keys()].map(day).reverse();
  const cmds = [
    ["GET", "ap:visits"], ["PFCOUNT", "ap:uniq"], ["GET", "ap:time"],
    ["HGETALL", "ap:devices"], ["HGETALL", "ap:sections"], ["HGETALL", "ap:games"], ["HGETALL", "ap:refs"],
    ["LRANGE", "ap:recent", 0, 19],
  ];
  days.forEach((d) => cmds.push(["GET", `ap:day:${d}:visits`], ["PFCOUNT", `ap:day:${d}:uniq`], ["GET", `ap:day:${d}:time`]));

  let r;
  try { r = await store.run(cmds); } catch (_) { return json(res, 502, { error: "Storage did not answer" }); }
  const [visits, uniq, time, devices, sections, games, refs, recent] = r;
  json(res, 200, {
    visits: +visits || 0,
    visitors: +uniq || 0,
    seconds: +time || 0,
    devices: pairs(devices), sections: pairs(sections), games: pairs(games), refs: pairs(refs),
    recent: (recent || []).map((x) => { try { return JSON.parse(x); } catch (_) { return null; } }).filter(Boolean),
    days: days.map((d, i) => ({ day: d, visits: +r[8 + i * 3] || 0, visitors: +r[9 + i * 3] || 0, seconds: +r[10 + i * 3] || 0 })),
  });
};
