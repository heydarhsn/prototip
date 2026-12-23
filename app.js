const $ = id => document.getElementById(id);
const standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let editing = false;

const say = text => { $("msg").textContent = text; $("msg").hidden = !text; };
const mb = n => n < 1e5 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
const day = t => { const d = new Date(t); return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

async function render() {
  const items = await PleyerDB.list();
  if (!items.length) editing = false;
  $("empty").hidden = items.length > 0;
  $("edit").hidden = !items.length;
  $("edit").textContent = editing ? "Hazırdır" : "Düzəlt";
  $("list").replaceChildren(...items.map(x => {
    const li = document.createElement("li"); li.className = "row";
    const open = document.createElement("button"); open.className = "open"; open.type = "button";
    const b = document.createElement("b"); b.textContent = x.title;
    const s = document.createElement("span"); s.textContent = `${x.name} · ${mb(x.size)} · ${day(x.addedAt)}`;
    open.append(b, s); open.onclick = () => start(x.id);
    li.append(open);
    if (editing) {
      const del = document.createElement("button"); del.className = "del"; del.type = "button"; del.textContent = "Sil";
      del.onclick = async () => { if (confirm(`«${x.title}» silinsin?`)) { await PleyerDB.remove(x.id); say(""); render(); } };
      li.append(del);
    }
    return li;
  }));
}

// Prototipi service worker verir: hazır deyilsə gözlə, alınmasa səbəbini de
async function ready() {
  if (!("serviceWorker" in navigator)) return false;
  if ((await navigator.serviceWorker.getRegistration())?.active) return true;
  say("Hazırlanır…");
  try { await navigator.serviceWorker.register("sw.js"); } catch { return false; }
  return Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 10000))]);
}

async function start(id) {
  if (!await ready()) return say("Prototip açılmadı. İnternetə qoşulub yenidən toxun.");
  PleyerLib.wipe(localStorage); sessionStorage.clear();   // hər açılış təmiz başlayır
  location.replace(`p/${id}/`);                   // replace: soldan sürüşdürmə siyahıya qaytarmasın
}

async function add(files) {
  $("add").classList.add("busy"); say("");
  const notes = [];
  for (const f of files) {
    try {
      const html = await f.text();
      if (!/<(!doctype html|html|head|body|script|div)[\s>]/i.test(html)) { notes.push(`«${f.name}» HTML fayl deyil.`); continue; }
      const r = await PleyerDB.save({ name: f.name, title: PleyerLib.titleOf(html, f.name), html });
      if (PleyerLib.externalFiles(html).length) notes.push(`«${r.title}» əlavə olundu, amma şəkilləri ayrıca qovluqdadır və görünməyəcək. Tək fayl kimi hazırlanmalıdır.`);
      else notes.push(`«${r.title}» ${r.replaced ? "yeniləndi" : "əlavə olundu"}.`);
    } catch (e) {
      notes.push(e?.name === "QuotaExceededError" ? `«${f.name}» üçün telefonda yer çatmır.` : `«${f.name}» əlavə olunmadı. Yenidən cəhd et.`);
    }
  }
  navigator.storage?.persist?.();
  say(notes.join(" ")); $("file").value = ""; $("add").classList.remove("busy");
  render();
}

$("file").onchange = e => { if (e.target.files.length) add([...e.target.files]); };
$("edit").onclick = () => { editing = !editing; render(); };

// iPhone-da Safari ilə Home Screen tətbiqinin yaddaşı ayrıdır: fayl yalnız quraşdırılmış tətbiqə əlavə olunur
if (ios && !standalone) $("install").hidden = false;
else { $("library").hidden = false; render().catch(() => say("Telefonun yaddaşı açılmadı. Tətbiqi bağlayıb yenidən aç.")); }

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => say("İnternetsiz rejim qurulmadı. İnternetə qoşulub tətbiqi yenidən aç."));
else say("Bu brauzer internetsiz rejimi dəstəkləmir.");
