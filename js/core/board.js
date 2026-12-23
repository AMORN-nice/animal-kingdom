// กระดานวาดรูป ใช้ได้กับทุกโหมด: หลายชั้น หลายหัวปากกา ส่งแบบร่างจาง ๆ (guide) เข้ามาได้
export const COLORS = ['#1f2328', '#7a4a2b', '#e23b2e', '#ff7a1a', '#ffc21f', '#8bc53f', '#1f9d55', '#19b5b0', '#2b7de0', '#27348b', '#7b3fb5', '#ff6fae', '#ffc9a3', '#9aa3ab', '#ffffff'];
export const TIPS = [['crayon', 'สีเทียน'], ['pen', 'ปากกา'], ['pencil', 'ดินสอ'], ['brush', 'พู่กัน'], ['flat', 'หัวตัด'], ['water', 'สีน้ำ'], ['spray', 'สเปรย์'], ['glitter', 'กลิตเตอร์'], ['rainbow', 'สีรุ้ง'], ['stars', 'ตราดาว']];
export const MAX_LAYERS = 5;
const W = 1200, H = 840;
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const rgb = (c) => { const v = parseInt(c.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };

function starPath(x, X, Y, r, a) {
  x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.45 : r, b = a + (i * Math.PI) / 5; x.lineTo(X + Math.cos(b) * q, Y + Math.sin(b) * q); } x.closePath();
}
const grains = new Map();
/** เนื้อสีเทียนหรือดินสอ: ไม่เรียบ แต่ทึบ เพื่อให้เทสีได้ไม่รั่ว */
function grain(x, color, fine) {
  const key = color + fine; let t = grains.get(key);
  if (!t) {
    t = document.createElement('canvas'); t.width = t.height = 96; const g = t.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 96, 96);
    for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < 0.6 ? 'rgba(255,255,255,.17)' : 'rgba(0,0,0,.09)'; const s = fine ? 0.6 : 1; g.fillRect(Math.random() * 96, Math.random() * 96, (1 + Math.random() * 2.4) * s, (1 + Math.random() * 1.6) * s); }
    if (grains.size > 24) grains.clear(); grains.set(key, t);
  }
  return x.createPattern(t, 'repeat');
}

/** หัวปากกาหนึ่งเส้น: เรียก step ต่อเนื่อง ใช้ได้ทั้งบนกระดาษและในตัวอย่าง */
export function stroke(x, tip, color, size) {
  let run = 0, left = 0, w = size * 0.35, hue = Math.random() * 360;
  const line = (a, c, b, width, style) => { x.strokeStyle = style; x.lineWidth = width; x.beginPath(); x.moveTo(a.x, a.y); x.quadraticCurveTo(c.x, c.y, b.x + 0.01, b.y); x.stroke(); };
  const along = (a, c, b, gap, fn) => { // เดินตามเส้นทีละช่วงเท่า ๆ กัน
    const d = Math.hypot(b.x - a.x, b.y - a.y); let at = left;
    for (; at <= d; at += gap) { const t = d ? at / d : 0, u = 1 - t; fn(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y); }
    left = at - d;
  };
  const pen = color, hi = `rgb(${rgb(color).map((v) => Math.round(v + (255 - v) * 0.7))})`;
  return (a, c, b, p = 1) => {
    x.save(); x.lineCap = x.lineJoin = 'round';
    const d = Math.hypot(b.x - a.x, b.y - a.y); run += d;
    if (tip === 'crayon') line(a, c, b, size * p, grain(x, color, false));
    else if (tip === 'pencil') line(a, c, b, Math.max(3.5, size * 0.38) * p, grain(x, color, true));
    else if (tip === 'brush') { const to = size * p * Math.max(0.35, 1.7 - d / 26); w += (to - w) * 0.28; line(a, c, b, w, pen); }
    else if (tip === 'flat') {
      const r = Math.max(5, size * 0.8) * p, ox = r * 0.72, oy = -r * 0.72, n = Math.max(1, Math.ceil(d / 8)); let q = a; x.fillStyle = x.strokeStyle = pen; x.lineWidth = Math.max(2.5, size * 0.16);
      for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, m = { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }; x.beginPath(); x.moveTo(q.x - ox, q.y - oy); x.lineTo(q.x + ox, q.y + oy); x.lineTo(m.x + ox, m.y + oy); x.lineTo(m.x - ox, m.y - oy); x.closePath(); x.fill(); x.stroke(); q = m; }
    } else if (tip === 'spray') { x.fillStyle = pen; along(a, c, b, 5, (X, Y) => { for (let i = 0; i < 7; i++) { const g = Math.random() * 6.283, r = Math.sqrt(Math.random()) * Math.random() ** 0.35 * size * 1.5 * p; x.beginPath(); x.arc(X + Math.cos(g) * r, Y + Math.sin(g) * r, 1.3 + Math.random() * 1.9, 0, 7); x.fill(); } }); }
    else if (tip === 'glitter') { line(a, c, b, size * p, pen); along(a, c, b, 7, (X, Y) => { const g = Math.random() * 6.283, r = Math.random() * size * 0.42 * p; x.fillStyle = Math.random() < 0.5 ? '#ffffff' : hi; starPath(x, X + Math.cos(g) * r, Y + Math.sin(g) * r, 1.5 + Math.random() * Math.min(5, size * 0.16), g); x.fill(); }); }
    else if (tip === 'rainbow') along(a, c, b, 3, (X, Y) => { hue += 1.6; x.fillStyle = `hsl(${hue % 360} 88% 56%)`; x.beginPath(); x.arc(X, Y, (size * p) / 2, 0, 7); x.fill(); });
    else if (tip === 'stars') { const r = Math.max(9, size * 0.8) * p; x.fillStyle = pen; along(a, c, b, r * 2.3, (X, Y) => { starPath(x, X, Y, r, Math.random() * 6.283); x.fill(); }); }
    else line(a, c, b, size * p, pen); // pen, water
    x.restore();
  };
}

export class Board {
  constructor(paper, { onChange }) {
    this.el = document.createElement('div'); this.el.className = 'layers'; paper.append(this.el);
    this.wet = mk(); this.wet.className = 'wet'; this.wx = this.wet.getContext('2d');
    this.out = mk(); this.ox = this.out.getContext('2d', { willReadFrequently: true });
    this.onChange = onChange; this.tool = 'draw'; this.tip = 'crayon'; this.color = COLORS[2]; this.size = 18; this.pen = false; this.id = null;
    this.side = 1; this.sided = false; // ด้านที่หัวหันตอนวาด: 1 ขวา, -1 ซ้าย / sided = ผู้เล่นเลือกเองแล้ว
    this.wipe();
    const c = this.el;
    c.addEventListener('pointerdown', (e) => this.down(e));
    c.addEventListener('pointermove', (e) => this.move(e));
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, (e) => this.up(e));
    for (const n of ['touchstart', 'touchmove']) c.addEventListener(n, (e) => e.preventDefault(), { passive: false });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ---- ชั้นภาพ (ตัวแรก = ล่างสุด) ----
  wipe() {
    this.serial = 0; this.layers = [this.fresh()]; this.on = this.layers[0]; this.past = []; this.future = []; this.empty = true; this.stale = true;
    this.face = 0;                  // ทิศหัวจากชิ้นส่วนที่แปะ: 1 ขวา, -1 ซ้าย, 0 ไม่รู้
    this.hand = 0; this.stamps = 0; // นับว่าวาดเองกี่ครั้ง และแปะชิ้นส่วนกี่ชิ้น
    this.used = [];                 // สีจากวงล้อที่ใช้ไปแล้ว
    this.mount();
  }
  fresh() { const c = mk(); return { c, x: c.getContext('2d', { willReadFrequently: true }), name: `ชั้น ${++this.serial}`, show: true, url: null }; }
  mount() { this.el.replaceChildren(...this.layers.flatMap((l) => { l.c.style.display = l.show ? '' : 'none'; return l === this.on ? [l.c, this.wet] : [l.c]; })); }
  /** ภาพรวมทุกชั้นที่เปิดอยู่ */
  flat() {
    if (this.stale) { this.ox.clearRect(0, 0, W, H); for (const l of this.layers) if (l.show) this.ox.drawImage(l.c, 0, 0); this.stale = false; }
    return this.out;
  }
  addLayer() { if (this.layers.length >= MAX_LAYERS) return false; this.remember(null); const l = this.fresh(); this.layers = [...this.layers]; this.layers.splice(this.layers.indexOf(this.on) + 1, 0, l); this.on = l; this.changed(); return true; }
  pickLayer(l) { this.on = l; this.mount(); }
  toggleLayer(l) { this.remember(null); l.show = !l.show; this.changed(); }
  moveLayer(l, by) { const i = this.layers.indexOf(l), j = i + by; if (j < 0 || j >= this.layers.length) return; this.remember(null); this.layers = [...this.layers]; this.layers.splice(i, 1); this.layers.splice(j, 0, l); this.changed(); }
  dropLayer(l) { if (this.layers.length < 2) return; this.remember(null); const i = this.layers.indexOf(l); this.layers = this.layers.filter((q) => q !== l); if (this.on === l) this.on = this.layers[Math.max(0, i - 1)]; this.changed(); }

  /** กลับด้านทั้งกระดาษ ทุกชั้น */
  turn() {
    const t = mk(), x = t.getContext('2d'); x.setTransform(-1, 0, 0, 1, W, 0); x.globalCompositeOperation = 'copy';
    for (const l of this.layers) { x.drawImage(l.c, 0, 0); l.x.save(); l.x.globalCompositeOperation = 'copy'; l.x.drawImage(t, 0, 0); l.x.restore(); l.url = null; }
    this.side *= -1; this.face *= -1; this.onTurn?.();
  }
  flip() {
    if (this.id !== null) return;
    if (this.empty) { this.past = []; this.future = []; } else { this.past.push({ turn: true, sided: this.sided }); if (this.past.length > 14) this.past.shift(); this.future = []; }
    this.turn(); this.sided = true; this.changed();
  }

  // ---- ย้อนกลับ: เก็บลำดับชั้น และพิกเซลเฉพาะชั้นที่กำลังจะเปลี่ยน ----
  state(l) { return { layers: this.layers, show: this.layers.map((q) => q.show), on: this.on, l, im: l && l.x.getImageData(0, 0, W, H), hand: this.hand, stamps: this.stamps, face: this.face, used: this.used }; }
  remember(l = this.on) { this.past.push(this.state(l)); if (this.past.length > 14) this.past.shift(); this.future = []; }
  back(from, to) {
    if (!from.length || this.id !== null) return; const s = from.pop();
    if (s.turn) { to.push({ turn: true, sided: this.sided }); this.turn(); this.sided = s.sided; this.changed(); return; }
    to.push(this.state(s.l));
    this.layers = s.layers; this.layers.forEach((q, i) => { q.show = s.show[i]; }); this.on = s.on; if (s.l) { s.l.x.putImageData(s.im, 0, 0); s.l.url = null; }
    this.hand = s.hand; this.stamps = s.stamps; this.face = s.face; this.used = s.used; this.changed();
  }
  undo() { this.back(this.past, this.future); }
  redo() { this.back(this.future, this.past); }
  changed() {
    this.stale = true; this.mount(); this.flat();
    const d = this.ox.getImageData(0, 0, W, H).data;
    this.empty = true; for (let i = 3; i < d.length; i += 64) if (d[i] > 70) { this.empty = false; break; }
    this.onChange(this);
  }
  /** ล้างเฉพาะชั้นที่เลือก */
  clear() { this.remember(); this.on.x.clearRect(0, 0, W, H); this.on.url = null; this.changed(); if (this.empty) this.hand = this.stamps = this.face = 0; }
  /** แปะภาพชิ้นส่วน (canvas ขนาดเท่ากระดาษ) */
  paste(c, under, layer) {
    const l = layer && this.layers.includes(layer) ? layer : this.on; this.remember(l); l.show = true; l.x.globalCompositeOperation = under ? 'destination-over' : 'source-over'; l.x.drawImage(c, 0, 0); l.x.globalCompositeOperation = 'source-over'; l.url = null; this.note(); this.stamps++; this.changed(); return l;
  }
  note() { if (!COLORS.includes(this.color) && !this.used.includes(this.color)) this.used = [...this.used, this.color].slice(-30); }

  // ---- ร่าง ----
  draft() { return { layers: this.layers.map((l) => ({ img: (l.url ??= l.c.toDataURL('image/png')), name: l.name, show: l.show })), on: this.layers.indexOf(this.on), serial: this.serial, hand: this.hand, stamps: this.stamps, face: this.face, side: this.side, sided: this.sided, used: this.used }; }
  async load(d, read) {
    const list = d.layers ?? [{ img: d.img ?? d, show: true }], pics = await Promise.all(list.map((l) => read(l.img)));
    if (!this.empty || this.past.length) return; // เริ่มวาดไปแล้วระหว่างรอ
    this.wipe(); this.serial = 0;
    this.layers = list.map((l, i) => { const n = this.fresh(); n.name = l.name ?? n.name; n.show = l.show; n.x.drawImage(pics[i], 0, 0); return n; });
    this.serial = d.serial ?? this.layers.length; this.on = this.layers[d.on ?? 0] ?? this.layers[0]; this.hand = d.hand ?? 0; this.stamps = d.stamps ?? 0; this.face = d.face ?? 0; this.used = d.used ?? []; if (d.side) { this.side = d.side; this.sided = !!d.sided; } else if (this.side < 0) { this.side = 1; this.sided = false; } this.onTurn?.(true); this.changed();
  }

  // ---- วาด ----
  ink(x) { return this.tip === 'crayon' ? grain(x, this.color, false) : this.color; }
  pt(e) { const r = this.el.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H, p: e.pointerType === 'pen' && e.pressure ? 0.45 + e.pressure * 1.1 : 1 }; }
  down(e) {
    e.preventDefault();
    if (e.pointerType === 'pen') this.pen = true;
    if (this.id !== null || (this.pen && e.pointerType === 'touch') || e.button > 0) return; // ใช้ปากกาแล้ว ไม่รับฝ่ามือ
    const p = this.pt(e);
    if (!this.on.show) { this.on.show = true; this.changed(); }
    const redo = this.future; this.remember(); this.on.url = null; this.last = null;
    const mark = { redo, t: performance.now(), n: this.past.length };
    if (this.tool === 'fill') { if (this.fill(p.x | 0, p.y | 0)) { this.last = mark; this.hand++; this.note(); } else this.past.pop(); this.changed(); return; }
    this.last = mark; this.id = e.pointerId; try { this.el.setPointerCapture(e.pointerId); } catch {}
    const rub = this.tool === 'eraser'; this.soak = !rub && this.tip === 'water';
    if (rub) this.go = (a, c, b, k = 1) => { const x = this.on.x; x.save(); x.globalCompositeOperation = 'destination-out'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = this.size * k * 1.7; x.beginPath(); x.moveTo(a.x, a.y); x.quadraticCurveTo(c.x, c.y, b.x + 0.01, b.y); x.stroke(); x.restore(); };
    else this.go = stroke(this.soak ? this.wx : this.on.x, this.tip, this.color, this.soak ? this.size * 1.5 : this.size);
    this.a = this.m = p; this.go(p, p, p, p.p);
  }
  /** นิ้วที่สองแตะเพื่อซูม: ลบเส้น (หรือสีที่เพิ่งเท) ของนิ้วแรก เหมือนไม่ได้วาด */
  cancel() {
    const m = this.last, busy = this.id !== null; this.last = null;
    if (!m || this.past.length !== m.n || (!busy && performance.now() - m.t > 300)) return;
    this.id = null; this.wx.clearRect(0, 0, W, H); this.back(this.past, []); this.future = m.redo; this.onChange(this);
  }
  move(e) {
    if (e.pointerId !== this.id) return;
    const list = e.getCoalescedEvents?.() ?? [];
    for (const q of list.length ? list : [e]) {
      const p = this.pt(q), m = { x: (this.a.x + p.x) / 2, y: (this.a.y + p.y) / 2 };
      this.go(this.m, this.a, m, p.p); this.m = m; this.a = p;
    }
  }
  up(e) {
    if (e.pointerId !== this.id) return;
    this.go(this.m, this.a, this.a, this.a.p); this.id = null;
    if (this.soak) { this.on.x.globalAlpha = 0.55; this.on.x.drawImage(this.wet, 0, 0); this.on.x.globalAlpha = 1; this.wx.clearRect(0, 0, W, H); }
    if (this.tool !== 'eraser') { this.hand++; this.note(); } this.changed();
  }
  /** เทสีโดยดูขอบจากทุกชั้น แต่ลงสีในชั้นที่เลือก */
  fill(sx, sy) {
    if (sx < 0 || sy < 0 || sx >= W || sy >= H) return false;
    this.stale = true; this.flat();
    const d = this.ox.getImageData(0, 0, W, H).data, s = (sy * W + sx) * 4, r = d[s], g = d[s + 1], b = d[s + 2], a = d[s + 3], [R, G, B] = rgb(this.color);
    const same = a < 90 ? (i) => d[i + 3] < 150 : (i) => d[i + 3] >= 90 && Math.abs(d[i] - r) + Math.abs(d[i + 1] - g) + Math.abs(d[i + 2] - b) < 120;
    const seen = new Uint8Array(W * H), q = [sy * W + sx]; seen[q[0]] = 1;
    while (q.length) {
      const i = q.pop(), x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && !seen[j] && same(j * 4)) { seen[j] = 1; q.push(j); }
    }
    const c = mk(), cx = c.getContext('2d'), o = cx.createImageData(W, H);
    for (let i = 0; i < seen.length; i++) if (seen[i]) { o.data[i * 4] = R; o.data[i * 4 + 1] = G; o.data[i * 4 + 2] = B; o.data[i * 4 + 3] = 255; }
    cx.putImageData(o, 0, 0);
    // ทับพื้นที่เดิม แล้วรองใต้เส้นอีก 2 พิกเซล กันขอบขาว
    const x = this.on.x; if (a >= 90) x.drawImage(c, 0, 0);
    x.globalCompositeOperation = 'destination-over';
    for (const [ox, oy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) x.drawImage(c, ox, oy);
    x.globalCompositeOperation = 'source-over';
    return true;
  }
}
