/* ลองเล่นมินิเกมจากหน้าแรก — ไม่ต้องเข้าห้อง ไม่ใช้ฐานข้อมูล ไม่นับแต้ม */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const { MENUS, icon } = PX;
  const SHORT = { moo: 'หมูปิ้ง', burger: 'เบอร์เกอร์', kaprao: 'กะเพรา', somtam: 'ส้มตำ', sushi: 'ซูชิ', tomyum: 'ต้มยำ', cake: 'เค้ก' };
  const views = ['vMenu', 'vIntro', 'vCount', 'vHud', 'vRes'];
  const show = on => views.forEach(v => $(v).classList.toggle('on', v === on));
  const lastOf = {}; let dish = null;

  const game = Kitchen.create({
    canvas: $('kc'),
    onCount(n) { show('vCount'); $('cNum').textContent = n; },
    onPhase(p) { if (p === 'play') show('vHud'); },
    onHint(t) { $('hint').textContent = t; },
    onTime(k, t) { $('tBar').style.width = Math.min(100, k * 100).toFixed(1) + '%'; $('tNum').textContent = t.toFixed(1); },
    onResult(r) {
      lastOf[r.key] = r.tier.name + ' +' + r.pts;
      $('rName').textContent = r.name + 'จานนี้ได้เกรด'; $('rGrade').textContent = r.tier.name;
      $('rGrade').style.color = r.tier.c === '#ffe36b' ? '#c9961a' : r.tier.c === '#f4c7a0' ? '#b07a4a' : r.tier.c;
      $('rPts').textContent = '+' + r.pts; $('rBonus').textContent = 'แข่งจริงจานนี้ได้ +' + r.pts + ' แต้ม (เต็ม ' + MENUS.find(m => m.key === r.key).pts + ')';
      $('rStats').innerHTML = r.stats.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
      show('vRes'); renderMenu();
    }
  });

  function renderMenu() {
    $('menu').innerHTML = MENUS.map(m => `<button type="button" data-key="${m.key}"><canvas width="26" height="26"></canvas><span>${SHORT[m.key] || m.name} <span class="stars">${'★'.repeat(m.stars)}</span><small>${m.time} วินาที · เต็ม ${m.pts} แต้ม</small></span><span class="last">${lastOf[m.key] || ''}</span></button>`).join('');
    $('menu').querySelectorAll('button').forEach(b => b.querySelector('canvas').getContext('2d').drawImage(icon(b.dataset.key), 0, 0));
  }
  function play(key) {
    SFX.unlock(); dish = key; game.load(key);
    const m = MENUS.find(x => x.key === key);
    $('iIcon').getContext('2d').clearRect(0, 0, 26, 26); $('iIcon').getContext('2d').drawImage(icon(key), 0, 0);
    $('iName').innerHTML = 'ร้าน' + m.name + ' <span class="stars">' + '★'.repeat(m.stars) + '</span>';
    $('iList').innerHTML = Kitchen.GAMES[key].intro.map(t => `<li>${t}</li>`).join('');
    if (!game.hasTaught) show('vIntro'); else game.start();
  }
  $('menu').addEventListener('click', e => { const b = e.target.closest('button'); if (b) play(b.dataset.key); });
  $('go').addEventListener('click', () => game.start());
  $('again').addEventListener('click', () => play(dish));
  $('back').addEventListener('click', () => { game.idle(); show('vMenu'); });
  $('mute').addEventListener('click', () => { SFX.setMuted(!SFX.muted); $('mute').textContent = 'เสียง: ' + (SFX.muted ? 'ปิด' : 'เปิด'); });

  let last = performance.now();
  (function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; game.update(dt); game.draw(now / 1000); requestAnimationFrame(frame); })(last);
  renderMenu(); document.addEventListener('contextmenu', e => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault(); });
  window.__pr = { game };
})();
