/* =========================================================
   Ayush Shaw — portfolio interactions
   ========================================================= */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const A = () => (window.Guitar ? window.Guitar.audio : null);
  const sfx = (...a) => { const au = A(); if (au) au.blip(...a); };
  /* block sounds: material follows the dimension (grass / netherrack / end stone) */
  const BLOCK_MAT = { overworld: "grass", nether: "netherrack", end: "stone" };
  const blockSound = (kind = "place") => {
    const au = A(); if (!au || !au.block) return;
    const dim = ["nether", "end"].find((c) => document.body.classList.contains(c)) || "overworld";
    au.block(kind, BLOCK_MAT[dim]);
  };

  /* ---------------- seeded random ---------------- */
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* =========================================================
     PIXEL TEXTURES (generated, no image files needed)
     ========================================================= */
  function texture(w, h, seed, fn) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d"), r = rng(seed);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = fn(x, y, r); g.fillRect(x, y, 1, 1); }
    return `url(${c.toDataURL()})`;
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const DIRT = ["#866043", "#79553a", "#966c4a", "#593d29", "#b9855c", "#866043"];
  const GRASS = ["#5fa83a", "#4f962c", "#6dbb45", "#468a28", "#5aa036"];
  const STONE = ["#7d7d7d", "#747474", "#8a8a8a", "#686868", "#999999"];
  const NYLIUM = ["#9e2a2a", "#b33434", "#8a1f1f", "#c04040", "#7a1a1a"];   // nether ground top
  const NETHERRACK = ["#6e2b2b", "#5a2222", "#7d3434", "#4a1a1a", "#853b3b"];
  const BASALT = ["#4a4a52", "#3c3c44", "#56565e", "#33333a"];
  const ENDSTONE = ["#dbdea0", "#cfd28f", "#e6e9b3", "#c3c67f", "#d6d99a"];
  const PURPUR = ["#a77ba7", "#9a6d9a", "#b48ab4", "#8e628e"];
  const BEDROCK = ["#575757", "#2b2b2b", "#7a7a7a", "#141414", "#444444"];
  const OBSIDIAN = ["#0f0a18", "#1d1230", "#2c1d48", "#150d24", "#3a2760"];
  const GOLD = ["#f5d43b", "#fff39a", "#e0b520", "#c99a12"];

  /* Builds every block texture and stores it in a CSS variable.
     style.css picks the right set for the current dimension:
     --ow-* = Overworld, --ne-* = Nether, --en-* = The End. */
  function makeTextures() {
    const root = document.documentElement.style;
    const set = (name, val) => root.setProperty(name, val);
    const solid = (colors, seed) => texture(16, 16, seed, (x, y, r) => pick(r, colors));
    // a "top" strip (6px tall) with drips, and a full block with that top on another material
    const drip = [];
    const rd = rng(11);
    for (let x = 0; x < 16; x++) drip[x] = 3 + Math.floor(rd() * 3);
    const top = (colors, seed) => texture(16, 6, seed, (x, y, r) => (y < drip[x] ? pick(r, colors) : "rgba(0,0,0,0)"));
    const topBlock = (topC, baseC, seed) => texture(16, 16, seed, (x, y, r) => (y < drip[x] ? pick(r, topC) : pick(r, baseC)));

    // Overworld: grass, dirt, stone
    set("--ow-top", top(GRASS, 12));
    set("--ow-ground", solid(DIRT, 7));
    set("--ow-deep", solid(STONE, 3));
    set("--ow-block", topBlock(GRASS, DIRT, 21));
    set("--ow-logo", solid(STONE, 3));
    // Nether: crimson nylium, netherrack, basalt
    set("--ne-top", top(NYLIUM, 13));
    set("--ne-ground", solid(NETHERRACK, 8));
    set("--ne-deep", solid(BASALT, 4));
    set("--ne-block", topBlock(NYLIUM, NETHERRACK, 22));
    set("--ne-logo", solid(GOLD, 5));
    // The End: end stone, purpur
    set("--en-top", top(ENDSTONE, 14));
    set("--en-ground", solid(ENDSTONE, 9));
    set("--en-deep", solid(PURPUR, 6));
    set("--en-block", topBlock(PURPUR, ENDSTONE, 23));
    set("--en-logo", solid(ENDSTONE, 9));
    // shared
    set("--tex-bedrock", solid(BEDROCK, 15));
    set("--tex-obsidian", solid(OBSIDIAN, 16));
    set("--tex-portal", texture(16, 16, 17, (x, y, r) => {
      const v = Math.sin((x + y * 0.7) * 0.9) + Math.cos((x * 0.6 - y) * 0.8) + r() * 0.8;
      return v > 1.2 ? "#c79bff" : v > 0.3 ? "#9b5cf0" : v > -0.6 ? "#7c3ad6" : "#5b1fa8";
    }));
    const plank = (base, dark, seed) => texture(16, 16, seed, (x, y, r) => {
      if (y % 4 === 3) return dark;
      if ((y < 4 && x === 5) || (y > 3 && y < 8 && x === 12) || (y > 7 && y < 12 && x === 2) || (y > 11 && x === 9)) return dark;
      return r() < 0.18 ? shade(base, -12) : r() < 0.12 ? shade(base, 10) : base;
    });
    set("--tex-plank", plank("#a8794a", "#7a5530", 31));
    set("--tex-dark-plank", plank("#5c3b1e", "#3a2412", 41));
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const c = (v) => Math.max(0, Math.min(255, v + amt));
    return "#" + ((c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, "0");
  }

  /* =========================================================
     PIXEL SPRITES
     ========================================================= */
  function sprite(rows, pal, scale = 4) {
    const w = Math.max(...rows.map((r) => r.length)), h = rows.length;
    const c = document.createElement("canvas");
    c.width = w * scale; c.height = h * scale;
    const g = c.getContext("2d");
    rows.forEach((row, y) => [...row.padEnd(w, ".")].forEach((ch, x) => {
      if (ch === "." || !pal[ch]) return;
      g.fillStyle = pal[ch]; g.fillRect(x * scale, y * scale, scale, scale);
    }));
    return c.toDataURL();
  }

  const PETS = {
    cat: {
      pal: { o: "#e8a33d", d: "#b86b1d", w: "#fff4e0", k: "#222", p: "#f49ac1" },
      body: [
        "...........o...o",
        "...........ooooo",
        "d..........okoko",
        "d..........ooop",
        "d.ooooooooooww.",
        ".ddodoodoodooo..",
        "..oooooooooooo..",
        "..owwwwwwwwwwo..",
      ],
      legs: [["..o.o......o.o..", "..d.d......d.d.."], ["...o.o....o.o...", "...d.d....d.d..."]],
      lines: ["Meow~ 🐱", "I sit on Ayush's keyboard", "console.log('purr')", "Feed me, human!"],
    },
    dog: {
      pal: { w: "#eeeeee", g: "#9a9a9a", k: "#222", r: "#d33a3a" },
      body: [
        "..........g.....",
        "..........gwwww.",
        "..........gwwkw.",
        "w.........wwwwwk",
        "w.wwwwwwwrrrww..",
        ".wwwwwwwwwwww...",
        "..wwwwwwwwwww...",
        "..wgwwwwwwwgw...",
      ],
      legs: [["..w.w.....w.w...", "..g.g.....g.g..."], ["...w.w...w.w....", "...g.g...g.g...."]],
      lines: ["Woof! 🐶", "Ayush takes me on walks", "Did someone say fetch?", "Good boy.exe running"],
    },
    axolotl: {
      pal: { p: "#f7a6c8", q: "#d9709d", m: "#e0459a", k: "#222" },
      body: [
        "..........m.m...",
        "q.........ppppm.",
        "qq.......pkppkp.",
        ".qpppppppppppppm",
        "..pppppppppqqp..",
        "..ppppppppppp...",
      ],
      legs: [["..p.p.....p.p...", "..q.q.....q.q..."], ["...p.p...p.p....", "...q.q...q.q...."]],
      lines: ["blub blub 🫧", "I'm the coolest pet here", "Playing dead... jk", "Splash!"],
    },
    chicken: {
      pal: { w: "#ffffff", g: "#d8d8d8", r: "#e23b3b", y: "#f2b632", k: "#222" },
      body: [
        "..........ww....",
        "..........wkwyy.",
        "..........wwwyy.",
        "w.........wwr...",
        "wwwwwwwwwwwwr...",
        ".wwwgggwwwww....",
        "..wwwwwwwww.....",
      ],
      legs: [["....y...y.......", "...yy..yy......."], [".....y.y........", "....yy.yy......."]],
      lines: ["Bawk! 🐔", "I lay eggs, Ayush lays code", "cluck.exe", "Why did I cross the page?"],
    },
  };
  const petFrames = {};
  for (const [k, p] of Object.entries(PETS)) petFrames[k] = p.legs.map((l) => sprite([...p.body, ...l], p.pal));

  const clickedPets = new Set();
  function petTalk(kind, host, x) {
    const p = PETS[kind];
    const b = document.createElement("div");
    b.className = "pet-bubble";
    b.textContent = p.lines[Math.floor(Math.random() * p.lines.length)];
    b.style.left = x + "px";
    host.appendChild(b);
    setTimeout(() => b.remove(), 1800);
    for (let i = 0; i < 4; i++) {
      const h = document.createElement("span");
      h.className = "heart-p"; h.textContent = "❤️";
      h.style.left = x - 20 + Math.random() * 40 + "px";
      h.style.bottom = 120 + Math.random() * 20 + "px";
      h.style.animationDelay = i * 0.1 + "s";
      host.appendChild(h);
      setTimeout(() => h.remove(), 1500);
    }
    sfx(kind === "dog" ? 300 : kind === "cat" ? 900 : kind === "chicken" ? 1200 : 600, 0.12, "triangle", 0.1);
    clickedPets.add(kind);
    if (clickedPets.size === 4) advancement("🐾", "Pet Whisperer", "Petted all four pets", "challenge");
  }

  function spawnPets() {
    const walkers = [];
    $$("[data-pets]").forEach((ground) => {
      ground.dataset.pets.split(",").forEach((kind, i) => {
        if (!PETS[kind]) return;
        const el = document.createElement("div");
        el.className = "pet";
        el.style.backgroundImage = `url(${petFrames[kind][0]})`;
        if (kind === "axolotl" || kind === "chicken") el.style.height = "40px";
        el.title = `${kind} — click me!`;
        ground.appendChild(el);
        const w = { el, kind, ground, x: 60 + Math.random() * Math.max(100, ground.clientWidth - 160), dir: Math.random() < 0.5 ? -1 : 1, speed: 0.5 + Math.random() * 0.5, idle: 0, frame: 0, ft: 0, hop: 0 };
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          w.hop = 1; w.idle = 90;
          petTalk(kind, ground, w.x + 32);
        });
        walkers.push(w);
      });
    });

    let last = performance.now();
    function tick(now) {
      const dt = Math.min(50, now - last) / 16.67; last = now;
      walkers.forEach((w) => {
        const max = w.ground.clientWidth - 70;
        if (w.idle > 0) { w.idle -= dt; }
        else {
          w.x += w.dir * w.speed * dt;
          if (w.x < 10 || w.x > max) { w.dir *= -1; w.x = Math.max(10, Math.min(max, w.x)); }
          if (Math.random() < 0.004) w.idle = 60 + Math.random() * 140;
          if (Math.random() < 0.002) w.dir *= -1;
          w.ft += dt;
          if (w.ft > 9) { w.ft = 0; w.frame ^= 1; w.el.style.backgroundImage = `url(${petFrames[w.kind][w.frame]})`; }
        }
        if (w.hop > 0) w.hop = Math.max(0, w.hop - 0.06 * dt);
        const y = w.hop > 0 ? -Math.sin(w.hop * Math.PI) * 26 : 0;
        w.el.style.left = w.x + "px";
        w.el.style.transform = `translateY(${y}px) scaleX(${w.dir})`;
      });
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* cursor-following cat */
  let petFollow = true;
  function cursorPet() {
    const el = $("#cursorPet");
    if (!el || matchMedia("(pointer: coarse)").matches) { if (el) el.style.display = "none"; return; }
    el.style.backgroundImage = `url(${petFrames.cat[0]})`;
    let mx = innerWidth / 2, my = innerHeight / 2, x = mx, y = my, dir = 1, f = 0, ft = 0;
    addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; });
    (function loop() {
      const tx = mx - 70 * dir, ty = my + 18;
      const dx = tx - x, dy = ty - y;
      if (petFollow) { x += dx * 0.06; y += dy * 0.06; }
      const moving = Math.abs(dx) + Math.abs(dy) > 6 && petFollow;
      if (Math.abs(mx - x) > 90) dir = mx > x ? 1 : -1;
      if (moving && ++ft > 8) { ft = 0; f ^= 1; el.style.backgroundImage = `url(${petFrames.cat[f]})`; }
      el.style.transform = `translate(${x}px, ${y}px) scaleX(${dir})`;
      el.classList.toggle("hidden", !petFollow);
      requestAnimationFrame(loop);
    })();
  }

  /* avatar */
  function drawAvatar() {
    const c = $("#avatar"); if (!c) return;
    const rows = [
      "................",
      "...hhhhhhhhhh...",
      "..hhhhhhhhhhhh..",
      "..hhhhhhhhhhhh..",
      "..hhhsshhshhhh..",
      "..hsssssssssshh.",
      "..hswessssewsh..",
      "...ssssSSssss...",
      "...sssmmmmsss...",
      "...SssssssssS...",
      "......SSSS......",
      "....tttssttt....",
      "..tttttttttttt..",
      ".tttttttttttttt.",
      ".ttttTttttTtttt.",
      ".tttttttttttttt.",
    ];
    const pal = { h: "#24160e", s: "#c08562", S: "#a26a4b", w: "#ffffff", e: "#2e1d14", m: "#7a3e2e", t: "#3c7dd9", T: "#2c5fa8" };
    const img = new Image();
    img.onload = () => { const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, 16, 16); };
    img.src = sprite(rows, pal, 1);
    let blink = () => {
      const g = c.getContext("2d");
      g.fillStyle = pal.s; g.fillRect(4, 6, 2, 1); g.fillRect(10, 6, 2, 1);
      setTimeout(() => img.onload(), 140);
      setTimeout(blink, 2500 + Math.random() * 3000);
    };
    setTimeout(blink, 2000);
    c.addEventListener("click", () => { advancement("👋", "Say Hi", "Poked Ayush's avatar"); });
  }

  /* hearts & food */
  function bars() {
    const h = $("#hearts"), f = $("#food");
    if (h) { h.innerHTML = "<span>❤️</span>".repeat(10); h.title = "Health 10/10 (sleep: debatable)"; }
    if (f) { f.innerHTML = "<span>🍗</span>".repeat(10); f.title = "Hunger 10/10 — always hungry to learn"; }
    h?.addEventListener("click", () => { h.classList.remove("beat"); void h.offsetWidth; h.classList.add("beat"); });
  }

  /* =========================================================
     ADVANCEMENT TOASTS
     ========================================================= */
  const granted = new Set();
  function advancement(icon, title, desc, type = "adv") {
    if (granted.has(title)) return;
    granted.add(title);
    const wrap = $("#toasts"); if (!wrap) return;
    const t = document.createElement("div");
    t.className = "toast";
    const label = type === "challenge" ? "Challenge Complete!" : type === "goal" ? "Goal Reached!" : "Advancement Made!";
    t.innerHTML = `<div class="road-icon">${icon}</div><div><p class="t1" style="${type === "challenge" ? "color:#ff55ff" : ""}">${label}</p><p class="t2">${title}</p><p class="t3">${desc}</p></div>`;
    wrap.appendChild(t);
    setTimeout(() => t.remove(), 4200);
    sfx(type === "challenge" ? 988 : 784, 0.12, "triangle", 0.07);
    setTimeout(() => sfx(type === "challenge" ? 1319 : 1047, 0.16, "triangle", 0.07), 110);
  }

  function observeSections() {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const [icon, title, desc] = (e.target.dataset.adv || "").split("|");
        if (title) setTimeout(() => advancement(icon, title, desc), 300);
        io.unobserve(e.target);
      });
    }, { threshold: 0.35 });
    $$("[data-adv]").forEach((s) => io.observe(s));

    const tio = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); tio.unobserve(e.target); } });
    }, { threshold: 0.2 });
    $$(".proj-card").forEach((i) => tio.observe(i));

    document.addEventListener("guitar:note", (e) => {
      if (e.detail.count === 1) advancement("🎵", "First Note", "Played a note on Ayush's guitar");
      if (e.detail.count === 60) advancement("🤘", "Rockstar", "Played 60 notes", "challenge");
    });
  }

  /* =========================================================
     HOTBAR + XP BAR
     ========================================================= */
  function hotbar() {
    const links = $$("#hotbar a");
    const tip = $("#hotbarTip");
    links.forEach((a, i) => {
      a.dataset.key = i + 1;
      // click sound comes from blockClicks()
    });
    let tipT;
    const showTip = (name) => {
      if (!tip) return;
      tip.textContent = name; tip.classList.add("show");
      clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove("show"), 1600);
    };
    let active = -1;
    const sections = links.map((a) => $(a.getAttribute("href")));
    const update = () => {
      const mid = innerHeight * 0.4;
      let idx = 0;
      sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < mid) idx = i; });
      if (idx !== active) {
        active = idx;
        links.forEach((a, i) => a.classList.toggle("active", i === idx));
        showTip(links[idx].dataset.name);
      }
      // XP
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? scrollY / max : 0;
      const lvl = Math.floor(p * 10);
      $("#xpLevel").textContent = lvl;
      $("#xpFill").style.width = (lvl >= 10 ? 100 : (p * 10 - lvl) * 100) + "%";
      if (lvl >= 10) advancement("⬛", "Hit Bedrock", "Scrolled all the way to the bottom", "goal");
      const xyz = $("#xyz");
      if (xyz) xyz.textContent = `${Math.round(mouseX)} / 64 / ${Math.round(scrollY)}`;
    };
    addEventListener("scroll", update, { passive: true });
    update();

    document.addEventListener("keydown", (e) => {
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 9 && links[n - 1]) { links[n - 1].click(); }
    });
  }
  let mouseX = 0;
  addEventListener("mousemove", (e) => { mouseX = e.clientX; }, { passive: true });

  /* =========================================================
     HERO: typing, splash, floating code, stars
     ========================================================= */
  const SPLASHES = [
    "Now with guitar!", "3 Gold medals!", "Bits to Bytes 2K26!", "SIH 2026!", "Veridian Bank is live!",
    "Suryantra online!", "PackSmart AI!", "GDG Rookie!", "Impulse 2026 designer!", "Python · C++ · Java!",
    "Robotic car champion!", "Also try the terminal!", "Enter the Nether!", "Fast learner!",
    "Semester 3 loading...", "Pets included!", "Press 1-9!", "Ctrl+C, Ctrl+Craft!", "Plays Perfect!",
  ];
  function hero() {
    const sp = $("#splash");
    let si = 0;
    const next = () => { si = (si + 1 + Math.floor(Math.random() * (SPLASHES.length - 1))) % SPLASHES.length; sp.textContent = SPLASHES[si]; };
    if (sp) { next(); setInterval(next, 4000); $(".logo")?.addEventListener("click", () => { next(); }); }

    const typed = $("#typed");
    const cmds = ["whoami", "cd projects/suryantra", "python packsmart_ai.py", "git push veridian-bank", "./guitar --song perfect", "unlock --skill next"];
    let ci = 0, ch = 0, del = false;
    (function type() {
      if (!typed) return;
      const s = cmds[ci];
      if (!del) { typed.textContent = s.slice(0, ++ch); if (ch === s.length) { del = true; return setTimeout(type, 1600); } }
      else { typed.textContent = s.slice(0, --ch); if (ch === 0) { del = false; ci = (ci + 1) % cmds.length; } }
      setTimeout(type, del ? 35 : 80);
    })();

    const cf = $("#codeFloat");
    const snippets = ["while(alive) { learn(); }", "<html>", "git push", "#include <iostream>", "print('hello world')",
      "public static void main()", "for (i=0; i<6; i++) strum(i);", "std::cout << \"hi\";", "return 0;", "unlock(newSkill);",
      "// TODO: sleep", "player.mine(diamond)", "medals.gold = 3;", "console.log(\"⛏️\")"];
    if (cf) snippets.forEach((s, i) => {
      const e = document.createElement("span");
      e.textContent = s;
      e.style.left = (i * 7.3 + Math.random() * 4) % 96 + "%";
      e.style.animationDuration = 28 + Math.random() * 30 + "s";
      e.style.animationDelay = -Math.random() * 50 + "s";
      cf.appendChild(e);
    });

    const stars = $(".stars");
    if (stars) for (let i = 0; i < 90; i++) {
      const s = document.createElement("i");
      s.style.left = Math.random() * 100 + "%"; s.style.top = Math.random() * 70 + "%";
      s.style.animationDelay = Math.random() * 3 + "s";
      stars.appendChild(s);
    }
    // rising embers (orange in the Nether, purple in the End)
    const embers = $(".embers");
    if (embers) for (let i = 0; i < 40; i++) {
      const e = document.createElement("i");
      e.style.left = Math.random() * 100 + "%";
      e.style.setProperty("--dx", (Math.random() * 80 - 40) + "px");
      e.style.animationDuration = 8 + Math.random() * 10 + "s";
      e.style.animationDelay = -Math.random() * 18 + "s";
      embers.appendChild(e);
    }
    $("#year").textContent = new Date().getFullYear();
  }

  /* =========================================================
     DIMENSIONS (themes) + SOUND
     overworld = light, nether = dark red, end = dark purple
     ========================================================= */
  const DIMS = {
    overworld: { name: "Overworld", adv: null },
    nether: { name: "The Nether", adv: ["🔥", "We Need to Go Deeper", "Travelled to the Nether"] },
    end: { name: "The End", adv: ["🌌", "The End?", "Travelled to the End"] },
  };
  let dimension = "overworld";
  function setDimension(dim, announce = false) {
    if (!DIMS[dim]) dim = "overworld";
    dimension = dim;
    document.body.classList.remove("overworld", "nether", "end");
    document.body.classList.add(dim);
    $$("#dims button").forEach((b) => b.classList.toggle("on", b.dataset.dim === dim));
    const label = $("#portalLabel"), portal = $("#portal");
    if (label) label.textContent = dim === "overworld" ? "Enter the Nether" : "Back to the Overworld";
    if (portal) portal.title = label ? label.textContent : "";
    const dn = $("#dimName"); if (dn) dn.textContent = dim;
    try { localStorage.setItem("ayush-dimension", dim); } catch (_) {}
    if (announce && DIMS[dim].adv) advancement(...DIMS[dim].adv);
  }
  /* portal animation: purple flash, then switch */
  function travel(dim) {
    if (dim === dimension) return;
    const au = A(); au && au.hiss(0.9);
    $("#portal")?.classList.add("warp");
    const o = document.createElement("div"); o.className = "warp-overlay"; document.body.appendChild(o);
    setTimeout(() => setDimension(dim, true), 450);
    setTimeout(() => { o.remove(); $("#portal")?.classList.remove("warp"); }, 1000);
    sfx(dim === "overworld" ? 520 : dim === "nether" ? 180 : 300, 0.4, "sine", 0.08);
  }
  function toggles() {
    let saved = null;
    try { saved = localStorage.getItem("ayush-dimension"); } catch (_) {}
    setDimension(saved || "overworld");
    $$("#dims button").forEach((b) => b.addEventListener("click", () => travel(b.dataset.dim)));
    $("#portal")?.addEventListener("click", () => travel(dimension === "overworld" ? "nether" : "overworld"));
    const sb = $("#soundBtn");
    sb.addEventListener("click", () => {
      const au = A(); if (!au) return;
      au.ensure();
      au.setMuted(!au.muted);
      sb.textContent = au.muted ? "🔇" : "🔊";
    });
  }

  /* =========================================================
     INVENTORY
     ========================================================= */
  /* [emoji, name, description, count] — edit freely */
  const ITEMS = [
    ["🐍", "Python", "My go-to language for scripts, AI tools and projects.", 1],
    ["➕", "C++", "Problem solving and core programming concepts.", 1],
    ["☕", "Java", "Object-oriented programming.", 1],
    ["🌐", "HTML", "Building web pages (like this one!).", 1],
    ["🤖", "Prompt Engineering", "Several prompt engineering certificates. I talk to AI fluently.", 1],
    ["✨", "Generative AI", "Outskill GenAI Mastermind and be10X AI Tools & Claude workshop.", 1],
    ["🔥", "Firebase & AI", "Building production apps with Firebase & AI (GDG).", 1],
    ["📱", "PWA", "Progressive Web Apps for beginners (Cursa).", 1],
    ["⚙️", "Hardware & Robotics", "Suryantra machine, the autonomous robotic car and the Guardian Glove.", 1],
    ["🎨", "Graphic Design", "Graphic designer for Impulse 2026.", 1],
    ["🎬", "Video Editing", "I edit videos now and then.", 1],
    ["🗣️", "Communication", "Good at talking with people and coordinating teams.", 1],
    ["⚡", "Fast Learner", "I pick up new things quickly and love exploring.", 1],
    ["🔁", "Open to Feedback", "Good or bad, I take it, learn and improve.", 1],
    ["🤝", "Teamwork", "Hackathons, fests and team projects.", 1],
    ["🎪", "Event Management", "School events team → Impulse 2026 core committee.", 1],
    ["📚", "Reading", "Encyclopedias and visual dictionaries.", 64],
    ["🎸", "Guitar", "Six strings, endless riffs. Play it below!", 1],
    ["🎮", "Gaming", "Minecraft at heart.", 1],
    ["🏅", "Medals", "3 gold, 2 silver, 1 bronze at Bits to Bytes 2K26.", 6],
    ["📜", "Certificates", "10+ and counting.", 10],
  ];
  function inventory() {
    const grid = $("#invGrid"), tip = $("#invTip");
    if (!grid) return;
    for (let i = 0; i < 27; i++) {
      const it = ITEMS[i];
      const s = document.createElement("div");
      s.className = "inv-slot";
      if (it) {
        s.innerHTML = it[0] + (it[3] > 1 ? `<span class="cnt">${it[3]}</span>` : "");
        s.title = it[1];
        const show = () => {
          tip.innerHTML = `<b>${it[1]}</b>${it[2]}`;
          $$(".inv-slot.sel").forEach((x) => x.classList.remove("sel")); s.classList.add("sel");
        };
        s.addEventListener("mouseenter", show);
        s.addEventListener("click", () => { show(); });
      }
      grid.appendChild(s);
    }
  }

  /* =========================================================
     F3 + CREEPER
     ========================================================= */
  function f3() {
    const el = $("#fps"); if (!el) return;
    let frames = 0, t0 = performance.now();
    (function loop(t) {
      frames++;
      if (t - t0 > 1000) { el.textContent = frames; frames = 0; t0 = t; }
      requestAnimationFrame(loop);
    })(t0);
  }

  function particles(x, y, colors, n = 14) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement("div");
      p.className = "particle";
      p.style.background = colors[Math.floor(Math.random() * colors.length)];
      p.style.left = x + "px"; p.style.top = y + "px";
      document.body.appendChild(p);
      const vx = (Math.random() - 0.5) * 8, vy0 = -Math.random() * 8 - 2;
      let px = x, py = y, vy = vy0, life = 0;
      (function step() {
        life++; vy += 0.45; px += vx; py += vy;
        p.style.transform = `translate(${px - x}px, ${py - y}px)`;
        p.style.opacity = 1 - life / 45;
        if (life < 45) requestAnimationFrame(step); else p.remove();
      })();
    }
  }

  let exploding = false;
  function creeper(btn) {
    if (exploding) return;
    exploding = true;
    const au = A(); au && au.hiss(1.4);
    const old = btn ? btn.textContent : "";
    if (btn) btn.textContent = "Ssssss...";
    setTimeout(() => {
      au && au.boom();
      document.body.classList.remove("shake"); void document.body.offsetWidth;
      document.body.classList.add("shake");
      const b = document.createElement("div"); b.className = "boom"; document.body.appendChild(b);
      setTimeout(() => b.remove(), 700);
      particles(innerWidth / 2, innerHeight / 2, ["#55c255", "#2f7a2f", "#8be38b", "#222", "#9a9a9a"], 40);
      if (btn) btn.textContent = old;
      advancement("💥", "You Clicked It Anyway", "Blew up the portfolio (it respawned)", "challenge");
      exploding = false;
    }, 1400);
  }

  /* "place block" sound for every button, link and clickable card.
     Skipped where something already makes its own sound (guitar, pets, dimension travel). */
  function blockClicks() {
    const CLICKABLE = "a, button, .inv-slot, .road-card, .road-final, .trophy, .cert, .hobby, .proj-card, #avatar, .hearts, .logo";
    const OWN_SOUND = ".guitar, .guitar-controls, #dims, #portal, #soundBtn, .pet, #creeperBtn";
    document.addEventListener("click", (e) => {
      const el = e.target.closest(CLICKABLE);
      if (!el || el.closest(OWN_SOUND)) return;
      blockSound("place");
    });
  }

  /* block-break particles when clicking empty background */
  function clickParticles() {
    document.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("a, button, input, textarea, form, .mc-panel, .code-panel, .term, .guitar, .f3, .pet, .hotbar, .topbar, .road-card, .road-final, .proj-card, .cert, .trophy, .portal")) return;
      const onGround = t.closest(".ground, .strata");
      const colors = {
        overworld: onGround ? DIRT : ["#ffffff", "#d0ecff", "#a8d8ff", "#ffe066"],
        nether: onGround ? NETHERRACK : ["#ff9a3c", "#ff6a00", "#ffd27a", "#7a1a1a"],
        end: onGround ? ENDSTONE : ["#d9a6ff", "#a855ff", "#ffffff", "#5b1fa8"],
      }[dimension];
      particles(e.clientX, e.clientY, colors, 10);
      blockSound("break");
    });
  }

  /* =========================================================
     ACHIEVEMENTS ROADMAP  (data comes from data.js)
     ========================================================= */
  const DATA = Object.assign({ achievements: [], contact: {}, socials: [], projects: [], certificates: [], trophies: { items: [], other: [] } }, window.PORTFOLIO_DATA || {});
  const STATUS = {
    done: { label: "Unlocked", group: "✔ Unlocked", cls: "done" },
    progress: { label: "In progress", group: "⏳ In progress right now", cls: "progress" },
    locked: { label: "Next step", group: "🔒 Next steps", cls: "locked" },
    final: { label: "Final goal", group: "👑 Final goal", cls: "final" },
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const linkTarget = (url) => (url.startsWith("#") ? "" : ' target="_blank" rel="noopener"');

  /* reveal elements when they scroll into view */
  function reveal(els) {
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
    els.forEach((e) => io.observe(e));
  }

  function achievementsRoadmap() {
    const road = $("#advRoad"); if (!road) return;
    const list = DATA.achievements;
    const count = (s) => list.filter((a) => a.status === s).length;
    const done = count("done"), prog = count("progress"), left = count("locked") + count("final");

    // summary numbers + progress bar (in-progress counts as half)
    $("#advCounts").innerHTML = `
      <div class="c-done"><b>${done}</b><span>Unlocked</span></div>
      <div class="c-prog"><b>${prog}</b><span>In progress</span></div>
      <div class="c-left"><b>${left}</b><span>Steps left</span></div>`;
    const pct = Math.round(((done + prog * 0.5) / (list.length || 1)) * 100);
    setTimeout(() => { $("#advProgressFill").style.width = pct + "%"; }, 300);
    $("#advProgressText").textContent = `${done} / ${list.length} unlocked · ${pct}% to the final goal`;

    // one group per status, steps keep their order number from data.js
    ["done", "progress", "locked"].forEach((status) => {
      const items = list.map((a, i) => ({ ...a, n: i + 1 })).filter((a) => a.status === status);
      if (!items.length) return;
      const g = document.createElement("div");
      g.className = "road-group"; g.dataset.status = status;
      g.innerHTML = `<p class="road-group-title">${STATUS[status].group} <span class="muted">(${items.length})</span></p><ol class="road-list"></ol>`;
      const ol = $(".road-list", g);
      items.forEach((a) => {
        const li = document.createElement("li");
        li.className = `road-step ${STATUS[status].cls}`;
        li.innerHTML = `
          <div class="road-node">${status === "done" ? "✔" : a.n}</div>
          <div class="road-card" tabindex="0">
            <div class="road-icon">${a.icon}</div>
            <div>
              <h3>${esc(a.title)}</h3>
              <p>${esc(a.desc)}</p>
            </div>
            <div class="road-meta">
              <span class="chip ${STATUS[status].cls}">${STATUS[status].label}</span>
              ${a.when ? `<span class="road-when">${esc(a.when)}</span>` : ""}
              ${a.link ? `<a class="road-link" href="${esc(a.link.url)}"${linkTarget(a.link.url)}>${esc(a.link.label)} ↗</a>` : ""}
            </div>
          </div>`;
        const card = $(".road-card", li);
        const act = (e) => {
          if (e.target.closest("a")) return;
          const r = card.getBoundingClientRect();
          if (status === "done") { particles(r.left + 40, r.top + r.height / 2, ["#55ff55", "#ffd83d", "#fff"], 12); }
          else if (status === "progress") toastMsg("⏳", "Working on it!", a.title);
          else toastMsg("🔒", "Not unlocked yet", `Step ${a.n}: ${a.title}`);
        };
        card.addEventListener("click", act);
        card.addEventListener("keydown", (e) => { if (e.key === "Enter") act(e); });
        ol.appendChild(li);
      });
      road.appendChild(g);
    });

    // the final goal gets its own big card at the end
    list.filter((a) => a.status === "final").forEach((a) => {
      const g = document.createElement("div");
      g.className = "road-group"; g.dataset.status = "locked";
      g.innerHTML = `<p class="road-group-title">${STATUS.final.group}</p>
        <div class="road-final" tabindex="0">
          <div class="road-icon">${a.icon}</div>
          <h3>${esc(a.title)}</h3>
          <p>${esc(a.desc)}</p>
          <span class="chip final">${esc(a.when || "Final goal")}</span>
        </div>`;
      $(".road-final", g).addEventListener("click", () => {
        toastMsg("🐉", "The Final Boss", "One day… 👑");
        particles(innerWidth / 2, innerHeight / 2, ["#b45ad8", "#e3a8ff", "#fff", "#5d2378"], 24);
      });
      road.appendChild(g);
    });

    reveal($$(".road-step", road));

    // filter buttons show/hide whole groups
    $$("#advFilters button").forEach((b) => b.addEventListener("click", () => {
      $$("#advFilters button").forEach((x) => x.classList.toggle("on", x === b));
      const f = b.dataset.filter;
      $$(".road-group", road).forEach((g) => { g.style.display = f === "all" || g.dataset.status === f ? "" : "none"; });
      // (click sound from blockClicks)
    }));
  }

  /* =========================================================
     PROJECTS  (data comes from data.js)
     ========================================================= */
  const PROJECT_STATUS = { live: "Live", hardware: "Hardware", dev: "In development", award: "Award winner" };
  function projectsSection() {
    const grid = $("#projGrid"); if (!grid) return;
    DATA.projects.forEach((p) => {
      const card = document.createElement("article");
      card.className = "proj-card";
      card.innerHTML = `
        <div class="proj-head">
          <div class="item-frame">${p.icon}</div>
          <div>
            <h3>${esc(p.name)}</h3>
            <span class="chip ${esc(p.status)}">${PROJECT_STATUS[p.status] || esc(p.status)}</span>
          </div>
        </div>
        <div class="tags">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join("")}</div>
        <p>${esc(p.desc)}</p>
        <div class="proj-links">
          ${p.github ? `<a class="mc-btn small" href="${esc(p.github)}" target="_blank" rel="noopener">🐙 GitHub</a>` : ""}
          ${p.live ? `<a class="mc-btn small" href="${esc(p.live)}" target="_blank" rel="noopener">🌐 Live app</a>` : ""}
          ${!p.github && !p.live ? `<span class="muted">${p.status === "dev" ? "🚧 Coming soon" : "🔧 Built offline (prototype)"}</span>` : ""}
        </div>`;
      card.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => advancement("🔗", "Explorer", "Opened one of Ayush's projects")));
      grid.appendChild(card);
    });
    reveal($$(".proj-card", grid));
  }

  /* =========================================================
     TROPHY ROOM + CERTIFICATES  (data comes from data.js)
     ========================================================= */
  function lootSection() {
    const t = DATA.trophies;
    const ev = $("#trophyEvent"); if (ev) ev.textContent = t.event || "";
    const shelf = $("#trophyShelf");
    if (shelf) (t.items || []).forEach((it) => {
      const d = document.createElement("div");
      d.className = "trophy"; d.title = `${it.count} × ${it.label}`;
      d.innerHTML = `<span class="t-count">×${it.count}</span><span class="t-icon">${it.icon}</span><span class="t-label">${esc(it.label)}</span>`;
      d.addEventListener("click", () => {
        d.classList.remove("shine"); void d.offsetWidth; d.classList.add("shine");
        const r = d.getBoundingClientRect();
        particles(r.left + r.width / 2, r.top + 30, ["#ffd83d", "#fff39a", "#ffffff", "#c99a12"], 14);
        // (click sound from blockClicks)
      });
      shelf.appendChild(d);
    });
    const other = $("#trophyOther");
    if (other) (t.other || []).forEach((o) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${o.icon}</span>${esc(o.label)}`;
      other.appendChild(li);
    });
    const grid = $("#certGrid");
    if (grid) DATA.certificates.forEach((c) => {
      const d = document.createElement("div");
      d.className = "cert";
      d.innerHTML = `<div class="book">📕</div><div><h4>${esc(c.title)}</h4><p class="enchant">${esc(c.enchant || "")}</p><p class="issuer">${esc(c.issuer || "")}</p></div>`;
      grid.appendChild(d);
    });
  }

  /* a toast that can repeat (unlike advancement(), which only fires once per title) */
  function toastMsg(icon, title, desc) {
    granted.delete(title);
    advancement(icon, title, desc);
  }

  /* =========================================================
     CONTACT  (data comes from data.js)
     ========================================================= */
  function contactSection() {
    const c = DATA.contact || {};
    const ul = $("#contactList");
    if (ul) {
      const rows = [
        ["📞", "Phone", c.phone, c.phone ? `tel:${c.phone.replace(/\s+/g, "")}` : ""],
        ["💬", "WhatsApp", c.whatsapp ? "+" + c.whatsapp : "", c.whatsapp ? `https://wa.me/${c.whatsapp}` : ""],
        ["✉️", "Email", c.email, c.email ? `mailto:${c.email}` : ""],
        ["📍", "Location", c.location, ""],
        ["🎓", "College", c.college, ""],
        ["🟢", "Status", c.availability, ""],
      ];
      rows.filter((r) => r[2]).forEach(([icon, label, value, href]) => {
        const li = document.createElement("li");
        li.innerHTML = `<span class="ci">${icon}</span><span class="cl">${label}</span>
          ${href ? `<a href="${href}" target="${href.startsWith("http") ? "_blank" : "_self"}" rel="noopener">${value}</a>` : `<b>${value}</b>`}
          ${label === "Phone" || label === "Email" ? `<button class="copy-btn" title="Copy">📋</button>` : ""}`;
        li.querySelector(".copy-btn")?.addEventListener("click", (e) => {
          navigator.clipboard?.writeText(value).then(() => {
            e.target.textContent = "✅"; setTimeout(() => (e.target.textContent = "📋"), 1200);
          });
          // (click sound from blockClicks)
        });
        ul.appendChild(li);
      });
    }
    const so = $("#socials");
    if (so) (DATA.socials || []).forEach((s) => {
      const a = document.createElement("a");
      a.className = "slot-link"; a.href = s.url; a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = `${s.icon}<span>${s.label}</span>`;
      so.appendChild(a);
    });

    // message form -> opens the visitor's email app
    const form = $("#contactForm");
    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const subject = `Portfolio message from ${fd.get("name")}`;
      const body = `${fd.get("message")}\n\n— ${fd.get("name")}${fd.get("email") ? " (" + fd.get("email") + ")" : ""}`;
      if (!c.email || c.email.includes("example.com")) {
        $("#formNote").textContent = "⚠️ Owner: add your real email in data.js to receive messages.";
        return;
      }
      location.href = `mailto:${c.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      $("#formNote").textContent = "✅ Your email app should open now. Thanks!";
      advancement("✉️", "Message in a Bottle", "Sent Ayush a message");
    });
  }

  /* =========================================================
     TERMINAL
     ========================================================= */
  function terminal() {
    const out = $("#termOut"), input = $("#termInput"), term = $("#term");
    if (!out || !input) return;
    const history = [];
    let hi = 0, used = false;

    const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
    const print = (html, cls = "") => {
      const d = document.createElement("div");
      if (cls) d.className = cls;
      d.innerHTML = html;
      out.appendChild(d);
      out.scrollTop = out.scrollHeight;
    };
    const goto = (id) => { const el = document.getElementById(id); if (el) { el.scrollIntoView({ behavior: "smooth" }); return true; } return false; };

    const SECTIONS = { home: "home", about: "about", skills: "about", projects: "projects", achievements: "achievements", roadmap: "achievements", loot: "loot", trophies: "loot", certificates: "loot", hobbies: "hobbies", gaming: "hobbies", guitar: "guitar", terminal: "terminal", contact: "contact" };
    const FILES = { "about.txt": "about", "projects.md": "projects", "achievements.json": "achievements", "medals.dat": "medals", "certificates.txt": "certificates", "skills.inv": "skills", "hobbies.cfg": "hobbies", "guitar.sh": "guitar", "contact.chest": "contact" };
    const link = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text || url)}</a>`;

    const C = {
      help: () => print(
        `<span class="gold">Available commands:</span>
  <span class="cmd">whoami</span>            who is Ayush?
  <span class="cmd">about</span>             short bio
  <span class="cmd">education</span>         school &amp; college
  <span class="cmd">projects</span>          things I've built (with links)
  <span class="cmd">achievements</span>      the step-by-step roadmap
  <span class="cmd">medals</span>            trophy room
  <span class="cmd">certificates</span>      my certificates
  <span class="cmd">skills</span>            languages &amp; skills
  <span class="cmd">hobbies</span>           guitar, gaming, reading…
  <span class="cmd">play &lt;chord&gt;</span>      play a chord (G C D Em Am E A Dm F Asus2 Bm7)
  <span class="cmd">perfect</span>           auto-play Perfect (Ed Sheeran), 4/4 D-D-D-D, capo 1
  <span class="cmd">fitoor</span>            auto-play Yeh Fitoor Mera (Arijit Singh), capo 2
  <span class="cmd">capo &lt;0-7&gt;</span>        put a capo on a fret (0 = off)
  <span class="cmd">nether</span> / <span class="cmd">end</span> / <span class="cmd">overworld</span>   change dimension
  <span class="cmd">goto &lt;section&gt;</span>    jump to a section
  <span class="cmd">ls</span> / <span class="cmd">cat &lt;file&gt;</span>     browse files
  <span class="cmd">contact</span> / <span class="cmd">socials</span>  how to reach me
  <span class="cmd">clear</span>             clear the screen
<span class="muted">…and a few secret ones 👀</span>`),
      whoami: () => print(`<span class="ok">Ayush Shaw</span>: B.Tech student (2nd year, 3rd sem) at Techno Bengal Institute of Technology (MAKAUT).
Builder 🛠️ · Python/C++/Java 💻 · Guitarist 🎸 · Gamer 🎮 · GDG on Campus rookie 🟢`),
      about: () => print(`Hey! I'm Ayush 👋 a fast learner who loves exploring and unlocking new skills.
I build software and hardware: Veridian Bank, PackSmart AI, Suryantra, a robotic car…
I take good and bad feedback, learn from it and keep improving.
Off-screen: guitar, gaming, graphic design, video editing and encyclopedias 📚`),
      education: () => print(`<span class="gold">🏫 School</span>
  Member of the school events team. Helped plan &amp; run school events.
<span class="gold">🎓 College</span>
  B.Tech · Techno Bengal Institute of Technology · MAKAUT
  2nd year, 3rd semester · GDG on Campus rookie team`),
      projects: () => print(`<span class="gold">🛠️ Projects:</span>\n` + DATA.projects.map((p) =>
        `  ${p.icon} <span class="cmd">${esc(p.name)}</span> <span class="muted">[${PROJECT_STATUS[p.status] || p.status}]</span>\n     ${esc(p.desc)}` +
        (p.github ? `\n     GitHub: ${link(p.github)}` : "") + (p.live ? `\n     Live:   ${link(p.live)}` : "")).join("\n")),
      achievements: () => {
        const mark = { done: '<span class="ok">✔</span>', progress: '<span class="gold">⏳</span>', locked: '<span class="muted">🔒</span>', final: '<span style="color:#ff55ff">👑</span>' };
        print(`<span class="gold">Achievement roadmap:</span>\n` + DATA.achievements
          .map((a, i) => `  ${String(i + 1).padStart(2)}. ${mark[a.status] || mark.locked} ${esc(a.title)}${a.status === "locked" ? ' <span class="muted">(next step)</span>' : a.status === "final" ? ' <span class="muted">(final goal)</span>' : ""}`).join("\n"));
      },
      medals: () => {
        const t = DATA.trophies;
        print(`<span class="gold">🏅 ${esc(t.event)}</span>\n` + t.items.map((i) => `  ${i.icon} ${i.label} × ${i.count}`).join("\n") +
          "\n" + t.other.map((o) => `  ${o.icon} ${esc(o.label)}`).join("\n"));
      },
      certificates: () => print(`<span class="gold">📚 Certificates:</span>\n` + DATA.certificates.map((c) => `  📕 ${esc(c.title)} <span class="muted">· ${esc(c.issuer)}</span>`).join("\n")),
      skills: () => print(ITEMS.map((i) => `  ${i[0]} <span class="cmd">${i[1]}</span>${i[3] > 1 ? " x" + i[3] : ""}: ${i[2]}`).join("\n")),
      hobbies: () => print(`🎸 Guitar · 🎮 Gaming (Minecraft) · 📚 Reading encyclopedias &amp; visual dictionaries
🎨 Graphic design (Impulse 2026) · 🎬 Video editing`),
      guitar: () => print(`🎸 Yes, I play guitar! Six strings: E A D G B E.
   Try: <span class="cmd">play G</span>, <span class="cmd">play Em</span>, <span class="cmd">perfect</span>, or <span class="cmd">goto guitar</span> to play it yourself.`),
      play: (a) => {
        if (!a[0]) return print(`usage: play &lt;chord&gt;: chords: ${Object.keys(window.Guitar.chords).filter((k) => !window.Guitar.chords[k].hidden).join(" ")}`, "warn");
        const name = window.Guitar.playChord(a[0]);
        name ? print(`🎵 Strumming <span class="ok">${name}</span>`) : print(`Unknown chord "${esc(a[0])}". Try: ${Object.keys(window.Guitar.chords).join(" ")}`, "err");
      },
      perfect: () => { const t = window.Guitar.riff(); print(t ? `🎶 Playing <span class="ok">${t}</span> (4/4 D-D-D-D, capo 1). Run <span class="cmd">perfect</span> again to stop.` : "⏹ Stopped."); },
      fitoor: () => { const t = window.Guitar.fitoor(); print(t ? `🎶 Playing <span class="ok">${t}</span> (capo 2, sounds in F#m). Run <span class="cmd">fitoor</span> again to stop.` : "⏹ Stopped."); },
      capo: (a) => {
        if (a[0] === undefined) return print(`🗜️ Capo is ${window.Guitar.getCapo() ? "on fret " + window.Guitar.getCapo() : "off"}. usage: capo &lt;0-7&gt;`);
        const n = window.Guitar.setCapo(a[0] === "off" ? 0 : a[0]);
        print(n ? `🗜️ Capo on fret <span class="ok">${n}</span>. Every open string is now ${n} semitone${n > 1 ? "s" : ""} higher.` : "🗜️ Capo off.");
      },
      jam: () => { const t = window.Guitar.jam(); print(t ? `🎶 Playing <span class="ok">${t}</span>.` : "⏹ Stopped."); },
      strum: () => { window.Guitar.strum("down"); print("🎵 *strum*"); },
      pets: (a) => {
        if (a[0] === "stay") { petFollow = false; return print("🐱 The cat sits down. (pets follow to call it back)"); }
        if (a[0] === "follow") { petFollow = true; return print("🐱 The cat follows your cursor again."); }
        print(`🐾 Pets on this site:
  🐱 cat      follows your cursor   (<span class="cmd">pets stay</span> / <span class="cmd">pets follow</span>)
  🐶 dog      guards the spawn point
  🩷 axolotl  vibes in the grass
  🐔 chicken  lives in the footer
Click them for a surprise!`);
      },
      goto: (a) => {
        const id = SECTIONS[(a[0] || "").toLowerCase()];
        if (id && goto(id)) print(`Teleported to <span class="ok">${esc(a[0])}</span> ✨`);
        else print(`sections: ${Object.keys(SECTIONS).join(" ")}`, "warn");
      },
      ls: () => print(Object.keys(FILES).map((f) => `<span class="cmd">${f}</span>`).join("   ")),
      cat: (a) => {
        const k = FILES[a[0]];
        if (k) C[k]([]); else print(`cat: ${esc(a[0] || "")}: No such file. Try <span class="cmd">ls</span>`, "err");
      },
      nether: () => { travel("nether"); print("🔥 Lighting the portal… welcome to the Nether.", "warn"); },
      end: () => { travel("end"); print("🌌 Jumping into the End portal…", "ok"); },
      overworld: () => { travel("overworld"); print("🌳 Back home in the Overworld.", "ok"); },
      dimension: (a) => (["nether", "end", "overworld"].includes(a[0]) ? C[a[0]]() : print("usage: dimension overworld|nether|end", "warn")),
      contact: () => {
        const c = DATA.contact;
        print([c.phone && `📞 ${esc(c.phone)}`, c.email && `✉️ ${link("mailto:" + c.email, c.email)}`, c.location && `📍 ${esc(c.location)}`]
          .filter(Boolean).join("\n") + `\n<span class="muted">Opening the Contact section…</span>`);
        goto("contact");
      },
      socials: () => print(DATA.socials.map((s) => `  ${s.icon} ${esc(s.label)}: ${link(s.url)}`).join("\n")),
      date: () => print(new Date().toString()),
      echo: (a, raw) => print(esc(raw.replace(/^echo\s*/, ""))),
      history: () => print(history.map((h, i) => `  ${i + 1}  ${esc(h)}`).join("\n") || "(empty)"),
      clear: () => { out.innerHTML = ""; },
      sudo: () => print("ayush is not in the sudoers file. This incident will be reported to the Ender Dragon. 🐉", "err"),
      rm: () => print("Nice try. Bedrock is unbreakable. 🪨", "err"),
      exit: () => print("You can't exit a world this good 😄", "warn"),
      creeper: () => { print("Ssssss... 💚", "ok"); creeper(null); },
      gamemode: (a) => print(`Your game mode has been updated to ${esc(a[0] || "Survival")} Mode`, "gold"),
      seed: () => print("Seed: -2026 (Ayush's world)"),
      hello: () => print("Hey there! 👋 Type <span class=\"cmd\">help</span> to look around."),
      minecraft: () => print("⛏️ The best game ever made. Change my mind.", "ok"),
      hire: () => { print("💼 Great choice! Opening the contact section…", "ok"); goto("contact"); },
    };
    // aliases
    Object.assign(C, { hi: C.hello, school: C.education, college: C.education, inventory: C.skills, languages: C.skills, cd: C.goto, cls: C.clear, "?": C.help, man: C.help, riff: C.perfect, song: C.perfect, "yeh-fitoor": C.fitoor, arijit: C.fitoor, certs: C.certificates, trophies: C.medals, github: C.socials });

    const run = (raw) => {
      const line = raw.trim();
      print(`<span class="prompt">ayush@portfolio:~$</span> ${esc(line)}`);
      if (!line) return;
      history.push(line); hi = history.length;
      const [cmd, ...args] = line.split(/\s+/);
      const fn = C[cmd.toLowerCase()];
      if (fn) fn(args, line);
      else print(`command not found: ${esc(cmd)} — type <span class="cmd">help</span>`, "err");
      if (!used) { used = true; advancement("💻", "Hacker Voice: I'm In", "Ran a command in the terminal"); }
      sfx(1200, 0.02, "square", 0.03);
    };

    print(`<span class="ok">AyushOS v2.0</span>: world loaded. <span class="muted">(${new Date().toDateString()})</span>
Type <span class="cmd">help</span> to see what you can do. Use ↑/↓ for history and Tab to autocomplete.
`);

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { run(input.value); input.value = ""; }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (hi > 0) input.value = history[--hi]; }
      else if (e.key === "ArrowDown") { e.preventDefault(); hi = Math.min(history.length, hi + 1); input.value = history[hi] || ""; }
      else if (e.key === "Tab") {
        e.preventDefault();
        const v = input.value.toLowerCase();
        const m = Object.keys(C).filter((k) => k.startsWith(v));
        if (m.length === 1) input.value = m[0] + " ";
        else if (m.length > 1) print(m.join("  "), "muted");
      }
    });
    term.addEventListener("click", () => input.focus({ preventScroll: true }));

    const q = $("#quickCmds");
    ["help", "whoami", "projects", "achievements", "medals", "certificates", "socials", "play G", "perfect", "fitoor", "nether", "creeper"].forEach((c) => {
      const b = document.createElement("button");
      b.className = "mc-btn"; b.textContent = c;
      b.addEventListener("click", () => run(c));
      q.appendChild(b);
    });
  }

  /* =========================================================
     BOOT
     ========================================================= */
  function boot() {
    makeTextures();
    hero();
    toggles();
    drawAvatar();
    bars();
    spawnPets();
    cursorPet();
    inventory();
    projectsSection();
    achievementsRoadmap();
    lootSection();
    contactSection();
    hotbar();
    observeSections();
    f3();
    clickParticles();
    blockClicks();
    terminal();
    $("#creeperBtn")?.addEventListener("click", (e) => creeper(e.currentTarget));
    setTimeout(() => advancement("🌍", "Welcome to Ayush's World", "Spawned on the portfolio"), 900);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
