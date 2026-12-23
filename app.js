const $ = id => document.getElementById(id);
const standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let editing = false, connected = false;

const say = text => { $("msg").textContent = text; $("msg").hidden = !text; };
const mb = n => n < 1e5 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
const day = t => { const d = new Date(t); return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

async function render() {
  const [items, mac] = await Promise.all([PleyerDB.list(), PleyerDB.mac()]);
  if (!items.length) editing = false;
  $("empty").hidden = items.length > 0;
  connected = !!mac;
  $("mac").hidden = !mac;
  $("connect").hidden = connected && !editing && items.length > 0; $("connect").textContent = mac ? "Mac-dan ayır" : "Mac-a qoş";
  $("edit").hidden = !items.length;
  $("edit").textContent = editing ? "Hazırdır" : "Düzəlt";
  $("list").replaceChildren(...items.map(x => {
    const li = document.createElement("li"); li.className = "row";
    const open = document.createElement("button"); open.className = "open"; open.type = "button";
    const b = document.createElement("b"); b.textContent = x.title;
    const s = document.createElement("span"); s.textContent = x.v ? [/v\d+(\.\d+)*/i.exec(x.name)?.[0], "Mac-dan", day(x.addedAt)].filter(Boolean).join(" · ") : `${x.name} · ${mb(x.size)} · ${day(x.addedAt)}`;
    open.append(b, s); open.onclick = () => start(x.id);
    li.append(open);
    if (editing) {
      const del = document.createElement("button"); del.className = "del"; del.type = "button"; del.textContent = "Sil";
      del.onclick = async () => { if (confirm(`«${x.title}» silinsin?`)) { await forget(x); say(""); render(); } };
      li.append(del);
    }
    return li;
  }));
}

// Kompüterdən gələn silinəndə yadda qalır, yoxsa bir saniyə sonra geri qayıdardı
async function forget(x) {
  const mac = x.v && await PleyerDB.mac();
  if (mac) await PleyerDB.setMac({ ...mac, removed: { ...mac.removed, [x.id]: x.v } });
  await PleyerDB.remove(x.id);
}

const macState = (on, text) => { $("mac").className = on ? "on" : ""; $("mac").textContent = text; };
const macStep = async () => {
  const mac = await PleyerDB.mac();
  if (!mac) return;
  try {
    const todo = PleyerLib.macDiff(await PleyerMac.remote(mac.url), await PleyerDB.list(), mac.removed);
    for (const x of todo) { macState(true, "Mac-dan yüklənir…"); await PleyerMac.pull(mac.url, x); await render(); }
    macState(true, "Mac qoşulub");
  } catch (e) {
    macState(false, e?.name === "QuotaExceededError" ? "Telefonda yer çatmır" : "Mac yoxdur, son versiyalar telefondadır");
    throw e;
  }
};
let macNow = () => {};

async function connect() {
  if (connected) { if (confirm("Mac-dan ayrılsın? Prototiplər telefonda qalacaq.")) { await PleyerDB.setMac(null); editing = false; render(); } return; }
  let text = "";   // clipboard toxunuşdan dərhal sonra oxunmalıdır (iOS)
  try { text = await navigator.clipboard.readText(); } catch {}
  if (!PleyerLib.macCode(text)) text = prompt("Mac-ın kodunu bura yapışdır") ?? "";
  if (!text) return;
  const url = PleyerLib.macCode(text);
  if (!url) return say("Kod düz deyil. Onu Mac-ın qoşulma səhifəsindən kopyala.");
  say("Mac axtarılır…");
  try { await PleyerMac.remote(url); } catch { return say("Mac tapılmadı. Eyni Wi-Fi-da olduğunu və sertifikatın yandığını yoxla."); }
  await PleyerDB.setMac({ url, removed: {} });
  say(""); macState(true, "Mac qoşulub"); await render(); macNow();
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
$("connect").onclick = connect;
$("edit").onclick = () => { editing = !editing; render(); };

// iPhone-da Safari ilə Home Screen tətbiqinin yaddaşı ayrıdır: fayl yalnız quraşdırılmış tətbiqə əlavə olunur
if (ios && !standalone) $("install").hidden = false;
else { $("library").hidden = false; macState(false, "Mac axtarılır…"); macNow = PleyerMac.watch(macStep); render().catch(() => say("Telefonun yaddaşı açılmadı. Tətbiqi bağlayıb yenidən aç.")); }

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => say("İnternetsiz rejim qurulmadı. İnternetə qoşulub tətbiqi yenidən aç."));
else say("Bu brauzer internetsiz rejimi dəstəkləmir.");
