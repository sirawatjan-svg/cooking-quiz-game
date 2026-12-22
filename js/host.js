/* หน้าครู: ตั้งค่า → ล็อบบี้ → แข่ง (จอโปรเจกเตอร์) → ประกาศผล */
(() => {
  const $ = id => document.getElementById(id);
  const { chefFrames } = PX;
  const LOCAL = Net.isLocal, SAVE = 'ck-host';
  let code = '', key = '', meta = null, players = {}, qs = [], board = null, unsubs = [], tick = 0;
  let bgTick = 0, musicOn = (() => { try { return localStorage.getItem('ck_music_off') !== '1'; } catch (e) { return true; } })(), endTimer = 0, ended = false, lastMode = '', lastRush = false, done = {};
  const R = () => 'ck/' + code;
  const base = () => location.origin + location.pathname.replace(/host\.html$/, '');
  const joinUrl = () => base() + 'play.html?room=' + code + (LOCAL ? '&local=1' : '');
  const remoteUrl = () => base() + 'remote.html?room=' + code + '&k=' + key + (LOCAL ? '&local=1' : '');
  const show = id => { ['vSetup', 'vLobby', 'vGame'].forEach(v => $(v).hidden = v !== id); document.body.classList.toggle('ingame', id === 'vGame'); sceneSet(id !== 'vGame'); if (id === 'vGame') wake(); else document.body.classList.remove('idle'); };
  /* จอแข่งเต็มหน้าต่าง: แถบปุ่มซ่อนเองเมื่อไม่ขยับเมาส์ 4 วินาที */
  let idleT = 0, mvx = 0;
  function wake() { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => { if (document.body.classList.contains('ingame')) document.body.classList.add('idle'); }, 4000); }
  addEventListener('mousemove', e => { mvx += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); if (mvx > 24) { mvx = 0; if (document.body.classList.contains('ingame')) wake(); } }, { passive: true });
  addEventListener('keydown', () => { if (document.body.classList.contains('ingame')) wake(); });

  /* ฉากตลาดนัดเต็มจอ (หน้าตั้งค่า + ห้องรอ): เชฟที่เข้าห้องจะโผล่มาเดินในตลาด */
  const scene = PX.market($('bgScene'), { ext: 10, noSign: true, ambient: false });
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let sceneRun = false, sceneLast = 0, lastCnt = 0;
  function sceneFrame(now) { if (!sceneRun) return; const dt = Math.min(.05, Math.max(0, (now - sceneLast) / 1000)); sceneLast = now; scene.draw(calm ? 0 : now / 1000, dt); requestAnimationFrame(sceneFrame); }
  function sceneSet(on) { if (on && !sceneRun) { sceneRun = true; sceneLast = performance.now(); requestAnimationFrame(sceneFrame); } else if (!on) sceneRun = false; }
  sceneSet(true);

  $('mode').textContent = LOCAL ? 'โหมดทดลองในเครื่อง: เปิดหน้านักเรียนในแท็บอื่นของเครื่องนี้เท่านั้น' : 'ห้องออนไลน์: นักเรียนสแกน QR ด้วยมือถือของตัวเอง';

  /* ---------- ตั้งค่า ---------- */
  const sets = QS.bankSets();
  $('bank').innerHTML = '<option value="demo">ชุดทดลอง (' + QS.DEMO.length + ' ข้อ วิชาสังคม)</option>' + sets.map((s, i) => `<option value="${i}">${s.name} (${s.questions.length} ข้อ)</option>`).join('');
  function gather() {
    const v = $('bank').value, base = v === 'demo' ? QS.DEMO : QS.fromBank(sets[+v]);
    return base.concat(QS.parse($('paste').value));
  }
  function info() {
    const q = gather(), sec = +$('mins').value * 60, t = QS.tiers(sec);
    $('qInfo').textContent = 'รวม ' + q.length + ' ข้อ' + (q.length < 8 ? ' (ควรมีอย่างน้อย 8 ข้อ ไม่งั้นข้อจะซ้ำเร็ว)' : '');
    $('tierInfo').textContent = 'สกิลปลดที่ตอบถูกครบ ' + t.join(' / ') + ' ข้อ (คิดจากเวลาแข่งอัตโนมัติ)';
    return q;
  }
  ['bank', 'mins'].forEach(i => $(i).addEventListener('change', info)); $('paste').addEventListener('input', info); info();

  const rnd = n => Array.from({ length: n }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[(Math.random() * 31) | 0]).join('');
  async function create() {
    SFX.unlock(); $('err').textContent = '';
    qs = info(); if (qs.length < 3) { $('err').textContent = 'ต้องมีคำถามอย่างน้อย 3 ข้อ'; return; }
    $('create').disabled = true;
    try {
      await Net.ready();
      for (let i = 0; i < 8; i++) { code = String(1000 + ((Math.random() * 9000) | 0)); if (!(await Net.once('ck/' + code + '/meta'))) break; code = ''; }
      if (!code) throw new Error('สร้างรหัสห้องไม่สำเร็จ ลองใหม่อีกครั้ง');
      key = rnd(8); const sec = +$('mins').value * 60;
      meta = { hostUid: Net.uid() || 'local', title: $('title').value.trim() || 'ครัวน้อยนักปราชญ์', state: 'lobby', durationSec: sec, tiers: QS.tiers(sec), nq: qs.length, createdAt: Net.now(), startAt: 0, endAt: 0, pausedAt: 0, rushUntil: 0 };
      await Net.set(R(), { meta, qs });
      localStorage.setItem(SAVE, JSON.stringify({ code, key }));
      enterLobby();
    } catch (e) { $('err').textContent = 'เปิดห้องไม่สำเร็จ: ' + (e.message || e) + ' (ถ้าเป็นห้องออนไลน์ ต้องวางกฎ Firebase ของเกมนี้ก่อน)'; $('create').disabled = false; }
  }
  $('create').addEventListener('click', create);

  /* ---------- ล็อบบี้ ---------- */
  function qr(el, text) { el.innerHTML = ''; try { new QRCode(el, { text, width: 200, height: 200, correctLevel: QRCode.CorrectLevel.M }); } catch (e) { el.textContent = text; } }
  function enterLobby() {
    show('vLobby'); if (window.HM) HM.hide(); $('code').textContent = code; $('joinUrl').textContent = joinUrl(); $('remoteUrl').textContent = remoteUrl();
    qr($('qr'), joinUrl()); qr($('qr2'), remoteUrl());
    if (musicOn) SFX.music.start('lobby', { restart: true });
    listen();
  }
  function listen() {
    unsubs.forEach(u => u()); unsubs = [];
    unsubs.push(Net.on(R() + '/meta', v => { if (v) meta = v; }));
    unsubs.push(Net.on(R() + '/players', v => { players = v || {}; drawCrew(); if (board) board.sync(players, syncOpts()); }));
    unsubs.push(Net.on(R() + '/ctl', v => { if (v) Object.keys(v).sort().forEach(id => { if (done[id]) return; done[id] = 1; const c = v[id]; Net.remove(R() + '/ctl/' + id); if (c && c.k === key) command(c.cmd); }); }));
  }
  function drawCrew() {
    const ids = Object.keys(players).filter(i => players[i] && players[i].n);
    $('cnt').textContent = ids.length; scene.setCrew(ids.map(id => ({ id, n: players[id].n, chef: players[id].chef || {} })));
    $('lbHint').classList.toggle('empty', !ids.length); $('lbHint').textContent = ids.length ? 'พร้อมเมื่อไหร่ กดเริ่มแข่งได้เลย' : 'สแกน QR ด้วยมือถือ แล้วตั้งชื่อกับแต่งเชฟของตัวเอง';
    if (ids.length > lastCnt && window.SFX && !SFX.muted && musicOn) { try { SFX.pop(); } catch (e) { } } lastCnt = ids.length;
    $('start').disabled = !ids.length || (meta && meta.state !== 'lobby');
    if (meta && meta.state !== 'lobby') return;
    $('crew').textContent = '';
    ids.forEach(id => {
      const p = players[id], d = document.createElement('div'), c = document.createElement('canvas'); c.width = 26; c.height = 34;
      c.getContext('2d').drawImage(chefFrames(p.chef)[0], 0, 0); const n = document.createElement('span'); n.textContent = p.n; d.append(c, n); $('crew').append(d);
    });
  }

  /* ---------- เริ่มแข่ง ---------- */
  const syncOpts = () => ({ tiers: meta && meta.tiers, frac: meta && meta.startAt ? 1 - Math.max(0, left()) / meta.durationSec : 0 });
  const effNow = () => (meta && meta.pausedAt) || Net.now();
  const left = () => meta && meta.endAt ? (meta.endAt - effNow()) / 1000 : (meta ? meta.durationSec : 0);
  async function start() {
    SFX.unlock(); $('start').disabled = true;
    const now = Net.now(), st = now + 5000;
    await Net.update(R() + '/meta', { state: 'play', startAt: st, endAt: st + meta.durationSec * 1000, pausedAt: 0, rushUntil: 0 });
    meta = Object.assign({}, meta, { state: 'play', startAt: st, endAt: st + meta.durationSec * 1000, pausedAt: 0, rushUntil: 0 });
    enterGame();
  }
  $('start').addEventListener('click', start);
  function enterGame() {
    show('vGame'); ended = false; lastMode = ''; lastRush = false;
    board = Board.create($('bd'), { live: true }); board.setInfo({ code }); board.sync(players, syncOpts());
    music('play');
    cancelAnimationFrame(tick); let last = performance.now();
    const frame = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; loop(dt); tick = requestAnimationFrame(frame); };
    tick = requestAnimationFrame(frame);
    /* แท็บถูกซ่อน (เบราว์เซอร์หยุดวาดเฟรม) ให้เวลาและการจบเกมเดินต่อ */
    clearInterval(bgTick); bgTick = setInterval(() => { const n = performance.now(); if (n - last > 700) { loop(Math.min(.25, (n - last) / 1000)); last = n; } }, 500);
  }
  function music(k) {
    if (!musicOn) return;
    const M = { play: ['play'], last: ['play', { bpm: 138, intensity: 1 }], rush: ['rush'], win: ['win'], lobby: ['lobby'] }[k];
    SFX.music.start(M[0], Object.assign({ restart: true }, M[1] || {}));
  }
  function loop(dt) {
    if (!meta) return;
    const l = left(), rushLeft = meta.rushUntil ? (meta.rushUntil - effNow()) / 1000 : 0, paused = !!meta.pausedAt;
    if (meta.state === 'play' && !ended) {
      board.setClock(l); board.setPaused(paused); board.setRush(rushLeft);
      const want = l <= QS.LAST_SEC && Net.now() >= meta.startAt ? 'last' : 'live';
      if (board.mode !== want) { board.setMode(want); music(want === 'last' ? 'last' : (rushLeft > 0 ? 'rush' : 'play')); }
      const r = rushLeft > 0; if (r !== lastRush) { lastRush = r; if (board.mode === 'live') music(r ? 'rush' : 'play'); }
      const wait = Net.now() < meta.startAt;
      $('status').textContent = wait ? 'เริ่มใน ' + Math.ceil((meta.startAt - Net.now()) / 1000) + ' วินาที' : paused ? 'หยุดเกมอยู่' : l > 0 ? 'กำลังแข่ง เหลือ ' + Math.ceil(l) + ' วินาที' : 'หมดเวลา รอจานสุดท้าย…';
      $('pause').textContent = paused ? 'เล่นต่อ' : 'หยุดเกม';
      $('rush').textContent = rushLeft > 0 ? 'ปิดชั่วโมงเร่งด่วน' : 'ชั่วโมงเร่งด่วน (60 วิ)';
      if (l <= 0 && !endTimer) endTimer = setTimeout(finish, 6000);
    }
    board.update(dt);
  }

  /* ---------- คำสั่งจากรีโมต / ปุ่มบนจอ ---------- */
  async function command(cmd) {
    if (!meta || meta.state !== 'play' || ended) return;
    const now = Net.now(), up = {};
    if (cmd === 'pause' && !meta.pausedAt) up.pausedAt = now;
    else if (cmd === 'resume' && meta.pausedAt) { const d = now - meta.pausedAt; up.pausedAt = 0; up.endAt = meta.endAt + d; if (meta.rushUntil) up.rushUntil = meta.rushUntil + d; }
    else if (cmd === 'rush' && !meta.pausedAt) up.rushUntil = now + QS.RUSH_SEC * 1000;
    else if (cmd === 'rushoff') up.rushUntil = 0;
    else if (cmd === 'end') { up.endAt = now; up.pausedAt = 0; }
    else return;
    meta = Object.assign({}, meta, up); await Net.update(R() + '/meta', up);
  }
  $('pause').addEventListener('click', () => command(meta && meta.pausedAt ? 'resume' : 'pause'));
  $('rush').addEventListener('click', () => command(meta && meta.rushUntil > effNow() ? 'rushoff' : 'rush'));
  $('endNow').addEventListener('click', () => { if (confirm('จบเกมตอนนี้เลยหรือไม่')) command('end'); });
  let rpT = 0; const rp = $('remotePop');
  $('remoteBtn').addEventListener('click', () => { rp.hidden = false; clearTimeout(rpT); rpT = setTimeout(() => rp.hidden = true, 45000); });
  $('remoteClose').addEventListener('click', () => { rp.hidden = true; clearTimeout(rpT); });
  rp.addEventListener('click', e => { if (e.target === rp) { rp.hidden = true; clearTimeout(rpT); } });
  $('ctlWake').addEventListener('click', wake);
  $('mus').addEventListener('click', toggleMusic); $('music').addEventListener('click', toggleMusic);
  function toggleMusic() { musicOn = !musicOn; try { localStorage.setItem('ck_music_off', musicOn ? '0' : '1'); } catch (e) { } $('mus').textContent = $('music').textContent = 'เพลง: ' + (musicOn ? 'เปิด' : 'ปิด'); if (!musicOn) SFX.music.stop(); else music(meta && meta.state === 'play' ? (board && board.mode === 'last' ? 'last' : 'play') : 'lobby'); }
  $('mus').textContent = $('music').textContent = 'เพลง: ' + (musicOn ? 'เปิด' : 'ปิด');
  $('snd').addEventListener('click', e => { const on = board.toggleSound(); e.currentTarget.textContent = 'เสียงจอครู: ' + (on ? 'เปิด' : 'ปิด'); });
  if (!document.fullscreenEnabled) $('full').hidden = true;
  $('full').addEventListener('click', () => $('proj').requestFullscreen().catch(() => { $('full').hidden = true; }));

  /* ---------- จบเกม ---------- */
  async function finish() {
    if (ended) return; ended = true; endTimer = 0;
    await Net.update(R() + '/meta', { state: 'end' }); meta.state = 'end';
    board.setPaused(false); board.setRush(0); board.setMode('end'); music('win');
    $('endBar').hidden = false; wake(); $('status').textContent = 'ประกาศผล (แตะจอเพื่อข้ามไปคนถัดไป)';
    ['pause', 'rush', 'endNow'].forEach(i => $(i).disabled = true);
    $('ctl').querySelector('.bar2').style.display = 'none'; /* แถบปุ่มระหว่างแข่งไม่จำเป็นตอนประกาศผล ไม่ให้บังแท่น */
  }
  $('showAll').addEventListener('click', () => board.setMode('all'));
  $('csv').addEventListener('click', () => {
    const rows = [['อันดับ', 'ชื่อ', 'แต้มเชฟ', 'ตอบถูก', 'จานเพอร์เฟกต์']].concat(board.standings().map((s, i) => [i + 1, s.n, s.score, s.right, s.perfect]));
    const blob = new Blob(['\ufeff' + rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'คะแนน-' + code + '.csv'; a.click();
  });
  $('again').addEventListener('click', () => { localStorage.removeItem(SAVE); SFX.music.stop(); location.reload(); });

  /* ---------- กลับเข้าห้องเดิมเมื่อรีเฟรช ---------- */
  Net.init();
  (async () => {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (!s) return;
      await Net.ready(); const m = await Net.once('ck/' + s.code + '/meta');
      if (!m || m.state === 'end' || m.hostUid !== (Net.uid() || 'local')) { localStorage.removeItem(SAVE); return; }
      code = s.code; key = s.key; meta = m;
      if (m.state === 'lobby') enterLobby(); else { listen(); enterGame(); }
    } catch (e) { /* เริ่มห้องใหม่ตามปกติ */ }
  })();
})();
