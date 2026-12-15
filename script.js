/* © 2025-2026 Ayush Shaw. All rights reserved. */
// Ayush Shaw: portfolio interactions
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

  // Pixel textures (generated, no image files needed)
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

  // Pixel sprites
  /* Sprites are drawn one canvas pixel per art pixel and shown at a whole-number size
     (3x, 4x, 5x) with image-rendering: pixelated, so every block stays square and sharp.
     Each block gets light from above: a lighter top edge and a darker bottom edge,
     which gives the flat side views some depth, like Minecraft's own shading.
     scale2x() is kept for the round, smooth look if it is ever wanted again (smooth = true). */
  function scale2x(g) {
    const h = g.length, w = g[0].length, out = [];
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? "." : g[y][x]);
    for (let y = 0; y < h; y++) {
      let r0 = "", r1 = "";
      for (let x = 0; x < w; x++) {
        const p = g[y][x], A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1);
        r0 += (C === A && C !== D && A !== B ? A : p) + (A === B && A !== C && B !== D ? B : p);
        r1 += (D === C && D !== B && C !== A ? C : p) + (B === D && B !== A && D !== C ? D : p);
      }
      out.push(r0, r1);
    }
    return out;
  }
  const SMOOTH_PASSES = 3;
  const tint = (hex, k) => {                  // k > 0 lighter, k < 0 darker
    const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  };
  const dark = (hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 10 < 45; };
  function sprite(rows, pal, scale = 1, smooth = false) {
    const w0 = Math.max(...rows.map((r) => r.length));
    let g = rows.map((r) => r.padEnd(w0, "."));
    if (smooth) for (let i = 0; i < SMOOTH_PASSES; i++) g = scale2x(g);
    const px = 1;
    const c = document.createElement("canvas");
    c.width = g[0].length * px; c.height = g.length * px;
    const ctx = c.getContext("2d");
    const empty = (x, y) => y < 0 || y >= g.length || g[y][x] === "." || !pal[g[y][x]];
    g.forEach((row, y) => { for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || !pal[ch]) continue;
      let col = pal[ch];
      if (!smooth && col[0] === "#" && col.length === 7 && !dark(col)) {
        if (empty(x, y - 1)) col = tint(col, 0.2);          // lit top edge
        else if (empty(x, y + 1)) col = tint(col, -0.22);   // shaded underside
      }
      ctx.fillStyle = col; ctx.fillRect(x * px, y * px, px, px);
    } });
    return c.toDataURL();
  }

  const PETS = {
    cat: {
      name: "Cat", voice: "meow", hearts: true,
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
      name: "Dog", voice: "bark", hearts: true,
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
      name: "Axolotl", voice: "squeak", hearts: true,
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
      name: "Chicken", voice: "cluck", hearts: true,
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
    cow: {
      name: "Cow", voice: "moo", hearts: true,
      pal: { w: "#f1f1f1", g: "#cfcfcf", k: "#3b2a20", e: "#111", p: "#e6a4a4", h: "#e8e0c8" },
      body: [
        "............h..h",
        "...........kkkkk",
        "w..........kewkk",
        "w.wwkkwwwwwkwwww",
        "wwwkkkkwwwwwwppp",
        ".wwwkkwwwkkwwppp",
        "..wwwwwwkkkwww..",
        "..gwwwwwwwwwwg..",
        "..wwwwpwwwwwww..",
      ],
      legs: [["..kw.kw....kw.kw", "..kw.kw....kw.kw", "..gg.gg....gg.gg"], ["...kw.kw..kw.kw.", "...kw.kw..kw.kw.", "...gg.gg..gg.gg."]],
      lines: ["Moooo! 🐮", "🥛 Got milk?", "I'm outstanding in my field", "Moo-ve along, nothing to see"],
    },
    strider: {
      name: "Strider", voice: "warble", speed: 0.45,
      pal: { r: "#b8403a", R: "#8c2c28", s: "#e3d6c8", e: "#1a1a1a", m: "#4a1414", l: "#7a2a26" },
      cold: { r: "#7d5a9a", R: "#5d3f78", l: "#4f3566", m: "#2e1a40" },
      body: [
        "...s..s.s..s.s..",
        "..s..s..s.s..s..",
        "..rrrrrrrrrrrr..",
        "..rrrrrrrrrerr..",
        "..rRrrrrrrrrrr..",
        "..rrrrrrrmmmmr..",
        "..rrRrrrrrrrRr..",
        "..RRRRRRRRRRRR..",
      ],
      legs: [
        ["....ll....ll....", "....ll....ll....", "....ll....ll....", "....ll....ll....", "....ll....ll....", "...lll...lll...."],
        ["....ll....ll....", "....ll....ll....", "....ll.....ll...", "....ll.....ll...", "...ll......ll...", "..lll......lll.."],
      ],
      lines: ["Brrr! Where's the lava? 🥶", "*happy lava warble*", "I walk on lava, you walk on bugs", "Saddle me up!"],
    },
    hoglin: {
      name: "Hoglin", voice: "grunt", speed: 0.4,
      pal: { h: "#b88262", H: "#936045", m: "#e0b878", t: "#f4ecd8", e: "#1a1a1a", n: "#a8665a" },
      body: [
        "....mmmmmm......",
        "..hhhhhhhhhmm...",
        ".hhhhhhhhhhhhhh.",
        "hhHhhhhhhhhhheh.",
        "hhhhhhHhhhhhhhhn",
        "hhhhhhhhhhhhhhnn",
        ".hhhHhhhhhhhhtnt",
        ".hhhhhhhhhhhh...",
      ],
      legs: [["..hH..hH..hH.hH.", "..hH..hH..hH.hH.", "..HH..HH..HH.HH."], ["...hH.hH...hHhH.", "...hH.hH...hHhH.", "...HH.HH...HHHH."]],
      lines: ["*GRUNT* 🐗", "CHAAARGE!", "Don't bring warped fungus near me", "I'm a big pig with big feelings"],
    },
    magma: {
      name: "Magma cube", voice: "squish", speed: 0.5,
      pal: { d: "#2a0d0b", r: "#5e1c12", o: "#ff7a1a", O: "#ffb02e", y: "#ffe066" },
      body: [],
      legs: [
        ["..dddddddddddd..", "..drrrrrrrrrrd..", "..dooOoooooOod..", "..drrrrrryyrrd..", "..drrrrrryyrrd..", "..dOooooooooOd..", "..drrrrrrrrrrd..", "..doooooOooood..", "..drrrrrrrrrrd..", "..dddddddddddd.."],
        ["................", "................", ".dddddddddddddd.", ".drrrrrrrrrrrrd.", ".dooOoooooooOod.", ".drrrrrrrryyrrd.", ".dOooooooooooOd.", ".drrrrrrrrrrrrd.", ".doooooOooooood.", ".dddddddddddddd."],
      ],
      lines: ["*boing* 🔥", "Hot stuff coming through!", "I'm 100% lava, 0% bugs", "Squish!"],
    },
    shulker: {
      name: "Shulker", voice: "shulker", speed: 0,
      pal: { p: "#a77fb5", P: "#835a93", d: "#5f3d6d", y: "#e3dc84", k: "#2a2a2a" },
      body: [],
      legs: [
        ["..PPPPPPPPPPPP..", "..PppppppppppP..", "..PpppPppppppP..", "..PPPPPPPPPPPP..", "..dddddddddddd..", "..dppppppppppd..", "..dpppPpppppPd..", "..dppppppppppd..", "..dppPpppppppd..", "..dddddddddddd.."],
        ["..PPPPPPPPPPPP..", "..PppppppppppP..", "..PpppPppppppP..", "..PPPPPPPPPPPP..", "..dddddddddddd..", "..dppppppppppd..", "..dpppPpppppPd..", "..dppppppppppd..", "..dppPpppppppd..", "..dddddddddddd.."],
      ],
      open: ["..PPPPPPPPPPPP..", "..PppppppppppP..", "..PPPPPPPPPPPP..", "....yyyyyyyy....", "....ykyyyyky....", "..dddddddddddd..", "..dppppppppppd..", "..dpppPpppppPd..", "..dppPpppppppd..", "..dddddddddddd.."],
      lines: ["*peek* 👀", "Pew! Levitation for everyone!", "I live in a box. It's fine.", "Knock knock. Who's there? Shulker."],
    },
    endermite: {
      name: "Endermite", voice: "chitter", speed: 0.8,
      pal: { g: "#2d2238", p: "#6d4791", P: "#9a72c4", k: "#120a18" },
      body: ["....gpPpgpPpg...", "..gpPpppPpppPpg.", ".gpPpppPpppPppkp"],
      legs: [["..g.g.g.g.g.g..."], ["...g.g.g.g.g.g.."]],
      lines: ["*skitter skitter*", "Tiny but mighty 💜", "Endermen hate me. Ask them why.", "I came out of an ender pearl!"],
    },
  };
  const petFrames = {};
  for (const [k, p] of Object.entries(PETS)) petFrames[k] = p.legs.map((l) => sprite([...p.body, ...l], p.pal));
  petFrames.striderCold = PETS.strider.legs.map((l) => sprite([...PETS.strider.body, ...l], { ...PETS.strider.pal, ...PETS.strider.cold }));
  petFrames.shulkerOpen = sprite(PETS.shulker.open, PETS.shulker.pal);
  const petSize = (k) => { const p = PETS[k], rows = p.body.length + p.legs[0].length, cols = Math.max(...[...p.body, ...p.legs[0]].map((r) => r.length)); return [cols * 4, rows * 4]; };

  /* which animals live where: "hero" = the grass under the title, "footer" = the ground at the bottom */
  const DIM_PETS = {
    overworld: { hero: ["dog", "cow", "chicken"], footer: ["cat", "dog", "chicken", "cow", "axolotl"] },
    nether: { hero: ["strider", "hoglin", "magma"], footer: ["hoglin", "strider", "magma", "strider"] },
    end: { hero: ["shulker", "endermite"], footer: ["shulker", "endermite", "shulker", "endermite"] },
  };

  const clickedPets = new Set();
  function petTalk(w, text) {
    const p = PETS[w.kind], host = w.ground, x = w.x + w.w / 2;
    const b = document.createElement("div");
    b.className = "pet-bubble";
    b.textContent = text || p.lines[Math.floor(Math.random() * p.lines.length)];
    b.style.left = x + "px";
    b.style.bottom = `calc(100% + ${w.h + 4}px)`;
    host.appendChild(b);
    setTimeout(() => b.remove(), 1900);
    if (!p.hearts) return;
    for (let i = 0; i < 4; i++) {
      const h = document.createElement("span");
      h.className = "heart-p"; h.textContent = "❤️";
      h.style.left = x - 20 + Math.random() * 40 + "px";
      h.style.bottom = 70 + w.h + Math.random() * 20 + "px";
      h.style.animationDelay = i * 0.1 + "s";
      host.appendChild(h);
      setTimeout(() => h.remove(), 1500);
    }
  }

  /* levitation (from the shulker): rise, bob, float back down */
  const LEV_TIME = 170;
  function levY(w, dt) {
    if (!(w.lev > 0)) return 0;
    w.lev -= dt;
    const k = Math.max(0, Math.min(1, (LEV_TIME - w.lev) / 35, w.lev / 35));
    return -70 * k + Math.sin(w.lev / 8) * 4 * k;
  }

  /* what each animal does when clicked (its voice plays for all of them) */
  const PET_REACT = {
    chicken(w) {                                  // lays an egg
      const egg = document.createElement("span");
      egg.className = "egg"; egg.textContent = "🥚";
      egg.style.left = w.x + w.w * (w.dir > 0 ? 0.2 : 0.8) + "px";
      w.ground.appendChild(egg);
      setTimeout(() => egg.remove(), 2600);
    },
    strider(w) {                                  // out of lava = cold and purple, shivering
      w.cold = 220; w.idle = 220;
      w.el.classList.add("shiver");
      setTimeout(() => w.el.classList.remove("shiver"), 3600);
    },
    hoglin(w) { w.fast = 140; w.hop = 0; },       // charges!
    endermite(w) { w.fast = 110; w.hop = 0; },     // scurries away
    magma(w) {                                    // big bounce + lava sparks
      w.hopH = 70;
      const r = w.el.getBoundingClientRect();
      particles(r.left + r.width / 2, r.bottom, ["#ff7a1a", "#ffb02e", "#ffe066", "#5e1c12"], 16);
    },
    shulker(w) {                                  // opens, fires a bullet, everything nearby levitates
      w.el.style.backgroundImage = `url(${petFrames.shulkerOpen})`;
      setTimeout(() => { if (w.el.isConnected) w.el.style.backgroundImage = `url(${petFrames.shulker[0]})`; }, 1600);
      const r = w.el.getBoundingClientRect();
      const bullet = document.createElement("div");
      bullet.className = "shulker-bullet";
      bullet.style.left = r.left + r.width / 2 + "px"; bullet.style.top = r.top + "px";
      document.body.appendChild(bullet);
      setTimeout(() => bullet.remove(), 900);
      setTimeout(() => {
        [...petWalkers, ...mobWalkers].forEach((o) => { if (o.ground === w.ground && o !== w) o.lev = LEV_TIME; });
        advancement("🎈", "Great View From Up Here", "A shulker bullet made everyone levitate");
      }, 450);
    },
  };

  function petClick(w) {
    const p = PETS[w.kind];
    if (w.kind !== "shulker") { w.hop = 1; w.hopH = w.hopH || 26; }
    w.idle = Math.max(w.idle, 90);
    mobSound(p.voice);
    petTalk(w);
    PET_REACT[w.kind]?.(w);
    clickedPets.add(w.kind);
    if (["cat", "dog", "chicken", "cow", "axolotl"].every((k) => clickedPets.has(k))) advancement("🐾", "Pet Whisperer", "Petted every animal in the Overworld", "challenge");
    if (["strider", "hoglin", "magma"].every((k) => clickedPets.has(k))) advancement("🌋", "Nether Safari", "Met a strider, a hoglin and a magma cube");
    if (["shulker", "endermite"].every((k) => clickedPets.has(k))) advancement("🟪", "End Zoologist", "Met a shulker and an endermite");
  }

  let petWalkers = [], petsReady = false;
  function setPets(dim) {
    petWalkers.forEach((w) => w.el.remove());
    petWalkers = [];
    $$("[data-pets]").forEach((ground) => {
      const slot = ground.dataset.pets;
      let kinds = (DIM_PETS[dim] || DIM_PETS.overworld)[slot] || [];
      if (innerWidth < 600) kinds = kinds.slice(0, slot === "hero" ? 2 : 3);    // keep phones tidy
      kinds.forEach((kind) => {
        const p = PETS[kind], [pw, ph] = petSize(kind);
        const el = document.createElement("div");
        el.className = `pet pet-${kind}`;
        el.style.width = pw + "px"; el.style.height = ph + "px";
        el.style.backgroundImage = `url(${petFrames[kind][0]})`;
        el.title = `${p.name}: click me!`;
        ground.appendChild(el);
        const w = { el, kind, ground, w: pw, h: ph, x: 20 + Math.random() * Math.max(60, ground.clientWidth - pw - 40), dir: Math.random() < 0.5 ? -1 : 1,
          speed: p.speed ?? 0.5 + Math.random() * 0.5, idle: 0, frame: 0, ft: 0, hop: 0, hopH: 26, lev: 0, fast: 0, cold: 0 };
        el.addEventListener("click", (e) => { e.stopPropagation(); petClick(w); });
        petWalkers.push(w);
      });
    });
  }

  const setBg = (w, url) => { if (w.bg !== url) { w.bg = url; w.el.style.backgroundImage = `url(${url})`; } };
  function spawnPets() {
    petsReady = true;
    setPets(dimension);
    let last = performance.now();
    function tick(now) {
      const dt = Math.min(50, now - last) / 16.67; last = now;
      petWalkers.forEach((w) => {
        const max = w.ground.clientWidth - w.w - 10;
        const fast = w.fast > 0;
        if (fast) w.fast -= dt;
        if (w.cold > 0) w.cold -= dt;
        const frames = w.kind === "strider" && w.cold > 0 ? petFrames.striderCold : petFrames[w.kind];
        if (w.speed > 0 && (fast || w.idle <= 0)) {
          w.x += w.dir * w.speed * (fast ? 4 : 1) * dt;
          if (w.x < 10 || w.x > max) { w.dir *= -1; w.x = Math.max(10, Math.min(max, w.x)); }
          if (!fast && Math.random() < 0.004) w.idle = 60 + Math.random() * 140;
          if (Math.random() < (fast ? 0.01 : 0.002)) w.dir *= -1;
          w.ft += w.speed * (fast ? 4 : 1) * dt;           // legs move with the distance walked
          if (w.ft > 5) { w.ft = 0; w.frame ^= 1; }
          setBg(w, frames[w.frame]);
        } else if (w.idle > 0) {
          w.idle -= dt;
          if (w.kind === "strider") setBg(w, frames[w.frame]);   // shows the cold purple look while it stands still
        }
        if (w.hop > 0) w.hop = Math.max(0, w.hop - 0.05 * dt);
        else w.hopH = 26;
        const y = (w.hop > 0 ? -Math.sin(w.hop * Math.PI) * w.hopH : 0) + levY(w, dt);
        const still = w.speed === 0 || (w.idle > 0 && !fast);
        const breathe = still && !w.hop ? 1 + Math.sin(now / 420 + w.x) * 0.025 : 1;   // idle: slow breathing
        w.el.style.left = w.x + "px";
        w.el.style.transform = `translateY(${y}px) scaleX(${w.dir}) scaleY(${breathe.toFixed(3)})`;
      });
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* Mobs: different ones in every dimension
       Overworld: zombie (hit it 3x) · creeper (it explodes!)
       Nether:    piglin (barters) · zombified piglin (gets angry)
       End:       enderman (teleports, hates being looked at) + a flying Elytra to catch */
  const HUMAN_LEGS = [
    ["....bbbb........", "....bbbb........", "....bbbb........", "....bbbb........", "...bb..bb.......", "...bb..bb.......", "...bb..bb.......", "..bb....bb......", "..bb....bb......", "..bb....bb......", "..bb....bb......", "..ff....ff......"],
    ["....bBbb........", "....bBbb........", "....bBbb........", "....bBbb........", "....bBbb........", "....bBbb........", "....bBbb........", "....bBbb........", "....bBbb........", "....bBbb........", "....bBbb........", "....ffff........"],
  ];
  const MOBS = {
    zombie: {
      scale: 2, hp: 3,
      pal: { g: "#5c9a3c", G: "#3f6e2a", e: "#14200c", c: "#2aa5a5", C: "#1f7a7a", b: "#3b3f9e", B: "#2a2d75", f: "#4d4d4d" },
      body: ["..GGGGGGGG......", "..gggggggg......", "..gggggggg......", "..gggggGge......", "..gggggggg......", "..ggggGggg......", "..ggggggGG......", "..gggggggg......",
        "....cccc........", "....ccccCCCCgggg", "....ccccCCCCgggg", "....cccccCCCgggg", "....ccccCCCCGGGG", "....cccc........", "....cccc........", "....cccc........", "....cccc........", "....cccc........", "....cccc........", "....CCCC........"],
      legs: HUMAN_LEGS,
      lines: ["Braaains… I mean, bugs! 🧟", "Uuurgh… is this Stack Overflow?", "*groans in JavaScript*", "Don't hit me, I'm just a zombie"],
    },
    creeper: {
      scale: 2,
      pal: { a: "#5fbf3a", A: "#3f8f28", k: "#141414", d: "#2d6b1c" },
      body: [".aAaaAaaa.", ".aaaaaaAa.", ".akkaakka.", ".akkaakka.", ".aaakkaaa.", ".aakkkkaa.", ".aakkkkaa.", ".aakaakaa.",
        ".aAaaaAaa.", ".aaaAaaaa.", ".Aaaaaaad.", ".aaaaAaaa.", ".aAaaaaAa.", ".aaadaaaa.", ".aaAaaaaa.", ".aaaaaAaa.", ".Aaaaaaaa.", ".aaaAaaAa.", ".aAaaaaaa.", ".aaaaaaaa."],
      legs: [[".aaaa.aaa.", ".aaaa.aaa.", ".aAaa.aAa.", ".aaaa.aaa.", ".aaaa.aaa.", ".AAAA.AAA."], [".aaa.aaaa.", ".aaa.aaaa.", ".aAa.aAaa.", ".aaa.aaaa.", ".aaa.aaaa.", ".AAA.AAAA."]],
      lines: ["sssssss…", "That's a nice portfolio you have…", "I just want a hug 💚", "*hisses politely*"],
    },
    piglin: {
      scale: 2,
      pal: { p: "#e8a39a", P: "#c97b72", n: "#f2b8ae", k: "#3a1a14", e: "#111", t: "#6b4423", T: "#4a2e17", y: "#f5c518", b: "#3a2a1e", B: "#2a1c12", f: "#f5c518" },
      body: ["..PPPPPPPP......", "PPpppppppp......", "P.pppppppp......", "..ppppppep......", "..ppppppppnnn...", "..pppppppPnkn...", "..ppppppppnnn...", "..pyppppPP......",
        "....tttt........", "....ttttPP......", "....ttttpp......", "....ttttpp......", "....ttttpp......", "....tttt........", "....yyyy........", "....tttt........", "....tttt........", "....tttt........", "....tttt........", "....TTTT........"],
      legs: HUMAN_LEGS,
      lines: ["*snort* Gold? GOLD? 🪙", "Hmph. Not shiny enough.", "Ooh, is that a golden commit?", "*examines your code for gold*"],
      loot: ["🔥 Fire Charge", "🧪 Potion of Fire Resistance", "🟪 Obsidian", "🧵 String", "📖 Soul Speed book", "🫘 Nether Quartz", "🧱 Blackstone", "🦶 Leather", "🍅 Crying Obsidian", "💎 …just kidding, a pebble"],
    },
    zpiglin: {
      scale: 2,
      pal: { p: "#e8a39a", P: "#c97b72", g: "#6aa84f", G: "#4b7d36", w: "#e6e6e6", e: "#111", t: "#6b4423", T: "#4a2e17", y: "#f5c518", Y: "#c99a0a", b: "#3a2a1e", B: "#2a1c12", f: "#4d4d4d", n: "#e8a39a", k: "#3a1a14" },
      body: ["..PPgPPPPP......", "gGpppgpppp......", "g.ppgggppp......", "..wwppppep......", "..wwppppppnnn...", "..pppgppgPnkn...", "..ppppggppnn....", "..pppppppp......",
        "....tttt..y.....", "....ttgtPPy.....", "....ttttppy.....", "....tgttppy.....", "....ttttppY.....", "....tttt..Y.....", "....tttt..Y.....", "....tgtt..y.....", "....tttt..y.....", "....tttt........", "....tttt........", "....TTTT........"],
      legs: HUMAN_LEGS,
      lines: ["*grumbles in zombie piglin*", "I'm peaceful… for now.", "Don't. Hit. Me.", "I used to be a regular piglin, you know"],
    },
    enderman: {
      scale: 2,
      pal: { k: "#161616", K: "#0b0b0b", v: "#e079fa", V: "#b300f0" },
      body: [".KKKKKKKK.", ".kkkkkkkk.", ".kkkkkkkk.", ".kkkkvVvk.", ".kkkkkkkk.", ".kkkkkkkk.", ".kkkkkkkk.", ".KKKKKKKK.",
        "...kkkk...", "...kkkkKK.", "...kkkkKK.", "...kkkkKK.", "...kkkkKK.", "...kkkkKK.", "...kkkkKK.", "...kkkkKK.", "...kkkkKK.", "...kkkkKK.", "...kkkkKK.", "...kkkkKK."],
      legs: [
        [...Array(13).fill("...kk..KK."), ...Array(9).fill("...kk.....")],
        [...Array(6).fill("...kk..KK."), ...Array(7).fill("..kk.kkKK."), ...Array(9).fill("..kk.kk...")],
      ],
      lines: ["Don't… look… at… me. 👀", "*vwoop*", "Has anyone seen my grass block?", "I collect blocks. And bugs."],
    },
  };
  const DIM_MOBS = { overworld: ["zombie", "creeper"], nether: ["piglin", "zpiglin"], end: ["enderman", "enderman"] };
  const mobFrames = {};
  for (const [k, m] of Object.entries(MOBS)) mobFrames[k] = m.legs.map((l) => sprite([...m.body, ...l], m.pal));
  // angry zombified piglin: red eyes
  mobFrames.zpiglinAngry = MOBS.zpiglin.legs.map((l) => sprite([...MOBS.zpiglin.body, ...l], { ...MOBS.zpiglin.pal, e: "#ff1a1a", P: "#d3463d" }));
  const mobSize = (k) => { const m = MOBS[k], rows = m.body.length + m.legs[0].length, cols = Math.max(...m.body.map((r) => r.length)); return [cols * 3, rows * 3]; };   // 3 screen pixels per art pixel

  /* mob sounds, made with the Web Audio API (no audio files) */
  const lastVoice = {};
  let voicesUntil = [];
  function mobSound(kind) {
    const au = A(); if (!au) return;
    const ctx = au.ensure(); if (!ctx) return;
    // no pile-ups: the same sound can't restart within 0.35 s, and at most 3 animal sounds play at once
    const nowT = ctx.currentTime;
    if (nowT - (lastVoice[kind] ?? -9) < 0.35) return;
    voicesUntil = voicesUntil.filter((e) => e > nowT);
    if (voicesUntil.length >= 3) return;
    lastVoice[kind] = nowT;
    voicesUntil.push(nowT + 1.2);
    const t = ctx.currentTime, out = au.master;
    const noise = (dur) => { const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; return s; };
    const env = (g, peak, a, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
    // one voiced sound: oscillator (+ wobble) -> filters (shape the vowel) -> volume envelope
    const tone = ({ type = "sawtooth", f, dur, peak = 0.2, a = 0.02, at = 0, filt = [], vib = null }) => {
      const t0 = t + at, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f[0][1], t0);
      for (const [d, v] of f.slice(1)) o.frequency.linearRampToValueAtTime(v, t0 + d);
      let node = o;
      for (const fl of filt) {
        const b = ctx.createBiquadFilter(); b.type = fl.type; b.Q.value = fl.q || 1;
        b.frequency.setValueAtTime(fl.f[0][1], t0);
        for (const [d, v] of fl.f.slice(1)) b.frequency.linearRampToValueAtTime(v, t0 + d);
        node.connect(b); node = b;
      }
      if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg); lg.connect(o.frequency); l.start(t0); l.stop(t0 + dur + 0.05); }
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a);
      g.gain.setValueAtTime(peak, t0 + Math.max(a, dur * 0.55)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      node.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.05);
    };
    // a puff of filtered noise (breath, squelch, click)
    const burst = ({ dur, peak = 0.2, at = 0, type = "bandpass", f = 1000, q = 1 }) => {
      const t0 = t + at, src = noise(dur), b = ctx.createBiquadFilter(), g = ctx.createGain();
      b.type = type; b.frequency.value = f; b.Q.value = q;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.01, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(b); b.connect(g); g.connect(out); src.start(t0); src.stop(t0 + dur + 0.02);
    };
    const VOICES = {
      meow: () => tone({ f: [[0, 520], [0.12, 820], [0.45, 640], [0.65, 430]], dur: 0.7, peak: 0.22, a: 0.04, vib: [6, 12],
        filt: [{ type: "bandpass", q: 2.2, f: [[0, 900], [0.15, 1700], [0.6, 750]] }, { type: "lowpass", f: [[0, 3200]] }] }),
      bark: () => [0, 0.24].forEach((at) => {
        tone({ at, f: [[0, 420], [0.09, 230]], dur: 0.15, peak: 0.32, a: 0.005, filt: [{ type: "bandpass", q: 1.3, f: [[0, 1100], [0.1, 700]] }] });
        burst({ at, dur: 0.09, peak: 0.18, f: 1600, q: 0.8 });
      }),
      cluck: () => {
        [0, 0.1, 0.18].forEach((at) => tone({ type: "square", at, f: [[0, 950], [0.05, 620]], dur: 0.07, peak: 0.1, a: 0.004, filt: [{ type: "bandpass", q: 3, f: [[0, 1400]] }] }));
        tone({ type: "square", at: 0.32, f: [[0, 1050], [0.18, 680]], dur: 0.22, peak: 0.12, a: 0.01, filt: [{ type: "bandpass", q: 2.5, f: [[0, 1500], [0.2, 1100]] }] });
      },
      moo: () => {
        tone({ f: [[0, 118], [0.3, 136], [1.1, 98]], dur: 1.25, peak: 0.32, a: 0.12, vib: [5, 2.5], filt: [{ type: "lowpass", q: 5, f: [[0, 320], [0.35, 950], [1.2, 330]] }] });
        tone({ type: "square", f: [[0, 59], [0.3, 68], [1.1, 49]], dur: 1.2, peak: 0.08, a: 0.15, filt: [{ type: "lowpass", f: [[0, 400]] }] });
      },
      squeak: () => [0, 0.17].forEach((at) => tone({ type: "sine", at, f: [[0, 1300], [0.06, 1900], [0.13, 1500]], dur: 0.14, peak: 0.14, a: 0.01 })),
      warble: () => tone({ type: "triangle", f: [[0, 330], [0.35, 520], [0.5, 420]], dur: 0.55, peak: 0.26, a: 0.03, vib: [26, 70], filt: [{ type: "bandpass", q: 1.2, f: [[0, 900]] }] }),
      grunt: () => {
        tone({ f: [[0, 95], [0.4, 62]], dur: 0.5, peak: 0.36, a: 0.02, vib: [17, 9], filt: [{ type: "lowpass", q: 3, f: [[0, 560], [0.45, 240]] }] });
        burst({ dur: 0.3, peak: 0.16, type: "lowpass", f: 450 });
      },
      squish: () => {
        tone({ type: "sine", f: [[0, 190], [0.18, 52]], dur: 0.26, peak: 0.45, a: 0.005 });
        burst({ dur: 0.16, peak: 0.24, f: 650, q: 2.5 }); burst({ at: 0.05, dur: 0.12, peak: 0.12, f: 380, q: 3 });
      },
      shulker: () => {
        burst({ dur: 0.05, peak: 0.25, type: "highpass", f: 2200 });
        tone({ type: "square", at: 0.03, f: [[0, 210], [0.16, 340]], dur: 0.2, peak: 0.1, filt: [{ type: "bandpass", q: 2, f: [[0, 800]] }] });
        tone({ type: "sine", at: 0.35, f: [[0, 600], [0.2, 1300]], dur: 0.22, peak: 0.12 });
        burst({ at: 1.55, dur: 0.05, peak: 0.22, type: "highpass", f: 2000 });
      },
      chitter: () => { for (let i = 0; i < 7; i++) tone({ type: "square", at: i * 0.045, f: [[0, 2700], [0.02, 2100]], dur: 0.028, peak: 0.07, a: 0.003, filt: [{ type: "highpass", f: [[0, 1500]] }] }); },
      ghast: () => [1, 1.012].forEach((m, i) => tone({ type: "triangle", at: i * 0.02, f: [[0, 600 * m], [0.25, 960 * m], [0.8, 720 * m], [1.25, 480 * m]], dur: 1.35, peak: 0.2, a: 0.06, vib: [7, 28], filt: [{ type: "bandpass", q: 1.4, f: [[0, 1200]] }] })),
    };
    if (VOICES[kind]) return VOICES[kind]();
    if (kind === "groan" || kind === "angry") {            // zombie groan / angry growl: buzzy low voice with a wobble
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = "sawtooth"; const f0 = kind === "angry" ? 150 : 95;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.7, t + 0.7);
      lfo.frequency.value = 7; lg.gain.value = 6; lfo.connect(lg); lg.connect(o.frequency);
      lp.type = "lowpass"; lp.frequency.value = kind === "angry" ? 900 : 520; lp.Q.value = 6;
      env(g, 0.22, 0.08, 0.75);
      o.connect(lp); lp.connect(g); g.connect(out); o.start(t); lfo.start(t); o.stop(t + 0.8); lfo.stop(t + 0.8);
    } else if (kind === "snort") {                          // piglin: two quick snorts
      [0, 0.16].forEach((d) => {
        const s = noise(0.12), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        bp.type = "bandpass"; bp.frequency.value = 520 + Math.random() * 120; bp.Q.value = 3;
        g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.5, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.12);
        s.connect(bp); bp.connect(g); g.connect(out); s.start(t + d);
      });
    } else if (kind === "vwoop") {                          // enderman teleport
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(1300, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.45);
      env(g, 0.25, 0.02, 0.5);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.55);
    } else if (kind === "whoosh") {                         // elytra
      const s = noise(0.9), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      bp.type = "bandpass"; bp.Q.value = 1.2; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2400, t + 0.8);
      env(g, 0.45, 0.25, 0.9);
      s.connect(bp); bp.connect(g); g.connect(out); s.start(t);
    } else if (kind === "poof") {
      const s = noise(0.3), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = "lowpass"; lp.frequency.value = 900; env(g, 0.5, 0.01, 0.3);
      s.connect(lp); lp.connect(g); g.connect(out); s.start(t);
    }
  }

  const metMobs = new Set();
  function metMob(kind) {
    metMobs.add(kind === "zpiglin" ? "zpiglin" : kind);
    if (metMobs.size === 5) advancement("📚", "Mob Encyclopedia", "Met every mob in all three dimensions", "challenge");
  }

  function mobBubble(w, text, ms = 1900) {
    const b = document.createElement("div");
    b.className = "pet-bubble";
    b.textContent = text;
    b.style.left = w.x + w.w / 2 + "px";
    b.style.bottom = `calc(100% + ${w.h + 10}px)`;
    w.ground.appendChild(b);
    setTimeout(() => b.remove(), ms);
  }
  const mobCenter = (w) => { const r = w.el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  let mobWalkers = [], mobsReady = false;
  const MOB_REACT = {
    zombie(w) {
      w.hits = (w.hits || 0) + 1;
      mobSound("groan");
      w.el.classList.remove("hurt"); void w.el.offsetWidth; w.el.classList.add("hurt");
      w.x = Math.max(10, Math.min(w.ground.clientWidth - w.w - 10, w.x - w.dir * 24));    // knockback
      if (w.hits < MOBS.zombie.hp) { mobBubble(w, w.hits === 1 ? MOBS.zombie.lines[Math.floor(Math.random() * 4)] : "Ouch! One more and I'm gone 😵"); return; }
      const [x, y] = mobCenter(w);
      particles(x, y, ["#cfcfcf", "#ffffff", "#9a9a9a"], 18);              // smoke
      particles(x, y, ["#b6ff3d", "#7cff1a", "#e9ff7a"], 10);              // XP orbs
      mobSound("poof");
      advancement("🗡️", "Monster Hunter", "Defeated a zombie (it was only 3 clicks)");
      despawn(w, 7000);
    },
    creeper(w) {
      if (w.fuse) return;
      w.fuse = true; w.idle = 999;
      const au = A(); au && au.hiss(1.2);
      w.el.classList.add("fuse");
      mobBubble(w, "sssss… 💥", 1200);
      setTimeout(() => {
        const [x, y] = mobCenter(w);
        au && au.boom();
        particles(x, y, ["#55c255", "#2f7a2f", "#8be38b", "#222", "#9a9a9a", "#ffef9a"], 34);
        document.body.classList.remove("shake"); void document.body.offsetWidth; document.body.classList.add("shake");
        advancement("💥", "Too Close for Comfort", "Got a creeper to explode on the grass");
        despawn(w, 9000);
      }, 1250);
    },
    piglin(w) {
      mobSound("snort");
      w.idle = 120; w.hop = 1;
      const item = MOBS.piglin.loot[Math.floor(Math.random() * MOBS.piglin.loot.length)];
      mobBubble(w, `*bartered* Here: ${item}`, 2400);
      advancement("🪙", "Oh Shiny", "Bartered with a piglin");
    },
    zpiglin(w) {
      mobSound("angry");
      w.angry = 360;   // ~6 seconds of rage
      mobBubble(w, "😡 YOU HIT MY FRIEND!", 1800);
      advancement("😡", "Angry Neighbours", "Made a zombified piglin very, very angry");
    },
    enderman(w) {
      teleport(w);
      advancement("🟣", "Teleport Trouble", "Poked an enderman (it vanished)");
    },
  };

  function teleport(w) {
    const [x, y] = mobCenter(w);
    particles(x, y, ["#e079fa", "#b300f0", "#5b1fa8", "#ffffff"], 22);
    mobSound("vwoop");
    w.el.style.opacity = "0";
    setTimeout(() => {
      w.x = 10 + Math.random() * Math.max(40, w.ground.clientWidth - w.w - 20);
      w.el.style.left = w.x + "px";
      w.el.style.opacity = "1";
      const [nx, ny] = mobCenter(w);
      particles(nx, ny, ["#e079fa", "#b300f0", "#ffffff"], 14);
    }, 450);
  }

  function despawn(w, respawnMs) {
    w.dead = true;
    w.el.style.display = "none";
    setTimeout(() => {
      if (!w.el.isConnected) return;
      w.dead = false; w.hits = 0; w.fuse = false; w.idle = 0;
      w.el.classList.remove("fuse", "hurt");
      w.x = 10 + Math.random() * Math.max(40, w.ground.clientWidth - w.w - 20);
      w.el.style.display = "";
    }, respawnMs);
  }

  function setMobs(dim) {
    mobWalkers.forEach((w) => w.el.remove());
    mobWalkers = [];
    const kinds = DIM_MOBS[dim] || [];
    $$("[data-pets]").forEach((ground, gi) => {
      kinds.forEach((kind, i) => {
        if (gi === 0 && i === 1 && innerWidth < 600 && dim === "end") return;   // keep small screens tidy
        const [w0, h0] = mobSize(kind);
        const el = document.createElement("div");
        el.className = `pet mob mob-${kind}`;
        el.style.width = w0 + "px"; el.style.height = h0 + "px";
        el.style.backgroundImage = `url(${mobFrames[kind][0]})`;
        el.title = { zombie: "Zombie: hit it 3 times!", creeper: "Creeper: click if you dare", piglin: "Piglin: loves gold, barters", zpiglin: "Zombified piglin: don't make it angry", enderman: "Enderman: don't stare!" }[kind];
        ground.appendChild(el);
        const w = { el, kind, ground, w: w0, h: h0, x: 40 + Math.random() * Math.max(80, ground.clientWidth - w0 - 80), dir: Math.random() < 0.5 ? -1 : 1, speed: kind === "enderman" ? 0.7 : 0.45, idle: 0, frame: 0, ft: 0, hop: 0, angry: 0 };
        el.addEventListener("click", (e) => { e.stopPropagation(); if (w.dead) return; metMob(kind); MOB_REACT[kind](w); });
        if (kind === "enderman") {
          el.addEventListener("mouseenter", () => {          // looking at an enderman makes it shake… then teleport
            el.classList.add("stare");
            clearTimeout(w.stareT);
            w.stareT = setTimeout(() => { if (el.matches(":hover") && !w.dead) { mobBubble(w, "I SAID DON'T LOOK! 👁️", 1500); teleport(w); } el.classList.remove("stare"); }, 1100);
          });
          el.addEventListener("mouseleave", () => el.classList.remove("stare"));
        }
        mobWalkers.push(w);
      });
    });
  }

  function mobs() {
    mobsReady = true;
    setMobs(dimension);
    let last = performance.now();
    (function tick(now) {
      const dt = Math.min(50, now - last) / 16.67; last = now;
      mobWalkers.forEach((w) => {
        if (w.dead) return;
        const max = w.ground.clientWidth - w.w - 10;
        const angry = w.angry > 0;
        if (angry) w.angry -= dt;
        if (w.idle > 0 && !angry) { w.idle -= dt; }
        else {
          w.x += w.dir * w.speed * (angry ? 3.2 : 1) * dt;
          if (w.x < 10 || w.x > max) { w.dir *= -1; w.x = Math.max(10, Math.min(max, w.x)); }
          if (!angry && Math.random() < 0.004) w.idle = 50 + Math.random() * 150;
          if (Math.random() < (angry ? 0.01 : 0.002)) w.dir *= -1;
          w.ft += w.speed * (angry ? 3.2 : 1) * dt;        // legs move with the distance walked
          if (w.ft > 5) {
            w.ft = 0; w.frame ^= 1;
            const set = w.kind === "zpiglin" && angry ? mobFrames.zpiglinAngry : mobFrames[w.kind];
            w.el.style.backgroundImage = `url(${set[w.frame]})`;
          }
        }
        if (w.hop > 0) w.hop = Math.max(0, w.hop - 0.06 * dt);
        const y = (w.hop > 0 ? -Math.sin(w.hop * Math.PI) * 18 : 0) + levY(w, dt);
        if (w.idle > 0 && !angry && w.frame) { w.frame = 0; w.el.style.backgroundImage = `url(${mobFrames[w.kind][0]})`; }   // stand with feet together
        const breathe = w.idle > 0 && !angry && !w.hop ? 1 + Math.sin(now / 520 + w.x) * 0.015 : 1;
        w.el.style.left = w.x + "px";
        w.el.style.transform = `translateY(${y}px) scaleX(${w.dir}) scaleY(${breathe.toFixed(3)})`;
      });
      requestAnimationFrame(tick);
    })(last);
    flyers();
  }

  /* Sky flyers: in The End an Elytra glides past, in the Nether a Ghast drifts by. Click them! */
  function skyFlyer({ dim, cls, frames, title, speed, every, amp, onCatch }) {
    const el = document.createElement("button");
    el.className = "flyer " + cls; el.title = title; el.setAttribute("aria-label", title);
    el.style.backgroundImage = `url(${frames[0]})`;
    document.body.appendChild(el);
    const s = { flying: false, caught: false, x: 0, y: 0, y0: 0, t: 0, f: 0, ft: 0, dir: 1, frames };
    const launch = () => {
      if (dimension !== dim || s.flying || document.hidden) return;
      s.flying = true; s.dir = Math.random() < 0.5 ? 1 : -1; s.frames = frames;
      s.x = s.dir > 0 ? -100 : innerWidth + 100; s.y0 = 80 + Math.random() * innerHeight * 0.3; s.t = 0;
      el.style.display = "block";
      requestAnimationFrame(loop);                  // the loop only runs while it is in the sky
    };
    setInterval(launch, every);
    document.addEventListener("click", (e) => { if (e.target.closest("#dims")) setTimeout(launch, 1600); });
    const flyAway = () => {
      el.style.transition = "transform .8s ease-in, opacity .8s";
      el.style.transform = `translate(${s.x + s.dir * 400}px, ${s.y - 300}px) scale(.3)`; el.style.opacity = "0";
      setTimeout(() => { s.flying = false; s.caught = false; el.style.display = "none"; el.style.transition = ""; el.style.opacity = "1"; }, 900);
    };
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      if (s.caught) return;
      s.caught = true;
      onCatch(e, s, flyAway);
    });
    function loop() {
      if (s.flying) {
        if (++s.ft > 12) { s.ft = 0; s.f ^= 1; el.style.backgroundImage = `url(${s.frames[s.f]})`; }
        if (!s.caught) {
          s.t += 1; s.x += s.dir * speed;
          s.y = s.y0 + Math.sin(s.t / 22) * amp;
          el.style.transform = `translate(${s.x}px, ${s.y}px) scaleX(${s.dir})`;
          if (s.x < -140 || s.x > innerWidth + 140 || dimension !== dim) { s.flying = false; el.style.display = "none"; }
        }
        requestAnimationFrame(loop);
      }
    }
  }

  function flyers() {
    const ely = [
      ["ll............ll", "lee..........eel", ".leee......eeel.", ".leeee....eeeel.", "..leeeE..Eeeel..", "...leeE..Eeel...", "....lEE..EEl....", ".....EE..EE....."],
      ["................", "lll..........lll", ".leee......eeel.", "..leeeeeeeeeel..", "...leeE..Eeel...", "....lEE..EEl....", ".....EE..EE.....", "................"],
    ].map((r) => sprite(r, { l: "#c9cbf0", e: "#8e8fbf", E: "#5f6090" }));
    skyFlyer({ dim: "end", cls: "elytra", frames: ely, title: "An Elytra! Catch it!", speed: 2.6, every: 16000, amp: 28,
      onCatch: (e, s, flyAway) => {
        mobSound("whoosh");
        particles(e.clientX, e.clientY, ["#c9cbf0", "#8e8fbf", "#e079fa", "#ffffff"], 26);
        advancement("🪽", "Sky's the Limit", "Caught an Elytra in The End", "challenge");
        flyAway();
      } });

    const gpal = { w: "#f2f2f2", g: "#cfcfcf", k: "#4a4a4a", r: "#b83a3a" };
    const calm = ["wwwwwwwwwwwwwwww", "wgwwwwwwwwwwwwgw", "wwwwwwwwwwwwwwww", "wwwkkkwwwwkkkwww", "wwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwww", "wwwwwwkkkkwwwwww", "wwwwwwwwwwwwwwww", "wgwwwwwwwwwwwwgw", "wwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwww", "gggggggggggggggg"];
    const cry = ["wwwwwwwwwwwwwwww", "wgwwwwwwwwwwwwgw", "wwwkkkwwwwkkkwww", "wwwkrkwwwwkrkwww", "wwwwrwwwwwwrwwww", "wwwwrwwwwwwrwwww", "wwwwwwkkkkwwwwww", "wwwwwwkrrkwwwwww", "wgwwwwkkkkwwwwgw", "wwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwww", "gggggggggggggggg"];
    const legs = [[".w..w..w..w..w..", ".w..w..w..w..w..", "..w..w..w..w..w.", ".w..w..w..w..w.."], ["..w..w..w..w..w.", "..w..w..w..w..w.", ".w..w..w..w..w..", "..w..w..w..w..w."]];
    const ghastCalm = legs.map((l) => sprite([...calm, ...l], gpal)), ghastCry = legs.map((l) => sprite([...cry, ...l], gpal));
    skyFlyer({ dim: "nether", cls: "ghast", frames: ghastCalm, title: "A Ghast! Click it…", speed: 1.1, every: 19000, amp: 18,
      onCatch: (e, s, flyAway) => {
        s.frames = ghastCry;
        mobSound("ghast");
        setTimeout(() => {                          // it shoots a fireball… which you bat right back
          const au = A(); au && au.boom();
          particles(e.clientX, e.clientY + 40, ["#ff7a1a", "#ffb02e", "#ffe066", "#d33a1a", "#555"], 30);
          document.body.classList.remove("shake"); void document.body.offsetWidth; document.body.classList.add("shake");
          advancement("🔥", "Return to Sender", "Made a ghast cry, then dodged its fireball");
        }, 700);
        setTimeout(flyAway, 1700);
      } });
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
    c.width = c.height = 128;                       // 16x16 art, 8x8 screen pixels per art pixel
    img.onload = () => { const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 128, 128); g.drawImage(img, 0, 0, 128, 128); };
    img.src = sprite(rows, pal);
    let blink = () => {
      const g = c.getContext("2d");
      g.fillStyle = pal.s; g.fillRect(32, 48, 16, 8); g.fillRect(80, 48, 16, 8);
      setTimeout(() => img.onload(), 140);
      setTimeout(blink, 2500 + Math.random() * 3000);
    };
    setTimeout(blink, 2000);
    c.addEventListener("click", () => { advancement("👋", "Say Hi", "Poked Ayush's avatar"); });
    c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); c.click(); } });
  }

  /* hearts & food */
  function bars() {
    const h = $("#hearts"), f = $("#food");
    if (h) { h.innerHTML = "<span>❤️</span>".repeat(10); h.title = "Health 10/10 (sleep: debatable)"; }
    if (f) { f.innerHTML = "<span>🍗</span>".repeat(10); f.title = "Hunger 10/10: always hungry to learn"; }
    h?.addEventListener("click", () => { h.classList.remove("beat"); void h.offsetWidth; h.classList.add("beat"); });
  }

  // Advancement toasts
  const granted = new Set();
  function advancement(icon, title, desc, type = "adv") {
    if (granted.has(title)) return;
    granted.add(title);
    const t = document.createElement("div");
    t.className = "toast";
    const label = type === "challenge" ? "Challenge Complete!" : type === "goal" ? "Goal Reached!" : "Advancement Made!";
    t.innerHTML = `<div class="road-icon">${icon}</div><div><p class="t1" style="${type === "challenge" ? "color:#ff55ff" : ""}">${label}</p><p class="t2">${title}</p><p class="t3">${desc}</p></div>`;
    toastQueue.push({ t, type });
    pumpToasts();
  }
  /* advancement pop-ups wait their turn, so they never pile up over the page */
  const toastQueue = [];
  let toastsShown = 0;
  function pumpToasts() {
    const wrap = $("#toasts"); if (!wrap) return;
    const max = innerWidth < 700 ? 1 : 2;
    while (toastsShown < max && toastQueue.length) {
      const { t, type } = toastQueue.shift();
      toastsShown++;
      wrap.appendChild(t);
      sfx(type === "challenge" ? 988 : 784, 0.12, "triangle", 0.07);
      setTimeout(() => sfx(type === "challenge" ? 1319 : 1047, 0.16, "triangle", 0.07), 110);
      setTimeout(() => { t.remove(); toastsShown--; pumpToasts(); }, 3600);
    }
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

  // Hotbar + XP bar
  function hotbar() {
    const links = $$("#hotbar a");
    const tip = $("#hotbarTip");
    links.forEach((a, i) => {
      a.dataset.key = (i + 1) % 10;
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
      if (e.key === "0" && links[9]) links[9].click();
    });
  }
  let mouseX = 0;
  addEventListener("mousemove", (e) => { mouseX = e.clientX; }, { passive: true });

  // Hero: typing, splash, floating code, stars
  const SPLASHES = [
    "Now with guitar!", "3 Gold medals!", "Bits to Bytes 2K26!", "SIH 2026!", "Veridian Bank is live!",
    "Suryantra online!", "PackSmart AI!", "GDG Rookie!", "Impulse 2026 designer!", "Python · C++ · Java!",
    "Robotic car champion!", "Also try the terminal!", "Enter the Nether!", "Fast learner!",
    "Semester 3 loading...", "Pets included!", "Press 1 to 0!", "4 mini games inside!", "Ctrl+C, Ctrl+Craft!", "Plays Perfect!",
  ];
  function hero() {
    const sp = $("#splash");
    let si = 0;
    const next = () => { si = (si + 1 + Math.floor(Math.random() * (SPLASHES.length - 1))) % SPLASHES.length; sp.textContent = SPLASHES[si]; };
    if (sp) { next(); setInterval(next, 4000); $(".logo")?.addEventListener("click", () => { next(); }); }

    /* Minecraft chat: "say" lines are typed into the chat bar, then sent as <Ayush> messages;
       the other lines appear instantly, like server messages. Only the last 4 lines stay. */
    const log = $("#chatLog"), typed = $("#typed");
    const CHAT = [
      { sys: [["Ayush joined the game", "c-yellow"]] },
      { sys: [["New here? Press Tour at the top for a quick walk-through", "c-gray"]] },
      { say: "hey! I build hardware + software 👋" },
      { say: "/cd projects/suryantra" },
      { sys: [["Ayush has made the advancement ", ""], ["[1st Prize – TechFest]", "c-green"]] },
      { say: "python packsmart_ai.py" },
      { say: "git push veridian-bank" },
      { sys: [["Ayush has completed the challenge ", ""], ["[3rd Place – SIH Hackathon]", "c-purple"]] },
      { say: "./guitar --song perfect 🎸" },
      { sys: [["Tip: 4 mini games are waiting in the Arcade", "c-gray"]] },
      { say: "unlock --skill next ⛏️" },
    ];
    const post = (parts) => {
      const li = document.createElement("li");
      for (const [text, cls] of parts) { const s = document.createElement("span"); if (cls) s.className = cls; s.textContent = text; li.appendChild(s); }
      log.appendChild(li);
      while (log.children.length > 4) log.firstElementChild.remove();
    };
    let ci = 0;
    (function nextLine() {
      if (!log || !typed) return;
      const m = CHAT[ci];
      ci = ci + 1 < CHAT.length ? ci + 1 : 2;          // after the first loop, skip the "joined" line
      if (m.sys) { post(m.sys); return setTimeout(nextLine, 1800); }
      const chars = Array.from(m.say);                  // Array.from keeps emojis whole
      let n = 0;
      (function type() {
        typed.textContent = chars.slice(0, ++n).join("");
        if (n < chars.length) return setTimeout(type, 65 + Math.random() * 50);
        setTimeout(() => { typed.textContent = ""; post([["<Ayush> ", "c-name"], [m.say, ""]]); setTimeout(nextLine, 1500); }, 450);
      })();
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

  // Dimensions (themes) + sound. overworld = light, nether = dark red, end = dark purple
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
    if (petsReady) setPets(dim);   // every dimension has its own animals…
    if (mobsReady) setMobs(dim);   // …and its own mobs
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

  // Inventory
  /* [emoji, name, description, count]: edit freely */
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
    ["✏️", "Drawing", "Drawing since school. Many 1st prizes in drawing competitions.", 1],
    ["🥋", "Karate", "Trained in karate. District-level bronze medal.", 1],
    ["📣", "Campus Ambassador", "Selected as a Campus Ambassador for Campus Crew.", 1],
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

  // F3 + creeper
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
    if (document.hidden) return;
    const bits = [];
    for (let i = 0; i < n; i++) {
      const p = document.createElement("div");
      p.className = "particle";
      p.style.background = colors[Math.floor(Math.random() * colors.length)];
      p.style.left = x + "px"; p.style.top = y + "px";
      document.body.appendChild(p);
      bits.push({ p, vx: (Math.random() - 0.5) * 8, vy: -Math.random() * 8 - 2, dx: 0, dy: 0 });
    }
    let life = 0;
    const clear = () => bits.forEach((b) => b.p.remove());
    const safety = setTimeout(clear, 1500);           // gone even if animation frames stop (tab in the background)
    (function step() {                                // one loop for the whole burst
      life++;
      for (const b of bits) {
        b.vy += 0.45; b.dx += b.vx; b.dy += b.vy;
        b.p.style.transform = `translate(${b.dx}px, ${b.dy}px)`;
        b.p.style.opacity = 1 - life / 45;
      }
      if (life < 45) requestAnimationFrame(step); else { clearTimeout(safety); clear(); }
    })();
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
    const OWN_SOUND = ".guitar, .guitar-controls, #dims, #portal, #soundBtn, .pet, .flyer, #creeperBtn";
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

  // Achievements roadmap  (data comes from data.js)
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

  // Projects  (data comes from data.js)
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

  // Trophy room + certificates  (data comes from data.js)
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

  // Contact  (data comes from data.js)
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
      const body = `${fd.get("message")}\n\nFrom: ${fd.get("name")}${fd.get("email") ? " (" + fd.get("email") + ")" : ""}`;
      if (!c.email || c.email.includes("example.com")) {
        $("#formNote").textContent = "⚠️ Owner: add your real email in data.js to receive messages.";
        return;
      }
      location.href = `mailto:${c.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      $("#formNote").textContent = "✅ Your email app should open now. Thanks!";
      advancement("✉️", "Message in a Bottle", "Sent Ayush a message");
    });
  }

  // Terminal
  function terminal() {
    const out = $("#termOut"), input = $("#termInput"), term = $("#term");
    if (!out || !input) return;
    const history = [];
    let hi = 0, used = false;

    const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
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
  <span class="cmd">perfect</span>           auto-play Perfect (Ed Sheeran), played like the record
  <span class="cmd">capo &lt;0-7&gt;</span>        put a capo on a fret (0 = off)
  <span class="cmd">nether</span> / <span class="cmd">end</span> / <span class="cmd">overworld</span>   change dimension
  <span class="cmd">goto &lt;section&gt;</span>    jump to a section
  <span class="cmd">ls</span> / <span class="cmd">cat &lt;file&gt;</span>     browse files
  <span class="cmd">contact</span> / <span class="cmd">socials</span>  how to reach me
  <span class="cmd">clear</span>             clear the screen
<span class="muted">…and a few secret ones 👀</span>`),
      whoami: () => print(`<span class="ok">Ayush Shaw</span>: B.Tech student (2nd year, 3rd sem) at Techno Bengal Institute of Technology (MAKAUT).
Builder 🛠️ · Python/C++/Java 💻 · Guitarist 🎸 · Gamer 🎮 · GDG on Campus rookie 🟢 · Campus Crew ambassador 📣`),
      about: () => print(`Hey! I'm Ayush 👋 a fast learner who loves exploring and unlocking new skills.
I build software and hardware: Veridian Bank, PackSmart AI, Suryantra, a robotic car…
I take good and bad feedback, learn from it and keep improving.
Off-screen: guitar, gaming, drawing, karate, graphic design, video editing and encyclopedias 📚`),
      education: () => print(`<span class="gold">🏫 School</span>
  Best Overall Performer of the Year (2014–15)
  Many 1st prizes in drawing competitions · District bronze in karate
  Member of the school events team. Helped plan &amp; run school events.
<span class="gold">🎓 College</span>
  B.Tech · Techno Bengal Institute of Technology · MAKAUT
  2nd year, 3rd semester · GDG on Campus rookie team · Campus Crew ambassador`),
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
✏️ Drawing (many 1st prizes at school) · 🥋 Karate (district bronze)
🎨 Graphic design (Impulse 2026) · 🎬 Video editing`),
      guitar: () => print(`🎸 Yes, I play guitar! Six strings: E A D G B E.
   Try: <span class="cmd">play G</span>, <span class="cmd">play Em</span>, <span class="cmd">perfect</span>, or <span class="cmd">goto guitar</span> to play it yourself.`),
      play: (a) => {
        if (!a[0]) return print(`usage: play &lt;chord&gt;: chords: ${Object.keys(window.Guitar.chords).filter((k) => !window.Guitar.chords[k].hidden).join(" ")}`, "warn");
        const name = window.Guitar.playChord(a[0]);
        name ? print(`🎵 Strumming <span class="ok">${name}</span>`) : print(`Unknown chord "${esc(a[0])}". Try: ${Object.keys(window.Guitar.chords).join(" ")}`, "err");
      },
      perfect: () => { const t = window.Guitar.riff(); print(t ? `🎶 Playing <span class="ok">${t}</span> (6/8, all downstrokes like Ed, capo 1). Run <span class="cmd">perfect</span> again to stop.` : "⏹ Stopped."); },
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
        print(`🐾 Animals change with the dimension:
  Overworld  🐱 cat · 🐶 dog · 🐔 chicken (lays eggs) · 🐮 cow · 🩷 axolotl
  Nether     🦶 strider (gets cold) · 🐗 hoglin (charges) · 🔥 magma cube (bounces) · 👻 ghast in the sky
  End        🟪 shulker (levitation!) · 🪲 endermite · 🪽 elytra in the sky
  The cursor cat follows you everywhere (<span class="cmd">pets stay</span> / <span class="cmd">pets follow</span>)
Click them: every one has its own voice!`);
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
    Object.assign(C, { hi: C.hello, school: C.education, college: C.education, inventory: C.skills, languages: C.skills, cd: C.goto, cls: C.clear, "?": C.help, man: C.help, riff: C.perfect, song: C.perfect, certs: C.certificates, trophies: C.medals, github: C.socials });

    const run = (raw) => {
      const line = raw.trim();
      print(`<span class="prompt">ayush@portfolio:~$</span> ${esc(line)}`);
      if (!line) return;
      history.push(line); hi = history.length;
      const [cmd, ...args] = line.split(/\s+/);
      const key = cmd.toLowerCase();
      const fn = Object.hasOwn(C, key) ? C[key] : null;   // only our own commands, never built-in object properties
      if (fn) fn(args, line);
      else print(`command not found: ${esc(cmd)}. Type <span class="cmd">help</span>`, "err");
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
    ["help", "whoami", "projects", "achievements", "medals", "certificates", "socials", "play G", "perfect", "nether", "creeper"].forEach((c) => {
      const b = document.createElement("button");
      b.className = "mc-btn"; b.textContent = c;
      b.addEventListener("click", () => run(c));
      q.appendChild(b);
    });
  }

  /* Visit counter
     Anonymous: a random id in localStorage, no cookies, no IP stored.
     Sends "a visit started", then every 20 s how long the page was
     actually on screen and which sections were being read.
     Open the site once with ?me in the address to stop counting your own visits. */
  const TRACK_SECTIONS = ["home", "about", "projects", "achievements", "loot", "hobbies", "arcade", "guitar", "terminal", "contact"];
  let trackEvent = () => {};
  function visitCounter() {
    let owner = false;
    try {
      if (new URLSearchParams(location.search).has("me")) localStorage.setItem("ayush-owner", "1");
      owner = localStorage.getItem("ayush-owner") === "1";
    } catch (_) {}
    if (owner) return;
    const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
    let vid;
    try { vid = localStorage.getItem("ayush-vid") || rid(); localStorage.setItem("ayush-vid", vid); } catch (_) { vid = rid(); }
    const sid = rid();
    const send = (data) => {
      const body = JSON.stringify({ ...data, s: sid });
      if (navigator.sendBeacon && navigator.sendBeacon("/api/track", new Blob([body], { type: "text/plain" }))) return;
      fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
    };
    let ref = "";
    try { const u = new URL(document.referrer); if (u.host !== location.host) ref = u.host; } catch (_) {}
    send({ t: "start", v: vid, d: matchMedia("(pointer: coarse)").matches ? "mobile" : "desktop", r: ref });

    const parts = {};
    let pending = 0, lastT = performance.now();
    const section = () => {
      let id = "home";
      const mid = innerHeight * 0.4;
      TRACK_SECTIONS.forEach((s) => { const el = document.getElementById(s); if (el && el.getBoundingClientRect().top < mid) id = s; });
      return id;
    };
    const tick = () => {
      const now = performance.now();
      if (document.visibilityState === "visible") {
        const secs = Math.min(10, (now - lastT) / 1000), s = section();
        parts[s] = (parts[s] || 0) + secs; pending += secs;
      }
      lastT = now;
    };
    const flush = () => {
      tick();
      const secs = Math.round(pending);
      if (secs < 1) return;
      const p = {};
      for (const k of Object.keys(parts)) { const v = Math.round(parts[k]); if (v) p[k] = v; delete parts[k]; }
      pending = 0;
      send({ t: "time", secs, p });
    };
    setInterval(tick, 2000);
    setInterval(flush, 20000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); else lastT = performance.now(); });
    addEventListener("pagehide", flush);
    trackEvent = (type, data) => { if (type === "game") send({ t: "game", g: data.g }); };
  }

  // Guided tour: for visitors who have never played Minecraft
  const TOUR = [
    { sel: ".menu", title: "Welcome! 👋", text: "This is my portfolio, styled like the game Minecraft. You don't need to know the game: it works like any website. These buttons open each part." },
    { sel: "#hotbar", title: "Quick menu", text: "This bar is a shortcut menu. Click an icon, or press the number keys 1 to 9 and 0, to jump straight to a section." },
    { sel: "#dims", title: "Change the theme", text: "Switch between a sunny day 🌳, a lava world 🔥 and outer space 🌌. Each theme brings its own animals." },
    { sel: ".title-screen .ground", title: "Click the animals", text: "The little animals walking around are clickable. Each one has its own sound and does something funny." },
    { sel: "#projGrid", title: "My projects", text: "The things I've built, with links to the code and the live apps." },
    { sel: "#arcade .arcade", title: "Arcade", text: "Four mini games I made: Bubble Shooter, Snake, Creeper Sweeper and Block 2048. Your best scores are saved." },
    { sel: "#guitar .guitar-wrap", title: "A real guitar", text: "Click a string to play it, pick a chord, press ▶ Perfect to hear a full song, or open Jam Mode to strum along." },
    { sel: "#contact .grid-2", title: "Say hi", text: "Internship, project or just a chat? All my contact details are here." },
  ];
  function tour() {
    const spot = document.createElement("div"), card = document.createElement("div");
    spot.className = "tour-spot"; card.className = "tour-card"; card.setAttribute("role", "dialog");
    card.innerHTML = `<p class="tour-step"></p><h4></h4><p class="tour-text"></p>
      <div class="tour-btns"><button class="tour-skip">Skip</button><span></span><button class="tour-back">Back</button><button class="tour-next">Next</button></div>`;
    let i = -1, target = null, raf = 0;
    const place = () => {
      if (!target) return;
      const r = target.getBoundingClientRect(), pad = 8;
      const top = Math.max(6, r.top - pad), bottom = Math.min(innerHeight - 6, r.bottom + pad);
      Object.assign(spot.style, { left: r.left - pad + "px", top: top + "px", width: r.width + pad * 2 + "px", height: Math.max(0, bottom - top) + "px" });
      const cw = card.offsetWidth, ch = card.offsetHeight;
      let y = bottom + 12;
      if (y + ch > innerHeight - 8) y = top - ch - 12;
      if (y < 8) y = Math.max(8, innerHeight - ch - 90);
      card.style.left = Math.max(8, Math.min(innerWidth - cw - 8, r.left + r.width / 2 - cw / 2)) + "px";
      card.style.top = y + "px";
    };
    const onMove = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); };
    const close = (finished) => {
      spot.remove(); card.remove();
      removeEventListener("scroll", onMove); removeEventListener("resize", onMove); removeEventListener("keydown", onKey, true);
      try { if (finished) localStorage.setItem("ayush-tour", "done"); sessionStorage.setItem("ayush-tour", "seen"); } catch (_) {}
      if (finished) advancement("🧭", "Tour Complete", "Took the quick tour of the site");
    };
    const go = (n) => {
      if (n >= TOUR.length) return close(true);
      i = Math.max(0, n);
      const step = TOUR[i];
      target = $(step.sel) || $("#home");
      card.querySelector(".tour-step").textContent = `${i + 1} of ${TOUR.length}`;
      card.querySelector("h4").textContent = step.title;
      card.querySelector(".tour-text").textContent = step.text;
      card.querySelector(".tour-back").disabled = i === 0;
      card.querySelector(".tour-next").textContent = i === TOUR.length - 1 ? "Finish" : "Next";
      const r = target.getBoundingClientRect();
      if (r.top < 70 || r.bottom > innerHeight - 90) target.scrollIntoView({ behavior: "smooth", block: r.height > innerHeight * 0.7 ? "start" : "center" });
      place(); setTimeout(place, 350); setTimeout(place, 800);
    };
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); close(false); }
      else if (e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); e.stopImmediatePropagation(); go(i + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); e.stopImmediatePropagation(); go(i - 1); }
    };
    card.querySelector(".tour-next").addEventListener("click", () => go(i + 1));
    card.querySelector(".tour-back").addEventListener("click", () => go(i - 1));
    card.querySelector(".tour-skip").addEventListener("click", () => close(false));
    document.body.append(spot, card);
    addEventListener("scroll", onMove, { passive: true }); addEventListener("resize", onMove); addEventListener("keydown", onKey, true);
    go(0);
  }
  function tourInvite() {
    /* The invite comes back on every new visit until the tour has been finished once;
       "No thanks" only hides it for this visit. The Tour buttons always work. */
    const startTour = () => { $(".tour-invite")?.remove(); if (!$(".tour-card")) tour(); };
    $("#helpBtn")?.addEventListener("click", startTour);
    $("#tourBtn")?.addEventListener("click", startTour);
    let seen = false;
    try { seen = localStorage.getItem("ayush-tour") === "done" || !!sessionStorage.getItem("ayush-tour"); } catch (_) {}
    if (seen) return;
    setTimeout(() => {
      if ($(".tour-card")) return;
      const box = document.createElement("div");
      box.className = "tour-invite";
      box.innerHTML = `<p><b>New here?</b> Take a 30-second tour of the site.</p>
        <div class="tour-btns"><button class="tour-skip">No thanks</button><button class="tour-next">Show me around</button></div>`;
      document.body.appendChild(box);
      const done = () => { box.remove(); try { sessionStorage.setItem("ayush-tour", "seen"); } catch (_) {} };
      box.querySelector(".tour-skip").addEventListener("click", done);
      box.querySelector(".tour-next").addEventListener("click", () => { done(); scrollTo({ top: 0, behavior: "smooth" }); setTimeout(tour, 400); });
    }, 3500);
  }

  // Boot
  function boot() {
    window.Portfolio = {
      advancement, sfx,
      boom: () => { const au = A(); au && au.boom(); document.body.classList.remove("shake"); void document.body.offsetWidth; document.body.classList.add("shake"); },
      track: (type, data) => trackEvent(type, data),
    };
    makeTextures();
    hero();
    toggles();
    drawAvatar();
    bars();
    spawnPets();
    mobs();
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
    visitCounter();
    tourInvite();
    // safety net: anything already on screen fades in even if the browser was slow to report it
    const showVisible = () => $$(".proj-card:not(.in), .road-step:not(.in)").forEach((e) => {
      const r = e.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) e.classList.add("in");
    });
    setTimeout(showVisible, 900);
    addEventListener("pageshow", () => setTimeout(showVisible, 300));
    $("#creeperBtn")?.addEventListener("click", (e) => creeper(e.currentTarget));
    setTimeout(() => advancement("🌍", "Welcome to Ayush's World", "Spawned on the portfolio"), 900);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
