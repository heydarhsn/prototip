// Öz kompüterindən yenilənmə: eyni Wi-Fi-da olanda son versiyaları götürüb telefonun yaddaşına yazır. Kompüter yoxdursa heç nə dəyişmir.
self.PleyerMac = (() => {
  const get = (url, path, ms) => fetch(`https://${url}/${path}`, { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(ms) })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r; });
  const remote = async url => PleyerLib.macItems(await (await get(url, "siyahi", 4000)).json());
  async function pull(url, item) {
    const html = await (await get(url, "f/" + item.id, 60000)).text();
    if (!html.trim()) throw new Error("boş fayl");
    return PleyerDB.save({ id: item.id, v: item.v, name: item.name, title: PleyerLib.titleOf(html, item.name), html });
  }
  // step() hər dəfə işləyir; xəta versə, aralıq uzanır. Ekran bağlıdırsa gözləyir, açılanda dərhal yoxlayır.
  function watch(step) {
    let miss = 0, timer = 0, busy = false;
    const run = async () => {
      clearTimeout(timer);
      if (busy || document.hidden) return;
      busy = true;
      try { await step(); miss = 0; } catch { miss++; }
      busy = false;
      timer = setTimeout(run, PleyerLib.pollDelay(miss));
    };
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { miss = 0; run(); } });
    run();
    return () => { miss = 0; run(); };
  }
  return { remote, pull, watch };
})();
