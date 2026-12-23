// เปลี่ยนภาพที่เด็กวาดให้เป็นชิ้นงานที่ขยับได้: ตัดขอบ เติมเนื้อกระดาษในเส้นที่ปิด และคำนวณความนูน
const PAPER = '#fffdf6';

function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function spread(src, w, h, r, grow) {
  // ขยาย (grow) หรือหด มาสก์แบบแยกแกน
  const pass = (a, n, m, at) => {
    const out = new Uint8Array(a.length);
    for (let j = 0; j < m; j++) {
      let cnt = 0;
      const hit = (i) => (i >= 0 && i < n ? (a[at(i, j)] ? 1 : 0) : (grow ? 0 : 1));
      for (let i = -r; i <= r; i++) cnt += hit(i);
      for (let i = 0; i < n; i++) {
        out[at(i, j)] = grow ? +(cnt > 0) : +(cnt === 2 * r + 1);
        cnt += hit(i + r + 1) - hit(i - r);
      }
    }
    return out;
  };
  return pass(pass(src, w, h, (i, j) => j * w + i), h, w, (i, j) => i * w + j);
}

/**
 * หาเนื้อตัวของภาพ: เส้นที่วาด รวมพื้นที่ข้างในเส้นที่ปิด (ยอมให้มีรอยขาดเล็ก ๆ)
 * คืน { w, h, solid, box, canvas } ที่ความละเอียดย่อ หรือ null ถ้ายังไม่ได้วาดอะไร
 * box = [x0, y0, x1, y1] ไม่รวม x1, y1 / canvas = เนื้อตัวเป็นสีกระดาษ
 */
export function bodyMask(art) {
  const w = 320, h = Math.round((w * art.height) / art.width);
  const sm = mk(w, h), sx = sm.getContext('2d', { willReadFrequently: true });
  sx.drawImage(art, 0, 0, w, h);
  const id = sx.getImageData(0, 0, w, h), a = new Uint8Array(w * h);
  let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let i = 0; i < a.length; i++) if (id.data[i * 4 + 3] > 70) {
    a[i] = 1; n++;
    const x = i % w, y = (i / w) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (n < 60) return null;
  const R = 4, thick = spread(a, w, h, R, true), out = new Uint8Array(w * h), q = [];
  const push = (i) => { if (!out[i] && !thick[i]) { out[i] = 1; q.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (q.length) {
    const i = q.pop(), x = i % w;
    if (x > 0) push(i - 1); if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w); if (i < w * (h - 1)) push(i + w);
  }
  let solid = new Uint8Array(w * h);
  for (let i = 0; i < solid.length; i++) solid[i] = out[i] ? 0 : 1;
  solid = spread(solid, w, h, R, false);
  for (let i = 0; i < solid.length; i++) {
    solid[i] = solid[i] || a[i] ? 1 : 0;
    id.data[i * 4] = 255; id.data[i * 4 + 1] = 253; id.data[i * 4 + 2] = 246; id.data[i * 4 + 3] = solid[i] ? 255 : 0;
  }
  sx.putImageData(id, 0, 0);
  return { w, h, solid, box: [x0, y0, x1 + 1, y1 + 1], canvas: sm };
}

/** ระยะถึงช่องว่างที่ใกล้ที่สุด (โดยประมาณ) ของช่องที่ a เป็นจริง */
function depth(a, w, h) {
  const d = new Float32Array(w * h), D = 1.414, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let i = 0; i < d.length; i++) d[i] = a[i] ? 1e4 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + D, at(x + 1, y - 1) + D); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + D, at(x - 1, y + 1) + D); }
  return d;
}

/**
 * หาว่าช่องที่เส้นล้อมไว้ช่องไหนเป็นเนื้อตัว ช่องไหนเป็นฉากหลัง (w ช่องตามแนวนอน)
 * - จุดเล็ก ๆ ที่ระบายไม่ทั่ว: กลืนเป็นสีข้าง ๆ
 * - ช่องระหว่างหนวด ขา หรือครีบ ในภาพที่ระบายสีแล้ว: ปล่อยโปร่ง
 * - นอกนั้น เช่น ตาขาว หรือตัวที่ยังไม่ระบาย: เป็นเนื้อกระดาษ
 * paper = false: ไม่รองกระดาษเลย ตรงที่ไม่ลงสีโปร่งใส กลืนเฉพาะจุดเล็ก ๆ (การแยกช่องยังใช้ให้คะแนน)
 * คืน { canvas: พื้นรองใต้ภาพ, solid } ช่องเปิดระหว่างเส้นไม่นับเป็นเนื้อตัว ขอบจึงคมตามเส้นที่วาด
 */
function backing(art, w = 600, paper = false) {
  const h = Math.round((w * art.height) / art.width), N = w * h, R = 5;
  const c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(art, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), px = id.data, ink = new Uint8Array(N), room = new Int32Array(N), rooms = [];
  let painted = 0; for (let i = 0; i < N; i++) if (px[i * 4 + 3] > 90) { ink[i] = 1; painted++; }
  const near = (i, f) => { const X = i % w; if (X > 0) f(i - 1); if (X < w - 1) f(i + 1); if (i >= w) f(i - w); if (i < N - w) f(i + w); };
  const find = (wall, min) => { // ช่องว่างที่ไม่ติดขอบกระดาษ = ช่องที่ถูกล้อม
    const seen = new Uint8Array(N), found = [];
    for (let s = 0; s < N; s++) {
      if (seen[s] || wall[s]) continue;
      const q = [s]; seen[s] = 1; let open = false;
      for (let k = 0; k < q.length; k++) {
        const i = q[k], X = i % w; if (X === 0 || X === w - 1 || i < w || i >= N - w) open = true;
        near(i, (j) => { if (!seen[j] && !wall[j]) { seen[j] = 1; q.push(j); } });
      }
      if (!open && q.length >= min) found.push(q);
    }
    return found;
  };
  const add = (q) => { rooms.push(q); for (const i of q) room[i] = rooms.length; };
  find(ink, 1).forEach(add);
  // เส้นที่ปิดไม่สนิท: ทำเส้นให้หนาชั่วคราวเพื่ออุดรู แล้วขยายช่องที่ได้กลับไปชนเส้นจริง
  let edge = [];
  for (const q of find(spread(ink, w, h, R, true), 60)) if (!room[q[0]]) { add(q); edge.push(...q); }
  for (let step = 0; step < R + 3 && edge.length; step++) {
    const next = [], diag = step % 2;
    for (const i of edge) {
      const X = i % w, L = X > 0, T = X < w - 1;
      for (const j of [L ? i - 1 : -1, T ? i + 1 : -1, i - w, i + w, diag && L ? i - w - 1 : -1, diag && T ? i - w + 1 : -1, diag && L ? i + w - 1 : -1, diag && T ? i + w + 1 : -1]) if (j >= 0 && j < N && !room[j] && !ink[j]) { room[j] = room[i]; rooms[room[i] - 1].push(j); next.push(j); }
    }
    edge = next;
  }
  const area = painted + rooms.reduce((n, q) => n + q.length, 0), kind = rooms.map((q) => (q.length < Math.max(12, area * 0.0012) ? 'speck' : 'paper'));

  // ฉากหลังที่ถูกเส้นล้อมไว้โดยบังเอิญ
  if (painted > area * 0.4) {
    const out = new Uint8Array(N); for (let i = 0; i < N; i++) out[i] = !ink[i] && !room[i] ? 1 : 0;
    const rimmed = spread(out, w, h, 14, true);
    const holed = (q) => { // มีลูกตาหรือลายลอยอยู่ข้างใน
      const id0 = room[q[0]]; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (const i of q) { const X = i % w, Y = (i / w) | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      const W = x1 - x0 + 3, H = y1 - y0 + 3, seen = new Uint8Array(W * H), s = [0]; seen[0] = 1; let n = 1;
      while (s.length) { const k = s.pop(), X = k % W; for (const j of [X ? k - 1 : -1, X < W - 1 ? k + 1 : -1, k - W, k + W]) { if (j < 0 || j >= W * H || seen[j]) continue; const u = (j % W) + x0 - 1, v = ((j / W) | 0) + y0 - 1; if (u >= 0 && v >= 0 && u < w && v < h && room[v * w + u] === id0) continue; seen[j] = 1; n++; s.push(j); } }
      return W * H - n - q.length > 20;
    };
    const maybe = rooms.map((q, k) => kind[k] === 'paper' && q.length < area * 0.3 && !holed(q));
    if (maybe.includes(true)) {
      const flesh = new Uint8Array(N); for (let i = 0; i < N; i++) flesh[i] = ink[i] || (room[i] && !maybe[room[i] - 1]) ? 1 : 0;
      const d = depth(flesh, w, h); let max = 0; for (const v of d) max = Math.max(max, v);
      const core = new Uint8Array(N); for (let i = 0; i < N; i++) core[i] = d[i] >= max * 0.5 ? 0 : 1;
      const far = depth(core, w, h), reach = max * 0.5 + 11; // ลำตัวจริง ไม่รวมส่วนยื่นบาง ๆ
      maybe.forEach((m, k) => {
        if (!m) return; let n = 0, by = 0;
        for (const i of rooms[k]) { let side = false; near(i, (j) => { if (room[j] !== k + 1) side = true; }); if (side) { n++; if (far[i] < reach) by++; } }
        const q = rooms[k]; if (by < n * 0.3) { kind[k] = 'gap'; return; }
        if (q.length > area * 0.02 || !q.some((i) => rimmed[i])) return;
        // ช่องเล็กริมตัว: เป็นช่องกว้างคือฉากหลัง เป็นร่องบาง ๆ คือระบายไม่ชิดเส้น
        const inside = new Uint8Array(N); for (const i of q) inside[i] = 1; let deep = 0; const e = depth(inside, w, h); for (const i of q) deep = Math.max(deep, e[i]);
        kind[k] = q.length < 14 * deep * deep ? 'gap' : 'speck';
      });
    }
  }

  const solid = new Uint8Array(N); for (let i = 0; i < N; i++) solid[i] = ink[i] || (room[i] && kind[room[i] - 1] !== 'gap') ? 1 : 0;
  // กระดาษรองใต้สีเฉพาะด้านใน ถอยจากขอบนอก จะได้ไม่มีขอบขาวโผล่
  const inner = spread(solid, w, h, 2, false), specks = [];
  for (let i = 0; i < N; i++) {
    if (room[i] && kind[room[i] - 1] === 'speck') { specks.push(i); continue; }
    const on = paper && solid[i] && (inner[i] || !ink[i]); if (ink[i] && !on) continue;
    px[i * 4] = 255; px[i * 4 + 1] = 253; px[i * 4 + 2] = 246; px[i * 4 + 3] = on ? 255 : 0;
  }
  // จุดที่ระบายไม่ทั่ว เอาสีจากเพื่อนบ้าน
  const src = x.getImageData(0, 0, w, h).data, done = new Uint8Array(ink);
  for (let left = specks, guard = 0; left.length && guard < 40; guard++) {
    const rest = [], got = [];
    for (const i of left) { let f = -1; near(i, (j) => { if (done[j]) f = j; }); if (f < 0) rest.push(i); else got.push([i, f]); }
    for (const [i, f] of got) { for (let k = 0; k < 3; k++) px[i * 4 + k] = src[i * 4 + k] = src[f * 4 + k]; px[i * 4 + 3] = 255; done[i] = 1; }
    left = rest;
  }
  for (let i = 0; i < N; i++) if (ink[i] && !(paper && inner[i])) px[i * 4 + 3] = 0;
  x.putImageData(id, 0, 0);
  return { canvas: c, solid };
}

/** วางภาพบนพื้นรอง ขอบนอกใช้สีของเส้นเองจนเต็ม ไม่มีขอบกระดาษ */
function lay(c, art, back, src, dst) {
  c.imageSmoothingQuality = 'high'; const k = back.width / art.width;
  // สีน้ำโปร่งแสง: ผสมกับสีกระดาษไว้เลย ขอบจะได้สีเดียวกับข้างใน
  const cw = c.canvas.width, ch = c.canvas.height, t = mk(cw, ch), x = t.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(art, ...src, ...dst);
  const id = x.getImageData(0, 0, cw, ch), p = id.data; let m = new Uint8Array(cw * ch); for (let i = 0; i < m.length; i++) m[i] = p[i * 4 + 3];
  for (const st of [1, cw]) { const o = new Uint8Array(m.length); for (let i = 0; i < o.length; i++) { let v = 0; for (let j = -3; j <= 3; j++) v = Math.max(v, m[i + j * st] ?? 0); o[i] = v; } m = o; }
  for (let i = 0; i < m.length; i++) if (p[i * 4 + 3] && m[i] < 242) { const a = m[i] / 255; [255, 253, 246].forEach((v, q) => { p[i * 4 + q] = v + (p[i * 4 + q] - v) * a; }); p[i * 4 + 3] = Math.min(255, p[i * 4 + 3] / a); }
  x.putImageData(id, 0, 0);
  c.drawImage(back, src[0] * k, src[1] * k, src[2] * k, src[3] * k, ...dst);
  c.drawImage(t, 0, 0);
  c.globalCompositeOperation = 'destination-over'; for (let i = 0; i < 3; i++) c.drawImage(t, 0, 0); c.globalCompositeOperation = 'source-over';
}

/** เนื้อตัวตามขอบที่ตัดจริง: เส้นที่วาดกับช่องที่ถูกล้อม ไม่รวมช่องเปิดระหว่างเส้น */
export function inkMask(art) {
  const b = bodyMask(art); if (!b) return null;
  const { solid, canvas: c } = backing(art), k = c.width / b.w, x = c.getContext('2d'), id = x.createImageData(c.width, c.height);
  for (let i = 0; i < solid.length; i++) id.data[i * 4 + 3] = solid[i] ? 255 : 0; x.putImageData(id, 0, 0);
  return { w: c.width, h: c.height, box: b.box.map((v) => Math.round(v * k)), canvas: c };
}

/** คืน canvas ที่ตัดขอบแล้ว หรือ null ถ้ายังไม่ได้วาดอะไร ส่งผลของ bodyMask มาด้วยได้ถ้าคำนวณไว้แล้ว */
export function cutOut(art, body = bodyMask(art)) {
  if (!body) return null;
  const k = art.width / body.w, pad = 14;
  const x0 = Math.max(0, body.box[0] * k - pad), y0 = Math.max(0, body.box[1] * k - pad), x1 = Math.min(art.width, body.box[2] * k + pad), y1 = Math.min(art.height, body.box[3] * k + pad);
  const bw = x1 - x0, bh = y1 - y0, s = Math.min(1, 768 / Math.max(bw, bh)), M = 5, res = mk(Math.ceil(bw * s) + M * 2, Math.ceil(bh * s) + M * 2);
  lay(res.getContext('2d'), art, backing(art).canvas, [x0, y0, bw, bh], [M, M, bw * s, bh * s]);
  return res;
}

/** ภาพที่ตัดไว้ด้วยวิธีเก่า (มีขอบกระดาษรอบตัว): ลอกเนื้อกระดาษออกแล้วรองใหม่ */
export function recut(old) {
  const w = old.width, h = old.height, a = mk(w, h), x = a.getContext('2d', { willReadFrequently: true }); x.drawImage(old, 0, 0);
  const id = x.getImageData(0, 0, w, h), p = id.data, off = new Uint8Array(w * h);
  for (let i = 0; i < off.length; i++) { const k = i * 4; if (p[k + 3] < 250 || (p[k] >= 253 && Math.abs(p[k + 1] - 253) <= 2 && Math.abs(p[k + 2] - 246) <= 4)) off[i] = 1; }
  // รอยต่อระหว่างกระดาษกับเส้นเป็นสีจาง: เอาสีจากช่องที่ลึกเข้าไป
  const d = depth(off.map((v) => 1 - v), w, h), q = new Uint8ClampedArray(p);
  for (let i = 0; i < off.length; i++) {
    const k = i * 4; if (off[i]) { q[k + 3] = 0; continue; } if (d[i] > 2.5) continue;
    let best = i; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const j = i + v * w + u; if (j >= 0 && j < off.length && d[j] > d[best]) best = j; }
    for (let c = 0; c < 3; c++) q[k + c] = p[best * 4 + c]; q[k + 3] = d[i] < 1.2 ? 150 : 255;
  }
  id.data.set(q); x.putImageData(id, 0, 0);
  const res = mk(w, h); lay(res.getContext('2d'), a, backing(a, Math.min(600, w), true).canvas, [0, 0, w, h], [0, 0, w, h]); return res;
}

/**
 * เดาว่าหัวอยู่ทางไหนจากรูปทรง: หางคือส่วนที่บานออกหลังช่วงคอดใกล้ปลายด้านหนึ่ง
 * คืน 1 = ขวา, -1 = ซ้าย, 0 = ดูไม่ออก  (m = มาสก์ w*h, ค่า > 0 คือในตัว)
 */
export function headSide(m, w, h) {
  let x0 = w, x1 = -1; const col = new Float32Array(w);
  for (let i = 0; i < m.length; i++) if (m[i] > 0) { const x = i % w; col[x]++; if (x < x0) x0 = x; if (x > x1) x1 = x; }
  const n = x1 - x0 + 1; if (n < 8) return 0;
  const N = 60, c = Array.from({ length: N }, (_, k) => { let s = 0, q = 0; for (let x = x0 + Math.floor((k * n) / N); x <= Math.min(x1, x0 + Math.floor(((k + 1) * n) / N)); x++) { s += col[x]; q++; } return s / q; });
  const top = Math.max(...c);
  const flare = (a) => { // a[0] = ปลายด้านที่ตรวจ
    let best = 0, out = 0;
    for (let k = 0; k < N * 0.45; k++) { best = Math.max(best, Math.min(out, top) - a[k]); out = Math.max(out, a[k]); }
    return best / top;
  };
  const L = flare(c), R = flare([...c].reverse());
  if (Math.abs(L - R) < 0.06) return 0;
  return L > R ? 1 : -1;
}

export function flipped(c) {
  const r = mk(c.width, c.height), x = r.getContext('2d');
  x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0);
  return r;
}

export async function loadCanvas(url) {
  const im = new Image(); im.src = url; await im.decode();
  const c = mk(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0);
  return c;
}

/** ตารางความนูนของตัว (หน่วยเทียบกับความกว้างภาพ = 1) */
export function puff(canvas, amount = 1) {
  const nx = 44, ny = Math.max(8, Math.min(56, Math.round((nx * canvas.height) / canvas.width)));
  const W = nx + 1, H = ny + 1, c = mk(W, H), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(canvas, 0, 0, W, H);
  const px = x.getImageData(0, 0, W, H).data, d = new Float32Array(W * H);
  const at = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? 0 : d[j * W + i]);
  for (let i = 0; i < d.length; i++) d[i] = px[i * 4 + 3] > 110 ? 999 : 0;
  const D = 1.414;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[j * W + i]) d[j * W + i] = Math.min(at(i, j), at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + D, at(i + 1, j - 1) + D);
  for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) if (d[j * W + i]) d[j * W + i] = Math.min(at(i, j), at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + D, at(i - 1, j + 1) + D);
  // ช่องที่มีภาพอยู่แม้เพียงเส้นบาง ต้องมีผิวรองรับ ไม่งั้นหนามหรือขนจะขาด
  const F = 6, big = mk(W * F, H * F), bx = big.getContext('2d', { willReadFrequently: true });
  bx.drawImage(canvas, 0, 0, W * F, H * F);
  const bp = bx.getImageData(0, 0, W * F, H * F).data, solid = new Uint8Array(W * H);
  for (let i = 3, n = 0; i < bp.length; i += 4, n++) if (bp[i] > 30) solid[((n / (W * F * F)) | 0) * W + (((n % (W * F)) / F) | 0)] = 1;
  let max = 0; for (const v of d) max = Math.max(max, v);
  let z = new Float32Array(W * H);
  for (let i = 0; i < z.length; i++) z[i] = d[i] ? (Math.sqrt(d[i] * (2 * max - d[i])) / nx) * 0.62 * amount * (0.35 + 0.65 * d[i] / max) : 0;
  for (let p = 0; p < 2; p++) {
    const b = new Float32Array(z.length);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      let s = 0, n = 0;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (i + u >= 0 && j + v >= 0 && i + u < W && j + v < H) { s += z[(j + v) * W + i + u]; n++; }
      b[j * W + i] = d[j * W + i] ? s / n : 0;
    }
    z = b;
  }
  return { nx, ny, z, solid };
}
