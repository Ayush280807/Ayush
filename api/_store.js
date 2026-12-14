// Storage for the visit counter.
// Live site: Upstash Redis over its REST API (connected from the Vercel dashboard,
// which adds the URL and token as environment variables). No packages needed.
// Local preview (node server.js): an in-memory copy, so everything can be tested offline.

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const LOCAL = !process.env.VERCEL;

async function redis(commands) {
  const res = await fetch(URL_ + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error("storage " + res.status);
  return (await res.json()).map((x) => x.result);
}

// tiny stand-in that understands the handful of commands we use
const mem = new Map();
function memory(commands) {
  const num = (k) => +(mem.get(k) || 0);
  const hash = (k) => { if (!mem.has(k)) mem.set(k, new Map()); return mem.get(k); };
  const set = (k) => { if (!mem.has(k)) mem.set(k, new Set()); return mem.get(k); };
  const list = (k) => { if (!mem.has(k)) mem.set(k, []); return mem.get(k); };
  return commands.map(([cmd, k, ...a]) => {
    switch (cmd) {
      case "INCR": mem.set(k, num(k) + 1); return num(k);
      case "INCRBY": mem.set(k, num(k) + +a[0]); return num(k);
      case "GET": return mem.has(k) ? String(mem.get(k)) : null;
      case "PFADD": { const s = set(k), n = s.size; a.forEach((v) => s.add(v)); return s.size > n ? 1 : 0; }
      case "PFCOUNT": return mem.has(k) ? mem.get(k).size : 0;
      case "HINCRBY": { const h = hash(k); h.set(a[0], (+h.get(a[0]) || 0) + +a[1]); return h.get(a[0]); }
      case "HGETALL": return mem.has(k) ? [...mem.get(k)].flat().map(String) : [];
      case "LPUSH": list(k).unshift(...a); return list(k).length;
      case "LTRIM": mem.set(k, list(k).slice(+a[0], +a[1] + 1)); return "OK";
      case "LRANGE": return list(k).slice(+a[0], +a[1] + 1);
      case "EXPIRE": return 1;
      default: throw new Error("unsupported " + cmd);
    }
  });
}

module.exports = {
  ready: () => !!(URL_ && TOKEN) || LOCAL,
  run: (commands) => (URL_ && TOKEN ? redis(commands) : memory(commands)),
};
