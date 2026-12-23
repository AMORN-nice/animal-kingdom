// ชิ้นส่วนหน้าจอที่ทุกโหมดใช้ร่วมกัน
export const $ = (id) => document.getElementById(id);
export const icon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const toastEl = $('toast'); // เก็บตัวเดิมไว้ เพราะย้ายเข้าออกหน้าต่างที่วาดใหม่ได้
let timer;
export function toast(text, ms = 2600) {
  const t = toastEl, open = document.querySelectorAll('dialog[open]');
  (open[open.length - 1] ?? document.body).append(t); // ให้อยู่เหนือหน้าต่างที่เปิดอยู่
  t.textContent = text;
  void t.offsetWidth;
  t.classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => t.classList.remove('on'), ms);
}

const last = {};
function put(id, v, n = v) {
  const el = $(id);
  if (el.textContent !== String(v)) el.textContent = v;
  if (last[id] !== undefined && n > last[id]) {
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  last[id] = n;
}
export function setHud({ coins, gems, food, fish, cap, fishPrice }) {
  put('coins', coins); put('gems', gems); put('food', food);
  put('count', `${fish}/${cap}`, fish);
  $('fish-price').textContent = fish >= cap ? 'ตู้เต็ม' : fishPrice === 0 ? 'ฟรี' : fishPrice;
  $('btn-fish').classList.toggle('poor', fish >= cap || coins < fishPrice);
}

/** เปิดหน้าต่างใหม่ คืน { el, close } และลบตัวเองเมื่อปิด */
export function openDialog({ cls = 'sheet', label, html = '', onCancel, onClose } = {}) {
  const el = document.createElement('dialog');
  el.className = `dlg ${cls}`;
  if (label) el.setAttribute('aria-label', label);
  el.innerHTML = html;
  document.body.append(el);
  let done = false;
  const close = (value) => {
    if (done) return;
    done = true;
    if (el.contains(toastEl)) document.body.append(toastEl);
    if (el.open) el.close();
    el.remove();
    onClose?.(value);
  };
  el.addEventListener('cancel', (e) => { e.preventDefault(); onCancel ? onCancel() : close(); });
  el.addEventListener('close', () => close());
  if (cls.includes('sheet')) el.addEventListener('click', (e) => { if (e.target === el && (e.clientX || e.clientY)) {
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  } });
  el.showModal();
  return { el, close };
}
export const sheetHead = (title, extra = '') => `<header><h2>${esc(title)}</h2>${extra}<button class="x" data-x aria-label="ปิด">${icon('close')}</button></header>`;
