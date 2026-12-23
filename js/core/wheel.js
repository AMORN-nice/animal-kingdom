// วงล้อสี: หมุนรอบวง = เฉดสี ออกจากกลาง = สดขึ้น แถบล่าง = สว่าง/มืด
export const toHex = (h, s, v) => { const f = (n) => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }; return `#${f(5)}${f(3)}${f(1)}`; };
export const toHsv = (c) => { const n = parseInt(c.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, v = Math.max(r, g, b), d = v - Math.min(r, g, b); const h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, v ? d / v : 0, v]; };

export function wheel(box, { color, onPick }) {
  const N = 480, disc = document.createElement('canvas'), bar = document.createElement('input'), dot = document.createElement('i'), wrap = document.createElement('div');
  disc.width = disc.height = N; wrap.className = 'disc'; wrap.tabIndex = 0; wrap.setAttribute('role', 'slider'); wrap.setAttribute('aria-label', 'วงล้อสี ลูกศรซ้ายขวาเปลี่ยนเฉด ขึ้นลงเปลี่ยนความสด');
  Object.assign(bar, { type: 'range', min: 0, max: 100, id: 'wheel-light' }); bar.setAttribute('aria-label', 'ความสว่าง'); wrap.append(disc, dot); box.append(wrap, bar);
  let [h, s, v] = toHsv(color); const x = disc.getContext('2d'), im = x.createImageData(N, N); let drawn = -1;
  const paint = () => {
    if (drawn !== v) { // วาดวงตามความสว่างปัจจุบัน
      drawn = v; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = i - N / 2 + 0.5, b = j - N / 2 + 0.5, r = Math.hypot(a, b) / (N / 2), p = (j * N + i) * 4; if (r > 1.01) { im.data[p + 3] = 0; continue; } const H6 = ((Math.atan2(b, a) / 6.283185 + 1) % 1) * 6, S = Math.min(1, r); for (let k = 0; k < 3; k++) { const q = ([5, 3, 1][k] + H6) % 6; im.data[p + k] = 255 * (v - v * S * Math.max(0, Math.min(q, 4 - q, 1))); } im.data[p + 3] = Math.max(0, Math.min(1, (1.0 - r) * N * 0.5)) * 255; }
      x.putImageData(im, 0, 0);
    }
    const a = (h * Math.PI) / 180; dot.style.left = `${50 + Math.cos(a) * s * 50}%`; dot.style.top = `${50 + Math.sin(a) * s * 50}%`; dot.style.background = toHex(h, s, v);
    bar.value = Math.round(v * 100); bar.style.setProperty('--full', toHex(h, s, 1)); wrap.setAttribute('aria-valuetext', toHex(h, s, v));
  };
  const emit = (done) => { paint(); onPick(toHex(h, s, v), done); };
  const at = (e) => { const r = wrap.getBoundingClientRect(), a = (e.clientX - r.left) / r.width - 0.5, b = (e.clientY - r.top) / r.height - 0.5; h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360; s = Math.min(1, Math.hypot(a, b) * 2); if (v < 0.15) v = 1; };
  let held = false;
  wrap.addEventListener('pointerdown', (e) => { e.preventDefault(); held = true; try { wrap.setPointerCapture(e.pointerId); } catch {} at(e); emit(false); });
  wrap.addEventListener('pointermove', (e) => { if (held) { at(e); emit(false); } });
  for (const n of ['pointerup', 'pointercancel']) wrap.addEventListener(n, () => { if (held) { held = false; emit(true); } });
  for (const n of ['touchstart', 'touchmove']) wrap.addEventListener(n, (e) => e.preventDefault(), { passive: false });
  wrap.addEventListener('keydown', (e) => { const k = { ArrowRight: [6, 0], ArrowLeft: [-6, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key]; if (!k) return; e.preventDefault(); h = (h + k[0] + 360) % 360; s = Math.min(1, Math.max(0, s + k[1])); emit(true); });
  bar.addEventListener('input', () => { v = bar.value / 100; emit(false); }); bar.addEventListener('change', () => emit(true));
  paint();
  return { set(c) { [h, s, v] = toHsv(c); paint(); } };
}
