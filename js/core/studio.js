// ห้องวาดรูป ใช้ได้กับทุกโหมด: วาด แล้วเลือกว่าจะให้ภาพขยับแบบไหน
import { Board, COLORS, TIPS, MAX_LAYERS, stroke } from './board.js';
import { wheel } from './wheel.js';
import { zoomer } from './zoom.js';
import { play } from './sound.js';
import { bodyMask, cutOut, flipped, headSide, loadCanvas } from './sticker.js';
import { openDialog, icon, esc, toast, calm } from './ui.js';

const COLOR_NAMES = ['ดำ', 'น้ำตาล', 'แดง', 'ส้ม', 'เหลือง', 'เขียวอ่อน', 'เขียว', 'ฟ้าอมเขียว', 'ฟ้า', 'น้ำเงิน', 'ม่วง', 'ชมพู', 'เนื้อ', 'เทา', 'ขาว'];
const TOOLS = [['fill', 'ถังสี'], ['eraser', 'ยางลบ']];
const SIZES = [[8, 'เส้นเล็ก'], [18, 'เส้นกลาง'], [44, 'เส้นใหญ่']];
export const SWIMS = ['พลิ้ว', 'ดุ๊กดิ๊ก', 'เลื้อย', 'ลอยดึ๋ง'];
const PRAISE = [
  'เย้ ปลาตัวใหม่ของโลก มีตัวเดียวเท่านั้น',
  'เก่งมาก ปลาตัวนี้มีอะไรพิเศษในตัว',
  'ว้าว รายละเอียดเยอะจนกลายเป็นปลาหายาก',
  'สุดยอด คิดและลงมือละเอียดมาก',
  'ปลาในตำนาน ใส่ใจครบทุกส่วนเลย',
];
const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', b === on));

export function openStudio(o) {
  const fish = !!o.kinds; let kind = o.kinds?.[0] ?? {}; // แบบของสัตว์ที่เลือกไว้ (ของแต่งตู้ไม่มี)
  return new Promise((resolve) => {
    let tray = null, zoom = null, pop = null, ring = null; const recent = [];
    let board, saveT, stop = () => {}, step = 1;
    const pick = { style: 0, left: false, sway: false, size: 1, name: '' };
    const dlg = openDialog({
      cls: 'studio', label: fish ? 'วาดสัตว์น้ำ' : 'วาดของแต่งตู้',
      onCancel: () => (step === 2 ? showBoard() : leave()),
      onClose: (v) => { stop(); zoom?.destroy(); flush(); resolve(v ?? null); },
      html: '<div class="top"></div><div class="body"></div>',
    });
    const top = dlg.el.children[0]; let body = dlg.el.children[1];
    const q = (s) => dlg.el.querySelector(s), qa = (s) => [...dlg.el.querySelectorAll(s)];

    // ---- ร่างภาพ: เก็บหลังวาดแต่ละเส้น เผื่อเผลอปิด ----
    const flush = () => { if (!saveT) return; clearTimeout(saveT); saveT = 0; o.onDraft?.(board.empty ? null : { ...board.draft(), kind: kind.key }); };
    const changed = (b) => {
      clearTimeout(saveT); saveT = setTimeout(flush, 500);
      q('[data-next]').disabled = b.empty && !tray?.busy(); q('[data-undo]').disabled = !b.past.length; q('[data-redo]').disabled = !b.future.length;
      q('[data-clear]').disabled = b.empty; q('.start').hidden = !b.empty || !!tray?.busy(); q('[data-pop=layers] b').textContent = b.layers.length; if (pop === 'layers') drawLayers();
    };
    const leave = () => dlg.close(null);

    const desk = document.createElement('div');
    desk.className = 'desk';
    desk.innerHTML = `<div class="fit"><div class="sheetpaper"><div class="guide" hidden></div><div class="start">${fish ? '' : 'วาดอะไรก็ได้มาวางในตู้<br>เช่น ปราสาท ปะการัง หรือเรือ'}</div></div></div>
      <div class="kit">${fish ? `<div class="tray" hidden><div class="cats"></div><div class="items"></div></div>` : ''}<div class="tools draw"><button class="tool tip" data-tool="draw" data-pop="tips" aria-pressed="true" aria-label="หัวปากกา" title="หัวปากกา"><canvas width="96" height="96"></canvas></button>${TOOLS.map(([k, n]) => `<button class="tool" data-tool="${k}" aria-pressed="false" aria-label="${n}" title="${n}">${icon(k)}</button>`).join('')}
      <span class="gap"></span>${SIZES.map(([s, n], i) => `<button class="tool dot" data-size="${s}" aria-pressed="${i === 1}" aria-label="${n}" title="${n}"><i style="width:${8 + i * 10}px;height:${8 + i * 10}px"></i></button>`).join('')}</div>
      <div class="pal">${COLORS.map((c, i) => `<button class="wax" data-c="${c}" style="--c:${c}" aria-pressed="${i === 2}" aria-label="สี${COLOR_NAMES[i]}" title="สี${COLOR_NAMES[i]}"><i></i></button>`).join('')}<button class="wax spin" data-pop="wheel" aria-pressed="false" aria-label="วงล้อสี" title="วงล้อสี"><i></i></button></div>
      <div class="tools edit">${fish ? `<button class="tool wide" data-parts aria-pressed="false">${icon('parts')}<span>ชิ้นส่วน</span></button>` : ''}<button class="tool lay" data-pop="layers" aria-label="ชั้นภาพ" title="ชั้นภาพ">${icon('layers')}<b>1</b></button><button class="tool" data-undo disabled aria-label="ย้อนกลับ" title="ย้อนกลับ">${icon('undo')}</button><button class="tool flip" data-redo disabled aria-label="ทำซ้ำ" title="ทำซ้ำ">${icon('undo')}</button>
      ${fish ? `<button class="tool" data-guide aria-pressed="false" aria-label="แบบร่างให้วาดตาม" title="แบบร่างให้วาดตาม">${icon('guide')}</button>` : ''}
      <button class="tool" data-clear disabled aria-label="ลบชั้นนี้ให้ว่าง" title="ลบชั้นนี้ให้ว่าง">${icon('trash')}</button></div>
      ${fish ? `<div class="tools place" hidden><button class="tool" data-off aria-label="ไม่เอาชิ้นนี้" title="ไม่เอาชิ้นนี้">${icon('close')}</button><button class="tool" data-zoom="0.88" aria-label="เล็กลง" title="เล็กลง">${icon('minus')}</button><button class="tool" data-zoom="1.136" aria-label="ใหญ่ขึ้น" title="ใหญ่ขึ้น">${icon('plus')}</button><button class="tool" data-mirror aria-label="กลับซ้ายขวา" title="กลับซ้ายขวา">${icon('mirror')}</button><button class="btn go" data-stick>แปะเลย</button></div>` : ''}</div>`;

    const showSide = () => { const b = q('[data-side]'), left = board.side < 0; q('.guide').classList.toggle('left', left); if (!b) return; b.lastElementChild.textContent = left ? 'หัวซ้าย' : 'หัวขวา'; b.title = 'สลับด้านหัวปลา'; b.setAttribute('aria-label', `หัวปลาอยู่ทาง${left ? 'ซ้าย' : 'ขวา'} กดเพื่อสลับด้าน`); };
    function setKind(k) {
      kind = k; zoom.reset(); desk.querySelector('.guide').innerHTML = k.guide; desk.querySelector('.start').innerHTML = k.start; tray.setKind(k);
      pick.style = k.pickStyle ? (pick.style < 4 ? pick.style : 0) : k.style; pick.turned = false;
      if (board.empty) { const left = k.sided && o.side < 0; board.side = left ? -1 : 1; board.sided = left; }
    }
    // เลือกก่อนวาดว่าสัตว์ตัวนี้เคลื่อนไหวแบบไหน
    function showKinds() {
      step = 0; stop(); closePop(); tray.stick();
      top.innerHTML = '<button class="btn" data-back>กลับตู้</button><h2>จะวาดสัตว์แบบไหนดี</h2>';
      const el = document.createElement('div'); el.className = 'kinds';
      el.innerHTML = o.kinds.map((k, i) => `<button data-kind="${i}" ${board.empty ? '' : `aria-pressed="${k === kind}"`}><canvas aria-hidden="true"></canvas><b>${k.name}</b><span>${k.ex}</span></button>`).join('');
      body.replaceWith(el); body = el; q('[data-back]').onclick = leave;
      const off = o.kinds.map((k, i) => { const im = (demos[i] ??= o.demo(k)); return preview(el.querySelectorAll('canvas')[i], () => im, () => k.style); }); stop = () => off.forEach((f) => f());
      el.onclick = (e) => { const b = e.target.closest('[data-kind]'); if (!b) return; setKind(o.kinds[b.dataset.kind]); showBoard(); if (!board.empty) { clearTimeout(saveT); saveT = setTimeout(flush, 500); } };
    }
    const demos = [];
    function showBoard() {
      step = 1; stop();
      top.innerHTML = `<button class="btn" data-back>${fish ? 'กลับ' : 'กลับตู้'}</button>${kind.sided ? `<div class="mid"><button class="btn" data-side>${icon('mirror')}<span></span></button></div>` : fish ? `<h2>${kind.title}</h2>` : '<h2>วาดของแต่งตู้</h2>'}<button class="btn go" data-next>เสร็จแล้ว</button>`;
      body.replaceWith(desk); body = desk;
      q('[data-back]').onclick = fish ? showKinds : leave; q('[data-next]').onclick = finish;
      if (kind.sided) q('[data-side]').onclick = () => { closePop(); board.flip(); pick.turned = false; o.onSide?.(board.side); };
      if (board) showSide();
      if (board) changed(board);
    }
    showBoard();
    board = new Board(q('.sheetpaper'), { onChange: changed });
    zoom = zoomer(q('.fit'), q('.sheetpaper'), board);
    board.onTurn = (loaded) => { showSide(); if (!loaded) tray?.turn(); else tray?.recolor(); }; showSide();
    changed(board); clearTimeout(saveT); saveT = 0;
    const dr = o.draft;
    if (fish) { tray = partsTray({ o, q, qa, board, zoom }); setKind(o.kinds.find((k) => k.key === dr?.kind) ?? kind); if (dr) showBoard(); }
    if (dr) board.load(dr, loadCanvas).then(() => { clearTimeout(saveT); saveT = 0; }).catch(() => {});

    desk.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if (tray?.click(b, d)) return;
      if (d.pop) { const again = pop === d.pop; if (d.tool && board.tool !== 'draw') { useTool('draw'); closePop(); } else again ? closePop() : openPop(d.pop); return; }
      closePop();
      if (d.tool) useTool(d.tool);
      else if (d.size) { board.size = +d.size; press(qa('[data-size]'), b); }
      else if (d.c) {
        setColor(d.c); press(qa('[data-c],[data-pop=wheel]'), b);
      } else if ('undo' in d) board.undo();
      else if ('redo' in d) board.redo();
      else if ('clear' in d) { board.clear(); toast(board.layers.length > 1 ? `ล้าง${board.on.name}แล้ว กดย้อนกลับเพื่อเอาคืนได้` : 'ลบแล้ว กดย้อนกลับเพื่อเอาคืนได้'); }
      else if ('guide' in d) { const g = q('.guide'); g.hidden = !g.hidden; b.setAttribute('aria-pressed', !g.hidden); }
    });

    // ---- หน้าต่างเล็ก: หัวปากกา วงล้อสี ชั้นภาพ ----
    const sheet = document.createElement('div'); sheet.className = 'pop'; sheet.hidden = true; desk.append(sheet);
    const useTool = (k) => { board.tool = k; press(qa('[data-tool]'), q(`[data-tool=${k}]`)); };
    const sample = (c, tip) => { // ลองลากเส้นจริงด้วยหัวนั้น
      const x = c.getContext('2d'), w = c.width, h = c.height, wide = w > h * 1.4, n = 22; x.clearRect(0, 0, w, h); if (tip === 'water') x.globalAlpha = 0.6;
      const col = board.color === '#ffffff' ? '#dfe7ea' : board.color, go = stroke(x, tip, col, wide ? 17 : 20), P = (i) => ({ x: w * (0.14 + 0.72 * (i / n)), y: h * (0.5 + (wide ? 0.2 : 0.24) * Math.sin((i / n) * 6.283)) });
      if (tip === 'water') { const t = document.createElement('canvas'); t.width = w; t.height = h; const g = stroke(t.getContext('2d'), tip, col, 24); for (let i = 0; i < n; i++) g(P(i), P(i), P(i + 1)); x.drawImage(t, 0, 0); x.globalAlpha = 1; } else for (let i = 0; i < n; i++) go(P(i), P(i), P(i + 1));
    };
    const showTip = () => { const b = q('.tip'), n = TIPS.find(([k]) => k === board.tip)[1]; sample(b.firstElementChild, board.tip); b.title = `หัวปากกา: ${n}`; b.setAttribute('aria-label', b.title); };
    const setColor = (c, quiet) => { board.color = c; if (board.tool === 'eraser') useTool('draw'); showTip(); tray?.recolor(); if (!quiet && ring) ring.set(c); q('.spin').style.setProperty('--c', c); };
    const closePop = () => { if (!pop) return; const was = pop; pop = null; ring = null; sheet.hidden = true; if (was === 'wheel' && !COLORS.includes(board.color)) keep(board.color); };
    const keep = (c) => { const i = recent.indexOf(c); if (i >= 0) recent.splice(i, 1); recent.unshift(c); recent.length = Math.min(recent.length, 7); };
    const head = (t) => `<header><b>${t}</b><button class="x" data-shut aria-label="ปิด">${icon('close')}</button></header>`;
    function openPop(k) {
      closePop(); pop = k; sheet.hidden = false; sheet.dataset.kind = k;
      if (k === 'tips') { sheet.innerHTML = `${head('หัวปากกา')}<div class="tipgrid">${TIPS.map(([t, n]) => `<button data-tip="${t}" aria-pressed="${t === board.tip}"><canvas width="180" height="96"></canvas><span>${n}</span></button>`).join('')}</div>`; for (const b of sheet.querySelectorAll('[data-tip]')) sample(b.firstElementChild, b.dataset.tip); }
      else if (k === 'wheel') {
        sheet.innerHTML = `${head('วงล้อสี')}<div class="mix"><div class="ring"></div><div class="side"><i class="now"></i><span>สีที่ผสมล่าสุด</span><div class="recent"></div></div></div>`;
        const now = sheet.querySelector('.now'), old = sheet.querySelector('.recent'), list = () => { old.innerHTML = recent.map((c) => `<button data-re="${c}" style="--c:${c}" aria-label="สีที่เคยผสม ${c}"></button>`).join('') || '<small>ยังไม่มี</small>'; };
        now.style.background = board.color; list(); press(qa('[data-c],[data-pop=wheel]'), q('[data-pop=wheel]'));
        ring = wheel(sheet.querySelector('.ring'), { color: board.color, onPick: (c, done) => { setColor(c, true); now.style.background = c; if (done) { keep(c); list(); } } });
      } else drawLayers();
    }
    function drawLayers() {
      const L = board.layers;
      sheet.innerHTML = `${head('ชั้นภาพ')}<ul class="lays">${[...L].reverse().map((l) => { const i = L.indexOf(l); return `<li class="${l === board.on ? 'on' : ''} ${l.show ? '' : 'off'}"><button class="pick" data-lay="${i}" aria-pressed="${l === board.on}"><canvas width="100" height="70"></canvas><span>${esc(l.name)}</span></button>
        <button data-eye="${i}" aria-pressed="${l.show}" aria-label="${l.show ? 'ซ่อน' : 'แสดง'}${esc(l.name)}">${icon(l.show ? 'eye' : 'eyeoff')}</button><button data-lift="${i}" ${i === L.length - 1 ? 'disabled' : ''} aria-label="เลื่อน${esc(l.name)}ขึ้น">${icon('up')}</button><button class="dn" data-sink="${i}" ${i ? '' : 'disabled'} aria-label="เลื่อน${esc(l.name)}ลง">${icon('up')}</button><button data-rid="${i}" ${L.length < 2 ? 'disabled' : ''} aria-label="ทิ้ง${esc(l.name)}">${icon('trash')}</button></li>`; }).join('')}</ul>
        <button class="btn go" data-more ${L.length >= MAX_LAYERS ? 'disabled' : ''}>${L.length >= MAX_LAYERS ? `ครบ ${MAX_LAYERS} ชั้นแล้ว` : `เพิ่มชั้น (${L.length}/${MAX_LAYERS})`}</button>`;
      [...L].reverse().forEach((l, i) => sheet.querySelectorAll('canvas')[i].getContext('2d').drawImage(l.c, 0, 0, 100, 70));
    }
    sheet.addEventListener('click', (e) => {
      e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset, L = board.layers;
      if ('shut' in d) closePop();
      else if (d.tip) { board.tip = d.tip; useTool('draw'); showTip(); closePop(); }
      else if (d.re) { setColor(d.re); sheet.querySelector('.now').style.background = d.re; }
      else if (d.lay) { board.pickLayer(L[d.lay]); drawLayers(); }
      else if (d.eye) board.toggleLayer(L[d.eye]);
      else if (d.lift) board.moveLayer(L[d.lift], 1);
      else if (d.sink) board.moveLayer(L[d.sink], -1);
      else if (d.rid) { const n = L[d.rid].name; board.dropLayer(L[d.rid]); toast(`ทิ้ง${n}แล้ว กดย้อนกลับเพื่อเอาคืนได้`); }
      else if ('more' in d) board.addLayer();
    });
    desk.addEventListener('pointerdown', (e) => { if (pop && !sheet.contains(e.target) && !e.target.closest('[data-pop]')) closePop(); }, true);
    showTip(); if (fish && !dr) showKinds();

    // ---- ขั้นที่ 2 ----
    function finish() {
      tray?.stick(); closePop(); zoom.reset();
      const shape = bodyMask(board.flat()), cut = shape && cutOut(board.flat(), shape);
      if (!cut) { toast('รูปยังเล็กไปหน่อย วาดเพิ่มอีกนิดนะ'); return; }
      step = 2;
      // เดาทิศหัวให้ก่อน ถ้าผู้เล่นกดสลับเองแล้วให้ยึดตามนั้น
      if (fish && !pick.turned) pick.left = kind.sided && (board.sided ? board.side : board.face || (kind.guess ? headSide(shape.solid, shape.w, shape.h) : 1)) < 0;
      const mark = fish && o.evaluate ? o.evaluate(board.flat(), { hand: board.hand, stamps: board.stamps, colors: board.used }, kind) : null, say = (s) => s.replace('ปลา', kind.noun); if (mark) play('rare', mark.rarity);
      top.innerHTML = `<h2>${fish ? kind.done : 'จะวางในตู้แบบไหนดี'}</h2>`;
      const seg = (key, items, cur) => `<div class="seg">${items.map(([v, n]) => `<button data-k="${key}" data-v="${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div>`;
      const next = document.createElement('div'); next.className = 'finish';
      const tip = mark && (mark.note ?? o.nextTip?.(mark.stars, Math.floor(Math.random() * 2), kind.criteria));
      next.innerHTML = `<div class="view"><canvas aria-label="ตัวอย่างการเคลื่อนไหว"></canvas>${kind.sided ? `<div class="head"><span>${say('หัวปลาอยู่ข้างหน้าไหม')}</span><button class="btn" data-turn>${icon('mirror')}สลับหัวกับหาง</button></div>` : ''}</div><div class="card"><div class="scroll">
        ${mark ? `<div class="grade"><span class="rar r${mark.rarity}">${esc(o.rarityNames[mark.rarity])}</span><p>${say(PRAISE[mark.rarity])}</p>
          <ul class="crit">${kind.criteria.map((c) => { const n = mark.stars[c.key]; return `<li><span>${esc(c.name)}</span><span class="stars" role="img" aria-label="${n} จาก 3 ดาว">${[0, 1, 2].map((i) => `<svg class="${i < n ? '' : 'off'}"><use href="#i-star"/></svg>`).join('')}</span></li>`; }).join('')}</ul>
          ${tip ? `<p class="think">ชวนคิด: ${esc(tip)}</p>` : ''}</div>` : ''}
        ${fish ? `${kind.pickStyle ? `<div class="opts"><span>ท่าว่ายน้ำ</span>${seg('style', SWIMS.map((n, i) => [i, n]), pick.style)}</div>` : ''}
          <label class="field"><span>${say('ชื่อปลา')}</span><input id="studio-name" maxlength="20" autocomplete="off" enterkeyhint="done" placeholder="${esc(o.defaultName?.(kind) ?? '')}"></label>`
        : `<div class="opts"><span>การเคลื่อนไหว</span>${seg('sway', [[0, 'อยู่นิ่ง'], [1, 'พลิ้วตามน้ำ']], +pick.sway)}</div>
          <div class="opts"><span>ขนาด</span>${seg('size', [[0, 'เล็ก'], [1, 'กลาง'], [2, 'ใหญ่']], pick.size)}</div>`}
        </div><div class="acts"><button class="btn" data-again>กลับไปวาดต่อ</button><button class="btn go" data-ok>${esc(o.commitLabel ?? (fish ? 'ปล่อยลงตู้' : 'วางลงตู้'))}</button></div></div>`;
      body.replaceWith(next); body = next;
      const name = q('#studio-name');
      if (name) { name.value = pick.name; name.oninput = () => { pick.name = name.value; }; name.onkeydown = (e) => { if (e.key === 'Enter') name.blur(); }; }
      const right = cut, turned = fish ? flipped(cut) : cut, art = () => (pick.left ? turned : right);
      next.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.k) {
          const k = b.dataset.k, v = +b.dataset.v;
          pick[k] = k === 'sway' ? !!v : v;
          press(qa(`[data-k=${k}]`), b);
        } else if ('turn' in b.dataset) { pick.left = !pick.left; pick.turned = true; }
        else if ('again' in b.dataset) showBoard();
        else if ('ok' in b.dataset) {
          clearTimeout(saveT); saveT = 0; o.onDraft?.(null);
          dlg.close({ canvas: art(), name: pick.name.trim() || o.defaultName?.(kind) || '', style: pick.style, sway: pick.sway, size: pick.size, rarity: mark?.rarity ?? 0, stars: mark?.stars ?? null });
        }
      });
      stop = preview(q('.view canvas'), art, fish ? () => pick.style : null, pick);
    }
  });
}

/** ถาดชิ้นส่วนสำเร็จรูป: เลือก ลากวาง ย่อขยาย แล้วแปะลงกระดาษ */
function partsTray({ o, q, qa, board, zoom: lens }) {
  let P = [], anchor;
  const tray = q('.tray'), items = q('.items'), W = board.out.width, H = board.out.height;
  const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const over = mk(); over.className = 'stamp'; over.hidden = true; board.el.after(over);
  const buf = mk(), pts = new Map(), eraser = () => { if (board.tool !== 'draw') { board.tool = 'draw'; press(qa('[data-tool]'), q('[data-tool=draw]')); } };
  let cat = 0, cur = null, body = null, open = false, pinch = 0;

  const list = () => {
    items.replaceChildren(...P[cat].items.map((it, i) => {
      const b = document.createElement('button'), c = mk(144, 112), x = c.getContext('2d'), big = P[cat].layer === 'clip' || P[cat].key === 'body', k = P[cat].thumb ?? (big ? 0.155 : { eye: 0.72, mouth: 0.72 }[P[cat].key] ?? 0.29);
      b.dataset.item = i; b.title = it.name; b.setAttribute('aria-label', it.name); b.setAttribute('aria-pressed', cur?.it === it);
      x.translate(72 + (P[cat].key === 'tail' ? 34 * board.side : 0), 56 + (P[cat].dy ?? { back: 14, belly: -14 }[P[cat].key] ?? 0)); x.scale(k * board.side, k);
      if (P[cat].layer === 'clip') { x.beginPath(); x.rect(-400, -300, 800, 600); x.clip(); }
      o.drawPart(x, it, board.color === '#ffffff' ? '#dfe7ea' : board.color); b.append(c); return b;
    }));
  };
  const paint = (x, c) => { x.save(); x.translate(c.x, c.y); x.scale(c.s * c.f, c.s); o.drawPart(x, c.it, board.ink(x)); x.restore(); };
  // ลวดลายอยู่ในตัวปลาเท่านั้น: ตัดด้วยลำตัวที่แปะไว้ และด้วยสิ่งที่วาดแล้ว
  const render = (c) => {
    const x = buf.getContext('2d'); x.clearRect(0, 0, W, H);
    if (c.layer === 'clip') {
      x.save();
      if (body) { x.translate(body.x, body.y); x.scale(body.s * body.f * 0.965, body.s * 0.95); x.clip(new Path2D(body.it.d)); x.setTransform(1, 0, 0, 1, 0, 0); }
      paint(x, c); x.restore();
      x.globalCompositeOperation = 'destination-in'; x.drawImage(board.flat(), 0, 0); x.globalCompositeOperation = 'source-over';
    } else paint(x, c);
    return buf;
  };
  // จุดวางเริ่มต้นคิดแบบหัวขวา ถ้าวาดหัวซ้ายก็กลับด้านให้
  const mirror = (c) => ({ ...c, x: W - c.x, f: -c.f });
  const place = (key) => { const b = board.stamps ? body : null, a = anchor(key, b), c = !b && board.side < 0 ? mirror(a) : a;
    if (key !== 'body' && key !== 'pattern') { const [u, v] = lens.seen(c.x / W, c.y / H); c.x = u * W; c.y = v * H; } // ซูมอยู่ ให้ชิ้นใหม่โผล่ในจุดที่เห็น
    return c;
  };
  const show = () => {
    q('[data-next]').disabled = board.empty && !cur; over.hidden = !cur; q('.place').hidden = !cur; q('.edit').hidden = !!cur;
    for (const b of items.children) b.setAttribute('aria-pressed', P[cat].items[b.dataset.item] === cur?.it);
    if (!cur) return;
    q('.start').hidden = true;
    const x = over.getContext('2d'); x.clearRect(0, 0, W, H); x.drawImage(render(cur), 0, 0);
    if (cur.layer === 'under') { x.globalCompositeOperation = 'destination-out'; x.drawImage(board.flat(), 0, 0); x.globalCompositeOperation = 'source-over'; }
  };
  const stick = () => {
    if (!cur) return;
    const c = cur; cur = null; if (c.layer !== 'clip') board.face = c.f; const on = board.paste(render(c), c.layer === 'under', c.layer === 'under' ? body?.on : null); if (c.key === 'body') { body = c; body.on = on; } show(); q('.start').hidden = !board.empty;
  };
  const toggle = (on) => { if (!on) stick(); open = on; tray.hidden = !on; q('.draw').hidden = on; q('[data-parts]').setAttribute('aria-pressed', on); if (on) { eraser(); list(); } };

  over.addEventListener('pointerdown', (e) => { e.preventDefault(); pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; try { over.setPointerCapture(e.pointerId); } catch {} });
  over.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p || !cur) return;
    const k = W / over.getBoundingClientRect().width, n = pts.size;
    cur.x = Math.min(W, Math.max(0, cur.x + ((e.clientX - p[0]) * k) / n)); cur.y = Math.min(H, Math.max(0, cur.y + ((e.clientY - p[1]) * k) / n));
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (n === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch); pinch = d; }
    show();
  });
  for (const n of ['pointerup', 'pointercancel']) over.addEventListener(n, (e) => { pts.delete(e.pointerId); pinch = 0; });
  for (const n of ['touchstart', 'touchmove']) over.addEventListener(n, (e) => e.preventDefault(), { passive: false });
  const zoom = (k) => { cur.s = Math.min(1.8, Math.max(0.3, cur.s * k)); };

  return {
    stick, busy: () => !!cur,
    setKind(k) {
      if (P === k.parts) return;
      P = k.parts; anchor = k.anchor; cat = 0; body = null;
      tray.querySelector('.cats').innerHTML = P.map((c, i) => `<button data-cat="${i}" aria-pressed="${!i}">${esc(c.name)}</button>`).join(''); if (open) list();
    },
    turn() { if (body) body = mirror(body); if (cur) cur = mirror(cur); if (open) list(); if (cur) show(); },
    recolor() { if (open) list(); if (cur) show(); },
    click(b, d) {
      if ('parts' in d) toggle(!open);
      else if (d.cat) { stick(); cat = +d.cat; press(qa('[data-cat]'), b); b.scrollIntoView({ inline: 'center', block: 'nearest' }); list(); items.scrollLeft = 0; }
      else if (d.item) {
        const c = P[cat], it = c.items[d.item];
        if (c.layer === 'clip' && board.empty) { toast('วาดหรือเลือกลำตัวก่อน แล้วค่อยใส่ลาย'); return true; }
        cur = cur?.key === c.key ? { ...cur, it } : { ...place(c.key), it, key: c.key, layer: c.layer }; show();
      } else if ('off' in d) { cur = null; show(); q('.start').hidden = !board.empty; }
      else if (d.zoom) { zoom(+d.zoom); show(); }
      else if ('mirror' in d) { cur.f *= -1; show(); }
      else if ('stick' in d) stick();
      else return false;
      return true;
    },
  };
}

/** น้ำกับลำแสง */
export function water(x, W, H, t) {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#48bccb'); g.addColorStop(0.55, '#137f97'); g.addColorStop(1, '#0a5069');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(255,255,255,.07)';
  for (let i = 0; i < 4; i++) { const u = W * (0.08 + i * 0.27) + Math.sin(t * 0.4 + i) * W * 0.02; x.beginPath(); x.moveTo(u, 0); x.lineTo(u + W * 0.09, 0); x.lineTo(u - W * 0.02, H); x.lineTo(u - W * 0.2, H); x.fill(); }
}
/** วาดสัตว์ให้ขยับตามท่า กลางพื้นที่ W x H */
export function move(x, im, W, H, t, style) {
  style === 6 ? drift(x, im, W, H, t) : style === 7 ? walk(x, im, W, H, t) : swim(x, im, W, H, t, style);
}
/** ตัวอย่าง 2 มิติ: ตัดภาพเป็นแถบแล้วเลื่อนแต่ละแถบเป็นคลื่น */
function preview(c, art, styleOf, pick) {
  const x = c.getContext('2d'), still = calm(), t0 = performance.now();
  let raf;
  const draw = (now) => {
    raf = requestAnimationFrame(draw);
    const r = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * r), H = Math.round(c.clientHeight * r);
    if (!W || !H) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const t = still ? 0.6 : (now - t0) / 1000, im = art(), style = styleOf?.(), floor = style === undefined || style === 7;
    water(x, W, H, t);
    if (floor) { x.fillStyle = '#d9b98a'; x.beginPath(); x.moveTo(0, H); x.lineTo(0, H * 0.86); x.quadraticCurveTo(W * 0.4, H * 0.78, W, H * 0.87); x.lineTo(W, H); x.fill(); }
    if (style === 7) { x.fillStyle = '#b08d5c'; for (let i = 0; i < 9; i++) { const u = ((i * 0.618) % 1) * 1.1; x.beginPath(); x.ellipse((1.05 - ((u + t * 0.11) % 1.1)) * W, H * (0.9 + 0.08 * ((i * 0.37) % 1)), W * 0.012, H * 0.008, 0, 0, 7); x.fill(); } }
    else if (style !== undefined) { // ฟองไหลไปข้างหลัง ให้เห็นชัดว่าปลากำลังว่ายไปทางขวา
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5 * r;
      for (let i = 0; i < 14; i++) { const u = (i * 0.618) % 1, k = 0.12 + 0.1 * ((i * 0.37) % 1); const v = (i * 0.731) % 1; x.beginPath(); x.arc(style === 6 ? v * W : (1.05 - ((u + t * k) % 1.1)) * W, style === 6 ? (1.05 - ((u + t * k) % 1.1)) * H : (0.06 + 0.7 * v) * H, (2 + (i % 4) * 1.6) * r, 0, 7); x.stroke(); }
    }
    style === undefined ? stand(x, im, W, H, t, pick) : move(x, im, W, H, t, style);
  };
  raf = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(raf);
}
const MOVES = [
  { amp: 0.07, k: 4, w: 6, head: 0.08 },
  { amp: 0.055, k: 3, w: 14, head: 0.2 },
  { amp: 0.085, k: 8.5, w: 6, head: 0.5 },
  { amp: 0.018, k: 3, w: 3, head: 0.2, pulse: 0.09 },
];
function swim(x, im, W, H, t, style) {
  const m = MOVES[style] ?? { amp: 0.075, k: 9.5, w: 5, head: 0.4 }, s = Math.min((W * 0.62) / im.width, (H * 0.56) / im.height), p = m.pulse ? Math.sin(t * 4) * m.pulse : 0;
  const w = im.width * s * (1 - p), h = im.height * s * (1 + p), N = Math.min(im.width, 90);
  const cx = W / 2 + Math.sin(t * 0.7) * W * 0.06, cy = H * 0.41 + Math.sin(t * (m.pulse ? 4 : 1.1) + 0.6) * H * (m.pulse ? 0.05 : 0.025);
  for (let i = 0; i < N; i++) {
    const a = 1 - (i + 0.5) / N, e = m.head + (1 - m.head) * a * a, y = Math.sin(m.k * a - m.w * t) * m.amp * e * w;
    const sx = Math.floor((i * im.width) / N), sw = Math.floor(((i + 1) * im.width) / N) - sx;
    x.drawImage(im, sx, 0, sw, im.height, cx - w / 2 + (sx / im.width) * w, cy - h / 2 + y, (sw / im.width) * w + 0.8, h);
  }
}
function drift(x, im, W, H, t) {
  const s = Math.min((W * 0.6) / im.width, (H * 0.74) / im.height), w = im.width * s, h = im.height * s, N = Math.min(im.height, 90), ph = t * 3.2;
  const top = H * 0.48 - h / 2 - Math.sin(ph - 1) * H * 0.03, k = h * (1 + 0.05 * Math.sin(ph));
  for (let i = 0; i < N; i++) {
    const v = i / N, sy = Math.floor((i * im.height) / N), sh = Math.floor(((i + 1) * im.height) / N) - sy, rim = Math.min(1, v / 0.42), tail = Math.max(0, (v - 0.35) / 0.65);
    const u = w * (1 - 0.15 * Math.sin(ph - v * 2.4) * rim * (1 - 0.5 * tail)), dx = tail * w * 0.07 * Math.sin(t * 1.6 + v * 5);
    x.drawImage(im, 0, sy, im.width, sh, W / 2 - u / 2 + dx, top + (sy / im.height) * k, u, (sh / im.height) * k + 0.8);
  }
}
function walk(x, im, W, H, t) {
  const s = Math.min((W * 0.62) / im.width, (H * 0.66) / im.height), w = im.width * s, h = im.height * s, N = Math.min(im.width, 90), ph = t * 7, hip = Math.round(im.height * 0.58), up = h * (hip / im.height);
  x.save(); x.translate(W / 2, H * 0.92); x.rotate(0.045 * Math.sin(ph)); const y = -h - h * 0.02 * Math.abs(Math.sin(ph));
  for (let i = 0; i < N; i++) { // ขาแต่ละช่วงหดสั้นสลับกันเหมือนยกก้าว
    const sx = Math.floor((i * im.width) / N), sw = Math.floor(((i + 1) * im.width) / N) - sx, X = -w / 2 + (sx / im.width) * w, B = (sw / im.width) * w + 0.8, lift = 1 - 0.26 * Math.max(0, Math.sin(ph + (i / N) * 13));
    x.drawImage(im, sx, hip, sw, im.height - hip, X, y + up - 0.6, B, (h - up) * lift);
    x.drawImage(im, sx, 0, sw, hip, X, y, B, up);
  }
  x.restore();
}
function stand(x, im, W, H, t, pick) {
  const s = Math.min((W * 0.7) / im.width, (H * 0.78) / im.height) * [0.5, 0.74, 1][pick.size], w = im.width * s, h = im.height * s, N = Math.min(im.height, 90);
  for (let i = 0; i < N; i++) {
    const up = 1 - i / N, sy = Math.floor((i * im.height) / N), sh = Math.floor(((i + 1) * im.height) / N) - sy;
    const dx = pick.sway ? Math.sin(t * 1.7 - up * 2) * up * up * h * 0.09 : 0;
    x.drawImage(im, 0, sy, im.width, sh, W / 2 - w / 2 + dx, H * 0.9 - h + (sy / im.height) * h, w, (sh / im.height) * h + 0.8);
  }
}
