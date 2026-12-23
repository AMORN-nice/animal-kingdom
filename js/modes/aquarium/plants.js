// จัดสวนใต้น้ำ: หิน ขอนไม้ พืช ตามระดับตู้ ใช้เลขสุ่มแบบคงที่ ตู้เดิมจึงหน้าตาเหมือนเดิมทุกครั้ง
import * as T from '../../../vendor/three.module.min.js';

export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y, z) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - a), v = f(y - b), w = f(z - c), m = (p, q, t) => p + (q - p) * t;
  const L = (k) => m(m(hash(a, b, k), hash(a + 1, b, k), u), m(hash(a, b + 1, k), hash(a + 1, b + 1, k), u), v);
  return m(L(c), L(c + 1), w);
}

export function rockGeometry(seed) {
  const g = new T.SphereGeometry(1, 72, 54), p = g.attributes.position, v = new T.Vector3(), o = seed * 7.3;
  // ตัดระนาบสุ่มให้เป็นเหลี่ยมแบบหินแตก แล้วเติมสันและรอยผุ
  const r = rng(seed * 991 + 5), cuts = Array.from({ length: 15 }, () => ({ n: new T.Vector3(r() * 2 - 1, r() * 1.6 - 0.6, r() * 2 - 1).normalize(), d: 0.58 + r() * 0.3 }));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); let k = 1;
    for (const c of cuts) { const q = v.dot(c.n); if (q > 0) k = Math.min(k, c.d / q); }
    const a = v.x * 2.2 + o, b = v.y * 2.2, c = v.z * 2.2;
    k += (0.5 - Math.abs(noise(a, b, c) - 0.5) * 2) * 0.14 + (noise(a * 2.6, b * 2.6, c * 2.6) - 0.5) * 0.15 + (noise(a * 6, b * 6, c * 6) - 0.5) * 0.06;
    v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

export function branchGeometry(pts, r0, r1, seed) {
  const c = new T.CatmullRomCurve3(pts), n = 70, m = 18, g = new T.TubeGeometry(c, n, 1, m, false), p = g.attributes.position, q = new T.Vector3(), o = new T.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n; c.getPointAt(t, o);
    const rad = (r0 + (r1 - r0) * Math.pow(t, 0.75)) * (1 + 0.28 * (noise(t * 9, seed, 1) - 0.5)) * (t > 0.96 ? Math.sqrt(Math.max(0, (1 - t) / 0.04)) : 1);
    for (let j = 0; j <= m; j++) {
      const k = i * (m + 1) + j, a = ((j % m) / m) * 6.283; q.fromBufferAttribute(p, k).sub(o);
      q.multiplyScalar(rad * (0.8 + 0.5 * noise(Math.cos(a) * 1.6 + 5, Math.sin(a) * 1.6 + 5, t * 7 + seed))); p.setXYZ(k, o.x + q.x, o.y + q.y, o.z + q.z);
    }
  }
  g.computeVertexNormals(); return g;
}

const GREEN = [[0.075, 0.2, 0.022], [0.11, 0.27, 0.035], [0.055, 0.155, 0.028], [0.15, 0.29, 0.03]];
const TURF = [[0.14, 0.3, 0.03], [0.18, 0.34, 0.045], [0.1, 0.24, 0.03]];
const RED = [[0.34, 0.05, 0.03], [0.42, 0.10, 0.04], [0.26, 0.035, 0.045]];

/** คืนรายการหิน กิ่งไม้ และใบพืชทั้งหมดของตู้ */
export function layout(tier, { W, H, D }, floorY) {
  const r = rng(40 + tier * 17), S = Math.min(H, W * 0.95), rocks = [], woods = [], blades = [], turf = [];
  const rr = (a, b) => a + (b - a) * r(), pick = (a) => a[(r() * a.length) | 0];
  const rock = (u, z, s, sy = 0.8, sink = 0.25) => { const x = u * W, zz = -z * D; rocks.push({ x, z: zz, s: s * S, sy, y: floorY(x, zz) + s * S * sy * (0.62 - sink), ry: r() * 6.28, rz: rr(-0.25, 0.25), seed: (r() * 6) | 0 }); };
  const blade = (x, y, z, len, w, yaw, lean, face, twist, leaf, col, root) => {
    const j = rr(0.75, 1.25); blades.push([x, y, z, len, w, yaw, r() * 6.28, lean, face, twist, leaf, col[0] * j, col[1] * j, col[2] * j, root]);
  };
  const ribbons = (u, z, spread, n, h, col) => { for (let i = 0; i < n; i++) { const x = (u + (r() + r() - 1) * spread) * W, zz = -(z + rr(-0.09, 0.09)) * D, y = floorY(x, zz) - 0.02 * H; if (Math.abs(x) < W * 0.49) blade(x, y, zz, h * H * rr(0.55, 1.08), S * rr(0.02, 0.034), rr(0.6, 2.5) + (r() < 0.3 ? 3.1 : 0), rr(0.12, 0.7), rr(-0.7, 0.7), rr(-1, 1), 0, pick(col), y); } };
  const sword = (u, z, n, h, col) => { const x = u * W, zz = -z * D, y = floorY(x, zz); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 * 2.4 + r() * 0.5, k = i / n; blade(x + Math.cos(a) * 0.012 * H, y, zz + Math.sin(a) * 0.012 * H, h * H * rr(0.7, 1.05), h * H * rr(0.2, 0.27), a, 0.35 + k * 1.05, rr(-0.35, 0.35), rr(-0.35, 0.35), 1, pick(col), y - 0.05 * H); } };
  const stems = (u, z, spread, n, h, col) => { for (let i = 0; i < n; i++) {
    const x = (u + (r() + r() - 1) * spread) * W, zz = -(z + rr(-0.08, 0.08)) * D, y = floorY(x, zz), hh = h * H * rr(0.65, 1.08), ph = r() * 6.28, lx = rr(-0.1, 0.1), c = pick(col), nodes = Math.round(hh / (0.026 * H));
    if (Math.abs(x) > W * 0.485) continue;
    blades.push([x, y, zz, hh, S * 0.008, ph, ph, 0.05, 0, 0, 0, c[0] * 0.5, c[1] * 0.6, c[2] * 0.5, y]);
    for (let k = 2; k <= nodes; k++) { const t = k / nodes, s = (0.65 + 0.5 * Math.sin(t * 2.6)) * (t > 0.93 ? 0.7 : 1); for (let q = 0; q < 4; q++) { const a = k * 1.15 + q * 1.571, g = 0.62 + t * 0.6; blades.push([x + lx * hh * t * t * 0.3, y + hh * t, zz, 0.062 * H * s * rr(0.8, 1.15), 0.025 * H * s, a, ph, 1.0 - t * 0.25, rr(-0.3, 0.3), 0, 1, c[0] * g, c[1] * g, c[2] * g, y]); } }
  } };
  const carpet = (n, z0, z1, h, keep) => { for (let i = 0; i < n; i++) { const x = rr(-0.49, 0.49) * W, zz = -rr(z0, z1) * D; if (keep && noise(x / H * 3.4 + 9, zz / H * 3.4, tier) < keep) continue; const y = floorY(x, zz) - 0.004 * H; blade(x, y, zz, h * H * rr(0.45, 1.15), H * rr(0.0035, 0.0062), r() * 6.28, rr(0.3, 1.5), rr(-0.5, 0.5), rr(-1, 1), 0, pick(TURF), y - 0.06 * H); turf.push(blades.pop()); } };
  const area = Math.min(2.2, Math.max(0.75, W / H));

  if (tier === 0) {
    rock(-0.27, 0.6, 0.2, 0.85); rock(-0.12, 0.47, 0.105, 0.7); rock(-0.38, 0.4, 0.085, 0.7); rock(0.33, 0.66, 0.13, 0.75);
    ribbons(-0.41, 0.82, 0.1, 34, 0.68, GREEN); ribbons(0.4, 0.84, 0.11, 40, 0.74, GREEN); sword(0.24, 0.52, 13, 0.24, GREEN); sword(-0.17, 0.72, 10, 0.27, GREEN);
    carpet(1100 * area, 0.24, 0.95, 0.042, 0.56);
  } else {
    const wood = (bx, bz, arms, th) => { const o = new T.Vector3(bx * W, 0, -bz * D); o.y = floorY(o.x, o.z); for (const [i, a] of arms.entries()) woods.push({ pts: a.map(([x, y, z]) => new T.Vector3(o.x + x * S, o.y + y * S, o.z + z * S)), r0: th * S * (i ? 0.62 : 1), r1: th * S * 0.16, seed: i * 3.7 + tier }); };
    if (tier === 1) {
      rock(0.27, 0.58, 0.2, 0.95); rock(0.12, 0.44, 0.11, 0.7); rock(0.39, 0.4, 0.1, 0.75); rock(-0.34, 0.62, 0.13, 0.8);
      stems(0.42, 0.8, 0.07, 9, 0.6, RED); ribbons(-0.4, 0.84, 0.11, 60, 0.8, GREEN); stems(-0.2, 0.86, 0.07, 9, 0.42, GREEN); sword(-0.26, 0.5, 15, 0.26, GREEN); sword(0.17, 0.7, 11, 0.24, GREEN);
      carpet(3200 * area, 0.16, 0.95, 0.045, 0.42);
    } else if (tier === 2) {
      wood(-0.2, 0.6, [[[-0.36, -0.05, 0.05], [-0.12, 0.09, 0], [0.14, 0.2, -0.05], [0.36, 0.42, 0.03], [0.55, 0.5, 0.08]], [[-0.08, 0.1, 0], [-0.12, 0.27, 0.05], [-0.27, 0.45, 0.02], [-0.3, 0.6, 0.08]], [[0.12, 0.18, -0.03], [0.17, 0.34, -0.09], [0.12, 0.52, -0.06]]], 0.075);
      rock(-0.31, 0.5, 0.15, 0.8); rock(-0.1, 0.44, 0.1, 0.7); rock(0.33, 0.6, 0.15, 0.8); rock(0.22, 0.42, 0.075, 0.7);
      ribbons(0.4, 0.85, 0.1, 60, 0.82, GREEN); stems(-0.41, 0.84, 0.07, 10, 0.62, RED); stems(0.22, 0.87, 0.07, 10, 0.44, GREEN); sword(0.3, 0.44, 15, 0.22, GREEN); sword(-0.24, 0.4, 12, 0.16, GREEN);
      carpet(3800 * area, 0.14, 0.95, 0.045, 0.38);
    } else {
      wood(0.18, 0.62, [[[0.38, -0.05, 0.02], [0.14, 0.12, 0], [-0.1, 0.24, 0.04], [-0.34, 0.44, 0.03], [-0.52, 0.47, 0.1]], [[0.1, 0.13, 0], [0.16, 0.32, 0.04], [0.32, 0.52, 0], [0.33, 0.7, 0.05]], [[-0.08, 0.22, 0.02], [-0.12, 0.4, -0.06], [-0.05, 0.6, -0.04]], [[0.2, 0.08, 0.02], [0.02, 0.09, 0.14], [-0.16, 0.02, 0.24]]], 0.085);
      rock(0.32, 0.52, 0.17, 0.85); rock(0.14, 0.4, 0.1, 0.7); rock(-0.33, 0.62, 0.19, 0.95); rock(-0.2, 0.47, 0.1, 0.7); rock(-0.41, 0.4, 0.09, 0.7); rock(0.42, 0.34, 0.07, 0.7);
      ribbons(-0.43, 0.86, 0.09, 60, 0.86, GREEN); ribbons(0.43, 0.88, 0.08, 46, 0.8, GREEN); stems(0.33, 0.82, 0.07, 10, 0.6, RED); stems(-0.24, 0.86, 0.09, 12, 0.5, GREEN); stems(0.03, 0.9, 0.1, 10, 0.3, RED);
      sword(-0.26, 0.42, 15, 0.21, GREEN); sword(0.24, 0.34, 13, 0.17, GREEN); sword(-0.1, 0.74, 12, 0.22, GREEN);
      carpet(4600 * area, 0.12, 0.96, 0.045, 0.34);
    }
  }
  return { rocks, woods, blades, turf };
}

export function bladeGeometry(list, cols = 2, rows = 10) {
  const g = new T.InstancedBufferGeometry(), base = new T.PlaneGeometry(1, 1, cols, rows);
  g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const n = list.length, P = new Float32Array(n * 3), A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 4);
  list.forEach((b, i) => { P.set(b.slice(0, 3), i * 3); A.set(b.slice(3, 7), i * 4); B.set(b.slice(7, 11), i * 4); C.set(b.slice(11, 15), i * 4); });
  g.setAttribute('iPos', new T.InstancedBufferAttribute(P, 3)); g.setAttribute('iA', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new T.InstancedBufferAttribute(B, 4)); g.setAttribute('iC', new T.InstancedBufferAttribute(C, 4));
  g.instanceCount = n; return g;
}
