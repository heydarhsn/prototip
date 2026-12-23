// Hər prototipin içində birinci işləyir. Menyu: iki barmaqla 0,7 s basıb saxla (kompüterdə Esc).
(() => {
  const HOME = new URL("./", document.currentScript.src).href;
  const HOLD = 700, MOVE = 24;
  document.documentElement.classList.add("in-player");

  // Ölçü: <html data-size="full|real">. Prototip bunu fit()-də oxuyur və <meta name="pleyer-size"> ilə dəstəklədiyini bildirir.
  const savedSize = () => { try { return localStorage.getItem(PleyerLib.SIZE) === "real" ? "real" : "full"; } catch { return "full"; } };
  document.documentElement.dataset.size = savedSize();
  function setSize(v) {
    try { localStorage.setItem(PleyerLib.SIZE, v); } catch {}
    document.documentElement.dataset.size = v;
    dispatchEvent(new Event("resize"));
  }

  const css = document.createElement("style");
  css.textContent = `html{touch-action:pan-x pan-y;overscroll-behavior:none;-webkit-text-size-adjust:100%}
    html.in-player :not(input):not(textarea){-webkit-touch-callout:none}`;
  document.head.appendChild(css);
  addEventListener("gesturestart", e => e.preventDefault(), { passive: false });

  addEventListener("DOMContentLoaded", () => {
    let v = document.querySelector('meta[name="viewport"]');
    if (!v) { v = document.createElement("meta"); v.name = "viewport"; v.content = "width=device-width,initial-scale=1"; document.head.appendChild(v); }
    if (!/viewport-fit/.test(v.content)) v.content += ",viewport-fit=cover";
  });

  // Saat zolağının rəngi. iOS onu səhifənin yuxarısındakı sabit elementin background-color-undan götürür və
  // belə element olmasa oraya blur qoyur. Zolaq görünmür (background-clip: text), yalnız rəngi bildirir.
  const strip = document.createElement("div");
  strip.id = "pleyer-strip";
  strip.style.cssText = "all:initial;position:fixed;top:0;left:0;right:0;height:12px;z-index:2147483646;pointer-events:none;background-color:#fff;-webkit-background-clip:text;background-clip:text";
  const opacityOf = el => { let o = 1; for (; el; el = el.parentElement) o *= +getComputedStyle(el).opacity; return o; };
  function tint() {
    if (document.hidden) return;
    const c = PleyerLib.flatten(document.elementsFromPoint(innerWidth / 2, 3).map(el => [getComputedStyle(el).backgroundColor, opacityOf(el)]));
    if (c !== strip.dataset.c) strip.style.backgroundColor = strip.dataset.c = c;
  }
  addEventListener("DOMContentLoaded", () => { document.documentElement.appendChild(strip); tint(); setInterval(tint, 200); });

  let timer = 0, from = null;
  const stop = () => { clearTimeout(timer); timer = 0; from = null; };
  const points = e => [...e.touches].map(t => [t.clientX, t.clientY]);
  addEventListener("touchstart", e => {
    stop();
    if (e.touches.length !== 2) return;
    from = points(e);
    timer = setTimeout(() => { stop(); show(); }, HOLD);
  }, { capture: true, passive: true });
  addEventListener("touchmove", e => {
    if (from && points(e).some(([x, y], i) => from[i] && Math.hypot(x - from[i][0], y - from[i][1]) > MOVE)) stop();
  }, { capture: true, passive: true });
  for (const t of ["touchend", "touchcancel"]) addEventListener(t, stop, { capture: true, passive: true });
  addEventListener("keydown", e => { if (e.key === "Escape") { host ? hide() : show(); } }, true);

  let host = null;
  const hide = () => { host?.remove(); host = null; };
  function show() {
    if (host) return;
    host = document.createElement("div");
    host.id = "pleyer-menu";
    host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647";
    // Menyuya toxunuş prototipə keçmir
    for (const t of ["pointerdown", "pointerup", "click", "touchstart", "touchend"]) host.addEventListener(t, e => e.stopPropagation());
    const s = host.attachShadow({ mode: "open" });
    const now = document.documentElement.dataset.size;
    const seg = !document.querySelector('meta[name="pleyer-size"]') ? "" : `<div class="seg" role="group" aria-label="Ölçü">${
      [["full", "Tam ekran"], ["real", "Real ölçü"]].map(([v, t]) => `<button data-size="${v}" aria-pressed="${v === now}">${t}</button>`).join("")}</div>`;
    s.innerHTML = `<style>
      *{box-sizing:border-box;margin:0;font:500 17px/24px -apple-system,BlinkMacSystemFont,Roboto,"Segoe UI",sans-serif;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
      .dim{position:absolute;inset:0;background:rgba(0,0,0,.48);animation:f .2s ease-out}
      .box{position:absolute;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));max-width:420px;margin:0 auto;background:#1C1C1E;border-radius:20px;overflow:hidden;animation:u .32s cubic-bezier(.32,.72,0,1)}
      button{display:block;width:100%;height:56px;border:0;background:none;color:#fff;cursor:pointer}
      button+button{border-top:1px solid rgba(255,255,255,.1)}
      button:active{background:rgba(255,255,255,.08)}
      .seg{display:flex;gap:4px;margin:12px;padding:4px;border-radius:14px;background:rgba(255,255,255,.08)}
      .seg button{height:44px;border:0;border-radius:10px;color:rgba(255,255,255,.7)}
      .seg button[aria-pressed=true]{background:#fff;color:#0F0F0F}
      .seg+button{border-top:1px solid rgba(255,255,255,.1)}
      @keyframes f{from{opacity:0}} @keyframes u{from{transform:translateY(120%)}}
      @media (prefers-reduced-motion:reduce){.dim,.box{animation:none}}
    </style><div class="dim"></div><div class="box" role="dialog" aria-label="Prototip menyusu">${seg}
      <button data-a="go">Davam et</button><button data-a="restart">Yenidən başla</button><button data-a="home">Prototiplər</button></div>`;
    const born = Date.now();   // menyunu açan barmaqlar qalxanda nəsə seçilməsin
    s.addEventListener("click", e => {
      if (Date.now() - born < 350) return;
      const a = e.target.dataset?.a, size = e.target.dataset?.size;
      if (size) { setSize(size); return hide(); }
      if (a === "home") location.replace(HOME);
      else if (a === "restart") { try { PleyerLib.wipe(localStorage); sessionStorage.clear(); } catch {} location.replace(location.pathname + "?t=" + Date.now()); }
      else if (a === "go" || e.target.className === "dim") hide();
    });
    document.documentElement.appendChild(host);
  }
})();
