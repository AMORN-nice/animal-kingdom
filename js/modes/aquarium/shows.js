// ของแต่งพิเศษในร้านค้าที่ขยับได้ ใช้ชิ้นช่วยปั้นชุดเดียวกับ machines.js เท้าอยู่ที่ y = 0 กว้างราว 1 หน่วย
import * as T from '../../../vendor/three.module.min.js';

const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** ฝาเปิดแค่ไหน 0-1 ตามเวลา p (วินาที) ใช้ร่วมกับจังหวะปล่อยฟองใน index.js */
export const CYCLE = 9;
export const lidOpen = (p) => { const k = p % CYCLE; return ease((k - 1) / 0.9) * (1 - ease((k - 5.5) / 1.6)); };

function fan(up) { // ฝาหอยเป็นลอน บานจากบานพับด้านหลัง
  const N = 72, M = 14, pos = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const a = (i / N - 0.5) * 3.7, r = j / M, rib = Math.cos(a * 11), R = 0.5 * (1 + 0.045 * rib * r);
    pos.push(Math.sin(a) * r * R * 1.05, up * (0.2 * Math.sin(Math.PI * Math.pow(r, 0.8) * 0.97) + 0.018 * rib * r), 0.12 + Math.cos(a) * r * R * 0.95);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j; idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  if (up < 0) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i), Math.abs(n.getY(i)), n.getZ(i)); }
  return g;
}

export const SHOW_KINDS = {
  clam({ m, add, ball, part }) {
    const out = m(0xc58be0, { b: 0xf6d7ee, pat: 1, shine: 0.7 });
    add(fan(-1), out, 0, 0.21, -0.1); const lid = part(0, 0.23, -0.1); add(fan(1), out, 0, 0, 0, lid);
    ball(1, m(0xff9fb6, { b: 0xe8708f, pat: 1, shine: 0.8 }), 0, 0.17, 0.08, 0.4, 0.09, 0.32);
    const pearl = ball(0.125, m(0xfff6ea, { shine: 1, glow: 0.12 }), 0, 0.31, 0.12);
    return (p) => { lid.rotation.x = -0.16 - 0.75 * lidOpen(p); pearl.position.y = 0.3 + 0.02 * lidOpen(p); };
  },
  chest({ m, add, ball, part, box }) {
    const wood = m(0x8a4f24, { b: 0x5a2f14, pat: 1, shine: 0.35 }), gold = m(0xffc53a, { b: 0xd98f12, shine: 1, glow: 0.1 }), dark = m(0x2c160a);
    add(box(0.9, 0.36, 0.52, 0.03), wood, 0, 0.18, 0); add(box(0.8, 0.02, 0.42, 0.01), dark, 0, 0.365, 0);
    for (const x of [-0.4, 0, 0.4]) add(box(0.07, 0.38, 0.55, 0.02), gold, x, 0.18, 0);
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.055 * Math.sqrt(i), c = add(new T.CylinderGeometry(0.055, 0.055, 0.018, 18), gold, Math.cos(a) * r, 0.47 - r * 0.24, Math.sin(a) * r * 0.5); c.rotation.set(Math.sin(i * 7) * 0.6, 0, Math.cos(i * 5) * 0.6); }
    [[-0.2, 0xff3b5c], [0.13, 0x35d07f], [0.27, 0x3aa2ff]].forEach(([x, c], i) => { const g = add(new T.OctahedronGeometry(0.06), m(c, { shine: 1, glow: 0.5 }), x, 0.45, 0.1 - i * 0.05); g.rotation.set(0.4, i, 0.3); });
    const lid = part(0, 0.37, -0.26), half = (r, w, mat, x) => { const g = add(new T.CylinderGeometry(r, r, w, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), mat, x, 0, 0.26, lid); return g; };
    half(0.26, 0.9, wood, 0); for (const x of [-0.4, 0, 0.4]) half(0.277, 0.07, gold, x);
    add(box(0.13, 0.15, 0.04, 0.03), gold, 0, -0.02, 0.54, lid);
    return (p) => { lid.rotation.x = -0.12 - 1.05 * lidOpen(p); };
  },
  castle({ m, add, box }) {
    const stone = m(0xe7cfa2, { b: 0xb8925c, pat: 1, shine: 0.25 }), roof = m(0xe2583a, { b: 0xb5341f, pat: 1, shine: 0.6 }), teal = m(0x2fa7a0, { b: 0x1b7a78, pat: 1, shine: 0.6 }), light = m(0xffd766, { glow: 0.9 }), dark = m(0x2a1c10), flags = [];
    const tower = (x, z, r, h, top) => {
      add(new T.CylinderGeometry(r, r * 1.12, h, 28), stone, x, h / 2, z); add(new T.CylinderGeometry(r * 1.2, r * 1.05, 0.05, 28), stone, x, h, z);
      add(new T.ConeGeometry(r * 1.32, r * 2.3, 28), top, x, h + 0.02 + r * 1.15, z); add(new T.CylinderGeometry(0.007, 0.007, 0.13, 6), dark, x, h + r * 2.3 + 0.05, z);
      const f = add(new T.PlaneGeometry(0.1, 0.055).translate(0.05, 0, 0), light, x, h + r * 2.3 + 0.09, z); flags.push(f);
      for (const y of [0.45, 0.75]) add(new T.CapsuleGeometry(r * 0.17, r * 0.35, 4, 12), light, x, h * y, z + r * 1.0);
    };
    add(box(0.74, 0.34, 0.3, 0.02), stone, 0, 0.17, 0); for (let i = 0; i < 8; i++) add(box(0.055, 0.06, 0.06, 0.008), stone, -0.33 + i * 0.094, 0.365, 0.12);
    tower(-0.38, 0.05, 0.12, 0.46, roof); tower(0.38, 0.05, 0.12, 0.46, roof); tower(0, -0.08, 0.155, 0.66, teal); tower(-0.2, -0.12, 0.085, 0.56, roof); tower(0.2, -0.12, 0.085, 0.56, roof);
    add(new T.CapsuleGeometry(0.085, 0.13, 6, 20), dark, 0, 0.09, 0.1).scale.z = 0.7; add(new T.TorusGeometry(0.1, 0.02, 8, 24, Math.PI), teal, 0, 0.155, 0.155);
    return (p) => flags.forEach((f, i) => { f.rotation.y = 0.5 * Math.sin(p * 1.6 + i); });
  },
  volcano({ m, add, ball, limb, curve }) {
    const g = new T.LatheGeometry([[0.5, 0], [0.42, 0.1], [0.3, 0.28], [0.2, 0.45], [0.15, 0.56], [0.13, 0.6], [0.1, 0.58], [0.06, 0.5]].map((a) => new T.Vector2(...a)), 64), v = g.attributes.position;
    for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i), a = Math.atan2(z, x), k = 1 + (0.09 * Math.sin(a * 5 + y * 6) + 0.05 * Math.sin(a * 11 - y * 15)) * (1 - y); v.setX(i, x * k); v.setZ(i, z * k); } g.computeVertexNormals();
    add(g, m(0x5d4a44, { b: 0x2c2422, pat: 1, shine: 0.2 }));
    const lava = m(0xff5a14, { b: 0xffc21f, pat: 1, glow: 1.1 }); ball(0.1, lava, 0, 0.545, 0, 1, 0.35, 1);
    for (const [a, l] of [[1.2, 0.12], [2.2, 0.3], [0.35, 0.33]]) { const c = Math.cos(a), s = Math.sin(a); add(limb(curve([c * 0.1, 0.59, s * 0.1], [c * 0.165, 0.55, s * 0.165], [c * 0.218, 0.42, s * 0.218], [c * (0.45 - l * 0.56), l, s * (0.45 - l * 0.56)]), 0.032, 0.022), lava); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; const r = ball(0.05 + 0.03 * ((i * 7) % 3) / 2, m(0x4a3b36, { b: 0x2c2422, pat: 1, shine: 0.2 }), Math.cos(a) * 0.5, 0.025, Math.sin(a) * 0.46, 1.2, 0.8, 1); r.rotation.y = i; }
    return () => {};
  },
  sub({ m, add, ball, part, box, limb, curve }) {
    const yel = m(0xffc21f, { shine: 0.9 }), red = m(0xe23b2e, { shine: 0.8 }), steel = m(0xc3d0d6, { shine: 1 }), glow = m(0x9ff0ff, { shine: 1, glow: 0.7 }), prop = part(-0.53, 0.3, 0);
    ball(1, yel, 0, 0.3, 0, 0.5, 0.23, 0.23); add(new T.TorusGeometry(0.228, 0.018, 10, 40).rotateY(Math.PI / 2), red, 0.12, 0.3, 0); add(new T.TorusGeometry(0.2, 0.018, 10, 40).rotateY(Math.PI / 2), red, -0.24, 0.3, 0);
    add(box(0.24, 0.18, 0.15, 0.06), yel, 0, 0.57, 0); add(box(0.27, 0.035, 0.18, 0.015), red, 0, 0.66, 0); add(limb(curve([0.03, 0.66, 0], [0.03, 0.8, 0], [0.05, 0.84, 0], [0.13, 0.84, 0]), 0.018, 0.018), steel);
    for (const s of [-1, 1]) for (const x of [-0.12, 0.02, 0.24]) { const r = x > 0.2 ? 0.055 : 0.062, z = 0.225 * Math.sqrt(1 - (x / 0.5) ** 2) - 0.005; add(new T.TorusGeometry(r, 0.016, 8, 24), steel, x, 0.32, s * z); ball(r, glow, x, 0.32, s * z, 1, 1, 0.3); }
    ball(0.11, glow, 0.42, 0.3, 0, 0.75, 1, 1); for (const s of [-1, 1]) add(box(0.14, 0.03, 0.18, 0.01), red, -0.38, 0.3, s * 0.18); add(box(0.14, 0.2, 0.03, 0.01), red, -0.4, 0.45, 0);
    for (let i = 0; i < 3; i++) { const b = add(box(0.03, 0.17, 0.05, 0.012).translate(0, 0.09, 0), steel, 0, 0, 0, prop); b.rotation.x = i * 2.094; } ball(0.035, red, 0, 0, 0, 1, 1, 1, prop);
    return (p) => { prop.rotation.x = p * 9; };
  },
};
