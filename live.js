// Kompüterdən gələn prototip açıqdırsa: fayl dəyişəndə yenisini yaddaşa yazır və səhifəni yeniləyir.
(() => {
  const { id, v } = document.currentScript.dataset, FLAG = "pleyer-yenilendi";
  addEventListener("DOMContentLoaded", () => {
    try { if (!sessionStorage.getItem(FLAG)) return; sessionStorage.removeItem(FLAG); } catch { return; }
    const p = document.createElement("div");
    p.id = "pleyer-qeyd"; p.setAttribute("role", "status"); p.textContent = "Yeniləndi";
    p.style.cssText = "all:initial;position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:2147483645;pointer-events:none;white-space:nowrap;" +
      "padding:8px 16px;border-radius:20px;background:#1C1C1E;color:#fff;font:500 14px/20px -apple-system,BlinkMacSystemFont,Roboto,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.24)";
    document.documentElement.appendChild(p); setTimeout(() => p.remove(), 1600);
  });
  PleyerMac.watch(async () => {
    const mac = await PleyerDB.mac();
    if (!mac) return;
    const item = (await PleyerMac.remote(mac.url)).find(x => x.id === id);
    if (!item || item.v === v) return;
    await PleyerMac.pull(mac.url, item);
    try { sessionStorage.setItem(FLAG, "1"); } catch {}
    location.replace(location.pathname + "?t=" + Date.now());
  });
})();
