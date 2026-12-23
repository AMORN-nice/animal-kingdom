// หน้าต่างของโหมดตู้ปลา: ร้านค้า สมุดปลา และการ์ดปลา
import { openDialog, sheetHead, icon, esc } from '../../core/ui.js';

const rar = (R, r) => `<span class="rar r${r}">${R.RARITY[r].name}</span>`;

export function openShop(state, R, { onFood, onUpgrade, onFeeder, onHelper, photo }) {
  const d = openDialog({ label: 'ร้านค้า' });
  const draw = () => {
    const { PACK, TIERS } = R, now = TIERS[state.tier], next = TIERS[state.tier + 1];
    const gear = (pic, h, about, price, attr, own) => { const lack = price - state.coins; return `<section class="ware"><img class="pic" alt="" src="${photo(pic)}"><div><h3>${h}</h3><p>${about}</p>${!own && lack > 0 ? `<p class="why">ขาดอีก ${lack} เหรียญ</p>` : ''}</div>${own ? '<b class="own">มีแล้ว</b>' : `<button class="btn go" ${attr} ${lack > 0 ? 'disabled' : ''} aria-label="ซื้อ${h} ${price} เหรียญ">${icon('coin')}${price}</button>`}</section>`; };
    const fd = R.FEEDERS[state.feeder], fn = R.FEEDERS[state.feeder + 1];
    const lackC = PACK.price - state.coins, lackG = next ? next.gems - state.gems : 0;
    const note = d.el.querySelector('#toast');
    d.el.innerHTML = `${sheetHead('ร้านค้า', `<div class="purse"><span>${icon('coin')}${state.coins}</span><span>${icon('gem')}${state.gems}</span></div>`)}<div>
      <section class="ware">${icon('food')}<div><h3>อาหารปลา ${PACK.amount} เม็ด</h3><p>ตอนนี้มี ${state.food} เม็ด</p>${lackC > 0 ? `<p class="why">ขาดอีก ${lackC} เหรียญ</p>` : ''}</div>
        <button class="btn go" data-food ${lackC > 0 ? 'disabled' : ''} aria-label="ซื้ออาหาร ${PACK.price} เหรียญ">${icon('coin')}${PACK.price}</button></section>
      <section class="ware">${icon('shop')}${next ? `<div><h3>${next.name}</h3><p>เลี้ยงปลาได้ ${next.fish} ตัว วางของได้ ${next.decor} ชิ้น (ตอนนี้ ${now.fish} ตัว ${now.decor} ชิ้น)</p>${lackG > 0 ? `<p class="why">ขาดอีก ${lackG} เพชร ปลาจะฝากเพชรไว้ตอนกลับทะเล</p>` : ''}</div>
        <button class="btn go" data-up ${lackG > 0 ? 'disabled' : ''} aria-label="อัปเกรดเป็น${next.name} ${next.gems} เพชร">${icon('gem')}${next.gems}</button>`
      : `<div><h3>${now.name}</h3><p>เป็นตู้ใหญ่ที่สุดแล้ว เลี้ยงปลาได้ ${now.fish} ตัว</p></div>`}</section>
      <h3 class="shelf">เครื่องให้อาหาร</h3>
      ${fd ? gear('feeder' + state.feeder, fd.name, fd.about, 0, '', true) : ''}${fn ? gear('feeder' + (state.feeder + 1), fn.name, fn.about, fn.price, 'data-feeder', false) : ''}
      <p class="why note">เครื่องใช้อาหารในกระปุกของเรา</p>
      <h3 class="shelf">ตัวช่วยเก็บเหรียญ</h3>
      ${Object.entries(R.HELPERS).map(([k, h]) => gear(k, h.name, h.about, h.price, `data-helper="${k}"`, state.helpers.includes(k))).join('')}</div>`;
    if (note) d.el.append(note); // ข้อความแจ้งยังอยู่หลังวาดใหม่
  };
  draw();
  d.el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('x' in b.dataset) d.close();
    else if ('food' in b.dataset) { onFood(); draw(); d.el.querySelector('[data-food]:not(:disabled),[data-x]').focus(); }
    else if ('feeder' in b.dataset || b.dataset.helper) { const y = d.el.scrollTop; b.dataset.helper ? onHelper(b.dataset.helper) : onFeeder(); draw(); d.el.scrollTop = y; d.el.querySelector('[data-x]').focus({ preventScroll: true }); }
    else if ('up' in b.dataset) { d.close(); onUpgrade(); }
  });
  return d;
}

export function openBook(entries, R) {
  const list = [...entries].sort((a, b) => b.born - a.born), sea = list.filter((e) => e.state === 'sea').length;
  const day = (t) => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
  const d = openDialog({ cls: 'sheet wide', label: 'สมุดปลา', html: `${sheetHead('สมุดปลา')}<div>${list.length ? `<p style="margin-bottom:12px">วาดมาแล้ว ${list.length} ตัว กลับทะเลไปแล้ว ${sea} ตัว</p><div class="grid">${list.map((e) => `<article class="leaf ${e.state === 'sea' ? 'sea' : ''}"><div class="pic"><img alt="" src="${esc(e.img)}"></div><b>${esc(e.name)}</b>${rar(R, e.rarity)}<small>${e.state === 'sea' ? 'กลับทะเลแล้ว' : 'อยู่ในตู้'}<br>วาดเมื่อ ${day(e.born)}</small></article>`).join('')}</div>`
    : `<div class="none">${icon('fish')}<b>ยังไม่มีปลาในสมุด</b><p>วาดปลาตัวแรก แล้วรูปจะมาอยู่ที่นี่</p></div>`}</div>` });
  d.el.querySelector('[data-x]').onclick = () => d.close();
  return d;
}

export function openFishCard(f, img, R, { onRelease, onTurn }) {
  const st = R.stage(f.age), full = Math.round(f.full), left = Math.max(1, Math.ceil(R.LIFE.sea - f.age)), low = f.full < R.HUNGRY;
  const d = openDialog({ label: f.name, html: `${sheetHead(f.name)}<div><div class="fishpic"><img alt="" src="${esc(img)}"></div>
    <dl class="facts"><dt>ความแรร์</dt><dd>${rar(R, f.rarity)}</dd>
      <dt>อายุ</dt><dd>${Math.floor(f.age)} วัน (${R.STAGE_NAME[st]})</dd>
      <dt>ความอิ่ม</dt><dd><span class="bar ${low ? 'low' : ''}"><i style="width:${full}%"></i></span>${low ? 'หิวแล้ว' : `${full}%`}</dd>
      <dt>ให้เหรียญ</dt><dd>${icon('coin')}${low ? 'หยุดพัก รออาหาร' : `ครั้งละ ${R.coinValue(f)}`}</dd>
      <dt>กลับทะเล</dt><dd>อีก ${left} วัน ฝากเพชรไว้ ${icon('gem')}${R.RARITY[f.rarity].gems}</dd></dl>
    <div class="row" data-foot></div></div>` });
  const foot = d.el.querySelector('[data-foot]');
  const idle = () => { foot.innerHTML = `${f.style === 6 ? '' : `<button class="btn" data-turn>${icon('mirror')}สลับหัวกับหาง</button>`}<button class="btn" data-ask>ปล่อยกลับทะเลเลย</button>`; };
  idle();
  d.el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('x' in b.dataset) d.close();
    else if ('turn' in b.dataset) { d.close(); onTurn(); }
    else if ('ask' in b.dataset) { foot.innerHTML = `<p style="flex:1 1 100%"><b>ปล่อย ${esc(f.name)} ตอนนี้จะไม่ได้เพชร</b> รูปยังอยู่ในสมุดปลา</p><button class="btn" data-no>เลี้ยงต่อ</button><button class="btn warn" data-yes>ปล่อยเลย</button>`; foot.querySelector('[data-no]').focus(); foot.scrollIntoView({ block: 'nearest' }); }
    else if ('no' in b.dataset) idle();
    else if ('yes' in b.dataset) { d.close(); onRelease(); }
  });
  return d;
}
