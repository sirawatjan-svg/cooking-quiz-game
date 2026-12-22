/* เพลงหน้าแรก / หน้าตั้งค่าของครู: ปุ่มลอยมุมขวาบน + เริ่มเล่นเมื่อแตะครั้งแรก (เบราว์เซอร์ห้ามเล่นเสียงเองก่อนมีการแตะ)
   จำค่า เปิด/ปิด ไว้ใน localStorage ('ck_music_off') ใช้ร่วมกับหน้าจอครู */
(() => {
  const KEY = 'ck_music_off', mode = (document.currentScript && document.currentScript.dataset.mode) || 'home';
  let started = false, btn = null, hidden = false;
  const isOff = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  const setOff = v => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { } };
  function render() {
    if (!btn) return;
    btn.hidden = hidden;
    btn.textContent = isOff() ? 'เพลง: ปิด' : (started ? 'เพลง: เปิด' : 'แตะเพื่อเปิดเพลง');
    btn.classList.toggle('wait', !isOff() && !started);
  }
  function start() {
    if (started || isOff() || hidden || !window.SFX) return;
    try { SFX.unlock(); SFX.music.start(mode, { restart: true }); started = true; } catch (e) { }
    render();
  }
  function stop() { try { SFX.music.stop(); } catch (e) { } started = false; }
  function mount() {
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pbtn alt hm-btn'; btn.setAttribute('aria-label', 'เปิดหรือปิดเพลงประกอบ');
    document.body.appendChild(btn); render();
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (isOff()) { setOff(false); started = false; start(); }
      else if (started) { setOff(true); stop(); }
      else start();
      render();
    });
    ['pointerup', 'touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, e => { if (e.target !== btn) start(); }, true));
  }
  window.HM = { hide() { hidden = true; stop(); render(); }, get started() { return started; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
