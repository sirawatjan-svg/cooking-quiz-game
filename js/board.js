/* จอครูบนโปรเจกเตอร์ v2 — ตลาดนัดมีชีวิต
   นักเรียน คะแนน และเหตุการณ์ทั้งหมดเป็นข้อมูลจำลองสำหรับดูหน้าตา */
window.Board = {
  create(root, opts) {
    const LIVE = !!(opts && opts.live);
    const { MENUS, chefFrames, icon, mk, P, glow, mix, dark, lite } = PX;
    const NAMES = ['ต้น', 'มะลิ', 'ภูมิ', 'ข้าวหอม', 'ปัน', 'ใบเตย', 'กัน', 'น้ำมนต์', 'เจได', 'พลอย', 'ออม', 'ฟ้าใส', 'บอส', 'มายด์', 'ไทม์', 'ขนุน', 'เอิร์น', 'ปลายฝน', 'ธาม', 'อิงฟ้า', 'โฟกัส', 'ลูกแพร', 'ซัน', 'เนย', 'กล้า', 'ใบบัว', 'ต้นกล้า', 'มีนา', 'ภีม', 'ข้าวตู', 'เปรม', 'ออกัส', 'วาวา', 'นิว', 'จูน', 'เต้ย'];
    const BGW = 240, BGH = 135, FLOOR = 86, RUSH_BONUS = 30, RUSH_LEN = 25;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const skillName = m => m.skill.split(':')[0];
    const fmt = n => Math.round(n).toLocaleString();

    const LAST = 30; let tickN = 99; /* ม่านปิดกระดาน 30 วินาทีสุดท้าย */
    let byId = {}, tierN = [0, 0, 0, 0], tierNeed = [4, 8, 12], halfTaken = false;
    let list = [], mode = 'live', left = 462, rush = 0, rushK = 0, T = 0, fxOn = false, sound = true;
    let steps = [], es = 0, ep = 0, ephase = 'roll', ann = null, picks = null;
    let toastQ = [], cur = null, lastPerfect = -9, lastOver = -9, lastSkill = -9, endT = 0, endFlags = {}, placedKey = '', lastRank1 = -1, sparkT = 0;
    const parts = [], backCache = {};
    const snd = (n, a) => { if (sound && window.SFX && SFX[n]) { try { SFX[n](a); } catch (e) { /* เสียงไม่พร้อมก็ข้าม */ } } };

    /* ---------- นักเรียนจำลอง ---------- */
    function pick(i) { return { skin: (i * 3 + 1) % 4, hair: (i * 5 + 2) % 6, hairCol: (i * 7 + 1) % 6, hat: (i * 2 + (i >> 2)) % 4, apron: (i * 3) % 7 }; }
    function step(s, dt) {
      s.t -= dt; if (s.t > 0) return;
      if (s.st === 'ans') {
        if (Math.random() < s.p) {
          s.st = 'cook'; s.cookDish = s.dish; s.score += 20; s.right++;
          s.t = MENUS[s.dish].time * .5 * rnd(.8, 1.25);
          const tier = Math.min(3, s.right >> 2);
          if (tier > s.tier) { s.tier = tier; if (fxOn) onSkill(s); }
        } else s.t = rnd(1, 2.5);
      } else {
        const m = MENUS[s.cookDish], r = Math.random() + (s.p - .7) * .5, mult = r > .72 ? 1 : r > .38 ? .75 : r > .14 ? .5 : .2;
        const got = Math.round(m.pts * mult) + (rush > 0 ? RUSH_BONUS : 0);
        s.score += got; if (mult === 1) s.perfect++;
        s.st = 'ans'; s.t = rnd(3, 8);
        if (Math.random() < .25) s.dish = (Math.random() * MENUS.length) | 0;
        if (fxOn) onServe(s, got, mult, m);
      }
    }
    function reset() {
      if (LIVE) { list = []; byId = {}; fxOn = true; rush = 0; rushK = 0; build2(); return; }
      list = NAMES.map((n, i) => ({ n, i, chef: pick(i), p: .5 + (i * 37 % 45) / 100, dish: (i * 5 + 3) % MENUS.length, cookDish: 0, score: 0, right: (Math.random() * 3) | 0, perfect: 0, tier: 0, st: 'ans', t: rnd(0, 5), disp: 0, rank: 99, key: '' }));
      fxOn = false; rush = 0; rushK = 0;
      for (let k = 0; k < 900; k++) list.forEach(s => step(s, .1));
      list.forEach(s => { s.disp = s.score; s.half = Math.round(s.score * rnd(.72, .9)); s.tier = Math.min(3, s.right >> 2); });
      fxOn = true; ranks(true); build2();
    }
    const ranked = () => [...list].sort((a, b) => b.score - a.score || a.i - b.i);
    function ranks(silent) {
      const r = ranked();
      r.forEach((s, k) => {
        const old = s.rank; s.rank = k + 1;
        if (!silent && fxOn && mode === 'live' && old > s.rank && s.rank <= 3 && old <= 6 && T - lastOver > 5) {
          lastOver = T; toastAdd('over', s, 'แซงขึ้นอันดับ ' + s.rank + '!', s.n + ' ไล่ตามมาติด ๆ', 2.6); snd('pop');
        }
      });
    }

    /* ---------- เหตุการณ์ ---------- */
    function cellPos(s) { return posOf(s.rank <= 5 && mode === 'live' ? s.stall : s.cell); }
    function posOf(e) { const R = root.getBoundingClientRect(), r = e.getBoundingClientRect(); return { x: (r.left + r.width / 2 - R.left) / R.width, y: (r.top + r.height / 2 - R.top) / R.width }; }
    function onServe(s, got, mult, m) {
      const c = s.cell; c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop');
      const u = c.querySelector('u'); u.textContent = mode === 'live' ? '+' + got : ''; u.classList.toggle('rushy', rush > 0);
      const p = cellPos(s); burst(p.x, p.y, [m.color, '#ffe36b', '#ffffff'], mult === 1 ? 14 : 5, .22, .5, .0045, .8);
      if (s.rank <= 5 && mode === 'live') { s.q.pts.classList.remove('bump'); void s.q.pts.offsetWidth; s.q.pts.classList.add('bump'); }
      if (mult === 1 && m.stars >= 3 && T - lastPerfect > 3 && mode !== 'end') {
        lastPerfect = T; toastAdd('perfect', s, s.n + ' ทำ' + m.name + 'เพอร์เฟกต์!', mode === 'live' ? 'ได้ +' + got + ' แต้ม' : 'จานสวยมาก', 2.4); snd('pop');
      }
    }
    function onSkill(s, force, need) {
      if (!force && T - lastSkill < 14) return;
      lastSkill = T;
      const m = MENUS[s.dish], n = need || Math.max(4, s.right >> 2 << 2);
      toastAdd('skill', s, 'ปลดสกิล ' + (s.skn || skillName(m)) + '!', s.n + ' ตอบถูกครบ ' + n + ' ข้อ', 3.4);
    }

    /* ---------- ประกาศ (toast) ---------- */
    function toastAdd(type, s, title, sub, dur) {
      if (type === 'skill') { toastQ.unshift({ type, s, title, sub, dur }); cur = null; toastBox.textContent = ''; return; }
      if (toastQ.length >= 2) { const k = toastQ.findIndex(t => t.type !== 'skill'); if (k >= 0) toastQ.splice(k, 1); else return; }
      toastQ.push({ type, s, title, sub, dur });
    }
    function toastShow(t) {
      const d = el('div', 'tt ' + t.type); d.style.setProperty('--d', t.dur + 's');
      if (t.s) { const c = el('canvas'); c.width = 26; c.height = 34; c.getContext('2d').drawImage(chefFrames(t.s.chef)[0], 0, 0); d.append(c); }
      const tx = el('div'); tx.append(el('b', '', t.title), el('small', '', t.sub)); d.append(tx);
      toastBox.textContent = ''; toastBox.append(d); cur = { d, left: t.dur + .35 };
      if (t.type === 'skill') { /* ภาพและเสียงออกพร้อมป้ายเสมอ */
        flash(); const p = cellPos(t.s); burst(p.x, p.y, ['#ffe36b', '#ffffff', '#ff7a59', '#f27ba6'], 34, .4, .6, .005, 1.1);
        [.18, .4].forEach((dl, i) => setTimeout(() => burst(p.x + (i ? .06 : -.06), p.y - .04, ['#ffe36b', '#ffffff'], 18, .34, .5, .005, 1), dl * 1000)); snd('skill');
      }
    }
    function flash(red) { fl.style.background = red ? '#ff3b2a' : '#fff'; fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }

    /* ---------- อนุภาค ---------- */
    function burst(x, y, cols, n, pw, g, size, life) {
      for (let i = 0; i < n && parts.length < 700; i++) {
        const a = Math.random() * 6.283, v = rnd(.3, 1) * pw;
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pw * .35, g, l: life * rnd(.6, 1), m: life, s: size * rnd(.7, 1.6), c: cols[i % cols.length] });
      }
    }
    function confetti(n) { for (let i = 0; i < n && parts.length < 700; i++) parts.push({ x: rnd(0, 1), y: -.02, vx: rnd(-.04, .04), vy: rnd(.08, .2), g: .02, l: rnd(2.2, 3.6), m: 3.2, s: rnd(.006, .011), c: ['#ffc857', '#ff7a59', '#f27ba6', '#7ed36b', '#6ab7ff', '#ffffff'][(Math.random() * 6) | 0] }); }
    function firework(x, y) { const c = [['#ffe36b', '#ffffff'], ['#ff7a59', '#ffc857'], ['#f27ba6', '#ffffff'], ['#6ab7ff', '#ffffff']][(Math.random() * 4) | 0]; burst(x, y, c, 46, .42, .35, .006, 1.3); snd('pop'); }

    /* ---------- DOM ---------- */
    let mkc, mkt = null, codeEl, crewEl, pauseEl, bg, fx, head, stage, crowd, awards, all, toastBox, fl, curtain, podium, tm, rushPill, rt, totalEl;
    function build() {
      root.textContent = ''; root.dataset.mode = mode;
      bg = el('canvas', 'bd-bg'); mkc = el('canvas', 'bd-mk'); fx = el('canvas', 'bd-fx');
      head = el('div', 'bd-head');
      head.innerHTML = '<div class="logo">ตลาดนัดนักปราชญ์</div><div class="pill rushpill">เร่งด่วน +' + RUSH_BONUS + ' · <em class="rt">0:00</em></div><div class="pill">แต้มรวม <em class="tot">0</em></div><div class="pill">ห้อง <em class="rc">4827</em></div><div class="pill">เชฟ <em class="cc">36</em></div><div class="tm"></div>';
      tm = head.querySelector('.tm'); rushPill = head.querySelector('.rushpill'); rt = head.querySelector('.rt'); totalEl = head.querySelector('.tot'); codeEl = head.querySelector('.rc'); crewEl = head.querySelector('.cc');
      stage = el('div', 'bd-stage'); crowd = el('div', 'bd-crowd'); awards = el('div', 'bd-awards'); all = el('div', 'bd-all');
      toastBox = el('div', 'bd-toast'); fl = el('div', 'bd-flash');
      curtain = el('div', 'bd-curtain'); curtain.innerHTML = '<h3>ปิดกระดาน!</h3><div class="num"></div><p>ใครจะได้ขึ้นแท่น ลุ้นกันถึงวินาทีสุดท้าย</p>';
      podium = el('div', 'bd-podium');
      ann = el('div', 'bd-ann'); ann.innerHTML = '<div class="cap"></div><canvas class="hero" width="26" height="34"></canvas><div class="nm"></div><div class="sb"></div><small>แตะเพื่อข้าม</small>';
      pauseEl = el('div', 'bd-pause', 'ครูหยุดเกมชั่วคราว');
      root.append(bg, mkc, head, stage, crowd, awards, all, ann, toastBox, fl, fx, pauseEl);
      root.addEventListener('click', () => { if (mode === 'end' && root.classList.contains('anning')) { if (ephase === 'roll') reveal(); else nextStep(); } });
      stage.append(podium, curtain);
    }
    function build2() {
      [...stage.querySelectorAll('.st')].forEach(e => e.remove()); crowd.textContent = '';
      list.forEach(s => {
        const d = el('div', 'st'); d.innerHTML = '<div class="st-glow"></div><canvas width="64" height="64"></canvas><div class="st-plate"><span class="st-rk"></span><b></b><strong></strong><small></small></div>';
        s.stall = d; s.art = d.querySelector('canvas').getContext('2d'); s.q = { rk: d.querySelector('.st-rk'), name: d.querySelector('b'), pts: d.querySelector('strong'), sub: d.querySelector('small') };
        s.q.name.textContent = s.n; stage.insertBefore(d, podium);
        const c = el('div', 'cw'); c.innerHTML = '<div class="stt"></div><canvas class="ch" width="26" height="34"></canvas><span class="nm"></span><i class="sk"></i><u></u>';
        c.querySelector('.nm').textContent = s.n; c.querySelector('canvas').getContext('2d').drawImage(chefFrames(s.chef)[0], 0, 0); c.querySelector('canvas').style.animationDelay = (s.i * .13 % 1.2) + 's';
        s.cell = c; s.stt = c.querySelector('.stt'); crowd.append(c);
      });
      const cols = Math.max(18, Math.ceil(list.length / 2)); crowd.style.gridTemplateColumns = 'repeat(' + cols + ',minmax(0,1fr))'; crowd.classList.toggle('dense', cols > 22); crowd.classList.toggle('dense2', cols > 28);
      placedKey = ''; placeStalls();
    }

    /* ---------- ร้านเด่น ---------- */
    const SLOT = { 1: 50, 2: 30, 3: 70, 4: 10, 5: 90 };
    function placeStalls() {
      const key = list.map(s => s.rank <= 5 ? s.i + ':' + s.rank : '').join('|'); if (key === placedKey) return; placedKey = key;
      list.forEach(s => {
        const d = s.stall, r = s.rank;
        if (r <= 5) { d.className = 'st st-' + r; d.style.left = SLOT[r] + '%'; d.style.opacity = 1; d.style.zIndex = r === 1 ? 3 : 2; d.style.transform = 'translateX(-50%) scale(' + (r === 1 ? 1.1 : 1) + ')'; s.q.rk.textContent = r; }
        else { d.className = 'st'; d.style.left = '50%'; d.style.opacity = 0; d.style.zIndex = 0; d.style.transform = 'translateX(-50%) translateY(6cqw) scale(.8)'; }
      });
      const first = list.find(s => s.rank === 1); if (!first) return;
      if (lastRank1 !== first.i && lastRank1 >= 0 && fxOn && mode === 'live') { const p = posOf(first.stall); burst(p.x, p.y - .05, ['#ffe36b', '#ffffff'], 22, .3, .5, .005, 1); }
      lastRank1 = first.i;
    }
    function back(color) {
      if (backCache[color]) return backCache[color];
      const cv = mk(64, 64), c = cv.getContext('2d');
      P(c, 3, 16, 58, 28, '#2a1a3d'); for (let y = 18; y < 44; y += 6) for (let x = ((y / 6) % 2) * 4 + 4; x < 60; x += 8) P(c, x, y, 4, 1, '#3a2652');
      P(c, 3, 30, 58, 2, '#4a3560'); P(c, 1, 6, 2, 50, '#6e452c'); P(c, 61, 6, 2, 50, '#6e452c');
      for (let i = 0; i < 11; i++) {
        const col = i % 2 ? '#fff1dc' : color, x = i * 6;
        P(c, x, 6, 6, 10, col); P(c, x, 6, 6, 1, lite(col, .45)); P(c, x, 14, 6, 2, dark(col, .2));
        P(c, x, 16, 6, 1, col); P(c, x + 1, 17, 4, 1, col); P(c, x + 2, 18, 2, 1, dark(col, .15));
      }
      return (backCache[color] = cv);
    }
    const CROWN = ['#...#...#', '##.###.##', '#########', '#########', '.#######.'];
    function paintStall(s) {
      const c = s.art, cook = s.st === 'cook', m = MENUS[cook ? s.cookDish : s.dish];
      c.clearRect(0, 0, 64, 64); c.drawImage(back(m.color), 0, 0);
      const blink = ((T * .7 + s.i * .41) % 3) < .1, bob = Math.sin(T * 3 + s.i) > 0 ? 1 : 0;
      c.drawImage(chefFrames(s.chef)[blink ? 1 : 0], 6, 12 + bob);
      c.drawImage(icon(m.key), 35, 17 + (cook && Math.sin(T * 8) > 0 ? -1 : 0));
      if (cook) for (let k = 0; k < 3; k++) { const ph = (T * .9 + k / 3 + s.i * .17) % 1; c.globalAlpha = (1 - ph) * .85; P(c, 46 + Math.sin(ph * 6 + k * 2) * 3, 16 - ph * 12, 2, 2, '#fff6e6'); } c.globalAlpha = 1;
      P(c, 2, 42, 60, 3, '#d39a64'); P(c, 2, 45, 60, 11, '#8a5a38'); P(c, 2, 45, 60, 1, '#a8734a'); for (let x = 9; x < 62; x += 8) P(c, x, 46, 1, 9, '#6e452c'); P(c, 2, 55, 60, 2, '#5a3a26');
      if (s.rank === 1) { const dy = Math.sin(T * 3) > 0 ? 0 : 1; CROWN.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') P(c, 27 + i, dy + j, 1, 1, j === 2 ? '#fff1b0' : '#ffc857'); })); }
    }
    function updateStalls(dt) {
      let tot = 0;
      list.forEach(s => {
        s.disp += (s.score - s.disp) * Math.min(1, dt * 6); tot += s.score;
        if (s.rank > 5 || mode === 'end' || mode === 'all') return;
        paintStall(s);
        s.q.pts.textContent = fmt(s.disp);
        const sub = s.st === 'cook' ? 'กำลังทำ' + MENUS[s.cookDish].name : 'กำลังตอบคำถาม…'; if (s.q.sub.textContent !== sub) s.q.sub.textContent = sub;
      });
      totalEl.textContent = fmt(tot); if (LIVE) crewEl.textContent = list.length;
    }
    function updateCrowd() {
      list.forEach(s => {
        const key = s.st + (s.st === 'cook' ? s.cookDish : ''); if (key === s.key) { return; } s.key = key; s.stt.textContent = ''; s.stt.className = 'stt ' + s.st; s.cell.querySelector('.sk').textContent = '★'.repeat(s.tier || 0);
        if (s.st === 'ans') s.stt.textContent = '?'; else { const c = el('canvas'); c.width = c.height = 26; c.getContext('2d').drawImage(icon(MENUS[s.cookDish].key), 0, 0); s.stt.append(c); }
      });
    }

    /* ---------- ฉากหลัง ---------- */
    function drawBg() {
      const w = Math.round(root.clientWidth * Math.min(2, window.devicePixelRatio || 1)), h = Math.round(w * 9 / 16);
      if (bg.width !== w) { bg.width = fx.width = w; bg.height = fx.height = h; }
      const lo = drawBg.lo || (drawBg.lo = mk(BGW, BGH)), L = lo.getContext('2d'), k = rushK;
      const top = mix('#130f33', '#35081a', k), mid = mix('#5b2d5e', '#b8392a', k);
      for (let y = 0; y < FLOOR; y++) P(L, 0, y, BGW, 1, mix(top, mid, y / FLOOR));
      for (let i = 0; i < 46; i++) { const x = (i * 53) % BGW, y = (i * 29) % 70, b = .5 + .5 * Math.sin(T * 2 + i * 1.7); if (b > .35) P(L, x, y, 1, 1, b > .85 ? '#fff6d8' : '#b9a8e0'); }
      const sil = mix('#241738', '#3a0f1c', k); let x = -4;
      for (let i = 0; x < BGW; i++) { const bw = 18 + (i * 7 % 14), bh = 8 + (i * 5 % 9); P(L, x, FLOOR - bh, bw, bh, sil); for (let j = 0; j < 5; j++) P(L, x + 1 + j, FLOOR - bh - 1 - j, bw - 2 - j * 2, 1, sil); if (i % 2) P(L, x + bw / 2 - 1, FLOOR - bh - 8, 2, 4, sil); x += bw + 3; }
      P(L, 0, FLOOR, BGW, BGH - FLOOR, mix('#2e2142', '#4a1a22', k)); P(L, 0, FLOOR, BGW, 1, mix('#5a4a78', '#a84a36', k));
      for (let y = FLOOR + 6; y < BGH; y += 6) P(L, 0, y, BGW, 1, mix('#241838', '#38121a', k));
      const flags = ['#e5584f', '#ffc857', '#4fae68', '#f27ba6', '#3d8bd9'];
      for (let x = 0; x < BGW; x += 9) { const sag = Math.sin(x / BGW * Math.PI) * 5, y = 19 + sag + Math.sin(T * 1.6 + x * .1) * .6, c = flags[(x / 9 | 0) % 5]; for (let j = 0; j < 5; j++) P(L, x + j * .6, y + j, 6 - j * 1.2, 1, c); P(L, x, y - 1, 9, 1, '#2a1a3d'); }
      const lanterns = [50, 96, 144, 191, 8, 232];
      lanterns.forEach((lx, i) => {
        const sw = Math.sin(T * 1.3 + i * 1.1) * 2, ly = 34 + (i % 2) * 4 + 4, x = lx + sw;
        P(L, lx, 24, 1, ly - 24, '#2a1a3d');
        P(L, x - 3, ly - 1, 7, 1, '#7a4a1e'); P(L, x - 4, ly, 9, 9, '#e2402f'); P(L, x - 3, ly, 7, 9, '#ff6a3c'); P(L, x - 1, ly + 1, 3, 7, '#ffb25a'); P(L, x - 3, ly + 9, 7, 1, '#7a4a1e'); P(L, x, ly + 10, 1, 3, '#ffc857');
        lantern[i] = [x, ly + 4];
      });
      const X = bg.getContext('2d'); X.imageSmoothingEnabled = false; X.clearRect(0, 0, w, h); X.drawImage(lo, 0, 0, w, h);
      const s = w / BGW; X.globalCompositeOperation = 'lighter';
      lantern.forEach(([x, y], i) => glow(X, s, x, y, 22 + k * 8, k ? '#ff6a3c' : '#ffb25a', .26 + .06 * Math.sin(T * 4 + i) + k * .12));
      const r1 = list.find(q => q.rank === 1);
      if (r1 && mode === 'live') glow(X, s, 120, 50, 60, '#ffc857', .14 + .04 * Math.sin(T * 2));
      if (k > .02) { X.fillStyle = 'rgba(255,50,30,' + (.08 + .05 * Math.sin(T * 6)) * k + ')'; X.fillRect(0, 0, w, h); }
      X.globalCompositeOperation = 'source-over';
    }
    const lantern = [];

    function drawFx(dt) {
      const c = fx.getContext('2d'), W = fx.width; c.clearRect(0, 0, W, fx.height);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.l -= dt; if (p.l <= 0) { parts.splice(i, 1); continue; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        c.globalAlpha = Math.min(1, p.l / p.m * 2.2); c.fillStyle = p.c; const z = Math.max(2, Math.round(p.s * W)); c.fillRect(Math.round(p.x * W), Math.round(p.y * W), z, z);
      }
      c.globalAlpha = 1;
    }

    /* ---------- ประกาศผล / คะแนนทุกคน ---------- */
    function buildPodium() {
      podium.textContent = ''; awards.textContent = '';
      const top = ranked(); podium.append(el('h4', '', 'ประกาศผลเชฟประจำตลาด'));
      const row = el('div', 'pd-row');
      [1, 0, 2].forEach(i => {
        const s = top[i]; if (!s) return;
        const p = el('div', 'pd p' + (i + 1)), h = el('canvas', 'hero'); h.width = 26; h.height = 34; h.getContext('2d').drawImage(chefFrames(s.chef)[0], 0, 0);
        p.append(el('div', 'spot'), h, el('b', '', s.n), el('strong', '', fmt(s.score) + ' แต้ม'), el('div', 'step', i + 1)); row.append(p);
      });
      podium.append(row);
      const used = top.slice(0, 3), best = f => { const s = [...list].filter(q => !used.includes(q)).sort((a, b) => f(b) - f(a))[0]; if (s) used.push(s); return s; };
      [['จานเพอร์เฟกต์มากสุด', s => s.perfect, v => v + ' จาน'], ['ตอบถูกมากสุด', s => s.right, v => v + ' ข้อ'], ['มาแรงช่วงท้าย', s => s.score - s.half, v => '+' + fmt(v)]].forEach(([t, f, ft]) => {
        const s = best(f); if (!s) return; const a = el('div'), c = el('canvas'); c.width = 26; c.height = 34; c.getContext('2d').drawImage(chefFrames(s.chef)[0], 0, 0);
        a.append(c, el('small', '', t), el('b', '', s.n), el('em', '', ft(f(s)))); awards.append(a);
      });
    }
    /* ประกาศทีละคน: กลองรัว → เผยตัว → ค้างไว้ → คนถัดไป */
    function startEnd() {
      const top = ranked(); picks = { top, awards: [] };
      const used = top.slice(0, 3), best = f => { const s = [...list].filter(q => !used.includes(q)).sort((a, b) => f(b) - f(a))[0]; if (s) used.push(s); return s; };
      [['จานเพอร์เฟกต์มากสุด', s => s.perfect, v => v + ' จาน'], ['ตอบถูกมากสุด', s => s.right, v => v + ' ข้อ'], ['มาแรงช่วงท้าย', s => s.score - s.half, v => '+' + fmt(v) + ' แต้ม']].forEach(([t, f, ft]) => { const s = best(f); if (s) picks.awards.push({ t, s, v: ft(f(s)) }); });
      steps = [
        top[2] && { r: 3, s: top[2], cap: 'อันดับที่ 3', sub: fmt(top[2].score) + ' แต้ม', roll: 1.6, hold: 2.4 },
        top[1] && { r: 2, s: top[1], cap: 'อันดับที่ 2', sub: fmt(top[1].score) + ' แต้ม', roll: 1.8, hold: 2.6 },
        top[0] && { r: 1, s: top[0], cap: 'ที่ 1 ของตลาดนัด!', sub: fmt(top[0].score) + ' แต้ม', roll: 3, hold: 3.8 },
        ...picks.awards.map(a => ({ r: 0, s: a.s, cap: a.t, sub: a.v, roll: 1.1, hold: 2.2 })),
        { fin: true }
      ].filter(Boolean);
      es = -1; nextStep();
    }
    function nextStep() {
      es++; const st = steps[es]; ep = 0; ephase = 'roll';
      if (st.fin) { root.classList.remove('anning'); ann.className = 'bd-ann'; root.querySelectorAll('.pd').forEach(e => e.classList.add('show')); awards.classList.add('show'); snd('cheer'); [.2, .5, .8].forEach((x, i) => setTimeout(() => firework(x, .12 + i % 2 * .06), i * 260)); return; }
      root.classList.add('anning'); ann.className = 'bd-ann r' + st.r; ann.dataset.k = es;
      const c = ann.querySelector('canvas'); c.getContext('2d').clearRect(0, 0, 26, 34); c.getContext('2d').drawImage(chefFrames(st.s.chef)[0], 0, 0);
      ann.querySelector('.cap').textContent = st.cap; ann.querySelector('.nm').textContent = '. . .'; ann.querySelector('.sb').textContent = '';
      void ann.offsetWidth; ann.classList.add('on'); snd('roll', st.roll);
    }
    function reveal() {
      const st = steps[es]; ephase = 'show'; ep = 0; ann.classList.add('rev');
      ann.querySelector('.nm').textContent = st.s.n; ann.querySelector('.sb').textContent = st.sub;
      snd(st.r ? 'place' : 'award', st.r || undefined);
      const R = ann.querySelector('canvas').getBoundingClientRect(), B = root.getBoundingClientRect(), x = (R.left + R.width / 2 - B.left) / B.width, y = (R.top + R.height / 2 - B.top) / B.width;
      burst(x, y, ['#ffe36b', '#ffffff', '#ff7a59', '#f27ba6'], st.r === 1 ? 70 : 36, st.r === 1 ? .55 : .4, .5, .006, 1.5);
      if (st.r === 1) { flash(); confetti(60); [.25, .75].forEach((fx2, i) => setTimeout(() => firework(fx2, .14), 250 + i * 300)); }
    }
    function fillAll() {
      all.textContent = ''; all.append(el('h4', '', 'แต้มเชฟทั้งห้อง'));
      const g = el('div', 'al'); ranked().forEach((s, i) => { const d = el('div'); d.append(el('span', '', i + 1), el('b', '', s.n), el('strong', '', fmt(s.score))); g.append(d); }); all.append(g);
    }

    /* ---------- วนเฟรม ---------- */
    function update(dt) {
      T += dt;
      if (mode === 'live' || mode === 'last') {
        if (!LIVE) { list.forEach(s => step(s, dt)); left -= dt; }
        if (mode === 'last') { const n = Math.ceil(left); if (n !== tickN) { tickN = n; if (n <= 10 && (n >= 1 || LIVE)) snd('count', n); } } /* 10 วินาทีสุดท้าย: เสียงนับถอยหลังดังทุกวินาที */
        if (!LIVE && left <= 0) { if (mode === 'last') { snd('count', 0); tickN = 99; } left = mode === 'last' ? LAST : 462; }
        if (rush > 0 && !LIVE) { rush -= dt; if (rush <= 0) { rush = 0; toastAdd('rush', null, 'จบชั่วโมงเร่งด่วน', 'กลับสู่แต้มปกติ', 2.2); } }
        ranks(); placeStalls();
      }
      rushK += ((rush > 0 ? 1 : 0) - rushK) * Math.min(1, dt * 3);
      root.dataset.rush = rush > 0 ? 'on' : 'off';
      const mm = Math.floor(left / 60), ss = String(Math.floor(left % 60)).padStart(2, '0');
      const tt = mode === 'end' || mode === 'all' ? 'หมดเวลา' : mm + ':' + ss; if (tm.textContent !== tt) { tm.textContent = tt; tm.classList.toggle('over', tt === 'หมดเวลา'); }
      if (rush > 0) { const r = Math.ceil(rush); rt.textContent = Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0'); }
      if (mode === 'last') curtain.querySelector('.num').textContent = Math.ceil(left);
      updateStalls(dt); updateCrowd();
      if (mode === 'live' && rush > 0 && Math.random() < dt * 40) parts.push({ x: rnd(0, 1), y: .57, vx: rnd(-.01, .01), vy: -rnd(.05, .13), g: 0, l: rnd(1.4, 2.4), m: 2, s: .0035, c: Math.random() < .5 ? '#ff8a3c' : '#ffc857' });
      if (mode === 'live') { sparkT -= dt; const f = list.find(s => s.rank === 1); if (sparkT <= 0 && f) { sparkT = rnd(.25, .6); const p = posOf(f.stall); burst(p.x + rnd(-.07, .07), p.y - rnd(.02, .12), ['#ffe36b', '#ffffff'], 2, .02, 0, .0035, .8); } }
      if (mode === 'end') {
        const st = steps[es];
        if (st && !st.fin) { ep += dt; if (ephase === 'roll' && ep >= st.roll) reveal(); else if (ephase === 'show' && ep >= st.hold) nextStep(); }
        else if (st && st.fin) { if (Math.random() < dt * 14) confetti(1); if (Math.random() < dt * .9) firework(rnd(.15, .85), rnd(.08, .28)); }
      }
      if (cur) { cur.left -= dt; if (cur.left <= 0) { cur = null; toastBox.textContent = ''; } }
      if (!cur && toastQ.length) toastShow(toastQ.shift());
      if ((mode === 'end' || mode === 'all') && mkt) mkt.draw(T, dt); else drawBg();
      drawFx(dt);
    }

    /* ---------- สั่งงานจากปุ่มในหน้า ---------- */
    function setMode(m) {
      mode = m; root.dataset.mode = m; toastQ.length = 0; cur = null; toastBox.textContent = '';
      if (m === 'live' && !LIVE) { reset(); left = 462; }
      if (m === 'last') { if (!LIVE) left = LAST; tickN = 99; }
      root.classList.remove('anning'); ann.className = 'bd-ann';
      if (m === 'end') { buildPodium(); root.querySelectorAll('.show').forEach(e => e.classList.remove('show')); startEnd(); }
      if (m === 'all') fillAll();
      if (m === 'end' || m === 'all') { left = 0; rush = 0; parts.length = 0; endScene(); }
    }
    /* ประกาศผล/คะแนนทุกคน: ฉากตลาดนัดเต็มจอ เชฟทุกคนมาเดินฉลองในตลาด */
    function endScene() {
      if (!window.PX || !PX.market) return;
      if (!mkt || mkt._cv !== mkc) { mkt = PX.market(mkc, { ext: 0, noSign: true, ambient: false }); mkt._cv = mkc; }
      mkt.setCrew(list.map((s, i) => ({ id: 's' + i, n: s.n, chef: s.chef || {} })));
    }
    function menuIdx(k) { const i = MENUS.findIndex(m => m.key === k); return i < 0 ? 0 : i; }
    /* โหมดข้อมูลจริง: รับรายชื่อผู้เล่นจากห้อง แล้วแปลงเป็นเหตุการณ์บนจอ */
    function sync(players, o) {
      o = o || {}; if (o.tiers) tierNeed = o.tiers;
      const ids = Object.keys(players || {}).filter(id => players[id] && players[id].n); let added = false;
      ids.forEach(id => {
        if (byId[id]) return; const p = players[id];
        const s = byId[id] = { id, n: p.n, i: list.length, chef: p.chef || pick(list.length), dish: menuIdx(p.dish), cookDish: menuIdx(p.cook || p.dish), score: p.score || 0, right: p.right || 0, perfect: p.perfect || 0, tier: p.tier || 0, skn: p.skn, st: 'ans', disp: p.score || 0, half: halfTaken ? (p.score || 0) : 0, rank: 99, key: '', lastN: p.last ? p.last.n : 0 };
        list.push(s); added = true;
      });
      if (added) { build2(); ranks(true); }
      if (o.frac >= .7 && !halfTaken) { halfTaken = true; list.forEach(s => { s.half = s.score; }); }
      ids.forEach(id => {
        const p = players[id], s = byId[id]; if (!s) return;
        s.score = p.score || 0; s.right = p.right || 0; s.perfect = p.perfect || 0;
        s.st = p.st === 'cook' ? 'cook' : 'ans'; s.dish = menuIdx(p.dish); s.cookDish = menuIdx(p.cook || p.dish);
        const live = mode === 'live' || mode === 'last';
        if (p.last && p.last.n > s.lastN) { s.lastN = p.last.n; if (live) onServe(s, p.last.got, p.last.mult, MENUS[menuIdx(p.last.dish)]); }
        if ((p.tier || 0) > s.tier) { s.tier = p.tier; s.skn = p.skn; tierN[s.tier] = (tierN[s.tier] || 0) + 1; if (live && tierN[s.tier] <= 3) onSkill(s, true, tierNeed[s.tier - 1]); }
      });
    }
    build(); reset();
    return {
      setMode, update, sync,
      setClock(sec) { left = Math.max(0, sec); },
      setInfo(o) { if (o.code) codeEl.textContent = o.code; },
      setPaused(on) { root.classList.toggle('paused', !!on); },
      setRush(sec) {
        sec = Math.max(0, sec || 0); const was = rush > 0; rush = sec;
        if (!was && sec > 0) { toastAdd('rush', null, 'ชั่วโมงเร่งด่วน!', 'ทุกจานที่เสิร์ฟได้เพิ่ม +' + RUSH_BONUS + ' แต้ม', 3); flash(true); snd('correct'); }
        else if (was && sec <= 0) toastAdd('rush', null, 'จบชั่วโมงเร่งด่วน', 'กลับสู่แต้มปกติ', 2.2);
      },
      standings: () => ranked().map(s => ({ n: s.n, score: s.score, right: s.right, perfect: s.perfect })),
      get mode() { return mode; },
      toggleRush() {
        if (mode !== 'live') return rush > 0;
        if (rush > 0) rush = 0; else { rush = RUSH_LEN; toastAdd('rush', null, 'ชั่วโมงเร่งด่วน!', 'ทุกจานที่เสิร์ฟได้เพิ่ม +' + RUSH_BONUS + ' แต้ม', 3); flash(true); snd('correct'); }
        return rush > 0;
      },
      skill() { if (mode !== 'live' && mode !== 'last') return; const s = list[(Math.random() * list.length) | 0]; s.right = Math.max(s.right, 4); onSkill(s, true); },
      toggleSound() { sound = !sound; return sound; }
    };
  }
};
