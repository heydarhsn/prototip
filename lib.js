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

  const api = { titleOf, withPlayer, idFromPath, externalFiles };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PleyerLib = api;
})(typeof self !== "undefined" ? self : globalThis);
