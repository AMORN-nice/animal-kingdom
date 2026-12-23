// สะพานระหว่างกระดานวาดกับการให้คะแนน: ครอบพอดีตัวและย่อให้ขนาดเท่ากันก่อน
// วาดตัวเล็กหรือใหญ่บนกระดาษจึงได้คะแนนใกล้เคียงกัน
import { bodyMask, inkMask } from '../../core/sticker.js';
import { COLORS } from '../../core/board.js';
import { classify, score } from './score.js';

export const WORK = 200, FINE = 3; // ช่องตามด้านยาว และจำนวนพิกเซลต่อช่อง

/** ตาราง label ที่ใช้ให้คะแนน { lab, w, h } หรือ null ถ้ายังไม่ได้วาด */
export function sample(canvas, mask = bodyMask(canvas), palette = COLORS, alias = []) {
  if (!mask) return null;
  const [x0, y0, x1, y1] = mask.box, bw = x1 - x0, bh = y1 - y0, k = canvas.width / mask.w;
  const s = WORK / Math.max(bw, bh), w = Math.max(8, Math.round(bw * s)), h = Math.max(8, Math.round(bh * s));
  const grab = (src, f, smooth) => {
    const c = document.createElement('canvas'); c.width = w * FINE; c.height = h * FINE;
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = smooth;
    x.drawImage(src, x0 * f, y0 * f, bw * f, bh * f, 0, 0, c.width, c.height);
    return x.getImageData(0, 0, c.width, c.height).data;
  };
  const art = grab(canvas, k, false), m = grab(mask.canvas, 1, true), body = new Uint8Array(m.length / 4);
  for (let i = 0; i < body.length; i++) body[i] = m[i * 4 + 3] > 127 ? 1 : 0;
  return { lab: classify(art, body, w, h, FINE, palette, alias), w, h };
}

/** สีจากวงล้อนับเป็นสีใหม่เมื่อต่างจากสีอื่นชัดเจน เฉดใกล้กันมากนับเป็นสีเดียว */
export function distinct(mixed) {
  const v = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, out = [...COLORS], alias = [];
  for (const c of mixed) {
    const a = v(c), far = out.map((o) => { const b = v(o); return 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2; }), min = Math.min(...far);
    if (min > 9000 && out.length < 40) out.push(c); else alias.push([c, far.indexOf(min)]);
  }
  return { palette: out, alias };
}

/** ให้คะแนนภาพบนกระดาน คืน { stars, total, rarity, raw } หรือ null ถ้ายังไม่ได้วาด */
export function evaluate(canvas, mask, mixed = [], kind = 'fish') {
  // หนวดและขามีช่องว่างคั่น จึงใช้รูปที่ตัดขอบจริง ไม่นับช่องว่างเป็นเนื้อตัว
  if (kind !== 'fish' && !(mask = inkMask(canvas))) return null;
  const { palette, alias } = distinct(mixed), s = sample(canvas, mask, palette, alias);
  return s && score(s.lab, s.w, s.h, palette.length, kind);
}
