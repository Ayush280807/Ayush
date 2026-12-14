// POST /api/track: records one anonymous event from the page.
//   { t: "start", s, v, d, r }   a visit began (session id, visitor id, device, referring site)
//   { t: "time",  s, secs, p }   seconds the page was on screen, split by section
//   { t: "game",  s, g }         someone opened a game in the arcade
// Everything is checked against a short allow-list; anything else is ignored.
const store = require("./_store");

const SECTIONS = ["home", "about", "projects", "achievements", "loot", "hobbies", "arcade", "guitar", "terminal", "contact"];
const GAMES = ["bubbles", "snake", "sweeper", "blocks"];
const ID = /^[a-f0-9]{8,32}$/;
const HOST = /^[a-z0-9.-]{1,60}$/;
const ALLOWED_ORIGIN = /^(https:\/\/ayush-shaw-portfolio[a-z0-9-]*\.vercel\.app|http:\/\/localhost(:\d+)?)$/;
const KEEP = 60 * 60 * 24 * 400; // daily numbers are kept for about 13 months

const day = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); // India time
const done = (res, code) => { res.statusCode = code; res.end(); };

function readBody(req) {
  if (req.body !== undefined) return Promise.resolve(typeof req.body === "string" ? req.body : JSON.stringify(req.body));
  return new Promise((ok, fail) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 4096) { req.destroy(); fail(new Error("too big")); } });
    req.on("end", () => ok(data));
    req.on("error", fail);
  });
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return done(res, 405);
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGIN.test(origin)) return done(res, 403);
  if (!store.ready()) return done(res, 204); // storage not connected yet: quietly do nothing

  let e;
  try { e = JSON.parse(await readBody(req)); } catch (_) { return done(res, 400); }
  if (!e || typeof e !== "object" || !ID.test(e.s || "")) return done(res, 400);

  const d = day(), cmds = [];
  if (e.t === "start" && ID.test(e.v || "")) {
    const device = e.d === "mobile" ? "mobile" : "desktop";
    const ref = typeof e.r === "string" && HOST.test(e.r) ? e.r : "";
    cmds.push(
      ["INCR", "ap:visits"], ["PFADD", "ap:uniq", e.v],
      ["INCR", `ap:day:${d}:visits`], ["EXPIRE", `ap:day:${d}:visits`, KEEP],
      ["PFADD", `ap:day:${d}:uniq`, e.v], ["EXPIRE", `ap:day:${d}:uniq`, KEEP],
      ["HINCRBY", "ap:devices", device, 1],
      ["LPUSH", "ap:recent", JSON.stringify({ at: Date.now(), device, ref })], ["LTRIM", "ap:recent", 0, 29],
    );
    if (ref) cmds.push(["HINCRBY", "ap:refs", ref, 1]);
  } else if (e.t === "time") {
    const secs = Math.max(0, Math.min(60, Math.round(+e.secs || 0)));
    if (!secs) return done(res, 204);
    cmds.push(["INCRBY", "ap:time", secs], ["INCRBY", `ap:day:${d}:time`, secs], ["EXPIRE", `ap:day:${d}:time`, KEEP]);
    if (e.p && typeof e.p === "object") {
      for (const s of SECTIONS) {
        const v = Math.max(0, Math.min(60, Math.round(+e.p[s] || 0)));
        if (v) cmds.push(["HINCRBY", "ap:sections", s, v]);
      }
    }
  } else if (e.t === "game" && GAMES.includes(e.g)) {
    cmds.push(["HINCRBY", "ap:games", e.g, 1]);
  } else return done(res, 400);

  try { await store.run(cmds); } catch (_) { return done(res, 502); }
  done(res, 204);
};
