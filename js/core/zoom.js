// ซูมกระดาษวาดรูป: สองนิ้วกาง/ลาก, ล้อเมาส์, และปุ่ม ใช้ transform จึงไม่แตะภาพที่วาด
import { icon } from './ui.js';

const MAX = 5, STEP = 1.5;

export function zoomer(view, paper, board) {
  let s = 1, x = 0, y = 0, hand = false, grip = null, pan = null; // x, y = ระยะเลื่อนจากกลางพื้นที่
  const touch = new Map();
  const bar = document.createElement('div'); bar.className = 'zoom';
  bar.innerHTML = `<button data-z="hand" aria-pressed="false" aria-label="เลื่อนกระดาษ" title="เลื่อนกระดาษ">${icon('hand')}</button><button data-z="out" aria-label="ซูมออก" title="ซูมออก">${icon('minus')}</button><button data-z="in" aria-label="ซูมเข้า" title="ซูมเข้า">${icon('plus')}</button>`;
  view.append(bar);
  const [bHand, bOut, bIn] = bar.children;

  const apply = () => {
    if (s < 1.02) { s = 1; hand = false; }
    const lim = (p, v) => (s === 1 ? 0 : Math.max(0, (p * s - v) / 2 + 20)), mx = lim(paper.offsetWidth, view.clientWidth), my = lim(paper.offsetHeight, view.clientHeight);
    x = Math.min(mx, Math.max(-mx, x)); y = Math.min(my, Math.max(-my, y));
    paper.style.transform = s === 1 ? '' : `translate(${x}px,${y}px) scale(${s})`;
    view.classList.toggle('zoomed', s > 1); view.classList.toggle('panning', hand);
    bHand.hidden = bOut.hidden = s === 1; bIn.disabled = s >= MAX; bHand.setAttribute('aria-pressed', hand);
  };
  /** ซูมโดยให้จุด (cx, cy) บนจออยู่ใต้นิ้วหรือเมาส์เหมือนเดิม */
  const zoomTo = (n, cx, cy) => {
    const r = view.getBoundingClientRect(), u = cx === undefined ? 0 : cx - r.left - r.width / 2, v = cy === undefined ? 0 : cy - r.top - r.height / 2;
    n = Math.min(MAX, Math.max(1, n)); x = u - ((u - x) * n) / s; y = v - ((v - y) * n) / s; s = n; apply();
  };
  const pair = () => { const [a, b] = [...touch.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  const eat = (e) => { e.preventDefault(); e.stopPropagation(); };

  // ดักก่อนถึงกระดาน: นิ้วที่สองแตะเมื่อไร เปลี่ยนจากวาดเป็นซูม
  view.addEventListener('pointerdown', (e) => {
    if (bar.contains(e.target)) return;
    if (e.pointerType === 'touch') touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const stamp = e.target.classList.contains('stamp') && !hand; // ชิ้นส่วนที่ยังไม่แปะ ใช้สองนิ้วย่อขยายชิ้นนั้น
    if (stamp) return;
    if (touch.size >= 2 && e.pointerType === 'touch') {
      if (board.id !== null && !touch.has(board.id)) return; // กำลังวาดด้วยปากกา ไม่ใช่การซูม
      eat(e); board.cancel(); pan = null; if (touch.size === 2) grip = pair(); return;
    }
    if (hand || e.button === 1) { eat(e); pan = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { view.setPointerCapture(e.pointerId); } catch {} }
  }, true);
  view.addEventListener('pointermove', (e) => {
    const t = touch.get(e.pointerId); if (t) { t.x = e.clientX; t.y = e.clientY; }
    if (grip && t) {
      eat(e); if (touch.size !== 2) return;
      const p = pair(); x += p.x - grip.x; y += p.y - grip.y; zoomTo((s * p.d) / grip.d, p.x, p.y); grip = p;
    } else if (pan?.id === e.pointerId) { eat(e); x += e.clientX - pan.x; y += e.clientY - pan.y; pan.x = e.clientX; pan.y = e.clientY; apply(); }
  }, true);
  const end = (e) => {
    touch.delete(e.pointerId);
    if (grip) { grip = touch.size === 2 ? pair() : touch.size ? grip : null; } // นิ้วที่เหลืออยู่ยังไม่วาด จนกว่าจะยกหมด
    if (pan?.id === e.pointerId) pan = null;
  };
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, end, true);
  view.addEventListener('wheel', (e) => { e.preventDefault(); if (board.id !== null) return; zoomTo(s * Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? 0.01 : 0.0025)), e.clientX, e.clientY); }, { passive: false });
  bar.addEventListener('click', (e) => {
    const k = e.target.closest('button')?.dataset.z; if (!k) return; e.stopPropagation();
    if (k === 'hand') { hand = !hand; apply(); } else zoomTo(k === 'in' ? s * STEP : s / STEP);
  });
  const ro = new ResizeObserver(() => { if (view.clientWidth) apply(); }); ro.observe(view); apply();

  return {
    reset() { s = 1; x = y = 0; touch.clear(); grip = pan = null; apply(); },
    /** จุด (px, py) บนกระดาษ 0-1 มองเห็นอยู่ไหม ถ้าไม่ คืนจุดกลางที่เห็น */
    seen(px, py) {
      if (s === 1) return [px, py];
      const w = paper.offsetWidth * s, h = paper.offsetHeight * s, u = (px - 0.5) * w + x, v = (py - 0.5) * h + y;
      return Math.abs(u) < view.clientWidth / 2 - 10 && Math.abs(v) < view.clientHeight / 2 - 10 ? [px, py] : [0.5 - x / w, 0.5 - y / h];
    },
    destroy() { ro.disconnect(); for (const n of ['pointerup', 'pointercancel']) removeEventListener(n, end, true); },
  };
}
