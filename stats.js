/* © 2025-2026 Ayush Shaw. All rights reserved. */
// Private stats page: asks for the key, then draws the numbers from /api/stats.
(() => {
  const $ = (s) => document.querySelector(s);
  const NAMES = {
    home: "Start", about: "About", projects: "Projects", achievements: "Achievements", loot: "Trophies", hobbies: "Hobbies",
    arcade: "Arcade", guitar: "Guitar", terminal: "Terminal", contact: "Contact",
    bubbles: "Bubble Shooter", snake: "Snake", sweeper: "Creeper Sweeper", blocks: "Block 2048",
  };
  const dur = (s) => {
    s = Math.round(s);
    if (s < 60) return s + "s";
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return h ? `${h}h ${m}m` : `${m}m ${r}s`;
  };
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };

  function bars(box, obj, fmt) {
    box.replaceChildren();
    const rows = Object.entries(obj).sort((a, b) => b[1] - a[1]);
    if (!rows.length) return box.append(el("p", "Nothing yet.", "muted"));
    const max = rows[0][1] || 1;
    rows.forEach(([k, v]) => {
      const row = el("div", undefined, "row"), bar = el("span", undefined, "bar"), fill = el("i");
      fill.style.width = (v / max) * 100 + "%"; bar.append(fill);
      row.append(el("span", NAMES[k] || k), bar, el("span", fmt(v)));
      box.append(row);
    });
  }

  function render(d) {
    $("#visits").textContent = d.visits.toLocaleString();
    $("#people").textContent = d.visitors.toLocaleString();
    $("#time").textContent = dur(d.seconds);
    $("#avg").textContent = d.visits ? dur(d.seconds / d.visits) : "0s";
    const today = d.days[d.days.length - 1] || { visits: 0, seconds: 0 };
    $("#today").textContent = today.visits;
    $("#todayTime").textContent = `visits · ${dur(today.seconds)} on screen`;

    const chart = $("#chart"); chart.replaceChildren();
    const max = Math.max(1, ...d.days.map((x) => x.visits));
    d.days.forEach((x) => {
      const col = el("div"), bar = el("i");
      bar.style.height = (x.visits / max) * 100 + "%";
      bar.title = `${x.day}: ${x.visits} visits, ${x.visitors} people, ${dur(x.seconds)}`;
      col.append(el("b", x.visits || ""), bar, el("em", x.day.slice(8) + "/" + x.day.slice(5, 7)));
      chart.append(col);
    });

    bars($("#sections"), d.sections, dur);
    bars($("#games"), d.games, (v) => v + "×");
    bars($("#devices"), d.devices, (v) => v + "");
    bars($("#refs"), d.refs, (v) => v + "");
    const body = $("#recent"); body.replaceChildren();
    if (!d.recent.length) { const tr = el("tr"); tr.append(el("td", "No visits yet.")); body.append(tr); }
    d.recent.forEach((v) => {
      const tr = el("tr");
      tr.append(el("td", new Date(v.at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })), el("td", v.device), el("td", v.ref || "direct link"));
      body.append(tr);
    });
  }

  async function load(key) {
    $("#err").textContent = "";
    let res;
    try { res = await fetch("/api/stats", { headers: { "x-stats-key": key }, cache: "no-store" }); }
    catch (_) { $("#err").textContent = "Couldn't reach the server."; return; }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      $("#err").textContent = data.error || "Something went wrong.";
      if (res.status === 401) sessionStorage.removeItem("stats-key");
      $("#login").hidden = false; $("#dash").hidden = true; $("#actions").hidden = true;
      return;
    }
    sessionStorage.setItem("stats-key", key);
    try { localStorage.setItem("ayush-owner", "1"); } catch (_) {} // your own visits stop counting
    $("#login").hidden = true; $("#dash").hidden = false; $("#actions").hidden = false;
    render(data);
  }

  $("#login").addEventListener("submit", (e) => { e.preventDefault(); load($("#key").value.trim()); });
  $("#refresh").addEventListener("click", () => load(sessionStorage.getItem("stats-key") || ""));
  $("#logout").addEventListener("click", () => { sessionStorage.removeItem("stats-key"); location.reload(); });
  const saved = sessionStorage.getItem("stats-key");
  if (saved) load(saved);
})();
