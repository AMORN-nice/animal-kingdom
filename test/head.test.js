import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { headSide } from '../js/core/sticker.js';
const data = JSON.parse(readFileSync(new URL('./fixtures/drawings.json', import.meta.url)));
const flip = (m, w) => m.map((_, i) => m[((i / w) | 0) * w + w - 1 - (i % w)]);
test('เดาทิศหัวไม่ผิดข้าง ทั้งภาพหันซ้ายและภาพกลับด้าน (ดูไม่ออกตอบ 0)', () => {
  let sure = 0;
  for (const [n, d] of Object.entries(data)) if (n[0] === 'H') { // ภาพชุดนี้หัวหันซ้ายทั้งหมด
    const m = new Uint8Array(gunzipSync(Buffer.from(d.lab, 'base64'))), a = headSide(m, d.w, d.h), b = headSide(flip(m, d.w), d.w, d.h);
    assert.ok(a <= 0 && b >= 0, n); if (a < 0) sure++;
  }
  assert.ok(sure >= 10);
});
