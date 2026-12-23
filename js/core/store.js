// เก็บเซฟไว้ในเครื่องผู้เล่น (IndexedDB) ทุกโหมดใช้ร่วมกัน โดยแยกชื่อคีย์ด้วยชื่อโหมด
let dbP;
const memory = new Map();
export let persistent = true;

function open() {
  dbP ??= new Promise((ok) => {
    try {
      const r = indexedDB.open('draw-play', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => { persistent = false; ok(null); };
    } catch { persistent = false; ok(null); }
  });
  return dbP;
}
async function run(mode, fn) {
  const db = await open();
  if (!db) return undefined;
  return new Promise((ok, no) => {
    const tx = db.transaction('kv', mode);
    const req = fn(tx.objectStore('kv'));
    tx.oncomplete = () => ok(req.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
}
export function store(ns) {
  const k = (key) => `${ns}:${key}`;
  return {
    async get(key) { await open(); return persistent ? run('readonly', (s) => s.get(k(key))) : memory.get(k(key)); },
    async set(key, v) {
      await open();
      if (!persistent) { memory.set(k(key), v); return; }
      await run('readwrite', (s) => s.put(v, k(key)));
    },
    async del(key) { await open(); return persistent ? run('readwrite', (s) => s.delete(k(key))) : memory.delete(k(key)); },
    async all(prefix) {
      await open();
      if (!persistent) return [...memory].filter(([n]) => n.startsWith(k(prefix))).map(([, v]) => v);
      return run('readonly', (s) => s.getAll(IDBKeyRange.bound(k(prefix), k(prefix) + '\uffff')));
    },
  };
}
