// แบบของสัตว์น้ำที่เลือกก่อนวาด: ท่าเคลื่อนไหว โครงจาง ชิ้นส่วน และเกณฑ์ให้ดาวของแต่ละแบบ
// style คือเลขท่าที่เก็บในเซฟ: 0-3 ว่ายแบบปลา, 6 ลอย, 7 เดิน, 8 เลื้อย (4-5 เป็นของแต่งตู้)
import { PARTS, drawPart, anchor as fishAnchor, circle, star, heart, spikes } from './parts.js';
import { criteriaFor } from './score.js';

const INK = '#1f2328', WHITE = '#ffffff';
const each = (xs, f) => xs.map(f).join('');
const fishPart = (key, more) => ({ ...PARTS.find((p) => p.key === key), ...more });

// ---- ลอย: จุดยึดหนวดอยู่ขอบล่างของหมวก ----
const strand = (x, w, len, bend) => `M${x - w} -45C${x - w + bend} ${len * 0.3} ${x - w - bend} ${len * 0.65} ${x + bend * 0.3} ${len}C${x + w - bend * 0.4} ${len * 0.65} ${x + w + bend} ${len * 0.3} ${x + w} -45Z`;
const curl = (x, len) => `M${x} -30q34 ${len / 8} 0 ${len / 4}t0 ${len / 4}t0 ${len / 4}t0 ${len / 4}`;
const ruffle = (x, w, len) => { const n = 4, h = (len + 40) / n; return `M${x - w / 2} -40${each([...Array(n)], () => `q${-w * 1.1} ${h / 2} 0 ${h}`)}h${w}${each([...Array(n)], () => `q${w * 1.1} ${-h / 2} 0 ${-h}`)}Z`; };
const bell = (rim, k, eyeY = -40) => ({ tentacle: [0, rim, k], frill: [0, rim, k], pattern: [0, 0], eye: [68, eyeY, 0.8], mouth: [4, eyeY + 62, 0.8] });
const FLOAT = [
  { key: 'body', name: 'หมวก', layer: 'over', items: [
    { name: 'โดมกลม', d: 'M-220 70C-230-120-120-210 0-210 120-210 230-120 220 70 150 110 70 50 0 90-70 50-150 110-220 70Z', an: bell(70, 1) },
    { name: 'ร่มบาน', d: 'M-270 40C-230-110-110-160 0-160 110-160 230-110 270 40 200 80 160 20 100 60 50 90 30 40 0 60-30 40-50 90-100 60-160 20-200 80-270 40Z', an: bell(48, 1.15, -50) },
    { name: 'เห็ดสูง', d: 'M-150 80C-200 20-190-230 0-240 190-230 200 20 150 80 90 110 40 80 0 90-40 80-90 110-150 80Z', an: bell(75, 0.72, -60) },
    { name: 'จานแบน', d: 'M-290 30C-220-70-110-110 0-110 110-110 220-70 290 30 180 80 90 70 0 80-90 70-180 80-290 30Z', an: bell(55, 1.1, -36) },
    { name: 'หัวใจ', d: 'M0 100C-90 70-250-20-230-140-200-240-60-240 0-150 60-240 200-240 230-140 250-20 90 70 0 100Z', an: bell(45, 0.62, -65) },
    { name: 'หมึก', d: 'M0-270C90-230 190-160 190-110 160-125 135-120 125-105 150-20 140 50 110 90 60 110-60 110-110 90-140 50-150-20-125-105-135-120-160-125-190-110-190-160-90-230 0-270Z', an: bell(80, 0.66, -20) },
  ] },
  { key: 'tentacle', name: 'หนวด', layer: 'under', thumb: 0.27, dy: -36, items: [
    { name: 'ริบบิ้น', d: each([-150, -75, 0, 75, 150], (x, i) => strand(x, 23, 310 - (i % 2) * 50, i % 2 ? 34 : -34)) },
    { name: 'เส้นเล็ก', d: each([-165, -118, -70, -23, 23, 70, 118, 165], (x, i) => strand(x, 11, 320 - (i % 3) * 45, i % 2 ? 26 : -26)) },
    { name: 'หนวดหมึก', d: each([-150, -90, -30, 30, 90, 150], (x) => strand(x, 29, 250, x * 0.35)), deco: [[each([-150, -90, -30, 30, 90, 150], (x) => circle(x + x * 0.06, 40, 9) + circle(x + x * 0.05, 90, 8) + circle(x, 140, 6)), WHITE]] },
    { name: 'หยิก', line: 17, d: each([-150, -75, 0, 75, 150], (x, i) => curl(x, 300 - (i % 2) * 60)) },
    { name: 'สั้นสลับยาว', d: each([-160, -96, -32, 32, 96, 160], (x, i) => strand(x, 19, i % 2 ? 350 : 170, i % 2 ? 40 : -20)) },
    { name: 'ลูกปัด', d: each([-150, -75, 0, 75, 150], (x, i) => each([...Array(9 - (i % 2) * 2)], (_, j) => circle(x + Math.sin(j * 0.9 + i) * 12, -20 + j * 33, 18))) },
  ] },
  { key: 'frill', name: 'ระบาย', layer: 'under', thumb: 0.27, dy: -34, items: [
    { name: 'ระบายคู่', d: ruffle(-58, 40, 250) + ruffle(58, 40, 250) },
    { name: 'ระบายใหญ่', d: ruffle(0, 100, 260) },
    { name: 'สามแถบ', d: ruffle(-110, 32, 190) + ruffle(0, 32, 270) + ruffle(110, 32, 190) },
    { name: 'กระโปรง', d: 'M-190-50L-225 80Q-180 130-135 85-90 135-45 88 0 138 45 88 90 135 135 85 180 130 225 80L190-50Z' },
    { name: 'สายดาว', line: 0, d: each([-120, 0, 120], (x) => star(x, 60, 42) + star(x, 140, 36) + star(x, 212, 30)) + each([-120, 0, 120], (x) => `M${x - 6} -45h12V40h-12Z`) },
  ] },
  fishPart('pattern'), fishPart('eye'), fishPart('mouth'),
];

// ---- เดิน: จุดยึดขาอยู่ขอบล่างของตัว ----
const legs6 = each([-1, 1], (s) => each([[60, 1], [115, 1.15], [165, 1.3]], ([x, k]) => `M${s * x} -50L${s * (x + 85 * k)} 5 ${s * (x + 100 * k)} 130 ${s * (x + 55 * k)} 42 ${s * (x - 34)} -10Z`));
const claw = (s, k = 1) => { const p = (x, y) => `${s * (190 + (x - 190) * k)} ${y * k}`; return `M${p(170, 40)}L${p(265, -55)}C${p(225, -140)} ${p(255, -225)} ${p(330, -235)}L${p(322, -165)} ${p(385, -220)}C${p(430, -150)} ${p(395, -70)} ${p(312, -35)}L${p(215, 70)}Z`; };
const arm = (s) => (s < 0 ? 'M-170 30L-262-52-292-22-205 65Z' : 'M170 30L205 65 292-22 262-52Z');
const boot = (x) => `M${x - 28} -40V60H${x - 34}V108H${x + 72}Q${x + 72} 64 ${x + 28} 58V-40Z`;
const crawl = (o) => ({ legs: [0, 100], claw: [0, -10], feeler: [60, -135], pattern: [0, 0], eye: [80, -45, 0.9], mouth: [60, 45, 0.9], ...o });
const WALK = [
  { key: 'body', name: 'ลำตัว', layer: 'over', items: [
    { name: 'ปู', d: 'M-230 10C-210-120-90-150 0-150 90-150 210-120 230 10 180 110 80 130 0 130-80 130-180 110-230 10Z', an: crawl({ feeler: [0, -140] }) },
    { name: 'กุ้ง', d: 'M280-30C210-130 60-170-60-150-200-125-290-20-285 110-280 175-220 190-190 155-195 85-150 35-60 42 40 62 200 60 280-30Z', deco: [['M20-155Q-20-50 20 50M-75-147Q-105-50-70 40M-165-105Q-165-20-130 52M-240-25Q-215 30-185 95', 'line']], an: crawl({ legs: [40, 45, 0.7], claw: [120, -10, 0.62], feeler: [205, -95], eye: [175, -55, 0.75], mouth: [215, 5, 0.6] }) },
    { name: 'หอยทาก', d: `M-290 140C-200 80 120 120 190 60 200-20 215-70 270-70 330-60 325 40 300 90 270 150 200 150-290 140Z${circle(-45, -25, 155)}`, deco: [['M-45-25C-20-60 20-20-10 15-50 50-110 10-95-45-70-110 40-100 60-30 70 40 20 95-45 95', 'line']], an: crawl({ legs: [0, 125, 0.6], claw: [190, 40, 0.4], feeler: [275, -60, 0.7], pattern: [-45, -25], eye: [272, -25, 0.6], mouth: [285, 45, 0.6] }) },
    { name: 'ดาวทะเล', d: star(0, 0, 265), an: crawl({ legs: [0, 85, 0.8], claw: [0, 0, 0.8], feeler: [0, -190, 0.7], eye: [48, -25, 0.8], mouth: [8, 48, 0.8] }) },
    { name: 'เต่า', d: 'M-230 90C-215-90-90-170 20-170 140-170 215-80 228 15 250-35 350-40 352 30 350 95 280 105 225 90Z', deco: [['M-215 40Q0 90 225 40M-60-155L-90 60M90-155L110 60', 'line']], an: crawl({ legs: [0, 80], claw: [90, 10, 0.75], feeler: [290, -30, 0.6], eye: [295, 12, 0.6], mouth: [320, 55, 0.55] }) },
    { name: 'หอยเม่น', d: spikes, an: crawl({ legs: [0, 195, 0.75], claw: [0, 0], feeler: [0, -200, 0.8] }) },
  ] },
  { key: 'legs', name: 'ขา', layer: 'under', thumb: 0.21, dy: -10, items: [
    { name: 'ขาปู', d: legs6 },
    { name: 'ขาสั้น', d: each([-150, -55, 45, 140], (x) => `M${x - 26} -45V72Q${x} 104 ${x + 26} 72V-45Z`) },
    { name: 'ขาเล็กเยอะ', d: each([-176, -132, -88, -44, 0, 44, 88, 132, 176], (x) => `M${x - 14} -45L${x - 20} 80 ${x + 4} 92 ${x + 14} -45Z`) },
    { name: 'ขาพาย', d: 'M-90-50C-160 0-260 50-290 110-200 150-90 90-30-20ZM60-50C80 40 130 120 220 140 270 90 200 0 150-50Z' },
    { name: 'รองเท้าบู๊ต', d: boot(-120) + boot(60) },
    { name: 'เท้าหอย', d: 'M-250 55C-240 0-160-40 0-40 160-40 240 0 280 40 290 80 220 85 0 85-200 85-255 90-250 55Z' },
  ] },
  { key: 'claw', name: 'ก้ามและแขน', layer: 'under', thumb: 0.16, dy: 14, items: [
    { name: 'ก้ามคู่', d: claw(-1) + claw(1) },
    { name: 'ก้ามโตข้างเดียว', d: claw(-1, 0.6) + claw(1, 1.25) },
    { name: 'มือกลม', d: arm(-1) + arm(1) + circle(-320, -85, 58) + circle(320, -85, 58) },
    { name: 'ก้ามหัวใจ', d: arm(-1) + arm(1) + heart(-325, -110, 72) + heart(325, -110, 72) },
    { name: 'แขนดาว', d: arm(-1) + arm(1) + star(-325, -100, 80) + star(325, -100, 80) },
  ] },
  { key: 'feeler', name: 'หนวดบนหัว', layer: 'under', thumb: 0.36, dy: 26, items: [
    { name: 'หนวดโค้ง', line: 14, d: 'M-30 40C-30-60-70-120-140-130M30 40C30-60 70-120 140-130' },
    { name: 'ปลายกลม', d: `M-46 45L-66-70H-50L-22 45ZM22 45L50-70H66L46 45Z${circle(-60, -92, 27)}${circle(60, -92, 27)}` },
    { name: 'ก้านตา', d: `M-60 45L-58-50H-34L-26 45ZM26 45L34-50H58L60 45Z${circle(-47, -84, 40)}${circle(47, -84, 40)}`, deco: [[circle(-47, -84, 40) + circle(47, -84, 40), WHITE], [circle(-38, -82, 19) + circle(56, -82, 19), INK]] },
    { name: 'เขา', d: 'M-90 45C-120-30-110-90-70-130-60-70-30-20-20 45ZM20 45C30-20 60-70 70-130 110-90 120-30 90 45Z' },
    { name: 'ม้วนงอ', line: 14, d: 'M-25 40C-30-60-60-120-110-110-150-95-130-45-100-60M25 40C30-60 60-120 110-110 150-95 130-45 100-60' },
  ] },
  fishPart('pattern'), fishPart('eye'), fishPart('mouth'),
];

// ---- เลื้อย: ลำตัวเป็นท่อตามเส้นคลื่น หัวอยู่ขวา ----
const tube = (name, amp, waves, wide) => {
  const n = 56, mid = (u) => amp * Math.sin(u * waves * 6.283) * Math.min(1, u * 5, (1 - u) * 5), X = (u) => -430 + 860 * u, up = [], dn = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, e = 0.004, a = Math.atan2(mid(Math.min(1, u + e)) - mid(Math.max(0, u - e)), 860 * (Math.min(1, u + e) - Math.max(0, u - e))), w = wide(u) * Math.sqrt(Math.min(1, (1 - u) * 12 + 0.02));
    up.push(`${(X(u) + Math.sin(a) * w).toFixed(1)} ${(mid(u) - Math.cos(a) * w).toFixed(1)}`); dn.unshift(`${(X(u) - Math.sin(a) * w).toFixed(1)} ${(mid(u) + Math.cos(a) * w).toFixed(1)}`);
  }
  const at = (u, side, k) => [X(u), mid(u) + side * wide(u), k], h = wide(0.9) / 62;
  return { name, d: `M${up.join('L')}L${dn.join('L')}Z`, an: { tail: [-425, 0, 0.5], back: at(0.55, -0.8, 0.6), belly: at(0.62, 0.8, 0.5), pattern: [0, 0], eye: at(0.9, -0.25, Math.min(1, 0.85 * h)), mouth: at(0.955, 0.3, Math.min(0.8, 0.64 * h)) } };
};
const SLITHER = [
  { key: 'body', name: 'ลำตัว', layer: 'over', items: [
    tube('คลื่นนุ่ม', 80, 1.5, (u) => 22 + 40 * Math.min(1, u * 2)),
    tube('ตัวตรง', 0, 1, (u) => 26 + 38 * Math.min(1, u * 2)),
    tube('คลื่นถี่', 78, 2.5, (u) => 20 + 28 * Math.min(1, u * 2)),
    tube('ตัวอ้วน', 42, 1, (u) => 34 + 74 * Math.sin(Math.min(1, u * 1.35) * 1.57)),
    tube('หัวโต', 70, 1.5, (u) => 24 + 18 * u + 58 * Math.exp(-(((u - 0.87) / 0.09) ** 2))),
    tube('เรียวแหลม', 62, 2, (u) => 8 + 62 * u),
  ] },
  fishPart('tail'), fishPart('back'), fishPart('belly'), fishPart('pattern'), fishPart('eye'), fishPart('mouth'),
];

const anchorIn = (parts, home) => (key, body) => {
  if (key === 'body') return { ...home, s: 1, f: 1 };
  const b = body ?? { it: parts[0].items[0], ...home, s: 1, f: 1 }, [ax, ay, k = 1] = b.it.an[key];
  return { x: b.x + ax * b.s * b.f, y: b.y + ay * b.s, s: b.s * k, f: b.f };
};
const GUIDE = '<path d="M330 420C450 210 820 190 990 420 820 650 450 630 330 420Z"/><path d="M335 420 170 270C205 370 205 470 170 570Z"/><path d="M560 262C620 150 740 140 800 170L790 262M600 588C620 680 690 710 740 710L750 590"/><path d="M650 430C590 440 560 490 565 530 620 530 660 500 670 460"/><circle cx="880" cy="380" r="22"/>';
const svg = (s) => `<svg viewBox="0 0 1200 840" fill="none" stroke="#8fa3ad" stroke-width="7" stroke-linecap="round" stroke-dasharray="4 20">${s}</svg>`;
const sketch = (parts, anchor, list) => svg(list.map(([key, i]) => { const a = anchor(key); return `<path transform="translate(${a.x} ${a.y}) scale(${a.s})" d="${parts.find((p) => p.key === key).items[i].d}"/>`; }).join(''));

const floatAt = anchorIn(FLOAT, { x: 600, y: 300 }), walkAt = anchorIn(WALK, { x: 600, y: 430 }), slitherAt = anchorIn(SLITHER, { x: 620, y: 420 });
export const KINDS = [
  { key: 'fish', name: 'ว่ายน้ำ', ex: 'ปลา ฉลาม วาฬ', noun: 'ปลา', title: 'วาดปลา', done: 'ปลาของหนูว่ายได้แล้ว', start: 'วาดปลาในแบบของหนูได้เลย', style: 0, pickStyle: true, sided: true, guess: true,
    parts: PARTS, anchor: fishAnchor, guide: svg(GUIDE), demo: [['tail', 1, '#e23b2e'], ['back', 0, '#e23b2e'], ['belly', 0, '#e23b2e'], ['body', 0, '#ff7a1a'], ['pattern', 0, '#ffffff'], ['eye', 0], ['mouth', 0]] },
  { key: 'float', name: 'ลอยตัว', ex: 'แมงกะพรุน หมึก', noun: 'สัตว์น้ำ', title: 'วาดตัวลอยน้ำ', done: 'ลอยได้แล้ว', start: 'วาดตัวลอยน้ำในแบบของหนูได้เลย<br>หมวกอยู่บน หนวดห้อยลงล่าง', style: 6, sided: false,
    parts: FLOAT, anchor: floatAt, guide: sketch(FLOAT, floatAt, [['body', 0], ['tentacle', 0]]), demo: [['tentacle', 0, '#ff6fae'], ['body', 0, '#8a4fd0'], ['pattern', 3, '#ff6fae'], ['eye', 0], ['mouth', 0]] },
  { key: 'walk', name: 'เดินบนพื้น', ex: 'ปู กุ้ง ดาวทะเล หอย', noun: 'สัตว์น้ำ', title: 'วาดตัวเดินบนพื้น', done: 'เดินได้แล้ว', start: 'วาดตัวเดินบนพื้นในแบบของหนูได้เลย<br>ขาอยู่ด้านล่าง', style: 7, sided: true,
    parts: WALK, anchor: walkAt, guide: sketch(WALK, walkAt, [['body', 0], ['legs', 0], ['claw', 0]]), demo: [['legs', 0, '#e23b2e'], ['claw', 0, '#e23b2e'], ['feeler', 2, '#e23b2e'], ['body', 0, '#e23b2e'], ['pattern', 3, '#ffc21f'], ['mouth', 0]] },
  { key: 'slither', name: 'เลื้อย', ex: 'ปลาไหล งูทะเล', noun: 'สัตว์น้ำ', title: 'วาดตัวเลื้อย', done: 'เลื้อยได้แล้ว', start: 'วาดตัวยาว ๆ ในแบบของหนูได้เลย', style: 8, sided: true,
    parts: SLITHER, anchor: slitherAt, guide: sketch(SLITHER, slitherAt, [['body', 0], ['tail', 6], ['eye', 0]]), demo: [['tail', 6, '#23924c'], ['back', 4, '#23924c'], ['body', 0, '#ffc21f'], ['pattern', 0, '#23924c'], ['eye', 0], ['mouth', 0]] },
].map((k) => ({ ...k, criteria: criteriaFor(k.key) }));

/** ตัวอย่างของแต่ละแบบ ประกอบจากชิ้นส่วนชุดเดียวกับที่เด็กใช้ */
export function demo(kind) {
  const mk = () => { const c = document.createElement('canvas'); c.width = 600; c.height = 420; const x = c.getContext('2d'); x.scale(0.5, 0.5); return [c, x]; };
  const [c, x] = mk(), body = kind.parts[0].items[kind.demo.find(([k]) => k === 'body')[1]], home = kind.anchor('body');
  for (const [key, i, ink] of kind.demo) {
    const p = kind.parts.find((q) => q.key === key), a = kind.anchor(key, { it: body, ...home });
    x.save();
    if (p.layer === 'clip') { x.translate(home.x, home.y); x.clip(new Path2D(body.d)); x.translate(-home.x, -home.y); }
    x.translate(a.x, a.y); x.scale(a.s * a.f, a.s); drawPart(x, p.items[i], ink); x.restore();
    if (p.layer === 'clip') { x.save(); x.translate(home.x, home.y); x.lineWidth = 11; x.lineJoin = 'round'; x.strokeStyle = INK; x.stroke(new Path2D(body.d)); x.restore(); }
  }
  const d = x.getImageData(0, 0, 600, 420).data; let x0 = 600, y0 = 420, x1 = 0, y1 = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { const n = i >> 2, u = n % 600, v = (n / 600) | 0; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
  const r = document.createElement('canvas'); r.width = x1 - x0 + 3; r.height = y1 - y0 + 3; r.getContext('2d').drawImage(c, 1 - x0, 1 - y0); return r;
}
