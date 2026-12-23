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
  const newId = () => [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, "0")).join("");
  const list = async () => (await tx("readonly", m => m.getAll())).sort((a, b) => b.addedAt - a.addedAt);
  return {
    list,
    get: id => tx("readonly", (m, h) => h.get(id)),
    async save({ name, title, html }) {
      const old = (await list()).find(x => x.name === name);
      const meta = { id: old ? old.id : newId(), name, title, size: html.length, addedAt: Date.now() };
      await tx("readwrite", (m, h) => { m.put(meta); h.put(html, meta.id); });
      return { ...meta, replaced: !!old };
    },
    remove: id => tx("readwrite", (m, h) => { m.delete(id); h.delete(id); }),
  };
})();
