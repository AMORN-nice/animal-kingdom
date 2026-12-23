import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { score, criteriaFor } from '../js/modes/aquarium/score.js';

// ภาพตัวอย่างของแบบลอย เดิน เลื้อย เก็บแบบเดียวกับ drawings.json ชื่อที่มี C = ขีดมั่ว
const data = JSON.parse(readFileSync(new URL('./fixtures/kinds.json', import.meta.url)));
const of = (n, kind = n.split(' ')[0]) => { const d = data[n]; assert.ok(d, n); return score(Int8Array.from(gunzipSync(Buffer.from(d.lab, 'base64')), (v) => v - 1), d.w, d.h, 15, kind); };

for (const kind of ['float', 'walk', 'slither']) {
  test(`${kind}: ยิ่งละเอียดยิ่งแรร์ และขีดมั่วไม่ได้ขั้นสูง`, () => {
    const t = ['outline', 'filled', 'face+2c', 'rich'].map((n) => of(`${kind} ${n}`).rarity);
    assert.deepEqual(t, [...t].sort((a, b) => a - b)); assert.ok(t[0] === 0 && t[1] <= 1 && t[3] >= 3, `${t}`);
    for (const n of Object.keys(data)) if (n.startsWith(`${kind} C`)) assert.ok(of(n).rarity <= 1, n);
  });
  test(`${kind}: คำใบ้ไม่พูดถึงปลาในข้อทั่วไป`, () => {
    const c = criteriaFor(kind); assert.equal(c.length, 5);
    for (const x of c) if (x.key !== 'parts') assert.ok(!x.tips.join().includes('ปลา'), x.key);
  });
}
test('งูทะเลไม่เสียดาวเพราะไม่มีครีบ และเส้นเดียวไม่ใช่ตัว', () => {
  assert.ok(of('slither rich').stars.parts > of('slither rich', 'fish').stars.parts);
  assert.equal(of('slither one line').rarity, 0);
});
