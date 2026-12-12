/* =========================================================
   Playable 6-string guitar
   - Karplus-Strong plucked-string synthesis (Web Audio)
   - Hold frets with mouse / touch, drag to slide
   - Right-click (or long-press) to pin a finger
   - Chords, strumming, keyboard: e a d g b E(shift)
   ========================================================= */
(function () {
  "use strict";

  /* ---------------- AUDIO ---------------- */
  const Audio = {
    ctx: null, master: null, out: null, muted: false, cache: new Map(),

    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        const ctx = (this.ctx = new AC());
        // master -> body EQ -> lowpass -> (dry + reverb) -> destination
        this.master = ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.9;
        const body = ctx.createBiquadFilter();
        body.type = "peaking"; body.frequency.value = 180; body.Q.value = 0.9; body.gain.value = 4;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass"; lp.frequency.value = 5200;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 3;
        const verb = ctx.createConvolver();
        verb.buffer = this.impulse(1.6);
        const wet = ctx.createGain(); wet.gain.value = 0.18;
        this.out = body;
        body.connect(lp); lp.connect(comp); comp.connect(this.master);
        lp.connect(verb); verb.connect(wet); wet.connect(this.master);
        this.master.connect(ctx.destination);
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    },

    impulse(sec) {
      const ctx = this.ctx, len = Math.floor(ctx.sampleRate * sec);
      const b = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      }
      return b;
    },

    setMuted(m) {
      this.muted = m;
      if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.02);
    },

    /** Karplus-Strong string buffer for a MIDI note */
    stringBuffer(midi) {
      if (this.cache.has(midi)) return this.cache.get(midi);
      const ctx = this.ctx, sr = ctx.sampleRate;
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      // lower notes ring longer
      const t60 = Math.max(1.4, 4.6 - (2.8 * (midi - 40)) / 36);
      const dur = Math.min(t60 + 0.4, 4.5);
      const len = Math.floor(sr * dur);
      const buf = ctx.createBuffer(1, len, sr), out = buf.getChannelData(0);

      // loop delay = (size - frac) [interpolated read] + 0.5 [averaging filter] = sr/freq
      const D = sr / freq - 0.5;
      const size = Math.max(3, Math.ceil(D));
      const frac = size - D;
      const ring = new Float32Array(size);
      // softened noise burst (pick)
      let lp = 0, mean = 0;
      for (let i = 0; i < size; i++) { lp += 0.55 * (Math.random() * 2 - 1 - lp); ring[i] = lp; mean += lp; }
      mean /= size;
      for (let i = 0; i < size; i++) ring[i] -= mean;

      const perSec = Math.pow(10, -3 / t60);
      const rho = Math.pow(perSec, 1 / freq);
      let idx = 0, prev = 0;
      for (let i = 0; i < len; i++) {
        const a = ring[idx];
        const b = ring[(idx + 1) % size];
        const v = a + (b - a) * frac;          // fractional read
        out[i] = v;
        const nv = rho * 0.5 * (v + prev);     // averaging low-pass
        prev = v;
        ring[idx] = nv;
        idx = (idx + 1) % size;
      }
      // fade out tail + normalise
      let peak = 0;
      for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i]));
      const fadeStart = len - Math.floor(sr * 0.35);
      for (let i = 0; i < len; i++) {
        let g = 0.8 / (peak || 1);
        if (i > fadeStart) g *= 1 - (i - fadeStart) / (len - fadeStart);
        out[i] *= g;
      }
      this.cache.set(midi, buf);
      return buf;
    },

    /** small UI blip */
    blip(freq = 660, dur = 0.07, type = "square", vol = 0.08) {
      const ctx = this.ensure(); if (!ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      o.connect(g); g.connect(this.master);
      o.start(); o.stop(ctx.currentTime + dur + 0.02);
    },

    /**
     * Minecraft-style block sound, synthesised (no audio files).
     * kind: "place" = one solid thud, "break" = a few gritty crunches.
     * mat:  "grass" (Overworld), "netherrack" (Nether), "stone" (End), "wood".
     */
    block(kind = "place", mat = "grass") {
      const ctx = this.ensure(); if (!ctx) return;
      const M = {
        grass:      { f: 700,  q: 0.7, crunch: 0.10, thump: 110 },
        netherrack: { f: 1100, q: 0.9, crunch: 0.16, thump: 95 },
        stone:      { f: 1700, q: 1.4, crunch: 0.06, thump: 150 },
        wood:       { f: 520,  q: 2.2, crunch: 0.04, thump: 180 },
      }[mat] || { f: 700, q: 0.7, crunch: 0.1, thump: 110 };
      const sr = ctx.sampleRate, t0 = ctx.currentTime + 0.005;
      const hits = kind === "break" ? 3 : 1;
      for (let h = 0; h < hits; h++) {
        const at = t0 + h * (0.05 + Math.random() * 0.02);
        const dur = kind === "break" ? 0.075 : 0.12;
        const len = Math.floor(sr * dur);
        const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const n = Math.random() * 2 - 1;
          const grit = Math.random() < M.crunch ? n * 2.2 : n * 0.7; // sparse crackles = "crunch"
          d[i] = grit * Math.pow(1 - i / len, kind === "break" ? 2.2 : 3.5);
        }
        const src = ctx.createBufferSource(); src.buffer = buf;
        src.playbackRate.value = 0.85 + Math.random() * 0.3;            // every click sounds a little different
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass";
        bp.frequency.value = M.f * (kind === "break" ? 1.15 - h * 0.12 : 0.8); bp.Q.value = M.q;
        const g = ctx.createGain(); g.gain.value = kind === "break" ? 0.55 - h * 0.12 : 0.6;
        src.connect(bp); bp.connect(g); g.connect(this.master);
        src.start(at); src.stop(at + dur + 0.02);
      }
      // low "tock" body that makes a placed block feel solid
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(M.thump * (kind === "break" ? 1.3 : 1), t0);
      o.frequency.exponentialRampToValueAtTime(M.thump * 0.5, t0 + 0.08);
      og.gain.setValueAtTime(kind === "break" ? 0.12 : 0.35, t0);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
      o.connect(og); og.connect(this.master);
      o.start(t0); o.stop(t0 + 0.12);
    },

    /** fuse hiss + explosion */
    boom() {
      const ctx = this.ensure(); if (!ctx) return;
      const len = ctx.sampleRate * 1.2;
      const b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < len; i++) { lp += 0.08 * (Math.random() * 2 - 1 - lp); d[i] = lp * 6 * Math.pow(1 - i / len, 2); }
      const s = ctx.createBufferSource(); s.buffer = b;
      const g = ctx.createGain(); g.gain.value = 0.9;
      s.connect(g); g.connect(this.master); s.start();
    },

    hiss(dur = 1.4) {
      const ctx = this.ensure(); if (!ctx) return;
      const len = ctx.sampleRate * dur;
      const b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.12 * (i / len);
      const s = ctx.createBufferSource(); s.buffer = b;
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 3000;
      s.connect(hp); hp.connect(this.master); s.start();
    },
  };

  /* ---------------- MUSIC DATA ---------------- */
  const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const noteName = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);

  // index 0 = low E (thickest) ... 5 = high E (thinnest)
  const STRINGS = [
    { midi: 40, key: "e", keyLabel: "e",  label: "E", desc: "low E" },
    { midi: 45, key: "a", keyLabel: "a",  label: "A", desc: "A" },
    { midi: 50, key: "d", keyLabel: "d",  label: "D", desc: "D" },
    { midi: 55, key: "g", keyLabel: "g",  label: "G", desc: "G" },
    { midi: 59, key: "b", keyLabel: "b",  label: "B", desc: "B" },
    { midi: 64, key: "E", keyLabel: "⇧E", label: "E", desc: "high E" },
  ];
  const THICK = [5, 4.3, 3.6, 3, 2.3, 1.7];
  const FRETS = 12;

  // low E -> high E, -1 = muted
  const CHORDS = {
    G: { shape: [3, 2, 0, 0, 0, 3], name: "G major" },
    C: { shape: [-1, 3, 2, 0, 1, 0], name: "C major" },
    D: { shape: [-1, -1, 0, 2, 3, 2], name: "D major" },
    Em: { shape: [0, 2, 2, 0, 0, 0], name: "E minor" },
    Am: { shape: [-1, 0, 2, 2, 1, 0], name: "A minor" },
    E: { shape: [0, 2, 2, 1, 0, 0], name: "E major" },
    A: { shape: [-1, 0, 2, 2, 2, 0], name: "A major" },
    Dm: { shape: [-1, -1, 0, 2, 3, 1], name: "D minor" },
    F: { shape: [1, 3, 3, 2, 1, 1], name: "F major (barre)" },
  };

  /* ---------------- STATE ---------------- */
  const pinned = [0, 0, 0, 0, 0, 0];        // pinned fret per string (0 = open)
  const muted = [false, false, false, false, false, false];
  const pointers = new Map();                // pointerId -> {s, f}
  const voices = [null, null, null, null, null, null];
  let els = {}, cells = [], stringEls = [], currentChord = null, riffTimers = [], noteCount = 0;
  let capo = 0; // semitones added to every note (used by the "Perfect" auto-play: capo 1)

  const heldFret = (s) => {
    let f = 0;
    pointers.forEach((p) => { if (p.s === s) f = Math.max(f, p.f); });
    return f;
  };
  const fretOf = (s) => Math.max(heldFret(s), pinned[s]);

  /* ---------------- SOUND ---------------- */
  function pluck(s, vol = 1, quiet = false) {
    const ctx = Audio.ensure(); if (!ctx) return;
    const f = fretOf(s);
    const midi = STRINGS[s].midi + f + capo; // capo raises every string
    const buf = Audio.stringBuffer(midi);
    // a string can only ring one note: damp the previous one
    if (voices[s]) {
      const v = voices[s];
      v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
      v.src.stop(ctx.currentTime + 0.1);
    }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = 0.55 * vol;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) { pan.pan.value = (s - 2.5) * 0.08; src.connect(g); g.connect(pan); pan.connect(Audio.out); }
    else { src.connect(g); g.connect(Audio.out); }
    src.start();
    voices[s] = { src, g };
    src.onended = () => { if (voices[s] && voices[s].src === src) voices[s] = null; };

    vibrate(s, buf.duration);
    if (!quiet) show(`${noteName(midi)} <span class="muted">· ${STRINGS[s].desc} string, ${f ? "fret " + f : "open"}</span>`);
    noteCount++;
    document.dispatchEvent(new CustomEvent("guitar:note", { detail: { count: noteCount } }));
  }

  function damp(s) {
    const v = voices[s]; if (!v || !Audio.ctx) return;
    v.g.gain.setTargetAtTime(0.0001, Audio.ctx.currentTime, 0.06);
  }

  function strum(dir = "down", vol = 1, onlyTop = false) {
    const order = [0, 1, 2, 3, 4, 5];
    if (dir === "up") order.reverse();
    let i = 0;
    order.forEach((s) => {
      if (muted[s]) return;
      if (onlyTop && s < 2) return;
      setTimeout(() => pluck(s, vol * (0.8 + Math.random() * 0.25), true), i++ * (dir === "up" ? 14 : 20));
    });
    if (currentSong) return; // the song shows its own label
    show(currentChord ? `${currentChord} <span class="muted">· strum ${dir === "up" ? "↑" : "↓"}</span>` : `Open strings <span class="muted">· strum ${dir === "up" ? "↑" : "↓"}</span>`);
  }

  /* ---------------- VISUALS ---------------- */
  function vibrate(s, dur) {
    const el = stringEls[s]; if (!el) return;
    el.classList.remove("fade");
    el.classList.add("vib", "glow");
    clearTimeout(el._t1); clearTimeout(el._t2); clearTimeout(el._t3);
    el._t1 = setTimeout(() => el.classList.remove("glow"), 180);
    el._t2 = setTimeout(() => el.classList.add("fade"), Math.min(600, dur * 250));
    el._t3 = setTimeout(() => el.classList.remove("vib", "fade"), Math.min(1600, dur * 600));
  }

  function show(html) { if (els.now) els.now.innerHTML = html; }

  function render() {
    for (let s = 0; s < 6; s++) {
      const h = heldFret(s);
      for (let f = 1; f <= FRETS; f++) {
        const c = cells[s][f];
        c.classList.toggle("held", h === f);
        c.classList.toggle("pinned", pinned[s] === f && h !== f);
      }
      const peg = els.pegs.children[s];
      if (peg) peg.style.opacity = muted[s] ? 0.45 : 1;
    }
  }

  /* ---------------- BUILD DOM ---------------- */
  function build() {
    els = {
      guitar: document.getElementById("guitarEl"),
      board: document.getElementById("fretboard"),
      strings: document.getElementById("strings"),
      pegs: document.getElementById("pegs"),
      zone: document.getElementById("strumZone"),
      now: document.getElementById("nowPlaying"),
      chords: document.getElementById("chords"),
    };
    if (!els.guitar) return false;

    /* RIGHT-HANDED GUITAR, FRONT VIEW (as the audience sees it):
       body on the LEFT, headstock on the RIGHT, so fret 12 is next to the body
       and fret 1 is next to the nut. The thick low E string is on TOP. */
    const fretWidth = (f) => Math.pow(2, -(f - 1) / 12);      // real frets get narrower up the neck
    const colToFret = (c) => FRETS - c + 1;                   // column 1 (left) = fret 12
    const colWidths = [];
    for (let c = 1; c <= FRETS; c++) colWidths.push(fretWidth(colToFret(c)));
    const total = colWidths.reduce((a, b) => a + b, 0);
    els.board.style.gridTemplateColumns = colWidths.map((w) => w.toFixed(4) + "fr").join(" ");
    els.board.style.gridTemplateRows = "repeat(6, 1fr)";

    cells = [[], [], [], [], [], []];
    for (let s = 0; s < 6; s++) {          // row s+1: low E on top ... high E at the bottom
      for (let f = 1; f <= FRETS; f++) {
        const c = document.createElement("div");
        c.className = "fret-cell";
        c.dataset.s = s; c.dataset.f = f;
        c.style.gridRow = s + 1; c.style.gridColumn = FRETS - f + 1;
        c.title = `${STRINGS[s].desc} string · fret ${f}`;
        els.board.appendChild(c);
        cells[s][f] = c;
      }
    }
    // inlays + fret numbers
    let acc = 0;
    colWidths.forEach((w, i) => {
      const f = colToFret(i + 1), center = ((acc + w / 2) / total) * 100;
      acc += w;
      const tops = f === 12 ? [33.33, 66.67] : [3, 5, 7, 9].includes(f) ? [50] : [];
      tops.forEach((t) => {
        const d = document.createElement("div");
        d.className = "inlay"; d.style.left = center + "%"; d.style.top = t + "%";
        els.board.appendChild(d);
      });
      const n = document.createElement("span");
      n.className = "fret-num"; n.textContent = f; n.style.left = center + "%";
      els.board.appendChild(n);
    });

    // strings + pegs (top = low E)
    for (let s = 0; s < 6; s++) {
      const top = ((s + 0.5) / 6) * 100;
      const st = document.createElement("div");
      st.className = "string" + (s <= 3 ? " wound" : "");
      st.style.top = top + "%"; st.style.height = THICK[s] + "px";
      els.strings.appendChild(st);
      stringEls[s] = st;

      const peg = document.createElement("div");
      peg.className = "peg";
      peg.style.top = `calc(11px + ${(s + 0.5) * (194 / 6)}px)`;
      peg.innerHTML = `<i></i>${STRINGS[s].label}<em>${STRINGS[s].keyLabel}</em>`;
      peg.title = `${STRINGS[s].desc} string — key "${STRINGS[s].keyLabel}"`;
      peg.addEventListener("pointerdown", (e) => { e.preventDefault(); muted[s] = false; render(); pluck(s); });
      els.pegs.appendChild(peg);
    }

    // chord buttons
    Object.keys(CHORDS).forEach((k) => {
      const b = document.createElement("button");
      b.className = "mc-btn chord-btn"; b.textContent = k; b.dataset.chord = k;
      b.title = CHORDS[k].name;
      b.addEventListener("click", () => playChord(k));
      els.chords.appendChild(b);
    });

    bindFretboard();
    bindStrumZone();
    bindKeys();
    document.getElementById("strumBtn")?.addEventListener("click", () => strum("down"));
    document.getElementById("clearBtn")?.addEventListener("click", clear);
    document.getElementById("songBtn")?.addEventListener("click", () => toggleSong("perfect"));
    document.getElementById("jamBtn")?.addEventListener("click", () => toggleSong("jam"));
    render();
    return true;
  }

  /* ---------------- INPUT: FRETBOARD ---------------- */
  function cellAt(x, y) {
    const el = document.elementFromPoint(x, y);
    return el && el.classList && el.classList.contains("fret-cell") ? el : null;
  }

  function bindFretboard() {
    const board = els.board;
    board.addEventListener("contextmenu", (e) => {
      const c = e.target.closest(".fret-cell"); if (!c) return;
      e.preventDefault();
      pin(+c.dataset.s, +c.dataset.f);
    });

    board.addEventListener("pointerdown", (e) => {
      if (e.button === 2) return; // right click handled by contextmenu
      const c = e.target.closest(".fret-cell"); if (!c) return;
      e.preventDefault();
      board.setPointerCapture(e.pointerId);
      const s = +c.dataset.s, f = +c.dataset.f;
      pointers.set(e.pointerId, { s, f, x: e.clientX, y: e.clientY });
      muted[s] = false;
      render();
      pluck(s);
      if (e.pointerType === "touch") {
        const p = pointers.get(e.pointerId);
        p.lp = setTimeout(() => { pin(s, f); }, 550);
      }
    });

    board.addEventListener("pointermove", (e) => {
      const p = pointers.get(e.pointerId); if (!p) return;
      const c = cellAt(e.clientX, e.clientY); if (!c) return;
      const s = +c.dataset.s, f = +c.dataset.f;
      if (s === p.s && f === p.f) return;
      clearTimeout(p.lp);
      const sameString = s === p.s;
      if (!sameString) damp(p.s);
      p.s = s; p.f = f;
      muted[s] = false;
      render();
      pluck(s, sameString ? 0.6 : 1); // slide = softer re-attack
    });

    const up = (e) => {
      const p = pointers.get(e.pointerId); if (!p) return;
      clearTimeout(p.lp);
      pointers.delete(e.pointerId);
      if (pinned[p.s] !== p.f) damp(p.s); // lifting a finger mutes the string
      render();
    };
    board.addEventListener("pointerup", up);
    board.addEventListener("pointercancel", up);
  }

  function pin(s, f) {
    pinned[s] = pinned[s] === f ? 0 : f;
    muted[s] = false;
    currentChord = null;
    markChord(null);
    render();
    Audio.blip(pinned[s] ? 880 : 440, 0.05, "square", 0.05);
  }

  /* ---------------- INPUT: STRUM ZONE ---------------- */
  function bindStrumZone() {
    const z = els.zone;
    let lastY = null, lastT = 0;
    const rowOf = (y, h) => Math.min(5, Math.max(0, Math.floor((y / h) * 6)));

    z.addEventListener("pointerenter", (e) => { lastY = e.clientY - z.getBoundingClientRect().top; lastT = performance.now(); });
    z.addEventListener("pointerleave", () => { lastY = null; });
    z.addEventListener("pointermove", (e) => {
      const r = z.getBoundingClientRect(), y = e.clientY - r.top, h = r.height;
      if (lastY === null) { lastY = y; return; }
      const now = performance.now();
      const speed = Math.abs(y - lastY) / Math.max(1, now - lastT);
      for (let row = 0; row < 6; row++) {
        const sy = ((row + 0.5) / 6) * h;
        if ((lastY < sy && y >= sy) || (lastY > sy && y <= sy)) {
          const s = row; // top row = low E
          if (!muted[s]) pluck(s, Math.min(1.1, 0.45 + speed * 0.6));
        }
      }
      lastY = y; lastT = now;
    });
    z.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const r = z.getBoundingClientRect();
      const s = rowOf(e.clientY - r.top, r.height); // top row = low E
      muted[s] = false; render();
      pluck(s);
      lastY = e.clientY - r.top;
    });
  }

  /* ---------------- INPUT: KEYBOARD ---------------- */
  let guitarVisible = false;
  function bindKeys() {
    const sec = document.getElementById("guitar");
    if (sec && "IntersectionObserver" in window) {
      new IntersectionObserver((en) => { guitarVisible = en[0].isIntersecting; }, { threshold: 0.25 }).observe(sec);
    }
    document.addEventListener("keydown", (e) => {
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (!guitarVisible || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.key === " ") { e.preventDefault(); strum(e.shiftKey ? "up" : "down"); return; }
      // Capital E (Shift+E or CapsLock) = high E, lowercase e = low E
      const idx = STRINGS.findIndex((s) => s.key === e.key);
      const lower = e.key.toLowerCase();
      let s = idx;
      if (s < 0 && ["a", "d", "g", "b"].includes(lower)) s = STRINGS.findIndex((x) => x.key === lower);
      if (s >= 0) { e.preventDefault(); muted[s] = false; render(); pluck(s); }
    });
  }

  /* ---------------- CHORDS / RIFF ---------------- */
  function markChord(k) {
    els.chords?.querySelectorAll(".chord-btn").forEach((b) => b.classList.toggle("on", b.dataset.chord === k));
  }

  function setChord(k) {
    const c = CHORDS[k]; if (!c) return false;
    c.shape.forEach((f, s) => { muted[s] = f < 0; pinned[s] = Math.max(0, f); });
    currentChord = c.name;
    markChord(k);
    render();
    return true;
  }

  function playChord(k) {
    const key = Object.keys(CHORDS).find((x) => x.toLowerCase() === String(k).toLowerCase());
    if (!key) return false;
    setChord(key);
    strum("down");
    return CHORDS[key].name;
  }

  function clear() {
    stopSong();
    pinned.fill(0); muted.fill(false); currentChord = null;
    markChord(null); render(); show("—");
  }

  /* ---------------- AUTO-PLAY SONGS ----------------
     A song = sections; each section has a playing style and a list of chords (one chord per bar).
     Styles (positions are in eighth notes inside one bar):
       pick   : 6/8 fingerpicking: bass note, then G-B-e-B-G strings
       strum6 : 6/8 strumming      D . D U D U
       strum4 : 4/4 pop strumming  D . D U . U D U
     To make your own song, copy "jam", change the chords and the section names. */
  const SONGS = {
    perfect: {
      title: "Perfect (Ed Sheeran)",
      capo: 1,          // the record uses G-shapes with a capo on fret 1
      eighth: 0.31,     // seconds per eighth note (slow 6/8 feel)
      sections: [
        { name: "Intro", style: "pick", chords: ["G", "Em", "C", "D"] },
        { name: "Verse", style: "pick", chords: ["G", "Em", "C", "D", "G", "Em", "C", "D"] },
        { name: "Pre-chorus", style: "strum6", chords: ["Em", "C", "G", "D", "Em", "C", "D", "D"] },
        { name: "Chorus", style: "strum6", chords: ["G", "Em", "C", "D", "G", "Em", "C", "D"] },
        { name: "Outro", style: "pick", chords: ["G", "Em", "C", "D"] },
      ],
      end: "G",
    },
    jam: {
      title: "Jam G–D–Em–C",
      capo: 0,
      eighth: 0.3,
      sections: [{ name: "Groove", style: "strum4", chords: ["G", "D", "Em", "C", "G", "D", "C", "C"] }],
      end: "G",
    },
  };
  const ROOT = { G: 0, Em: 0, E: 0, F: 0, C: 1, Am: 1, A: 1, D: 2, Dm: 2 }; // bass string of each chord
  const D = (v = 0.95) => () => strum("down", v);
  const U = (v = 0.6) => () => strum("up", v, true);
  const P = (s, v) => () => pluck(s, v, true);
  const PATTERNS = {
    pick: (ch) => [[0, P(ROOT[ch] ?? 0, 0.95)], [1, P(3, 0.6)], [2, P(4, 0.62)], [3, P(5, 0.66)], [4, P(4, 0.55)], [5, P(3, 0.55)]],
    strum6: () => [[0, D(1)], [2, D(0.8)], [3, U()], [4, D(0.8)], [5, U()]],
    strum4: () => [[0, D(1)], [2, D(0.85)], [3, U()], [5, U()], [6, D(0.85)], [7, U()]],
  };
  const BAR_LEN = { pick: 6, strum6: 6, strum4: 8 };
  let currentSong = null;
  const songBtns = { perfect: "songBtn", jam: "jamBtn" };

  function stopSong() {
    riffTimers.forEach(clearTimeout); riffTimers = [];
    capo = 0; currentSong = null;
    Object.values(songBtns).forEach((id) => {
      const b = document.getElementById(id);
      if (b) { if (b.dataset.label) b.textContent = b.dataset.label; b.classList.remove("on"); }
    });
  }

  function toggleSong(id = "perfect") {
    const wasPlaying = currentSong;
    stopSong();
    if (wasPlaying === id || !SONGS[id]) return false;
    const song = SONGS[id];
    Audio.ensure();
    currentSong = id; capo = song.capo;
    const b = document.getElementById(songBtns[id]);
    if (b) { b.dataset.label = b.dataset.label || b.textContent; b.textContent = "■ Stop"; b.classList.add("on"); }

    const at = (sec, fn) => riffTimers.push(setTimeout(fn, sec * 1000));
    let t = 0.05;
    song.sections.forEach((sec) => {
      sec.chords.forEach((ch) => {
        at(t - 0.02, () => {
          setChord(ch);
          show(`${song.title} <span class="muted">· ${sec.name} · ${ch}${capo ? " · capo " + capo : ""}</span>`);
        });
        PATTERNS[sec.style](ch).forEach(([pos, fn]) => at(t + pos * song.eighth, fn));
        t += BAR_LEN[sec.style] * song.eighth;
      });
    });
    at(t, () => { setChord(song.end); strum("down", 0.9); show(`${song.title} <span class="muted">· the end 🎶</span>`); });
    at(t + 3, stopSong);
    return song.title;
  }

  /* ---------------- EXPORT ---------------- */
  window.Guitar = {
    audio: Audio,
    chords: CHORDS,
    strings: STRINGS,
    pluck: (s) => pluck(s),
    strum,
    playChord,
    riff: () => toggleSong("perfect"),
    jam: () => toggleSong("jam"),
    stop: stopSong,
    clear,
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
