import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { classify, score, nextTip } from '../js/modes/aquarium/score.js';

// ภาพตัวอย่างวาดด้วยกระดานจริงแล้วเก็บเป็น label (0 = นอกตัว, 1-15 = สี, 16 = กระดาษ)
// ชื่อขึ้นต้น H = วาดตั้งใจ, C = ขีดมั่วหรือพยายามโกงคะแนน, ½ = ภาพเดิมวาดเล็กลงครึ่งหนึ่ง
const data = JSON.parse(readFileSync(new URL('./fixtures/drawings.json', import.meta.url)));
const names = Object.keys(data), of = (n) => {
  const d = data[n]; assert.ok(d, n);
  return score(Int8Array.from(gunzipSync(Buffer.from(d.lab, 'base64')), (v) => v - 1), d.w, d.h, 15);
};

test('ภาพที่ตั้งใจและละเอียดขึ้นได้ขั้นสูงขึ้น', () => {
  const r = (n) => of('H ' + n).rarity;
  for (const n of ['outline 1c', 'toddler blob', 'toddler blob+tail', 'filled 1c', 'hand-coloured 2c']) assert.ok(r(n) <= 1, n);
  assert.equal(r('eye+stripes'), 2);
  assert.equal(r('rich'), 3); assert.equal(r('very rich'), 4);
  const t = ['outline 1c', 'filled 1c', 'eye+stripes', 'rich', 'very rich'].map((n) => of('H ' + n).total);
  assert.deepEqual(t, [...t].sort((a, b) => a - b));
});
test('ขีดมั่ว จุดสุ่ม และบล็อกสี ได้ไม่เกินขั้นพิเศษ', () => {
  const cheats = names.filter((n) => n[0] === 'C'); assert.ok(cheats.length >= 14);
  for (const n of cheats) assert.ok(of(n).rarity <= 1, `${n} ${JSON.stringify(of(n))}`);
});
test('ขนาดที่วาดบนกระดาษแทบไม่มีผลกับขั้น', () => {
  const half = names.filter((n) => n.endsWith('½')); assert.ok(half.length >= 8);
  for (const n of half) assert.ok(Math.abs(of(n).rarity - of(n.slice(0, -2)).rarity) <= 1, n);
});
test('สองขั้นบนต้องมีทั้งสีและลวดลาย', () => {
  for (const n of names) { const s = of(n); if (s.rarity >= 3) assert.ok(s.stars.color >= 2 && s.stars.pattern >= 2, n); }
});
test('คำใบ้ชี้ข้อที่ดาวน้อยที่สุด และไม่มีเมื่อเต็มทุกข้อ', () => {
  assert.match(nextTip({ color: 3, cover: 3, pattern: 3, parts: 0, neat: 3 }), /ปลาใช้อะไร/);
  assert.equal(nextTip({ color: 3, cover: 3, pattern: 3, parts: 3, neat: 3 }), null);
});
test('classify: สีเทียนดำไม่กลายเป็นน้ำตาล และสีผสมตรงรอยต่อไม่นับเป็นสีใหม่', () => {
  const pal = ['#1f2328', '#7a4a2b', '#ff7a1a'], k = 3, w = 6, h = 4, W = w * k, px = new Uint8ClampedArray(W * h * k * 4);
  for (let i = 0; i < W * h * k; i++) {
    const x = i % W, c = x < 9 ? (i % 2 ? [31, 35, 40] : [75, 78, 82]) : x === 9 ? [143, 78, 33] : [255, 122, 26];
    px.set([...c, 255], i * 4);
  }
  const lab = classify(px, new Uint8Array(W * h * k).fill(1), w, h, k, pal);
  assert.ok(!lab.includes(1)); assert.equal(lab[0], 0); assert.equal(lab[5], 2);
});
