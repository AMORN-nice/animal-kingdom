// จุดเริ่มเกม: โหมดใหม่ (เช่น สวนสัตว์) เพิ่มเป็นโฟลเดอร์ใน modes/ แล้วลงทะเบียนตรงนี้
import { openHome } from './core/home.js';
import { $ } from './core/ui.js';

const MODES = {
  aquarium: { name: 'ตู้ปลา', load: () => import('./modes/aquarium/index.js'), cover: (c) => import('./modes/aquarium/cover.js').then((m) => m.cover(c)) },
};
const running = {};

const enter = (key) => (running[key] ??= MODES[key].load().then((m) => m.start())).catch((e) => {
  console.error(e);
  const l = $('loading');
  l.classList.remove('done');
  l.querySelector('span').textContent = 'เปิดเกมไม่ได้ ลองอัปเดตเบราว์เซอร์แล้วเปิดใหม่อีกครั้ง';
});

if (new URLSearchParams(location.search).get('test') === '1' && location.hostname === 'localhost') { document.body.classList.remove('at-home'); enter('aquarium'); } // ชุดทดสอบเข้าตู้ตรง ๆ
else {
  const home = await openHome(MODES, enter);
  $('btn-home').onclick = async () => { await Promise.all(Object.values(running).map(async (r) => (await r)?.save?.())); home(); };
  home();
}
