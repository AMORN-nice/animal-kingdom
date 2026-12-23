// โหมดตู้ปลา: เชื่อมกติกา ภาพ และหน้าจอเข้าด้วยกัน
import * as R from './rules.js';
import { createTank } from './scene.js';
import { evaluate } from './evaluate.js';
import { nextTip } from './score.js';
import { drawPart } from './parts.js';
import { KINDS, demo } from './kinds.js';
import { openShop, openBook, openFishCard, openPicker, openHow } from './panels.js';
import { createCoach } from './coach.js';
import { CYCLE } from './shows.js';
import { play } from '../../core/sound.js';
import { openStudio } from '../../core/studio.js';
import { flipped, loadCanvas, recut } from '../../core/sticker.js';
import { store, persistent } from '../../core/store.js';
import { $, toast, setHud, icon, openDialog, sheetHead, calm } from '../../core/ui.js';

const FISH_LEN = 1.5;                       // ขนาดปลาโตเต็มวัยในตู้
const DECOR_H = [0.17, 0.27, 0.4];          // ความสูงของแต่งเทียบกับตู้
const FLOAT = 6, WALK = 7;                   // เลขท่า ดูใน kinds.js
const PACE = [6, 13, 6, 4, 0, 0, 2.6, 9, 5], SPEED = [0.5, 0.8, 0.55, 0.32, 0, 0, 0.3, 0.32, 0.5], CHASE = { 6: 1, 7: 0.95 };
const SIZE = { 6: 0.95, 7: 0.85, 8: 1.3 }, sizeOf = (f) => FISH_LEN * R.scaleOf(f.age) * (SIZE[f.style] ?? 1);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ใช้ชิ้นส่วนสำเร็จรูปได้เต็มที่ แต่ขั้นสูงสุดต้องลงมือวาดหรือระบายเองด้วย
const judge = (canvas, work, kind) => {
  const r = evaluate(canvas, undefined, work.colors, kind.key);
  if (r && work.stamps && work.hand < R.HAND_MIN && r.rarity > R.PARTS_CAP) { r.rarity = R.PARTS_CAP; r.note = `วาดหรือระบายเองเพิ่มอีกหน่อย ${kind.noun}จะแรร์ได้กว่านี้ อยากให้มันมีอะไรที่ไม่เหมือนใครดี`; }
  return r;
};

export async function start() {
  const db = store('aquarium');
  const old = await db.get('state').catch(() => null), s = Object.assign(R.newSave(), old);
  if (old && !('tut' in old) && old.drawn) s.tut = null; // เล่นเป็นอยู่แล้ว ไม่ต้องสอน เปิดดูเองได้จากปุ่มสอนเล่น
  await document.fonts?.ready;
  const tank = createTank($('tank')), { dims } = tank;
  const act = new Map(), props = new Map(), imgs = new Map(), coins = [], pellets = [];
  let feeding = false, busy = false, t = 0;
  tank.build(s.tier, R.TIERS[s.tier].size);

  // ---- เซฟ ----
  let saving = Promise.resolve(), warned = false;
  const save = () => {
    s.loose = coins.filter((c) => !c.got).map((c) => c.value);
    const copy = structuredClone(s);
    saving = saving.then(() => db.set('state', copy)).catch(() => { if (!warned) { warned = true; toast('เครื่องนี้เซฟเกมไม่ได้ ปลาจะหายเมื่อปิดหน้าเว็บ', 5000); } });
    return saving;
  };
  const hud = () => setHud({ coins: s.coins, gems: s.gems, food: s.food, fish: s.fish.length, cap: R.TIERS[s.tier].fish, fishPrice: R.fishPrice(s) });

  // ---- ปลา ----
  const spot = (o) => {
    const m = Math.min(0.42 * dims.W, FISH_LEN * o.g.scale * 0.55), z = -rnd(0.12, 0.52) * dims.D;
    o.goal.x = rnd(-dims.W / 2 + m, dims.W / 2 - m); o.goal.z = z;
    o.goal.y = clamp(rnd(0.3, 0.8) * dims.H, tank.floorY(o.goal.x, z) + o.g.h * o.g.scale + 0.06 * dims.H, dims.level - o.g.h * o.g.scale - 0.05 * dims.H);
    if (o.f.style === WALK) { o.goal.z = -rnd(0.08, 0.42) * dims.D; o.goal.y = tank.groundY(o.goal.x, o.goal.z) + o.g.h * o.g.scale; }
    else if (o.f.style === 8) o.goal.y = Math.max(tank.floorY(o.goal.x, z) + o.g.h * o.g.scale + 0.06 * dims.H, o.goal.y * 0.75); // ปลาไหลชอบอยู่ค่อนไปทางพื้น
    o.wait = o.f.style === WALK ? rnd(8, 16) : rnd(3, 7); o.rest = rnd(1, 5);
  };
  const put = (f, canvas, fresh) => {
    const g = tank.addFish(f.id, canvas), o = { f, g, goal: { x: 0, y: 0, z: 0 }, wait: 0, v: 0, right: Math.random() < 0.5, fall: 0, bye: 0, tag: null };
    g.style = f.style; g.scale = sizeOf(f);
    spot(o); g.pos.set(o.goal.x, o.goal.y, o.goal.z); spot(o); g.yaw = o.right ? 0 : -Math.PI;
    if (fresh) { g.pos.set(0, dims.H * 1.12, -0.25 * dims.D); o.fall = 1; o.goal.x = 0; }
    act.set(f.id, o);
  };
  const dropFish = (id) => { act.get(id)?.tag?.remove(); act.delete(id); tank.removeFish(id); imgs.delete(id); };
  const bookMark = async (id) => { const b = await db.get('book:' + id); if (b) { b.state = 'sea'; await db.set('book:' + id, b); } };

  // ปลาที่เลือกหัวผิดข้างไปแล้ว: กลับภาพทั้งในตู้และในสมุด
  async function turnFish(f) {
    const o = act.get(f.id), c = flipped(await loadCanvas(imgs.get(f.id))), img = c.toDataURL('image/png'); if (!act.has(f.id)) return;
    const { pos, yaw, phase, style, scale } = o.g; imgs.set(f.id, img); o.g = tank.addFish(f.id, c); o.g.pos.copy(pos); Object.assign(o.g, { yaw, phase, style, scale });
    const b = await db.get('book:' + f.id); if (b) await db.set('book:' + f.id, { ...b, img });
    toast('สลับหัวกับหางแล้ว');
  }

  // เม็ดที่จองไว้: ตัวที่เดินบนพื้นต้องรอให้อาหารจมลงมา จึงจองนานกว่า
  const kept = (p) => p.age < (act.get(p.for)?.f.style === WALK ? 30 : 14);

  function steer(o, dt) {
    const { g, f, goal } = o, hungry = f.full < R.HUNGRY, { H, D } = dims, walk = f.style === WALK && !o.bye, drift = f.style === FLOAT;
    if (o.fall) { // ตกลงน้ำตอนปล่อยใหม่
      const was = g.pos.y; o.v += dt * H * 1.1; g.pos.y -= o.v * dt;
      if (was > dims.level && g.pos.y <= dims.level) { tank.burst({ x: g.pos.x, y: dims.level - 0.05 * H, z: g.pos.z }, 46); play('splash'); o.v *= 0.4; }
      if (g.pos.y < dims.level) o.v -= o.v * 3.2 * dt;
      if (g.pos.y < 0.62 * H) { o.fall = 0; o.v = 0; spot(o); }
      g.phase += dt * 14; return;
    }
    let sp = SPEED[f.style] * (R.stage(f.age) === 'old' ? 0.65 : 1) * (hungry ? 0.55 : 1), eat = null;
    if (o.bye) {
      o.bye += dt;
      if (o.bye < 5) { goal.x = 0; goal.y = 0.55 * H; goal.z = -0.12 * D; sp = o.bye < 2.2 ? 1.6 : 0; if (o.bye > 2.2) g.roll = Math.sin(o.bye * 9) * 0.3; }
      else { g.roll *= 0.9; goal.y = H * 1.3; goal.x = g.pos.x + (o.right ? 0.8 : -0.8); sp = 2.2; if (!o.splash && g.pos.y > dims.level * 0.93) { o.splash = 1; play('splash'); tank.burst(g.pos, 40); } }
    } else {
      if (f.full < 90) {
        let best = 1e9;
        for (const p of pellets) if (!p.gone && (!p.for || p.for === f.id || !kept(p) || !act.has(p.for))) { const d = Math.hypot(p.pos.x - g.pos.x, walk ? Math.max(0, p.pos.y - g.pos.y - g.h * g.scale - 0.05 * H) : p.pos.y - g.pos.y, p.pos.z - g.pos.z); if (d < best) { best = d; eat = p; } }
        if (eat) { goal.x = eat.pos.x; goal.y = eat.pos.y; goal.z = eat.pos.z; sp = CHASE[f.style] ?? 1.7; if (best < 0.42 * g.scale) { eat.gone = true; R.feed(f); play('eat'); tank.burst(g.pos, 3); spot(o); hud(); } }
      }
      o.wait -= dt;
      if (!eat && (o.wait < 0 || (Math.hypot(goal.x - g.pos.x, walk ? 0 : goal.y - g.pos.y, goal.z - g.pos.z) < 0.25 && (!walk || (o.rest -= dt) < 0)))) spot(o);
    }
    const dx = goal.x - g.pos.x, dy = walk ? 0 : goal.y - g.pos.y, dz = goal.z - g.pos.z, d = Math.hypot(dx, dy, dz) || 1;
    if (Math.abs(dx) > 0.15) o.right = dx > 0;
    const aim = drift ? Math.sin(t * 0.35 + g.h * 40) * 0.35 : o.right ? clamp(-dz / d, -0.5, 0.5) * 0.7 - 0.22 : -Math.PI + clamp(dz / d, -0.5, 0.5) * 0.7 + 0.22;
    const turn = clamp((aim - g.yaw) * 2.6, -3, 3); g.yaw += turn * dt; g.turn += (clamp(turn * 0.35, -0.8, 0.8) - g.turn) * Math.min(1, dt * 5);
    const facing = Math.max(0.12, Math.cos(clamp(g.yaw - aim, -1.5, 1.5))), ahead = drift ? 1 : Math.max(0, Math.cos(g.yaw) * Math.sign(dx)); // ไปข้างหน้าได้เฉพาะทางที่หัวหัน
    const beat = drift ? 0.5 + 1.5 * Math.max(0, Math.sin(g.phase)) : f.style === 3 ? 0.55 + 0.75 * Math.max(0, Math.sin(g.phase)) : f.style === 1 ? 0.7 + 0.6 * Math.max(0, Math.sin(t * 1.3 + g.h * 40)) : 1;
    o.v += (sp * facing * beat * Math.min(1, d * 1.5) - o.v) * Math.min(1, dt * 2.5);
    g.pos.x += (dx / d) * o.v * ahead * dt; g.pos.y += (dy / d) * o.v * dt * 0.8; g.pos.z += (dz / d) * o.v * dt * 0.8;
    if (drift && !o.bye) { // หุบทีลอยขึ้นที แล้วค่อย ๆ จมลง เอียงตัวไปทางที่ลอย
      g.pos.y = Math.min(g.pos.y + (Math.max(0, Math.sin(g.phase)) - 0.318) * 0.11 * H * dt, dims.level - g.h * g.scale - 0.02 * H);
    }
    if (walk) { const y = tank.groundY(g.pos.x, g.pos.z) + g.h * g.scale * 0.97; g.pos.y = Math.max(y - 0.02 * H, g.pos.y + clamp(y - g.pos.y, -0.3 * H * dt, 0.25 * H * dt)); }
    g.go += ((o.bye ? 1 : clamp(o.v / SPEED[WALK], 0, 1)) - g.go) * Math.min(1, dt * 6);
    g.pitch += (drift ? clamp(-dx / d * o.v * 0.5, -0.3, 0.3) - g.pitch : clamp((dy / d) * (o.v / 1.2), -1, 1) * (o.bye > 5 ? 1 : walk ? 0 : 0.42) - g.pitch) * Math.min(1, dt * 3);
    g.phase += dt * PACE[f.style] * (walk ? Math.min(1.8, o.v / SPEED[WALK]) : drift ? 1 + (eat ? 0.6 : 0) : 0.55 + 0.5 * o.v / SPEED[f.style]);
    g.scale = sizeOf(f);
  }

  // ---- เหรียญและอาหาร ----
  const addCoin = (value, from) => {
    const z = clamp(from?.z ?? -rnd(0.06, 0.4) * dims.D, -0.42 * dims.D, -0.05 * dims.D), x = clamp(from?.x ?? rnd(-0.42, 0.42) * dims.W, -0.44 * dims.W, 0.44 * dims.W);
    const c = { value, got: false, rot: rnd(-0.6, 0.6), tilt: -0.35, rest: !from, pos: { x, y: 0, z } };
    c.pos.y = from ? from.y : tank.floorY(x, z) + 0.045 * dims.H; coins.push(c);
  };
  const tag = (cls, html) => { const e = document.createElement('div'); e.className = 'tag ' + cls; e.innerHTML = html; $('tags').append(e); return e; };
  const place = (e, x, y) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  const earn = (c) => {
    c.got = true; s.coins += c.value; learnt('coin'); play('coin', c.value); const p = tank.project(c.pos), e = tag('gain', `+${c.value}`); place(e, p.x - 14, p.y - 30);
    e.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -60px' }], { duration: 900, easing: 'ease-out' }).onfinish = () => e.remove();
  };
  const learnt = (k) => { if (s.tut && !s.tut[k]) { s.tut[k] = 1; save(); } };
  const grow = (id, pct) => { // ให้โปรตีน: หักเหรียญ โตทันที
    if (!R.boost(s, id, pct)) return; const o = act.get(id), p = tank.project(o.g.pos), e = tag('grew', `${icon('up')}โตขึ้น ${pct}%`);
    place(e, clamp(p.x - e.offsetWidth / 2, 6, $('tags').clientWidth - e.offsetWidth - 6), Math.max(40, p.y - 20)); setTimeout(() => e.remove(), 1600);
    if (!calm()) e.animate([{ opacity: 1, translate: '0 0' }, { opacity: 1, translate: '0 -30px', offset: 0.7 }, { opacity: 0, translate: '0 -44px' }], { duration: 1600, easing: 'ease-out' });
    tank.burst(o.g.pos, 26); play('grow'); learnt('protein'); hud(); save();
  };
  const grab = (x, y) => {
    let n = 0;
    for (const c of coins) if (!c.got) {
      const p = tank.project(c.pos);
      if (Math.hypot(p.x - x, p.y - y) > Math.max(34, dims.H * 0.06 * p.s)) continue;
      n++; earn(c);
    }
    if (n) { for (let i = coins.length; i--;) if (coins[i].got) coins.splice(i, 1); hud(); save(); }
    return n;
  };

  // ---- เครื่องให้อาหารและตัวช่วยเก็บเหรียญ ----
  const crew = new Map(), feeder = { g: null, wait: 2 };
  const roam = (h) => { h.to = { x: rnd(-0.4, 0.4) * dims.W, z: -rnd(0.08, 0.42) * dims.D }; h.rest = rnd(2, 6); };
  const gauge = () => Math.min(dims.H, dims.W * 1.15); // จอแนวตั้งตู้แคบ ย่อตัวช่วยตาม
  const hire = (k) => {
    const spec = R.HELPERS[k], g = tank.addMachine(k, k), h = { k, spec, g, coin: null, to: null, rest: 0 }; g.size = spec.size * gauge();
    roam(h); g.pos.set(h.to.x, 0, h.to.z); g.pos.y = tank.groundY(h.to.x, h.to.z) + (spec.swims ? 0.12 * dims.H : 0); crew.set(k, h); return h;
  };
  const mount = () => {
    if (feeder.g) tank.removeMachine('feeder'); feeder.g = null; if (!s.feeder) return;
    const g = (feeder.g = tank.addMachine('feeder', 'feeder' + s.feeder)); g.size = 0.36 * gauge(); g.pos.set(-0.27 * dims.W, dims.level + 0.012 * dims.H, -0.3 * dims.D);
  };
  function work(dt) {
    if (feeder.g) {
      feeder.g.go = Math.max(0, feeder.g.go - dt * 1.5); feeder.g.phase += dt * feeder.g.go * 8;
      const food = s.food, coinsWas = s.coins;
      if (R.runFeeder(s, feeder, dt, pellets.filter((p) => !p.gone && kept(p)).length)) {
        feeder.g.go = 1; pellets.push({ pos: { x: feeder.g.pos.x, y: feeder.g.pos.y - feeder.g.size * [0, 0.6, 0.66, 0.72][s.feeder], z: feeder.g.pos.z }, for: s.fish.reduce((a, b) => (a.full <= b.full ? a : b)).id, age: 0, gone: false, k: Math.random() * 6 }); hud();
      } else if (food !== s.food || coinsWas !== s.coins) hud();
    }
    for (const h of crew.values()) {
      const { g, spec } = h, H = dims.H, can = (c) => !c.got && !c.pull && (c.rest || spec.swims);
      if (!h.coin || h.coin.got || h.coin.pull) { // เลือกเหรียญใกล้สุดที่เพื่อนยังไม่จอง
        h.coin = null; let best = 1e9;
        for (const c of coins) if (can(c) && ![...crew.values()].some((o) => o !== h && o.coin === c)) { const d = Math.hypot(c.pos.x - g.pos.x, c.pos.z - g.pos.z) + (spec.swims ? Math.abs(c.pos.y - g.pos.y) : 0); if (d < best) { best = d; h.coin = c; } }
      }
      const to = h.coin ? h.coin.pos : h.to, dx = to.x - g.pos.x, dz = to.z - g.pos.z, d = Math.hypot(dx, dz), near = spec.reach * H;
      let v = spec.speed * H * (h.coin ? 1 : 0.5);
      if (h.coin ? d < near * 0.7 : d < 0.03 * H) { v = 0; if (!h.coin && (h.rest -= dt) < 0) roam(h); }
      g.go += ((v > 0 ? 1 : 0) - g.go) * Math.min(1, dt * 6); g.phase += dt * (1.2 + g.go * (spec.swims ? 4 : 3 + spec.speed * 45));
      const face = h.k === 'crab' ? clamp(dx * 0.2, -0.3, 0.3) : Math.atan2(-dz, dx), turn = Math.atan2(Math.sin(face - g.yaw), Math.cos(face - g.yaw));
      if (v > 0) g.yaw += turn * Math.min(1, dt * 5);
      if (v > 0) { const k = Math.min(1, (v * dt) / d) * (h.k === 'crab' ? 1 : Math.max(0.1, Math.cos(turn))); g.pos.x = clamp(g.pos.x + dx * k, -0.46 * dims.W, 0.46 * dims.W); g.pos.z = clamp(g.pos.z + dz * k, -0.9 * dims.D, -0.03 * dims.D); }
      const base = tank.groundY(g.pos.x, g.pos.z), y = spec.swims ? (h.coin ? Math.max(base, h.coin.pos.y - g.size * 0.45) : base + (0.16 + 0.03 * Math.sin(t * 1.4)) * H) : base;
      g.pos.y += clamp(y - g.pos.y, -v * dt * 1.4 - dt * H * 0.1, v * dt * 1.4 + dt * H * 0.1); if (!spec.swims) g.pos.y = Math.max(g.pos.y, base - 0.02 * H);
      for (const c of coins) if (can(c) && (spec.reach > 0.2 || c === h.coin) && Math.hypot(c.pos.x - g.pos.x, c.pos.z - g.pos.z) < near && (!spec.swims || Math.abs(c.pos.y - g.pos.y - g.size * 0.45) < near)) { c.pull = g; c.p = 0; }
    }
    let got = 0;
    for (const c of coins) if (c.pull && !c.got) {
      c.p += dt * 2.2; const g = c.pull, k = Math.min(1, dt * 9); c.pos.x += (g.pos.x - c.pos.x) * k; c.pos.z += (g.pos.z + 0.02 - c.pos.z) * k; c.pos.y += (g.pos.y + g.size * 0.5 - c.pos.y) * k;
      if (c.p >= 1) { earn(c); got++; }
    }
    if (got) { for (let i = coins.length; i--;) if (coins[i].got) coins.splice(i, 1); hud(); }
  }

  // ---- ของแต่งพิเศษที่ซื้อจากร้าน ----
  const stand = new Map();
  const stage = (k) => {
    const spec = R.SHOWS[k], at = s.shows[k]; let o = stand.get(k); if (!at?.out) return;
    if (!o) stand.set(k, o = { k, spec, at, g: tank.addMachine('show:' + k, k), p: rnd(0, 6), fizz: 0 });
    const { g } = o; g.size = spec.size * gauge(); if (spec.swims) return cruise(o, 0);
    g.pos.set(at.u * dims.W, 0, -at.w * dims.D); g.pos.y = tank.floorY(g.pos.x, g.pos.z) - 0.02 * g.size; g.yaw = -at.u * 0.7;
  };
  const cruise = (o, dt) => { // เรือดำน้ำแล่นวนรอบตู้
    const a = o.p * 0.16, { g } = o; g.pos.set(Math.sin(a) * 0.33 * dims.W, (0.56 + 0.05 * Math.sin(o.p * 0.5)) * dims.H, (-0.55 + 0.25 * Math.cos(a)) * dims.D);
    const to = Math.cos(a) > 0 ? 0 : Math.PI; g.yaw += (to - g.yaw) * (dt ? Math.min(1, dt * 1.3) : 1); g.pitch = 0.05 * Math.cos(o.p * 0.5);
  };
  const freeSpot = () => { // สุ่มหลายจุด เลือกจุดที่ห่างชิ้นอื่นที่สุด
    const used = [...stand.values()].filter((o) => !o.spec.swims).map((o) => o.at), room = (c) => Math.min(9, ...used.map((o) => Math.hypot(o.u - c.u, (o.w - c.w) * 0.5)));
    return Array.from({ length: 16 }, () => ({ u: rnd(-0.32, 0.32), w: rnd(0.2, 0.7) })).reduce((a, c) => (room(c) > room(a) ? c : a));
  };
  const unstage = (k) => { tank.removeMachine('show:' + k); stand.delete(k); };
  function perform(dt) {
    for (const o of stand.values()) {
      const { g, k } = o, was = o.p % CYCLE; o.p += dt; g.phase = o.p; o.fizz -= dt; const now = o.p % CYCLE, at = (y, x = 0) => ({ x: g.pos.x + x, y: g.pos.y + y * g.size, z: g.pos.z + 0.1 * g.size });
      if (k === 'sub') { cruise(o, dt); if (o.fizz < 0) { o.fizz = 0.22; tank.bubble(at(0.3, -Math.cos(g.yaw) * 0.55 * g.size), 0.08 * g.size); } }
      else if (k === 'clam' || k === 'chest') { if (was < 1.4 && now >= 1.4) { tank.burst(at(0.5), k === 'chest' ? 30 : 16); play('bubbles'); } }
      else if (k === 'volcano' && o.fizz < 0) { const hot = now < 2.6; o.fizz = hot ? 0.035 : 0.3; if (hot) tank.spark(at(0.6), 0.08 * g.size, true); if (!hot || Math.random() < 0.3) tank.bubble(at(0.62), 0.12 * g.size); }
    }
    for (const o of act.values()) {
      const a = o.f.aura; o.g.rain = a === 'rainbow'; if (!a || a === 'rainbow' || (o.fx = (o.fx ?? 0) - dt) > 0) continue;
      const r = 0.5 * o.g.scale * o.g.len; if (a === 'star') { o.fx = 0.09; tank.spark(o.g.pos, r * 1.15); } else { o.fx = 0.09; tank.bubble({ x: o.g.pos.x, y: o.g.pos.y, z: o.g.pos.z + 0.4 * r }, r * 2, 2.8); }
    }
  }
  const hitShow = (x, y) => {
    let best = null;
    for (const o of stand.values()) { const p = tank.project(o.g.pos), h = o.g.size * o.spec.tall * p.s, w = o.g.size * p.s; if (Math.abs(p.x - x) < Math.max(24, w * 0.45) && y < p.y + 10 && y > p.y - h && (!best || o.g.pos.z > best.g.pos.z)) best = o; }
    return best;
  };
  const showCard = (o) => {
    const dlg = openDialog({ label: o.spec.name, html: `${sheetHead(o.spec.name)}<div><div class="fishpic"><img alt="" src="${photo(o.k)}"></div><p style="margin:12px 0">${o.spec.swims ? 'แล่นรอบตู้เอง' : 'ลากในตู้เพื่อย้ายที่ได้'} เก็บแล้วหยิบมาวางใหม่ได้ฟรีที่ร้านค้า</p><div class="row"><button class="btn" data-off>เก็บไว้ก่อน</button></div></div>` });
    dlg.el.querySelector('[data-x]').onclick = () => dlg.close();
    dlg.el.querySelector('[data-off]').onclick = () => { dlg.close(); o.at.out = false; unstage(o.k); save(); };
  };

  // ---- ของแต่งตู้ ----
  const seat = (d) => { const g = props.get(d.id); g.pos.set(d.u * dims.W, 0, -d.w * dims.D); g.pos.y = tank.floorY(g.pos.x, g.pos.z); g.size = DECOR_H[d.size] * dims.H * Math.min(1, dims.W / dims.H / 0.8 + 0.2); g.sway = d.sway; };
  const putDecor = (d, canvas) => { props.set(d.id, tank.addDecor(d.id, canvas)); seat(d); };
  const hitDecor = (x, y) => {
    let best = null;
    for (const d of s.decor) {
      const g = props.get(d.id); if (!g) continue;
      const p = tank.project(g.pos), h = g.size * p.s, w = h / g.asp;
      if (Math.abs(p.x - x) < Math.max(22, w * 0.45) && y < p.y + 12 && y > p.y - h && (!best || d.w < best.w)) best = d;
    }
    return best;
  };
  const hitFish = (x, y) => {
    let best = null;
    for (const o of act.values()) {
      if (o.fall || o.bye) continue;
      const p = tank.project(o.g.pos), a = Math.max(26, 0.5 * o.g.len * o.g.scale * p.s), b = Math.max(26, o.g.h * o.g.scale * p.s);
      const onGem = o.tag && R.ready(o.f) && Math.abs(o.tagAt[0] - x) < 32 && Math.abs(o.tagAt[1] - y) < 32;
      if ((onGem || ((p.x - x) / a) ** 2 + ((p.y - y) / b) ** 2 < 1) && (!best || o.g.pos.z > best.g.pos.z)) best = o;
    }
    return best;
  };
  const decorCard = (d) => {
    const dlg = openDialog({ label: 'ของแต่งตู้', html: `${sheetHead('ของแต่งตู้')}<div><div class="fishpic"><img alt="" src="${imgs.get(d.id)}"></div><p style="margin-top:12px">ลากของในตู้เพื่อย้ายที่ได้</p><div class="row"><button class="btn warn" data-off>เอาออกจากตู้</button></div></div>` });
    dlg.el.querySelector('[data-x]').onclick = () => dlg.close();
    dlg.el.querySelector('[data-off]').onclick = () => { dlg.close(); s.decor.splice(s.decor.indexOf(d), 1); props.delete(d.id); tank.removeDecor(d.id); imgs.delete(d.id); db.del('img:' + d.id).catch(() => {}); save(); };
  };

  // ---- แตะในตู้ ----
  const coach = createCoach({ s, R, act, coins, tank, tag, place, onStop: () => { s.tut = null; save(); } });
  const setFeeding = (on) => { feeding = on; $('btn-feed').setAttribute('aria-pressed', on); hint(); };
  const hint = () => {
    const taught = coach.update();
    const m = feeding ? 'แตะในน้ำเพื่อโรยอาหาร' : taught ? '' : !s.fish.length ? 'กดวาดปลา แล้วปล่อยลงตู้ได้เลย' : s.drawn <= 1 && coins.length ? 'แตะเหรียญเพื่อเก็บ' : '';
    if ($('hint').textContent !== m) $('hint').textContent = m; $('hint').hidden = !m;
  };
  const rescue = () => { if (R.rescue(s)) { toast('เหรียญไม่พอซื้ออาหาร รับอาหารฟรี 5 เม็ด'); hud(); save(); return true; } return false; };
  const sprinkle = (x, y) => {
    if (s.food <= 0 && !rescue()) { setFeeding(false); toast('อาหารหมดแล้ว ซื้อเพิ่มได้ที่ร้านค้า'); return; }
    learnt('feed'); play('plop'); s.food--; const z = -rnd(0.12, 0.35) * dims.D, p = tank.unproject(x, y, z);
    p.x = clamp(p.x, -0.46 * dims.W, 0.46 * dims.W); p.y = clamp(p.y, tank.floorY(p.x, z) + 0.1 * dims.H, dims.level - 0.02 * dims.H);
    const low = s.fish.reduce((a, b) => (a && a.full <= b.full ? a : b), null); // ตัวเดินที่หิวที่สุดได้จองเม็ดนี้ ไม่งั้นปลาจะกินหมดก่อนถึงพื้น
    pellets.push({ pos: p, for: low?.style === WALK && low.full < R.FEED_AT ? low.id : undefined, age: 0, gone: false, k: Math.random() * 6 }); hud(); save();
  };
  const cv = $('tank'); let ptr = null;
  const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => {
    if (ptr || e.button > 0) return;
    const [x, y] = at(e); ptr = { id: e.pointerId, x, y, moved: false, got: grab(x, y) };
    try { cv.setPointerCapture(e.pointerId); } catch {}
    if (ptr.got) return;
    if (feeding) { sprinkle(x, y); ptr.fed = true; return; }
    ptr.fish = hitFish(x, y); if (ptr.fish) return;
    ptr.decor = hitDecor(x, y); const w = hitShow(x, y); if (w && (!ptr.decor || w.at.w < ptr.decor.w)) { ptr.show = w; ptr.decor = null; } // หยิบชิ้นที่อยู่หน้ากว่า
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerId !== ptr?.id) return;
    const [x, y] = at(e); if (Math.hypot(x - ptr.x, y - ptr.y) > 10) ptr.moved = true;
    if (!ptr.moved || ptr.fed) return;
    if (ptr.show?.spec.swims) return;
    if (ptr.decor || ptr.show) { // ลากซ้ายขวา และลากขึ้นเพื่อดันไปด้านหลัง
      const d = ptr.decor ?? ptr.show.at, r = cv.getBoundingClientRect(); ptr.w0 ??= d.w; d.w = clamp(ptr.w0 - ((y - ptr.y) / r.height) * 2.2, 0.08, 0.88);
      d.u = clamp(tank.unproject(x, y, -d.w * dims.D).x / dims.W, -0.45, 0.45); ptr.decor ? seat(d) : stage(ptr.show.k);
    } else grab(x, y);
  });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, (e) => {
    if (e.pointerId !== ptr?.id) return; const p = ptr; ptr = null;
    if ((p.decor || p.show) && p.moved) return save();
    if (n !== 'pointerup' || p.moved || p.got || p.fed) return;
    if (p.fish) { const f = p.fish.f; openFishCard(f, imgs.get(f.id), R, { coins: s.coins, cost: (p) => R.doseCost(s, p), onProtein: (pct) => grow(f.id, pct), onRelease: () => farewell(act.get(f.id)), onTurn: () => turnFish(f) }); }
    else if (p.decor) decorCard(p.decor);
    else if (p.show) showCard(p.show);
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---- กลับทะเล ----
  function farewell(o) {
    if (!o || o.bye) return; o.bye = 0.01; o.fall = 0; o.tag?.remove(); o.tag = tag('bye', 'ลาก่อนนะ'); play('bye');
  }
  function gone(o) {
    const { f } = o, g = R.depart(s, f.id); if (g) { learnt('release'); play('gem'); } dropFish(f.id); hud(); save(); bookMark(f.id).catch(() => {});
    toast(g ? `${f.name} กลับทะเลแล้ว ฝากเพชรไว้ให้ ${g} เม็ด` : `${f.name} กลับทะเลแล้ว รูปยังอยู่ในสมุดปลา`, 4500);
  }

  // ---- ปุ่ม ----
  async function studio(kind, extra) {
    if (busy) return null; busy = true; setFeeding(false);
    try {
      return await openStudio({ kind, draft: await db.get('draft:' + kind).catch(() => null), onDraft: (d) => (d ? db.set('draft:' + kind, d) : db.del('draft:' + kind)).catch(() => {}), ...extra });
    } finally { busy = false; }
  }
  $('btn-fish').onclick = async () => {
    if (R.isFull(s) && s.fish.some(R.ready)) return toast('ตู้เต็มแล้ว ปล่อยปลาที่มีรูปเพชรกลับทะเลก่อน');
    if (R.isFull(s)) return toast(s.tier < R.TIERS.length - 1 ? 'ตู้เต็มแล้ว รอปลากลับทะเล หรือใช้เพชรอัปเกรดตู้' : 'ตู้เต็มแล้ว รอปลากลับทะเลก่อนนะ');
    if (!R.canDraw(s)) return toast(`วาดปลาใหม่ใช้ ${R.FISH_PRICE} เหรียญ ขาดอีก ${R.FISH_PRICE - s.coins} เหรียญ`);
    const r = await studio('fish', { kinds: KINDS, demo, side: await db.get('side').catch(() => 1), onSide: (v) => db.set('side', v).catch(() => {}), evaluate: judge, drawPart, nextTip, rarityNames: R.RARITY.map((x) => x.name), defaultName: (k) => `${k.noun}ตัวที่ ${s.drawn + 1}` });
    if (!r) return;
    const f = R.newFish(uid(), r.name, r.style, r.rarity), img = r.canvas.toDataURL('image/png');
    if (!R.addFish(s, f)) return;
    imgs.set(f.id, img); put(f, r.canvas, true); hud(); hint();
    await db.set('book:' + f.id, { id: f.id, name: f.name, img, rarity: f.rarity, stars: r.stars, style: f.style, state: 'tank', born: Date.now() }).catch(() => {}); save();
  };
  $('btn-decor').onclick = async () => {
    const cap = R.TIERS[s.tier].decor;
    if (s.decor.length >= cap) return toast(`ตู้นี้วางของได้ ${cap} ชิ้น แตะของในตู้เพื่อเอาออกได้`);
    const r = await studio('decor', {}); if (!r) return;
    const d = { id: uid(), u: rnd(-0.3, 0.3), w: rnd(0.25, 0.5), size: r.size, sway: r.sway }, img = r.canvas.toDataURL('image/png');
    s.decor.push(d); imgs.set(d.id, img); putDecor(d, r.canvas); play('splash'); const g = props.get(d.id); tank.burst({ x: g.pos.x, y: g.pos.y + g.size * 0.5, z: g.pos.z }, 24);
    toast('ลากเพื่อย้ายที่ได้'); await db.set('img:' + d.id, img).catch(() => {}); save();
  };
  $('btn-feed').onclick = () => {
    if (!feeding && s.food <= 0 && !rescue()) return toast('อาหารหมดแล้ว ซื้อเพิ่มได้ที่ร้านค้า');
    setFeeding(!feeding);
  };
  $('btn-help').onclick = () => { setFeeding(false); openHow(R, () => { s.tut = {}; save(); }); };
  $('btn-shop').onclick = () => { setFeeding(false); if (R.lesson(s) === 'end') s.tut = null; openShop(s, R, {
    onFood: () => { if (R.buyFood(s)) { play('buy'); hud(); save(); } },
    onFeeder: () => { if (R.buyFeeder(s)) { play('buy'); mount(); feeder.g.go = 1; hud(); save(); toast(`ติดตั้ง${R.FEEDERS[s.feeder].name}แล้ว`); } },
    onHelper: (k) => { if (R.buyHelper(s, k)) { play('buy'); hire(k); hud(); save(); toast(`${R.HELPERS[k].name}มาช่วยเก็บเหรียญแล้ว`); } },
    onProtein: (pct) => { const l = s.fish.filter((f) => !R.ready(f) && !act.get(f.id)?.bye); if (l.length) openPicker(l, imgs, `ให้โปรตีน ${pct}% กับตัวไหน`, (f) => `โตแล้ว ${R.grown(f)}%`, (id) => grow(id, pct)); },
    onShow: (k) => {
      if (s.shows[k]) { s.shows[k].out = true; play('splash'); } else if (R.buyShow(s, k, freeSpot())) play('buy'); else return;
      stage(k); const { g } = stand.get(k); tank.burst({ x: g.pos.x, y: g.pos.y + g.size * 0.4, z: g.pos.z }, 40); hud(); save(); toast(R.SHOWS[k].swims ? `${R.SHOWS[k].name}ออกแล่นแล้ว` : `วาง${R.SHOWS[k].name}แล้ว ลากเพื่อย้ายที่ได้`);
    },
    onAura: (k) => { const l = s.fish.filter((f) => f.aura !== k && !act.get(f.id)?.bye); if (!l.length) return toast(`ปลาทุกตัวมี${R.AURAS[k].name}แล้ว`); openPicker(l, imgs, `ใส่${R.AURAS[k].name}ให้ตัวไหน`, (f) => (f.aura ? `เปลี่ยนแทน${R.AURAS[f.aura].name}` : 'ยังไม่มีเอฟเฟกต์'), (id) => { if (R.buyAura(s, id, k)) { play('buy'); tank.burst(act.get(id).g.pos, 26); hud(); save(); toast(`ใส่${R.AURAS[k].name}แล้ว`); } }); },
    photo,
    onUpgrade: () => { if (!R.upgrade(s)) return; play('fanfare'); tank.build(s.tier, R.TIERS[s.tier].size); relayout(); hud(); save(); toast(`ได้${R.TIERS[s.tier].name}แล้ว เลี้ยงปลาได้ ${R.TIERS[s.tier].fish} ตัว`, 4000); },
  }); };
  $('btn-book').onclick = async () => { setFeeding(false); openBook((await db.all('book:').catch(() => [])) ?? [], R); };

  const pics = new Map(), photo = (k) => { if (!pics.has(k)) pics.set(k, tank.photo(k)); return pics.get(k); };
  function relayout() {
    for (const [k, h] of [...crew]) { tank.removeMachine(k); crew.delete(h.k); hire(k); } mount(); [...stand.keys()].forEach(stage);
    for (const d of s.decor) if (props.has(d.id)) seat(d);
    for (const o of act.values()) { spot(o); o.g.pos.set(o.goal.x, o.goal.y, o.goal.z); spot(o); o.fall = 0; }
    const v = coins.splice(0).map((c) => c.value); v.forEach((x) => addCoin(x)); pellets.length = 0;
  }

  // ---- โหลดของเดิม ----
  if (s.cut !== 2) { // เซฟก่อนหน้านี้ตัดภาพแบบมีขอบขาว ทำใหม่ครั้งเดียว
    const redo = async (url) => recut(await loadCanvas(url)).toDataURL('image/png');
    try {
      for (const b of (await db.all('book:')) ?? []) await db.set('book:' + b.id, { ...b, img: await redo(b.img), cut: 2 });
      for (const d of s.decor) { const im = await db.get('img:' + d.id); if (im) await db.set('img:' + d.id, await redo(im)); }
    } catch {}
    s.cut = 2; await db.set('state', s).catch(() => {});
  }
  for (const f of [...s.fish]) {
    const b = await db.get('book:' + f.id).catch(() => null);
    if (!b) { s.fish.splice(s.fish.indexOf(f), 1); continue; }
    imgs.set(f.id, b.img); put(f, await loadCanvas(b.img));
  }
  for (const d of [...s.decor]) {
    const im = await db.get('img:' + d.id).catch(() => null);
    if (!im) { s.decor.splice(s.decor.indexOf(d), 1); continue; }
    imgs.set(d.id, im); putDecor(d, await loadCanvas(im));
  }
  s.loose.forEach((v) => addCoin(v));
  s.helpers.forEach(hire); mount(); Object.keys(s.shows).forEach(stage);
  navigator.storage?.persist?.().catch(() => {});
  if (!persistent) toast('เบราว์เซอร์นี้เซฟเกมไม่ได้ ปลาจะหายเมื่อปิดหน้าเว็บ', 5000);

  // ---- วนเวลา ----
  function step(dt) {
    t += dt;
    for (const o of [...act.values()]) {
      if (!o.bye) {
        const e = R.tick(o.f, dt, coins.length < R.MAX_COINS && !o.fall);
        if (e.coin) addCoin(e.coin, o.g.pos);
      }
      steer(o, dt);
      if (o.bye > 5 && (o.g.pos.y > dims.H * 1.1 || o.bye > 11)) { gone(o); continue; }
      const say = o.bye ? 'bye' : R.ready(o.f) ? 'ready' : o.f.full < R.HUNGRY ? 'hungry' : ''; // ป้ายเหนือตัว เพชรสำคัญกว่าหิว
      if (!o.bye && say !== (o.say ?? '')) { o.tag?.remove(); o.tag = !say ? null : say === 'ready' ? tag('ready', icon('gem')) : tag('hungry', `${icon('food')}หิวแล้ว`); if (say === 'ready') tank.burst(o.g.pos, 20); if (say) play(say); }
      o.say = say;
      if (o.tag) { const p = tank.project(o.g.pos); const w = o.tag.offsetWidth; const x = clamp(p.x - w / 2, 6, $('tags').clientWidth - w - 6), y = Math.max(coach.bottom(), p.y - o.g.h * o.g.scale * p.s - (say === 'ready' ? 40 : 50)); place(o.tag, x, y); o.tagAt = [x + w / 2, y + 26]; }
    }
    work(dt); perform(dt);
    for (const c of coins) if (c.pull) continue; else if (c.rest) c.rot += (Math.round(c.rot / Math.PI) * Math.PI - c.rot) * Math.min(1, dt * 2.5) * (Math.abs(Math.sin(c.rot)) > 0.5 ? 1 : 0); else {
      const y = tank.floorY(c.pos.x, c.pos.z) + 0.045 * dims.H; c.pos.y -= dt * dims.H * 0.16; c.pos.x = clamp(c.pos.x + Math.sin(t * 3 + c.rot * 9) * dt * 0.12, -0.45 * dims.W, 0.45 * dims.W);
      if (c.pos.y <= y) { c.pos.y = y; c.rest = true; } else c.rot += dt * 2.2;
    }
    for (const p of pellets) {
      p.age += dt; const y = tank.floorY(p.pos.x, p.pos.z) + 0.01 * dims.H;
      if (p.pos.y > y) { p.pos.y -= dt * dims.H * 0.055; p.pos.x += Math.sin(t * 2 + p.k) * dt * 0.05; } else p.pos.y = y;
      if (p.age > 60) p.gone = true;
    }
    for (let i = pellets.length; i--;) if (pellets[i].gone) pellets.splice(i, 1);
  }
  const paint = (dt) => { tank.setCoins(coins); tank.setPellets(pellets); tank.frame(t, dt); };
  let last = performance.now(), auto = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (document.querySelector('dialog[open]') || document.body.classList.contains('at-home')) return; // เปิดหน้าต่างหรืออยู่หน้าแรก เวลาในตู้หยุดรอ
    step(dt); paint(dt); hint();
    if ((auto += dt) > 5) { auto = 0; save(); }
  }
  new ResizeObserver(() => { const w = dims.W, h = dims.H; tank.resize(); if (w !== dims.W || h !== dims.H) relayout(); }).observe($('stage'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  addEventListener('pagehide', save);
  hud(); hint(); paint(0); $('loading').classList.add('done');
  if (new URLSearchParams(location.search).has('test') && location.hostname === 'localhost') window.__t = { hint, stand, stage, crew, feeder, hire, mount, s, act, coins, pellets, props, tank, step, paint, hud, save, dims };
  else requestAnimationFrame(loop);
  return { save };
}
