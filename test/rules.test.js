import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/modes/aquarium/rules.js';
const live = (rarity) => { const f = R.newFish('a', 'x', 0, rarity), got = { young: 0, adult: 0, old: 0 };
  for (let s = 0; s < 3600; s++) { if (f.full < 50) R.feed(f); const st = R.stage(f.age), e = R.tick(f, 1); got[st] += e.coin; if (e.ready) return { f, got }; } };
test('อยู่ครบ 20 วันแล้วกลับทะเล วัยโตให้เหรียญต่อวันมากที่สุด', () => {
  const { f, got } = live(0); assert.ok(Math.abs(f.age - 20) < 0.05);
  const L = R.LIFE, y = got.young / L.adult, a = got.adult / (L.old - L.adult), o = got.old / (L.sea - L.old); assert.ok(a > y && a > o);
});
test('ยิ่งแรร์ยิ่งได้เหรียญและเพชรมากขึ้นทุกขั้น', () => {
  let c = 0, g = 0; for (let r = 0; r < 5; r++) { const { got } = live(r), t = got.young + got.adult + got.old; assert.ok(t > c); c = t; assert.ok(R.RARITY[r].gems > g); g = R.RARITY[r].gems; }
});
test('ปลาหิวหยุดให้เหรียญ แต่ไม่ตาย', () => {
  const f = R.newFish('a', 'x', 0); for (let s = 0; s < 400; s++) R.tick(f, 1);
  assert.equal(f.full, 0); for (let s = 0; s < 300; s++) assert.equal(R.tick(f, 1).coin, 0);
  R.feed(f); let c = 0; for (let s = 0; s < 20; s++) c += R.tick(f, 1).coin; assert.ok(c > 0);
});
test('เพชรได้เมื่ออยู่ครบอายุเท่านั้น และใช้อัปเกรดตู้', () => {
  const s = R.newSave(), a = R.newFish('a', '', 0, 4), b = R.newFish('b', '', 0, 4); s.fish.push(a, b); b.age = R.LIFE.sea;
  assert.equal(R.depart(s, 'a'), 0); assert.equal(R.depart(s, 'b'), 8); assert.equal(s.coins, 40);
  assert.ok(R.upgrade(s)); assert.equal(s.gems, 4); assert.equal(s.tier, 1); assert.equal(R.upgrade(s), false);
});
test('ปลาครบอายุรออยู่ในตู้จนกว่าจะปล่อย ไม่ให้เหรียญและไม่หิวเพิ่ม', () => {
  const s = R.newSave(), f = { ...R.newFish('a', '', 0, 2), age: R.LIFE.sea, full: 60 }; s.fish.push(f);
  for (let i = 0; i < 600; i++) assert.deepEqual(R.tick(f, 1), { coin: 0, ready: true });
  assert.equal(f.full, 60); assert.equal(R.grown(f), 100); assert.equal(R.depart(s, 'a'), 3);
});
test('โปรตีนเร่งโต: ราคา 100 300 500 โตขึ้นตาม % ไม่เกินเต็มอายุ', () => {
  const s = { ...R.newSave(), coins: 1000, tut: null }, f = R.newFish('a'); s.fish.push(f);
  let g = 0, c = 1000; for (const p of [10, 30, 50]) { assert.ok(R.boost(s, 'a', p)); g += p; c -= p * 10; assert.equal(R.grown(f), g); assert.equal(s.coins, c); }
  assert.equal(R.boost(s, 'a', 30), false); assert.equal(s.coins, 100); assert.equal(R.boost(s, 'a', 20), false); assert.equal(R.boost(s, 'x', 10), false);
  assert.ok(R.boost(s, 'a', 10)); assert.ok(R.ready(f)); assert.equal(f.age, R.LIFE.sea); s.coins = 99; assert.equal(R.boost(s, 'a', 10), false); assert.equal(s.coins, 99);
});
test('โปรตีน 10% ขวดแรกในบทสอนฟรี ขนาดอื่นไม่ฟรี ครั้งเดียวต่อเซฟ', () => {
  const s = { ...R.newSave(), coins: 5 }; s.fish.push(R.newFish('a')); for (const p of [30, 50]) assert.equal(R.boost(s, 'a', p), false); assert.ok(R.boost(s, 'a', 10)); assert.equal(s.coins, 5); assert.equal(R.grown(s.fish[0]), 10);
  assert.equal(R.boost(s, 'a', 10), false); s.tut = {}; assert.equal(R.boost(s, 'a', 10), false); // เปิดบทสอนซ้ำไม่ได้ฟรีอีก
  const t = { ...R.newSave(), coins: 5, tut: null }; t.fish.push(R.newFish('a')); assert.equal(R.boost(t, 'a', 10), false);
});
test('ของแต่งพิเศษซื้อได้ชิ้นละครั้ง เอฟเฟกต์ซื้อให้ปลาทีละตัว เหรียญไม่ติดลบ', () => {
  const s = { ...R.newSave(), coins: 1100 }; assert.ok(R.buyShow(s, 'clam')); assert.equal(R.buyShow(s, 'clam'), false); assert.ok(R.buyShow(s, 'chest')); assert.equal(s.coins, 0); assert.equal(R.buyShow(s, 'castle'), false);
  s.fish.push(R.newFish('a'), R.newFish('b')); s.coins = 700; assert.ok(R.buyAura(s, 'a', 'star')); assert.equal(R.buyAura(s, 'a', 'star'), false); assert.equal(s.coins, 200);
  assert.ok(R.buyAura(s, 'b', 'bubble')); assert.equal(R.buyAura(s, 'a', 'bubble'), false); assert.equal(R.buyAura(s, 'x', 'bubble'), false); assert.equal(s.coins, 50); assert.equal(s.fish[0].aura, 'star');
});
test('สอนเล่นเดินตามลำดับจนได้เพชร และไม่ค้างเมื่อปลาหมดตู้', () => {
  const s = R.newSave(); assert.equal(R.lesson(s), 'draw'); R.addFish(s, R.newFish('a'));
  for (const k of ['feed', 'coin', 'protein']) { assert.equal(R.lesson(s), k); s.tut[k] = 1; } assert.equal(R.lesson(s), 'grow');
  s.fish[0].age = R.LIFE.sea; assert.equal(R.lesson(s), 'release'); R.depart(s, 'a'); assert.equal(R.lesson(s), 'draw');
  s.tut.release = 1; assert.equal(R.lesson(s), 'end'); s.tut = null; assert.equal(R.lesson(s), null);
});
test('วาดปลาเสียเหรียญ ตู้จำกัดจำนวน และเหรียญไม่ติดลบ', () => {
  const s = R.newSave(); assert.ok(R.addFish(s, R.newFish('a'))); assert.equal(s.coins, 10);
  assert.equal(R.addFish(s, R.newFish('b')), false); s.coins = 500; R.addFish(s, R.newFish('b')); R.addFish(s, R.newFish('c'));
  assert.equal(R.addFish(s, R.newFish('d')), false); assert.equal(s.coins, 440);
});
test('ไม่มีทางตัน', () => {
  const s = { ...R.newSave(), coins: 3, food: 0, fish: [] }; assert.ok(R.rescue(s)); assert.equal(s.food, 5); assert.equal(R.rescue(s), false);
  assert.equal(R.fishPrice(s), 0); assert.ok(R.addFish(s, R.newFish('a'))); assert.equal(s.coins, 3); assert.equal(R.canDraw(s), false);
});

test('เครื่องให้อาหารเลี้ยงปลาได้ตามจำนวนที่บอก และรุ่นท็อปซื้ออาหารเอง', () => {
  for (const [lv, n] of [[1, 3], [2, 8], [3, 15]]) {
    const s = { ...R.newSave(), feeder: lv, food: 9999, coins: 0 }, m = {}, low = []; for (let i = 0; i < n; i++) s.fish.push({ ...R.newFish('f' + i), full: 40 + i * 4 });
    for (let t = 0; t < 900; t++) { s.fish.forEach((f) => { f.full = Math.max(0, f.full - 100 / R.FULL_SECONDS); }); if (R.runFeeder(s, m, 1)) R.feed(s.fish.reduce((a, b) => (a.full < b.full ? a : b))); if (t > 300) low.push(Math.min(...s.fish.map((f) => f.full))); }
    assert.ok(Math.min(...low) >= R.HUNGRY - 8, `รุ่น ${lv}: ${Math.min(...low)}`);
  }
  const s = { ...R.newSave(), feeder: 3, food: 0, coins: 10 }; s.fish.push({ ...R.newFish('a'), full: 10 });
  assert.ok(R.runFeeder(s, {}, 1)); assert.equal(s.coins, 0); assert.equal(s.food, 9); s.feeder = 2; s.food = 0; s.coins = 99; assert.equal(R.runFeeder(s, {}, 1), false); assert.equal(s.coins, 99);
});
test('ซื้อเครื่องทีละขั้น ตัวช่วยซื้อได้ตัวละครั้ง ยิ่งแพงยิ่งเร็ว', () => {
  const s = { ...R.newSave(), coins: 230 }; assert.ok(R.buyFeeder(s)); assert.ok(R.buyHelper(s, 'snail')); assert.equal(s.coins, 0); assert.equal(R.buyHelper(s, 'crab'), false); s.coins = 999; assert.equal(R.buyHelper(s, 'snail'), false); assert.equal(s.coins, 999);
  const h = Object.values(R.HELPERS); for (let i = 1; i < h.length; i++) assert.ok(h[i].price > h[i - 1].price && h[i].speed > h[i - 1].speed);
});
