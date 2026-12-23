// หน้าแรก: เลือกว่าจะเข้าไปเล่นอะไร และจำชื่อผู้เล่นไว้ในเครื่อง (ชื่อเดียวใช้ทุกโหมด)
import { $, icon, esc, openDialog, sheetHead } from './ui.js';
import { store } from './store.js';

const db = store('kingdom');
let who = null; // null = ยังไม่เคยถาม, '' = ไม่ใส่ชื่อ
const titled = (mode) => `${mode.name}ของ${who ? ` ${who}` : 'เรา'}`;

function askName(first) {
  return new Promise((ok) => {
    const d = openDialog({ label: 'ใส่ชื่อ', onClose: (v) => ok(v ?? false), html: `${sheetHead(first ? 'หนูชื่ออะไร' : 'เปลี่ยนชื่อ')}<form>
      <label class="field"><span>ชื่อเจ้าของ</span><input id="who" maxlength="20" autocomplete="off" enterkeyhint="done" placeholder="เช่น มะลิ" value="${esc(who ?? '')}"></label>
      <button class="btn go">${first ? 'เข้าไปเล่น' : 'บันทึกชื่อ'}</button></form>` });
    d.el.querySelector('[data-x]').onclick = () => d.close();
    d.el.querySelector('form').onsubmit = (e) => {
      e.preventDefault(); who = d.el.querySelector('#who').value.trim().replace(/\s+/g, ' ');
      db.set('name', who).catch(() => {}); d.close(true);
    };
    if (!first) d.el.querySelector('#who').select();
  });
}

/** modes: { key: { name, cover(canvas) } }  enter(key) = เข้าโหมดนั้น */
export async function openHome(modes, enter) {
  who = (await db.get('name').catch(() => null)) ?? null;
  let stops = [];
  const box = $('modes');
  const label = () => { for (const e of box.children) { const m = modes[e.dataset.mode]; e.querySelector('.plate b').textContent = titled(m); e.querySelector('.tankcard').setAttribute('aria-label', `เข้า${titled(m)}`); } };
  box.innerHTML = Object.keys(modes).map((k) => `<section data-mode="${k}"><button class="tankcard" data-go><canvas aria-hidden="true"></canvas></button><div class="plate"><b></b><button data-name aria-label="เปลี่ยนชื่อ" title="เปลี่ยนชื่อ">${icon('pencil')}</button></div></section>`).join('');
  const show = async () => {
    document.body.classList.add('at-home'); $('game').inert = true; $('home').inert = false; label();
    stops.forEach((f) => f()); stops = [];
    for (const e of box.children) { const stop = await modes[e.dataset.mode].cover(e.querySelector('canvas')).catch(() => () => {}); if (document.body.classList.contains('at-home')) stops.push(stop); else stop(); }
  };
  box.onclick = async (e) => {
    const b = e.target.closest('button'), key = b?.closest('[data-mode]').dataset.mode; if (!b) return;
    if ('name' in b.dataset) { await askName(false); label(); return; }
    if (who === null && !(await askName(true))) return;
    stops.forEach((f) => f()); stops = [];
    document.body.classList.remove('at-home'); $('home').inert = true; $('game').inert = false; $('plate').textContent = titled(modes[key]);
    enter(key);
  };
  return show;
}
