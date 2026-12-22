/* มือถือนักเรียน: เข้าห้อง → ตอบคำถาม → (ถูก) ทำอาหาร → แต้มเชฟ */
(() => {
  const $ = id => document.getElementById(id);
  const { MENUS, CHEF, PRESETS, chefFrames, icon } = PX;
  const params = new URLSearchParams(location.search), LOCAL = Net.isLocal;
  const S = { code: '', pid: '', name: '', chef: Object.assign({}, PRESETS[(Math.random() * PRESETS.length) | 0]), score: 0, right: 0, wrong: 0, perfect: 0, dishes: 0, tier: 0, skn: '', ready: false, armed: false, dish: 'moo', st: 'ans', last: null, ask: {}, miss: {}, lastN: 0 };
  let meta = null, qs = [], order = [], oi = 0, started = false, over = false, locked = false, cur = null, autoT = 0, game = null, unsub = [];
  const R = () => 'ck/' + S.code;
  const views = ['vJoin', 'vWait', 'vQuiz', 'vIntro', 'vCount', 'vHud', 'vRes', 'vEnd'];
  const show = on => views.forEach(v => $(v).classList.toggle('on', v === on));
  const effNow = () => (meta && meta.pausedAt) || Net.now();
  const left = () => meta && meta.endAt ? (meta.endAt - effNow()) / 1000 : 1e9;
  const rushOn = () => meta && meta.rushUntil && meta.rushUntil > effNow();
  const SHORT = { moo: 'หมูปิ้ง', burger: 'เบอร์เกอร์', kaprao: 'กะเพรา', somtam: 'ส้มตำ', sushi: 'ซูชิ', tomyum: 'ต้มยำ', cake: 'เค้ก' };
  const skName = k => (MENUS.find(m => m.key === k) || MENUS[0]).skill.split(':')[0];

  /* ---------- เข้าห้อง ---------- */
  const OPT = [['hair', 'ทรงผม', CHEF.hairNames], ['hairCol', 'สีผม', CHEF.hairColNames], ['hat', 'หมวก', CHEF.hatNames], ['skin', 'สีผิว', CHEF.skinNames], ['apron', 'ผ้ากันเปื้อน', CHEF.apronNames]];
  function drawOpts() {
    $('opts').innerHTML = OPT.map(([k, l, n]) => `<button class="pbtn alt" type="button" data-k="${k}">${l}<small>${n[S.chef[k]]}</small></button>`).join('') + '<button class="pbtn" type="button" data-k="rand" style="grid-column:1/-1;text-align:center;background:#ff7a59">สุ่มทั้งหมด</button>';
  }
  $('opts').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
    if (k === 'rand') OPT.forEach(([kk, , n]) => S.chef[kk] = (Math.random() * n.length) | 0); else S.chef[k] = (S.chef[k] + 1) % OPT.find(o => o[0] === k)[2].length;
    drawOpts(); SFX.flip && SFX.flip();
  });
  const meCtx = $('me').getContext('2d'), wCtx = $('wChef').getContext('2d');
  $('room').value = (params.get('room') || '').replace(/\D/g, '').slice(0, 4);
  try { $('nm').value = localStorage.getItem('ck-name') || ''; } catch (e) { /* ไม่เก็บชื่อก็ได้ */ }

  async function join() {
    SFX.unlock(); $('jerr').textContent = '';
    const code = $('room').value.trim(), name = $('nm').value.trim();
    if (!/^\d{4}$/.test(code)) { $('jerr').textContent = 'ใส่รหัสห้อง 4 หลัก'; return; }
    if (!name) { $('jerr').textContent = 'ใส่ชื่อเชฟก่อน'; return; }
    $('join').disabled = true;
    try {
      await Net.ready(); S.code = code; S.name = name;
      const m = await Net.once(R() + '/meta');
      if (!m) throw new Error('ไม่พบห้องนี้ ตรวจรหัสอีกครั้ง');
      if (m.state === 'end') throw new Error('ห้องนี้แข่งจบแล้ว');
      const q = await Net.once(R() + '/qs'); qs = Array.isArray(q) ? q : Object.values(q || {});
      if (!qs.length) throw new Error('ห้องนี้ยังไม่มีคำถาม');
      try { localStorage.setItem('ck-name', name); } catch (e) { /* ข้าม */ }
      let pid = null; try { pid = localStorage.getItem('ck-pid-' + code + (params.get('as') || '')); } catch (e) { /* ข้าม */ }
      const old = pid ? await Net.once(R() + '/players/' + pid) : null;
      if (old) { Object.assign(S, { score: old.score || 0, right: old.right || 0, wrong: old.wrong || 0, perfect: old.perfect || 0, tier: old.tier || 0, skn: old.skn || '', dish: old.dish || 'moo', ask: old.ask || {}, miss: old.miss || {}, last: old.last || null, lastN: old.last ? old.last.n : 0, chef: old.chef || S.chef, dishes: old.dishes || 0, ready: !!old.ready }); }
      else { pid = 'p' + Math.random().toString(36).slice(2, 10); try { localStorage.setItem('ck-pid-' + code + (params.get('as') || ''), pid); } catch (e) { /* ข้าม */ } }
      S.pid = pid; meta = m; push();
      $('qTotal').textContent = S.score; enter();
    } catch (e) { $('jerr').textContent = e.message || String(e); $('join').disabled = false; }
  }
  $('join').addEventListener('click', join);

  /* ---------- ส่งข้อมูลให้จอครู ---------- */
  function push(extra) {
    const o = { n: S.name, chef: S.chef, score: S.score, right: S.right, wrong: S.wrong, perfect: S.perfect, dishes: S.dishes, tier: S.tier, skn: S.skn, ready: S.ready, st: S.st, dish: S.dish, cook: S.cook || S.dish, seen: Net.now() };
    if (S.last) o.last = S.last;
    if (Object.keys(S.ask).length) { o.ask = S.ask; o.miss = S.miss; }
    Net.update(R() + '/players/' + S.pid, Object.assign(o, extra || {}));
  }

  /* ---------- เตรียมเกม ---------- */
  let practice = false;
  function enter() {
    game = Kitchen.create({
      canvas: $('kc'),
      onCount(n) { show('vCount'); $('cNum').textContent = n; },
      onPhase(p) { if (p === 'play') show('vHud'); },
      onHint(t) { $('hint').textContent = t; },
      onTime(k, t) { $('tBar').style.width = Math.min(100, k * 100).toFixed(1) + '%'; $('tNum').textContent = t.toFixed(1); },
      onResult: result
    });
    game.load(S.dish);
    $('dishes').innerHTML = MENUS.map(m => `<button type="button" data-key="${m.key}" aria-pressed="${m.key === S.dish}"><canvas width="26" height="26"></canvas>${SHORT[m.key] || m.name}<small>${'★'.repeat(m.stars)}</small></button>`).join('');
    $('dishes').querySelectorAll('button').forEach(b => b.querySelector('canvas').getContext('2d').drawImage(icon(b.dataset.key), 0, 0));
    unsub.push(Net.on(R() + '/meta', v => { if (!v) { alert('ครูปิดห้องแล้ว'); location.href = location.pathname; return; } meta = v; }));
    const fillDishes = box => { box.innerHTML = $('dishes').innerHTML; box.querySelectorAll('button').forEach(b => b.querySelector('canvas').getContext('2d').drawImage(icon(b.dataset.key), 0, 0)); };
    fillDishes($('wDishes'));
    show('vWait'); skillBtn(); waitScene();
    requestAnimationFrame(frame);
  }
  /* ห้องรอ: ฉากตลาดนัด เชฟของเราเดินอยู่ในตลาด (อยู่ในช่วงที่มองเห็นบนจอมือถือ) */
  document.addEventListener('contextmenu', e => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault(); });
  let wMk = null, eMk = null, eKey = '';
  function endScene(v) {
    const cv = $('eScene'); if (!cv) return;
    if (!eMk) eMk = PX.market(cv, { ext: 10, noSign: true });
    const r = cv.getBoundingClientRect(), vis = Math.min(1, (r.width / Math.max(1, r.height)) / (480 / 280)), mid = 240, half = Math.max(36, vis * 240 - 26);
    const crew = [{ id: 'me', me: true, n: S.name, chef: S.chef, lo: mid - half, hi: mid + half - 10 }];
    Object.keys(v || {}).filter(k => k !== S.pid && v[k] && v[k].n).slice(0, 18).forEach(k => crew.push({ id: k, n: v[k].n, chef: v[k].chef || {}, lo: mid - half, hi: mid + half - 10 }));
    const key = crew.map(c => c.id).join(','); if (key !== eKey) { eKey = key; eMk.setCrew(crew); }
  }
  function waitScene() {
    const cv = $('wScene'); if (!cv) return;
    if (!wMk) wMk = PX.market(cv, { ext: 10, noSign: true });
    const r = cv.getBoundingClientRect(), vis = Math.min(1, (r.width / Math.max(1, r.height)) / (480 / 280)), mid = 240, half = Math.max(36, vis * 240 - 26);
    wMk.setCrew([{ id: 'me', me: true, n: S.name, chef: S.chef, lo: mid - half, hi: mid + half - 10 }]);
  }
  function pickDish(key) {
    S.dish = key; SFX.tick && SFX.tick(false); game.load(S.dish);
    ['dishes', 'wDishes'].forEach(id => $(id).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.key === key)));
  }
  $('dishes').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || locked) return;
    pickDish(b.dataset.key); S.st = 'ans'; push();
  });
  $('wDishes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickDish(b.dataset.key); });

  /* ---------- ลองเล่น (ห้องรอ) ไม่นับแต้ม ไม่ส่งข้อมูลไปครู ---------- */
  function tryDish() {
    SFX.unlock(); practice = true; game.load(S.dish);
    const m = MENUS.find(x => x.key === S.dish);
    $('iChip').textContent = 'ลองเล่น ไม่นับแต้ม';
    $('iIcon').getContext('2d').clearRect(0, 0, 26, 26); $('iIcon').getContext('2d').drawImage(icon(S.dish), 0, 0);
    $('iName').innerHTML = 'ร้าน' + m.name + ' <span class="stars">' + '★'.repeat(m.stars) + '</span>';
    $('iList').innerHTML = Kitchen.GAMES[S.dish].intro.map(t => `<li>${t}</li>`).join('');
    if (!game.hasTaught) show('vIntro'); else game.start();
  }
  $('wTry').addEventListener('click', tryDish);
  $('pAgain').addEventListener('click', tryDish);
  function leavePractice() { practice = false; game.idle(); $('iChip').textContent = 'ตอบถูก! +20 แต้ม'; $('pAgain').hidden = true; $('next').textContent = 'ข้อถัดไป'; show('vWait'); }

  /* ---------- ตอบคำถาม ---------- */
  function nextQuestion() {
    clearTimeout(autoT); if (over) return;
    if (practice) { practice = false; $('iChip').textContent = 'ตอบถูก! +20 แต้ม'; $('pAgain').hidden = true; $('next').textContent = 'ข้อถัดไป'; }
    if (!order.length || oi >= order.length) { order = QS.shuffle(qs.map((_, i) => i)); oi = 0; }
    const idx = order[oi++]; cur = { idx, q: qs[idx] }; locked = false;
    $('qNo').textContent = S.right + S.wrong + 1; $('qTotal').textContent = S.score;
    $('qText').textContent = cur.q.t; $('qNote').textContent = ''; $('qSmall').textContent = 'ตอบถูกได้ +20 แต้ม แล้วไปทำอาหาร';
    $('ans').innerHTML = cur.q.a.map((t, i) => `<button class="pbtn" type="button" data-i="${i}" style="background:${['#ff8a6a', '#6ec1ff', '#ffd36b', '#9be07f'][i]}"><i>${'ABCD'[i]}</i>${t}</button>`).join('');
    S.st = 'ans'; game.idle(); game.load(S.dish); show('vQuiz');
  }
  $('ans').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || locked || over) return;
    SFX.unlock(); locked = true; const i = +b.dataset.i, ok = i === cur.q.c, kid = cur.idx;
    S.ask[kid] = (S.ask[kid] || 0) + 1;
    if (ok) {
      b.classList.add('ok'); SFX.correct(); S.right++; S.score += 20; $('qTotal').textContent = S.score;
      let up = false;
      if (S.tier < 3 && meta.tiers && S.right >= meta.tiers[S.tier]) { S.tier++; S.carry = S.armed; S.ready = true; S.skn = skName(S.dish); up = true; } /* ถ้าเปิดสกิลเก่าไว้แล้ว ให้ใช้เก่ากับจานนี้ ส่วนสกิลใหม่เก็บไว้ใช้จานถัดไป */
      push(); skillBtn();
      if (up) { $('qNote').textContent = 'ปลดสกิล ' + S.skn + '!'; setTimeout(() => SFX.skill && SFX.skill(), 150); }
      else $('qNote').textContent = 'ถูกต้อง! ไปทำอาหารกัน';
      setTimeout(() => { if (!over) toCook(); }, up ? 1300 : 650);
    } else {
      b.classList.add('bad'); [...$('ans').children][cur.q.c].classList.add('ok'); SFX.wrong();
      S.wrong++; S.miss[kid] = (S.miss[kid] || 0) + 1; push();
      $('qNote').textContent = cur.q.e ? 'เฉลย: ' + cur.q.e : 'ข้อนี้ยังไม่ถูก ไปข้อใหม่';
      autoT = setTimeout(nextQuestion, cur.q.e ? 2600 : 1500);
    }
  });

  /* ---------- สกิล ---------- */
  function skillBtn() {
    const b = $('sk'); b.classList.toggle('on', S.ready); b.classList.toggle('armed', S.armed);
    b.textContent = S.armed ? 'เปิดสกิลแล้ว (แตะอีกครั้งเพื่อยกเลิก)' : 'ใช้สกิล ' + S.skn + ' กับจานถัดไป';
  }
  $('sk').addEventListener('click', () => { if (!S.ready || locked) return; S.armed = !S.armed; SFX.tick && SFX.tick(S.armed); skillBtn(); });

  /* ---------- ทำอาหาร ---------- */
  function toCook() {
    const m = MENUS.find(x => x.key === S.dish);
    S.st = 'cook'; S.cook = S.dish; push();
    $('iIcon').getContext('2d').clearRect(0, 0, 26, 26); $('iIcon').getContext('2d').drawImage(icon(S.dish), 0, 0);
    $('iName').innerHTML = 'ร้าน' + m.name + ' <span class="stars">' + '★'.repeat(m.stars) + '</span>';
    $('iList').innerHTML = Kitchen.GAMES[S.dish].intro.map(t => `<li>${t}</li>`).join('');
    if (!game.hasTaught) { show('vIntro'); } else startCook();
  }
  function startCook() {
    if (!practice && S.armed) { game.setAssist(true); S.armed = false; S.ready = !!S.carry; S.carry = false; skillBtn(); }
    game.start();
  }
  $('go').addEventListener('click', startCook);
  function practiceResult(r) {
    $('rName').textContent = r.name + 'จานนี้ได้เกรด'; $('rGrade').textContent = r.tier.name;
    $('rGrade').style.color = r.tier.c === '#ffe36b' ? '#c9961a' : r.tier.c === '#f4c7a0' ? '#b07a4a' : r.tier.c;
    $('rPts').textContent = '+' + r.pts; $('rBonus').textContent = 'ลองเล่น ไม่นับแต้ม (แข่งจริงจานนี้ได้ +' + r.pts + ')';
    $('rStats').innerHTML = r.stats.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
    $('pAgain').hidden = false; $('next').textContent = 'กลับห้องรอ'; show('vRes');
  }
  function result(r) {
    if (practice) { practiceResult(r); return; }
    const mult = r.tier.mult, bonus = rushOn() ? 30 : 0, got = r.pts + bonus;
    S.score += got; S.dishes++; if (mult === 1) S.perfect++; S.st = 'ans';
    S.last = { n: ++S.lastN, dish: r.key, mult, got }; push();
    $('qTotal').textContent = S.score;
    $('rName').textContent = r.name + 'จานนี้ได้เกรด'; $('rGrade').textContent = r.tier.name;
    $('rGrade').style.color = r.tier.c === '#ffe36b' ? '#c9961a' : r.tier.c === '#f4c7a0' ? '#b07a4a' : r.tier.c;
    $('rPts').textContent = '+' + got; $('rBonus').textContent = bonus ? 'รวมโบนัสชั่วโมงเร่งด่วน +' + bonus : (r.assist ? 'ใช้สกิลช่วยจานนี้' : 'แต้มเชฟ');
    $('rStats').innerHTML = r.stats.concat([['แต้มรวมตอนนี้', S.score]]).map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
    show('vRes'); clearTimeout(autoT); autoT = setTimeout(() => { if ($('vRes').classList.contains('on')) nextQuestion(); }, 4500);
  }
  $('next').addEventListener('click', () => { if (practice) leavePractice(); else nextQuestion(); });

  /* ---------- จบเกม ---------- */
  let endShown = false;
  function showEnd() {
    if (endShown) return; endShown = true; over = true; clearTimeout(autoT); game.idle(); S.st = 'ans'; push(); show('vEnd');
    $('eScore').textContent = S.score;
    $('eStats').innerHTML = [['ตอบถูก', S.right + ' ข้อ'], ['ทำอาหาร', S.dishes + ' จาน'], ['จานเพอร์เฟกต์', S.perfect + ' จาน']].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
    unsub.push(Net.on(R() + '/players', v => {
      if (!v) return; endScene(v); const all = Object.keys(v).map(k => v[k]).filter(p => p && p.n).sort((a, b) => (b.score || 0) - (a.score || 0));
      const r = all.findIndex(p => (p.score || 0) <= S.score) + 1 || all.length;
      $('eRank').textContent = meta && meta.state === 'end' ? 'อันดับที่ ' + r + ' จาก ' + all.length + ' คน' : 'รอครูประกาศผลบนจอ';
      $('eTitle').textContent = meta && meta.state === 'end' ? 'จบการแข่งขัน' : 'หมดเวลา!';
    }));
  }

  /* ---------- วนเฟรม ---------- */
  let last = performance.now();
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
    if (meta) {
      const n = Net.now(), paused = !!meta.pausedAt;
      $('vPause').classList.toggle('on', paused && started && !over);
      if (!over) {
        if (meta.state === 'lobby') { $('wTitle').textContent = 'รอครูเริ่มเกม'; $('wNum').hidden = true; $('wSub').textContent = 'เชฟ ' + S.name + ' อยู่ในห้องแล้ว'; }
        else if (meta.state === 'play' && n < meta.startAt) { $('wTitle').textContent = 'เตรียมตัว!'; $('wNum').hidden = false; $('wNum').textContent = Math.ceil((meta.startAt - n) / 1000); $('wSub').textContent = 'ข้อแรกกำลังมา'; }
        else if (meta.state === 'play' && !started) { started = true; nextQuestion(); }
        if (started && left() <= 0) showEnd();
        if (meta.state === 'end') showEnd();
      } else if (meta.state === 'end' && !paused) { /* ผลอันดับอัปเดตจาก listener */ }
    }
    if (game && !over) { if (!(meta && meta.pausedAt)) game.update(dt); game.draw(t); }
    if ($('vJoin').classList.contains('on')) { const f = chefFrames(S.chef), bl = (t % 3.4) < .12; meCtx.clearRect(0, 0, 26, 34); meCtx.drawImage(f[bl ? 1 : 0], 0, 0); }
    else if ($('vEnd').classList.contains('on') && eMk) eMk.draw(calm ? 0 : t, dt);
    else if ($('vWait').classList.contains('on')) { if (wMk) wMk.draw(calm ? 0 : t, dt); const f = chefFrames(S.chef); wCtx.clearRect(0, 0, 26, 34); wCtx.drawImage(f[(t % 3.4) < .12 ? 1 : 0], 0, 0); }
    requestAnimationFrame(frame);
  }
  $('mute').addEventListener('click', () => { SFX.setMuted(!SFX.muted); $('mute').textContent = 'เสียง: ' + (SFX.muted ? 'ปิด' : 'เปิด'); });
  window.__ck = { S, get game() { return game; } };
  Net.init(); drawOpts(); requestAnimationFrame(frame);
  if (params.get('room') && localStorage.getItem('ck-name')) $('nm').focus(); else if (params.get('room')) $('nm').focus();
})();
