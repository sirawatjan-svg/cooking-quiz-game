/* รีโมตบนมือถือครู: หยุดเกม ชั่วโมงเร่งด่วน จบเกม + รายงานข้อที่พลาดบ่อย */
(() => {
  const $ = id => document.getElementById(id), P = new URLSearchParams(location.search);
  const code = (P.get('room') || '').replace(/\D/g, ''), key = P.get('k') || '', R = 'ck/' + code;
  let meta = null, qs = [], players = {};
  $('rc').textContent = code || '----';
  const effNow = () => (meta && meta.pausedAt) || Net.now();
  async function send(cmd) { $('msg').textContent = ''; await Net.push(R + '/ctl', { k: key, cmd, t: Net.now() }); $('msg').textContent = 'ส่งคำสั่งแล้ว'; setTimeout(() => $('msg').textContent = '', 1800); }
  $('pause').addEventListener('click', () => send(meta && meta.pausedAt ? 'resume' : 'pause'));
  $('rush').addEventListener('click', () => send(meta && meta.rushUntil > effNow() ? 'rushoff' : 'rush'));
  $('end').addEventListener('click', () => { if (confirm('จบเกมตอนนี้เลยหรือไม่')) send('end'); });
  function draw() {
    if (!meta) return; const l = meta.endAt ? Math.max(0, (meta.endAt - effNow()) / 1000) : meta.durationSec;
    $('tm').textContent = Math.floor(l / 60) + ':' + String(Math.floor(l % 60)).padStart(2, '0');
    $('st').textContent = meta.state === 'lobby' ? 'รอเริ่มเกม' : meta.state === 'end' ? 'จบเกมแล้ว' : meta.pausedAt ? 'หยุดอยู่' : Net.now() < meta.startAt ? 'กำลังนับถอยหลัง' : meta.rushUntil > effNow() ? 'ชั่วโมงเร่งด่วน' : 'กำลังแข่ง';
    $('pause').textContent = meta.pausedAt ? 'เล่นต่อ' : 'หยุดเกม';
    $('rush').textContent = meta.rushUntil > effNow() ? 'ปิดเร่งด่วน' : 'ชั่วโมงเร่งด่วน (60 วิ)';
    const live = meta.state === 'play'; ['pause', 'rush', 'end'].forEach(i => $(i).disabled = !live);
  }
  function report() {
    const ids = Object.keys(players).filter(i => players[i] && players[i].n), ask = {}, miss = {};
    ids.forEach(i => { const p = players[i]; Object.keys(p.ask || {}).forEach(q => { ask[q] = (ask[q] || 0) + p.ask[q]; miss[q] = (miss[q] || 0) + ((p.miss || {})[q] || 0); }); });
    const rows = Object.keys(ask).filter(q => ask[q] >= 3 && miss[q] > 0).map(q => ({ q, a: ask[q], m: miss[q], r: miss[q] / ask[q] })).sort((x, y) => y.r - x.r).slice(0, 3);
    $('miss').innerHTML = rows.length ? rows.map(x => `<div class="miss"><b>${(qs[x.q] && qs[x.q].t) || 'ข้อ ' + (+x.q + 1)}</b><span>ตอบผิด ${x.m} จาก ${x.a} ครั้ง (${Math.round(x.r * 100)}%)</span><div class="bar"><i style="width:${Math.round(x.r * 100)}%"></i></div>${qs[x.q] ? '<span>เฉลย: ' + qs[x.q].a[qs[x.q].c] + '</span>' : ''}</div>`).join('') : '<p class="small">ยังไม่มีข้อที่ผิดบ่อย</p>';
    $('cnt').textContent = ids.length;
    $('top').innerHTML = ids.map(i => players[i]).sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 5).map((p, k) => `<div><span>${k + 1}. ${p.n}</span><b class="num">${p.score || 0}</b></div>`).join('');
  }
  Net.init();
  (async () => {
    if (!code || !key) { $('st').textContent = 'ลิงก์ไม่ครบ ให้สแกน QR จากหน้าจอครูใหม่'; return; }
    await Net.ready();
    const q = await Net.once(R + '/qs'); qs = Array.isArray(q) ? q : Object.values(q || {});
    Net.on(R + '/meta', v => { meta = v; draw(); });
    Net.on(R + '/players', v => { players = v || {}; report(); });
    setInterval(draw, 500);
  })();
})();
