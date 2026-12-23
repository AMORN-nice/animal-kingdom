// หน้าต่างของโหมดตู้ปลา: ร้านค้า สมุดปลา และการ์ดปลา
import { openDialog, sheetHead, icon, esc } from '../../core/ui.js';

const rar = (R, r) => `<span class="rar r${r}">${R.RARITY[r].name}</span>`;

export function openShop(state, R, { onFood, onUpgrade, onFeeder, onHelper, onProtein, onShow, onAura, photo }) {
  const d = openDialog({ label: 'ร้านค้า' });
  const draw = () => {
    const { PACK, TIERS } = R, now = TIERS[state.tier], next = TIERS[state.tier + 1];
    const gear = (pic, h, about, price, attr, own) => { const lack = price - state.coins; return `<section class="ware"><img class="pic" alt="" src="${photo(pic)}"><div><h3>${h}</h3><p>${about}</p>${!own && lack > 0 ? `<p class="why">ขาดอีก ${lack} เหรียญ</p>` : ''}</div>${own ? '<b class="own">มีแล้ว</b>' : `<button class="btn go" ${attr} ${lack > 0 ? 'disabled' : ''} aria-label="ซื้อ${h} ${price} เหรียญ">${icon('coin')}${price}</button>`}</section>`; };
    const fd = R.FEEDERS[state.feeder], fn = R.FEEDERS[state.feeder + 1];
    const lackC = PACK.price - state.coins, lackG = next ? next.gems - state.gems : 0;
    const note = d.el.querySelector('#toast'), young = state.fish.some((f) => !R.ready(f));
    d.el.innerHTML = `${sheetHead('ร้านค้า', `<div class="purse"><span>${icon('coin')}${state.coins}</span><span>${icon('gem')}${state.gems}</span></div>`)}<div>
      <section class="ware">${icon('food')}<div><h3>อาหารปลา ${PACK.amount} เม็ด</h3><p>ตอนนี้มี ${state.food} เม็ด</p>${lackC > 0 ? `<p class="why">ขาดอีก ${lackC} เหรียญ</p>` : ''}</div>
        <button class="btn go" data-food ${lackC > 0 ? 'disabled' : ''} aria-label="ซื้ออาหาร ${PACK.price} เหรียญ">${icon('coin')}${PACK.price}</button></section>
      <h3 class="shelf">โปรตีนเร่งโต</h3>
      ${R.PROTEIN.map((p) => { const { pct } = p, price = R.doseCost(state, p), lack = price - state.coins; return `<section class="ware">${icon('protein')}<div><h3>โปรตีน ${pct}%</h3><p>ปลาโตขึ้นทันที ${pct}% ของทั้งชีวิต</p>${young ? '' : '<p class="why">ยังไม่มีปลาที่กำลังโตในตู้</p>'}${lack > 0 ? `<p class="why">ขาดอีก ${lack} เหรียญ</p>` : ''}</div><button class="btn go" data-protein="${pct}" ${lack > 0 || !young ? 'disabled' : ''} aria-label="${price ? `ซื้อโปรตีน ${pct}% ${price} เหรียญ` : `รับโปรตีน ${pct}% ฟรีครั้งแรก`}">${price ? icon('coin') + price : 'ฟรี'}</button></section>`; }).join('')}
      <h3 class="shelf">ตู้ปลา</h3>
      <section class="ware">${icon('shop')}${next ? `<div><h3>${next.name}</h3><p>เลี้ยงปลาได้ ${next.fish} ตัว วางของได้ ${next.decor} ชิ้น (ตอนนี้ ${now.fish} ตัว ${now.decor} ชิ้น)</p>${lackG > 0 ? `<p class="why">ขาดอีก ${lackG} เพชร ปล่อยปลาที่มีรูปเพชรกลับทะเลเพื่อรับเพชร</p>` : ''}</div>
        <button class="btn go" data-up ${lackG > 0 ? 'disabled' : ''} aria-label="อัปเกรดเป็น${next.name} ${next.gems} เพชร">${icon('gem')}${next.gems}</button>`
      : `<div><h3>${now.name}</h3><p>เป็นตู้ใหญ่ที่สุดแล้ว เลี้ยงปลาได้ ${now.fish} ตัว</p></div>`}</section>
      <h3 class="shelf">เครื่องให้อาหาร</h3>
      ${fd ? gear('feeder' + state.feeder, fd.name, fd.about, 0, '', true) : ''}${fn ? gear('feeder' + (state.feeder + 1), fn.name, fn.about, fn.price, 'data-feeder', false) : ''}
      <p class="why note">เครื่องใช้อาหารในกระปุกของเรา</p>
      <h3 class="shelf">ตัวช่วยเก็บเหรียญ</h3>
      ${Object.entries(R.HELPERS).map(([k, h]) => gear(k, h.name, h.about, h.price, `data-helper="${k}"`, state.helpers.includes(k))).join('')}
      <h3 class="shelf">ของแต่งพิเศษ</h3>
      ${Object.entries(R.SHOWS).map(([k, h]) => { const o = state.shows[k]; return o && !o.out ? `<section class="ware"><img class="pic" alt="" src="${photo(k)}"><div><h3>${h.name}</h3><p>เก็บไว้อยู่</p></div><button class="btn" data-show="${k}" aria-label="วาง${h.name}ในตู้">วางในตู้</button></section>` : gear(k, h.name, h.about, h.price, `data-show="${k}"`, !!o); }).join('')}
      <h3 class="shelf">เอฟเฟกต์ปลา</h3>
      ${Object.entries(R.AURAS).map(([k, a]) => { const lack = a.price - state.coins, none = !state.fish.length; return `<section class="ware"><span class="pic fx ${k}">${icon('fish')}</span><div><h3>${a.name}</h3><p>${a.about} ติดตัวจนปลากลับทะเล</p>${none ? '<p class="why">ยังไม่มีปลาในตู้</p>' : lack > 0 ? `<p class="why">ขาดอีก ${lack} เหรียญ</p>` : ''}</div><button class="btn go" data-aura="${k}" ${none || lack > 0 ? 'disabled' : ''} aria-label="ซื้อ${a.name} ${a.price} เหรียญ">${icon('coin')}${a.price}</button></section>`; }).join('')}</div>`;
    if (note) d.el.append(note); // ข้อความแจ้งยังอยู่หลังวาดใหม่
  };
  draw();
  d.el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('x' in b.dataset) d.close();
    else if ('food' in b.dataset) { onFood(); draw(); d.el.querySelector('[data-food]:not(:disabled),[data-x]').focus(); }
    else if ('feeder' in b.dataset || b.dataset.helper) { const y = d.el.scrollTop; b.dataset.helper ? onHelper(b.dataset.helper) : onFeeder(); draw(); d.el.scrollTop = y; d.el.querySelector('[data-x]').focus({ preventScroll: true }); }
    else if ('up' in b.dataset) { d.close(); onUpgrade(); }
    else if (b.dataset.protein) { d.close(); onProtein(+b.dataset.protein); }
    else if (b.dataset.show) { d.close(); onShow(b.dataset.show); }
    else if (b.dataset.aura) { d.close(); onAura(b.dataset.aura); }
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

/** เลือกว่าจะให้ของกับปลาตัวไหน เก็บเหรียญตอนเลือก note(f) = ข้อความใต้ชื่อ */
export function openPicker(fish, imgs, title, note, onPick) {
  const d = openDialog({ label: 'เลือกปลา', html: `${sheetHead(title)}<div><div class="grid">${fish.map((f) => `<button class="leaf" data-id="${esc(f.id)}"><span class="pic"><img alt="" src="${esc(imgs.get(f.id))}"></span><b>${esc(f.name)}</b><small>${note(f)}</small></button>`).join('')}</div></div>` });
  d.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; d.close(); if (b.dataset.id) onPick(b.dataset.id); });
}

const HOW = {
  draw: ['fish', 'วาดปลา', (R) => `ใช้ ${R.FISH_PRICE} เหรียญ ยิ่งวาดละเอียดยิ่งแรร์ ได้เหรียญและเพชรมากขึ้น`],
  feed: ['food', 'ให้อาหาร', () => 'กดปุ่มให้อาหาร แล้วแตะในน้ำ ปลาหิวจะหยุดให้เหรียญ'],
  coin: ['coin', 'เก็บเหรียญ', () => 'แตะเหรียญในตู้ เอาไปซื้ออาหารและวาดปลาใหม่'],
  protein: ['protein', 'เร่งให้โตไว', () => 'แตะตัวปลา แล้วเลือกโปรตีนเร่งโต'],
  grow: ['clock', 'รอปลาโต', (R) => `ปลาโตเองทุกนาที ครบ ${R.LIFE.sea} วันจะมีรูปเพชรขึ้นบนตัว`],
  release: ['gem', 'ปล่อยรับเพชร', () => 'แตะปลาที่มีรูปเพชร แล้วกดปล่อยกลับทะเล เอาเพชรไปอัปเกรดตู้'],
};
export function openHow(R, onTeach) {
  const d = openDialog({ label: 'สอนเล่น', html: `${sheetHead('สอนเล่น')}<div><ol class="how">${R.LESSONS.map((k) => { const [i, h, p] = HOW[k]; return `<li>${icon(i)}<div><h3>${h}</h3><p>${p(R)}</p></div></li>`; }).join('')}</ol><button class="btn go" data-teach>สอนทีละขั้นในตู้</button></div>` });
  d.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; d.close(); if ('teach' in b.dataset) onTeach(); });
}

export function openFishCard(f, img, R, { coins, cost, onRelease, onTurn, onProtein }) {
  const st = R.stage(f.age), full = Math.round(f.full), left = Math.max(1, Math.ceil(R.LIFE.sea - f.age)), done = R.ready(f), low = !done && f.full < R.HUNGRY, gems = R.RARITY[f.rarity].gems;
  const d = openDialog({ label: f.name, html: `${sheetHead(f.name)}<div><div class="fishpic"><img alt="" src="${esc(img)}"></div>
    ${done ? `<button class="btn go free" data-yes>${icon('gem')}ปล่อย รับ ${gems} เพชร</button>` : `<div class="doses" role="group" aria-label="โปรตีนเร่งโต"><b>${icon('protein')}โปรตีนเร่งโต${cost(R.PROTEIN[0]) ? '' : ' ครั้งแรกฟรี เลือกได้ 1 ขวด'}</b>${R.PROTEIN.map((p) => [p.pct, cost(p)]).map(([pct, price]) => `<button class="btn go" data-protein="${pct}" ${coins < price ? 'disabled' : ''} aria-label="โต ${pct}% ${price ? `ใช้ ${price} เหรียญ` : 'ฟรี'}">โต ${pct}%<span>${price ? icon('coin') + price : 'ฟรี'}</span></button>`).join('')}${coins < cost(R.PROTEIN[0]) ? `<p class="why">ขาดอีก ${cost(R.PROTEIN[0]) - coins} เหรียญ</p>` : ''}</div>`}
    <dl class="facts"><dt>ความแรร์</dt><dd>${rar(R, f.rarity)}</dd>
      <dt>อายุ</dt><dd>${Math.floor(f.age)} วัน (${R.STAGE_NAME[st]})</dd>
      <dt>โตแล้ว</dt><dd><span class="bar"><i style="width:${R.grown(f)}%"></i></span>${R.grown(f)}%</dd>
      <dt>ความอิ่ม</dt><dd><span class="bar ${low ? 'low' : ''}"><i style="width:${full}%"></i></span>${low ? 'หิวแล้ว' : `${full}%`}</dd>
      <dt>ให้เหรียญ</dt><dd>${icon('coin')}${done ? 'ครบแล้ว' : low ? 'หยุดพัก รออาหาร' : `ครั้งละ ${R.coinValue(f)}`}</dd>
      <dt>กลับทะเล</dt><dd>${done ? 'พร้อมแล้ว' : `อีก ${left} วัน`} ได้ ${icon('gem')}${gems}</dd>${f.aura ? `<dt>เอฟเฟกต์</dt><dd>${R.AURAS[f.aura].name}</dd>` : ''}</dl>
    <div class="row" data-foot></div></div>` });
  const foot = d.el.querySelector('[data-foot]');
  const idle = () => { foot.innerHTML = `${f.style === 6 ? '' : `<button class="btn" data-turn>${icon('mirror')}สลับหัวกับหาง</button>`}${done ? '' : '<button class="btn" data-ask>ปล่อยกลับทะเลเลย</button>'}`; };
  idle();
  d.el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('x' in b.dataset) d.close();
    else if ('turn' in b.dataset) { d.close(); onTurn(); }
    else if (b.dataset.protein) { d.close(); onProtein(+b.dataset.protein); }
    else if ('ask' in b.dataset) { foot.innerHTML = `<p style="flex:1 1 100%"><b>ปล่อย ${esc(f.name)} ตอนนี้จะไม่ได้เพชร</b> รูปยังอยู่ในสมุดปลา</p><button class="btn" data-no>เลี้ยงต่อ</button><button class="btn warn" data-yes>ปล่อยเลย</button>`; foot.querySelector('[data-no]').focus(); foot.scrollIntoView({ block: 'nearest' }); }
    else if ('no' in b.dataset) idle();
    else if ('yes' in b.dataset) { d.close(); onRelease(); }
  });
  return d;
}
