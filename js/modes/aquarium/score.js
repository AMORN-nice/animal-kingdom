// ให้คะแนนภาพจากสิ่งที่นับได้จริง 5 ข้อ ข้อละ 0-3 ดาว ไม่ได้ตัดสินว่า "สวย" หรือไม่
// รับพิกเซลล้วน ๆ จึงทดสอบนอกเบราว์เซอร์ได้
export const CRITERIA = [
  { key: 'color', name: 'สีสัน', tips: ['ปลาในทะเลจริงมีสีอะไรบ้าง ลองเพิ่มอีกสักสีไหม', 'สีไหนอยู่คู่กันแล้วทำให้ปลาเด่นขึ้น'] },
  { key: 'cover', name: 'ระบายเต็มตัว', tips: ['ยังมีตรงไหนมองทะลุอยู่ไหม ลองใช้ถังสีเทดู', 'ท้องปลากับหลังปลาควรเป็นสีเดียวกันไหมนะ'] },
  { key: 'pattern', name: 'ลวดลาย', tips: ['ถ้าปลาต้องซ่อนตัวในปะการัง ควรมีลายแบบไหน', 'ลองวาดตา เกล็ด จุด หรือลายซ้ำ ๆ กันดูไหม'] },
  { key: 'parts', name: 'ครีบและหาง', tips: ['ปลาใช้อะไรช่วยเลี้ยว และใช้อะไรดันตัวไปข้างหน้า', 'ปลามีครีบตรงไหนบ้าง ลองนับดูว่าวาดครบหรือยัง'] },
  { key: 'neat', name: 'ความเรียบร้อย', tips: ['มีเส้นตรงไหนที่ทับกันจนดูไม่ออกไหม', 'ลองลบเส้นที่ไม่ได้ตั้งใจออก แล้วดูว่าชัดขึ้นไหม'] },
];
// แบบอื่นใช้เกณฑ์เดียวกัน ยกเว้นข้อส่วนประกอบที่นับตามรูปร่างของแบบนั้น
const OTHER = {
  float: { name: 'หนวดและระบาย', seen: 'หมวกกับหนวดควรเป็นสีเดียวกันไหมนะ', tips: ['แมงกะพรุนใช้หนวดทำอะไร มีสักกี่เส้นดี', 'หนวดแต่ละเส้นยาวเท่ากันไหม ลองเพิ่มระบายดูไหม'] },
  walk: { name: 'ขาและก้าม', seen: 'ท้องกับหลังควรเป็นสีเดียวกันไหมนะ', tips: ['สัตว์ตัวนี้ใช้อะไรเดิน และใช้อะไรหยิบอาหาร', 'ปูมีขากี่ข้าง ลองนับดูว่าวาดครบหรือยัง'] },
  slither: { name: 'ลำตัวและหาง', seen: 'หัวกับหางควรเป็นสีเดียวกันไหมนะ', tips: ['ตัวยาว ๆ ช่วยให้มุดเข้ารูหินได้ ลองวาดให้ยาวกว่านี้ไหม', 'ปลาไหลมีครีบยาวบนหลัง ลองเติมครีบหรือหางดูไหม'] },
};
export function criteriaFor(kind) {
  const k = OTHER[kind]; if (!k) return CRITERIA;
  const say = (t) => t.replaceAll('ปลา', 'สัตว์น้ำ');
  return CRITERIA.map((c) => (c.key === 'parts' ? { ...c, name: k.name, tips: k.tips } : { ...c, tips: c.key === 'cover' ? [c.tips[0], k.seen] : c.tips.map(say) }));
}
const steps = (v, a) => a.filter((t) => v >= t).length;

function blobs(lab, w, h) {
  const seen = new Uint8Array(w * h), out = [];
  for (let s = 0; s < lab.length; s++) {
    if (seen[s] || lab[s] < 0) continue;
    const l = lab[s], q = [s]; seen[s] = 1; let n = 0, edge = 0, open = 0, near = 0;
    while (q.length) {
      const i = q.pop(), x = i % w; n++;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j < 0 || j >= lab.length || lab[j] !== l) { edge++; if (j < 0 || j >= lab.length || lab[j] < 0) open++; else near |= 1 << lab[j]; continue; }
        if (!seen[j]) { seen[j] = 1; q.push(j); }
      }
    }
    out.push({ l, n, edge, open, near });
  }
  return out;
}
// ระยะจากขอบ (chamfer) ใช้หาเนื้อตัวหลักกับส่วนที่ยื่นออกมา
function dist(m, w, h, outside = 0) {
  const d = new Float32Array(m.length), g = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? outside : d[y * w + x]);
  for (let i = 0; i < m.length; i++) d[i] = m[i] ? 1e4 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) d[y * w + x] = Math.min(g(x, y), g(x - 1, y) + 1, g(x, y - 1) + 1, g(x - 1, y - 1) + 1.41, g(x + 1, y - 1) + 1.41);
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (m[y * w + x]) d[y * w + x] = Math.min(g(x, y), g(x + 1, y) + 1, g(x, y + 1) + 1, g(x + 1, y + 1) + 1.41, g(x - 1, y + 1) + 1.41);
  return d;
}

/**
 * แปลงพิกเซลเป็นสีในกล่องสีที่ใกล้ที่สุด แล้วย่อด้วยเสียงข้างมากในช่อง k x k
 * (ไม่ใช้การเฉลี่ยสี เพราะขอบสองสีจะผสมเป็นสีที่เด็กไม่ได้ใช้ และเนื้อสีเทียนจะกลายเป็นจุดรบกวน)
 * คืน label ต่อช่อง: -1 นอกตัว, 0..n-1 สี, n = เนื้อกระดาษที่ยังไม่ได้ระบาย
 */
export function classify(rgba, body, w, h, k, palette, alias = []) {
  const num = (c) => { const v = parseInt(c.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; }, pal = palette.map(num);
  const PAPER = pal.length, W = w * k, lab = new Int8Array(w * h), cnt = new Uint8Array(PAPER + 1);
  // เนื้อสีเทียนทำให้แต่ละสีอ่อน/เข้มขึ้นเล็กน้อย จึงเทียบกับเฉดของสีนั้นด้วย และจำผลไว้ในตาราง 15 บิต
  const shades = [...pal.map((c, i) => [c, i]), ...alias.map(([c, i]) => [num(c), i])].flatMap(([c, i]) => [[0, 0], [255, 0.17], [255, 0.32], [0, 0.09]].map(([to, a]) => [...c.map((v) => v + (to - v) * a), i]));
  const lut = new Int8Array(32768).fill(-1);
  const nearest = (p) => {
    const key = ((rgba[p] >> 3) << 10) | ((rgba[p + 1] >> 3) << 5) | (rgba[p + 2] >> 3);
    if (lut[key] < 0) {
      let e = 1e9;
      for (const [R, G, B, i] of shades) { const r = rgba[p] - R, g = rgba[p + 1] - G, b = rgba[p + 2] - B, t = 2 * r * r + 4 * g * g + 3 * b * b; if (t < e) { e = t; lut[key] = i; } }
    }
    return lut[key];
  };
  // พิกเซลบนรอยต่อสองสี (ต่างจากทั้งสองข้าง) เป็นสีผสมจากการลบรอยหยัก ไม่นับเป็นสีที่เด็กเลือก
  const gap = (p, q) => Math.abs(rgba[p] - rgba[q]) + Math.abs(rgba[p + 1] - rgba[q + 1]) + Math.abs(rgba[p + 2] - rgba[q + 2]) > 130;
  const seam = (p) => (p >= 8 && gap(p, p - 8) && gap(p, p + 8)) || (p >= W * 8 && gap(p, p - W * 8) && gap(p, p + W * 8));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    cnt.fill(0); let none = 0, mixed = -1;
    for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) {
      const i = (y * k + v) * W + x * k + u, p = i * 4;
      if (rgba[p + 3] < 110) { if (body[i]) cnt[PAPER]++; // เส้นปากกาบาง ๆ มีน้ำหนักกว่ากระดาษ จะได้ไม่หายตอนย่อ
        else none++; continue; }
      const hue = nearest(p);
      if (seam(p)) mixed = hue; else cnt[hue] += 2;
    }
    if (mixed >= 0 && cnt.every((n) => n === 0)) cnt[mixed] = 1;
    let m = 0; for (let c = 1; c <= PAPER; c++) if (cnt[c] > cnt[m]) m = c;
    lab[y * w + x] = none * 2 > k * k ? -1 : m;
  }
  return lab;
}

/** @param raw ผลจาก classify  @param PAPER จำนวนสีในกล่องสี (เลขของเนื้อกระดาษ) */
export function score(raw, w, h, PAPER, kind = 'fish') {
  let area = 0; const body = new Uint8Array(w * h);
  for (let i = 0; i < raw.length; i++) if (raw[i] >= 0) { body[i] = 1; area++; }
  // เสียงข้างมาก 3x3 อีกชั้น ลบรอยหยักตามขอบเส้น
  const lab = raw.slice(), cnt = new Uint8Array(PAPER + 1);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; if (raw[i] < 0) continue; cnt.fill(0);
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const l = raw[i + v * w + u]; if (l >= 0) cnt[l]++; }
    let m = raw[i]; for (let k = 0; k < PAPER; k++) if (cnt[k] > cnt[m]) m = k; lab[i] = m;
  }
  // เศษกระดาษบาง ๆ ริมตัวเกิดจากการตัดขอบ ไม่ใช่สิ่งที่เด็กวาด
  const found = blobs(lab, w, h), all = found.filter((b) => !(b.l === PAPER && b.open > b.edge * 0.25 && b.n < area * 0.01));
  const ink = all.filter((b) => b.l !== PAPER), per = new Float64Array(PAPER + 1);
  for (const b of all) if (b.n >= area * 0.0012) per[b.l] += b.n;
  const colors = per.slice(0, PAPER).filter((n) => n > area * 0.009).length;
  const cover = 1 - per[PAPER] / area;

  // ชิ้นลาย: ก้อนสีที่ดูเป็นรูปเป็นร่าง ไม่นับเศษเล็กมาก สีพื้นก้อนใหญ่ และส่วนที่ไม่ได้อยู่บนตัว
  const marks = ink.filter((b) => b.n > area * 0.0016 && b.n < area * 0.25 && (b.edge * b.edge) / b.n < 260 && b.open < b.edge * 0.5);
  const by = {}; for (const b of marks) (by[b.l] ??= []).push(b.n);
  let repeat = 0;
  for (const a of Object.values(by)) { a.sort((x, y) => x - y); for (let i = 0, j = 0; j < a.length; j++) { while (a[j] > a[i] * 4) i++; repeat = Math.max(repeat, j - i + 1); } }
  const pattern = Math.min(marks.length, 14) + (repeat >= 3 ? 3 : 0);

  // ครีบ/หาง: เนื้อตัวลบด้วยวงกลมใหญ่ที่ใส่ในตัวได้ ส่วนที่เหลือเป็นก้อนคือส่วนยื่น
  const d = dist(body, w, h); let R = 0; for (const v of d) R = Math.max(R, v);
  const r = R * 0.52, core = new Uint8Array(w * h); for (let i = 0; i < core.length; i++) core[i] = d[i] >= r ? 0 : 1;
  const far = dist(core, w, h, 1e4), out = new Int8Array(w * h).fill(-1);
  for (let i = 0; i < out.length; i++) if (body[i] && far[i] > r * 1.12) out[i] = 0;
  let trunk = 0; for (let i = 0; i < out.length; i++) if (body[i] && far[i] <= r * 1.12) trunk++;
  const parts = blobs(out, w, h).filter((b) => b.n > area * 0.007).length;

  // แมงกะพรุน: นับหนวดที่ห้อยอยู่ครึ่งล่างด้วย เพราะเส้นบางอาจเล็กกว่าเกณฑ์ส่วนยื่น
  let strands = 0;
  if (kind === 'float') {
    const rows = [];
    for (let y = Math.floor(h * 0.55); y < h * 0.85; y++) { let n = 0; for (let x = 0; x < w; x++) if (body[y * w + x] && !(x && body[y * w + x - 1])) n++; rows.push(n); }
    strands = rows.sort((a, b) => a - b)[rows.length >> 1] ?? 0;
  }
  const long = area / (4 * R * R); // ตัวยาวกี่เท่าของความหนา
  const limbs = kind === 'float' ? steps(Math.max(parts, strands), [1, 3, 5]) : kind === 'walk' ? steps(parts, [1, 2, 4])
    : kind === 'slither' ? Math.min(3, steps(long, [2.5, 4.5]) + (parts > 0 ? 1 : 0)) : steps(parts, [1, 3, 4]);

  // ขีดมั่ว: เส้นตัดกันทำให้มีเศษจำนวนมาก และรอยต่อสีหนาแน่นกว่าภาพที่ตั้งใจวาด
  // (เศษที่อยู่กลางสีเดียวคือเนื้อสีเทียนหรือเส้นบางที่ขาด ไม่นับ)
  const many = (m) => (m & (m - 1)) !== 0;
  const crumbs = all.filter((b) => b.n > 2 && b.n < area * 0.0016 && many(b.near)).length;
  let seams = 0; for (let y = 0; y < h; y++) for (let x = 1; x < w; x++) { const i = y * w + x; if (lab[i] >= 0 && lab[i - 1] >= 0 && lab[i] !== lab[i - 1]) seams++; }
  for (let i = w; i < lab.length; i++) if (lab[i] >= 0 && lab[i - w] >= 0 && lab[i] !== lab[i - w]) seams++;
  const shards = all.filter((b) => b.l === PAPER && b.n > 2).length;
  // ลายที่ตั้งใจวางมักแตะแค่สีพื้นกับสีเส้น ส่วนเส้นที่พันกันจะแตะหลายสีพร้อมกัน
  const pop = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
  const tangle = ink.filter((b) => b.n > area * 0.0016 && b.n < area * 0.25 && pop(b.near) >= 3).length;
  const main = Math.max(...blobs(raw.map((v) => (v < 0 ? -1 : 0)), w, h).map((b) => b.n)) / area;
  const mess = crumbs / 45 + shards / 22 + Math.max(0, seams / area - 0.22) * 5 + Math.max(0, tangle - 6) / 12;

  const stars = {
    color: steps(colors, [2, 4, 6]), cover: steps(cover, [0.45, 0.75, 0.93]), pattern: steps(pattern, [2, 6, 14]),
    parts: limbs, neat: mess < 0.35 ? 3 : mess < 0.6 ? 2 : mess < 1.2 ? 1 : 0,
  };
  if (kind === 'slither') stars.parts = Math.min(stars.parts, 1 + stars.color); // เส้นยาวเส้นเดียวยังไม่ใช่ตัว
  // เส้นยุ่งจนนับไม่ออก: ชิ้นลายและส่วนยื่นที่เกิดจากการขีดไม่นับเต็ม
  if (stars.neat < 2) { const cap = stars.neat; stars.pattern = Math.min(stars.pattern, cap); stars.parts = Math.min(stars.parts, cap); stars.color = Math.min(stars.color, cap + 1); }
  // ลวดลายต้องอยู่บนอะไรสักอย่าง: ถ้าไม่มีสีพื้นหลักเลย (เช่น บล็อกสีเรียงกัน) เป็นการแสดงสี ไม่ใช่ลายบนตัว
  const base = Math.max(...per) / area;
  if (base < 0.2) { stars.color = Math.min(stars.color, 2); stars.pattern = Math.min(stars.pattern, stars.parts ? 1 : 0); }
  if (main < 0.6) stars.pattern = Math.min(stars.pattern, 1); // จุดกระจายที่ไม่ต่อกันเป็นตัว
  // ส่วนยื่นต้องยื่นจากลำตัว: ถ้าแทบไม่มีลำตัว (เช่น เส้นแผ่เป็นแฉก) ไม่นับเป็นครีบ
  if (trunk < area * (kind === 'fish' ? 0.55 : kind === 'slither' ? 0 : 0.25)) stars.parts = Math.min(stars.parts, 1);
  // ภาพโล่ง ๆ ไม่ได้ดาวเรียบร้อยเต็มเพียงเพราะไม่มีอะไรให้เลอะ
  stars.neat = Math.min(stars.neat, 1 + Math.max(stars.pattern, stars.color));
  const total = Object.values(stars).reduce((a, b) => a + b, 0);
  // ขั้นหายากขึ้นไปต้องมีทั้งสีและลวดลาย ไม่ใช่ได้คะแนนจากข้ออื่นล้วน ๆ
  const top = [1, 2, 4, 4][Math.min(stars.color, stars.pattern)];
  return { stars, total, rarity: Math.min(top, steps(total, [6, 9, 12, 14])), raw: { strands, long, main, tangle, base, trunk: trunk / area, colors, cover, marks: marks.length, repeat, parts, mess, crumbs, shards, seams: seams / area } };
}

/** ข้อที่ควรลองต่อ: ข้อที่ดาวน้อยที่สุด */
export function nextTip(stars, n = 0, list = CRITERIA) {
  const c = list.filter((c) => stars[c.key] < 3).sort((a, b) => stars[a.key] - stars[b.key])[0];
  return c ? c.tips[n % c.tips.length] : null;
}
