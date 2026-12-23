// สอนเล่นทีละขั้นในตู้: ป้ายบอกว่าต้องทำอะไร พร้อมชี้ปุ่ม เหรียญ หรือปลาที่ต้องแตะ
import { $ } from '../../core/ui.js';
import { play } from '../../core/sound.js';

const ICON = { draw: 'fish', feed: 'food', coin: 'coin', protein: 'protein', grow: 'clock', release: 'gem', end: 'gem' };
const ARROW = '<svg aria-hidden="true" viewBox="0 0 48 48"><path d="M17 5h14v18h11L24 44 6 23h11z" fill="currentColor" stroke="#23323a" stroke-width="3" stroke-linejoin="round"/></svg>';

export function createCoach({ s, R, act, coins, tank, tag, place, onStop }) {
  const box = $('coach'), text = box.querySelector('p'), step = box.querySelector('small'), use = box.querySelector('use');
  let was, arrow = null, lit = null, low = 6; // low = ขอบล่างของป้ายสอน ป้ายบนตัวปลาจะได้ไม่ถูกบัง
  box.querySelector('button').onclick = onStop;

  const light = (id) => { if (lit === id) return; if (lit) $(lit).classList.remove('point'); if (id) $(id).classList.add('point'); lit = id; };
  const aim = (at, up) => {
    if (!at) { arrow?.remove(); arrow = null; return; }
    arrow ??= tag('here', ARROW); const p = tank.project(at); place(arrow, p.x - 22, Math.max(low, p.y - up * p.s - 50));
  };
  const best = (list) => list.reduce((a, b) => (a && a.f.age >= b.f.age ? a : b), null); // ชี้ตัวที่โตที่สุด

  /** เรียกทุกเฟรม คืน true ถ้ากำลังสอนอยู่ */
  function update() {
    const here = [...act.values()].filter((o) => !o.bye), k = [...act.values()].some((o) => o.bye) ? null : R.lesson(s);
    let say = '', btn = null, at = null, up = 0;
    const onCoin = () => { const c = coins.find((x) => !x.got && !x.pull); if (c) { at = c.pos; up = 0.05 * tank.dims.H; } return c; };
    const onFish = () => { const o = best(here.filter((x) => !x.fall)); if (o) { at = o.g.pos; up = o.g.h * o.g.scale; } };
    if (k === 'draw') { say = 'กดปุ่มวาดปลา แล้ววาดตัวแรกของเรา'; btn = 'btn-fish'; }
    else if (k === 'feed') { say = 'กดปุ่มให้อาหาร แล้วแตะในน้ำ'; if ($('btn-feed').getAttribute('aria-pressed') !== 'true') btn = 'btn-feed'; }
    else if (k === 'coin') say = onCoin() ? 'แตะเหรียญเพื่อเก็บ' : 'รอสักครู่ ปลากำลังจะให้เหรียญ';
    else if (k === 'protein') {
      const price = R.doseCost(s, R.PROTEIN[0]);
      if (s.coins < price) { say = `เลี้ยงปลาและเก็บเหรียญให้ครบ ${price} ไว้ซื้อโปรตีนเร่งโต`; onCoin(); } else { say = price ? 'แตะตัวปลา แล้วเลือกโปรตีนเร่งโต' : 'แตะตัวปลา แล้วรับโปรตีน 10% ขวดแรกฟรี'; onFish(); }
    } else if (k === 'grow') say = `เลี้ยงจนมีรูปเพชรขึ้นบนตัว ตอนนี้โตแล้ว ${Math.max(0, ...s.fish.map(R.grown))}%`;
    else if (k === 'release') say = 'ปลาพร้อมแล้ว แตะตัวที่มีรูปเพชร แล้วกดปล่อย';
    else if (k === 'end') { say = `ได้เพชรแล้ว สะสมครบ ${R.TIERS[s.tier + 1]?.gems ?? 0} เม็ด อัปเกรดตู้ได้ที่ร้านค้า`; if (s.tier + 1 >= R.TIERS.length) say = 'ได้เพชรแล้ว เก่งมาก'; btn = 'btn-shop'; }
    if (say) { if (was && was !== k) play('step'); was = k; }
    light(btn); aim(at, up);
    box.hidden = !say; document.body.classList.toggle('coached', !!say);
    if (say && text.textContent !== say) {
      text.textContent = say; use.setAttribute('href', `#i-${ICON[k]}`);
      step.textContent = k === 'end' ? 'สอนเล่นจบแล้ว' : `สอนเล่น ${R.LESSONS.indexOf(k) + 1} จาก ${R.LESSONS.length}`;
    }
    low = say ? box.offsetTop + box.offsetHeight + 6 : 6;
    return !!say;
  }
  return { update, bottom: () => low };
}
