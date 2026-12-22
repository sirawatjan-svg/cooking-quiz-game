/* ชื่อเกมเป็นตัวหนังสือพิกเซล: วาดฟอนต์ไทยเล็ก ๆ แล้วตัดขอบให้คมเป็นจุด ขยายแบบไม่เบลอ ใส่ขอบ เงา และสีไล่เป็นแถบ */
(() => {
  'use strict';
  const FONT = fs => `600 ${fs}px Mitr, sans-serif`;
  const BANDS = [[0, '#fff3b0'], [.34, '#ffd24a'], [.7, '#ff9a3c'], [1, '#e8562f']];
  function lineMask(text, fs) {
    const m = document.createElement('canvas'), x = m.getContext('2d', { willReadFrequently: true });
    x.font = FONT(fs); const w = Math.ceil(x.measureText(text).width) + 4, h = Math.ceil(fs * 1.75);
    m.width = w; m.height = h; x.font = FONT(fs); x.textBaseline = 'alphabetic'; x.fillStyle = '#000'; x.fillText(text, 2, Math.round(fs * 1.12));
    const d = x.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) on[i] = d[i * 4 + 3] > 120 ? 1 : 0;
    let t = 0, b = h - 1; const row = y => { for (let x = 0; x < w; x++) if (on[y * w + x]) return true; return false; };
    while (t < h && !row(t)) t++; while (b > t && !row(b)) b--;
    return { w, h: b - t + 1, on: on.subarray(t * w, (b + 1) * w) };
  }
  function build(lines, fs) {
    const ms = lines.map(t => lineMask(t, fs)); const W = Math.max(...ms.map(m => m.w)) + 8, gap = Math.round(fs * .3);
    const H = ms.reduce((s, m) => s + m.h, 0) + gap * (ms.length - 1) + 8;
    const on = new Uint8Array(W * H); let oy = 3;
    ms.forEach(m => { const ox = 3 + Math.floor((W - 8 - m.w) / 2); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.on[y * m.w + x]) on[(oy + y) * W + ox + x] = 1; oy += m.h + gap; });
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && on[y * W + x];
    let top = H, bot = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on[y * W + x]) { top = Math.min(top, y); bot = Math.max(bot, y); }
    const col = y => { const k = (y - top) / Math.max(1, bot - top); for (let i = BANDS.length - 1; i >= 0; i--) if (k >= BANDS[i][0]) return BANDS[i][1]; return BANDS[0][1]; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let ring = false; for (let dy = -1; dy <= 1 && !ring; dy++) for (let dx = -1; dx <= 1; dx++) if (at(x + dx, y + dy)) { ring = true; break; }
      let sh = at(x - 1, y - 1) || at(x - 2, y - 2);
      if (on[y * W + x]) { g.fillStyle = !at(x, y - 1) ? '#fffbe0' : col(y); g.fillRect(x, y, 1, 1); if (at(x, y + 1) === 0 && at(x, y - 1)) { g.fillStyle = '#b8342a'; g.fillRect(x, y, 1, 1); } }
      else if (ring) { g.fillStyle = '#140c1e'; g.fillRect(x, y, 1, 1); }
      else if (sh) { g.fillStyle = 'rgba(8,4,20,.55)'; g.fillRect(x, y, 1, 1); }
    }
    return c;
  }
  async function mount(el) {
    try { await document.fonts.load(FONT(24), 'ครัวน้อยนักปราชญ์'); } catch (e) { /* ใช้ฟอนต์สำรอง */ }
    const text = el.dataset.text || el.textContent.trim(), parts = (el.dataset.lines || '').split('|').filter(Boolean);
    const fresh = !el._cv, cv = el._cv || (el._cv = document.createElement('canvas')); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', text);
    if (fresh) { el.textContent = ''; el.appendChild(cv); } el._text = text; el._parts = parts;
    const draw = () => {
      const avail = Math.max(120, el.clientWidth || el.parentElement.clientWidth || 320), narrow = avail < 560 && el._parts.length > 1;
      const scale = +(el.dataset.scale || (avail < 560 ? 2 : 3)); const lines = narrow ? el._parts : [el._text];
      const target = Math.floor(avail / scale) - 10; let fs = 40;
      const probe = document.createElement('canvas').getContext('2d'); for (; fs > 10; fs--) { probe.font = FONT(fs); if (Math.max(...lines.map(t => probe.measureText(t).width)) <= target) break; }
      fs = Math.min(fs, +(el.dataset.max || 30));
      const art = build(lines, fs); cv.width = art.width; cv.height = art.height;
      cv.getContext('2d').drawImage(art, 0, 0); cv.style.width = art.width * scale + 'px'; cv.style.height = art.height * scale + 'px'; cv.style.imageRendering = 'pixelated'; cv.style.maxWidth = '100%'; cv.style.display = 'block'; cv.style.margin = '0 auto';
    };
    draw(); let w0 = el.clientWidth; new ResizeObserver(() => { if (Math.abs(el.clientWidth - w0) > 8) { w0 = el.clientWidth; draw(); } }).observe(el);
  }
  window.PXT = { mount, mountAll: () => document.querySelectorAll('[data-pxtitle]').forEach(mount) };
})();
