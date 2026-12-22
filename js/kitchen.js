/* ครัวน้อยนักปราชญ์ — โครงกลางของมินิเกมทุกร้าน + เสียงสังเคราะห์ (Web Audio)
   window.SFX, window.Kitchen  (ตัวเกมแต่ละร้านอยู่ใน games.js) */
(function () {
  'use strict';
  const { mk, P, dark, lite, glow, fit, icon, MENUS, Buf } = PX;

  /* ---------- เสียง: สังเคราะห์ทั้งหมด ไม่มีไฟล์ ---------- */
  const SFX = (() => {
    let ac = null, muted = false, siz = null;
    const ctx = () => {
      if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    };
    /* ตัวกันแตก: เสียงทุกอย่างผ่านคอมเพรสเซอร์ตัวเดียว เล่นซ้อนกันก็ไม่เกินเพดาน */
    const bus = a => {
      if (!a._bus) { const c = a.createDynamicsCompressor(); c.threshold.value = -14; c.knee.value = 10; c.ratio.value = 10; c.attack.value = .002; c.release.value = .25; const lim = a.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .06; const m = a.createGain(); m.gain.value = .9; c.connect(lim); lim.connect(m); m.connect(a.destination); a._bus = c; }
      return a._bus;
    };
    function tone(f0, f1, dur, type = 'square', vol = .12, delay = 0, dest = null, att = .01) {
      const a = ctx(); if (!a || muted) return;
      const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(dest || bus(a)); o.start(t); o.stop(t + dur + .02);
    }
    function noise(dur, f0, f1, vol, delay = 0, q = 1, dest = null) {
      const a = ctx(); if (!a || muted) return;
      const t = a.currentTime + delay;
      if (!a._nb) { const L = Math.ceil(a.sampleRate * 2), b = a.createBuffer(1, L, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1; a._nb = b; } /* แผ่นสัญญาณรบกวนใช้ซ้ำ ไม่สร้างใหม่ทุกครั้ง */
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = a._nb; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .25); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(dest || bus(a)); s.start(t, Math.random() * (2 - dur - .1), dur + .02);
    }
    const drum = (vol = .3, delay = 0) => { tone(190, 52, .28, 'sine', vol, delay); noise(.09, 2200, 900, vol * .22, delay); };
    const chord = (notes, dur, vol, delay = 0) => notes.forEach(f => { tone(f, null, dur, 'triangle', vol, delay); tone(f * 2, null, dur * .8, 'sine', vol * .35, delay); });
    const sparkles = (n, span, delay = 0) => { for (let i = 0; i < n; i++) tone(2000 + Math.random() * 1800, null, .12, 'sine', .05, delay + i * span / n); };

    /* ================= เพลงประกอบ (สังเคราะห์ในโค้ดทั้งหมด ลูปได้ เปลี่ยนตามฉาก) =================
       โมทีฟของเกม "มี-ซอล-ลา-ซอล" (E G A G) สเกลห้าเสียงแบบไทย เครื่องหลักคือ "ระนาด" (ไม้เคาะเสียงใสสั้น) + "ฉิ่ง"
       ทุกฉากใช้ทำนองและคอร์ดชุดเดียวกัน (C–Am–Dsus–G) แต่เปลี่ยนคีย์ จังหวะ และจำนวนชั้นเสียง */
    const NOTE = (semi) => 261.63 * Math.pow(2, semi / 12);
    const ROOTS = [0, -3, 2, -5], CH = [[0, 4, 7], [-3, 0, 4], [2, 7, 9], [-5, 2, 7]];
    const MEL_A = [4, null, null, 7, null, 9, null, null,  7, null, 4, null, 2, null, 0, null,  2, null, null, 4, null, 7, null, 9,  7, null, null, null, 4, null, 2, null,
                   16, null, 14, null, 12, null, 9, null,  12, null, 9, null, 7, null, 9, 12,  14, null, null, 12, null, 9, null, 7,  7, null, 9, null, 7, null, null, null];
    const MEL_B = [12, null, 12, 16, null, 19, null, 16,  12, null, 9, 12, null, 16, null, 12,  14, null, 14, 16, null, 19, null, 21,  19, null, 16, null, 14, null, 12, null,
                   19, null, 21, 19, null, 16, 14, 16,  21, null, 19, 16, null, 14, 12, 14,  14, 16, 19, null, 21, null, 19, null,  19, null, 16, null, 19, null, null, null];
    const MODES = {
      home:  { bpm: 84,  key: 0, g: 2.5 },
      lobby: { bpm: 100, key: 0, g: 2.5 },
      play:  { bpm: 116, key: 2, g: 2.4 },
      rush:  { bpm: 152, key: 5, g: 1.85 },
      win:   { bpm: 92,  key: 7, g: 2.0 }
    };
    const mus = { mode: null, want: null, on: false, bpm: 100, intensity: .4, step: 0, next: 0, timer: null, vol: 1, tgt: 1 };
    const mbus = a => {
      if (!a._mb) { const g = a.createGain(); g.gain.value = mus.tgt; g.connect(bus(a)); a._mb = g; }
      return a._mb;
    };
    const duck = (sec) => { const a = ac; if (!a || !a._mb) return; const g = a._mb.gain, t = a.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(mus.tgt * .35, t, .05); g.setTargetAtTime(mus.tgt, t + sec, .4); };
    function ranat(semi, dl, vol, dest, long) { /* ระนาด: ไม้เคาะ เสียงใสสั้น */
      const f = NOTE(semi);
      tone(f, null, long ? .6 : .32, 'triangle', vol, dl, dest); tone(f * 2, null, .14, 'sine', vol * .5, dl, dest); tone(f * 4.01, null, .05, 'sine', vol * .25, dl, dest);
    }
    const ching = (dl, vol, dest) => { tone(4300, null, .09, 'square', vol, dl, dest); tone(6450, null, .07, 'sine', vol * .9, dl, dest); };
    const kick = (dl, vol, dest) => { tone(150, 46, .2, 'sine', vol, dl, dest); };
    const hat = (dl, vol, dest, open) => noise(open ? .09 : .035, 8200, 7000, vol, dl, 1.6, dest);
    const snare = (dl, vol, dest) => { noise(.13, 1900, 1100, vol, dl, .7, dest); tone(210, 120, .09, 'triangle', vol * .5, dl, dest); };
    const bassN = (semi, dur, vol, dl, dest) => { const f = NOTE(semi - 24); tone(f, null, dur, 'sine', vol, dl, dest); tone(f * 2, null, dur * .6, 'triangle', vol * .35, dl, dest); };
    const padC = (semis, dur, vol, dl, dest) => semis.forEach(n => { tone(NOTE(n - 12), null, dur, 'triangle', vol, dl, dest, .25); tone(NOTE(n) * 1.003, null, dur * .85, 'sine', vol * .5, dl, dest, .3); });
    function musicStep(mode, t, step, I) {
      const a = ctx(); if (!a) return; const d = Math.max(0, t - a.currentTime), dst = mbus(a);
      const bar = (step / 8) | 0, s = step % 8, ci = bar % 4, k = MODES[mode].key, root = ROOTS[ci] + k, ch = CH[ci].map(n => n + k);
      const m = MEL_A[step % 64], m2 = MEL_B[step % 64], odd = s % 2;
      if (mode === 'home') {
        if (s === 0) padC(ch, 2.6, .028, d, dst);
        if (s === 0 || s === 5) bassN(root, .7, .07, d, dst);
        if (m != null) ranat(m + k, d, .14, dst, true);
        if (s === 3 || s === 7) ching(d, .008, dst);
        if (odd) hat(d, .006, dst);
      } else if (mode === 'lobby') {
        if (s === 0) padC(ch, 2.2, .026, d, dst);
        if (s === 0 || s === 4) kick(d, .08, dst);
        if (s === 0 || s === 3 || s === 5) bassN(root, .4, .07, d, dst);
        if (!odd) ranat(ch[(s >> 1) % 3] + 12, d, .045, dst); /* อาร์เปจโจเบา ๆ ให้รู้สึกกำลังรอ */
        const mm = step % 64 >= 32 ? m2 : m; if (mm != null) ranat(mm + k, d, .13, dst, true);
        if (odd) { ching(d, .011, dst); hat(d, .01, dst); }
      } else if (mode === 'play') {
        if (s % 4 === 0) kick(d, .12, dst); else if (I > .55 && s === 6) kick(d, .07, dst);
        if (odd) hat(d, .012 + I * .008, dst);
        if (s === 2 || s === 6) ching(d, .012 + I * .006, dst);
        if (s === 4 && I > .45) snare(d, .05, dst);
        if ([1, 0, 0, 1, 1, 0, 1, 0][s]) bassN(root, .22, .09, d, dst);
        if (I > .28 && (s === 0 || s === 3 || s === 6)) ch.forEach(n => tone(NOTE(n), null, .2, 'triangle', .02, d, dst));
        const mm = (step % 128 >= 64 && I > .5) ? m2 : m; if (mm != null) ranat(mm + k, d, .15, dst);
        if (I > .6 && !odd) ranat(ch[(s >> 1) % 3] + k * 0 + 12, d, .05, dst);
        if (I > .85 && m != null) tone(NOTE(m + k + 12), null, .16, 'square', .016, d, dst);
      } else if (mode === 'rush') {
        if (s % 2 === 0) kick(d, .14, dst);
        if (s === 2 || s === 6) snare(d, .08, dst);
        hat(d, .014, dst, odd && s === 7);
        ching(d, odd ? .007 : .014, dst);
        bassN(root + (odd ? 12 : 0), .12, .09, d, dst);
        if (s === 0 || s === 4) ch.forEach(n => tone(NOTE(n), null, .16, 'sawtooth', .014, d, dst));
        const mm = m2 != null ? m2 : m; if (mm != null) { ranat(mm + k, d, .16, dst); tone(NOTE(mm + k + 12), null, .13, 'square', .026, d, dst); }
        if (ci === 3 && s === 4) tone(500, 1700, .55, 'sawtooth', .02, d, dst, .2); /* เสียงไซเรนไต่ขึ้นก่อนวนรอบ */
      } else if (mode === 'win') {
        if (s === 0) padC(ch, 3.2, .034, d, dst);
        if (s === 0 && ci % 2 === 0) kick(d, .12, dst);
        if (s === 0 || s === 4) bassN(root, .8, .08, d, dst);
        const mm = m2 != null ? m2 : m; if (mm != null) { ranat(mm + k, d, .15, dst, true); tone(NOTE(mm + k + 12), null, .5, 'sine', .03, d, dst); }
        if (s === 2 || s === 6) ching(d, .01, dst);
        if (s === 7 && ci === 3) sparkles(4, .4, d);
      }
    }
    function musicLoop() {
      const a = ac; if (!mus.on || !a) return;
      const spb = 60 / mus.bpm / 2;
      while (mus.next < a.currentTime + .6) { musicStep(mus.mode, mus.next, mus.step, mus.intensity); mus.step++; mus.next += spb; }
    }
    function musicStart(mode, o = {}) {
      mus.want = { mode, o };
      if (muted) return; const a = ctx(); if (!a) return;
      if (!MODES[mode]) return;
      if (mus.on && mus.mode === mode && !o.restart) { if (o.bpm) mus.bpm = o.bpm; if (o.intensity != null) mus.intensity = o.intensity; return; }
      mus.mode = mode; mus.bpm = o.bpm || MODES[mode].bpm; mus.intensity = o.intensity != null ? o.intensity : .4; mus.on = true; mus.step = 0; mus.next = a.currentTime + .08;
      mus.tgt = mus.vol * MODES[mode].g; const g = mbus(a).gain; g.cancelScheduledValues(a.currentTime); g.setValueAtTime(0.0001, a.currentTime); g.linearRampToValueAtTime(mus.tgt, a.currentTime + .6); /* เฟดเข้า */
      if (mus.timer) clearInterval(mus.timer); mus.timer = setInterval(musicLoop, 90); musicLoop();
    }
    function musicHalt() { mus.on = false; if (mus.timer) clearInterval(mus.timer); mus.timer = null; }
    function musicStop() { mus.want = null; musicHalt(); }
    function musicSet(o) { if (o.bpm) mus.bpm = o.bpm; if (o.intensity != null) mus.intensity = o.intensity; if (o.vol != null) { mus.vol = o.vol; mus.tgt = o.vol * (MODES[mus.mode] ? MODES[mus.mode].g : 1); if (ac && ac._mb) ac._mb.gain.setTargetAtTime(mus.tgt, ac.currentTime, .2); } }
    /* ใช้ตอนเรนเดอร์ออฟไลน์ให้ earshot ตรวจ: วางโน้ตทั้งก้อนเริ่มที่เวลา 0 */
    function musicRender(mode, secs, o = {}) {
      const bpmAt = o.bpmAt || (() => o.bpm || MODES[mode].bpm), intAt = o.intAt || (() => o.intensity != null ? o.intensity : .4);
      mus.tgt = mus.vol * MODES[mode].g; if (ac && ac._mb) ac._mb.gain.value = mus.tgt;
      let t = o.from || 0, step = 0; while (t < secs) { musicStep(mode, t, step, intAt(t)); step++; t += 60 / bpmAt(t) / 2; }
    }
    const MUSIC = { start: musicStart, stop: musicStop, set: musicSet, render: musicRender, modes: Object.keys(MODES), get on() { return mus.on; }, get mode() { return mus.mode; }, get bpm() { return mus.bpm; } };
    return {
      music: MUSIC,
      unlock: ctx, useContext(c) { ac = c; },
      get muted() { return muted; },
      setMuted(m) { muted = m; if (m) { this.sizzle(false); musicHalt(); } else if (mus.want) musicStart(mus.want.mode, mus.want.o); },
      flip() { tone(420, 760, .08, 'square', .07); },
      pop() { tone(520, 880, .09, 'triangle', .14); },
      drop() { tone(300, 160, .12, 'sine', .18); },
      thud() { tone(150, 70, .12, 'sine', .3); tone(900, 500, .04, 'square', .05); },
      beat() { tone(660, null, .05, 'sine', .09); },
      chop() { tone(1200, 300, .07, 'sawtooth', .09); },
      stroke() { tone(240, 320, .05, 'triangle', .08); },
      perfect() { tone(988, null, .12, 'triangle', .14); tone(1480, null, .2, 'triangle', .12, .07); },
      good() { tone(740, null, .12, 'triangle', .12); },
      bad() { tone(190, 110, .2, 'sawtooth', .07); },
      tick(hi) { tone(hi ? 880 : 520, null, .12, 'square', .07); },
      correct() { tone(660, null, .1, 'triangle', .13); tone(990, null, .18, 'triangle', .13, .08); },
      wrong() { tone(220, 140, .28, 'sawtooth', .07); },
      fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, null, .2, 'triangle', .12, i * .1)); },
      /* ปลดสกิล: กลองใหญ่ + เสียงพุ่ง + อาร์เปจโจ + คอร์ดทอง + ประกายดาว */
      count(n) { /* นับถอยหลัง 10 วินาทีสุดท้าย: 10–4 ติ๊กสั้นชัด, 3–1 สูงและหนักขึ้น, 0 ฆ้องหมดเวลา */
        duck(n === 0 ? 3 : .8);
        if (n === 0) { tone(110, 50, 1.6, 'sine', .55); tone(220, 100, 1.2, 'triangle', .22); noise(1.4, 400, 2200, .16, 0, .5); chord([523, 659, 784], 1.4, .13, .05); sparkles(6, .8, .1); }
        else if (n > 3) { tone(1180, null, .1, 'square', .3); tone(590, null, .13, 'triangle', .22); }
        else { tone(1568, null, .16, 'square', .3); tone(784, null, .2, 'triangle', .24); drum(.4); }
      },
      skill() { duck(2.6);
        drum(.5); noise(.7, 300, 3800, .1, .02, .8); tone(180, 1500, .55, 'sawtooth', .05);
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone(f, null, .16, 'square', .07, .32 + i * .07); tone(f, null, .22, 'triangle', .1, .32 + i * .07); });
        chord([1047, 1319, 1568], .9, .09, .78); drum(.4, .78); sparkles(10, .9, .85); noise(.9, 1500, 4200, .05, .8, .6);
      },
      drum, noise,
      roll(sec) { for (let t = 0; t < sec; t += .065) drum(.05 + .2 * (t / sec) ** 1.4, t); },
      place(rank) { duck(rank === 1 ? 4 : 2.6);
        if (rank === 3) { drum(.4); chord([523, 659, 784], .7, .1, .05); sparkles(5, .5, .1); }
        else if (rank === 2) { drum(.45); [523, 659, 784, 1047].forEach((f, i) => tone(f, null, .18, 'triangle', .12, .05 + i * .09)); chord([659, 784, 1047], .9, .1, .45); sparkles(8, .7, .3); }
        else {
          drum(.6); drum(.5, .12); noise(1, 400, 4500, .09, 0, .7);
          [784, 988, 1175, 1568].forEach((f, i) => { tone(f, null, .2, 'square', .07, .12 + i * .11); tone(f, null, .26, 'triangle', .12, .12 + i * .11); });
          chord([1047, 1319, 1568, 2093], 1.5, .11, .6); drum(.5, .6); sparkles(16, 1.4, .65);
        }
      },
      award() { tone(880, null, .16, 'triangle', .2); tone(1318, null, .4, 'triangle', .2, .1); chord([784, 988], .5, .08, .1); sparkles(6, .45, .15); },
      cheer(delay = 0) { /* เสียงปรบมือ: เสียงตบสั้น ๆ หลายสิบครั้งกระจายแบบสุ่ม + ฉากหลังเสียงฝูงชน */
        noise(1.8, 500, 1500, .07, delay, .3);
        for (let i = 0; i < 220; i++) { const t = delay + .05 + Math.random() * 1.9, f = 900 + Math.random() * 3000; noise(.012 + Math.random() * .016, f, f * .8, .05 + Math.random() * .06, t, .7); }
      },
      sizzle(on) {
        const a = ctx(); if (!a) return;
        if (on && !siz && !muted) {
          const len = a.sampleRate * 1.5, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .015 ? 1 : .3);
          const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
          src.buffer = buf; src.loop = true; f.type = 'bandpass'; f.frequency.value = 3400; f.Q.value = .6; g.gain.value = .04;
          src.connect(f); f.connect(g); g.connect(a.destination); src.start(); siz = { src, g };
        } else if (!on && siz) { const s = siz; siz = null; s.g.gain.setTargetAtTime(0, a.currentTime, .08); s.src.stop(a.currentTime + .5); }
      },
      level(v) { if (siz) siz.g.gain.value = .025 + v * .05; }
    };
  })();

  const W = 180, H = 320;
  const TIERS = [
    { min: .9, name: 'เพอร์เฟกต์', mult: 1, c: '#ffe36b' },
    { min: .65, name: 'ดี', mult: .75, c: '#ffb54a' },
    { min: .4, name: 'พอใช้', mult: .5, c: '#f4c7a0' },
    { min: -1, name: '', mult: .2, c: '#ff5a4a' }
  ];
  const GAMES = {};
  const sprites = {};
  /* สร้างภาพพิกเซลครั้งเดียวแล้วเก็บไว้ */
  function sprite(key, w, h, paint) {
    if (!sprites[key]) { const b = new Buf(w + 2, h + 2, 1); paint(b); sprites[key] = b.outline().canvas(); }
    return sprites[key];
  }

  function create(ui) {
    const cv = ui.canvas; cv._h = H;
    const lo = mk(W, H), L = lo.getContext('2d'), X = cv.getContext('2d');
    const bg = mk(W, H), B = bg.getContext('2d');
    let assistNext = false, assist = false;
    let def = null, st = null, mode = 'idle', time = 0, countT = 0, endT = 0, total = 0, parts = [], pops = [], S = 2, down = false, hint = '';
    /* สอนเล่น: taught = ขั้นตอนที่เคยสอนแล้ว · guide = กำลังสอน (เวลาหยุด) · nudge = มือชี้ค้างจนกว่าจะแตะ */
    const taught = new Set();
    let guide = null, nudge = null, guideT = 0;

    const g = {
      W, H, L, X, sfx: SFX, sprite,
      get playing() { return mode === 'play'; },
      get ending() { return endT > 0; },
      get guiding() { return !!guide; },
      P: (x, y, w, h, c) => P(L, x, y, w, h, c),
      /* วงรีพิกเซล */
      ell(cx, cy, rx, ry, c) {
        for (let y = -Math.round(ry); y <= Math.round(ry); y++) {
          const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + .5)) ** 2)));
          P(L, cx - hw, cy + y, hw * 2, 1, c);
        }
      },
      /* ปุ่มพิกเซลบนแคนวาส */
      box(x, y, w, h, c) {
        P(L, x, y + 2, w, h, '#140c1e'); P(L, x - 1, y - 1, w + 2, h + 2, '#22152e'); P(L, x, y, w, h, c);
        P(L, x, y, w, 2, lite(c, .5)); P(L, x, y + h - 3, w, 3, dark(c, .28));
      },
      img(c, x, y, w, h) { L.drawImage(c, Math.round(x), Math.round(y), w || c.width, h || c.height); },
      txt(str, x, y, size, col = '#fff1dc', sc = 1) {
        X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round';
        X.font = `600 ${Math.max(1, Math.round(size * S * sc))}px Mitr, sans-serif`;
        X.lineWidth = 3 * S; X.strokeStyle = '#140c1e'; X.strokeText(str, x * S, y * S); X.fillStyle = col; X.fillText(str, x * S, y * S);
      },
      ink(str, x, y, size, col = '#2a1420') {
        X.textAlign = 'center'; X.textBaseline = 'middle';
        X.font = `600 ${Math.round(size * S)}px Mitr, sans-serif`; X.fillStyle = col; X.fillText(str, x * S, y * S);
      },
      ring(x, y, rx, ry, col, width = 1.5, a = 1) {
        X.save(); X.globalAlpha = a; X.strokeStyle = col; X.lineWidth = width * S; X.beginPath();
        X.ellipse(x * S, y * S, rx * S, ry * S, 0, 0, 6.2832); X.stroke(); X.restore();
      },
      glow(x, y, r, col, a) { X.save(); X.globalCompositeOperation = 'lighter'; glow(X, S, x, y, r, col, a); X.restore(); },
      pop(text, col, x = 90, y = 120) { pops.push({ x, y, t: 0, text, c: col }); },
      burst(x, y, n, cols, spread = 90) {
        for (let k = 0; k < n; k++) parts.push({ x: x + (Math.random() - .5) * 16, y, vx: (Math.random() - .5) * spread, vy: -30 - Math.random() * 70, l: 0, m: .7, c: cols[k % cols.length], g: 170, z: k % 3 ? 2 : 1 });
      },
      puff(x, y, c = '#d8d0e0') { parts.push({ x, y, vx: (Math.random() - .5) * 5, vy: -16 - Math.random() * 12, l: 0, m: 1 + Math.random() * .6, c, g: 0, z: 2, a: .5 }); },
      done(delay = .6) { if (mode === 'play' && endT <= 0) endT = delay; }
    };

    /* ฉากหลังร้าน: สีกันสาดตามเมนู */
    function paintShop(m) {
      const c = m.color;
      P(B, 0, 0, W, H, '#2a1b3d');
      for (let y = 16, r = 0; y < 300; y += 8, r++) { P(B, 0, y, W, 1, '#33224a'); for (let x = (r % 2) * 8; x < W; x += 16) P(B, x, y, 1, 8, '#33224a'); }
      for (let k = 0; k < W; k++) { const col = Math.floor(k / 10) % 2 ? '#fff1dc' : c; P(B, k, 0, 1, 12, col); P(B, k, 0, 1, 1, lite(col, .4)); P(B, k, 10, 1, 2, dark(col, .22)); }
      for (let sx = 0; sx < W; sx += 10) { const col = (sx / 10) % 2 ? '#fff1dc' : c; P(B, sx, 12, 10, 1, dark(col, .22)); P(B, sx + 1, 13, 8, 1, dark(col, .22)); P(B, sx + 3, 14, 4, 1, dark(col, .3)); }
      P(B, 0, 296, W, 24, '#7a4e32'); for (let k = 1; k < 9; k++) P(B, k * 20, 296, 1, 24, '#64402a'); P(B, 0, 296, W, 2, '#d6a774');
    }

    function load(key) {
      const m = MENUS.find(x => x.key === key);
      def = Object.assign({ menu: m }, GAMES[key]);
      paintShop(m); idle();
    }
    function idle() { mode = 'idle'; SFX.sizzle(false); st = def.enter(g); parts = []; pops = []; guide = nudge = null; time = def.menu.time; endT = 0; down = false; cv.style.touchAction = 'auto'; }

    function update(dt) {
      if (!def) return;
      if (mode === 'count') {
        const before = Math.ceil(countT); countT -= dt;
        if (countT <= 0) { mode = 'play'; ui.onPhase('play'); SFX.tick(true); if (def.sizzles) SFX.sizzle(true); }
        else if (Math.ceil(countT) !== before) { SFX.tick(false); ui.onCount(Math.ceil(countT)); }
      }
      if (mode === 'play' && !guide && endT <= 0 && def.guide) {
        const gd = def.guide(st);
        if (gd && !taught.has(gd.id)) { guide = gd; guideT = 0; nudge = null; down = false; if (def.up) def.up(g, st, 90, 160); g.sfx.sizzle(false); hint = 'ดูวิธีเล่นก่อน เวลายังไม่เดิน'; ui.onHint(hint); ui.onTime(time / def.menu.time, time); }
      }
      if (guide) guideT += dt;
      if (mode === 'play' && !guide) {
        if (endT > 0) { endT -= dt; if (endT <= 0) finish(); }
        else { time -= dt; if (time <= 0) { time = 0; finish(); } }
      }
      if (mode === 'play' && !guide) {
        def.update(g, st, dt);
        const h = def.hint(st); if (h !== hint) { hint = h; ui.onHint(h); }
        ui.onTime(time / def.menu.time, time);
      }
      for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.l += dt; if (p.l > p.m) { parts.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > .9) pops.splice(i, 1); }
    }

    function finish() {
      mode = 'result'; endT = 0; down = false; SFX.sizzle(false); cv.style.touchAction = 'auto';
      const r = Math.max(0, Math.min(1, def.score(st) + (assist ? .15 : 0)));
      const tier = Object.assign({}, TIERS.find(t => r >= t.min));
      if (!tier.name) tier.name = def.fail;
      const pts = Math.round(def.menu.pts * tier.mult);
      total += pts;
      SFX.fanfare();
      guide = nudge = null;
      ui.onResult({ assist, key: def.key, name: def.menu.name, tier, pts, total, score: r, sec: def.menu.time - time, stats: def.stats(st) });
    }

    function draw(t) {
      if (!def) return;
      S = fit(cv, W);
      L.imageSmoothingEnabled = false;
      L.drawImage(bg, 0, 0);
      if (mode !== 'idle' || def.key === 'moo') def.draw(g, st, t, mode);
      parts.forEach(p => { L.globalAlpha = Math.max(0, (p.a || 1) * (1 - p.l / p.m)); P(L, p.x, p.y, p.z, p.z, p.c); });
      L.globalAlpha = 1;
      X.imageSmoothingEnabled = false; X.globalCompositeOperation = 'source-over';
      X.drawImage(lo, 0, 0, cv.width, cv.height);
      g.glow(90, 44, 90, '#ffcf7a', .14);
      if (mode === 'play' || mode === 'count') def.over(g, st, t, mode);
      pops.forEach(p => {
        const k = p.t / .9, sc = k < .15 ? .6 + k / .15 * .5 : 1.1 - Math.min(.1, k - .15);
        X.globalAlpha = k > .7 ? 1 - (k - .7) / .3 : 1;
        g.txt(p.text, p.x, p.y - k * 14, 15, p.c, sc);
      });
      X.globalAlpha = 1;
      if (guide) drawGuide(guide, guideT, true); else if (nudge && nudge.nudge !== false && mode === 'play' && endT <= 0 && (!nudge.when || nudge.when(st))) drawGuide(nudge, t, false);
    }

    /* มือชี้ + ลูกศร */
    function arrow(x0, y0, x1, y1, col = '#ffe36b') {
      const a = Math.atan2(y1 - y0, x1 - x0);
      X.save(); X.lineCap = 'round'; X.lineJoin = 'round';
      const path = () => { X.beginPath(); X.moveTo(x0 * S, y0 * S); X.lineTo(x1 * S, y1 * S); X.moveTo((x1 - 8 * Math.cos(a - .6)) * S, (y1 - 8 * Math.sin(a - .6)) * S); X.lineTo(x1 * S, y1 * S); X.lineTo((x1 - 8 * Math.cos(a + .6)) * S, (y1 - 8 * Math.sin(a + .6)) * S); };
      path(); X.strokeStyle = '#140c1e'; X.lineWidth = 5.5 * S; X.stroke();
      path(); X.strokeStyle = col; X.lineWidth = 2.6 * S; X.stroke(); X.restore();
    }
    function hand(x, y) {
      const c = sprite('hand', 17, 21, b => { const k = '#ffdcc0', d = '#e8b08a'; b.rect(5, 0, 4, 11, k).rect(8, 0, 1, 11, d).rect(5, 9, 11, 8, k).rect(2, 10, 3, 5, k).rect(1, 11, 1, 3, k).rect(9, 9, 1, 3, d).rect(12, 10, 1, 3, d).rect(6, 17, 9, 2, d).rect(5, 19, 11, 2, '#e5584f'); });
      X.imageSmoothingEnabled = false; X.drawImage(c, (x - 7) * S, (y - 1) * S, c.width * S, c.height * S);
    }
    function drawGuide(gd, t, full) {
      if (full) { X.fillStyle = 'rgba(10,6,22,.5)'; X.fillRect(0, 0, cv.width, cv.height); }
      const k = (t % 1.4) / 1.4;
      if (full && gd.demo) gd.demo(g, t);
      let x = gd.x, y = gd.y;
      if (gd.type === 'tap') {
        const press = k > .55 && k < .75;
        if (press) g.ring(x, y, 8 + (k - .55) * 70, 8 + (k - .55) * 70, '#ffe36b', 2, 1 - (k - .55) * 4);
        arrow(x, y - 40 + Math.sin(t * 6) * 3, x, y - 12 + Math.sin(t * 6) * 3);
        hand(x, y + (press ? 0 : 7));
      } else if (gd.type === 'hold') {
        const h = Math.min(1, k / .7);
        g.ring(x, y, 22 - h * 12, 22 - h * 12, '#ffe36b', 2.4);
        arrow(x, y - 44, x, y - 26);
        hand(x, y + (k < .7 ? 0 : 9));
      } else if (gd.type === 'drag') {
        const m = x + Math.sin(t * 2.4) * gd.r;
        arrow(x - 6, y - 8, x - gd.r - 6, y - 8); arrow(x + 6, y - 8, x + gd.r + 6, y - 8);
        hand(m, y);
      } else if (gd.type === 'circle') {
        const a = t * 4, rx = gd.r, ry = gd.r * .45;
        for (let i = 0; i < 3; i++) { const b0 = i * 2.094 + .2; arrow(x + rx * Math.cos(b0), y + ry * Math.sin(b0), x + rx * Math.cos(b0 + .75), y + ry * Math.sin(b0 + .75)); }
        hand(x + rx * Math.cos(a), y + ry * Math.sin(a));
      } else if (gd.type === 'swipe') {
        arrow(x, y, gd.x2, gd.y2);
        const m = Math.min(1, k / .7);
        hand(x + (gd.x2 - x) * m, y + (gd.y2 - y) * m);
      } else if (gd.type === 'path') {
        const n = gd.path.length, i = Math.floor((t * 14) % n);
        arrow(...gd.path[0], ...gd.path[6]);
        hand(...gd.path[i]);
      }
      if (!full) return;
      const h = 14 + gd.text.length * 13, top = gd.top || 52;
      X.fillStyle = '#140c1e'; X.fillRect(6 * S, (top - 2) * S, 168 * S, (h + 4) * S);
      X.fillStyle = '#fff1dc'; X.fillRect(8 * S, top * S, 164 * S, h * S);
      gd.text.forEach((s, i) => g.ink(s, 90, top + 14 + i * 13, i ? 8.5 : 10, i ? '#2a1420' : '#b8342a'));
      if (t > .6) { X.fillStyle = '#140c1e'; X.fillRect(34 * S, 293 * S, 112 * S, 23 * S); X.fillStyle = Math.sin(t * 6) > 0 ? '#ffc857' : '#ffd97f'; X.fillRect(36 * S, 295 * S, 108 * S, 19 * S); g.ink('เข้าใจแล้ว แตะเลย', 90, 305, 9); }
    }

    /* สัมผัส: แปลงเป็นพิกัด 180×320 */
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    const live = () => mode === 'play' && endT <= 0;
    cv.addEventListener('pointerdown', e => {
      if (!live()) return;
      if (guide) { if (guideT > .6) { taught.add(guide.id); nudge = guide; guide = null; hint = ''; SFX.tick(true); if (def.sizzles) SFX.sizzle(true); } return; }
      nudge = null;
      down = true; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* เหตุการณ์จำลองจับไม่ได้ */ }
      if (def.down) def.down(g, st, ...at(e));
    });
    cv.addEventListener('pointermove', e => { if (live() && down && def.move) def.move(g, st, ...at(e)); });
    const release = e => { if (!down) return; down = false; if (live() && def.up) def.up(g, st, ...at(e)); };
    cv.addEventListener('pointerup', release);
    cv.addEventListener('pointercancel', release);

    return {
      load, update, draw, idle, taught,
      get guiding() { return !!guide; },
      get hasTaught() { return [...taught].some(id => id.startsWith(def.key)); },
      forget() { [...taught].forEach(id => { if (id.startsWith(def.key)) taught.delete(id); }); },
      get mode() { return mode; },
      get total() { return total; },
      get state() { return st; },
      get key() { return def && def.menu.key; },
      setAssist(b) { assistNext = !!b; },
      addTotal(n) { total += n; return total; },
      start() { SFX.unlock(); idle(); assist = assistNext; assistNext = false; if (assist) time = def.menu.time * 1.3; mode = 'count'; countT = 3; hint = ''; cv.style.touchAction = 'none'; ui.onHint(def.hint(st)); hint = def.hint(st); ui.onCount(3); SFX.tick(false); },
      snapshot: () => ({ total, taught: [...taught] }),
      restore(d) { if (!d) return; if (typeof d.total === 'number') total = d.total; (d.taught || []).forEach(x => taught.add(x)); }
    };
  }

  window.SFX = SFX;
  window.Kitchen = { create, GAMES, TIERS };
})();
