// กติกาของตู้ปลา แยกจากภาพ ปรับสมดุลเกมได้ที่ไฟล์นี้ไฟล์เดียว
// เหรียญ: ได้จากปลาในตู้ ใช้ซื้ออาหารและวาดปลาใหม่ / เพชร: ได้ตอนปลากลับทะเล ใช้อัปเกรดตู้
export const SEC_PER_DAY = 60;                     // 1 นาทีที่เปิดเล่น = ปลาอายุ 1 วัน
export const LIFE = { adult: 3, old: 15, sea: 20 }; // วัน
export const FULL_SECONDS = 240;                   // อิ่มเต็มที่แล้วหิวจนหมดใน 4 นาที
export const HUNGRY = 25;                          // ต่ำกว่านี้หยุดปล่อยเหรียญ
export const PELLET = 34;
export const PACK = { price: 10, amount: 10 };
export const FISH_PRICE = 30;
export const MAX_COINS = 36;
export const COIN = { young: { every: 18, value: 2 }, adult: { every: 13, value: 4 }, old: { every: 16, value: 3 } };
export const RARITY = [
  { name: 'น่ารัก', coin: 1, gems: 1 },
  { name: 'พิเศษ', coin: 1.5, gems: 2 },
  { name: 'หายาก', coin: 2, gems: 3 },
  { name: 'มหัศจรรย์', coin: 3, gems: 5 },
  { name: 'ตำนาน', coin: 4, gems: 8 },
];
export const PARTS_CAP = 2, HAND_MIN = 6;     // ใช้ชิ้นส่วนสำเร็จรูปแล้วลงมือเองไม่ถึง 6 ครั้ง ได้สูงสุด 'หายาก'
export const TIERS = [
  { name: 'ตู้เริ่มต้น', gems: 0, fish: 3, decor: 4, size: 4.4 },
  { name: 'ตู้ไม้น้ำ', gems: 4, fish: 6, decor: 8, size: 5.3 },
  { name: 'ตู้ขอนไม้ใหญ่', gems: 15, fish: 10, decor: 12, size: 6.3 },
  { name: 'ตู้ยักษ์', gems: 40, fish: 15, decor: 16, size: 7.3 },
];
// เครื่องให้อาหาร: ซื้อทีละขั้น โรยอาหารจากกระปุกของผู้เล่นเมื่อมีปลาอิ่มไม่ถึง feedAt
export const FEED_AT = 45;
export const FEEDERS = [null,
  { name: 'เครื่องให้อาหารจิ๋ว', price: 150, every: 24, refill: false, about: 'โรยอาหารเอง พอสำหรับปลาราว 3 ตัว' },
  { name: 'เครื่องให้อาหารตั้งเวลา', price: 400, every: 10, refill: false, about: 'โรยถี่ขึ้น พอสำหรับปลาราว 8 ตัว' },
  { name: 'เครื่องให้อาหารอัจฉริยะ', price: 900, every: 5, refill: true, about: 'พอสำหรับปลาเต็มตู้ อาหารหมดก็ซื้อเพิ่มเอง' },
];
// ตัวช่วยเก็บเหรียญ: speed = ส่วนของความสูงตู้ต่อวินาที, reach = ระยะเก็บ, swims = ว่ายไปรับเหรียญกลางน้ำได้
export const HELPERS = {
  snail: { name: 'หอยทากใจเย็น', price: 80, speed: 0.05, reach: 0.06, size: 0.17, about: 'เดินช้า เก็บทีละเหรียญ' },
  crab: { name: 'ปูขยัน', price: 250, speed: 0.12, reach: 0.08, size: 0.2, about: 'เดินไวกว่าหอยทาก 2 เท่า' },
  robot: { name: 'หุ่นยนต์แม่เหล็ก', price: 600, speed: 0.18, reach: 0.28, size: 0.22, about: 'วิ่งเร็ว ดูดเหรียญรอบตัวได้หลายเหรียญ' },
  octopus: { name: 'หมึกน้อยมือไว', price: 1200, speed: 0.36, reach: 0.16, size: 0.24, swims: true, about: 'เร็วที่สุด ว่ายไปรับเหรียญได้ก่อนถึงพื้น' },
};
// โปรตีนเร่งโต: อายุเพิ่มทันทีเป็น % ของทั้งชีวิต ราคา 10 เหรียญต่อ 1%
export const PROTEIN = [10, 30, 50].map((pct) => ({ pct, price: pct * 10 }));
export const ready = (f) => f.age >= LIFE.sea;                              // ครบอายุ รอผู้เล่นปล่อยกลับทะเล
export const grown = (f) => Math.min(100, Math.floor((f.age / LIFE.sea) * 100 + 1e-6));
/** ช่วงสอนเล่น โปรตีน 10% ขวดแรกฟรี ใช้สิทธิ์ได้ครั้งเดียวต่อเซฟ แม้เปิดบทสอนซ้ำ */
export const freeDose = (s, p) => p.pct === 10 && !!s.tut && !s.gift;
export const doseCost = (s, p) => (freeDose(s, p) ? 0 : p.price);
export function boost(s, id, pct) {
  const p = PROTEIN.find((x) => x.pct === pct), f = s.fish.find((x) => x.id === id);
  if (!p || !f || ready(f) || s.coins < doseCost(s, p)) return false;
  s.coins -= doseCost(s, p); if (freeDose(s, p)) s.gift = 1; f.age = Math.min(LIFE.sea, f.age + (pct / 100) * LIFE.sea); return true;
}
/** บทเรียนที่กำลังสอน s.tut: null = ปิด, object = ทำอะไรไปแล้วบ้าง */
export const LESSONS = ['draw', 'feed', 'coin', 'protein', 'grow', 'release'];
export function lesson(s) {
  if (!s.tut) return null;
  if (s.tut.release) return 'end';
  if (!s.fish.length) return 'draw';
  if (s.fish.some(ready)) return 'release';
  return ['feed', 'coin', 'protein'].find((k) => !s.tut[k]) ?? 'grow';
}
// ของแต่งพิเศษ: ซื้อครั้งเดียว ขยับได้ ลากย้ายที่ได้ ไม่นับรวมกับของแต่งที่วาด size, tall = ส่วนของความสูงตู้
export const SHOWS = {
  clam: { name: 'หอยมุกยักษ์', price: 300, size: 0.24, tall: 0.6, about: 'อ้าปากโชว์มุก พ่นฟองเป็นระยะ' },
  chest: { name: 'หีบสมบัติ', price: 800, size: 0.25, tall: 0.75, about: 'ฝาเปิดเองเห็นทองเต็มหีบ' },
  castle: { name: 'ปราสาทใต้น้ำ', price: 2000, size: 0.4, tall: 1.1, about: 'หลังใหญ่ มีไฟในหน้าต่าง ธงโบกได้' },
  volcano: { name: 'ภูเขาไฟใต้ทะเล', price: 5000, size: 0.38, tall: 0.65, about: 'ลาวาเรืองแสง พ่นประกายไฟเป็นช่วง ๆ' },
  sub: { name: 'เรือดำน้ำสีเหลือง', price: 12000, size: 0.3, tall: 0.85, swims: true, about: 'แล่นไปมารอบตู้ด้วยตัวเอง' },
};
export function buyShow(s, k, at = {}) { const d = SHOWS[k]; if (!d || s.shows[k] || s.coins < d.price) return false; s.coins -= d.price; s.shows[k] = { u: 0, w: 0.5, ...at, out: true }; return true; }
// เอฟเฟกต์ติดตัวปลาหนึ่งตัว อยู่จนปลากลับทะเล
export const AURAS = {
  bubble: { name: 'ฟองวิบวับ', price: 150, about: 'มีฟองลอยตามตัว' },
  star: { name: 'ละอองดาว', price: 500, about: 'โปรยดาวสีทองไปตลอดทาง' },
  rainbow: { name: 'รุ้งเรืองแสง', price: 1500, about: 'ตัวเหลือบแสงสีรุ้งไหลไปมา' },
};
export function buyAura(s, id, k) { const a = AURAS[k], f = s.fish.find((x) => x.id === id); if (!a || !f || f.aura === k || s.coins < a.price) return false; s.coins -= a.price; f.aura = k; return true; }
export function buyFeeder(s) { const f = FEEDERS[s.feeder + 1]; if (!f || s.coins < f.price) return false; s.coins -= f.price; s.feeder++; return true; }
export function buyHelper(s, k) { const h = HELPERS[k]; if (!h || s.helpers.includes(k) || s.coins < h.price) return false; s.coins -= h.price; s.helpers.push(k); return true; }
/** เครื่องให้อาหารเดินเวลา คืน true เมื่อต้องโรย 1 เม็ด (หักอาหารให้แล้ว) falling = เม็ดที่ยังลอยอยู่ */
export function runFeeder(s, m, sec, falling = 0) {
  const f = FEEDERS[s.feeder]; if (!f) return false;
  m.wait = Math.max(0, (m.wait ?? 0) - sec);
  if (m.wait > 0 || s.fish.filter((x) => x.full < FEED_AT).length <= falling) return false;
  if (s.food <= 0 && !(f.refill && buyFood(s))) return false;
  s.food--; m.wait = f.every; return true;
}
export const stage = (age) => (age >= LIFE.old ? 'old' : age >= LIFE.adult ? 'adult' : 'young');
export const STAGE_NAME = { young: 'วัยเด็ก', adult: 'โตเต็มวัย', old: 'วัยแก่' };
export const newSave = () => ({ v: 1, coins: 40, gems: 0, food: 10, tier: 0, drawn: 0, fish: [], decor: [], loose: [], feeder: 0, helpers: [], shows: {}, tut: {} });
export const newFish = (id, name, style, rarity = 0) => ({ id, name, style, rarity, age: 0, full: 80, drop: 8 });
export const coinValue = (f) => Math.round(COIN[stage(f.age)].value * RARITY[f.rarity].coin);

/** เดินเวลาปลาหนึ่งตัว คืน { coin, ready } ตัวที่ครบอายุแล้วไม่หิวเพิ่ม และไม่ให้เหรียญ */
export function tick(f, sec, canDrop = true) {
  if (ready(f)) return { coin: 0, ready: true };
  f.age += sec / SEC_PER_DAY;
  f.full = Math.max(0, f.full - (100 / FULL_SECONDS) * sec);
  const ev = { coin: 0, ready: ready(f) };
  if (f.full >= HUNGRY && canDrop && !ev.ready) {
    f.drop -= sec;
    if (f.drop <= 0) { f.drop = COIN[stage(f.age)].every * (0.8 + Math.random() * 0.4); ev.coin = coinValue(f); }
  }
  return ev;
}
export const feed = (f) => { f.full = Math.min(100, f.full + PELLET); };
export const scaleOf = (age) => (age >= LIFE.adult ? 1 : 0.6 + 0.4 * (age / LIFE.adult));
export function buyFood(s) { if (s.coins < PACK.price) return false; s.coins -= PACK.price; s.food += PACK.amount; return true; }
/** ไม่มีทางตัน: อาหารหมดและเหรียญไม่พอซื้อ ได้อาหารฟรี */
export function rescue(s) { if (s.food > 0 || s.coins >= PACK.price) return false; s.food += 5; return true; }
/** ไม่มีทางตัน: ตู้ว่างและเหรียญไม่พอ วาดปลาได้ฟรี */
export const fishPrice = (s) => (s.fish.length === 0 && s.coins < FISH_PRICE ? 0 : FISH_PRICE);
export const isFull = (s) => s.fish.length >= TIERS[s.tier].fish;
export const canDraw = (s) => !isFull(s) && s.coins >= fishPrice(s);
export function addFish(s, f) { if (!canDraw(s)) return false; s.coins -= fishPrice(s); s.fish.push(f); s.drawn++; return true; }
/** ปลาออกจากตู้ ได้เพชรเฉพาะตัวที่อยู่ครบอายุ */
export function depart(s, id) {
  const i = s.fish.findIndex((f) => f.id === id); if (i < 0) return 0;
  const [f] = s.fish.splice(i, 1), g = ready(f) ? RARITY[f.rarity].gems : 0;
  s.gems += g; return g;
}
export function upgrade(s) { const t = TIERS[s.tier + 1]; if (!t || s.gems < t.gems) return false; s.gems -= t.gems; s.tier++; return true; }
