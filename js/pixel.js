/* ครัวน้อยนักปราชญ์ — เครื่องวาดพิกเซล + แสง (Pixel + Light)
   วาดทุกอย่างด้วยโค้ด ไม่มีไฟล์ภาพ ใช้ซ้ำในเกมจริงได้: window.PX */
(function () {
  'use strict';

  /* ---------- สี ---------- */
  const cache = {};
  const rgb = h => cache[h] || (cache[h] = (n => [n >> 16 & 255, n >> 8 & 255, n & 255])(parseInt(h.slice(1), 16)));
  const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
  const dark = (h, t) => mix(h, '#24163a', t);   // เงาอมม่วง ไม่ใช้ดำล้วน
  const lite = (h, t) => mix(h, '#fff4d6', t);   // แสงโทนอุ่น
  const rgba = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  const OUT = '#22152e';

  /* ---------- บัฟเฟอร์พิกเซล ---------- */
  class Buf {
    constructor(w, h, o = 0) { this.w = w; this.h = h; this.ox = o; this.oy = o; this.d = new Array(w * h).fill(null); }
    set(x, y, c) { x = Math.floor(x) + this.ox; y = Math.floor(y) + this.oy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
    at(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
    ell(cx, cy, rx, ry, c, keep) {
      for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
        for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
          const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry;
          if (dx * dx + dy * dy <= 1 && (!keep || keep(x, y))) this.set(x, y, c);
        }
      return this;
    }
    line(x0, y0, x1, y1, c) {
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let e = dx + dy;
      for (;;) { this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
      return this;
    }
    dots(list, c) { for (let i = 0; i < list.length; i += 2) this.set(list[i], list[i + 1], c); return this; }
    outline(c = OUT) {
      const add = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
        if (!this.at(x, y) && (this.at(x - 1, y) || this.at(x + 1, y) || this.at(x, y - 1) || this.at(x, y + 1))) add.push(x, y);
      for (let i = 0; i < add.length; i += 2) this.d[add[i + 1] * this.w + add[i]] = c;
      return this;
    }
    canvas() {
      const cv = mk(this.w, this.h), cx = cv.getContext('2d'), im = cx.createImageData(this.w, this.h);
      this.d.forEach((c, i) => { if (c) { const p = rgb(c); im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255; } });
      cx.putImageData(im, 0, 0);
      return cv;
    }
  }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const P = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  function glow(ctx, s, x, y, r, col, a) {
    if (a <= 0) return;
    const g = ctx.createRadialGradient(x * s, y * s, 0, x * s, y * s, r * s);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(.35, rgba(col, a * .45)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.fillRect((x - r) * s, (y - r) * s, r * 2 * s, r * 2 * s);
  }
  function glowFlat(ctx, s, x, y, r, col, a, k = .32) {
    ctx.save(); ctx.translate(x * s, y * s); ctx.scale(1, k); glow(ctx, s, 0, 0, r, col, a); ctx.restore();
  }
  function sceneExt(W, H, band) {
    const s1 = W / 480; let ext = Math.round(band / s1) + 4;
    if (!(s1 >= H / (270 + ext))) ext = Math.round(270 * band / (H - band)) + 4;
    if (W / H >= 1) ext = Math.max(ext, Math.round(H / s1) - 270);
    return Math.max(10, Math.min(200, ext));
  }
  function fit(cv, W) {
    const w = cv.clientWidth || W * 2, s = Math.max(1, Math.ceil(w * (window.devicePixelRatio || 1) / W));
    if (cv.width !== W * s) { cv.width = W * s; cv.height = Math.round(cv.width * (cv._h || 1) / W); }
    return s;
  }

  /* ---------- เชฟ ---------- */
  const CHEF = {
    skins: ['#ffdcc0', '#f2bf95', '#d89a69', '#a46f48'],
    skinNames: ['สว่าง', 'กลาง', 'แทน', 'เข้ม'],
    hairs: ['short', 'bob', 'ponytail', 'curly', 'spiky', 'bun'],
    hairNames: ['สั้น', 'บ็อบ', 'หางม้า', 'หยิก', 'ตั้ง', 'มวย'],
    hairCols: ['#2b2232', '#4e3224', '#8a5530', '#d6a25a', '#3a4f86', '#b0473f'],
    hairColNames: ['ดำ', 'น้ำตาลเข้ม', 'น้ำตาล', 'ทอง', 'น้ำเงิน', 'แดง'],
    hats: ['toque', 'bandana', 'cap', 'none'],
    hatNames: ['หมวกเชฟ', 'ผ้าโพก', 'แก๊ป', 'ไม่ใส่'],
    aprons: ['#e5584f', '#f2a33a', '#4fae68', '#f27ba6', '#3d8bd9', '#9a6ad6', '#2fb5ad'],
    apronNames: ['แดง', 'ส้ม', 'เขียว', 'ชมพู', 'ฟ้า', 'ม่วง', 'เขียวมรกต']
  };

  function drawChef(o, blink) {
    const b = new Buf(26, 34, 1);
    const sk = o.skin, skS = dark(sk, .28), hc = o.hairCol, hcS = dark(hc, .35), hcL = lite(hc, .32);
    const ap = o.apron, apS = dark(ap, .3), sh = o.plain ? o.apron : '#f4eee4', shS = dark(sh, .2), hat = o.hat, hair = o.hair;

    // ผมด้านหลัง
    if (hair === 'bob') b.ell(12, 13, 8.4, 7.6, hcS).rect(4, 13, 16, 7, hcS);
    if (hair === 'ponytail') b.ell(20.4, 15.5, 2.4, 4.6, hc).rect(20, 13, 1, 4, hcL);
    if (hair === 'bun' && hat !== 'toque' && hat !== 'cap') b.ell(12, 4.4, 3.2, 2.8, hc).set(11, 3, hcL);

    // ลำตัว
    b.rect(10, 19, 4, 1, skS);
    b.rect(7, 20, 10, 8, sh).rect(15, 20, 2, 8, shS);
    b.rect(5, 21, 2, 4, sh).rect(17, 21, 2, 4, shS).rect(5, 25, 2, 2, sk).rect(17, 25, 2, 2, skS);
    if (!o.plain) b.rect(9, 20, 6, 2, ap).rect(8, 22, 8, 6, ap).rect(14, 22, 2, 6, apS).rect(10, 24, 4, 2, apS).rect(7, 22, 10, 1, apS);
    else b.rect(10, 20, 4, 1, skS).rect(7, 27, 10, 1, '#3a3450');
    b.rect(9, 28, 2, 1, '#3a3450').rect(13, 28, 2, 1, '#3a3450').rect(8, 29, 3, 1, '#2b2538').rect(13, 29, 3, 1, '#2b2538');

    // หัว
    b.ell(12.4, 13.3, 7.3, 6.5, skS).ell(12, 12.8, 7.2, 6.3, sk);
    b.rect(4, 13, 1, 2, sk).rect(19, 13, 1, 2, skS);

    // หน้า
    const E = '#2a1a30';
    if (blink) b.rect(8, 14, 2, 1, E).rect(14, 14, 2, 1, E);
    else b.rect(8, 12, 2, 3, E).rect(14, 12, 2, 3, E).set(8, 12, '#ffffff').set(14, 12, '#ffffff');
    const bl = mix(sk, '#ff6b81', .45);
    b.rect(6, 15, 2, 1, bl).rect(16, 15, 2, 1, bl);
    b.dots([10, 15, 13, 15], '#7a3040').rect(11, 16, 2, 1, '#7a3040');

    // ผมด้านหน้า
    const fringe = (y, xs) => xs.forEach(x => b.set(x, y, hc));
    if (hair === 'curly') {
      [[6, 9], [9, 6.6], [12, 6], [15, 6.6], [18, 9], [5.2, 12], [18.8, 12]].forEach(([x, y]) => b.ell(x, y, 2.5, 2.5, hc));
      b.ell(12, 9.5, 7, 3.5, hc, (x, y) => y <= 10).dots([9, 6, 13, 5, 16, 7, 6, 9], hcL);
    } else {
      b.ell(12, 10, 7.9, 5.4, hc, (x, y) => y <= 10);
      if (hair === 'bob') { b.rect(4, 9, 2, 10, hc).rect(18, 9, 2, 10, hc); fringe(11, [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]); }
      else if (hair === 'spiky') { fringe(11, [6, 8, 9, 11, 12, 14, 15, 17]); if (hat === 'none') b.dots([7, 4, 8, 3, 8, 4, 11, 2, 12, 2, 11, 3, 12, 3, 15, 3, 16, 4, 16, 3], hc); }
      else { fringe(11, [6, 7, 9, 10, 12, 13, 15, 16, 17]); b.rect(5, 10, 1, 4, hc).rect(18, 10, 1, 4, hc); }
      b.rect(8, 6, 4, 1, hcL);
    }

    // หมวก
    if (hat === 'toque') {
      const W = '#fbf7ef', S = '#e2d8cb';
      b.ell(7.5, 4, 3.4, 3.2, W).ell(12, 2.8, 3.8, 3, W).ell(16.5, 4, 3.4, 3.2, W);
      b.rect(6, 5, 12, 4, W).rect(6, 8, 12, 1, S).rect(9, 5, 1, 3, S).rect(14, 5, 1, 3, S).dots([10, 1, 6, 3], '#ffffff');
    } else if (hat === 'bandana') {
      const c = o.hatCol || ap, cS = dark(c, .3), cL = lite(c, .45);
      b.ell(12, 9.6, 8, 5, c, (x, y) => y <= 9).rect(4, 9, 16, 2, cS);
      b.ell(20.5, 10, 1.6, 1.4, c).dots([21, 12, 22, 12, 22, 13], cS).dots([8, 7, 12, 6, 16, 7, 10, 8, 14, 8], cL);
    } else if (hat === 'cap') {
      const c = o.hatCol || ap;
      b.ell(12, 9, 7.8, 4.6, c, (x, y) => y <= 9).rect(3, 9, 18, 2, dark(c, .22)).rect(3, 10, 18, 1, dark(c, .4));
      b.rect(11, 6, 2, 2, '#fff4d6').rect(8, 6, 2, 1, lite(c, .35));
    }
    return b.outline().canvas();
  }
  const chefCache = {};
  function resolveChef(p) {
    return {
      skin: CHEF.skins[p.skin | 0], hair: CHEF.hairs[p.hair | 0], hairCol: CHEF.hairCols[p.hairCol | 0],
      hat: CHEF.hats[p.hat | 0], apron: CHEF.aprons[p.apron | 0], plain: !!p.plain
    };
  }
  function chefFrames(p) {
    const k = JSON.stringify(p);
    if (!chefCache[k]) { const o = resolveChef(p); chefCache[k] = [drawChef(o, false), drawChef(o, true)]; }
    return chefCache[k];
  }
  const PRESETS = [
    { skin: 0, hair: 0, hairCol: 0, hat: 0, apron: 0 },
    { skin: 1, hair: 2, hairCol: 1, hat: 1, apron: 1 },
    { skin: 2, hair: 4, hairCol: 0, hat: 2, apron: 2 },
    { skin: 1, hair: 1, hairCol: 2, hat: 3, apron: 3 },
    { skin: 3, hair: 3, hairCol: 0, hat: 1, apron: 4 },
    { skin: 0, hair: 5, hairCol: 3, hat: 3, apron: 5 },
    { skin: 2, hair: 0, hairCol: 1, hat: 0, apron: 6 }
  ];

  /* ---------- อาหาร 7 เมนู (ไอคอน 24×24) ---------- */
  const FOOD = {
    moo(b) {
      b.line(1, 22, 22, 1, '#dcb56a').line(2, 22, 22, 2, '#b88d46');
      [[7, 16], [11.5, 11.5], [16, 7]].forEach(([x, y]) => {
        b.ell(x + .5, y + .5, 3.8, 3.6, '#7a3418').ell(x, y, 3.6, 3.4, '#b45a2a').ell(x - 1, y - 1, 2, 1.6, '#d9893f');
        b.set(x - 2, y - 2, '#ffd8a0').dots([x + 1, y - 1, x - 1, y + 1, x + 2, y + 1], '#6a2a14');
      });
    },
    burger(b) {
      b.ell(12, 19, 9.5, 2.6, '#c97a32', (x, y) => y >= 18).rect(3, 17, 18, 2, '#e39a48');
      b.ell(12, 16, 10, 1.8, '#5e321d').rect(3, 15, 18, 2, '#6e3c22').dots([5, 15, 9, 16, 14, 15, 18, 16], '#8a5132');
      b.rect(3, 14, 18, 1, '#ffcc3d').dots([5, 15, 6, 15, 6, 16, 15, 15, 16, 15, 16, 16], '#ffcc3d');
      for (let x = 2; x <= 21; x++) { b.set(x, 13, x % 3 === 0 ? '#4c9e36' : '#6cc24a'); if (x % 3 !== 1) b.set(x, 12, '#7fd85a'); }
      b.rect(4, 11, 16, 1, '#e24a3b');
      b.ell(12, 8, 9.6, 5.4, '#e8a050', (x, y) => y <= 10).ell(10, 6, 5, 2.4, '#f5be72', (x, y) => y <= 7);
      b.dots([7, 5, 11, 4, 15, 5, 9, 8, 13, 7, 17, 8], '#fff3d2');
    },
    kaprao(b) {
      b.ell(12, 17.5, 11, 4.4, '#c8d2dc').ell(12, 17, 10.6, 3.9, '#eef3f7').ell(12, 17.4, 8, 2.6, '#dde5ec');
      b.ell(16.5, 15.5, 5, 2.8, '#7a4528').dots([14, 15, 16, 14, 18, 15, 17, 16, 15, 16, 19, 14], '#9a5a34').dots([13, 14, 15, 15, 18, 16], '#4a2414');
      b.ell(14.5, 13, 1.6, 1, '#3f9b3a').ell(18.5, 13.6, 1.6, 1, '#2f8a35').set(20, 15, '#d81f26').set(19, 16, '#d81f26');
      b.ell(9, 13.6, 6.2, 4.4, '#fbfaf3', (x, y) => y <= 16).dots([6, 12, 8, 14, 11, 13, 7, 15, 10, 15, 5, 14], '#e6e1d2');
      b.ell(9, 10, 4.6, 2.2, '#fffdf6').dots([5, 10, 13, 10, 6, 11, 12, 9], '#e3b25e').ell(9.2, 9.6, 1.8, 1.3, '#ffb21f').set(8, 9, '#ffe08a');
    },
    somtam(b) {
      b.ell(12, 17.5, 11, 4.4, '#b98a52').ell(12, 17, 10.6, 3.9, '#e9dcc4');
      b.ell(12, 13.5, 8, 4.2, '#a9d86a');
      for (let i = 0; i < 22; i++) { const x = 5 + (i * 7) % 14, y = 11 + (i * 5) % 6, c = i % 2 ? '#d6f09a' : '#86bf4c'; b.set(x, y, c).set(x + 1, y, c); }
      b.ell(8, 12, 2.1, 1.5, '#e8483b').set(7, 11, '#ff8a7a').ell(15.5, 11, 2.1, 1.5, '#e8483b').set(15, 10, '#ff8a7a');
      b.line(10, 10, 16, 15, '#4f9a3a').dots([11, 15, 13, 14, 9, 15, 17, 13], '#d8a65e').dots([18, 11, 19, 12], '#d81f26');
      b.ell(19.5, 15.5, 1.8, 1.4, '#c6e86b').set(19, 15, '#f4ffd0');
    },
    sushi(b) {
      b.rect(1, 17, 22, 3, '#c88d50').rect(1, 17, 22, 1, '#e0aa6c').rect(3, 20, 3, 2, '#8a5a30').rect(18, 20, 3, 2, '#8a5a30');
      b.ell(7, 14.4, 4.6, 2.6, '#f6f4ea').dots([4, 15, 7, 16, 9, 15], '#e0ddd0');
      b.ell(7, 12.4, 5.2, 2.2, '#ff8a5c').dots([4, 12, 6, 11, 8, 12, 10, 11], '#ffd3bd').ell(6, 11.6, 2, .8, '#ffa47c');
      b.ell(17, 12.5, 4.2, 4.2, '#1f3a2c').ell(17, 12.5, 3, 3, '#f6f4ea').ell(17, 12.5, 1.4, 1.4, '#ff8a5c').set(18, 13, '#7cc86a');
      b.ell(12.5, 15.5, 1.4, 1, '#8bd05a');
    },
    tomyum(b) {
      b.ell(12, 15, 10.4, 6.6, '#a8432f', (x, y) => y >= 13).ell(12, 15, 10, 6.2, '#c8553d', (x, y) => y >= 13).dots([5, 16, 7, 18, 10, 19], '#e07a5a');
      b.rect(1, 12, 22, 2, '#e07a5a').rect(1, 12, 22, 1, '#f0a07a');
      b.ell(12, 12.4, 9.4, 2.2, '#e8571f').dots([6, 12, 10, 13, 14, 12, 17, 13, 8, 13], '#ffb13d');
      b.ell(7.5, 11.2, 2.6, 1.3, '#ff9a6b').dots([5, 10, 4, 10], '#ff7a4a').ell(15.5, 11.6, 2.6, 1.3, '#ff9a6b').set(18, 11, '#ff7a4a');
      b.line(10, 12, 12, 7, '#cfe39a').ell(18.5, 11.2, 1.6, .9, '#3c8a3a').dots([12, 12, 13, 12], '#d81f26').ell(11, 11.7, 1.2, .8, '#efe1bf');
      b.rect(8, 21, 8, 1, '#7a2e20');
    },
    cake(b) {
      b.ell(12, 20, 11, 2.4, '#d8e2ec').ell(12, 19.6, 10.4, 1.9, '#eef3f7');
      b.rect(3, 11, 18, 8, '#fff0dc').ell(12, 18.6, 9, 1.4, '#fff0dc');
      b.rect(3, 14, 18, 1, '#f07fa0').rect(3, 16, 18, 1, '#f2d39a').rect(18, 11, 3, 8, '#f2dcc2');
      b.ell(12, 11, 9, 2.8, '#ffc9da').ell(11, 10.4, 6, 1.6, '#ffdbe6');
      b.dots([4, 12, 4, 13, 8, 12, 13, 12, 13, 13, 17, 12, 19, 12, 19, 13], '#ffc9da');
      [[7.5, 8.4], [12, 7.6], [16.5, 8.4]].forEach(([x, y]) => b.ell(x, y, 1.8, 1.6, '#e8343f').set(x - 1, y - 1, '#ff8a8f').set(x, y - 2, '#4caf50'));
      b.ell(10, 9.6, 1.3, .9, '#ffffff').ell(14.2, 9.6, 1.3, .9, '#ffffff');
    }
  };
  const iconCache = {};
  function icon(key) {
    if (!iconCache[key]) { const b = new Buf(26, 26, 1); FOOD[key](b); iconCache[key] = b.outline().canvas(); }
    return iconCache[key];
  }

  const MENUS = [
    { key: 'moo', name: 'หมูปิง', stars: 1, time: 10, pts: 60, color: '#e5584f', steps: 'ย่างทีละไม้ แตะพลิกตอนขึ้นว่าพลิกเลย ครบ 2 ไม้', skill: 'เตาถ่านทองคำ: ย่าง 1 ไม้ ได้ 2 ไม้ นาน 3 รอบ' },
    { key: 'burger', name: 'แฮมเบอร์เกอร์', stars: 2, time: 15, pts: 70, color: '#f2a33a', isNew: true, steps: 'เลื่อนจานรับวัตถุดิบที่ตกลงมา ตามลำดับในบิล', skill: 'บิลยักษ์: รับผิดชิ้นไม่เสียแต้ม และได้ 2 จาน นาน 3 รอบ' },
    { key: 'kaprao', name: 'ข้าวผัดกะเพรา', stars: 2, time: 15, pts: 62, color: '#4fae68', steps: 'ใส่วัตถุดิบตามลำดับ แล้วปัดนิ้วผัดเป็นวงกลม', skill: 'กระทะไฟลุก: ผัดได้เพอร์เฟกต์อัตโนมัติ 2 รอบ' },
    { key: 'somtam', name: 'ส้มตำ', stars: 2, time: 15, pts: 70, color: '#f27ba6', steps: 'แตะตำครกให้ตรงจังหวะ 8 ครั้ง', skill: 'ครกทองคำ: ตำ 1 ครั้งนับเป็น 2' },
    { key: 'sushi', name: 'ซูชิ', stars: 3, time: 20, pts: 80, color: '#3d8bd9', isNew: true, steps: 'กดค้างปั้นข้าว 3 คำ แล้วปัดหั่นโรลให้เท่ากัน', skill: 'มีดเชฟซามูไร: หั่นตรงเป๊ะอัตโนมัติ และปั้นข้าวง่ายขึ้น' },
    { key: 'tomyum', name: 'ต้มยำกุ้ง', stars: 3, time: 20, pts: 85, color: '#9a6ad6', steps: 'จำสูตร 5 อย่าง ใส่ตามลำดับ แล้วคุมไฟ', skill: 'สูตรลับยาย: มีลำดับวัตถุดิบโชว์ให้ดู' },
    { key: 'cake', name: 'เค้กสตรอว์เบอร์รี', stars: 4, time: 28, pts: 100, color: '#2fb5ad', steps: 'ตีแป้ง ตั้งอุณหภูมิเตา แล้วบีบครีมตามแบบ', skill: 'เตาอบอัจฉริยะ: ตั้งอุณหภูมิคลาดได้ 10 องศาโดยไม่เสียแต้ม' }
  ];

  /* ---------- ดาวความยาก 5×5 ---------- */
  function star(c, x, y, col) {
    ['..#..', '#####', '.###.', '.#.#.', '#...#'].forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') P(c, x + i, y + j, 1, 1, col); }));
  }

  /* ---------- แมวส้มนอนหน้าร้าน ---------- */
  function catSprite() {
    const b = new Buf(18, 13, 1), c = '#f2a33a', d = '#c97a22';
    b.ell(7, 8, 5, 3.4, c).ell(12, 5.4, 3.2, 2.8, c).dots([10, 2, 10, 3, 11, 3, 14, 2, 14, 3, 13, 3], c);
    b.dots([11, 5, 14, 5], '#2a1a30').set(12, 6, '#ff8a9a').dots([4, 6, 6, 6, 8, 6, 5, 9], d).rect(5, 10, 2, 1, c).rect(9, 10, 2, 1, c);
    return b.outline().canvas();
  }

  /* ---------- ฉากตลาดนัดยามเย็น (จอครู) ---------- */
  function market(cv, opts) {
    opts = opts || {}; const EXT = opts.ext | 0;
    const W = 480, H = 270;
    cv._h = H + EXT;
    const back = mk(W, H), front = mk(W, H), lo = mk(W, H);
    const B = back.getContext('2d'), F = front.getContext('2d'), L = lo.getContext('2d'), X = cv.getContext('2d');
    let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

    // ท้องฟ้าไล่สีแบบแถบ + dither
    const SKY = [[0, '#130f33'], [30, '#2a1d5e'], [60, '#5b2d78'], [88, '#a33f6e'], [110, '#e2654f'], [130, '#ffae55'], [271, '#ffc874']];
    const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const sun = { x: 304, y: 100, r: 30 };
    const im = B.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      let i = 0; while (SKY[i + 1][0] <= y) i++;
      const [y0, a] = SKY[i], [y1, bcol] = SKY[i + 1], q = (y - y0) / (y1 - y0) * 4;
      for (let x = 0; x < W; x++) {
        const lv = Math.min(4, Math.floor(q) + ((q % 1) > BY[(y & 3) * 4 + (x & 3)] / 16 ? 1 : 0));
        let c = mix(a, bcol, lv / 4);
        const dx = x + .5 - sun.x, dy = y + .5 - sun.y, rel = y - sun.y;
        if (dx * dx + dy * dy <= sun.r * sun.r) {
          const gap = rel > -4 && ((rel + 4) % 7) < 1 + (rel + 4) / 12;
          if (!gap) c = mix('#fff4c4', '#ff9a3a', Math.round((y - sun.y + sun.r) / (2 * sun.r) * 4) / 4);
        }
        const p = rgb(c), o = (y * W + x) * 4;
        im.data[o] = p[0]; im.data[o + 1] = p[1]; im.data[o + 2] = p[2]; im.data[o + 3] = 255;
      }
    }
    B.putImageData(im, 0, 0);

    // เมฆ
    [[30, 52, 74], [150, 34, 52], [380, 40, 92], [214, 78, 64], [410, 86, 50], [70, 90, 40]].forEach(([x, y, w]) => {
      P(B, x + 8, y, w - 16, 1, '#7d3f80'); P(B, x + 3, y + 1, w - 6, 2, '#94498a'); P(B, x, y + 3, w, 1, '#c4607c'); P(B, x + 5, y + 4, w - 12, 1, '#ff9f7a');
    });
    const stars = Array.from({ length: 46 }, () => [rnd() * W | 0, rnd() * 56 | 0, rnd() * 6.28]);

    // ปรางค์วัดไกล ๆ + เจดีย์
    const TEM = '#4a2a62';
    [[138, 112, 28, 40], [142, 100, 20, 12], [145, 90, 14, 10], [148, 80, 8, 10], [150, 66, 4, 14], [151, 54, 2, 12]].forEach(r => P(B, r[0], r[1], r[2], r[3], TEM));
    [[132, 120, 4, 32], [168, 120, 4, 32]].forEach(r => P(B, r[0], r[1], r[2], r[3], TEM));
    for (let y = 0; y < 14; y++) { const w = Math.round(Math.sqrt(1 - ((y - 7) / 7.5) ** 2) * 10); P(B, 430 - w, 92 + y, w * 2, 1, TEM); }
    P(B, 428, 74, 4, 18, TEM); P(B, 429, 66, 2, 8, TEM); P(B, 418, 106, 24, 40, TEM);

    // ตึกแถว (เงามืด) + หน้าต่างไฟ
    const windows = [];
    let x = 0;
    while (x < W) {
      const w = 12 + (rnd() * 18 | 0), top = 92 + (rnd() * 26 | 0);
      P(B, x, top, w, 200 - top, '#33204e'); P(B, x, top, w, 1, '#5a3470');
      if (rnd() < .4) { P(B, x + 2, top - 5, w - 4, 5, '#33204e'); P(B, x + 3, top - 7, 2, 2, '#33204e'); }
      for (let wy = top + 4; wy < 150; wy += 6) for (let wx = x + 2; wx < x + w - 2; wx += 4) if (rnd() < .2) { const c = rnd() < .5 ? '#ffcf6a' : '#ffa04a'; P(B, wx, wy, 2, 2, c); windows.push([wx + 1, wy + 1, c]); }
      x += w + (rnd() * 3 | 0);
    }

    // หลังคาทรงไทย มีช่อฟ้า
    [[75, 122, 46], [207, 128, 40], [273, 118, 52], [405, 126, 44], [468, 132, 36]].forEach(([cx, ay, w]) => {
      for (let y = 0; y < 26; y++) { const hw = Math.round(3 + Math.pow(y / 25, 1.6) * (w / 2)); P(B, cx - hw, ay + y, hw * 2, 1, '#4a2450'); P(B, cx - hw, ay + y, 2, 1, '#d99a3e'); P(B, cx + hw - 2, ay + y, 2, 1, '#d99a3e'); }
      P(B, cx - 1, ay - 7, 2, 7, '#e8b04a'); P(B, cx + 1, ay - 9, 1, 3, '#e8b04a'); P(B, cx + 2, ay - 10, 1, 2, '#e8b04a');
      [-1, 1].forEach(d => { const ex = cx + d * (w / 2 + 2); P(B, ex - 1, ay + 24, 3, 2, '#e8b04a'); P(B, ex + d * 2 - 1, ay + 21, 2, 3, '#e8b04a'); });
      P(B, cx - w / 2 + 4, ay + 26, w - 8, 50, '#3c1e44');
      for (let k = 0; k < 4; k++) { const wx = cx - w / 2 + 8 + k * ((w - 16) / 3.4); P(B, wx, ay + 32, 3, 8, '#ffb35a'); P(B, wx, ay + 35, 3, 1, '#7a3a3a'); windows.push([wx + 1, ay + 36, '#ffb35a']); }
    });
    // ต้นมะพร้าว
    [[6, 96, 8], [92, 82, -5], [262, 90, 6], [352, 76, -7], [474, 86, -9]].forEach(([x, top, lean]) => {
      for (let y = top; y < 200; y++) { const t = (y - top) / (200 - top), xx = x + Math.round(lean * (1 - t) * (1 - t)); P(B, xx - 1, y, 3, 1, (y % 5) ? '#2a1740' : '#3c2254'); }
      const hx = x + lean, hy = top;
      [[-1, -.55], [1, -.55], [-1.25, .1], [1.25, .1], [-.6, -.9], [.6, -.9]].forEach(([dx, dy]) => {
        for (let k = 0; k < 22; k++) { const px = hx + dx * k, py = hy + dy * k + k * k * .045; P(B, px, py, 2, 2, '#241a44'); if (k % 2) P(B, px, py + 2, 1, 2 + (k < 16 ? 2 : 0), '#241a44'); if (k % 5 === 0) P(B, px, py - 1, 2, 1, '#6a3a6a'); }
      });
      P(B, hx - 3, hy + 1, 3, 3, '#5a3a28'); P(B, hx + 1, hy + 2, 3, 3, '#6a4630');
    });

    // เสาไฟฟ้า + สายไฟ (บรรยากาศไทย)
    [[196, 58], [404, 62]].forEach(([px, py]) => { P(B, px, py, 3, 180, '#241838'); P(B, px - 8, py + 6, 19, 2, '#241838'); });
    const sag = (x0, y0, x1, y1, s, col, ctx) => { for (let xx = x0; xx <= x1; xx++) { const t = (xx - x0) / (x1 - x0); P(ctx, xx, y0 + (y1 - y0) * t + s * 4 * t * (1 - t), 1, 1, col); } };
    sag(0, 70, 196, 64, 8, '#1a1230', B); sag(196, 64, 404, 68, 10, '#1a1230', B); sag(404, 68, 480, 64, 5, '#1a1230', B);
    sag(0, 76, 196, 70, 10, '#1a1230', B); sag(196, 70, 404, 74, 12, '#1a1230', B);

    // ไฟระย้า 2 สาย
    const bulbs = [], BC = ['#ffe8a0', '#ffb35a', '#ff8fa8', '#a8f0ff', '#fff3c8'];
    [[[0, 120, 240, 360, 480], 6, 24], [[-60, 100, 260, 420, 540], 30, 16]].forEach(([xs, y0, s], li) => {
      for (let k = 0; k < xs.length - 1; k++) {
        for (let xx = Math.max(0, xs[k]); xx <= Math.min(W - 1, xs[k + 1]); xx++) {
          const t = (xx - xs[k]) / (xs[k + 1] - xs[k]), yy = y0 + s * 4 * t * (1 - t);
          P(B, xx, yy, 1, 1, '#1a1230');
          if ((xx + li * 5) % 12 === 0) bulbs.push({ x: xx - 1, y: Math.round(yy) + 1, c: BC[(bulbs.length) % BC.length] });
        }
      }
    });

    // ร้าน 7 ร้าน
    const stalls = MENUS.map((m, i) => ({ m, x: 11 + i * 66, chef: chefFrames(PRESETS[i]) }));
    stalls.forEach(({ m, x }) => {
      const col = m.color;
      P(B, x + 1, 140, 3, 96, '#3e3456'); P(B, x + 1, 140, 1, 96, '#5a4e78'); P(B, x + 58, 140, 3, 96, '#3e3456'); P(B, x + 58, 140, 1, 96, '#5a4e78');
      const wall = mix(dark(col, .7), '#1d1433', .35);
      P(B, x + 4, 155, 54, 46, wall);
      for (let yy = 159; yy < 200; yy += 6) P(B, x + 4, yy, 54, 1, dark(wall, .25));
      P(B, x + 7, 176, 48, 2, '#6b4a3a'); P(B, x + 7, 178, 48, 1, '#4a3028');
      for (let k = 0; k < 6; k++) { const jc = ['#e8b04a', '#d9473f', '#7cc86a', '#f2f2e8', '#c86aa0', '#5ab0e0'][(k + m.stars) % 6], jx = x + 9 + k * 8; P(B, jx, 170, 4, 6, jc); P(B, jx, 169, 4, 1, '#cfc6b8'); P(B, jx + 1, 171, 1, 3, lite(jc, .5)); }
      // ป้ายร้าน
      P(B, x + 16, 134, 2, 6, '#3e3456'); P(B, x + 44, 134, 2, 6, '#3e3456');
      P(B, x + 12, 104, 38, 32, '#4a2e1e'); P(B, x + 13, 105, 36, 30, '#7a5034'); P(B, x + 15, 107, 32, 26, '#fff1dc');
      B.drawImage(icon(m.key), x + 18, 107);
      // กันสาดลายทาง
      for (let k = 0; k < 60; k++) {
        const c = Math.floor(k / 6) % 2 ? '#fff1dc' : col, xx = x + 1 + k;
        P(B, xx, 140, 1, 14, c); P(B, xx, 140, 1, 1, lite(c, .4)); P(B, xx, 152, 1, 2, dark(c, .22));
      }
      for (let seg = 0; seg < 10; seg++) {
        const c = seg % 2 ? '#fff1dc' : col, sx = x + 1 + seg * 6;
        P(B, sx, 154, 6, 1, dark(c, .22)); P(B, sx + 1, 155, 4, 1, dark(c, .22)); P(B, sx + 2, 156, 2, 1, dark(c, .3));
      }
      P(B, x + 9, 157, 1, 5, '#1a1230');
    });

    // ชั้นหน้า: เคาน์เตอร์ อุปกรณ์ พื้น เก้าอี้
    P(F, 0, 236, W, 34, '#2b2340'); P(F, 0, 236, W, 2, '#3d3358');
    for (let xx = 0; xx < W; xx += 18) P(F, xx, 238, 1, 32, '#241d36');
    P(F, 0, 252, W, 1, '#241d36');
    stalls.forEach(({ m, x }, i) => {
      const col = m.color;
      P(F, x, 198, 62, 2, '#d6a774'); P(F, x, 200, 62, 1, '#9a6a44'); P(F, x + 1, 201, 60, 35, '#7a4e32');
      for (let k = 1; k < 6; k++) P(F, x + 1 + k * 10, 201, 1, 35, '#64402a');
      P(F, x + 1, 207, 60, 10, col); P(F, x + 1, 207, 60, 1, lite(col, .35)); P(F, x + 1, 216, 60, 1, dark(col, .3));
      const n = m.stars, sx = x + 31 - (n * 7 - 2) / 2;
      for (let k = 0; k < n; k++) star(F, sx + k * 7, 209, '#fff1dc');
      P(F, x + 1, 234, 60, 2, '#3a2434');
      if (m.key === 'moo') {
        P(F, x + 8, 190, 46, 8, '#34343f'); P(F, x + 8, 190, 46, 1, '#5a5a68'); P(F, x + 9, 191, 44, 2, '#1c1214');
        for (let k = 0; k < 4; k++) { const kx = x + 12 + k * 10; P(F, kx - 3, 188, 3, 1, '#dcb56a'); P(F, kx, 186, 7, 4, '#9a4a22'); P(F, kx, 186, 7, 1, '#c8743a'); P(F, kx + 2, 187, 1, 3, '#6a2a14'); }
      } else if (m.key === 'burger') {
        P(F, x + 6, 192, 38, 6, '#3a3a46'); P(F, x + 6, 191, 38, 1, '#8a8a98');
        [[11, 0], [26, 1]].forEach(([dx, ch]) => { P(F, x + dx, 188, 10, 3, '#6a3a22'); P(F, x + dx, 188, 10, 1, '#8a5132'); if (ch) { P(F, x + dx, 187, 10, 1, '#ffcc3d'); P(F, x + dx + 2, 188, 2, 1, '#ffcc3d'); } });
        for (let k = 0; k < 3; k++) { P(F, x + 47, 194 - k * 4, 10, 3, '#e8a050'); P(F, x + 48, 193 - k * 4, 8, 1, '#f5be72'); P(F, x + 47, 196 - k * 4, 10, 1, '#c97a32'); }
      } else if (m.key === 'kaprao') {
        P(F, x + 17, 194, 28, 4, '#30303c'); P(F, x + 17, 194, 28, 1, '#5a5a68');
        for (let r = 0; r < 6; r++) { const w = 28 - r * 4; P(F, x + 31 - w / 2, 185 + r, w, 1, r ? '#2b2b36' : '#6a6a7a'); }
        P(F, x + 22, 184, 18, 2, '#7a4528'); P(F, x + 24, 183, 3, 1, '#3f9b3a'); P(F, x + 33, 183, 3, 1, '#3f9b3a'); P(F, x + 29, 183, 2, 1, '#fffdf6');
        P(F, x + 44, 186, 10, 2, '#5a3a26');
      } else if (m.key === 'somtam') {
        for (let r = 0; r < 12; r++) { const w = 18 - Math.round(r / 2); P(F, x + 31 - w / 2, 186 + r, w, 1, r === 0 ? '#c87a44' : r < 3 ? '#a85f34' : '#94502a'); }
        P(F, x + 25, 186, 12, 1, '#5a2e18');
        P(F, x + 5, 190, 14, 8, '#b8893c'); for (let k = 0; k < 4; k++) P(F, x + 5, 191 + k * 2, 14, 1, '#9a6f2c');
        P(F, x + 7, 186, 5, 4, '#8bc34a'); P(F, x + 12, 187, 5, 4, '#7ab33a'); P(F, x + 8, 186, 2, 1, '#c6e88a');
        P(F, x + 44, 192, 10, 6, '#e9dcc4'); P(F, x + 45, 191, 8, 2, '#a9d86a'); P(F, x + 47, 191, 2, 1, '#e8483b');
      } else if (m.key === 'sushi') {
        P(F, x + 7, 182, 48, 16, '#e8f6ff'); P(F, x + 8, 183, 46, 15, '#35607e'); P(F, x + 8, 194, 46, 2, '#c88d50');
        for (let k = 0; k < 7; k++) { const sx = x + 10 + k * 6; P(F, sx, 191, 4, 3, '#f6f4ea'); P(F, sx, 190, 4, 1, k % 3 === 2 ? '#ffd23a' : k % 2 ? '#ff8a5c' : '#e2414f'); }
        for (let k = 0; k < 6; k++) { const sx = x + 12 + k * 7; P(F, sx, 186, 4, 3, '#1f3a2c'); P(F, sx + 1, 187, 2, 1, '#f6f4ea'); }
        for (let d = 0; d < 9; d++) P(F, x + 40 + d, 183 + d, 1, 1, '#9fd0ea');
      } else if (m.key === 'tomyum') {
        P(F, x + 20, 195, 24, 3, '#30303c');
        P(F, x + 18, 181, 28, 14, '#a7adbb'); P(F, x + 40, 181, 6, 14, '#858b9a'); P(F, x + 20, 183, 2, 10, '#dfe3ea'); P(F, x + 16, 180, 32, 2, '#dfe3ea');
        P(F, x + 14, 184, 3, 2, '#5a5a68'); P(F, x + 47, 184, 3, 2, '#5a5a68'); P(F, x + 36, 171, 2, 10, '#8a8a98'); P(F, x + 34, 170, 6, 2, '#8a8a98');
        P(F, x + 6, 192, 9, 6, '#c8553d'); P(F, x + 6, 192, 9, 1, '#e8571f'); P(F, x + 8, 191, 2, 1, '#ff9a6b');
      } else if (m.key === 'cake') {
        P(F, x + 7, 182, 48, 16, '#ffe6f0'); P(F, x + 8, 183, 46, 15, '#6a3a5e'); P(F, x + 8, 195, 46, 1, '#d8e2ec');
        P(F, x + 22, 187, 18, 8, '#fff0dc'); P(F, x + 22, 186, 18, 2, '#ffc9da'); P(F, x + 22, 190, 18, 1, '#f07fa0');
        [[25, 184], [30, 183], [35, 184]].forEach(([dx, dy]) => { P(F, x + dx, dy, 2, 2, '#e8343f'); P(F, x + dx, dy - 1, 1, 1, '#4caf50'); });
        [[11, 0], [46, 0]].forEach(([dx]) => { P(F, x + dx, 191, 6, 4, '#c98d4a'); P(F, x + dx, 189, 6, 2, '#ffdbe6'); P(F, x + dx + 2, 188, 2, 1, '#e8343f'); });
        for (let d = 0; d < 9; d++) P(F, x + 42 + d, 183 + d, 1, 1, '#ffd0e4');
      }
    });
    // เก้าอี้พลาสติก + โต๊ะพับ
    [[30, 248, '#d9473f'], [76, 252, '#3d7fd0'], [168, 250, '#3d7fd0'], [214, 247, '#d9473f'], [340, 251, '#4fae68'], [384, 248, '#d9473f'], [446, 252, '#3d7fd0']].forEach(([sx, sy, c]) => {
      P(F, sx, sy, 12, 2, c); P(F, sx, sy, 12, 1, lite(c, .35)); P(F, sx + 1, sy + 2, 2, 10, dark(c, .2)); P(F, sx + 9, sy + 2, 2, 10, dark(c, .2)); P(F, sx + 1, sy + 7, 10, 1, dark(c, .3));
    });
    [[104, 244], [260, 246]].forEach(([tx, ty]) => { P(F, tx, ty, 44, 3, '#d8dde6'); P(F, tx, ty + 3, 44, 1, '#8a90a0'); P(F, tx + 3, ty + 4, 2, 14, '#8a90a0'); P(F, tx + 39, ty + 4, 2, 14, '#8a90a0'); P(F, tx + 10, ty - 3, 5, 3, '#f4f4f4'); P(F, tx + 28, ty - 4, 4, 4, '#ffcf6a'); });
    // ของแขวนใต้กันสาด ป้ายราคา กระถางต้นไม้ ลังผัก
    stalls.forEach(({ m, x }, i) => {
      const hang = { moo: ['#f2ead8', '#d81f26'], burger: ['#e8a050', '#ffcc3d'], kaprao: ['#d81f26', '#3f9b3a'], somtam: ['#ffd23a', '#8bc34a'], sushi: ['#e2414f', '#f2ead8'], tomyum: ['#d81f26', '#cfe39a'], cake: ['#ff8fb0', '#fff1dc'] }[m.key];
      [[50, 0], [55, 1]].forEach(([dx, k]) => { P(B, x + dx + 1, 157, 1, 3 + k * 2, '#1a1230'); for (let j = 0; j < 3; j++) { P(B, x + dx, 160 + k * 2 + j * 3, 3, 3, hang[(j + k) % 2]); P(B, x + dx, 160 + k * 2 + j * 3, 1, 1, lite(hang[(j + k) % 2], .5)); } });
      // ป้ายราคากระดานดำ
      P(F, x + 5, 221, 20, 12, '#d6a774'); P(F, x + 6, 222, 18, 10, '#2a3b34');
      for (let k = 0; k < 3; k++) { P(F, x + 8, 224 + k * 3, 8 - (k + i) % 3, 1, '#e8f0e0'); P(F, x + 19, 224 + k * 3, 3, 1, '#ffd23a'); }
      // ลังวัตถุดิบ
      P(F, x + 38, 225, 18, 9, '#b8893c'); P(F, x + 38, 228, 18, 1, '#7a5a24'); P(F, x + 38, 231, 18, 1, '#7a5a24');
      for (let k = 0; k < 5; k++) { const c = hang[k % 2]; P(F, x + 39 + k * 3, 222 + (k % 2), 4, 4, c); P(F, x + 40 + k * 3, 222 + (k % 2), 1, 1, lite(c, .5)); }
    });
    for (let i = 0; i <= 7; i++) {
      const px = 3 + i * 66;
      P(F, px, 232, 10, 8, '#c8653d'); P(F, px - 1, 231, 12, 2, '#e07a4a'); P(F, px + 2, 240, 6, 1, '#7a3a24');
      [[0, 224, 4], [4, 219, 4], [7, 225, 4], [3, 227, 5]].forEach(([dx, y, w], k) => { P(F, px + dx - 1, y, w, 5, k % 2 ? '#3f8f46' : '#2f7a42'); P(F, px + dx, y, 2, 1, '#8ad06a'); });
      if (i % 2) { P(F, px + 2, 221, 2, 2, '#ff8fb0'); P(F, px + 7, 227, 2, 2, '#ffd23a'); }
    }
    // ผู้คนในตลาด: เดินไปมา แวะซื้อของหน้าร้าน (หยุด มีลูกโป่งเมนู จานลอยจากร้านมาส่ง เหรียญเด้ง) แล้วเดินต่อ
    const PEOPLE = [
      { skin: 1, hair: 1, hairCol: 0, hat: 3, apron: 4 }, { skin: 0, hair: 4, hairCol: 1, hat: 2, apron: 0 }, { skin: 2, hair: 2, hairCol: 0, hat: 3, apron: 1 },
      { skin: 3, hair: 0, hairCol: 0, hat: 3, apron: 2 }, { skin: 1, hair: 5, hairCol: 2, hat: 3, apron: 3 }, { skin: 0, hair: 3, hairCol: 1, hat: 3, apron: 4 },
      { skin: 2, hair: 1, hairCol: 2, hat: 2, apron: 2 }, { skin: 3, hair: 4, hairCol: 0, hat: 3, apron: 0 }, { skin: 1, hair: 2, hairCol: 1, hat: 3, apron: 1 },
      { skin: 0, hair: 5, hairCol: 0, hat: 3, apron: 3 }, { skin: 2, hair: 0, hairCol: 2, hat: 3, apron: 4 }
    ];
    const walkers = PEOPLE.map((p, i) => ({ p: Object.assign({ plain: 1 }, p), f: chefFrames(Object.assign({ plain: 1 }, p)), i, x: (i * 47 + 13) % (W + 40) - 20, v: (i % 2 ? -1 : 1) * (7 + (i * 5) % 7), st: 'walk', want: i % 3 === 2 ? -1 : (i * 3) % 7, bt: 0, dur: 2.6, bag: i % 3 }));
    if (opts.ambient === false) walkers.length = 0;
    // เชฟนักเรียน (ห้องรอของครู): ทุกคนที่เข้าห้องจะโผล่มาเดินในตลาด มีป้ายชื่อ
    const crewMap = {}; let crewSeq = 0;
    function setCrew(list) {
      const seen = {};
      list.forEach(c => {
        seen[c.id] = 1;
        if (crewMap[c.id]) { const o = crewMap[c.id]; o.name = c.n || ''; o.me = !!c.me; if (c.lo !== undefined) { o.lo = c.lo; o.hi = c.hi; } return; }
        const i = 100 + (++crewSeq); let f;
        try { f = chefFrames(Object.assign({}, c.chef, { plain: 1 })); } catch (e) { f = chefFrames(Object.assign({ plain: 1 }, PRESETS[0])); }
        const w = { p: c.chef, f, i, id: c.id, name: c.n || '', crew: true, me: !!c.me, born: 0, x: 60 + Math.random() * (W - 120), v: (Math.random() < .5 ? -1 : 1) * (6 + Math.random() * 6), st: 'walk', want: Math.random() < .55 ? Math.floor(Math.random() * 7) : -1, bt: 0, dur: 2.6, bag: i % 4 };
        if (c.lo !== undefined) { w.lo = c.lo; w.hi = c.hi; w.x = c.lo + Math.random() * (c.hi - c.lo); }
        crewMap[c.id] = w; walkers.push(w);
      });
      Object.keys(crewMap).forEach(id => { if (!seen[id]) { walkers.splice(walkers.indexOf(crewMap[id]), 1); delete crewMap[id]; } });
    }
    const serve = new Array(7).fill(null), coins = [];
    const BAGS = ['#fff1dc', '#ffd23a', '#9be07f', '#ff9ec4'];
    function lifeStep(dt) {
      for (let i = 0; i < 7; i++) if (serve[i]) { serve[i].t += dt; if (serve[i].t > 1.3) serve[i] = null; }
      walkers.forEach(w => {
        if (w.born !== undefined && w.born < 1) w.born += dt;
        if (w.crew) w.age = (w.age || 0) + dt;
        if (w.st === 'walk') {
          w.x += w.v * dt;
          if (w.lo !== undefined) { if (w.x < w.lo) { w.x = w.lo; w.v = Math.abs(w.v); } else if (w.x > w.hi) { w.x = w.hi; w.v = -Math.abs(w.v); } }
          else if (w.x > W + 16 || w.x < -34) { w.x = w.v > 0 ? -30 : W + 14; w.want = Math.random() < .3 ? -1 : Math.floor(Math.random() * 7); }
          if (w.want >= 0 && Math.abs(w.x - (stalls[w.want].x + 17)) < 2 && !serve[w.want]) { w.st = 'buy'; w.bt = 0; w.dur = 2.4 + Math.random() * 1.4; serve[w.want] = { t: 0 }; w.x = stalls[w.want].x + 17; }
        } else {
          w.bt += dt;
          if (w.bt > w.dur) { w.st = 'walk'; w.bag = (w.bag + 1) % 4; coins.push({ x: w.x + 12, y: 226, l: 0 }); w.want = Math.random() < .55 ? Math.min(6, Math.max(0, w.want + (w.v > 0 ? 1 + Math.floor(Math.random() * 2) : -1 - Math.floor(Math.random() * 2)))) : -1; if (w.want === 6 && w.v > 0 && false) w.want = -1; }
        }
      });
      for (let i = coins.length - 1; i >= 0; i--) { coins[i].l += dt; if (coins[i].l > 1) coins.splice(i, 1); }
    }
    // ฟ้ากลางคืน: ค้างคาว ไฟว่าว โคมลอย พลุ เมฆลอย
    const bats = [0, 1, 2, 3].map(i => ({ x: i * 130, y: 18 + i * 9, v: 16 + i * 4, ph: i * 1.7 }));
    const clouds = [{ x: 30, y: 22, w: 54, v: 2.5 }, { x: 250, y: 34, w: 70, v: 1.8 }, { x: 410, y: 16, w: 46, v: 3.2 }];
    const klantern = [{ x: 60, o: 0, v: 5, ph: 0 }, { x: 250, o: 70, v: 4, ph: 2 }, { x: 410, o: 130, v: 6, ph: 4 }];
    const fire = []; let fireT = 1.2;
    const FC = [['#ff5a4a', '#ffd25a'], ['#4fd0ff', '#ffffff'], ['#a0ff7a', '#fff1a0'], ['#ff7ac8', '#ffe0f0'], ['#ffb02a', '#ff5a1f']];
    function skyStep(dt) {
      fireT -= dt; if (fireT <= 0) { fireT = 3.8 + Math.random() * 3.4; const c = FC[Math.floor(Math.random() * FC.length)], cx = Math.random() < .5 ? 16 + Math.random() * 120 : 344 + Math.random() * 120, cy = 14 + Math.random() * 38, ps = [];
        for (let k = 0; k < 30; k++) { const a = k / 30 * 6.2832 + Math.random() * .2, sp = 14 + Math.random() * 20; ps.push({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c: c[k % 2] }); }
        fire.push({ x: cx, y: cy, t: 0, ps }); }
      for (let i = fire.length - 1; i >= 0; i--) { fire[i].t += dt; if (fire[i].t > 1.9) fire.splice(i, 1); }
    }

    const cat = catSprite();

    // ควัน/ไอน้ำ
    const parts = [];
    const S = stalls;
    const emit = [
      { x: S[0].x + 31, y: 184, c: '#d8cfe2', r: 7 }, { x: S[1].x + 24, y: 186, c: '#d8cfe2', r: 3 },
      { x: S[2].x + 31, y: 182, c: '#ece8f4', r: 5 }, { x: S[5].x + 32, y: 178, c: '#f4f2fa', r: 6 }
    ].map(e => Object.assign(e, { acc: 0 }));

    // แถบพื้นถนนต่อจากฉาก (ไว้ให้เมนูอยู่ในเฟรมเดียวกัน)
    const ext = EXT ? mk(W, EXT) : null;
    if (ext) {
      const E = ext.getContext('2d'), row = B.getImageData(0, 266, W, 1).data; let r = 0, g = 0, b = 0; for (let i = 0; i < W; i++) { r += row[i * 4]; g += row[i * 4 + 1]; b += row[i * 4 + 2]; }
      const c0 = '#' + [r, g, b].map(v => Math.round(v / W).toString(16).padStart(2, '0')).join('');
      let sd = 7; const rd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
      for (let y = 0; y < EXT; y++) { const k = Math.min(1, y / (EXT * .9)); P(E, 0, y, W, 1, mix(c0, '#0d0a1a', .25 + .7 * k)); }
      for (let y = 6; y < EXT; y += 9) { P(E, 0, y, W, 1, 'rgba(8,4,20,.35)'); const off = (y / 9 | 0) % 2 ? 0 : 7; for (let x = off; x < W; x += 14) P(E, x, y, 1, 9, 'rgba(8,4,20,.3)'); }
      for (let k = 0; k < 90; k++) P(E, rd() * W | 0, rd() * EXT | 0, 1 + (rd() * 2 | 0), 1, rd() < .5 ? 'rgba(255,200,120,.16)' : 'rgba(150,120,200,.14)');
    }
    function draw(t, dt) {
      const s = fit(cv, W);
      if (dt > 0) { lifeStep(dt); skyStep(dt); }
      L.drawImage(back, 0, 0);
      stars.forEach(([sx, sy, ph]) => { const b = .5 + .5 * Math.sin(t * 2 + ph); if (b > .3) P(L, sx, sy, 1, 1, b > .85 ? '#fff6d8' : '#b9a8e0'); });
      // เมฆลอยช้า ๆ
      clouds.forEach(c => { c.x += c.v * (dt || 0); if (c.x > W + 10) c.x = -c.w - 10; L.globalAlpha = .26; P(L, c.x + 6, c.y + 4, c.w - 12, 3, '#e58ab0'); P(L, c.x, c.y + 7, c.w, 3, '#d97aa8'); P(L, c.x + 12, c.y + 1, c.w * .45, 3, '#f0a0c0'); L.globalAlpha = 1; });
      // พลุ
      fire.forEach(f => { const k = f.t / 1.9; if (f.t < .12) { L.globalAlpha = 1 - f.t / .12; P(L, f.x - 3, f.y - 3, 6, 6, '#ffffff'); }
        f.ps.forEach(p => { const x = f.x + p.vx * f.t, y = f.y + p.vy * f.t + 9 * f.t * f.t; L.globalAlpha = Math.max(0, 1 - k * k); P(L, x, y, k < .6 ? 2 : 1, k < .6 ? 2 : 1, p.c); if (k < .5) { L.globalAlpha *= .4; P(L, x - p.vx * .04, y - p.vy * .04, 1, 1, p.c); } }); L.globalAlpha = 1; });
      // ค้างคาวบินผ่าน
      bats.forEach(b => { b.x += b.v * (dt || 0); if (b.x > W + 12) { b.x = -14; b.y = 14 + Math.random() * 40; } const yy = Math.round(b.y + Math.sin(t * 1.3 + b.ph) * 5), up = Math.sin(t * 14 + b.ph) > 0, xx = Math.round(b.x);
        P(L, xx + 3, yy + 1, 3, 2, '#0f0a22');
        if (up) { P(L, xx, yy, 3, 1, '#0f0a22'); P(L, xx + 6, yy, 3, 1, '#0f0a22'); P(L, xx + 2, yy + 1, 1, 1, '#0f0a22'); P(L, xx + 6, yy + 1, 1, 1, '#0f0a22'); }
        else { P(L, xx, yy + 2, 3, 1, '#0f0a22'); P(L, xx + 6, yy + 2, 3, 1, '#0f0a22'); P(L, xx + 2, yy + 1, 1, 1, '#0f0a22'); P(L, xx + 6, yy + 1, 1, 1, '#0f0a22'); } });
      // โคมลอย
      klantern.forEach(k => { const yy = 150 - ((t * k.v + k.o) % 170), xx = Math.round(k.x + Math.sin(t * .7 + k.ph) * 8); k._x = xx; k._y = yy; P(L, xx - 2, yy, 5, 6, '#ff9a3a'); P(L, xx - 1, yy + 1, 3, 3, '#ffe08a'); P(L, xx - 2, yy + 6, 5, 1, '#8a3a1a'); });
      bulbs.forEach(b => { P(L, b.x, b.y, 2, 2, b.c); P(L, b.x, b.y, 1, 1, '#ffffff'); });
      // ธงราวสามเหลี่ยม
      for (let xx = 0; xx < W; xx++) { const t2 = (xx % 160) / 160, yy = 58 + 40 * t2 * (1 - t2); P(L, xx, yy, 1, 1, '#1a1230');
        if (xx % 9 === 0) { const c = ['#e5584f', '#ffc857', '#4fae68', '#3d8bd9', '#f27ba6'][(xx / 9) % 5], fl = Math.sin(t * 3 + xx) > 0 ? 1 : 0; for (let r = 0; r < 6; r++) P(L, xx + Math.floor(r / 2) + (r > 3 ? fl : 0), yy + 1 + r, 6 - r, 1, c); } }
      // โคมกระดาษแกว่ง
      [24, 76, 128, 352, 404, 456].forEach((lx, i) => {
        const sw = Math.round(Math.sin(t * 1.6 + i * 1.9) * 1.4), c = i % 2 ? '#ff9a3a' : '#e5484f';
        P(L, lx, 66, 1, 9, '#1a1230'); P(L, lx - 3 + sw, 75, 7, 2, '#e8b04a');
        [[5, 0], [6, 1], [7, 2], [7, 3], [7, 4], [6, 5], [5, 6]].forEach(([hw, r]) => { P(L, lx - hw + sw, 77 + r * 2, hw * 2 + 1, 2, c); P(L, lx - hw + 2 + sw, 77 + r * 2, 2, 2, lite(c, .35)); P(L, lx + sw, 77 + r * 2, 1, 2, dark(c, .18)); });
        P(L, lx - 3 + sw, 91, 7, 2, '#e8b04a'); P(L, lx + sw, 93, 1, 5, '#ffc857');
      });
      // ป้ายผ้าชื่อตลาด
      if (!opts.noSign) { P(L, 176, 40, 1, 14, '#1a1230'); P(L, 303, 40, 1, 14, '#1a1230');
      P(L, 162, 52, 156, 24, '#3a1f2e'); P(L, 164, 54, 152, 20, '#b5413c'); P(L, 164, 54, 152, 2, '#e8b04a'); P(L, 164, 72, 152, 2, '#e8b04a'); }
      stalls.forEach((st, i) => {
        const bob = Math.sin(t * 2.4 + i * 1.3) > 0 ? 1 : 0, blink = ((t * .6 + i * .37) % 3.2) < .1;
        const sv = serve[i], hop = sv && sv.t < .5 ? Math.round(Math.sin(sv.t / .5 * Math.PI) * 3) : 0;
        L.drawImage(st.chef[blink || (sv && sv.t < 1) ? 1 : 0], st.x + 18, 160 + bob - hop);
        if (sv && sv.t > .15 && sv.t < .95) { const wk = walkers.find(w => w.st === 'buy' && w.want === i); if (wk) { const k = (sv.t - .15) / .8; P(L, Math.round(st.x + 30 + (wk.x + 13 - st.x - 30) * k), Math.round(198 + 30 * k - Math.sin(k * Math.PI) * 10), 6, 2, '#fff1dc'); P(L, Math.round(st.x + 31 + (wk.x + 13 - st.x - 30) * k), Math.round(197 + 30 * k - Math.sin(k * Math.PI) * 10), 4, 1, '#ffd25a'); } }
        P(L, st.x + 8, 162, 3, 3, '#ffe9a8');
      });
      L.drawImage(front, 0, 0);

      // อุปกรณ์ที่ขยับ
      { const x = S[0].x; for (let k = 0; k < 22; k++) { const n = Math.sin(t * 7 + k * 1.7) + Math.sin(t * 3.1 + k * .9); P(L, x + 10 + k * 2, 191, 2, 1, n > 1 ? '#ffd25a' : n > 0 ? '#ff7a2a' : '#b8341f'); } }
      { const x = S[1].x; for (let k = 0; k < 18; k++) if (Math.sin(t * 9 + k * 2.3) > .6) P(L, x + 7 + k * 2, 190, 1, 1, '#ffd25a'); }
      const burst = Math.max(0, Math.sin(t * 1.1)) ** 10;
      { const x = S[2].x;
        for (let k = 0; k < 10; k++) { const h = 1 + (Math.sin(t * 14 + k * 2) > 0 ? 1 : 0); P(L, x + 21 + k * 2, 193 - h, 2, h, k % 3 ? '#ff9a2a' : '#ffd25a'); }
        for (let k = 0; k < 14; k++) { const h = Math.round(burst * (5 + 3 * Math.sin(t * 20 + k))); if (h > 0) P(L, x + 18 + k * 2, 185 - h, 2, h, k % 2 ? '#ffb02a' : '#ff6a1f'); } }
      { const x = S[5].x; for (let k = 0; k < 8; k++) P(L, x + 22 + k * 3, 194, 2, 1, Math.sin(t * 11 + k) > 0 ? '#5aa0ff' : '#ff8a2a'); }

      // แมว + หาง
      L.drawImage(cat, 292, 226);
      { const w = Math.round(Math.sin(t * 2.2) * 2); P(L, 292, 233 + w, 2, 4, '#f2a33a'); P(L, 291, 233 + w, 1, 4, OUT); }

      // ผู้คนเดินและแวะซื้อของ
      walkers.forEach(w => {
        const buying = w.st === 'buy', step = buying ? Math.floor(w.bt * 4) % 2 : Math.floor(t * 6 + w.i) % 2, y = 232 - step, xx = Math.round(w.x) + (!buying && step ? (w.v > 0 ? 1 : -1) : 0);
        w._x = xx; w._y = y; w._b = buying && w.bt > .15 && w.bt < Math.min(w.dur - .2, 1.6);
        L.globalAlpha = .4; P(L, xx + 5, 266, 16, 2, '#000000'); L.globalAlpha = 1;
        L.save(); if (!buying && w.v < 0) { L.translate(xx + 26, y); L.scale(-1, 1); L.drawImage(w.f[0], 0, 0); } else L.drawImage(w.f[buying && w.bt % 1.7 > 1.55 ? 1 : 0], xx, y); L.restore();
        if (w.born !== undefined && w.born < .7) { const k = w.born / .7; L.globalAlpha = 1 - k; [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.4], [0, 1.4], [-1.4, 0], [1.4, 0]].forEach(([dx, dy], q) => P(L, xx + 13 + dx * (4 + k * 16), y + 16 + dy * (4 + k * 18), 2, 2, q % 2 ? '#ffe36a' : '#ffffff')); L.globalAlpha = 1; }
        const hold = !buying || w.bt > 1, bx = buying ? xx + 19 : (w.v < 0 ? xx + 1 : xx + 19);
        if (hold) { P(L, bx + 1, y + 24, 1, 3, '#cfc6b8'); P(L, bx + 4, y + 24, 1, 3, '#cfc6b8'); P(L, bx, y + 26, 6, 7, BAGS[w.bag]); }
        if (buying && w.bt > .15 && w.bt < Math.min(w.dur - .2, 1.6)) { const bxx = xx + 4, byy = y - 17; P(L, bxx - 1, byy - 1, 18, 17, OUT); P(L, bxx, byy, 16, 15, '#fff6e6'); P(L, bxx + 6, byy + 15, 4, 2, OUT); P(L, bxx + 7, byy + 14, 2, 2, '#fff6e6'); L.drawImage(icon(stalls[w.want].m.key), bxx + 1, byy + 1, 14, 14); }
      });
      coins.forEach(c => { L.globalAlpha = Math.max(0, 1 - c.l); const cy = Math.round(c.y - c.l * 14); P(L, c.x - 2, cy, 5, 5, OUT); P(L, c.x - 1, cy + 1, 3, 3, '#ffd23a'); P(L, c.x - 1, cy + 1, 1, 1, '#fff6a8'); L.globalAlpha = 1; });

      // ควัน
      emit.forEach(e => { e.acc += dt * e.r; while (e.acc >= 1) { e.acc--; parts.push({ x: e.x + (Math.random() - .5) * 12, y: e.y, vx: (Math.random() - .5) * 4, vy: -9 - Math.random() * 8, l: 0, m: 1.6 + Math.random(), c: e.c }); } });
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.l += dt; if (p.l > p.m) { parts.splice(i, 1); continue; }
        p.x += p.vx * dt + Math.sin(p.l * 3 + p.y * .1) * .12; p.y += p.vy * dt;
        L.globalAlpha = Math.max(0, .5 * (1 - p.l / p.m)); P(L, p.x, p.y, p.l < .6 ? 2 : 1, p.l < .6 ? 2 : 1, p.c);
      }
      L.globalAlpha = 1;

      // ขยายภาพพิกเซล แล้วใส่แสงทับแบบนุ่ม
      X.imageSmoothingEnabled = false; X.globalCompositeOperation = 'source-over';
      X.drawImage(lo, 0, 0, W, H, 0, 0, cv.width, Math.round(cv.width * H / W));
      if (ext) X.drawImage(ext, 0, 0, W, EXT, 0, Math.round(cv.width * H / W), cv.width, cv.height - Math.round(cv.width * H / W));
      X.globalCompositeOperation = 'lighter';
      glow(X, s, sun.x, sun.y, 120, '#ff8a3a', .26);
      windows.forEach(([wx, wy, c], i) => { if (i % 2 === 0) glow(X, s, wx, wy, 4, c, .35); });
      bulbs.forEach((b, i) => glow(X, s, b.x + 1, b.y + 1, 8, b.c, .5 * (.82 + .18 * Math.sin(t * 3 + i * 1.7))));
      stalls.forEach(({ m, x }, i) => {
        const f = .9 + .1 * Math.sin(t * 5 + i * 2);
        glow(X, s, x + 9.5, 163.5, 42, '#ffcf7a', .3 * f);
        glow(X, s, x + 31, 120, 26, '#ffe2a8', .1);
        glowFlat(X, s, x + 31, 240, 44, '#ffb35a', .22 * f);
        const k = m.key;
        if (k === 'moo') glow(X, s, x + 31, 190, 30, '#ff5a1f', .42 + .1 * Math.sin(t * 9));
        if (k === 'burger') glow(X, s, x + 25, 190, 20, '#ff8a3a', .2);
        if (k === 'kaprao') glow(X, s, x + 31, 189, 24 + burst * 14, '#ff8a2a', .35 + .3 * burst);
        if (k === 'sushi') glow(X, s, x + 31, 190, 26, '#8fe0ff', .2);
        if (k === 'tomyum') glow(X, s, x + 32, 195, 16, '#ff7a2a', .3);
        if (k === 'cake') glow(X, s, x + 31, 190, 26, '#ffc0d8', .2);
      });
      [24, 76, 128, 352, 404, 456].forEach((lx, i) => glow(X, s, lx + Math.sin(t * 1.6 + i * 1.9) * 1.4, 84, 24, i % 2 ? '#ff9a3a' : '#ff5a4a', .42));
      klantern.forEach(k => { if (k._y !== undefined) glow(X, s, k._x, k._y + 3, 14, '#ffae4a', .5); });
      fire.forEach(f => { const k = f.t / 1.9; glow(X, s, f.x, f.y + 5 * k, 46 * (.4 + k), f.ps[0].c, Math.max(0, .5 * (1 - k))); });
      X.globalCompositeOperation = 'source-over';
      if (!opts.noSign) {X.textAlign = 'center'; X.textBaseline = 'middle'; X.font = `600 ${13 * s}px Mitr, sans-serif`; X.fillStyle = '#2a1020'; X.fillText('ตลาดนัดนักปราชญ์', 240 * s, 65 * s); X.fillStyle = '#fff1dc'; X.fillText('ตลาดนัดนักปราชญ์', 240 * s, 64 * s); }
      const v = X.createRadialGradient(cv.width / 2, cv.height * .45, cv.height * .35, cv.width / 2, cv.height * .45, cv.width * .62);
      v.addColorStop(0, 'rgba(8,5,20,0)'); v.addColorStop(1, 'rgba(8,5,20,.5)');
      X.fillStyle = v; X.fillRect(0, 0, cv.width, cv.height);
      const T0 = t, crewN = walkers.reduce((n, w) => n + (w.crew ? 1 : 0), 0);
      if (crewN) {
        const fs = Math.max(11, Math.round(5.6 * s)); X.textAlign = 'center'; X.textBaseline = 'alphabetic'; X.font = `500 ${fs}px Mitr, sans-serif`; X.lineJoin = 'round'; X.lineWidth = Math.max(3, fs * .3);
        walkers.forEach(w => {
          if (!w.crew || !w.name || w._x === undefined) return;
          if (crewN > 16 && !w.me && !(w.st === 'buy' || (w.age || 0) < 6)) return; /* คนเยอะ: โชว์ชื่อเฉพาะคนที่เพิ่งเข้า/กำลังซื้อ ไม่ให้ชื่อทับกัน */
          let nm = w.name; if (nm.length > 9) nm = nm.slice(0, 8) + '…';
          const px = (w._x + 13) * s, py = (w._y - (w._b ? 21 : 3) - (w.i % 3) * 6) * s;
          X.strokeStyle = '#0d0a1a'; X.strokeText(nm, px, py); X.fillStyle = w.me ? '#ffd23a' : '#fff6e0'; X.fillText(nm, px, py);
          if (w.me) { const ay = py - fs * 1.15 + Math.sin(T0 * 6) * fs * .18, aw = fs * .5; X.beginPath(); X.moveTo(px - aw, ay - aw); X.lineTo(px + aw, ay - aw); X.lineTo(px, ay + aw * .3); X.closePath(); X.lineWidth = Math.max(2, fs * .2); X.strokeStyle = '#0d0a1a'; X.stroke(); X.fillStyle = '#ffd23a'; X.fill(); X.lineWidth = Math.max(3, fs * .3); }
        });
      }
    }
    return { draw, setCrew, life: () => ({ buying: walkers.filter(w => w.st === 'buy').length, walking: walkers.filter(w => w.st === 'walk').length, fire: fire.length, serve: serve.filter(Boolean).length, fireAt: fire.map(f => [Math.round(f.x), Math.round(f.y), +f.t.toFixed(2)]) }) };
  }

  /* ---------- แถวเชฟ ---------- */
  function lineup(cv) {
    const W = 196, H = 42; cv._h = H;
    const lo = mk(W, H), L = lo.getContext('2d'), X = cv.getContext('2d');
    const list = [PRESETS[1], PRESETS[2], PRESETS[3], PRESETS[4], PRESETS[5], PRESETS[6]];
    return {
      draw(t) {
        const s = fit(cv, W);
        L.clearRect(0, 0, W, H);
        P(L, 0, 37, W, 5, '#2b2340'); P(L, 0, 37, W, 1, '#3d3358');
        list.forEach((p, i) => {
          const f = chefFrames(p), bob = Math.sin(t * 2.6 + i) > 0 ? 1 : 0, blink = ((t * .7 + i * .41) % 3) < .1;
          L.globalAlpha = .35; P(L, 8 + i * 31, 36, 18, 2, '#000000'); L.globalAlpha = 1;
          L.drawImage(f[blink ? 1 : 0], 4 + i * 31, 4 + bob);
        });
        X.imageSmoothingEnabled = false; X.clearRect(0, 0, cv.width, cv.height);
        X.drawImage(lo, 0, 0, cv.width, cv.height);
        X.globalCompositeOperation = 'lighter';
        list.forEach((p, i) => glow(X, s, 17 + i * 31, 14, 20, '#ffcf7a', .12));
        X.globalCompositeOperation = 'source-over';
      }
    };
  }

  window.PX = { Buf, mk, P, mix, dark, lite, rgba, glow, glowFlat, fit, OUT, CHEF, PRESETS, MENUS, chefFrames, icon, star, market, lineup, sceneExt };
})();
