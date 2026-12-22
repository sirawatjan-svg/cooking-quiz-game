/* ครัวน้อยนักปราชญ์ — มินิเกม 7 ร้าน ความยากตามดาว ทำทีละอย่างเสมอ */
(function () {
  'use strict';
  const { mix, dark, lite, icon } = PX;
  const G = Kitchen.GAMES;
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const inside = (x, y, bx, by, bw, bh) => x >= bx - 3 && x <= bx + bw + 3 && y >= by - 3 && y <= by + bh + 3;
  const avg = (a, n) => a.reduce((s, v) => s + v, 0) / n;

  /* ลูกศรเสริมในหน้าสอนเล่น */
  const arrowUp = (g, x, y) => { g.txt('▲', x, y + Math.sin(performance.now() / 120) * 3, 14, '#ffe36b'); g.txt('บิลอยู่ข้างบน', x + 46, y + 2, 9, '#ffe36b'); };
  const arrowSide = (g, x, y) => { g.txt(x > 90 ? 'ดูแถบนี้ ▶' : '▼ กดตรงนี้', x > 90 ? x - 10 : x + 46, y + Math.sin(performance.now() / 120) * 2, 9, '#ffe36b'); };

  /* ---------- วัตถุดิบ 18×18 ---------- */
  const ING = {
    chili: ['พริกกระเทียม', b => { b.ell(7, 12, 3.4, 4.4, '#f4eee0').ell(7, 9, 1.4, 2, '#f4eee0').dots([6, 12, 6, 13, 8, 13], '#d8cdb8'); b.ell(12, 6, 2.2, 3, '#e02a30').ell(13, 10, 2, 3, '#e02a30').ell(14, 14, 1.3, 2, '#c01c24').dots([11, 2, 12, 3, 12, 2], '#3f9b3a').dots([11, 5, 11, 6], '#ff7a7a'); }],
    pork: ['หมูสับ', b => { b.ell(9, 12, 8, 4.6, '#c8d2dc').ell(9, 10, 6.6, 4.4, '#e8928a').dots([5, 9, 8, 7, 11, 9, 7, 11, 12, 11, 9, 9, 13, 9], '#c8645e').dots([6, 8, 10, 8, 8, 10, 12, 8], '#ffc4b8'); }],
    basil: ['ใบกะเพรา', b => { b.line(9, 17, 9, 8, '#4c7a2a').ell(5.5, 9, 4, 2.6, '#3f9b3a').ell(13, 7, 4, 2.6, '#57b84a').ell(9, 4, 2.6, 3.4, '#4aa840').dots([4, 9, 5, 9, 12, 7, 13, 7, 9, 3, 9, 4], '#a6e48a'); }],
    galangal: ['ข่า', b => { b.ell(8, 11, 7, 4, '#e8c9a0').ell(13, 7, 3, 3.4, '#e8c9a0').dots([4, 9, 4, 10, 4, 11, 8, 8, 8, 9, 8, 10, 8, 11, 8, 12, 12, 9, 12, 10], '#b8708a').dots([14, 4, 15, 3], '#e06a8a'); }],
    lemongrass: ['ตะไคร้', b => { [0, 3, 6].forEach(d => { b.line(1 + d, 16, 11 + d, 2, '#cfe39a').line(2 + d, 16, 12 + d, 2, '#a9c86a'); }); b.line(2, 15, 9, 15, '#f4f0d8').line(3, 14, 10, 14, '#f4f0d8'); }],
    kaffir: ['ใบมะกรูด', b => { b.ell(9, 6, 4.2, 4.6, '#2f8a35').ell(9, 13, 4.2, 4.2, '#2f8a35').line(9, 2, 9, 17, '#8ad06a').dots([7, 5, 7, 12], '#57b84a'); }],
    shrimp: ['กุ้ง', b => { b.ell(9, 9, 7, 6.6, '#ff8a5c').ell(10, 11, 3.6, 3.2, null).dots([4, 8, 7, 5, 11, 4, 14, 6, 15, 10], '#ffd3bd').ell(13, 14, 2.4, 2, '#e8572f').dots([3, 12, 2, 14, 4, 14], '#e8572f').set(6, 7, '#2a1a30'); }],
    mushroom: ['เห็ด', b => { b.ell(9, 7, 7.4, 5, '#d9b88a', (x, y) => y <= 8).rect(7, 9, 5, 7, '#f4e6d0').rect(10, 9, 2, 7, '#dcc9aa').dots([5, 5, 6, 4, 11, 4], '#f4dfc0'); }],
    lime: ['มะนาว', b => { b.ell(9, 10, 7, 6.6, '#8bc34a').ell(7, 8, 3, 2.4, '#c6e86b').dots([6, 7, 7, 7], '#f4ffd0').dots([12, 13, 13, 11, 10, 14], '#5e9a2a').set(9, 3, '#4c7a2a'); }],
    fishsauce: ['น้ำปลา', b => { b.rect(7, 1, 5, 3, '#e5484f').rect(8, 4, 3, 3, '#8a4a1e').ell(9, 9, 5, 3, '#a85a22').rect(4, 9, 11, 9, '#a85a22').rect(5, 11, 9, 5, '#ffd23a').rect(6, 13, 7, 1, '#b8342a').rect(5, 8, 1, 9, '#d8894a'); }]
  };
  const ing = (g, k) => g.sprite('ing_' + k, 18, 18, ING[k][1]);

  /* ================= ★ หมูปิง: แตะพลิกตามจังหวะ ================= */
  const RAMP = [[0, '#f2a5a0'], [.4, '#e58f6a'], [.7, '#c06a30'], [1, '#9e4b1f'], [1.18, '#5e2c16'], [1.36, '#2a1612']];
  function meat(v) {
    v = Math.max(0, Math.min(1.35, Math.round(v * 20) / 20));
    for (let i = 0; i < RAMP.length - 1; i++) if (v <= RAMP[i + 1][0]) return mix(RAMP[i][1], RAMP[i + 1][1], (v - RAMP[i][0]) / (RAMP[i + 1][0] - RAMP[i][0]));
    return RAMP[RAMP.length - 1][1];
  }
  const P0 = .72, P1 = 1.0, G0 = .55, G1 = 1.12, MAX = 1.35, CY = 214;
  const fresh = s => Object.assign(s, { side: 0, cur: 0, up: 0, pend: 0, flip: 0, fy: 1, swapped: true, phase: 'cook', ox: 0, t: 0, lv: 0 });
  const mooReady = s => s.phase === 'cook' && s.flip <= 0 && s.cur < 2 && s.lv >= P0 && s.lv <= P1;
  function mooFlip(g, s, burnt) {
    const v = s.lv;
    const q = burnt ? [0, 'ไหม้!', '#ff5a4a'] : v >= P0 && v <= P1 ? [1, 'เพอร์เฟกต์!', '#ffe36b'] : v >= G0 && v <= G1 ? [.7, 'ดี!', '#ffb54a'] : v < G0 ? [.3, 'ยังดิบ', '#f4a3a0'] : [.4, 'เกือบไหม้', '#e0703a'];
    s.grades.push(q[0]); s.pend = v; s.swapped = false; s.cur++; s.flip = .26; s.lv = 0;
    g.pop(q[1], q[2], 90, 130);
    if (q[0] === 1) { g.burst(90, CY, 24, ['#ffe36b', '#ffffff'], 130); g.sfx.perfect(); } else if (q[0] === .7) g.sfx.good(); else g.sfx.bad();
    g.sfx.flip();
  }
  function skewer(g, cy, ox, f, up, dn, rx, ry0, xs) {
    const cU = meat(up), cD = meat(dn);
    g.P(2 + ox, cy - 1, 176, 2, '#dcb56a'); g.P(2 + ox, cy + 1, 176, 1, '#a07a3e'); g.P(2 + ox, cy - 2, 10, 5, '#c89a50');
    xs.forEach(mx => {
      const cx = mx + ox, ry = Math.max(1, Math.round(ry0 * f));
      g.ell(cx, cy, rx + 1, ry + 1, '#22152e');
      for (let yy = -ry; yy <= ry; yy++) {
        const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy / (ry + .5)) ** 2)));
        g.P(cx - hw, cy + yy, hw * 2, 1, yy >= ry - 2 ? cD : yy <= -ry + 1 ? lite(cU, .16) : cU);
      }
      if (up > .45 && f > .6) [-7, 0, 7].forEach(k => { for (let d = 0; d < ry * 2 - 5; d++) g.P(cx + k + 2 - Math.round(d / 4), cy - ry + 3 + d, 2, 1, dark(cU, .38)); });
      if (up > .55 && up < 1.2 && f > .6) { g.P(cx - 9, cy - ry + 3, 5, 2, '#ffe0b0'); g.P(cx - 11, cy - ry + 6, 2, 2, '#ffe0b0'); }
    });
  }
  G.moo = {
    key: 'moo', sizzles: true, fail: 'ไหม้',
    intro: ['ย่าง<b>ทีละไม้</b> ให้ครบ 2 ไม้', 'พอขึ้นคำว่า <b>พลิกเลย!</b> ให้แตะหน้าจอ', 'แต่ละไม้มี 2 ด้าน', 'ปล่อยนานเกินจะไหม้'],
    enter: () => fresh({ grades: [], done: [] }),
    hint: () => 'แตะตรงไหนก็ได้เพื่อพลิก',
    guide: () => ({ id: 'moo', when: s => s.phase === 'cook' && s.flip <= 0 && s.lv >= .72, type: 'tap', x: 90, y: 226, text: ['รอเข็มถึงแถบสีเหลือง', 'แล้วแตะหน้าจอเพื่อพลิก'], demo(g, t) {
      const k = (t % 1.4) / 1.4, v = Math.min(.86, k / .55 * .86);
      g.ink(v >= .72 ? 'ตอนนี้แหละ!' : 'รอก่อน...', 90, 120, 11, '#ffe36b');
      const X = g.X, S = g.X.canvas.width / 180, r = (x, w, c) => { X.fillStyle = c; X.fillRect(x * S, 166 * S, w * S, 10 * S); };
      r(18, 59, '#4a3d5e'); r(77, 18, '#c98a2e'); r(95, 30, '#ffe36b'); r(125, 13, '#c98a2e'); r(138, 24, '#b8342a');
      r(17 + v / 1.35 * 144, 3, '#ffffff');
    } }),
    update(g, s, dt) {
      if (s.flip > 0) {
        s.flip -= dt; const k = 1 - Math.max(0, s.flip) / .26; s.fy = Math.abs(Math.cos(k * Math.PI));
        if (k >= .5 && !s.swapped) { s.swapped = true; s.up = s.pend; }
        if (s.flip <= 0) { s.fy = 1; if (s.cur >= 2) { s.phase = 'leave'; s.t = 0; } }
      } else if (s.phase === 'cook' && s.cur < 2 && !g.ending) {
        const was = mooReady(s); s.lv += .5 * dt;
        if (!was && mooReady(s)) g.sfx.tick(true);
        if (s.lv >= MAX) mooFlip(g, s, true);
        if (Math.random() < dt * (3 + s.lv * 16)) g.puff(26 + Math.random() * 128, CY - 10, s.lv > G1 ? '#3a3040' : '#d8d0e0');
        g.sfx.level(Math.min(1, s.lv));
      } else if (s.phase === 'leave') {
        s.t += dt; s.ox = (s.t / .3) ** 2 * 190;
        if (s.t >= .3) {
          s.done.push((s.grades[s.grades.length - 1] + s.grades[s.grades.length - 2]) / 2);
          if (s.done.length >= 2) { s.phase = 'empty'; g.done(.4); } else { fresh(s); s.phase = 'enter'; s.ox = -190; }
        }
      } else if (s.phase === 'enter') {
        s.t += dt; const k = Math.min(1, s.t / .25); s.ox = -190 * (1 - k) ** 2; if (k >= 1) { s.phase = 'cook'; s.ox = 0; }
      }
    },
    down(g, s) { if (s.phase === 'cook' && s.flip <= 0 && s.cur < 2 && s.lv > .15) mooFlip(g, s, false); },
    draw(g, s, t, mode) {
      g.P(10, 92, 160, 3, '#6b4a3a');
      for (let k = 0; k < 9; k++) { const c = ['#e8b04a', '#d9473f', '#7cc86a', '#f2f2e8', '#c86aa0', '#5ab0e0'][k % 6]; g.P(14 + k * 17, 80, 8, 12, c); g.P(14 + k * 17, 78, 8, 2, '#cfc6b8'); }
      g.P(4, 124, 172, 166, '#2c2c38'); g.P(4, 124, 172, 2, '#6a6a7a'); g.P(10, 132, 160, 150, '#1c1214');
      const hot = mode === 'play';
      for (let k = 0; k < 120; k++) { const x = 11 + (k * 67) % 156, y = 134 + (k * 41) % 146, n = Math.sin(t * (3 + k % 4) + k) + (hot ? .5 : 0); if (n > -.2) g.P(x, y, 2, 1, n > 1.1 ? '#ffd25a' : n > .5 ? '#ff7a2a' : '#a8301c'); }
      for (let y = 140; y < 282; y += 12) g.P(10, y, 160, 1, '#4e4e60');
      if (mode !== 'result' && s.done.length < 1) skewer(g, 262, 0, 1, 0, 0, 7, 4, [63, 81, 99, 117]);
      if (s.phase !== 'empty') skewer(g, CY, Math.round(s.ox), s.fy, s.up, s.cur < 2 ? s.lv : s.up, 15, 13, [39, 73, 107, 141]);
      if (hot && s.phase === 'cook') {
        const x0 = 18, w = 144, z = (a, b, c) => g.P(x0 + Math.round(a / MAX * w), 166, Math.round(b / MAX * w) - Math.round(a / MAX * w), 10, c);
        g.P(x0 - 3, 163, w + 6, 16, '#140c1e'); z(0, G0, '#4a3d5e'); z(G0, G1, '#c98a2e'); z(P0, P1, '#ffe36b'); z(G1, MAX, '#b8342a');
        const p = x0 + Math.round(Math.min(MAX, s.lv) / MAX * w); g.P(p - 1, 161, 3, 20, '#ffffff'); g.P(p - 3, 158, 7, 3, '#ffffff');
      }
      s.done.forEach((q, k) => { const x = 74 + k * 24, c = meat(q > .85 ? .87 : q > .5 ? .65 : q > .2 ? 1.15 : 1.35); g.P(x + 3, 294, 2, 22, '#dcb56a'); for (let j = 0; j < 3; j++) g.P(x, 298 + j * 5, 8, 4, c); });
    },
    over(g, s, t, mode) {
      g.glow(90, CY + 18, 96, '#ff5a1f', .2);
      if (mode !== 'play') return;
      g.txt(`ไม้ที่ ${Math.min(2, s.done.length + 1)}/2 · ด้านที่ ${Math.min(2, s.cur + 1)}/2`, 90, 146, 10);
      if (mooReady(s)) { g.glow(90, CY + 34, 70, '#ffd24a', .22); g.txt('พลิกเลย!', 90, 246, 22, '#ffe36b', 1 + .06 * Math.sin(t * 16)); }
      else g.txt('รอเข็มถึงแถบเหลือง', 90, 244, 10, '#c3b8da');
    },
    score: s => s.grades.reduce((a, v) => a + v, 0) / 4,
    stats: s => [['ไม้ที่ย่างเสร็จ', s.done.length + ' / 2'], ['ด้านที่เพอร์เฟกต์', s.grades.filter(v => v === 1).length + ' / 4']]
  };

  /* ================= ★★ เบอร์เกอร์: เลื่อนจานรับตามบิล ================= */
  const LAYER = {
    bunB: ['ขนมปังล่าง', b => { b.rect(2, 1, 40, 5, '#e39a48').rect(4, 6, 36, 2, '#c97a32').rect(3, 1, 38, 1, '#f5be72'); }],
    patty: ['เนื้อ', b => { b.rect(2, 2, 40, 6, '#6e3c22').rect(4, 1, 36, 1, '#8a5132').dots([6, 4, 12, 6, 19, 3, 27, 5, 33, 4, 37, 6], '#4a2414'); }],
    cheese: ['ชีส', b => { b.rect(3, 1, 38, 3, '#ffcc3d').rect(8, 4, 4, 4, '#ffcc3d').rect(28, 4, 5, 3, '#ffcc3d').rect(3, 1, 38, 1, '#ffe58a'); }],
    lettuce: ['ผัก', b => { for (let x = 1; x < 43; x++) { const d = x % 6 < 3 ? 0 : 2; b.rect(x, 1 + d, 1, 4, x % 4 ? '#6cc24a' : '#4c9e36').set(x, 1 + d, '#a6e48a'); } }],
    tomato: ['มะเขือเทศ', b => { b.rect(4, 2, 36, 5, '#e24a3b').rect(6, 1, 32, 1, '#ff7a6a').dots([12, 4, 13, 4, 22, 5, 23, 5, 31, 3, 32, 3], '#ffd0a0'); }],
    bunT: ['ขนมปังบน', b => { b.ell(22, 11, 21, 10, '#e8a050', (x, y) => y <= 9).ell(17, 6, 10, 3.4, '#f5be72').dots([10, 6, 18, 3, 27, 4, 33, 7, 22, 8, 14, 9], '#fff3d2'); }]
  };
  const layer = (g, k) => g.sprite('lay_' + k, 44, k === 'bunT' ? 11 : 9, LAYER[k][1]);
  G.burger = {
    key: 'burger', fail: 'เละ',
    intro: ['ดู<b>บิล</b>ด้านบน', 'ลากนิ้วเลื่อนจาน รับของ<b>ตามลำดับ</b>ในบิล', 'ของที่ไม่ใช่ชิ้นถัดไป ให้หลบ', 'ครบ 5 ชิ้นก็เสร็จ'],
    enter: () => ({ want: shuffle(['patty', 'cheese', 'lettuce', 'tomato']).concat('bunT'), i: 0, x: 90, item: null, wait: .2, wrong: 0, skipped: 0 }),
    hint: () => 'ลากนิ้วซ้ายขวาเพื่อเลื่อนจาน',
    guide: () => ({ id: 'burger', top: 150, type: 'drag', x: 90, y: 270, r: 55, text: ['ลากนิ้วเลื่อนจาน', 'รับของตามเลข 1 → 5 ในบิล', 'ของชิ้นอื่นให้หลบ'], demo(g) { arrowUp(g, 40, 124); } }),
    update(g, s, dt) {
      if (g.ending) return;
      if (!s.item) {
        s.wait -= dt; if (s.wait > 0) return;
        const good = s.skipped >= 1 || Math.random() < .6, want = s.want[s.i];
        const type = good ? want : shuffle(['patty', 'cheese', 'lettuce', 'tomato', 'bunT'].filter(k => k !== want))[0];
        s.skipped = good ? 0 : s.skipped + 1;
        /* ของที่ต้องรับตกห่างจานเสมอ ของผิดมักตกใส่จาน — วางจานนิ่งแล้วไม่ได้แต้ม */
        const left = Math.max(0, s.x - 71), right = Math.max(0, 109 - s.x), r = Math.random() * (left + right);
        const away = r < left ? 26 + r : s.x + 45 + (r - left);
        const x = good ? away : Math.random() < .65 ? Math.min(154, Math.max(26, s.x)) : 26 + Math.random() * 128;
        s.item = { type, x, y: 100, passed: false }; g.sfx.flip();
        return;
      }
      const it = s.item, top = 266 - s.i * 7;
      it.y += (145 + s.i * 14) * dt;
      if (!it.passed && it.y >= top) {
        if (Math.abs(it.x - s.x) < 23) {
          if (it.type === s.want[s.i]) { s.i++; g.burst(s.x, top, 10, ['#ffe36b', '#ffffff']); g.sfx.pop(); g.pop('ใช่เลย!', '#ffe36b', 90, 150); if (s.i >= 5) g.done(.8); }
          else { s.wrong++; g.sfx.bad(); g.pop('ผิดชิ้น', '#ff5a4a', 90, 150); g.burst(it.x, top, 6, ['#8a7a9a']); }
          s.item = null; s.wait = .15;
        } else it.passed = true;
      }
      if (s.item && it.y > 305) { s.item = null; s.wait = .1; }
    },
    down(g, s, x) { s.x = clamp(x, 26, 154); },
    move(g, s, x) { s.x = clamp(x, 26, 154); },
    draw(g, s) {
      g.P(6, 52, 168, 40, '#fff1dc'); g.P(6, 52, 168, 2, '#d8c8b0'); for (let x = 8; x < 174; x += 6) g.P(x, 92, 3, 2, '#fff1dc');
      s.want.forEach((k, i) => {
        const x = 9 + i * 33;
        if (i === s.i) { g.P(x - 1, 55, 32, 26, '#ffc857'); g.P(x, 56, 30, 24, '#ffe9a8'); }
        g.img(layer(g, k), x + 1, 62, 28, k === 'bunT' ? 10 : 8);
        if (i < s.i) { g.P(x + 11, 72, 2, 2, '#2f8a35'); g.P(x + 13, 74, 2, 2, '#2f8a35'); g.P(x + 15, 72, 2, 2, '#2f8a35'); g.P(x + 17, 70, 2, 2, '#2f8a35'); }
      });
      const px = Math.round(s.x);
      g.ell(px, 280, 32, 5, '#c8d2dc'); g.ell(px, 278, 30, 4, '#eef3f7');
      g.img(layer(g, 'bunB'), px - 23, 268);
      for (let i = 0; i < s.i; i++) g.img(layer(g, s.want[i]), px - 23, 260 - i * 7 - (s.want[i] === 'bunT' ? 2 : 0));
      if (s.item) g.img(layer(g, s.item.type), s.item.x - 23, s.item.y);
    },
    over(g, s) {
      s.want.forEach((k, i) => g.ink(String(i + 1), 24 + i * 33, 86, 7, i === s.i ? '#b8342a' : '#6a5a80'));
      if (g.playing && s.i < 5) g.txt('รับ: ' + LAYER[s.want[s.i]][0], 90, 104, 11, '#ffe36b');
    },
    score: s => (s.i / 5) * Math.max(0, 1 - .2 * s.wrong),
    stats: s => [['ชั้นที่ได้', s.i + ' / 5'], ['รับผิดชิ้น', s.wrong]]
  };

  /* ================= ★★ กะเพรา: ใส่ของ แล้วหมุนนิ้วผัด ================= */
  const WX = 90, WY = 176;
  /* รอบการหมุนต่อวินาที วัดจากเส้นทางนิ้วใน 0.5 วินาทีล่าสุด: หาจุดกลางของเส้นทาง แล้วรวมมุมที่หมุนไป (มีทิศ) ถูไปมาเป็นเส้นตรงไม่นับ */
  function stirRaw(s) {
    const tr = s.trail; while (tr.length && s.t - tr[0].t > .5) tr.shift();
    if (tr.length < 6) return 0;
    let cx = 0, cy = 0; tr.forEach(p => { cx += p.x; cy += p.y; }); cx /= tr.length; cy /= tr.length;
    let rad = 0, sxx = 0, syy = 0, sxy = 0; tr.forEach(p => { const dx = p.x - cx, dy = p.y - cy; rad += Math.hypot(dx, dy); sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }); rad /= tr.length;
    const tt = sxx + syy, disc = Math.sqrt(Math.max(0, tt * tt / 4 - (sxx * syy - sxy * sxy))), l1 = tt / 2 + disc, l2 = tt / 2 - disc;
    if (rad < 2.2 || Math.sqrt(Math.max(0, l2) / Math.max(1e-6, l1)) < .28) return 0;
    let sum = 0, prev = Math.atan2(tr[0].y - cy, tr[0].x - cx);
    for (let i = 1; i < tr.length; i++) { const a = Math.atan2(tr[i].y - cy, tr[i].x - cx); let d = a - prev; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; sum += d; prev = a; }
    return Math.abs(sum) / 6.2832 / Math.max(.2, tr[tr.length - 1].t - tr[0].t);
  }
  G.kaprao = {
    key: 'kaprao', sizzles: true, fail: 'ไหม้',
    intro: ['ใส่ของตามลำดับ: <b>พริกกระเทียม → หมูสับ → ใบกะเพรา</b>', 'แล้ว<b>หมุนนิ้วเป็นวงกลม</b>เพื่อผัด', 'หมุนให้เข็มความเร็วอยู่ในแถบเหลือง', 'หมุนแรงไป ของจะกระเด็น'],
    enter: () => ({ i: 0, miss: 0, btn: shuffle(['chili', 'pork', 'basil']), fly: [], ang: null, turn: 0, trail: [], t: 0, spd: 0, rot: 0, prog: 0, spill: 0, warn: 0, tm: 0, zl: 1.4, zh: 2.6 }),
    hint: s => s.i < 3 ? 'แตะวัตถุดิบตามลำดับ' : 'หมุนนิ้วเป็นวงกลม ตรงไหนก็ได้',
    guide(s) {
      if (s.i < 3) return { id: 'kaprao1', top: 96, type: 'tap', x: 34 + s.btn.indexOf('chili') * 56, y: 262, text: ['ใส่ของตามเลข 1 → 2 → 3', 'เริ่มจากพริกกระเทียม'] };
      return { id: 'kaprao2', type: 'circle', x: WX, y: WY, r: 44, text: ['หมุนนิ้วเป็นวงกลม ตรงไหนของจอก็ได้ สบาย ๆ', 'ราววินาทีละ 2 รอบ ให้ขีดขาวอยู่ในแถบเหลือง', 'แถบเหลืองเลื่อนได้ ปรับความเร็วตาม', 'ช้าไปไม่สุก เร็วไปกระเด็น'] };
    },
    update(g, s, dt) {
      s.fly.forEach(f => { f.t = Math.min(1, f.t + dt * 3); });
      if (s.i < 3 || g.ending) return;
      s.tm += dt; s.t += dt; const zc = 2.0 + .2 * Math.sin(s.tm * .9); s.zl = zc - .6; s.zh = zc + .6;
      s.spd += (stirRaw(s) - s.spd) * Math.min(1, dt * 6); /* วัดรอบจากเส้นทางนิ้วเอง ไม่ผูกกับตำแหน่งกระทะ */
      s.rot += s.spd * dt * 5; s.warn -= dt;
      if (s.spd >= s.zl && s.spd <= s.zh) { s.prog = Math.min(1, s.prog + dt / 4.5); if (Math.random() < dt * 14) g.puff(60 + Math.random() * 60, WY - 6, '#ece8f4'); if (s.prog >= 1) { g.pop('หอมฟุ้ง!', '#ffe36b', 90, 140); g.burst(WX, WY, 24, ['#ffb02a', '#ffe36b'], 120); g.done(.8); } }
      else { s.prog = Math.max(0, s.prog - dt * .2); }
      if (s.spd > 3.8 && s.prog < 1) { s.spill += dt; if (Math.random() < dt * 20) g.burst(WX + (Math.random() - .5) * 90, WY - 8, 2, ['#9a5a34', '#3f9b3a'], 160); if (s.warn <= 0) { s.warn = .8; g.sfx.bad(); g.pop('แรงไป!', '#ff5a4a', 90, 140); } }
      g.sfx.level(Math.min(1, s.spd / 2));
    },
    down(g, s, x, y) {
      if (s.i >= 3) { s.trail = [{ x, y, t: s.t }]; return; }
      s.btn.forEach((k, n) => {
        const bx = 10 + n * 56;
        if (!inside(x, y, bx, 244, 48, 44) || s.fly.some(f => f.k === k)) return;
        if (k === ['chili', 'pork', 'basil'][s.i]) { s.fly.push({ k, x: bx + 15, t: 0 }); s.i++; g.sfx.drop(); g.burst(WX, WY - 6, 8, ['#ffffff', '#ffe36b']); }
        else { s.miss++; g.sfx.bad(); g.pop('ยังไม่ใช่', '#ff5a4a', 90, 140); }
      });
    },
    move(g, s, x, y) {
      if (s.i < 3) return;
      const l = s.trail[s.trail.length - 1]; if (l && Math.hypot(x - l.x, y - l.y) < .4) return;
      s.trail.push({ x, y, t: s.t });
    },
    up(g, s) { s.trail = []; },
    draw(g, s, t) {
      const good = s.i >= 3 && s.spd >= s.zl && s.spd <= s.zh;
      g.P(34, 206, 112, 12, '#3a3a46'); g.P(34, 206, 112, 2, '#6a6a7a');
      for (let k = 0; k < 20; k++) { const h = 4 + (good ? 12 : 2) * (.5 + .5 * Math.sin(t * 16 + k * 1.7)); g.P(46 + k * 4.5, 207 - h, 4, h, k % 3 ? '#ff8a2a' : '#ffd25a'); }
      g.ell(WX, WY + 8, 58, 26, '#2b2b36'); g.ell(WX, WY, 64, 24, '#6a6a7a'); g.ell(WX, WY + 1, 60, 21, '#24242e');
      g.P(150, WY - 4, 28, 7, '#5a3a26'); g.P(150, WY - 4, 28, 2, '#8a5a3a');
      const has = k => s.fly.some(f => f.k === k && f.t >= 1);
      for (let n = 0; n < 34; n++) {
        const r = (n * 37 % 100) / 100, a = s.rot * (.6 + r * .5) + n * 2.4, x = WX + Math.cos(a) * r * 48, y = WY + Math.sin(a) * r * 14;
        if (has('pork') && n < 22) { g.P(x - 3, y - 2, 6, 4, mix('#e8928a', '#7a4528', Math.min(1, s.prog * 1.4))); g.P(x - 3, y - 2, 3, 1, '#c89a70'); }
        else if (has('basil') && n >= 22 && n < 29) g.ell(x, y, 4, 2, s.prog > .6 ? '#2f7a30' : '#57b84a');
        else if (has('chili') && n >= 29) g.P(x, y, 3, 2, n % 2 ? '#e02a30' : '#f4eee0');
      }
      s.fly.forEach(f => { if (f.t < 1) g.img(ing(g, f.k), f.x + (WX - 10 - f.x) * f.t, 244 + (WY - 16 - 244) * f.t - Math.sin(f.t * Math.PI) * 40); });
      if (s.i < 3) s.btn.forEach((k, n) => { const bx = 10 + n * 56; g.box(bx, 244, 48, 44, s.fly.some(f => f.k === k) ? '#8a7a9a' : '#fff1dc'); if (!s.fly.some(f => f.k === k)) g.img(ing(g, k), bx + 14, 248); });
      else {
        g.P(15, 242, 150, 16, '#140c1e'); const z = (a, b, c) => g.P(18 + a / 4.5 * 144, 245, (b - a) / 4.5 * 144, 10, c);
        z(0, s.zl, '#4a3d5e'); z(s.zl, s.zh, '#ffe36b'); z(s.zh, 3.8, '#c98a2e'); z(3.8, 4.5, '#b8342a');
        g.P(17 + Math.min(4.45, s.spd) / 4.5 * 144, 239, 3, 22, '#ffffff');
        g.P(15, 270, 150, 12, '#140c1e'); g.P(18, 273, 144 * s.prog, 6, '#7ed36b');
      }
    },
    over(g, s) {
      if (s.i >= 3 && s.spd >= s.zl && s.spd <= s.zh) g.glow(WX, WY + 24, 70, '#ff8a2a', .35);
      if (s.i < 3) {
        ['พริกกระเทียม', 'หมูสับ', 'ใบกะเพรา'].forEach((n, i) => g.txt((i < s.i ? '✓ ' : (i + 1) + '. ') + n, 36 + i * 56, 66, 8, i === s.i ? '#ffe36b' : '#c3b8da'));
        s.btn.forEach((k, n) => g.ink(ING[k][0], 34 + n * 56, 280, 6.5));
      } else {
        g.txt('ความเร็ว', 90, 232, 8, '#c3b8da'); g.txt('ผัดแล้ว ' + Math.round(s.prog * 100) + '%', 90, 66, 12);
        if (s.spd < s.zl && !g.ending) g.ring(WX, WY, 40, 16, '#ffe36b', 1.5, .6);
      }
    },
    score: s => .3 * Math.max(0, s.i / 3 - .15 * s.miss) + .7 * s.prog * Math.max(.4, 1 - s.spill * .25),
    stats: s => [['ใส่วัตถุดิบ', s.i + ' / 3'], ['ผัดได้', Math.round(s.prog * 100) + '%'], ['เวลาที่ผัดแรงเกิน', s.spill.toFixed(1) + ' วิ']]
  };

  /* ================= ★★ ส้มตำ: ตำตามจังหวะ ================= */
  const BEATS = [1.3, 2.15, 3.0, 3.55, 4.1, 5.1, 5.85, 6.4];
  const beatAt = i => BEATS[i];
  G.somtam = {
    key: 'somtam', fail: 'รสเพี้ยน',
    intro: ['วงสีเหลืองจะหดเข้าหาครก', '<b>แตะตอนวงทับเส้นขาวพอดี</b>', 'ตำให้ครบ 8 จังหวะ', 'จังหวะมีช้าบ้างเร็วบ้าง'],
    enter: () => ({ t: 0, res: [], ticked: 0, press: 0, extra: 0 }),
    hint: () => 'แตะตอนวงทับเส้นขาว',
    guide: () => ({ id: 'somtam', when: s => s.res.length < 8 && Math.abs(beatAt(s.res.length) - s.t) < .2, type: 'tap', x: 90, y: 232, text: ['วงเหลืองจะหดเข้ามา', 'ทับเส้นขาวเมื่อไร แตะเลย'], demo(g, t) {
      const k = (t % 1.4) / 1.4, z = 1 + Math.max(0, .62 - k) * 1.1;
      g.ring(90, 200, 62, 20, '#ffffff', 2); g.ring(90, 200, 62 * z, 20 * z, '#ffe36b', 2.6);
    } }),
    update(g, s, dt) {
      s.press -= dt;
      if (g.ending) return;
      s.t += dt;
      if (s.ticked < 8 && s.t >= beatAt(s.ticked)) { g.sfx.beat(); s.ticked++; }
      if (s.res.length < 8 && s.t > beatAt(s.res.length) + .28) { s.res.push(0); g.pop('พลาด', '#ff5a4a', 90, 120); g.sfx.bad(); }
      if (s.res.length >= 8) g.done(.8);
    },
    down(g, s) {
      s.press = .14;
      if (s.res.length >= 8) return;
      const d = s.t - beatAt(s.res.length), a = Math.abs(d);
      if (a > .45) { s.extra++; g.pop('ใจเย็น รอวง', '#f4a3a0', 90, 120); return; } /* แตะรัวนอกจังหวะ = หักคะแนน */
      const q = a <= .09 ? [1, 'เป๊ะ!', '#ffe36b'] : a <= .18 ? [.7, 'ดี', '#ffb54a'] : [.2, d < 0 ? 'เร็วไป' : 'ช้าไป', '#f4a3a0'];
      s.res.push(q[0]); g.pop(q[1], q[2], 90, 120); g.sfx.thud(); if (q[0] === 1) g.sfx.pop();
      g.burst(90, 196, q[0] === 1 ? 14 : 7, ['#a9d86a', '#e8483b', '#f2a33a'], 130);
    },
    draw(g, s) {
      for (let y = 0; y < 34; y++) { const w = 58 - Math.round(y * .55); g.P(90 - w - 2, 200 + y, (w + 2) * 2, 1, '#22152e'); g.P(90 - w, 200 + y, w * 2, 1, y < 4 ? '#c87a44' : y > 26 ? '#7a3e1e' : '#a85f34'); g.P(90 - w + 6, 200 + y, 4, 1, '#c87a44'); }
      g.P(62, 234, 56, 8, '#94502a'); g.P(52, 242, 76, 6, '#7a3e1e');
      g.ell(90, 200, 58, 14, '#c87a44'); g.ell(90, 200, 52, 11, '#4a2414');
      const mashed = s.res.length / 8;
      for (let n = 0; n < 26; n++) { const x = 90 + Math.cos(n * 2.4) * ((n * 37 % 100) / 100) * 44, y = 200 + Math.sin(n * 2.4) * ((n * 37 % 100) / 100) * 8 - (s.press > 0 ? 3 : 0); g.P(x - 4, y, n % 3 ? 8 - mashed * 3 : 5, 2, n % 5 === 0 ? '#e8483b' : n % 7 === 0 ? '#d81f26' : n % 2 ? '#d6f09a' : '#86bf4c'); }
      const py = s.press > 0 ? 152 : 112;
      g.P(83, py, 14, 46, '#22152e'); g.P(85, py, 10, 45, '#dcb56a'); g.P(85, py, 3, 45, '#f0d090'); g.ell(90, py + 46, 10, 7, '#c89a50'); g.ell(90, py, 7, 4, '#a07a3e');
      for (let i = 0; i < 8; i++) { const c = i >= s.res.length ? '#4a3d5e' : s.res[i] === 1 ? '#ffe36b' : s.res[i] >= .7 ? '#ffb54a' : '#8a4a5a'; g.P(20 + i * 18, 262, 12, 12, '#140c1e'); g.P(22 + i * 18, 264, 8, 8, c); }
    },
    over(g, s) {
      if (!g.playing) return;
      g.ring(90, 200, 62, 20, '#ffffff', 1.6, .9);
      if (s.res.length < 8) { const left = beatAt(s.res.length) - s.t; if (left < 1.1) { const k = 1 + Math.max(-.15, left) * .9; g.ring(90, 200, 62 * k, 20 * k, '#ffe36b', 2.4, clamp(1.2 - left, 0, 1)); if (s.res.length < 7 && beatAt(s.res.length + 1) - s.t < 1.1) { const n = 1 + (beatAt(s.res.length + 1) - s.t) * .9; g.ring(90, 200, 62 * n, 20 * n, '#ffe36b', 1.2, .35); } if (Math.abs(left) < .09) g.glow(90, 200, 70, '#ffd24a', .3); } }
      g.txt('จังหวะ ' + Math.min(8, s.res.length + 1) + ' / 8', 90, 66, 11);
    },
    score: s => Math.max(0, avg(s.res, 8) - .06 * s.extra),
    stats: s => [['แตะนอกจังหวะ', s.extra], ['จังหวะเป๊ะ', s.res.filter(v => v === 1).length + ' / 8'], ['จังหวะที่พลาด', s.res.filter(v => v === 0).length]]
  };

  /* ================= ★★★ ซูชิ: กดค้างปั้นข้าว แล้วปัดหั่นโรล ================= */
  const TARGETS = [54, 90, 126];
  const cutScore = x => { const e = Math.min(...TARGETS.map(t => Math.abs(t - x))); return e <= 3 ? 1 : e <= 8 ? .65 : .25; };
  const NR = 3;
  function riceRelease(g, s) {
    if (!s.hold) return;
    s.hold = false;
    if (s.v < .15) { s.v = 0; return; }
    const q = s.v >= .69 && s.v <= .81 ? [1, 'แน่นพอดี!', '#ffe36b'] : s.v >= .58 && s.v <= .9 ? [.6, 'ดี', '#ffb54a'] : s.v < .58 ? [.25, 'หลวมไป', '#f4a3a0'] : [.25, 'แน่นไป', '#ff5a4a'];
    s.rice.push(q[0]); g.pop(q[1], q[2], 80, 120); s.wait = .7;
    if (q[0] === 1) { g.sfx.perfect(); g.burst(80, 180, 16, ['#ffffff', '#ffe36b']); } else if (q[0] === .7) g.sfx.good(); else g.sfx.bad();
  }
  G.sushi = {
    key: 'sushi', fail: 'เละ',
    intro: ['<b>กดค้าง</b>ปั้นข้าว แล้ว<b>ปล่อย</b>ตอนแถบถึงช่องเหลือง ทำ 3 คำ', 'จากนั้น<b>ปัดนิ้วลง</b>หั่นโรล 3 ครั้ง', 'ให้ได้ 4 ชิ้น<b>เท่ากัน</b>', 'ไม่มีคำบอก ต้องกะเอง'],
    enter: () => ({ rice: [], v: 0, hold: false, wait: 0, cuts: [], sx: 0, sy: 0, used: true }),
    hint: s => s.rice.length < NR || s.wait > 0 ? 'กดค้าง แล้วปล่อยให้พอดี' : 'ปัดนิ้วจากบนลงล่างเพื่อหั่น',
    update(g, s, dt) {
      if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) s.v = 0; return; }
      if (s.hold) { s.v += dt / (s.rice.length ? .95 : 1.25); if (s.v >= 1) { s.v = 1; riceRelease(g, s); } }
    },
    guide(s) {
      if (s.wait > 0) return null;
      if (s.rice.length < NR) return { id: 'sushi1', type: 'hold', x: 80, y: 214, text: ['กดค้างไว้เพื่อปั้นข้าว', 'ปล่อยนิ้วตอนขีดถึงช่องเหลือง'], demo(g) { arrowSide(g, 122, 110); } };
      return { id: 'sushi2', type: 'swipe', x: 90, y: 172, x2: 90, y2: 250, text: ['ปัดนิ้วจากบนลงล่าง', 'หั่น 3 ครั้ง ให้ได้ 4 ชิ้นเท่ากัน'] };
    },
    down(g, s, x, y) {
      if (s.rice.length < NR || s.wait > 0) { if (s.wait <= 0) { s.hold = true; s.v = 0; g.sfx.stroke(); } return; }
      s.sx = x; s.sy = y; s.used = false;
    },
    move(g, s, x, y) {
      if (s.rice.length < NR || s.wait > 0 || s.used || s.cuts.length >= 3) return;
      if (Math.abs(y - s.sy) < 40 || Math.min(y, s.sy) > 208 || Math.max(y, s.sy) < 208) return;
      const cx = (x + s.sx) / 2; s.used = true;
      if (cx < 24 || cx > 156 || s.cuts.some(c => Math.abs(c - cx) < 10)) return;
      s.cuts.push(cx); g.sfx.chop(); g.burst(cx, 208, 8, ['#ffffff', '#ff8a5c']);
      if (s.cuts.length >= 3) { const sc = s.cuts.reduce((a, c) => a + cutScore(c), 0) / 3; g.pop(sc >= .9 ? 'หั่นเท่ากันเป๊ะ!' : sc >= .65 ? 'เกือบเท่ากัน' : 'เบี้ยวไปหน่อย', sc >= .9 ? '#ffe36b' : '#ffb54a', 90, 130); g.done(1); }
    },
    up(g, s) { riceRelease(g, s); },
    draw(g, s) {
      g.box(10, 190, 160, 52, '#c88d50'); for (let y = 198; y < 240; y += 8) g.P(12, y, 156, 1, '#b07a40');
      if (s.rice.length < NR || s.wait > 0) {
        const k = s.wait > 0 ? s.v : s.hold ? s.v : 0, w = 40 - k * 12, h = 22 - k * 4;
        g.ell(80, 206, w + 2, h + 2, '#22152e'); g.ell(80, 206, w, h, '#f6f4ea');
        for (let n = 0; n < 18; n++) g.P(80 + Math.cos(n * 2.4) * w * .7 * ((n % 5) / 5 + .2), 206 + Math.sin(n * 2.4) * h * .6, 3, 2, '#dedbcc');
        if (s.wait > 0) { g.ell(80, 192, w + 4, 8, '#ff8a5c'); for (let n = -3; n <= 3; n++) g.P(80 + n * 9, 188, 2, 8, '#ffd3bd'); }
        if (s.hold) { g.ell(80 - w - 10, 206, 9, 14, '#f2bf95'); g.ell(80 + w + 10, 206, 9, 14, '#f2bf95'); }
        g.P(143, 80, 22, 108, '#140c1e'); const z = (a, b, c) => g.P(146, 184 - b * 100, 16, (b - a) * 100, c);
        z(0, .58, '#4a3d5e'); z(.58, .9, '#c98a2e'); z(.69, .81, '#ffe36b'); z(.9, 1, '#b8342a');
        g.P(140, 183 - s.v * 100, 28, 3, '#ffffff');
      } else {
        const parts = [20, ...s.cuts.slice().sort((a, b) => a - b), 160];
        for (let i = 0; i < parts.length - 1; i++) {
          const x0 = Math.round(parts[i] + (i ? 3 : 0)), x1 = Math.round(parts[i + 1]), w = x1 - x0;
          g.P(x0 - 1, 193, w + 2, 32, '#140c1e'); g.P(x0, 190, w, 38, '#140c1e');
          g.P(x0, 194, w, 30, '#1f3a2c'); g.P(x0, 191, w, 3, '#2c5240'); g.P(x0, 224, w, 3, '#142a20');
          g.P(x0, 197, w, 3, '#4a8a62'); g.P(x0, 200, w, 2, '#356a4c');
          for (let x = x0 + 4; x < x1 - 2; x += 9) g.P(x, 206 + (x % 3) * 5, 2, 2, '#2c5240');
          if (i) { g.ell(x0 + 1, 209, 5, 16, '#f6f4ea'); g.ell(x0 + 1, 209, 3, 8, '#ff8a5c'); g.P(x0 + 1, 214, 2, 4, '#7cc86a'); }
        }
        g.ell(160, 209, 9, 19, '#140c1e'); g.ell(160, 209, 8, 17, '#f6f4ea'); g.ell(160, 209, 5, 10, '#ff8a5c'); g.P(157, 205, 4, 3, '#ffd3bd'); g.P(160, 214, 4, 4, '#7cc86a');
      }
      s.rice.forEach((q, i) => { const x = 34 + i * 56; g.ell(x, 276, 18, 7, '#f6f4ea'); g.ell(x, 270, 19, 5, q >= .7 ? '#ff8a5c' : '#c86a50'); g.P(x - 8, 267, 3, 6, '#ffd3bd'); g.P(x + 4, 267, 3, 6, '#ffd3bd'); });
    },
    over(g, s) {
      if (s.rice.length < NR || s.wait > 0) g.txt('ปั้นข้าว คำที่ ' + Math.min(NR, s.rice.length + (s.wait > 0 ? 0 : 1)) + ' / ' + NR, 76, 66, 11);
      else g.txt('หั่นให้ได้ 4 ชิ้นเท่ากัน · ' + s.cuts.length + ' / 3', 90, 66, 10);
    },
    score: s => avg(s.rice, NR) * .5 + s.cuts.reduce((a, c) => a + cutScore(c), 0) / 3 * .5,
    stats: s => [['ข้าวปั้น', s.rice.length + ' / ' + NR + ' คำ'], ['หั่นตรงตำแหน่ง', s.cuts.filter(c => cutScore(c) === 1).length + ' / 3']]
  };

  /* ================= ★★★ ต้มยำ: จำสูตร แล้วคุมไฟ ================= */
  const POOL = ['galangal', 'lemongrass', 'kaffir', 'chili', 'shrimp', 'mushroom', 'lime', 'fishsauce'];
  const TNAME = k => k === 'chili' ? 'พริก' : ING[k][0];
  const cell = n => [6 + (n % 4) * 43, 226 + (n >> 2) * 36];
  G.tomyum = {
    key: 'tomyum', fail: 'รสเพี้ยน',
    intro: ['<b>จำสูตร 5 อย่าง</b> ที่โชว์ 3 วินาที', 'แตะใส่หม้อให้ถูก<b>ตามลำดับ</b>', 'แล้วคุมไฟ: <b>กดค้าง</b>เร่งไฟ <b>ปล่อย</b>ลดไฟ', 'รักษาเข็มให้อยู่ในแถบเหลือง'],
    enter: () => ({ recipe: shuffle(POOL).slice(0, 5), grid: shuffle(POOL), memo: 3, i: 0, tries: 0, right: 0, miss: 0, heat: .3, hold: false, inZone: 0, ft: 0, over: 0, bob: 0 }),
    hint: s => s.memo > 0 ? 'จำสูตรและลำดับให้ดี' : s.i < 5 ? 'แตะใส่ตามลำดับสูตร' : 'กดค้างเร่งไฟ ปล่อยลดไฟ',
    guide(s) {
      if (s.memo > 0) return { id: 'tomyum1', nudge: false, type: 'none', x: 90, y: 200, demo(g) { for (let i = 0; i < 5; i++) { const S = g.X.canvas.width / 180; g.X.fillStyle = '#fff1dc'; g.X.fillRect(34 * S, (150 + i * 24) * S, 112 * S, 20 * S); g.ink((i + 1) + '.  ?', 90, 160 + i * 24, 10); } }, text: ['จะโชว์สูตร 5 อย่าง 3 วินาที', 'จำให้ได้ทั้งของและลำดับ', 'พร้อมแล้วแตะหน้าจอ'] };
      if (s.i < 5) return { id: 'tomyum2', nudge: false, type: 'none', x: 90, y: 200, demo(g) { g.txt('▼ เลือกจากปุ่มด้านล่าง ▼', 90, 212, 10, '#ffe36b'); }, text: ['แตะใส่หม้อตามสูตรที่จำ', 'เรียงจากอย่างที่ 1 ถึง 5'] };
      return { id: 'tomyum3', type: 'hold', x: 90, y: 200, text: ['กดค้าง = เร่งไฟ', 'ปล่อย = ลดไฟ', 'ให้ขีดขาวอยู่ในช่องเหลือง'] };
    },
    update(g, s, dt) {
      s.bob += dt;
      if (s.memo > 0) { s.memo -= dt; if (s.memo <= 0) g.sfx.tick(true); return; }
      if (s.i < 5 || g.ending) return;
      s.ft += dt;
      s.heat = clamp(s.heat + (s.hold ? .65 : -.55) * dt + Math.sin(s.ft * 5) * .22 * dt, 0, 1);
      if (s.heat >= .57 && s.heat <= .77) s.inZone += dt;
      if (s.heat > .92) { s.over += dt; if (Math.random() < dt * 16) g.burst(60 + Math.random() * 60, 122, 2, ['#ffb13d', '#ffffff'], 120); }
      if (Math.random() < dt * (2 + s.heat * 18)) g.puff(58 + Math.random() * 64, 118, '#f4f2fa');
      if (s.inZone >= 3 || s.ft >= 6) { g.pop(s.inZone >= 3 ? 'เดือดกำลังดี!' : 'ตักเสิร์ฟ', '#ffe36b', 90, 96); g.done(.9); }
    },
    down(g, s, x, y) {
      if (s.memo > 0) return;
      if (s.i >= 5) { s.hold = true; return; }
      s.grid.forEach((k, n) => {
        const [bx, by] = cell(n);
        if (!inside(x, y, bx, by, 39, 31) || s.recipe.indexOf(k) > -1 && s.recipe.indexOf(k) < s.i) return;
        if (k === s.recipe[s.i]) { if (!s.tries) s.right++; s.i++; s.tries = 0; g.sfx.drop(); g.burst(90, 126, 10, ['#ffb13d', '#ffffff']); }
        else { s.tries++; s.miss++; g.sfx.bad(); g.pop('ไม่ใช่', '#ff5a4a', 90, 96); }
      });
    },
    up(g, s) { s.hold = false; },
    draw(g, s, t) {
      if (s.memo > 0) {
        if (g.guiding) return;
        g.box(10, 74, 160, 200, '#fff1dc');
        s.recipe.forEach((k, i) => { const y = 98 + i * 33; g.P(16, y - 3, 148, 30, i % 2 ? '#f4e4c8' : '#fff1dc'); g.img(ing(g, k), 46, y); });
        g.P(16, 268, 148 * clamp(s.memo / 3, 0, 1), 3, '#b8342a');
        return;
      }
      const flame = s.i >= 5 ? s.heat : .25;
      g.P(40, 184, 100, 10, '#3a3a46');
      for (let k = 0; k < 16; k++) { const h = 3 + flame * 20 * (.6 + .4 * Math.sin(t * 15 + k * 1.9)); g.P(52 + k * 5, 185 - h, 4, h, s.heat > .92 ? '#ff5a1f' : k % 2 ? '#5aa0ff' : '#ff9a2a'); }
      g.P(38, 112, 104, 56, '#22152e'); g.P(40, 114, 100, 52, '#a7adbb'); g.P(118, 114, 22, 52, '#858b9a'); g.P(46, 120, 5, 40, '#dfe3ea');
      g.P(28, 124, 12, 7, '#5a5a68'); g.P(140, 124, 12, 7, '#5a5a68');
      g.ell(90, 114, 54, 11, '#dfe3ea'); g.ell(90, 114, 49, 8, '#e8571f');
      for (let n = 0; n < s.i; n++) g.img(ing(g, s.recipe[n]), 48 + n * 17, 104 + Math.sin(s.bob * 4 + n) * 2, 14, 14);
      for (let n = 0; n < 8; n++) if (Math.sin(t * (5 + n) + n) > 1 - flame * 1.4) g.ell(50 + n * 11.5, 112 + (n % 3) * 2, 3, 2, '#ffb13d');
      if (s.i < 5) {
        s.grid.forEach((k, n) => { const [bx, by] = cell(n), used = s.recipe.indexOf(k) > -1 && s.recipe.indexOf(k) < s.i, show = s.tries >= 2 && k === s.recipe[s.i]; g.box(bx, by, 39, 31, used ? '#8a7a9a' : show ? '#ffe36b' : '#fff1dc'); if (!used) g.img(ing(g, k), bx + 11, by + 2); });
        for (let i = 0; i < 5; i++) { g.P(45 + i * 19, 204, 14, 10, '#140c1e'); g.P(47 + i * 19, 206, 10, 6, i < s.i ? '#7ed36b' : '#4a3d5e'); }
      } else {
        g.P(15, 232, 150, 18, '#140c1e'); const z = (a, b, c) => g.P(18 + a * 144, 235, (b - a) * 144, 12, c);
        z(0, .57, '#4a3d5e'); z(.57, .77, '#ffe36b'); z(.77, .92, '#c98a2e'); z(.92, 1, '#b8342a');
        g.P(17 + s.heat * 142, 229, 3, 24, '#ffffff');
        g.P(15, 262, 150, 10, '#140c1e'); g.P(18, 264, 144 * Math.min(1, s.inZone / 3), 6, '#7ed36b');
      }
    },
    over(g, s) {
      if (s.memo > 0) { if (g.guiding) return; g.ink('สูตรลับวันนี้  ' + Math.ceil(s.memo), 90, 86, 10, '#b8342a'); s.recipe.forEach((k, i) => { g.ink((i + 1) + '.', 30, 107 + i * 33, 10); g.ink(TNAME(k), 112, 107 + i * 33, 10); }); return; }
      g.glow(90, 176, 66, '#ff7a2a', .2 + s.heat * .2);
      if (s.i < 5) { s.grid.forEach((k, n) => { const [bx, by] = cell(n); g.ink(TNAME(k), bx + 19.5, by + 25, 6.5); }); g.txt('อย่างที่ ' + (s.i + 1) + ' คืออะไร?', 90, 66, 11); }
      else { g.txt('คุมไฟให้พอดี', 90, 66, 11); g.txt(s.heat > .92 ? 'ล้นแล้ว! ปล่อยนิ้ว' : s.heat < .57 ? 'กดค้างเร่งไฟ' : s.heat <= .77 ? 'ดีมาก!' : 'ร้อนไป', 90, 218, 10, s.heat >= .57 && s.heat <= .77 ? '#ffe36b' : '#c3b8da'); }
    },
    score: s => .65 * s.right / 5 + .35 * Math.min(1, s.inZone / 3) * Math.max(.5, 1 - s.over * .4),
    stats: s => [['จำถูกในครั้งแรก', s.right + ' / 5'], ['แตะผิด', s.miss], ['คุมไฟพอดี', s.inZone.toFixed(1) + ' วิ']]
  };

  /* ================= ★★★★ เค้ก: ตีแป้ง ตั้งเตา บีบครีมตามแบบ ================= */
  function shapePoints(kind) {
    const pts = [], N = 72;
    if (kind === 'heart') for (let i = 0; i < N; i++) { const a = i / N * 6.2832; pts.push([90 + 3.3 * 16 * Math.sin(a) ** 3, 172 - 3.3 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]); }
    else if (kind === 'flower') for (let i = 0; i < N; i++) { const a = i / N * 6.2832, r = 42 + 12 * Math.cos(5 * a); pts.push([90 + r * Math.sin(a), 176 - r * Math.cos(a)]); }
    else { const v = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.2832, r = i % 2 ? 27 : 58; v.push([90 + r * Math.sin(a), 178 - r * Math.cos(a)]); } for (let i = 0; i < 10; i++) for (let k = 0; k < 7; k++) pts.push([v[i][0] + (v[i + 1][0] - v[i][0]) * k / 7, v[i][1] + (v[i + 1][1] - v[i][1]) * k / 7]); }
    return pts;
  }
  const coverage = s => s.hit.filter(Boolean).length / s.shape.length;
  const pipeScore = s => s.dots.length ? Math.min(1, coverage(s) / .95) * Math.max(0, 1 - s.stray / s.dots.length * 1.3) : 0;
  const ovenScore = s => { if (s.baked === null) return 0; const e = Math.abs(s.baked - s.target); return e <= 3 ? 1 : e <= 7 ? .65 : e <= 13 ? .35 : .1; };
  function dab(s, x, y) {
    s.dots.push([x, y]);
    let near = 99;
    s.shape.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < near) near = d; if (d <= 6) s.hit[i] = true; });
    if (near > 6.8) s.stray++;
  }
  function cakeNext(g, s, phase) { s.next = phase; s.wait = .7; }
  G.cake = {
    key: 'cake', fail: 'เบี้ยว',
    intro: ['<b>ตีแป้ง:</b> ปัดนิ้วซ้ายขวาเร็ว ๆ 20 ครั้งใน 5 วินาที', '<b>ตั้งเตา:</b> เตาไม่มีจอตัวเลข ต้องกะตำแหน่งบนขีดเอง แล้วกดอบ', '<b>แต่งหน้า:</b> ลากนิ้วบีบครีมทับเส้นประ', 'ออกนอกเส้นจะเสียคะแนน'],
    enter() {
      const kind = ['heart', 'flower', 'star'][Math.random() * 3 | 0], shape = shapePoints(kind);
      return { phase: 'whisk', next: '', wait: 0, strokes: 0, dir: 0, ex: null, wx: 90, wt: 0, target: [135, 165, 175, 185, 215][Math.random() * 5 | 0], temp: 100, baked: null, shape, hit: shape.map(() => false), dots: [], stray: 0, last: null, full: false };
    },
    hint: s => s.phase === 'whisk' ? 'ปัดนิ้วซ้ายขวาตีแป้ง' : s.phase === 'oven' ? 'เลื่อนแถบ แล้วกดปุ่มอบ' : 'ลากนิ้วตามเส้นประ',
    guide(s) {
      if (s.wait > 0) return null;
      if (s.phase === 'whisk') return { id: 'cake1', type: 'drag', x: 90, y: 214, r: 48, text: ['ปัดนิ้วซ้าย-ขวาเร็ว ๆ', 'ตีแป้งให้ครบ 20 ครั้ง'] };
      if (s.phase === 'oven') return { id: 'cake2', top: 80, type: 'swipe', x: 150, y: 228, x2: 150, y2: 150, text: ['ลากแถบขึ้นลง ให้ตรงอุณหภูมิ', 'กะจากขีดเอง แล้วกดปุ่ม อบ'], demo(g) { arrowSide(g, 30, 236); } };
      return { id: 'cake3', type: 'path', x: 90, y: 180, path: s.shape, text: ['ลากนิ้วบีบครีมทับจุดรอบรูป', 'เสร็จแล้วกดปุ่มสีเขียว'] };
    },
    update(g, s, dt) {
      if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) s.phase = s.next; return; }
      if (s.phase === 'whisk') { s.wt += dt; if (s.strokes >= 20 || s.wt >= 5) { g.pop(s.strokes >= 20 ? 'เนียนสวย!' : 'ยังเป็นเม็ด', s.strokes >= 20 ? '#ffe36b' : '#f4a3a0', 90, 120); g.sfx.good(); cakeNext(g, s, 'oven'); } }
    },
    down(g, s, x, y) {
      if (s.wait > 0) return;
      if (s.phase === 'whisk') s.ex = x;
      else if (s.phase === 'oven') {
        if (inside(x, y, 34, 250, 84, 32)) {
          s.baked = s.temp; const q = ovenScore(s);
          g.pop(q === 1 ? 'ตรงเป๊ะ!' : q >= .7 ? 'ใกล้มาก' : 'คลาดไป', q === 1 ? '#ffe36b' : q >= .4 ? '#ffb54a' : '#ff5a4a', 90, 120);
          if (q === 1) g.sfx.perfect(); else g.sfx.good();
          cakeNext(g, s, 'pipe');
        } else if (x > 122) this.move(g, s, x, y);
      } else {
        if (inside(x, y, 50, 262, 80, 26)) { g.done(.5); return; }
        s.last = [x, y]; dab(s, x, y); g.sfx.stroke();
      }
    },
    move(g, s, x, y) {
      if (s.wait > 0) return;
      if (s.phase === 'whisk') {
        s.wx = clamp(x, 52, 128);
        if (s.ex === null) { s.ex = x; return; }
        const d = x - s.ex;
        if (s.dir >= 0 && x > s.ex && s.dir === 1) s.ex = x;
        else if (s.dir === -1 && x < s.ex) s.ex = x;
        else if ((s.dir !== 1 && d > 22) || (s.dir !== -1 && d < -22)) { s.dir = d > 0 ? 1 : -1; s.ex = x; s.strokes++; g.sfx.stroke(); g.burst(s.wx, 196, 4, ['#fff0c0', '#ffffff']); }
      } else if (s.phase === 'oven') {
        if (x > 122) { const v = clamp(Math.round(250 - (y - 90)), 100, 250); if (v !== s.temp) { if (Math.abs(v - s.temp) > 2 || v % 5 === 0) g.sfx.beat(); s.temp = v; } }
      } else if (s.last) {
        const [lx, ly] = s.last, len = Math.hypot(x - lx, y - ly), n = Math.floor(len / 3);
        if (!n) return;
        for (let i = 1; i <= n; i++) dab(s, lx + (x - lx) * i / n, ly + (y - ly) * i / n);
        s.last = [x, y];
        if (!s.full && coverage(s) >= .95) { s.full = true; g.pop('สวยมาก!', '#ffe36b', 90, 110); g.sfx.perfect(); g.done(.9); }
      }
    },
    up(g, s) { s.last = null; s.ex = null; s.dir = 0; },
    draw(g, s, t) {
      if (s.phase === 'whisk') {
        for (let y = 0; y < 48; y++) { const w = 66 - Math.round((y / 48) ** 2 * 34); g.P(90 - w - 2, 196 + y, (w + 2) * 2, 1, '#22152e'); g.P(90 - w, 196 + y, w * 2, 1, y < 3 ? '#8fe0ff' : '#3d8bd9'); g.P(90 - w + 8, 196 + y, 5, 1, '#7ab8ee'); }
        const k = Math.min(1, s.strokes / 20);
        g.ell(90, 196, 66, 14, '#eef3f7'); g.ell(90, 196, 60, 11, mix('#f4e0a0', '#fff0c8', k));
        for (let n = 0; n < Math.round(14 * (1 - k)); n++) g.P(52 + (n * 29) % 76, 190 + (n * 7) % 12, 5, 3, n % 2 ? '#ffffff' : '#ffcf3a');
        const x = Math.round(s.wx); g.P(x - 2, 110, 5, 46, '#c89a50'); g.P(x - 1, 110, 2, 46, '#f0d090');
        [-12, -6, 0, 6, 12].forEach(d => { for (let i = 0; i <= 40; i++) g.P(x + d * Math.sin(i / 40 * Math.PI), 156 + i, 2, 2, '#dfe3ea'); });
        g.P(18, 262, 144, 12, '#140c1e'); g.P(20, 264, 140 * k, 8, '#ffc857');
      } else if (s.phase === 'oven') {
        g.box(14, 96, 104, 130, '#c8553d'); g.P(22, 104, 88, 14, '#2b2b36'); [34, 66, 98].forEach(x => { g.ell(x, 111, 5, 5, '#eef3f7'); g.P(x, 107, 1, 4, '#b8342a'); });
        g.P(24, 124, 84, 90, '#22152e'); g.P(28, 128, 76, 82, '#4a2430'); g.P(30, 184, 72, 2, '#8a8a98');
        g.P(46, 166, 40, 18, '#f0c878'); g.ell(66, 166, 20, 6, '#f5d890'); g.P(46, 182, 40, 2, '#c89a50');
        for (let k = 0; k < 14; k++) { const h = 2 + (s.temp - 100) / 150 * 8 * (.6 + .4 * Math.sin(t * 14 + k)); g.P(32 + k * 5, 206 - h, 3, h, '#ff9a2a'); }
        g.P(34, 218, 64, 4, '#eef3f7');
        g.P(143, 86, 14, 158, '#140c1e'); const y = 240 - (s.temp - 100) / 150 * 150;
        g.P(146, y, 8, 240 - y, '#ff7a2a'); for (let v = 100; v <= 250; v += 25) g.P(137, 240 - (v - 100), 5, 1, '#c3b8da');
        g.box(134, y - 6, 32, 12, '#fff1dc');
        g.box(34, 250, 84, 32, '#ffc857');
      } else {
        g.ell(90, 186, 84, 78, '#d8e2ec'); g.ell(90, 180, 78, 76, '#ffdbe6'); g.ell(90, 178, 74, 72, '#ffc9da');
        s.shape.forEach((p, i) => { if (i % 3 === 0) g.P(p[0] - 1, p[1] - 1, 3, 3, s.hit[i] ? '#ffffff' : '#a02c58'); });
        s.dots.forEach(([x, y]) => { g.ell(x, y, 4, 4, '#f2e2d0'); g.ell(x, y - 1, 3, 3, '#fffaf0'); });
        g.box(50, 262, 80, 26, '#7ed36b');
      }
    },
    over(g, s) {
      if (s.phase === 'whisk') { g.txt('1/3 ตีแป้ง ' + Math.min(20, s.strokes) + ' / 20', 90, 66, 11); if (!s.strokes) g.txt('◀  ปัดไปมา  ▶', 90, 236, 11, '#ffe36b'); }
      else if (s.phase === 'oven') {
        g.txt('2/3 สูตรให้อบที่ ' + s.target + '°C', 90, 66, 11, '#ffe36b');
        g.txt('เตาไม่มีจอ', 68, 111, 8, '#c3b8da'); g.ink('อบ!', 76, 266, 12);
        [100, 150, 200, 250].forEach(v => g.txt(String(v), 126, 240 - (v - 100), 7, '#c3b8da'));
        g.glow(66, 180, 60, '#ff8a2a', .15 + (s.temp - 100) / 500);
      } else { g.txt('3/3 บีบครีมตามเส้น ' + Math.round(Math.min(1, coverage(s) / .95) * 100) + '%', 90, 66, 10); g.ink('เสร็จแล้ว', 90, 275, 10); }
    },
    score: s => Math.min(1, s.strokes / 20) * .25 + ovenScore(s) * .3 + pipeScore(s) * .45,
    stats: s => [['ตีแป้ง', Math.min(20, s.strokes) + ' / 20'], ['อุณหภูมิ', s.baked === null ? 'ยังไม่อบ' : s.baked + ' / ' + s.target + '°C'], ['บีบครีมตามแบบ', Math.round(pipeScore(s) * 100) + '%']]
  };
})();
