// Prototiplər telefonun öz yaddaşında (IndexedDB). «meta» siyahı üçündür, «html» faylın özüdür (böyük ola bilər).
self.PleyerDB = (() => {
  let opening;
  const open = () => opening ||= new Promise((ok, no) => {
    const r = indexedDB.open("pleyer", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("meta", { keyPath: "id" }); r.result.createObjectStore("html"); };
    r.onsuccess = () => {
      r.result.onclose = r.result.onversionchange = () => { r.result.close(); opening = null; };
      ok(r.result);
    };
    r.onerror = () => { opening = null; no(r.error); };
  });
  async function tx(mode, work) {
    const db = await open();
    return new Promise((ok, no) => {
      const t = db.transaction(["meta", "html"], mode);
      const req = work(t.objectStore("meta"), t.objectStore("html"));
      t.oncomplete = () => ok(req && req.result);
      t.onerror = t.onabort = () => no(t.error || new Error("yaddaş xətası"));
    });
  }
  const MAC = "_mac";   // qoşulmuş kompüter: { url, removed: { id: v } }
  const newId = () => [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, "0")).join("");
  const list = async () => (await tx("readonly", m => m.getAll())).filter(x => x.id !== MAC).sort((a, b) => b.addedAt - a.addedAt);
  return {
    list,
    get: id => tx("readonly", (m, h) => h.get(id)),
    meta: id => tx("readonly", m => m.get(id)),
    mac: () => tx("readonly", m => m.get(MAC)),
    setMac: x => tx("readwrite", m => { x ? m.put({ ...x, id: MAC }) : m.delete(MAC); }),
    // id və v yalnız kompüterdən gələn fayllarda olur; əl ilə əlavə olunan onları əvəz etmir
    async save({ name, title, html, id, v }) {
      const old = (await list()).find(x => id ? x.id === id : !x.v && x.name === name);
      const meta = { id: id || (old ? old.id : newId()), name, title, size: html.length, addedAt: Date.now(), ...(v ? { v } : {}) };
      await tx("readwrite", (m, h) => { m.put(meta); h.put(html, meta.id); });
      return { ...meta, replaced: !!old };
    },
    remove: id => tx("readwrite", (m, h) => { m.delete(id); h.delete(id); }),
  };
})();
