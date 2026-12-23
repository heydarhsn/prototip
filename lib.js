// Saf funksiyalar: səhifə, service worker və testlər eyni faylı işlədir.
(function (root) {
  const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };

  function titleOf(html, fileName) {
    const end = html.search(/<\/head>|<body[\s>]|<svg[\s>]/i);
    const m = /<title[^>]*>([^<]*)<\/title>/i.exec(end < 0 ? html : html.slice(0, end));
    const title = m ? m[1].replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, k) => ENT[k]).replace(/\s+/g, " ").trim() : "";
    return title || fileName.replace(/\.html?$/i, "");
  }

  function withPlayer(html, tag) {
    const m = /<head(?:\s[^>]*)?>/i.exec(html) || /<html(?:\s[^>]*)?>/i.exec(html) || /<!doctype[^>]*>/i.exec(html);
    const at = m ? m.index + m[0].length : 0;
    return html.slice(0, at) + tag + html.slice(at);
  }

  function idFromPath(path, scope) {
    if (!path.startsWith(scope + "p/")) return null;
    const m = /^([a-z0-9]+)\/?$/.exec(path.slice(scope.length + 2));
    return m ? m[1] : null;
  }

  // Prototipin yanında ayrıca fayl (şəkil qovluğu, css) gözlədiyini tapır: telefonda onlar olmur.
  function externalFiles(html) {
    const found = new Set();
    const attr = /(?:src|href)=["'](?!data:|blob:|https?:|\/\/|#|\$\{)([^"'#]{1,200}\.(?:png|jpe?g|svg|webp|gif|css|js|woff2?|mp4))["']/gi;
    const dir = /["'](\.?\/?assets[\w-]*\/)["']/gi;
    for (const re of [attr, dir]) for (const m of html.matchAll(re)) found.add(m[1]);
    return [...found];
  }

  // [[css rəngi, opacity], …] yuxarıdan aşağıya → gözün gördüyü bir rəng (dibi ağ)
  function flatten(layers) {
    let out = [0, 0, 0], left = 1;
    for (const [css, opacity] of [...layers, ["rgb(255, 255, 255)", 1]]) {
      const m = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(css);
      if (!m) continue;
      const a = (m[4] === undefined ? 1 : +m[4]) * opacity;
      out = out.map((v, i) => v + left * a * m[i + 1]);
      left *= 1 - a;
      if (left < 0.004) break;
    }
    return `rgb(${out.map(Math.round).join(",")})`;
  }

  // Prototipin yaddaşını təmizləyir, istifadəçinin seçdiyi ölçü («Tam ekran» / «Real ölçü») qalır
  const SIZE = "pleyer-size";
  function wipe(store) {
    const v = store.getItem(SIZE);
    store.clear();
    if (v) store.setItem(SIZE, v);
  }

  // Kompüterə qoşulma kodu: <ad>.local:<port>/<24 simvol>. Yalnız yerli şəbəkə ünvanı qəbul olunur.
  function macCode(text) {
    const m = /(?:^|[\s/])([a-z0-9-]+\.local:\d{2,5}\/[a-f0-9]{24})(?![a-z0-9])/i.exec(String(text || ""));
    return m ? m[1].toLowerCase() : null;
  }
  const macItems = list => (Array.isArray(list) ? list : []).filter(x => x && /^m[a-f0-9]{8}$/.test(x.id) && /^[a-f0-9]{12}$/.test(x.v) && typeof x.name === "string");
  // Hansılar götürülməlidir: telefonda olmayan və ya versiyası fərqli olan. Silinən yalnız yeni versiyası çıxanda qayıdır.
  function macDiff(remote, local, removed = {}) {
    const have = new Map(local.map(x => [x.id, x.v]));
    return remote.filter(x => have.get(x.id) !== x.v && removed[x.id] !== x.v);
  }
  const pollDelay = miss => miss === 0 ? 1000 : miss <= 3 ? 2000 : 15000;

  const api = { titleOf, withPlayer, idFromPath, externalFiles, flatten, SIZE, wipe, macCode, macItems, macDiff, pollDelay };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PleyerLib = api;
})(typeof self !== "undefined" ? self : globalThis);
