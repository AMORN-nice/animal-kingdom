// ภาพตู้ปลาบนหน้าแรก: สัตว์ที่ผู้เล่นวาดเองว่ายอยู่ ถ้ายังไม่มีใช้ตัวอย่างของแต่ละแบบ
import { water, move } from '../../core/studio.js';
import { loadCanvas } from '../../core/sticker.js';
import { calm } from '../../core/ui.js';
import { store } from '../../core/store.js';
import { KINDS, demo } from './kinds.js';

// ที่ยืนของแต่ละตัว: กลางตู้ (u, v) และขนาดเทียบกับตู้
const SPOTS = [[0.24, 0.32, 0.4], [0.72, 0.28, 0.4], [0.5, 0.58, 0.4], [0.2, 0.7, 0.34], [0.82, 0.66, 0.34]];

export async function cover(c) {
  const db = store('aquarium');
  const s = await db.get('state').catch(() => null), mine = [];
  for (const f of (s?.fish ?? []).slice(-SPOTS.length)) { const b = await db.get('book:' + f.id).catch(() => null); if (b) mine.push({ im: await loadCanvas(b.img), style: f.style }); }
  const list = mine.length ? mine : KINDS.map((k) => ({ im: demo(k), style: k.style }));
  const free = SPOTS.map((_, i) => i), take = (low) => free.splice(low ? free.length - 1 : 0, 1)[0];
  for (const a of list) a.spot = SPOTS[take(a.style === 7)];

  const x = c.getContext('2d'), still = calm(), t0 = performance.now(); let raf;
  const draw = (now) => {
    raf = requestAnimationFrame(draw);
    const r = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * r), H = Math.round(c.clientHeight * r); if (!W || !H) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const t = still ? 0.6 : (now - t0) / 1000; water(x, W, H, t);
    x.fillStyle = '#d9b98a'; x.beginPath(); x.moveTo(0, H); x.lineTo(0, H * 0.87); x.quadraticCurveTo(W * 0.4, H * 0.8, W, H * 0.88); x.lineTo(W, H); x.fill();
    for (const [i, a] of list.entries()) {
      const [u, v, k] = a.spot, w = W * k * 1.5, h = H * k * 1.5, sway = still ? 0 : Math.sin(t * 0.35 + i * 2) * W * 0.03;
      x.save(); x.translate(W * u - w / 2 + sway, a.style === 7 ? H * 0.96 - h : H * v - h / 2); move(x, a.im, w, h, t + i * 1.7, a.style); x.restore();
    }
  };
  raf = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(raf);
}
