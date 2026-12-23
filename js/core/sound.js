// เสียงทั้งเกม สร้างสดด้วย Web Audio ไม่มีไฟล์เสียง ทุกโหมดใช้ร่วมกัน
// เบราว์เซอร์ให้มีเสียงได้หลังผู้เล่นแตะจอครั้งแรกเท่านั้น จึงเริ่มทำงานตอนนั้น
import { store } from './store.js';
import { icon, openDialog, sheetHead } from './ui.js';

const db = store('kingdom'), on = { music: true, fx: true };
let ac = null, bus = null, noise = null, scene = false;

const note = (n) => 440 * 2 ** ((n - 69) / 12); // เลขโน้ต MIDI
const rnd = (a, b) => a + Math.random() * (b - a);

function noiseBuffer(c) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }

/** ชุดเครื่องดนตรีบน context c ต่อออกที่ out (แยกไว้เพื่อให้ทดสอบกับ OfflineAudioContext ได้) */
export function kit(c, out, hiss = noiseBuffer(c)) {
  const env = (t, a, d, v) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g; };
  const tone = (t, f0, f1, d, v, type = 'sine', a = 0.005) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + d); o.connect(env(t, a, d, v)); o.start(t); o.stop(t + a + d + 0.05); };
  const bell = (t, n, v = 0.12, d = 0.9) => { const f = note(n); tone(t, f, f, d, v); tone(t, f * 2.76, f * 2.76, d * 0.4, v * 0.28); tone(t, f * 5.4, f * 5.4, d * 0.16, v * 0.12); };
  const wash = (t, f0, f1, d, v, q = 1, a = 0.01) => { const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = hiss; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); s.connect(f); f.connect(env(t, a, d, v)); s.start(t, rnd(0, 1.5)); s.stop(t + a + d + 0.05); };
  const drip = (t, v = 0.06) => { const f = rnd(320, 620); tone(t, f, f * rnd(1.8, 2.6), rnd(0.05, 0.1), v); };
  const run = (t, notes, gap, v, d) => notes.forEach((n, i) => bell(t + i * gap, n, v, d));
  return {
    bell, drip,
    fx: {
      tap: (t) => tone(t, 520, 700, 0.05, 0.09),
      coin: (t, value = 2) => { const n = 83 + Math.min(5, Math.log2(value + 1)); tone(t, note(n), note(n), 0.06, 0.09, 'triangle'); tone(t + 0.06, note(n + 5), note(n + 5), 0.24, 0.1, 'triangle'); },
      plop: (t) => tone(t, 300, 820, 0.08, 0.14),
      eat: (t) => { for (const x of [0, 0.1]) { wash(t + x, 1500, 700, 0.045, 0.3, 2.5, 0.003); tone(t + x, 260, 170, 0.05, 0.12, 'triangle'); } },
      splash: (t) => { wash(t, 1700, 380, 0.5, 0.42, 0.7); tone(t, 210, 90, 0.18, 0.2); for (let i = 0; i < 6; i++) drip(t + 0.15 + i * rnd(0.05, 0.09), 0.08); },
      bubbles: (t) => { for (let i = 0; i < 7; i++) drip(t + i * rnd(0.04, 0.08), 0.06); },
      grow: (t) => { tone(t, 220, 880, 0.45, 0.08, 'triangle', 0.03); run(t + 0.08, [72, 76, 79, 84], 0.09, 0.09, 0.5); },
      hungry: (t) => { tone(t, 330, 300, 0.14, 0.09, 'triangle', 0.02); tone(t + 0.2, 262, 220, 0.24, 0.09, 'triangle', 0.02); },
      ready: (t) => run(t, [79, 84, 88, 91], 0.1, 0.1, 0.9),
      bye: (t) => { tone(t, 700, 1050, 0.3, 0.05, 'sine', 0.12); tone(t + 0.45, 1050, 520, 0.7, 0.05, 'sine', 0.1); },
      gem: (t) => { run(t, [76, 79, 84, 88, 91, 96], 0.075, 0.1, 1.1); wash(t + 0.1, 5000, 9000, 0.8, 0.04, 2, 0.2); },
      buy: (t) => { wash(t, 3800, 5200, 0.07, 0.12, 3); bell(t + 0.05, 88, 0.09, 0.3); bell(t + 0.15, 93, 0.1, 0.6); },
      fanfare: (t) => { run(t, [67, 72, 76, 79], 0.12, 0.1, 0.6); for (const n of [72, 76, 79, 84]) bell(t + 0.52, n, 0.075, 1.5); },
      rare: (t, r = 0) => run(t, [72, 76, 79, 84, 88, 91, 96].slice(0, 3 + r), 0.1, 0.1, 0.8),
      step: (t) => run(t, [79, 86], 0.1, 0.09, 0.5),
    },
  };
}

/** เพลงกล่องดนตรี: คอร์ดวนสี่ห้อง ทำนองสุ่มจากโน้ตที่เข้ากัน จึงไม่ซ้ำเดิม คืนเวลาของห้องถัดไป */
const CHORDS = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]], SCALE = [67, 69, 72, 74, 76, 79, 81, 84];
let walk = 3;
export function bar(c, out, t, i) {
  const beat = 60 / 72, k = kit(c, out, noise ??= noiseBuffer(c)), len = beat * 4;
  for (const n of CHORDS[i % 4]) {
    const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = note(n); o.detune.value = rnd(-4, 4);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 1.1); g.gain.setValueAtTime(0.035, t + len - 0.6); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.7); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.8);
  }
  for (let e = 0; e < 8; e++) if (e === 0 || Math.random() < (e % 2 ? 0.28 : 0.6)) { walk = Math.max(0, Math.min(7, walk + Math.round(rnd(-2.4, 2.4)))); k.bell(t + e * beat * 0.5 + rnd(0, 0.012), SCALE[walk], rnd(0.05, 0.085), 1.5); }
  return t + len;
}

let k = null, nextBar = 0, bars = 0, nextDrip = 0;
function wake() {
  if (!on.music && !on.fx) return;
  if (!ac) {
    const C = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!C) return;
    ac = new C(); noise = noiseBuffer(ac);
    const limit = ac.createDynamicsCompressor(); limit.threshold.value = -12; limit.ratio.value = 8; limit.connect(ac.destination);
    const line = (v) => { const g = ac.createGain(); g.gain.value = v; g.connect(limit); return g; };
    bus = { fx: line(0), music: line(0), water: line(0) };
    const echo = ac.createDelay(1), back = ac.createGain(); echo.delayTime.value = 0.417; back.gain.value = 0.3; bus.music.connect(echo); echo.connect(back); back.connect(echo); back.connect(limit);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 320; s.connect(f); f.connect(bus.water); s.start(); // เสียงน้ำในตู้
    k = kit(ac, bus.fx, noise); mix(); setInterval(tick, 200);
  }
  if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
}
function mix() {
  if (!ac) return; const set = (g, v) => g.gain.setTargetAtTime(v, ac.currentTime, 0.12);
  set(bus.fx, on.fx ? 2 : 0); set(bus.music, on.music ? 1 : 0); set(bus.water, on.fx && scene ? 0.07 : 0);
}
function tick() {
  if (ac.state !== 'running') return; const t = ac.currentTime;
  if (on.music) { if (nextBar < t) nextBar = t + 0.15; if (nextBar < t + 0.7) nextBar = bar(ac, bus.music, nextBar, bars++); }
  if (on.fx && scene && t > nextDrip) { nextDrip = t + rnd(1.5, 5); for (let i = 0; i < 1 + rnd(0, 3); i++) k.drip(t + i * 0.09, 0.022); }
}

const GAP = { coin: 0.07, tap: 0.03, eat: 0.12, hungry: 4, bubbles: 0.5, ready: 0.5 }, last = {};
/** เล่นเสียงตามชื่อใน fx ปลอดภัยแม้ยังไม่มีเสียง */
export function play(name, arg) {
  if (!ac || !on.fx || ac.state !== 'running') return; const t = ac.currentTime;
  if (t - (last[name] ?? -9) < (GAP[name] ?? 0.05)) return;
  last[name] = t; k.fx[name](t + 0.005, arg);
}
/** เข้าออกฉากใต้น้ำ เปิดหรือปิดเสียงน้ำ */
export function underwater(v) { scene = v; mix(); }

const paint = () => document.querySelectorAll('[data-sound] use').forEach((u) => u.setAttribute('href', on.music || on.fx ? '#i-sound' : '#i-mute'));
function settings() {
  const row = (key, name) => `<button class="btn switch" data-key="${key}" role="switch" aria-checked="${on[key]}">${name}<i></i><b></b></button>`;
  const d = openDialog({ label: 'เสียง', html: `${sheetHead('เสียง')}<div class="switches">${row('music', 'เพลง')}${row('fx', 'เสียงในเกม')}</div>` });
  const say = () => d.el.querySelectorAll('.switch').forEach((b) => { b.setAttribute('aria-checked', on[b.dataset.key]); b.querySelector('b').textContent = on[b.dataset.key] ? 'เปิด' : 'ปิด'; });
  say();
  d.el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; if ('x' in b.dataset) return d.close();
    on[b.dataset.key] = !on[b.dataset.key]; wake(); mix(); say(); paint(); db.set('sound', { ...on }).catch(() => {});
  });
}

export async function initSound() {
  Object.assign(on, await db.get('sound').catch(() => null)); paint();
  for (const n of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, wake, { capture: true, passive: true });
  document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (!b) return; play('tap'); if ('sound' in b.dataset) settings(); });
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else wake(); });
}
export const soundState = () => ({ on: { ...on }, state: ac?.state ?? 'none', scene, bars, last: { ...last } }); // ให้ชุดทดสอบดู
