// จุดเริ่มเกม: โหมดใหม่ (เช่น สวนสัตว์) เพิ่มเป็นโฟลเดอร์ใน modes/ แล้วลงทะเบียนตรงนี้
const MODES = {
  aquarium: () => import('./modes/aquarium/index.js'),
};
const current = 'aquarium';

MODES[current]().then((m) => m.start()).catch((e) => {
  console.error(e);
  const l = document.getElementById('loading');
  l.classList.remove('done');
  l.querySelector('span').textContent = 'เปิดเกมไม่ได้ ลองอัปเดตเบราว์เซอร์แล้วเปิดใหม่อีกครั้ง';
});
