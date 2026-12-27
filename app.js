"use strict";
/* Laboratorio Casorati — GitHub Pages + Supabase (RLS lato database).
   La publishable key è pubblica per design: la sicurezza è nelle policy RLS.
   Non inserire mai la chiave service_role in questo file. */
const SUPABASE_URL = "https://dzusojwmstgcjkczjlpk.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Sixz65P9OJqDy6Pg5_oXMQ_Js1fr8fb";
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const SITE_NAME = "Laboratorio Casorati";
/* Nome precedente: resta solo per migrare le configurazioni già salvate
   (pubblico/bozza/cache locale/import), che altrimenti lo mostrerebbero. */
const OLD_SITE_NAME = "Sculpture Lab";
function migrateSiteName(value) {
  const name = typeof value === "string" ? value.trim() : "";
  return !name || name.toLowerCase() === OLD_SITE_NAME.toLowerCase()
    ? SITE_NAME : name;
}
/* Categorie: indirizzi del Liceo Casorati + tecniche del laboratorio.
   Le chiavi storiche (gesso/filo/…) restano per compatibilità coi dati. */
const SCHOOL = {
  nome: 'Liceo Artistico, Musicale e Coreutico "Felice Casorati"',
  citta: "Novara",
  indirizzo: "Via Mario Greppi 18, 28100 Novara (NO)",
  sito: "https://www.liceodellearticasorati.edu.it/"
};
const CATEGORIES = {
  scultura: { sym: "⬢", label: "Scultura" },
  "arti-figurative": { sym: "✎", label: "Arti Figurative" },
  scenografia: { sym: "▣", label: "Scenografia" },
  architettura: { sym: "⌂", label: "Architettura e Ambiente" },
  design: { sym: "◆", label: "Design" },
  gesso: { sym: "△", label: "Gesso" },
  filo: { sym: "◈", label: "Filo & Armatura" },
  terracotta: { sym: "▢", label: "Terracotta" },
  assemblaggio: { sym: "○", label: "Assemblaggio" }
};
const BLOCK_TYPES = {
  testo: "Testo", immagine: "Immagine", galleria: "Galleria", video: "Video",
  pulsante: "Pulsante", opere: "Lista opere", timeline: "Timeline",
  contatti: "Contatti", annuncio: "Annunci", esposizione: "Esposizione",
  eventi: "Calendario eventi"
};

/* Icone SVG inline (currentColor, tratto 1.8): nessun font/emoji, nessuna libreria. */
const ICON_PATHS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  undo: '<path d="M8 5 4 9l4 4"/><path d="M4 9h9a7 7 0 0 1 0 14h-3"/>',
  redo: '<path d="m16 5 4 4-4 4"/><path d="M20 9h-9a7 7 0 0 0 0 14h3"/>',
  clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4a3 3 0 0 1 6 0"/><path d="m9.5 14 2 2 3.5-4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.6-3.4 3-5 6-5s5.4 1.6 6 5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6M18.5 15.4c1.5.7 2.4 2.2 2.7 4.6"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.8-.6-1.3-.6-2.1 0-1 .8-1.7 2-1.7H17a4.5 4.5 0 0 0 4.5-4.5C21.3 6.6 17.1 3 12 3Z"/><circle cx="7.5" cy="10" r="1.1" fill="currentColor" stroke="none"/><circle cx="11" cy="6.8" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="9" r="1.1" fill="currentColor" stroke="none"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15Z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-3.8 3.8-5.5 7.5-5.5s6.7 1.7 7.5 5.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="m4 4 16 16"/><path d="M10.6 6.1A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.3 3.7M6.6 8A16.6 16.6 0 0 0 2.5 12S6 18 12 18c1.5 0 2.9-.4 4.1-1"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.7-1.3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/><path d="M10 11v6M14 11v6"/>',
  pencil: '<path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4Z"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="m4 17 5-5 3.5 3.5L16 12l4 4"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10.5 5-3v9l-5-3"/>',
  play: '<path d="m7 4.5 12 7.5-12 7.5Z"/>',
  pause: '<path d="M7 4.5v15M17 4.5v15"/>',
  camera: '<path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
  chevUp: '<path d="m5 15 7-7 7 7"/>',
  chevDown: '<path d="m5 9 7 7 7-7"/>',
  chevLeft: '<path d="m15 5-7 7 7 7"/>',
  chevRight: '<path d="m9 5 7 7-7 7"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  front: '<path d="M12 3v10M7 8l5-5 5 5"/><path d="M4 17h16M4 21h16"/>',
  back: '<path d="M12 13V3M7 8l5 5 5-5"/><path d="M4 17h16M4 21h16"/>',
  type: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  gallery: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  button: '<rect x="3" y="8" width="18" height="8" rx="4"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  timeline: '<path d="M5 4v16"/><circle cx="5" cy="7" r="2"/><circle cx="5" cy="15" r="2"/><path d="M11 7h9M11 15h6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  megaphone: '<path d="m3 11 14-6v14L3 13Z"/><path d="M7 13v5a2 2 0 0 0 4 0v-3.5"/>',
  frame: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 15l5-5 3 3 3-3 5 5"/><circle cx="9" cy="8.5" r="1.3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z"/>',
  heart: '<path d="M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7Z"/>',
  bookmark: '<path d="M6 3.5h12V21l-6-4-6 4Z"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="5.5" r="2.5"/><circle cx="17" cy="18.5" r="2.5"/><path d="m8.2 10.8 6.6-4M8.2 13.2l6.6 4"/>',
  qr: '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M17.5 17.5H20V20"/>',
  home: '<path d="m4 11 8-7 8 7"/><path d="M6 9.5V20h12V9.5"/>',
  book: '<path d="M5 4a2 2 0 0 1 2-2h12v18H7a2 2 0 0 0-2 2Z"/><path d="M5 18a2 2 0 0 1 2-2h12"/>',
  move: '<path d="M12 3v18M3 12h18"/><path d="m8.5 6.5 3.5-3.5 3.5 3.5M8.5 17.5 12 21l3.5-3.5M6.5 8.5 3 12l3.5 3.5M17.5 8.5 21 12l-3.5 3.5"/>',
  grip: '<circle cx="9" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.3" fill="currentColor" stroke="none"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  save: '<path d="M5 3h11l5 5v13H5Z"/><path d="M8 3v5h8V3M8 21v-7h8v7"/>',
  send: '<path d="M21 3 10.5 13.5"/><path d="M21 3 14 21l-3.5-7.5L3 10Z"/>',
  logout: '<path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  shield: '<path d="M12 3 5 5.5V11c0 4.8 3 8.3 7 10 4-1.7 7-5.2 7-10V5.5Z"/><path d="m9 11.5 2 2 4-4.5"/>',
  printer: '<path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 13h10v8H7Z"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z"/>',
  ruler: '<rect x="3" y="9" width="18" height="7" rx="1.5"/><path d="M7 9v3M11 9v3M15 9v3"/>',
  mapPin: '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
  upload: '<path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 20h16"/>',
  download: '<path d="M12 4v12M6 10l6 6 6-6"/><path d="M4 20h16"/>',
  shareIos: '<path d="M12 15V4M8 7.5 12 3.5l4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v4h-4"/>',
  dots: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 21h8"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5A2.5 2.5 0 1 1 12 12.5V14"/><path d="M12 17.5v.01"/>',
  none: '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>'
};
const BLOCK_ICONS = {
  testo: "type", immagine: "image", galleria: "gallery", video: "video",
  pulsante: "button", opere: "grid", timeline: "timeline", contatti: "mail",
  annuncio: "megaphone", esposizione: "frame", eventi: "calendar"
};
const PICKABLE_ICONS = ["", "cube", "spark", "star", "heart", "image", "video",
  "type", "button", "grid", "calendar", "megaphone", "frame", "mail", "mapPin",
  "clock", "shield", "ruler", "palette", "book", "link", "check", "layers"];
function icon(name, cls) {
  const path = ICON_PATHS[name] || ICON_PATHS.cube;
  return `<svg class="ic ${cls || ""}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
}
function iconLabel(name, label) { return icon(name) + `<span>${escapeHtml(label)}</span>`; }
/* Icona con piccola etichetta sotto: ogni pulsante-icona dice cosa fa. */
function iconBtn(name, label) {
  return icon(name) + `<span class="ic-label">${escapeHtml(label)}</span>`;
}

const DIFFICULTIES = {
  principiante: "Principiante", intermedio: "Intermedio", avanzato: "Avanzato"
};
const DEFAULT_SAFETY = "Lavora con guanti e occhiali quando tagli, limi o versi materiali. " +
  "Tieni il banco pulito, riponi gli attrezzi taglienti e chiedi al docente prima di usare forno, seghe o solventi.";
const GOOGLE_FONTS = ["Syne", "Space Grotesk", "JetBrains Mono", "Inter",
  "Playfair Display", "Archivo", "DM Sans", "Libre Baskerville", "Montserrat", "Lora"];
const CONFIGURED = /^https:\/\/.+\.supabase\.co$/.test(SUPABASE_URL) &&
  SUPABASE_PUBLISHABLE_KEY.length > 20;

const $ = (id) => document.getElementById(id);
/* Prestazioni: coalescenza rAF per pointermove (drag/resize/lightbox/carosello):
   si applica solo l'ultima posizione per frame, niente lavoro duplicato. */
function rafCoalesce(fn) {
  let raf = 0, lastArgs = null;
  const run = () => { raf = 0; const a = lastArgs; lastArgs = null; if (a) fn(...a); };
  const wrapped = (...args) => { lastArgs = args; if (!raf) raf = requestAnimationFrame(run); };
  wrapped.flush = () => { if (raf) { cancelAnimationFrame(raf); run(); } };
  wrapped.cancel = () => { if (raf) cancelAnimationFrame(raf); raf = 0; lastArgs = null; };
  return wrapped;
}
const reducedMotionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
const prefersReducedMotion = () => reducedMotionMq.matches;
/* Scrive nel DOM solo se il valore cambia davvero (niente mutazioni a vuoto). */
function setText(el, txt) { if (el && el.textContent !== String(txt)) el.textContent = txt; }
const clone = (o) => JSON.parse(JSON.stringify(o));
const uid = (p) => p + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function safeUrl(u) {
  const s = String(u || "").trim();
  if (/^https?:\/\//i.test(s) || s.startsWith("#") || s.startsWith("data:image/") ||
      s.startsWith("data:video/") || s.startsWith("blob:") || s.startsWith("//") ||
      /^\.?\/[\w./%~-]+$/.test(s) || /^[\w][\w./%~-]*\.(?:png|jpe?g|webp|gif|svg|mp4|webm|mov|m4v)(?:\?.*)?$/i.test(s)) return s;
  return "#";
}
function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast"; el.textContent = msg;
  $("toast-stack").appendChild(el);
  setTimeout(() => el.remove(), 3600);
}
/* Scritture localStorage sempre protette: quota piena o Safari in
   navigazione privata non devono interrompere il flusso. */
function safeSet(key, value) {
  try { localStorage.setItem(key, value); return true; } catch (_) { return false; }
}
/* Rete di sicurezza globale: un errore JS imprevisto mostra un avviso
   con Ricarica invece di lasciare la pagina silenziosamente ferma.
   Stesso errore = un solo avviso (niente raffica di toast). */
const seenGlobalErrors = new Set();
function globalErrorNotice(msg) {
  const key = String(msg || "errore").slice(0, 160);
  if (seenGlobalErrors.has(key)) return;
  seenGlobalErrors.add(key);
  try {
    const stack = $("toast-stack");
    if (!stack || document.querySelector("[data-global-error]")) return;
    const el = document.createElement("div");
    el.className = "toast toast-error"; el.dataset.globalError = "1";
    el.innerHTML = "<span>Qualcosa non ha funzionato. </span>" +
      '<button type="button" class="btn btn-sm btn-alt">Ricarica</button>';
    el.querySelector("button").onclick = () => location.reload();
    stack.appendChild(el);
    setTimeout(() => el.remove(), 12000);
  } catch (_) { /* mai far fallire il gestore d'errori */ }
}
window.addEventListener("error", (e) => {
  if (e?.target && e.target !== window) return; /* img/script falliti: già gestiti */
  globalErrorNotice(e?.message);
});
window.addEventListener("unhandledrejection", (e) => {
  globalErrorNotice(e?.reason?.message || e?.reason);
});
/* Anti-spam lato client (il limite vero è nel DB, sezione 12):
   commenti max 1 ogni 5s, like/salva max 20 azioni al minuto. */
const rateHits = new Map();
function rateLimited(key, max, windowMs) {
  const now = Date.now();
  const hits = (rateHits.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) { rateHits.set(key, hits); return true; }
  hits.push(now); rateHits.set(key, hits); return false;
}
/* Cestino locale anti-eliminazione-accidentale (gratis, nessun DB nuovo):
   prima di eliminare opera/elemento/pagina/evento/foto carosello se ne
   salva una copia in localStorage di QUESTO browser (max 50 voci).
   Ripristino da Studio -> Backup · Cestino. Limiti onesti: non è un
   backup cloud (altro dispositivo = cestino vuoto), le opere tornano
   come bozza da ripubblicare e commenti/like non si recuperano. */
const TRASH_KEY = "laboratorio_casorati_cestino_v1";
const TRASH_MAX = 50;
function trashLoad() {
  try {
    const v = JSON.parse(localStorage.getItem(TRASH_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => x && x.tipo && x.payload) : [];
  } catch (_) { return []; }
}
function trashSave(list) {
  let items = list.slice(0, TRASH_MAX);
  for (;;) {
    if (safeSet(TRASH_KEY, JSON.stringify(items))) return true;
    if (!items.length) return false;
    items = items.slice(0, Math.floor(items.length / 2)); /* quota piena: tieni i recenti */
  }
}
function trashAdd(tipo, titolo, payload) {
  const entry = { id: uid("trash"), tipo, titolo: String(titolo || "Senza titolo"),
    eliminato_il: new Date().toISOString(),
    da: state.user?.email || "", payload: clone(payload) };
  const ok = trashSave([entry, ...trashLoad()]);
  if (!ok) toast("Cestino locale pieno: copia di sicurezza non salvata.");
  return ok;
}
function trashRemove(id) { trashSave(trashLoad().filter((x) => x.id !== id)); }
function artSvg(bg, a, b, caption, mode) {
  let geo;
  if (mode === "arch") {
    geo = `<rect width="800" height="500" fill="${a}"/><path d="M140 450 L140 215 A135 135 0 0 1 410 215 L410 450 Z" fill="${bg}" stroke="#111" stroke-width="10"/><rect x="465" y="105" width="220" height="220" fill="${b}" stroke="#111" stroke-width="10"/>`;
  } else if (mode === "blocks") {
    geo = `<rect width="800" height="500" fill="${b}"/><rect x="95" y="95" width="270" height="295" fill="${a}" stroke="#111" stroke-width="10"/><circle cx="545" cy="245" r="130" fill="${bg}" stroke="#111" stroke-width="10"/>`;
  } else {
    geo = `<rect width="800" height="500" fill="${bg}"/><circle cx="560" cy="235" r="150" fill="${a}" stroke="#111" stroke-width="10"/><polygon points="110,420 300,90 490,420" fill="${b}" stroke="#111" stroke-width="10"/>`;
  }
  const cap = String(caption).replace(/[<>&"]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">${geo}<rect x="28" y="426" width="744" height="46" fill="#111"/><text x="44" y="456" fill="#ffd400" font-family="monospace" font-size="21" font-weight="bold">${cap}</text></svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}
/* Livelli (z-index): ogni blocco ha `livello` (1 = fondo, valori alti = sopra).
   Config vecchie senza il campo: l'ordine nell'array fa da ordine di livello. */
function blockLayerValue(blk, idx) {
  const v = Number(blk?.livello);
  return Number.isFinite(v) && v > 0 ? v : idx + 1;
}
function ensureLayers(page) {
  if (!page || !Array.isArray(page.blocchi)) return page;
  page.blocchi
    .map((blk, i) => ({ blk, i, v: blockLayerValue(blk, i) }))
    .sort((a, b) => a.v - b.v || a.i - b.i)
    .forEach((e, pos) => { e.blk.livello = pos + 1; });
  return page;
}
/* Blocchi dal più alto (in primo piano) al più basso, per il pannello Livelli. */
function blocksByLayer(page) {
  ensureLayers(page);
  return [...(page?.blocchi || [])].sort((a, b) => b.livello - a.livello);
}
/* Metadati tutorial (nel JSON contenuto: nessuna colonna nuova nel DB).
   Retrocompatibile: i tutorial vecchi senza questi campi danno valori vuoti. */
function asList(v) {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  return String(v || "").split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
}
function tutorialMeta(c) {
  c = c || {};
  return {
    difficolta: DIFFICULTIES[c.difficolta] ? c.difficolta : "",
    tempo_minuti: Number(c.tempo_minuti) > 0 ? Math.round(Number(c.tempo_minuti)) : 0,
    materiali: asList(c.materiali),
    tecniche: asList(c.tecniche),
    sicurezza: String(c.sicurezza || "").trim(),
    classe: String(c.classe || "").trim(),
    anno: String(c.anno_scolastico || c.anno || "").trim()
  };
}

/* Media tutorial: tollera strutture vecchie/alternative (stringa URL,
   {url}, cover/steps) e normalizza sempre in {tipo,src}. */
function normalizeMedia(m) {
  if (!m) return { tipo: "image", src: "" };
  if (typeof m === "string") m = { src: m };
  const src = String(m.src || m.url || m.href || m.path || "").trim();
  const rawTipo = String(m.tipo || m.type || "").toLowerCase();
  const tipo = rawTipo === "video" || /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(src)
    ? "video" : "image";
  const thumb = String(m.thumb || "").trim();
  return { ...m, tipo, src, ...(thumb ? { thumb } : {}) };
}
/* Anteprima leggera (thumb, lato lungo ~800px) per liste/carte/carousel:
   l'originale resta in src e si usa per lightbox, palco grande, download
   e stampa. Foto vecchie senza thumb: si usa src (cache SW aiuta). */
const thumbSrc = (m) => (m && (m.thumb || m.src)) || "";
/* Solo per il nostro Storage (ACAO:* verificato): crossorigin rende la
   risposta leggibile dal service worker, che la mette in cache. */
const corsAttr = (url) => /\.supabase\.co\//.test(String(url || ""))
  ? ' crossorigin="anonymous"' : "";
const thumbFallback = (m) => (m?.thumb && m.thumb !== m.src)
  ? ` data-full="${escapeHtml(safeUrl(m.src))}" onerror="this.onerror=null;this.src=this.dataset.full"` : "";
/* Media di una fase: SEMPRE un array (più foto e più video nella
   stessa Fase, in ordine). Dati vecchi con un solo media
   ({media:{...}}, stringa, immagine/video/src) vengono letti come
   array di uno: compatibilità totale, al salvataggio si scrive
   l'array. */
function normalizeMediaList(raw) {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return list.map(normalizeMedia).filter((m) => m.src);
}
function stepMediaList(step) {
  if (!step || typeof step === "string") return [];
  return normalizeMediaList(step.media ?? step.medias ?? step.immagini ??
    step.immagine ?? step.image ?? step.video ?? step.src ?? step.url);
}
function contentSteps(c) {
  const raw = Array.isArray(c?.passi) ? c.passi
    : Array.isArray(c?.steps) ? c.steps
    : Array.isArray(c?.fasi) ? c.fasi : [];
  return raw.map((s) => {
    if (typeof s === "string") return { testo: s, media: [] };
    return { ...s, testo: s.testo || s.text || s.descrizione || "",
      media: stepMediaList(s) };
  });
}
function allStepMedia(c) {
  return contentSteps(c).flatMap((s, i) =>
    s.media.map((m) => ({ ...m, fase: i + 1 })));
}
/* Copertina: una sola foto. Senza foto di copertina usa la prima foto delle
   fasi; un vecchio video di copertina/fase resta solo come ultimo fallback,
   così un'opera pubblicata non resta mai senza immagine in home/dettaglio. */
function coverMedia(c) {
  const cover = normalizeMedia(c?.copertina || c?.cover || c?.immagine || c?.image);
  if (cover.src && cover.tipo === "image") return cover;
  const flat = allStepMedia(c);
  const firstImage = flat.find((m) => m.tipo === "image");
  if (firstImage) return firstImage;
  if (cover.src) return cover;
  return flat[0] || cover;
}

function formatTempo(min) {
  if (!min) return "";
  if (min < 60) return min + " min";
  const h = Math.floor(min / 60), m = min % 60;
  return h + " h" + (m ? " " + m + " min" : "");
}
function currentSchoolYear() {
  const now = new Date();
  const y = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  return y + "/" + String(y + 1).slice(2);
}
function blockShortTitle(blk) {
  const c = blk.contenuto || {};
  const t = String(c.titolo || c.etichetta || c.testo || "").trim();
  return t || BLOCK_TYPES[blk.tipo] || blk.tipo;
}
function emptyBlock(tipo) {
  return {
    id: uid("blk"), tipo, visibile: true, bloccato: false, x: 0, y: 0, livello: 0,
    dimensione: { larghezza: 100, scala: 1 }, /* % pagina + fattore font/media */
    stile: { bg: "", colore: "", fontSize: "", padding: "", fontFamily: "", css: "" },
    contenuto: {
      tag: "", titolo: BLOCK_TYPES[tipo] || tipo, testo: "", etichetta: "Apri", icona: "",
      url: "", azione: "nessuna", src: "", didascalia: "",
      immagini: [], eventi: [], items: [], solo_evidenza: false
    }
  };
}
function defaultSiteConfig() {
  const hero = emptyBlock("testo");
  hero.contenuto = { ...hero.contenuto, tag: 'LICEO "FELICE CASORATI" · NOVARA // LABORATORIO DI SCULTURA',
    titolo: "FORMA, MATERIA & ARCHITETTURA DELLO SPAZIO",
    testo: "Tutorial e opere degli studenti del Liceo Artistico, Musicale e Coreutico \"Felice Casorati\" di Novara: Arti Figurative, Scenografia, Architettura e Ambiente, Design. Calchi in gesso, armature in filo, rilievi in terracotta e composizioni tridimensionali." };
  const ann = emptyBlock("annuncio");
  ann.contenuto = { ...ann.contenuto, titolo: "Avvisi & mostre in corso",
    items: [{ testo: "Mostra del laboratorio aperta: scansiona il QR code su ogni opera per la guida espositiva.", inizio: "", fine: "" }] };
  const opere = emptyBlock("opere");
  opere.contenuto = { ...opere.contenuto, titolo: "Opere & tutorial" };
  const eventi = emptyBlock("eventi");
  eventi.contenuto = { ...eventi.contenuto, titolo: "Attività & mostre" };
  const in14 = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const cfg = {
    nome_sito: SITE_NAME,
    footer: SITE_NAME + ' · Liceo Artistico, Musicale e Coreutico "Felice Casorati" · Via Mario Greppi 18, 28100 Novara (NO)',
    tema: "chiaro", font: "Syne",
    colori: { primario: "#e62e2d", secondario: "#ffd400", terziario: "#1d4ed8" },
    pagine: [
      { id: "page-home", titolo: "Home", menu: true, blocchi: [hero, ann, opere, eventi] }
    ],
    footer_links: [{ etichetta: "Sito della scuola", url: SCHOOL.sito }],
    sicurezza_default: DEFAULT_SAFETY,
    carosello: [], /* foto home caricate dall'admin: {id,src,tipo,titolo,testo} */
    eventi: [{ id: "evt-demo", titolo: "Mostra del laboratorio di scultura",
      data: in14, ora: "17:00", luogo: "Via Mario Greppi 18, 28100 Novara (NO)",
      descrizione: "Opere degli studenti con guida espositiva tramite QR code.",
      tutorial_id: "" }]
  };
  cfg.pagine.forEach((p) => ensureLayers(p));
  return cfg;
}
/* Opere di esempio rimosse: offline si mostra solo la copia vera in cache. */
const state = {
  sb: null, demo: !CONFIGURED, configError: "", accessToken: null,
  user: null, profile: null,
  sitePublic: defaultSiteConfig(), siteDraft: null, savedDraftJson: null,
  editing: false, previewDraft: false, dragMode: false,
  layersOpen: false, layersCollapsed: false, panelSide: "right", panelWidth: 320, filtersOpen: false,
  loading: true, onlyBookmarks: false, onlyLikes: false, bottomTab: "home",
  filters: { materiale: "", tecnica: "", classe: "", anno: "", difficolta: "" }, sort: "recenti",
  pageId: null, selectedBlockId: null, undoStack: [], redoStack: [],
  tutorials: [], myLikes: new Set(), myBookmarks: new Set(),
  notifications: [], users: [], versions: [], logs: [],
  drawerId: null, drawerPushed: false, offline: false, cachedAt: null,
  lockTimer: null, otherLock: null
};
const isApproved = () => Boolean(state.profile?.approvato);
const isReviewer = () => isApproved() && state.profile.ruolo === "revisore";
const isSuper = () => isApproved() && state.profile.ruolo === "super";
const canModerate = () => isReviewer() || isSuper();
function hasPermesso(k) {
  if (isSuper()) return true;
  if (isReviewer()) return state.profile.permessi?.[k] === true;
  return false;
}
const canEditSite = () => isSuper() || hasPermesso("annunci") || hasPermesso("esposizione");
function activeConfig() {
  return (state.editing || state.previewDraft) && state.siteDraft ? state.siteDraft : state.sitePublic;
}
function currentPage() {
  const cfg = activeConfig();
  return cfg.pagine.find((p) => p.id === state.pageId) || cfg.pagine[0];
}
function contentOf(t) {
  if (canModerate() || (state.user && t.author_id === state.user.id)) {
    if (t.stato !== "approvato" && t.bozza) return t.bozza;
  }
  return t.pubblico || t.bozza || {};
}
function canEditTutorial(t) {
  return canModerate() || (isApproved() && state.user && t.author_id === state.user.id);
}


/* Autocontrollo versione: se online c'e una versione piu recente di quella
   caricata (cache vecchia su iPad/telefono), svuota le cache e ricarica
   UNA volta sola (guardia in sessionStorage, niente loop). */
const APP_VERSION = "20261227b";
async function checkForNewVersion() {
  if (!location.protocol.startsWith("http")) return;
  try {
    const res = await fetch(location.pathname + "?check=" + Date.now(), { cache: "no-store" });
    if (!res.ok) return;
    const html = await res.text();
    const m = html.match(/styles\.css\?v=([\w-]+)/);
    if (!m || m[1] === APP_VERSION) return;
    if (sessionStorage.getItem("sl-version-reload") === m[1]) return;
    sessionStorage.setItem("sl-version-reload", m[1]);
    if ("caches" in window) {
      /* Solo la shell vecchia: la cache foto resta (nomi immutabili). */
      const keys = await caches.keys();
      await Promise.all(keys
        .filter((k) => k.startsWith("laboratorio-casorati-shell-"))
        .map((k) => caches.delete(k)));
    }
    location.reload();
  } catch (_) { /* offline: si continua con la versione caricata */ }
}

/* AudioContext condiviso, sbloccato al primo gesto dell'utente: su iPad
   Safari un contesto creato fuori dal gesto resta "suspended" e la
   compressione video perdeva l'audio. Crearlo/resumerlo al tocco lo
   tiene "running" quando poi si carica un video. */
let sharedAudioCtx = null;
function unlockAudio() {
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state !== "running") {
      Promise.resolve(sharedAudioCtx.resume()).catch(() => {});
    }
  } catch (_) { /* la compressione riproverà / caricherà l'originale */ }
}
async function init() {
  if (window.__sbReady) { try { await window.__sbReady; } catch (_) {} }
  ["pointerdown", "touchend", "click"].forEach((ev) =>
    document.addEventListener(ev, unlockAudio, { passive: true, capture: true }));
  buildFilters();
  bindChrome();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").then((reg) => {
      reg.update().catch(() => {});
      /* App dalla schermata Home (specie iOS): riaprirla spesso
         riprende la pagina sospesa senza ricaricare. A ogni ritorno
         in primo piano si ricontrolla: SW nuovo -> ricarica una
         volta sola; versione nuova sul server -> idem. Niente
         bisogno di cancellare e ricreare l'icona. */
      let lastCheck = 0;
      const recheck = () => {
        if (document.visibilityState === "hidden") return;
        const now = Date.now();
        if (now - lastCheck < 60000) return;
        lastCheck = now;
        reg.update().catch(() => {});
        checkForNewVersion();
      };
      document.addEventListener("visibilitychange", recheck);
      window.addEventListener("pageshow", recheck);
      window.addEventListener("focus", recheck);
    }).catch(() => {});
    let swReloaded = false;
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      /* Prima installazione: niente ricarica, non c'e' versione vecchia. */
      if (!hadController || swReloaded) return;
      if (sessionStorage.getItem("sl-sw-reload") === APP_VERSION) return;
      swReloaded = true;
      sessionStorage.setItem("sl-sw-reload", APP_VERSION);
      location.reload();
    });
  }
  checkForNewVersion();
  applyCachedSiteConfig(); /* config in cache: home subito, refresh in background */
  state.pageId = activeConfig().pagine[0]?.id;
  renderAll(); /* scheletro di caricamento finché i dati non arrivano */
  if (CONFIGURED && window.supabase) {
    try {
      state.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
      state.demo = false;
    } catch (e) { state.demo = true; state.configError = String(e.message || e); }
  } else if (CONFIGURED && !window.supabase) {
    state.demo = true; state.configError = "Libreria Supabase non caricata.";
  }
  if (state.demo) {
    state.offline = true;
    if (!state.tutorials.length) loadCachedPublished();
    showConfigBanner();
  } else {
    await loadAll();
    state.sb.auth.onAuthStateChange(async (_ev, session) => {
      const newId = session?.user?.id || null;
      /* Passa la sessione dell'evento: niente getSession() in più, e loadAll
         deduplica con l'eventuale chiamata esplicita del login. */
      if (newId !== (state.user?.id || null)) { await loadAll(session); renderAll(); }
    });
  }
  state.loading = false;
  if (!activeConfig().pagine.some((p) => p.id === state.pageId)) {
    state.pageId = activeConfig().pagine[0]?.id;
  }
  renderAll();
  routeFromHash();
  window.addEventListener("hashchange", routeFromHash);
  window.addEventListener("popstate", routeFromHash);
}
/* Offline onesto: niente opere finte. L'ultima lista pubblicata vista
   su questo dispositivo resta in cache (sola lettura); senza cache si
   mostra uno stato vuoto chiaro. Il dettaglio tecnico (config/schema)
   lo vedono solo revisori/super, non gli studenti. */
const PUBLISHED_CACHE_KEY = "sl-published-cache-v1";
function cachePublished() {
  try {
    const items = state.tutorials.filter((t) => t.pubblico).map((t) => ({
      id: t.id, pubblico: t.pubblico, in_evidenza: !!t.in_evidenza,
      aggiornato: t.aggiornato || null,
      likes_count: t.likes_count || 0, comments_count: t.comments_count || 0,
      bookmarks_count: t.bookmarks_count || 0 }));
    if (items.length) safeSet(PUBLISHED_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), items }));
  } catch (_) { /* storage pieno: la copia offline semplicemente manca */ }
}
function loadCachedPublished() {
  try {
    const raw = JSON.parse(localStorage.getItem(PUBLISHED_CACHE_KEY) || "null");
    if (!raw?.items?.length) return false;
    state.cachedAt = raw.savedAt || null;
    state.tutorials = raw.items.map((t) => ({ ...t, author_id: null,
      bozza: null, stato: "approvato", nota: null }));
    return true;
  } catch (_) { return false; }
}
function showConfigBanner() {
  const b = $("config-banner");
  b.classList.remove("hidden");
  const admin = canModerate() || isSuper();
  const when = state.cachedAt
    ? " Ultima copia salvata: " + new Date(state.cachedAt).toLocaleString("it-IT") + "." : "";
  const msg = admin
    ? "Connessione a Supabase non riuscita" +
      (state.configError ? " (" + state.configError + ")" : "") +
      ". Controlla rete, URL/publishable key in app.js e supabase/schema.sql." + when
    : state.tutorials.length
      ? "Connessione non disponibile: stai vedendo l'ultima copia salvata su questo dispositivo, in sola lettura." + when + " Riprova più tardi per i contenuti aggiornati."
      : "Connessione non disponibile e nessuna copia salvata su questo dispositivo. Riprova più tardi.";
  b.innerHTML = `<span>${escapeHtml(msg)}</span>
    <button type="button" class="btn btn-sm btn-alt" data-retry-conn>${icon("refresh")}<span>Riprova</span></button>`;
  b.querySelector("[data-retry-conn]").onclick = () => location.reload();
}
function hideConfigBanner() { $("config-banner")?.classList.add("hidden"); }
/* Cache locale (solo per rendere subito; il server resta la fonte vera):
   config del sito e profilo dell'ultimo utente su questo dispositivo. */
function applyCachedSiteConfig() {
  try {
    const raw = localStorage.getItem("sl-site-config-cache");
    if (!raw) return;
    const cfg = JSON.parse(raw);
    if (cfg?.pagine?.length) state.sitePublic = normalizeConfig(cfg);
  } catch (_) { /* cache corrotta: si usa il default */ }
}
function cachedProfile(userId) {
  try {
    const raw = localStorage.getItem("sl-profile-cache");
    const c = raw ? JSON.parse(raw) : null;
    return c && c.id === userId ? c : null;
  } catch (_) { return null; }
}
function cacheProfile() {
  try {
    if (state.profile) safeSet("sl-profile-cache", JSON.stringify(state.profile));
    else localStorage.removeItem("sl-profile-cache");
  } catch (_) {}
}
/* Deduplica: login esplicito + evento auth chiedono lo stesso loadAll quasi
   insieme; prima partivano DUE giri completi di richieste in parallelo. */
let loadAllInFlight = null; /* {key, promise} */
function loadAll(sessionHint) {
  const key = sessionHint === undefined ? "?" : (sessionHint?.user?.id || "guest");
  if (loadAllInFlight) {
    if (loadAllInFlight.key === key || loadAllInFlight.key === "?")
      return loadAllInFlight.promise;
    return loadAllInFlight.promise.then(() => loadAll(sessionHint));
  }
  const promise = doLoadAll(sessionHint)
    .finally(() => { if (loadAllInFlight?.promise === promise) loadAllInFlight = null; });
  loadAllInFlight = { key, promise };
  return promise;
}
async function doLoadAll(sessionHint) {
  try {
    const session = sessionHint !== undefined ? sessionHint
      : (await state.sb.auth.getSession()).data.session;
    state.user = session?.user || null;
    state.accessToken = session?.access_token || null;
    /* Profilo in cache: UI da loggato subito, poi il refresh lo conferma. */
    state.profile = state.user ? cachedProfile(state.user.id) : null;
    /* In parallelo: profilo + config sito + opere pubbliche/statistiche.
       Prima erano 4-5 attese in fila. */
    const profileP = state.user
      ? state.sb.from("profiles").select("*").eq("id", state.user.id).maybeSingle()
      : Promise.resolve({ data: null });
    const cfgP = state.sb.from("site_config").select("config")
      .eq("id", "pubblico").maybeSingle();
    const pubsP = Promise.all([
      state.sb.from("pubblicati").select("*").order("aggiornato", { ascending: false }),
      state.sb.from("tutorial_stats").select("*")
    ]);
    const { data: profileData } = await profileP;
    if (state.user) {
      state.profile = profileData || null;
      cacheProfile();
      if (localStorage.getItem("sculpture_pending_profile")) {
        await completePendingProfile(); cacheProfile();
      }
    }
    /* Appena noto il profilo: le mie opere + like/salvati/notifiche in parallelo
       mentre config e opere pubbliche stanno ancora arrivando. */
    const mineP = isApproved()
      ? state.sb.from("tutorials").select("*").order("aggiornato", { ascending: false })
      : Promise.resolve({ data: [] });
    const personalP = loadPersonal();
    const [{ data: cfgRow, error: cfgErr }, [pubsRes, statsRes], mineRes] =
      await Promise.all([cfgP, pubsP, mineP]);
    if (cfgErr) throw cfgErr;
    if (cfgRow?.config?.pagine?.length) {
      state.sitePublic = normalizeConfig(cfgRow.config);
      try { safeSet("sl-site-config-cache", JSON.stringify(state.sitePublic)); }
      catch (_) {}
    }
    if (pubsRes.error) throw pubsRes.error;
    applyTutorials(pubsRes.data, statsRes.data, mineRes.data);
    state.offline = false; state.demo = false; hideConfigBanner();
    cachePublished();
    await personalP;
  } catch (e) {
    console.warn("Caricamento Supabase fallito:", e);
    state.demo = true; state.offline = true;
    state.configError = e.message || "richiesta fallita (schema non ancora eseguito?)";
    if (!state.tutorials.length) loadCachedPublished();
    showConfigBanner();
  }
}
function normalizeConfig(cfg) {
  const def = defaultSiteConfig();
  const out = { ...def, ...cfg, colori: { ...def.colori, ...(cfg.colori || {}) } };
  if (!Array.isArray(out.pagine) || !out.pagine.length) out.pagine = def.pagine;
  /* Pagina Mostra & QR rimossa (2026-12-25): via anche dalle config già
     pubblicate/bozze in cache, insieme ai pulsanti "guida mostra" e ai
     link footer che la puntavano. QR opera e #esposizione= restano. */
  out.pagine = out.pagine.filter((pg) => pg && pg.id !== "page-mostra");
  if (!out.pagine.length) out.pagine = def.pagine;
  for (const pg of out.pagine) {
    if (Array.isArray(pg.blocchi))
      pg.blocchi = pg.blocchi.filter((b) => !(b?.tipo === "pulsante" && b?.contenuto?.azione === "esposizione"));
  }
  if (!Array.isArray(out.footer_links)) out.footer_links = [];
  if (!Array.isArray(out.eventi)) out.eventi = [];
  if (!Array.isArray(out.carosello)) out.carosello = [];
  out.carosello = out.carosello.filter((x) => x && x.src).map((x) => ({
    id: x.id || uid("car"), src: String(x.src), thumb: String(x.thumb || ""),
    nome: String(x.nome || ""), tipo: x.tipo === "video" ? "video" : "image",
    titolo: String(x.titolo || ""), testo: String(x.testo || "")
  }));
  /* Rinominato in Laboratorio Casorati: le config salvate col vecchio nome
     vengono migrate qui, a ogni caricamento, senza toccare un nome
     personalizzato diverso. Al prossimo Salva/Pubblica dell'admin il nuovo
     nome viene anche scritto nella bozza/pubblico su Supabase. */
  out.nome_sito = migrateSiteName(out.nome_sito ?? out.nome);
  if (typeof out.footer !== "string" || !out.footer.trim() ||
      out.footer === OLD_SITE_NAME + " · Bauhaus & Memphis Studio") {
    out.footer = def.footer;
  } else {
    out.footer = out.footer.replace(/^\s*Sculpture Lab(?=\s*·)/i, SITE_NAME);
  }
  out.footer_links = out.footer_links.filter((l) => !/page-mostra|mostra\s*&\s*qr/i.test(String(l?.url || "") + " " + String(l?.etichetta || "")));
  if (!out.footer_links.length) out.footer_links = def.footer_links;
  if (typeof out.sicurezza_default !== "string") out.sicurezza_default = DEFAULT_SAFETY;
  for (const p of out.pagine) {
    if (!Array.isArray(p.blocchi)) p.blocchi = [];
    ensureLayers(p); /* retrocompatibilità: assegna livello alle config vecchie */
  }
  return out;
}
function applyTutorials(pubs, stats, mine) {
  const statMap = new Map((stats || []).map((s) => [s.tutorial_id, s]));
  const byId = new Map();
  for (const p of pubs || []) {
    byId.set(p.id, { id: p.id, author_id: null, bozza: null, pubblico: p.pubblico,
      stato: "approvato", nota: null, in_evidenza: p.in_evidenza,
      likes_count: statMap.get(p.id)?.likes_count || 0,
      comments_count: statMap.get(p.id)?.comments_count || 0,
      bookmarks_count: statMap.get(p.id)?.bookmarks_count || 0,
      aggiornato: p.aggiornato || null });
  }
  for (const t of mine || []) {
    const prev = byId.get(t.id);
    byId.set(t.id, { ...t,
      likes_count: prev?.likes_count ?? statMap.get(t.id)?.likes_count ?? 0,
      comments_count: prev?.comments_count ?? statMap.get(t.id)?.comments_count ?? 0,
      bookmarks_count: prev?.bookmarks_count ?? statMap.get(t.id)?.bookmarks_count ?? 0 });
  }
  state.tutorials = [...byId.values()];
}
async function loadTutorials() {
  const [pubsRes, statsRes, mineRes] = await Promise.all([
    state.sb.from("pubblicati").select("*").order("aggiornato", { ascending: false }),
    state.sb.from("tutorial_stats").select("*"),
    isApproved()
      ? state.sb.from("tutorials").select("*").order("aggiornato", { ascending: false })
      : Promise.resolve({ data: [] })
  ]);
  if (pubsRes.error) throw pubsRes.error;
  applyTutorials(pubsRes.data, statsRes.data, mineRes.data);
}
async function loadPersonal() {
  state.myLikes = new Set(); state.myBookmarks = new Set(); state.notifications = [];
  if (!state.user || !isApproved()) return;
  const [likes, marks, notes] = await Promise.all([
    state.sb.from("tutorial_likes").select("tutorial_id").eq("user_id", state.user.id),
    state.sb.from("tutorial_bookmarks").select("tutorial_id").eq("user_id", state.user.id),
    state.sb.from("notifications").select("*").eq("user_id", state.user.id)
      .order("creato", { ascending: false }).limit(50)
  ]);
  (likes.data || []).forEach((r) => state.myLikes.add(r.tutorial_id));
  (marks.data || []).forEach((r) => state.myBookmarks.add(r.tutorial_id));
  state.notifications = notes.data || [];
  /* Non ingoiare gli errori: se tabelle/policy like-salvataggi mancano,
     l'utente deve saperlo (prima sembrava solo "non funziona"). */
  const personalErr = likes.error || marks.error;
  if (personalErr) {
    console.warn("Like/salvataggi non caricati:", personalErr);
    state.personalError = personalErr;
  } else state.personalError = null;
}
async function completePendingProfile() {
  try {
    const raw = localStorage.getItem("sculpture_pending_profile");
    if (!raw || !state.profile) return;
    const p = JSON.parse(raw);
    if (p.email !== state.user.email) return;
    const patch = {};
    if (p.nome && !state.profile.nome) patch.nome = p.nome;
    if (p.identita) patch.identita = p.identita;
    if (p.classe) patch.classe = p.classe;
    if (Object.keys(patch).length) {
      const { data } = await state.sb.from("profiles").update(patch)
        .eq("id", state.user.id).select("*").maybeSingle();
      if (data) state.profile = data;
    }
    localStorage.removeItem("sculpture_pending_profile");
  } catch (e) { console.warn(e); }
}

/* ================= Rendering principale ================= */
function buildFilters() {
  const sel = $("category-filter");
  sel.innerHTML = `<option value="tutte">Tutte le categorie</option>` +
    Object.entries(CATEGORIES).map(([k, v]) =>
      `<option value="${k}">${v.sym} ${escapeHtml(v.label)}</option>`).join("");
}
let filterAnimTimer = null;
function animateFilterChange() {
  const grids = document.querySelectorAll(".works-grid");
  if (!grids.length || prefersReducedMotion()) {
    renderBlocks(); return;
  }
  grids.forEach((g) => g.classList.add("filter-out"));
  clearTimeout(filterAnimTimer);
  filterAnimTimer = setTimeout(renderBlocks, 170);
}
/* Larghezza pannello editor: trascina il bordo (mouse/tocco), salvata in locale. */
function bindPanelResize() {
  const panel = $("layers-panel");
  const handle = panel?.querySelector("[data-panel-resize]");
  if (!panel || !handle) return;
  handle.addEventListener("pointerdown", (e) => {
    if (innerWidth <= 820) return; /* mobile: foglio inferiore a tutta larghezza */
    e.preventDefault();
    const startX = e.clientX, startW = panel.getBoundingClientRect().width;
    const dir = state.panelSide === "left" ? 1 : -1;
    document.body.classList.add("resizing-panel");
    try { handle.setPointerCapture(e.pointerId); } catch (_) {}
    const move = rafCoalesce((clientX) => {
      state.panelWidth = Math.max(260, Math.min(560, startW + dir * (clientX - startX)));
      panel.style.width = state.panelWidth + "px";
      document.documentElement.style.setProperty("--panel-w", state.panelWidth + "px");
    });
    const onMove = (ev) => move(ev.clientX);
    const up = () => {
      move.flush();
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      document.body.classList.remove("resizing-panel");
      try { safeSet("sl-panel-width", String(Math.round(state.panelWidth))); } catch (_) {}
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  });
}
function setIconBtn(id, name, label, badgeId) {
  const b = $(id); if (!b) return;
  b.innerHTML = iconBtn(name, label) + (badgeId
    ? `<span id="${badgeId}" class="badge badge-dot hidden">0</span>` : "");
}
/* Menu "Altro": Revisione / Utenti / Avvisi fuori dalla barra a ogni
   larghezza. Su telefono (<=640px) la barra resta snella (logo+nome,
   ricerca, Accedi/Profilo, Altro): Modifica, Studio, Filtri, categoria e
   Installa app vengono spostati dentro il menu Altro; sopra i 640px
   tornano al loro posto (riga brand / riga strumenti). */
let moreMenuOpen = false;
function setMoreMenu(open) {
  moreMenuOpen = !!open;
  $("more-menu")?.classList.toggle("open", moreMenuOpen);
  const btn = $("more-btn");
  if (btn) {
    btn.setAttribute("aria-expanded", String(moreMenuOpen));
    btn.classList.toggle("active", moreMenuOpen);
  }
}
const mobileHeaderQuery = window.matchMedia
  ? window.matchMedia("(max-width: 640px)") : null;
const isMobileHeader = () => !!mobileHeaderQuery?.matches;
let headerMobileMode = null;
function layoutHeader() {
  const mobile = isMobileHeader();
  if (mobile === headerMobileMode) return;
  const first = headerMobileMode === null;
  headerMobileMode = mobile;
  const menu = $("more-menu");
  const tools = document.querySelector(".header-tools");
  const brand = document.querySelector(".brand");
  if (!menu || !tools || !brand) return;
  if (mobile) {
    /* Ordine nel menu: Modifica, Studio, Revisione, Utenti, Avvisi, Filtri,
       categoria, Installa app (appendChild sposta i nodi esistenti:
       listener e stato restano attaccati). */
    for (const id of ["edit-btn", "studio-btn", "review-btn", "users-btn",
        "notifications-btn"]) {
      const el = $(id); if (el) menu.appendChild(el);
    }
  } else {
    /* Ripristina le posizioni desktop/tablet. */
    const more = $("more-btn");
    const edit = $("edit-btn"), studio = $("studio-btn"), review = $("review-btn");
    if (edit && more) tools.insertBefore(edit, more);
    if (studio && more) tools.insertBefore(studio, more);
    /* Revisione con badge in attesa sempre in barra su tablet/desktop:
       il docente vede la coda senza aprire Altro. */
    if (review && more) tools.insertBefore(review, more);
    /* Installa app resta sempre nel menu Altro: non occupa la barra. */
  }
  if (!first) setMoreMenu(false);
}

/* ===== Installa app (PWA): sostituisce Mostra & QR nella barra =====
   Chrome/Android/Edge: beforeinstallprompt -> installazione in un tocco.
   iPhone/iPad Safari: niente prompt, si mostrano i passaggi Condividi ->
   Aggiungi alla schermata Home. Gia installata (standalone): nascosto. */
let deferredInstallPrompt = null;
const isStandaloneApp = () =>
  window.matchMedia?.("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;
const isAppleTouch = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function renderInstallBtn() {
  const btn = $("install-btn"); if (!btn) return;
  btn.classList.toggle("hidden", isStandaloneApp());
  btn.innerHTML = iconBtn("download", "Installa app");
}
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  renderInstallBtn(); renderChromeButtons();
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  renderInstallBtn(); renderChromeButtons();
  toast("App installata: trovi Laboratorio Casorati sulla schermata Home.");
});
async function onInstallClick() {
  if (isStandaloneApp()) { toast("App gia installata su questo dispositivo."); renderInstallBtn(); return; }
  if (deferredInstallPrompt) {
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === "accepted") toast("Installazione avviata.");
      else toast("Installazione annullata: puoi riprovare quando vuoi.");
    } catch (_) { openInstallHelp(); }
    renderInstallBtn();
    return;
  }
  openInstallHelp();
}
function openInstallHelp() {
  const apple = isAppleTouch();
  const { body } = openModal("Installa app", "yellow", true);
  const steps = apple ? [
    ["shareIos", "Tocca <strong>Condividi</strong>", "L'icona con la freccia in alto, nella barra di Safari."],
    ["plus", "Scegli <strong>Aggiungi alla schermata Home</strong>", "Scorri l'elenco se non la vedi subito."],
    ["check", "Tocca <strong>Aggiungi</strong>", "In alto a destra: l'icona Laboratorio Casorati compare sulla Home, come un'app."]
  ] : [
    ["dots", "Apri il menu del browser", "I tre puntini in alto a destra (Chrome / Edge)."],
    ["download", "Scegli <strong>Installa app</strong>", "Oppure \u00abAggiungi alla schermata Home\u00bb su Android."],
    ["check", "Conferma <strong>Installa</strong>", "L'icona Laboratorio Casorati compare sulla Home / desktop, come un'app."]
  ];
  body.innerHTML = `
    <p class="muted">Metti Laboratorio Casorati sulla schermata Home: si apre a tutto schermo,
      con la sua icona, senza passare dal browser.</p>
    <ol class="install-steps">
      ${steps.map(([ic, title, text], i) => `
        <li><span class="install-step-num">${i + 1}</span>
          <span class="install-step-icon">${icon(ic)}</span>
          <span><strong>${title}</strong><br /><span class="muted small">${text}</span></span></li>`).join("")}
    </ol>
    <p class="muted small">Gli aggiornamenti del sito arrivano da soli:
      non serve cancellare e ricreare l'icona. Solo se cambiano
      <strong>icona o nome</strong> dell'app, su iPhone/iPad vanno
      riaggiunti alla Home (iOS li fotografa al momento dell'aggiunta).</p>
    ${apple ? `<p class="muted small">Su iPhone/iPad funziona solo da <strong>Safari</strong>:
      se sei in un'altra app, apri prima questa pagina in Safari.</p>` : ""}`;
}

function bindChrome() {
  /* Icone barra superiore (niente emoji, etichette in title/aria-label). */
  setIconBtn("filter-toggle", "sliders", "Filtri");
  setIconBtn("undo-btn", "undo", "Annulla");
  setIconBtn("redo-btn", "redo", "Ripeti");
  document.querySelectorAll(".panel-undo-row [data-undo-btn]").forEach((b) => { b.innerHTML = iconLabel("undo", "Annulla"); });
  document.querySelectorAll(".panel-undo-row [data-redo-btn]").forEach((b) => { b.innerHTML = iconLabel("redo", "Ripeti"); });
  setIconBtn("review-btn", "clipboard", "Revisione", "review-count");
  setIconBtn("users-btn", "users", "Utenti");
  setIconBtn("edit-btn", "pencil", "Modifica");
  setIconBtn("studio-btn", "palette", "Studio");
  setIconBtn("notifications-btn", "bell", "Avvisi", "notifications-count");
  setIconBtn("more-btn", "dots", "Altro", "more-count");
  renderInstallBtn();
  layoutHeader();
  if (mobileHeaderQuery) {
    const onHeaderBreakpoint = () => { layoutHeader(); renderChromeButtons(); };
    if (mobileHeaderQuery.addEventListener)
      mobileHeaderQuery.addEventListener("change", onHeaderBreakpoint);
    else if (mobileHeaderQuery.addListener)
      mobileHeaderQuery.addListener(onHeaderBreakpoint);
  }
  $("install-btn")?.addEventListener("click", onInstallClick);
  setIconBtn("panel-side", "panel", "Lato");
  setIconBtn("layers-collapse", "chevDown", "Riduci");
  setIconBtn("layers-close", "x", "Chiudi");
  const fab = $("new-tutorial-btn");
  if (fab) fab.innerHTML = icon("plus") + `<span class="fab-label">Nuovo</span>`;
  const backTop = $("back-to-top");
  if (backTop) backTop.innerHTML = iconBtn("arrowUp", "Su");
  try {
    state.panelSide = localStorage.getItem("sl-panel-side") === "left" ? "left" : "right";
    const w = Number(localStorage.getItem("sl-panel-width"));
    if (w >= 260 && w <= 560) state.panelWidth = w;
  } catch (_) { /* storage non disponibile */ }
  $("filter-toggle")?.addEventListener("click", () => {
    state.filtersOpen = !state.filtersOpen; renderChromeButtons();
  });
  $("panel-side")?.addEventListener("click", () => {
    state.panelSide = state.panelSide === "left" ? "right" : "left";
    try { safeSet("sl-panel-side", state.panelSide); } catch (_) {}
    renderLayersPanel();
  });
  bindPanelResize();
  let searchTimer = null;
  $("search-input").addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(animateFilterChange, 220);
  });
  $("category-filter").addEventListener("change", () => {
    setMoreMenu(false); animateFilterChange(); renderChromeButtons();
  });
  $("status-filter").addEventListener("change", animateFilterChange);
  $("mine-filter").addEventListener("change", animateFilterChange);
  for (const key of ["materiale", "tecnica", "classe", "anno", "difficolta"]) {
    $("filter-" + key)?.addEventListener("change", (e) => {
      state.filters[key] = e.target.value;
      animateFilterChange(); renderChromeButtons();
    });
  }
  $("sort-select")?.addEventListener("change", (e) => {
    state.sort = e.target.value; animateFilterChange();
  });
  $("filter-reset")?.addEventListener("click", () => {
    state.filters = { materiale: "", tecnica: "", classe: "", anno: "", difficolta: "" };
    state.onlyBookmarks = false; state.onlyLikes = false;
    for (const key of Object.keys(state.filters)) {
      const el = $("filter-" + key); if (el) el.value = "";
    }
    $("search-input").value = ""; $("category-filter").value = "tutte";
    const sf = $("status-filter"); if (sf) sf.value = "tutti";
    const mf = $("mine-filter"); if (mf) mf.checked = false;
    animateFilterChange(); renderChromeButtons();
  });
  document.querySelectorAll("[data-bottom-tab]").forEach((b) =>
    b.addEventListener("click", () => goBottomTab(b.dataset.bottomTab)));
  $("layers-collapse")?.addEventListener("click", () => {
    state.layersCollapsed = !state.layersCollapsed; renderLayersPanel();
  });
  $("layers-close")?.addEventListener("click", () => {
    state.layersOpen = false; renderAll();
  });
  $("brand-home")?.addEventListener("click", goHome);
  $("auth-btn").addEventListener("click", () => state.user ? openAccount() : openAuth());
  $("new-tutorial-btn").addEventListener("click", () => {
    if (!state.user) openAuth("register", true);
    else if (!isApproved()) {
      const { body } = openModal("Account in attesa", "blue", true);
      body.innerHTML = `<p>Il tuo account è registrato ma non ancora approvato.</p>
        <ol class="steps-list">
          <li><strong>Registrazione</strong> — fatta ✓</li>
          <li><strong>Conferma email</strong> — controlla la posta e tocca il link</li>
          <li><strong>Approvazione</strong> — l'amministratore approva da Utenti; poi potrai pubblicare</li>
        </ol>
        <p class="muted small">Intanto puoi consultare opere e tutorial pubblicati.</p>`;
    }
    else openTutorialEditor(null);
  });
  $("review-btn").addEventListener("click", openReviewQueue);
  $("users-btn").addEventListener("click", openUsers);
  /* Due ingressi separati: Modifica = editor sulla pagina (barra in
     basso), Studio = pannello di gestione. Stessi permessi. */
  /* Modifica è un interruttore: un tocco entra, un altro tocco esce
     (con avviso se ci sono modifiche non salvate). */
  $("edit-btn").addEventListener("click", () => {
    if (state.editing) requestExitSiteEditing();
    else enterSiteEditing();
  });
  $("studio-btn").addEventListener("click", () => openStudio("sito"));
  $("notifications-btn").addEventListener("click", openNotifications);
  /* Menu Altro: apri/chiudi, chiudi fuori, con Esc e dopo ogni azione. */
  $("more-btn")?.addEventListener("click", (e) => {
    e.stopPropagation(); setMoreMenu(!moreMenuOpen);
  });
  /* Chiudi dopo ogni azione, ma non mentre si sceglie la categoria. */
  $("more-menu")?.addEventListener("click", (e) => {
    if (!e.target.closest("#category-filter")) setMoreMenu(false);
  });
  document.addEventListener("click", (e) => {
    if (moreMenuOpen && !e.target.closest("#more-menu, #more-btn")) setMoreMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && moreMenuOpen) setMoreMenu(false);
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-undo-btn]")) performUndo();
    else if (e.target.closest("[data-redo-btn]")) performRedo();
  });
  $("drawer-backdrop").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (state.editing || state.previewDraft) &&
        !e.target.closest("input,textarea,select,[contenteditable]")) {
      const k = e.key.toLowerCase();
      if (k === "z" && e.shiftKey) { e.preventDefault(); performRedo(); }
      else if (k === "z") { e.preventDefault(); performUndo(); }
      else if (k === "y") { e.preventDefault(); performRedo(); }
    }
    if (e.key === "Escape" && !document.querySelector(".presentation")) { closeDrawer(); closeLightbox(); }
    /* Frecce: sposta il blocco selezionato (griglia 24px); Alt+↑/↓: livello. */
    if (state.editing && state.selectedBlockId &&
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key) &&
        !e.target.closest("input,textarea,select,[contenteditable]")) {
      const blk = selectedBlock();
      if (!blk || blk.bloccato || !blockEditableByMe(blk)) return;
      e.preventDefault();
      if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        changeLayer(blk.id, e.key === "ArrowUp" ? "avanti" : "indietro");
        return;
      }
      const step = e.shiftKey ? 96 : 24;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      const now = Date.now();
      const coalesce = now - (state.lastNudgeAt || 0) < 900;
      state.lastNudgeAt = now;
      if (!coalesce) pushUndo();
      blk.x = (blk.x || 0) + dx; blk.y = (blk.y || 0) + dy;
      renderBlocks(); renderQuickBar(); scheduleSaveDraft();
    }
  });
  initLightbox();
  bindGlobalMediaDropPaste();
  const backBtn = $("back-to-top");
  backBtn?.addEventListener("click", () =>
    window.scrollTo({ top: 0, behavior: "smooth" }));
  const progressBar = document.querySelector("#reading-progress span");
  let lastPct = -1, lastBackHidden = null;
  const onScroll = rafCoalesce(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const pct = max > 0 ? Math.min(1, scrollY / max) : 0;
    if (progressBar && Math.abs(pct - lastPct) > 0.001) {
      lastPct = pct;
      progressBar.style.transform = `scaleX(${pct})`; /* solo transform: niente layout */
    }
    const hideBack = scrollY < 600;
    if (hideBack !== lastBackHidden) {
      lastBackHidden = hideBack;
      backBtn?.classList.toggle("hidden", hideBack);
    }
    /* + Nuovo: scorrendo si ritira a solo + (non copre i titoli). */
    $("new-tutorial-btn")?.classList.toggle("fab-compact", scrollY > 240);
  });
  window.addEventListener("scroll", onScroll, { passive: true });
}
/* Trascina file sulla pagina / incolla immagini, in modalità modifica sito. */
function bindGlobalMediaDropPaste() {
  const overlay = () => $("drop-overlay");
  let dragDepth = 0;
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
  document.addEventListener("dragenter", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (state.editing) { dragDepth++; overlay()?.classList.remove("hidden"); }
  });
  let lastDropTarget = null;
  const clearDropTarget = () => {
    lastDropTarget?.classList.remove("drop-target"); lastDropTarget = null;
  };
  document.addEventListener("dragover", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    const target = state.editing ? e.target.closest?.(".block") || null : null;
    if (target !== lastDropTarget) {
      clearDropTarget();
      lastDropTarget = target;
      target?.classList.add("drop-target");
    }
  });
  document.addEventListener("dragleave", (e) => {
    if (!hasFiles(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) overlay()?.classList.add("hidden");
  });
  document.addEventListener("drop", async (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth = 0; overlay()?.classList.add("hidden");
    clearDropTarget();
    if (!state.editing) return;
    if (document.querySelector(".modal-backdrop")) return; /* le modali gestiscono da sé */
    const files = mediaFilesFrom(e.dataTransfer);
    if (!files.length) return;
    const sec = e.target.closest?.("[data-block-id]");
    const blk = sec ? currentPage()?.blocchi.find((b) => b.id === sec.dataset.blockId) : null;
    await addFilesToSite(files, blk);
  });
  document.addEventListener("paste", async (e) => {
    if (!state.editing || document.querySelector(".modal-backdrop")) return;
    const files = mediaFilesFrom(e.clipboardData);
    if (!files.length) return;
    e.preventDefault();
    await addFilesToSite(files, selectedBlock());
  });
}
async function addFilesToSite(files, blk) {
  if (!blk && !isSuper()) {
    toast("Solo il super amministratore può aggiungere nuovi blocchi media.");
    return;
  }
  if (blk && blk.bloccato) { toast("Elemento bloccato."); return; }
  if (blk && !blockEditableByMe(blk)) {
    toast("Permesso insufficiente per questo blocco."); return;
  }
  try {
    const medias = await uploadFiles(files, showUploadProgress);
    if (blk) {
      if (applyMediasToBlock(blk, medias)) toast("Media aggiunto alla bozza.");
    } else {
      mutateDraft(() => insertMediaBlocks(medias, null));
      toast("Media aggiunto in fondo alla pagina (bozza).");
    }
  } catch (err) { toast("Errore: " + err.message); }
  finally { hideUploadProgress(); }
}
function loadGoogleFont(family) {
  if (!family || !GOOGLE_FONTS.includes(family)) return;
  const id = "gf-" + family.replace(/\s+/g, "-");
  if ($(id)) return;
  const link = document.createElement("link");
  link.id = id; link.rel = "stylesheet";
  link.href = "https://fonts.googleapis.com/css2?family=" +
    encodeURIComponent(family).replace(/%20/g, "+") + ":wght@400;600;700;800&display=swap";
  document.head.appendChild(link);
}
let lastChromeSig = "";
function renderAll() {
  const cfg = activeConfig();
  document.body.classList.toggle("editing", state.editing);
  document.body.classList.toggle("drag-mode", state.editing && state.dragMode);
  /* Tema/colori/font/titolo: si toccano solo se cambiati (evita restyle globali). */
  const sig = [cfg.tema, cfg.colori.primario, cfg.colori.secondario,
    cfg.colori.terziario, cfg.font, cfg.nome_sito, cfg.footer].join("|");
  if (sig !== lastChromeSig) {
    lastChromeSig = sig;
    document.body.dataset.theme = cfg.tema === "scuro" ? "scuro" : "chiaro";
    const root = document.documentElement.style;
    root.setProperty("--primary", cfg.colori.primario || "#e62e2d");
    root.setProperty("--secondary", cfg.colori.secondario || "#ffd400");
    root.setProperty("--tertiary", cfg.colori.terziario || "#1d4ed8");
    loadGoogleFont(cfg.font);
    if (cfg.font) root.setProperty("--font-display", `'${cfg.font}','Syne',sans-serif`);
    document.title = cfg.nome_sito +
      ' — Liceo Artistico "Felice Casorati", Novara';
    setText($("site-name"), cfg.nome_sito);
    setText($("footer-text"), cfg.footer || "");
  }
  renderNav(); renderFooterLinks(); renderChromeButtons(); renderBlocks(); renderQuickBar();
  if (state.drawerId) {
    const t = state.tutorials.find((x) => x.id === state.drawerId);
    if (t) renderDrawer(t);
  }
}
let lastNavSig = null;
function renderNav() {
  const cfg = activeConfig();
  const sig = cfg.pagine.map((x) => [x.id, x.titolo, x.menu].join(":")).join("|") +
    "#" + (currentPage()?.id || "");
  if (sig === lastNavSig) return; /* nav identica: niente ricostruzione DOM */
  lastNavSig = sig;
  const nav = $("main-nav"); nav.innerHTML = "";
  for (const p of activeConfig().pagine.filter((x) => x.menu !== false)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn btn-sm nav-btn " + (p.id === currentPage()?.id ? "btn-dark" : "btn-alt");
    b.innerHTML = iconBtn(p.id === activeConfig().pagine[0]?.id ? "home" : "frame", p.titolo);
    b.title = p.titolo; b.setAttribute("aria-label", "Pagina " + p.titolo);
    b.onclick = () => {
      state.pageId = p.id; state.selectedBlockId = null;
      state.onlyBookmarks = false; state.onlyLikes = false;
      state.bottomTab = p.id === activeConfig().pagine[0]?.id ? "home" : "tutorial";
      renderAll(); window.scrollTo({ top: 0 });
    };
    nav.appendChild(b);
  }
}
let lastFooterSig = null;
function renderFooterLinks() {
  const cfg = activeConfig();
  const sig = cfg.pagine.map((x) => x.id + ":" + x.titolo).join("|") + "#" +
    (cfg.footer_links || []).map((l) => (l.url || "") + ":" + (l.etichetta || "")).join("|");
  if (sig === lastFooterSig) return;
  lastFooterSig = sig;
  const wrap = $("footer-links"); wrap.innerHTML = "";
  for (const p of activeConfig().pagine) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = p.titolo;
    b.onclick = () => { state.pageId = p.id; renderAll(); window.scrollTo({ top: 0 }); };
    wrap.appendChild(b);
  }
  for (const l of activeConfig().footer_links || []) {
    const a = document.createElement("a");
    a.href = safeUrl(l.url); a.textContent = l.etichetta || l.url;
    if (/^https?:/i.test(l.url || "")) { a.target = "_blank"; a.rel = "noopener"; }
    wrap.appendChild(a);
  }
}
function updateFilterOptions() {
  const collect = (fn) => [...new Set(state.tutorials
    .filter((t) => t.pubblico || canEditTutorial(t))
    .flatMap((t) => fn(tutorialMeta(contentOf(t)))))].sort((a, b) => a.localeCompare(b, "it"));
  const sets = {
    materiale: collect((m) => m.materiali),
    tecnica: collect((m) => m.tecniche),
    classe: collect((m) => m.classe ? [m.classe] : []),
    anno: collect((m) => m.anno ? [m.anno] : [])
  };
  /* Ricostruisci le <option> solo se valori o selezione sono cambiati. */
  const sig = JSON.stringify(sets) + "#" +
    ["materiale", "tecnica", "classe", "anno"].map((k) => state.filters[k]).join("|");
  if (sig !== updateFilterOptions._sig) {
    updateFilterOptions._sig = sig;
    for (const [key, values] of Object.entries(sets)) {
      const sel = $("filter-" + key);
      if (!sel) continue;
      const current = state.filters[key];
      sel.innerHTML = `<option value="">${key === "anno" ? "Tutti" : "Tutte/Tutti"}</option>` +
        values.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("");
      sel.value = values.includes(current) ? current : "";
      if (sel.value !== current) state.filters[key] = sel.value;
      sel.closest("label")?.classList.toggle("hidden", !values.length);
    }
  }
  const anyFilter = Object.values(state.filters).some(Boolean) || state.onlyBookmarks || state.onlyLikes;
  $("filter-reset")?.classList.toggle("hidden", !anyFilter);
}
function renderChromeButtons() {
  updateFilterOptions();
  const pending = $("pending-banner");
  if (state.user && state.profile && !state.profile.approvato) {
    pending.classList.remove("hidden");
    setText(pending, "Account in attesa di approvazione (" + state.user.email +
      "): puoi consultare le pagine pubbliche e le opere approvate.");
  } else pending.classList.add("hidden");
  /* FAB sempre visibile: ospite->login, in attesa->avviso, approvato->nuovo */
  $("new-tutorial-btn").classList.remove("hidden");
  $("review-btn").classList.toggle("hidden", !canModerate());
  const waiting = state.tutorials.filter((t) => t.stato === "attesa").length;
  setText($("review-count"), waiting);
  $("review-count").classList.toggle("hidden", !waiting);
  $("users-btn").classList.toggle("hidden", !isSuper());
  $("edit-btn").classList.toggle("hidden", !canEditSite());
  $("edit-btn").classList.toggle("active", !!state.editing);
  $("edit-btn").setAttribute("aria-pressed", String(!!state.editing));
  $("studio-btn").classList.toggle("hidden", !canEditSite());
  $("notifications-btn").classList.toggle("hidden", !isApproved());
  const unread = state.notifications.filter((n) => !n.letto).length;
  setText($("notifications-count"), unread);
  $("notifications-count").classList.toggle("hidden", !unread);
  /* Altro esiste solo se contiene almeno un'azione VERA e visibile:
     da ospite (specie su telefono / app installata, dove anche
     Installa app sparisce) il menu sarebbe vuoto: niente bottone.
     Badge = revisione in attesa + avvisi. */
  renderInstallBtn();
  const menuItems = [...($("more-menu")?.querySelectorAll("button") || [])]
    .filter((b) => !b.classList.contains("hidden"));
  const hasSecondary = !!state.user && menuItems.length > 0;
  $("more-btn")?.classList.toggle("hidden", !hasSecondary);
  if (!hasSecondary && moreMenuOpen) setMoreMenu(false);
  const moreBadge = $("more-count");
  if (moreBadge) {
    setText(moreBadge, waiting + unread);
    moreBadge.classList.toggle("hidden", !(waiting + unread));
  }
  $("status-filter").classList.toggle("hidden", !canModerate());
  $("mine-wrap").classList.toggle("hidden", !isApproved());
  $("undo-btn").classList.toggle("hidden", !state.editing);
  $("redo-btn").classList.toggle("hidden", !state.editing);
  document.body.classList.toggle("is-editing", !!state.editing);
  updateUndoButtons();
  const authBtn = $("auth-btn");
  if (state.user) {
    const label = state.profile?.nome || state.user.email;
    const role = state.profile ? state.profile.ruolo + (state.profile.approvato ? "" : " · in attesa") : "";
    const short = String(label).split("@")[0].split(" ")[0];
    const authHtml = icon("user") + `<span class="ic-label auth-name">${escapeHtml(short)}</span>`;
    if (authBtn._html !== authHtml) { authBtn._html = authHtml; authBtn.innerHTML = authHtml; }
    authBtn.title = label + (role ? " (" + role + ")" : "");
    authBtn.setAttribute("aria-label", "Account: " + authBtn.title);
  } else {
    const authHtml = iconBtn("user", "Accedi");
    if (authBtn._html !== authHtml) { authBtn._html = authHtml; authBtn.innerHTML = authHtml; }
    authBtn.title = "Accedi / Registrati";
    authBtn.setAttribute("aria-label", "Accedi o registrati");
  }
  const anyFilterActive = Object.values(state.filters).some(Boolean) || state.onlyBookmarks || state.onlyLikes ||
    ($("search-input").value || "").trim() ||
    (($("category-filter").value || "tutte") !== "tutte");
  $("filter-bar")?.classList.toggle("collapsed", !state.filtersOpen);
  const ft = $("filter-toggle");
  if (ft) {
    ft.classList.toggle("active", state.filtersOpen);
    ft.classList.toggle("has-dot", Boolean(anyFilterActive));
    ft.setAttribute("aria-expanded", String(state.filtersOpen));
  }
  /* Su telefono Filtri/categoria stanno nel menu: segnala sul bottone
     Altro se un filtro secondario e' attivo (se non c'e' gia' il badge). */
  const moreBtn = $("more-btn");
  if (moreBtn) {
    const secondaryFilterActive = Object.values(state.filters).some(Boolean) ||
      state.onlyBookmarks || state.onlyLikes ||
      (($("category-filter").value || "tutte") !== "tutte");
    moreBtn.classList.toggle("has-dot",
      isMobileHeader() && secondaryFilterActive && !(waiting + unread));
  }
  document.querySelectorAll("[data-bottom-tab]").forEach((b) =>
    b.classList.toggle("active", b.dataset.bottomTab === state.bottomTab));
  /* Barra inferiore: da ospite l'ingresso si chiama Accedi (login/registrazione) */
  const profiloLabel = document.querySelector('[data-bottom-tab="profilo"] .ic-label');
  setText(profiloLabel, state.user ? "Profilo" : "Accedi");
  const bnBadge = $("bottom-notifications-count");
  if (bnBadge) {
    setText(bnBadge, unread);
    bnBadge.classList.toggle("hidden", !unread);
  }
  renderEditBanner();
}
/* Barra inferiore mobile: Home / Tutorial / Preferiti / Notifiche / Profilo */
function goToWorksPage() {
  const cfg = activeConfig();
  const page = cfg.pagine.find((p) => (p.blocchi || []).some((b) => b.tipo === "opere")) ||
    cfg.pagine[0];
  state.pageId = page?.id;
  state.selectedBlockId = null;
  renderAll();
  requestAnimationFrame(() => {
    document.querySelector(".works-grid, .skeleton-grid, .empty")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}
function goHome() {
  state.onlyBookmarks = false; state.onlyLikes = false;
  state.pageId = activeConfig().pagine[0]?.id;
  state.selectedBlockId = null; state.bottomTab = "home";
  closeDrawer(); renderAll(); window.scrollTo({ top: 0, behavior: "smooth" });
}
function goBottomTab(tab) {
  state.bottomTab = tab;
  if (tab === "home") {
    state.onlyBookmarks = false; state.onlyLikes = false;
    state.pageId = activeConfig().pagine[0]?.id;
    state.selectedBlockId = null;
    renderAll(); window.scrollTo({ top: 0, behavior: "smooth" });
  } else if (tab === "tutorial") {
    state.onlyBookmarks = false; state.onlyLikes = false;
    goToWorksPage();
  } else if (tab === "preferiti") {
    if (!requireApproved("vedere i preferiti")) { state.bottomTab = "home"; renderChromeButtons(); return; }
    state.onlyBookmarks = true; state.onlyLikes = false;
    goToWorksPage();
    if (state.personalError) toast(likeBookmarkError(state.personalError, "Salvataggi"));
    else if (!state.myBookmarks.size) toast("Nessuna opera salvata: tocca Salva su un'opera.");
  } else if (tab === "notifiche") {
    if (!requireApproved("vedere le notifiche")) { state.bottomTab = "home"; renderChromeButtons(); return; }
    renderChromeButtons(); openNotifications();
  } else if (tab === "profilo") {
    renderChromeButtons();
    if (state.user) openAccount(); else openAuth();
  }
}
function renderEditBanner() {
  const b = $("edit-banner");
  if (!state.editing && !state.previewDraft) {
    b.classList.add("hidden");
    document.body.classList.remove("edit-bar-open");
    return;
  }
  b.classList.remove("hidden"); b.innerHTML = "";
  document.body.classList.add("edit-bar-open");
  const span = document.createElement("span");
  span.className = "edit-banner-label";
  span.textContent = state.previewDraft && !state.editing
    ? "Anteprima bozza (non pubblicata)."
    : "Modifica sito · bozza";
  b.appendChild(span);
  const row = document.createElement("span"); row.className = "row edit-banner-row";
  const mk = (iconName, label, cls, fn) => {
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "btn btn-sm " + cls;
    btn.innerHTML = iconLabel(iconName, label);
    btn.title = label; btn.setAttribute("aria-label", label);
    btn.onclick = fn; row.appendChild(btn); return btn;
  };
  const undoB = mk("undo", "Annulla", "btn-alt undo-redo-btn", performUndo);
  undoB.onclick = null; undoB.dataset.undoBtn = ""; undoB.title = "Annulla ultima modifica (Ctrl+Z)";
  const redoB = mk("redo", "Ripeti", "btn-alt undo-redo-btn", performRedo);
  redoB.onclick = null; redoB.dataset.redoBtn = ""; redoB.title = "Ripeti modifica annullata (Ctrl+Shift+Z)";
  if (state.editing) {
    /* Salva/Pubblica/Fine subito dopo Annulla/Ripeti: su telefono la riga
       scorre in orizzontale e le azioni principali restano a portata. */
    mk("save", "Salva", "btn-yellow", () => saveSiteDraft(true));
    mk("send", "Pubblica", "btn-primary", publishSite);
    mk("check", "Fine modifica", "btn-alt", requestExitSiteEditing);
    mk("move", state.dragMode ? "Trascina: ON" : "Trascina",
      state.dragMode ? "btn-dark" : "btn-alt",
      () => { state.dragMode = !state.dragMode; renderAll(); });
    mk("panel", "Pannello", state.layersOpen ? "btn-dark" : "btn-alt",
      () => { state.layersOpen = !state.layersOpen; state.layersCollapsed = false; renderAll(); });
    mk("eye", "Anteprima", "btn-alt",
      () => { state.previewDraft = true; state.editing = false; state.layersOpen = false; renderAll(); });
  } else {
    mk("pencil", "Modifica", "btn-yellow",
      () => { state.previewDraft = false; state.editing = true; state.layersOpen = false; renderAll(); });
    mk("send", "Pubblica", "btn-primary", publishSite);
    mk("x", "Chiudi", "btn-alt", () => { state.previewDraft = false; renderAll(); });
  }
  b.appendChild(row);
  updateUndoButtons();
}
function foldText(s) {
  return String(s || "").toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, " ");
}
function editDistAtMost1(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}
function searchMatches(hay, query) {
  const words = foldText(hay).split(/[^a-z0-9]+/).filter(Boolean);
  return foldText(query).split(/\s+/).filter(Boolean).every((tok) =>
    words.some((w) => w.includes(tok) ||
      (tok.length >= 5 && editDistAtMost1(w, tok))));
}
function filteredTutorials(onlyFeatured) {
  const q = ($("search-input").value || "").trim();
  const cat = $("category-filter").value || "tutte";
  const st = canModerate() ? ($("status-filter").value || "tutti") : "tutti";
  const mine = isApproved() && $("mine-filter").checked;
  return state.tutorials.filter((t) => {
    const c = contentOf(t);
    if (!t.pubblico && !canEditTutorial(t)) return false;
    if (onlyFeatured && !t.in_evidenza) return false;
    if (state.onlyBookmarks && !state.myBookmarks.has(t.id)) return false;
    if (state.onlyLikes && !state.myLikes.has(t.id)) return false;
    if (mine && t.author_id !== state.user?.id) return false;
    if (cat !== "tutte" && c.categoria !== cat) return false;
    if (st === "evidenza" && !t.in_evidenza) return false;
    if (st !== "tutti" && st !== "evidenza" && t.stato !== st) return false;
    const m = tutorialMeta(c), f = state.filters;
    if (f.materiale && !m.materiali.includes(f.materiale)) return false;
    if (f.tecnica && !m.tecniche.includes(f.tecnica)) return false;
    if (f.classe && m.classe !== f.classe) return false;
    if (f.anno && m.anno !== f.anno) return false;
    if (f.difficolta && m.difficolta !== f.difficolta) return false;
    if (!q) return true;
    const hay = [c.titolo, c.descrizione, c.categoria, c.autore,
      m.classe, m.anno, DIFFICULTIES[m.difficolta] || "",
      ...m.materiali, ...m.tecniche,
      ...(c.passi || []).map((s) => s.testo)].join(" ");
    return searchMatches(hay, q);
  }).sort((a, b) => {
    if (state.sort === "titolo") {
      return String(contentOf(a).titolo || "").localeCompare(
        String(contentOf(b).titolo || ""), "it");
    }
    if (state.sort === "apprezzati") {
      const score = (t) => (t.likes_count || 0) + (t.bookmarks_count || 0) +
        ((t.bookmarks_count || 0) ? 0 : (t.comments_count || 0));
      return score(b) - score(a) || Number(b.in_evidenza) - Number(a.in_evidenza);
    }
    const da = a.aggiornato ? new Date(a.aggiornato).getTime() : 0;
    const db = b.aggiornato ? new Date(b.aggiornato).getTime() : 0;
    return db - da || Number(b.in_evidenza) - Number(a.in_evidenza);
  });
}
/* Progresso fasi in localStorage, per tutorial. */
function loadProgress(tid) {
  try {
    const v = JSON.parse(localStorage.getItem("sl-progress-" + tid) || "[]");
    return new Set(Array.isArray(v) ? v.filter((n) => Number.isInteger(n)) : []);
  } catch (_) { return new Set(); }
}
function saveProgress(tid, set) {
  try { safeSet("sl-progress-" + tid, JSON.stringify([...set])); }
  catch (_) { /* storage non disponibile */ }
}
/* Continua dove eri: ultimi tutorial aperti su QUESTO dispositivo,
   con la fase in cui ci si era fermati. Solo opere pubblicate. */
const RECENT_KEY = "sl-recent";
function loadRecent() {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(v) ? v.filter((r) => r && r.id) : [];
  } catch (_) { return []; }
}
function recordRecent(t, fase) {
  if (!t?.pubblico) return;
  const total = contentSteps(t.pubblico).length;
  const prev = loadRecent().find((r) => r.id === t.id);
  let f = Number.isInteger(fase) ? fase : (prev?.fase ?? 0);
  f = total ? Math.max(0, Math.min(f, total - 1)) : 0;
  const list = [{ id: t.id, fase: f, ts: Date.now() },
    ...loadRecent().filter((r) => r.id !== t.id)].slice(0, 8);
  try { safeSet(RECENT_KEY, JSON.stringify(list)); } catch (_) {}
}
function removeRecent(id) {
  try { safeSet(RECENT_KEY,
    JSON.stringify(loadRecent().filter((r) => r.id !== id))); } catch (_) {}
}
function renderContinue() {
  const items = loadRecent()
    .map((r) => ({ r, t: state.tutorials.find((x) => x.id === r.id && x.pubblico) }))
    .filter((x) => x.t).slice(0, 4);
  if (!items.length) return null;
  const sec = document.createElement("section");
  sec.className = "block continue-block no-print";
  sec.dataset.continue = "";
  sec.setAttribute("aria-label", "Continua dove eri");
  sec.innerHTML = `<h3>${icon("clock", "ic-title")} Continua dove eri</h3>
    <div class="continue-row"></div>`;
  const row = sec.querySelector(".continue-row");
  for (const { r, t } of items) {
    const c = t.pubblico;
    const total = contentSteps(c).length;
    const fase = total ? Math.max(0, Math.min(r.fase || 0, total - 1)) : 0;
    const cover = coverMedia(c);
    const card = document.createElement("div");
    card.className = "continue-card";
    card.innerHTML = `
      <button type="button" class="continue-open"
        aria-label="Continua ${escapeHtml(c.titolo || "tutorial")}, fase ${fase + 1}">
        ${cover.tipo === "video"
          ? `<video src="${escapeHtml(safeUrl(cover.src))}" muted playsinline preload="metadata"></video>`
          : cover.src ? `<img src="${escapeHtml(safeUrl(thumbSrc(cover)))}"${corsAttr(thumbSrc(cover))}${thumbFallback(cover)} alt="" loading="lazy" decoding="async" />` : ""}
        <span class="continue-text"><strong>${escapeHtml(c.titolo || "Senza titolo")}</strong>
        <small>${icon("play")} ${total ? `Fase ${fase + 1} di ${total}` : "Riprendi"}</small></span>
      </button>
      <button type="button" class="continue-remove" title="Togli dai recenti"
        aria-label="Togli dai recenti">${iconBtn("x", "Togli")}</button>`;
    card.querySelector(".continue-open").onclick = () => openDrawer(t.id, false, fase);
    card.querySelector(".continue-remove").onclick = () => {
      removeRecent(t.id); refreshContinue();
    };
    row.appendChild(card);
  }
  return sec;
}
function refreshContinue() {
  const canvas = $("page-canvas");
  if (!canvas) return;
  const old = canvas.querySelector("[data-continue]");
  const fresh = renderContinue();
  if (old && fresh) old.replaceWith(fresh);
  else if (old) old.remove();
  else if (fresh) {
    const vai = canvas.querySelector(".vai-tutorial-bar");
    if (vai) vai.after(fresh);
  }
}
function authorClickable(c) {
  return Boolean(c?.autore) && c.firma !== "anonimo" &&
    String(c.autore).trim().toLowerCase() !== "anonimo";
}
function openAuthorPage(name) {
  const works = state.tutorials.filter((t) =>
    t.pubblico && t.pubblico.autore === name && t.pubblico.firma !== "anonimo");
  const { body } = openModal("Opere di " + name, "yellow");
  body.innerHTML = `<p class="muted small">${works.length} ${works.length === 1 ? "opera pubblicata" : "opere pubblicate"} ·
    nome mostrato secondo la firma scelta dall'autore.</p>
    <div class="works-grid" data-author-works></div>`;
  const grid = body.querySelector("[data-author-works]");
  if (!works.length) grid.innerHTML = `<div class="empty">Nessuna opera pubblicata.</div>`;
  works.forEach((t) => {
    const card = workCard(t);
    card.querySelectorAll("[data-open]").forEach((el) =>
      el.addEventListener("click", closeModal));
    grid.appendChild(card);
  });
}
function mediaHtml(media, alt, cls, eager, full) {
  media = normalizeMedia(media);
  if (!media.src) return "";
  if (media.tipo === "video") {
    return `<video src="${escapeHtml(safeUrl(media.src))}" class="${cls || ""}" controls preload="${eager ? "auto" : "metadata"}" playsinline></video>`;
  }
  /* Nel dettaglio (eager) niente lazy: su iPad/Safari le immagini lazy dentro
     un cassetto appena aperto possono restare vuote finché non si scorre. */
  const shown = full ? media.src : thumbSrc(media);
  return `<img src="${escapeHtml(safeUrl(shown))}"${corsAttr(shown)}${full ? "" : thumbFallback(media)} alt="${escapeHtml(alt || "")}" class="${cls || ""}" loading="${eager ? "eager" : "lazy"}" fetchpriority="${eager ? "high" : "low"}" decoding="async" />`;
}
function statusTag(t) {
  const map = { approvato: ["Pubblicato", "tag-blue"], attesa: ["In revisione", "tag-yellow"],
    bozza: ["Bozza", ""], rifiutato: ["Rifiutato", "tag-red"] };
  const [label, cls] = map[t.stato] || [t.stato, ""];
  let extra = "";
  if (t.stato === "attesa" && t.pubblico) extra = " · vecchia versione online";
  if (t.stato === "rifiutato" && t.pubblico) extra = " · vecchia versione online";
  return `<span class="tag ${cls}">${label}${extra}</span>`;
}
function metaChips(c) {
  const m = tutorialMeta(c);
  const chips = [];
  if (m.difficolta) chips.push(`<span class="tag tag-blue">${escapeHtml(DIFFICULTIES[m.difficolta])}</span>`);
  if (m.tempo_minuti) chips.push(`<span class="tag">⏱ ${escapeHtml(formatTempo(m.tempo_minuti))}</span>`);
  /* Card snella: categoria + difficoltà + tempo, niente altro.
     Classe/anno/materiali/tecniche restano nel dettaglio. */
  return chips.join("");
}
/* Scheda informazioni unificata del dettaglio (per docenti/revisione):
   icona + piccola etichetta + valore, solo campi presenti. */
function infoCardHtml(c, cat) {
  const m = tutorialMeta(c);
  const author = authorClickable(c)
    ? `<button type="button" class="author-link" data-author>${escapeHtml(c.autore)}</button>`
    : escapeHtml(c.autore || (c.firma === "anonimo" ? "Anonimo" : "—"));
  const items = [
    ["user", "Autore", author],
    m.classe ? ["users", "Classe", escapeHtml(m.classe)] : null,
    m.anno ? ["calendar", "Anno scolastico", escapeHtml(m.anno)] : null,
    cat?.label ? ["grid", "Categoria", escapeHtml(cat.label)] : null,
    m.materiali.length ? ["cube", "Materiali", escapeHtml(m.materiali.join(", "))] : null,
    m.tecniche.length ? ["palette", "Tecniche", escapeHtml(m.tecniche.join(", "))] : null,
    m.difficolta ? ["ruler", "Difficoltà", escapeHtml(DIFFICULTIES[m.difficolta])] : null,
    m.tempo_minuti ? ["clock", "Tempo stimato", escapeHtml(formatTempo(m.tempo_minuti))] : null
  ].filter(Boolean);
  return `<section class="info-card" aria-label="Informazioni sull'opera">
    ${items.map(([ic, label, value]) => `<div class="info-item">${icon(ic)}
      <span class="info-text"><small>${label}</small><strong>${value}</strong></span></div>`).join("")}
  </section>`;
}
function workCard(t, eagerCover) {
  const c = contentOf(t);
  const m = tutorialMeta(c);
  const progress = loadProgress(t.id);
  const totalSteps = contentSteps(c).length;
  const cat = CATEGORIES[c.categoria] || { sym: "■", label: c.categoria || "" };
  const card = document.createElement("article");
  card.className = "work-card";
  const cover = coverMedia(c);
  const chips = metaChips(c);
  card.innerHTML = `
    <div class="work-media" data-open role="button" tabindex="0"
      title="Apri il tutorial" aria-label="Apri il tutorial ${escapeHtml(c.titolo || "")}">
      ${cover.tipo === "video"
        ? `<video src="${escapeHtml(safeUrl(cover.src))}" muted playsinline preload="metadata"></video>`
        : cover.src ? `<img src="${escapeHtml(safeUrl(thumbSrc(cover)))}"${corsAttr(thumbSrc(cover))}${thumbFallback(cover)} alt="${escapeHtml(c.titolo || "")}" loading="${eagerCover ? "eager" : "lazy"}" decoding="async" fetchpriority="${eagerCover ? "high" : "low"}" />` : ""}
      ${t.in_evidenza ? `<span class="tag tag-yellow featured-flag">${icon("star")} In evidenza</span>` : ""}
    </div>
    <div class="work-body">
      <div class="work-meta"><span class="tag">${escapeHtml(cat.label)}</span>
      ${canEditTutorial(t) || canModerate() ? statusTag(t) : ""}</div>
      <h3 data-open>${escapeHtml(c.titolo || "Senza titolo")}</h3>
      <p class="work-desc">${escapeHtml(c.descrizione || "")}</p>
      ${chips ? `<div class="row">${chips}</div>` : ""}

      ${progress.size && totalSteps
        ? `<div class="progress-wrap"><div class="row between mono small">
            <span>Progresso</span><span>${Math.min(progress.size, totalSteps)}/${totalSteps} fasi</span></div>
            <div class="progress-track"><div class="progress-bar"
              style="width:${Math.round(Math.min(progress.size, totalSteps) / totalSteps * 100)}%"></div></div></div>` : ""}
      <div class="work-foot"><span>${authorClickable(c)
        ? `<button type="button" class="author-link" data-author>${escapeHtml(c.autore)}</button>`
        : escapeHtml(c.autore || "Anonimo")}</span>
      <span class="card-counts">${icon("heart")} ${t.likes_count || 0} ${icon("book")} ${t.comments_count || 0}</span></div>
      <div class="work-actions"></div>
    </div>`;
  /* Copertina e titolo aprono il DETTAGLIO del tutorial, mai il
     lightbox (quello resta solo per le foto dentro il dettaglio). */
  card.querySelectorAll("[data-open]").forEach((el) => {
    el.onclick = () => openDrawer(t.id);
    el.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDrawer(t.id); }
    };
  });
  const authorBtn = card.querySelector("[data-author]");
  if (authorBtn) authorBtn.onclick = (e) => { e.stopPropagation(); openAuthorPage(c.autore); };
  const actions = card.querySelector(".work-actions");
  const addBtn = (name, label, cls, fn, short) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "icon-btn " + cls;
    b.innerHTML = iconBtn(name, short || label); b.title = label; b.setAttribute("aria-label", label);
    b.onclick = (e) => { e.stopPropagation(); fn(); }; actions.appendChild(b);
  };
  addBtn("qr", "Codice QR mostra", "icon-btn-qr", () => openQr(t), "QR");
  addBtn("share", "Condividi", "", () => shareTutorial(t));
  /* Like e Salva anche sulla card (prima solo nel dettaglio, e sulla card
     il cuore era solo un conteggio non cliccabile: sembrava rotto). */
  if (t.pubblico) {
    const likeB = document.createElement("button");
    likeB.type = "button";
    likeB.dataset.likeFor = t.id;
    likeB.onclick = (e) => { e.stopPropagation(); toggleLike(t); };
    actions.appendChild(likeB);
    const saveB = document.createElement("button");
    saveB.type = "button";
    saveB.dataset.bookmarkFor = t.id;
    saveB.onclick = (e) => { e.stopPropagation(); toggleBookmark(t); };
    actions.appendChild(saveB);
    paintLikeBookmarkButtons(t, card);
  }
  if (hasPermesso("in_evidenza")) {
    addBtn("star", t.in_evidenza ? "Rimuovi dall'evidenza" : "Metti in evidenza",
      t.in_evidenza ? "icon-btn-accent" : "", () => toggleFeatured(t), "Evidenza");
  }
  if (canEditTutorial(t)) addBtn("pencil", "Modifica", "", () => openTutorialEditor(t.id));
  if (canModerate()) addBtn("trash", "Elimina", "icon-btn-danger", () => deleteTutorial(t));
  return card;
}
async function deleteTutorial(t) {
  if (!canModerate() && !(isApproved() && t.author_id === state.user?.id)) {
    toast("Permesso insufficiente."); return;
  }
  const title = contentOf(t).titolo || "quest'opera";
  if (!await confirmDialog("Eliminare “" + title + "”? Una copia va nel Cestino " +
    "di questo browser (Studio → Backup · Cestino) e potrai ripristinarla come bozza.")) return;
  trashAdd("opera", title, { bozza: t.bozza || null, pubblico: t.pubblico || null,
    stato: t.stato || "bozza", in_evidenza: Boolean(t.in_evidenza) });
  const { error } = await state.sb.from("tutorials").delete().eq("id", t.id);
  if (error) return toast("Errore: " + error.message);
  if (state.drawerId === t.id) closeDrawer();
  await loadTutorials(); renderAll();
  toast("Opera eliminata · copia nel Cestino (Studio → Backup · Cestino).");
}
/* Dimensione blocco: larghezza % della pagina (30–100) + scala font/media
   (0.7–1.6). Config vecchie senza `dimensione`: 100% / 1× (invariato). */
function blockSize(blk) {
  const d = blk?.dimensione || {};
  const larghezza = Number(d.larghezza);
  const scala = Number(d.scala);
  return {
    larghezza: Number.isFinite(larghezza) ? Math.max(30, Math.min(100, larghezza)) : 100,
    scala: Number.isFinite(scala) && scala > 0 ? Math.max(0.7, Math.min(1.6, scala)) : 1
  };
}
function applyBlockStyle(sec, blk, idx) {
  const st = blk.stile || {};
  const size = blockSize(blk);
  sec.style.width = size.larghezza + "%";
  sec.style.alignSelf = size.larghezza < 100 ? "flex-start" : "";
  sec.style.setProperty("--blk-scale", String(size.scala));
  if (st.bg) sec.style.backgroundColor = st.bg;
  if (st.colore) sec.style.color = st.colore;
  if (st.fontSize) sec.style.fontSize = st.fontSize;
  if (st.padding) sec.style.padding = st.padding;
  if (st.fontFamily) { loadGoogleFont(st.fontFamily); sec.style.fontFamily = `'${st.fontFamily}',sans-serif`; }
  if (blk.x || blk.y) sec.style.transform = `translate3d(${blk.x || 0}px,${blk.y || 0}px,0)`;
  if (st.css) {
    for (const rule of String(st.css).split(";")) {
      const i = rule.indexOf(":");
      if (i < 1) continue;
      const prop = rule.slice(0, i).trim().toLowerCase();
      const val = rule.slice(i + 1).trim();
      if (/url\(|expression|javascript:|-moz-binding|behavior/i.test(val)) continue;
      if (["position", "z-index"].includes(prop)) continue;
      try { sec.style.setProperty(prop, val); } catch (_) { /* ignora */ }
    }
  }
  /* Il livello vince sempre sul CSS personalizzato. */
  sec.style.zIndex = String(blockLayerValue(blk, idx || 0));
}
let revealObserver = null;
function observeReveal(el) {
  if (state.editing || prefersReducedMotion()) {
    el.classList.add("in"); return;
  }
  el.classList.add("reveal");
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (en.isIntersecting) {
          en.target.classList.add("in"); revealObserver.unobserve(en.target);
          setTimeout(() => { en.target.style.transitionDelay = ""; }, 900);
        }
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
  }
  revealObserver.observe(el);
}
/* ================= Carosello home: sempre visibile =================
   Opere pubblicate (in evidenza prima, poi più recenti, fallback foto fasi)
   alternate con le foto caricate dall'admin; segnaposto se non c'è nulla. */
let heroTimer = null;
function heroSlides() {
  const adminSlides = (activeConfig().carosello || []).filter((x) => x?.src)
    .map((x) => ({
      kind: "admin", src: x.src, thumb: x.thumb || "", tipo: x.tipo === "video" ? "video" : "image",
      titolo: x.titolo || "Laboratorio di Scultura",
      testo: x.testo || "Opere e tutorial degli studenti del Liceo Casorati di Novara.",
      tag: "In evidenza", tutorialId: null
    }));
  /* Tutte le opere pubblicate entrano nel giro (non solo le in evidenza):
     prima le in evidenza, poi le altre dalla più recente. Senza copertina
     si usa la prima foto/video delle fasi. */
  const stamp = (t) => {
    const n = Date.parse(t.aggiornato || t.pubblico?.aggiornato || "");
    return Number.isFinite(n) ? n : 0;
  };
  const workSlides = state.tutorials
    .filter((t) => t.pubblico)
    .map((t) => ({ t, cover: coverMedia(t.pubblico) }))
    .filter((x) => x.cover.src)
    .sort((a, b) => (Number(Boolean(b.t.in_evidenza)) - Number(Boolean(a.t.in_evidenza))) ||
      stamp(b.t) - stamp(a.t))
    .map(({ t, cover }) => ({
      kind: "opera", src: cover.src, thumb: cover.thumb || "", tipo: cover.tipo,
      titolo: t.pubblico.titolo || "Senza titolo",
      testo: t.pubblico.descrizione || "",
      tag: t.in_evidenza ? "In evidenza"
        : (CATEGORIES[t.pubblico.categoria]?.label || t.pubblico.categoria || "Opera"),
      tutorialId: t.id
    }));
  if (adminSlides.length || workSlides.length) {
    /* Foto admin e opere si alternano (opera, admin, opera…), così le opere
       pubblicate scorrono in home anche se l'admin ha caricato foto proprie.
       Totale massimo 12 slide. */
    const MAX = 12, merged = [];
    let ai = 0, wi = 0;
    while (merged.length < MAX && (wi < workSlides.length || ai < adminSlides.length)) {
      if (wi < workSlides.length) merged.push(workSlides[wi++]);
      if (merged.length < MAX && ai < adminSlides.length) merged.push(adminSlides[ai++]);
    }
    return merged;
  }
  /* Nessuna opera pubblicata: segnaposto con logo e gradienti della scuola. */
  return [
    { kind: "placeholder", grad: "grad-a", tag: 'Liceo "Felice Casorati" · Novara',
      titolo: "Laboratorio di Scultura",
      testo: "Qui scorreranno le foto delle opere degli studenti: gesso, filo, terracotta e nuove forme." },
    { kind: "placeholder", grad: "grad-b", tag: "Arti Figurative · Scenografia · Design",
      titolo: "Forma, materia, spazio",
      testo: "Tutorial passo passo e schede espositive con QR code, dal laboratorio alla mostra." },
    { kind: "placeholder", grad: "grad-c", tag: "Prossimamente in home",
      titolo: "Le vostre opere, in grande",
      testo: "Pubblica un tutorial o carica le foto del carosello da Studio → Sito." }
  ];
}
function renderHeroCarousel() {
  if (state.loading) {
    const sk = document.createElement("section");
    sk.className = "hero-carousel skeleton-hero";
    sk.setAttribute("aria-label", "Caricamento carosello opere");
    sk.innerHTML = `<div class="skeleton-line w40"></div><div class="skeleton-line w70"></div>`;
    return sk;
  }
  const slides = heroSlides(); /* mai vuoto: vedi heroSlides() */
  const root = document.createElement("section");
  root.className = "hero-carousel";
  root.setAttribute("aria-roledescription", "carosello");
  root.setAttribute("aria-label", "Foto e opere in evidenza");
  root.tabIndex = 0;
  const track = document.createElement("div");
  track.className = "hero-track";
  /* Scorrimento SOLO orizzontale: clone di ultima/prima slide ai due capi,
     così anche il passaggio ultima→prima entra da destra (e prima→ultima
     da sinistra) senza mai tornare indietro né muoversi in verticale. */
  const makeSlide = (sl, i, clone) => {
    const slide = document.createElement("article");
    slide.className = "hero-slide" + (i === 0 && !clone ? " active" : "") +
      (sl.kind === "placeholder" ? " hero-placeholder " + sl.grad : "");
    slide.dataset.index = i;
    if (clone) { slide.dataset.clone = "1"; slide.setAttribute("aria-hidden", "true"); }
    const media = sl.kind === "placeholder"
      ? `<img class="hero-placeholder-logo" src="logo-casorati.svg?v=20261227b" width="420" height="294" alt="" aria-hidden="true" onerror="this.outerHTML='<span class=&quot;hero-placeholder-logo logo-fallback logo-fallback-hero&quot; aria-hidden=&quot;true&quot;>FC</span>'" />`
      : sl.tipo === "video"
        ? `<video class="hero-media" src="${escapeHtml(safeUrl(sl.src))}" muted loop playsinline preload="metadata"></video>`
        : `<img class="hero-media" src="${escapeHtml(safeUrl(thumbSrc(sl)))}"${corsAttr(thumbSrc(sl))}${thumbFallback(sl)} alt="${escapeHtml(sl.titolo || "")}" decoding="async" ${i ? 'loading="lazy" fetchpriority="low"' : 'fetchpriority="high"'} />`;
    const hint = sl.kind === "opera" ? "Tocca per aprire l'opera"
      : sl.kind === "admin" ? (sl.tipo === "video" ? "Tocca per guardare il video" : "Tocca per ingrandire")
      : "Tocca per vedere i tutorial";
    slide.title = hint;
    slide.innerHTML = `
      ${media}
      <div class="hero-shade"></div>
      <div class="hero-caption">
        <span class="tag tag-yellow">${escapeHtml(sl.tag || "In evidenza")}</span>
        <h2>${escapeHtml(sl.titolo || "Senza titolo")}</h2>
        ${sl.testo ? `<p>${escapeHtml(sl.testo)}</p>` : ""}
        <span class="hero-open-hint" aria-hidden="true">${sl.tipo === "video" && sl.kind === "admin" ? "▶" : "↗"} ${hint}</span>
        ${sl.tutorialId ? `<button type="button" class="btn btn-yellow" data-open ${clone ? 'tabindex="-1"' : ""}>Apri opera →</button>` : ""}
      </div>`;
    const open = slide.querySelector("[data-open]");
    if (open) open.onclick = () => openSlide(sl);
    return slide;
  };
  const multi = slides.length > 1;
  if (multi) track.appendChild(makeSlide(slides[slides.length - 1], slides.length - 1, true));
  slides.forEach((sl, i) => track.appendChild(makeSlide(sl, i, false)));
  if (multi) track.appendChild(makeSlide(slides[0], 0, true));
  root.appendChild(track);
  const reduced = prefersReducedMotion();
  let index = 0, pos = multi ? 1 : 0, paused = false, settleTimer = null;
  const dots = document.createElement("div");
  dots.className = "hero-dots";
  const slideEls = [...track.querySelectorAll(".hero-slide")];
  const realSlide = (i) => slideEls.find((s) => !s.dataset.clone && Number(s.dataset.index) === i);
  let paintedIndex = -1;
  const paint = (animate) => {
    track.style.transition = animate && !reduced ? "" : "none";
    track.style.transform = `translate3d(${-pos * 100}%, 0, 0)`;
    if (paintedIndex !== index) {
      const prev = realSlide(paintedIndex), cur = realSlide(index);
      prev?.classList.remove("active");
      prev?.querySelector("video")?.pause();
      cur?.classList.add("active");
      cur?.querySelector("video")?.play().catch(() => {});
      const dotEls = dots.children;
      dotEls[paintedIndex]?.classList.remove("active");
      dotEls[index]?.classList.add("active");
      paintedIndex = index;
    }
    const cur = slides[index];
    if (cur) root.setAttribute("aria-label",
      "Foto e opere in evidenza: " + (cur.titolo || "") +
      ". Premi Invio per aprirla, frecce per cambiare foto.");
  };
  /* Se siamo su un clone (fine transizione), salta senza animazione alla
     slide vera equivalente: stessa immagine, nessun movimento visibile. */
  const settle = () => {
    clearTimeout(settleTimer); settleTimer = null;
    if (!multi) return;
    if (pos === 0) { pos = slides.length; paint(false); }
    else if (pos === slides.length + 1) { pos = 1; paint(false); }
  };
  track.addEventListener("transitionend", (e) => {
    if (e.propertyName === "transform") settle();
  });
  /* dir=+1: nuova foto entra da destra, vecchia esce a sinistra.
     dir=-1: speculare. Vale per autoplay, frecce, punti, tastiera e swipe. */
  const go = (next, dir = 1) => {
    if (!multi) return;
    settle(); /* chiude un eventuale giro precedente prima di ripartire */
    void track.offsetWidth; /* applica il salto istantaneo prima di animare */
    const target = ((next % slides.length) + slides.length) % slides.length;
    if (dir > 0 && index === slides.length - 1 && target === 0) pos = slides.length + 1;
    else if (dir < 0 && index === 0 && target === slides.length - 1) pos = 0;
    else pos = target + 1;
    index = target;
    paint(true);
    if (reduced) settle();
    else { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 800); }
  };
  slides.forEach((sl, i) => {
    const d = document.createElement("button");
    d.type = "button";
    d.className = i === 0 ? "active" : "";
    d.setAttribute("aria-label", "Vai alla foto " + (i + 1) + ": " + (sl.titolo || ""));
    d.onclick = () => { if (i !== index) go(i, i > index ? 1 : -1); restart(); };
    dots.appendChild(d);
  });
  if (slides.length > 1) {
    for (const [cls, label, short, dir] of [["hero-prev", "Foto precedente", "Prima", -1],
                                     ["hero-next", "Foto successiva", "Dopo", 1]]) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "hero-arrow " + cls;
      b.innerHTML = `<span class="hero-arrow-glyph" aria-hidden="true">${dir < 0 ? "‹" : "›"}</span><span class="ic-label">${short}</span>`;
      b.setAttribute("aria-label", label); b.title = label;
      b.onclick = () => { go(index + dir, dir); restart(); };
      root.appendChild(b);
    }
    root.appendChild(dots);
  }
  const restart = () => {
    clearInterval(heroTimer); heroTimer = null;
    if (slides.length > 1 && !reduced && !state.editing) {
      heroTimer = setInterval(() => { if (!paused && !document.hidden) go(index + 1, 1); }, 5200);
    }
  };
  root.addEventListener("pointerenter", () => { paused = true; });
  root.addEventListener("pointerleave", () => { paused = false; });
  root.addEventListener("focusin", () => { paused = true; });
  root.addEventListener("focusout", () => { paused = false; });
  /* Ogni slide si apre con un tocco/click (o Invio/Spazio):
     opera → dettaglio; foto admin → lightbox; video admin → lettore;
     segnaposto → elenco tutorial. L'autoplay si ferma finché è aperto. */
  const overlayOpen = () =>
    !$("lightbox").classList.contains("hidden") ||
    !$("detail-drawer").classList.contains("hidden") ||
    $("modal-root").childElementCount > 0;
  const openSlide = (sl) => {
    if (!sl) return;
    paused = true;
    clearInterval(heroTimer); heroTimer = null;
    if (sl.kind === "placeholder") { goToWorksPage(); return; }
    if (sl.kind === "opera" && sl.tutorialId) openDrawer(sl.tutorialId);
    else if (sl.tipo === "video") {
      const { body } = openModal(sl.titolo || "Video");
      body.innerHTML = `<video class="hero-video-player" src="${escapeHtml(safeUrl(sl.src))}"
        controls autoplay playsinline preload="metadata"></video>
        ${sl.testo ? `<p>${escapeHtml(sl.testo)}</p>` : ""}`;
      body.querySelector("video")?.play().catch(() => {});
    } else {
      const group = slides.filter((x) => x.kind === "admin" && x.tipo !== "video")
        .map((x) => ({ src: x.src, caption: x.titolo || "" }));
      openLightbox(sl.src, sl.titolo || "", group.length ? group : undefined);
    }
    /* Riprendi l'autoplay solo dopo la chiusura di lightbox/dettaglio/lettore. */
    const resume = setInterval(() => {
      if (!root.isConnected) { clearInterval(resume); return; }
      if (!overlayOpen()) { clearInterval(resume); paused = false; restart(); }
    }, 500);
  };
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { go(index - 1, -1); restart(); }
    if (e.key === "ArrowRight") { go(index + 1, 1); restart(); }
    if ((e.key === "Enter" || e.key === " ") && !e.target.closest("button")) {
      e.preventDefault(); openSlide(slides[index]);
    }
  });
  /* Swipe/drag: la pista segue il dito SOLO in orizzontale (y sempre 0);
     trascina a sinistra = foto successiva, a destra = precedente. */
  let drag = null;
  root.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    settle();
    const slideEl = e.target.closest(".hero-slide");
    drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, horizontal: false,
             t: Date.now(), slide: slideEl ? Number(slideEl.dataset.index) : index };
    paused = true;
  });
  const paintDrag = rafCoalesce((dx) => {
    track.style.transition = "none";
    track.style.transform = `translate3d(calc(${-pos * 100}% + ${dx}px), 0, 0)`;
  });
  root.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.horizontal && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
      drag.horizontal = true;
      try { root.setPointerCapture(e.pointerId); } catch (_) {}
    }
    drag.dy = dy;
    if (!drag.horizontal) return;
    drag.dx = dx;
    paintDrag(dx);
  });
  const endDrag = (e) => {
    paintDrag.cancel();
    if (!drag) return;
    const d = drag;
    drag = null;
    const totalX = e.clientX - d.x, totalY = e.clientY - d.y;
    /* Tap (quasi fermo e breve) = apri; swipe/drag = cambia foto o torna
       indietro, senza mai aprire per sbaglio. */
    const isTap = e.type === "pointerup" && !d.horizontal &&
      Math.hypot(totalX, totalY) < 10 && Date.now() - d.t < 700;
    if (isTap) { openSlide(slides[d.slide] || slides[index]); return; }
    paused = false;
    if (d.horizontal && Math.abs(d.dx) > 48) {
      go(index + (d.dx < 0 ? 1 : -1), d.dx < 0 ? 1 : -1); restart();
    } else if (multi) paint(true); /* torna alla foto corrente, in orizzontale */
  };
  root.addEventListener("pointerup", endDrag);
  root.addEventListener("pointercancel", endDrag);
  paint(false); restart();
  return root;
}
function skeletonCards(n) {
  const grid = document.createElement("div");
  grid.className = "works-grid skeleton-grid";
  grid.setAttribute("aria-label", "Caricamento opere");
  for (let i = 0; i < n; i++) {
    const card = document.createElement("div");
    card.className = "work-card skeleton-card";
    card.innerHTML = `<div class="skeleton-media"></div><div class="work-body">
      <div class="skeleton-line w40"></div><div class="skeleton-line w85"></div>
      <div class="skeleton-line w70"></div><div class="skeleton-line w40"></div></div>`;
    grid.appendChild(card);
  }
  return grid;
}
/* Filtri accanto a "Opere & tutorial" (non in alto a destra): i nodi
   vivono in #filter-home e vengono spostati nel blocco opere; prima di
   ogni re-render tornano a casa, cosi' canvas.innerHTML non li distrugge. */
let filtersClaimed = false;
function parkFilters() {
  const home = $("filter-home"); if (!home) return;
  for (const id of ["category-filter", "filter-toggle", "filter-bar"]) {
    const el = $(id); if (el) home.appendChild(el);
  }
  filtersClaimed = false;
}
function renderBlocks() {
  parkFilters();
  const canvas = $("page-canvas");
  clearInterval(heroTimer); heroTimer = null;
  canvas.innerHTML = "";
  canvas.classList.toggle("grid-snap", state.editing && state.dragMode);
  const page = currentPage();
  if (!page) { renderLayersPanel(); return; }
  ensureLayers(page);
  if (page.id === activeConfig().pagine[0]?.id) {
    canvas.appendChild(renderHeroCarousel()); /* carosello sempre in home */
    const vai = document.createElement("div");
    vai.className = "vai-tutorial-bar no-print";
    vai.innerHTML = `<button type="button" class="btn btn-yellow vai-tutorial-btn">
      ${icon("grid")}<span>Vai ai tutorial</span>${icon("chevDown")}</button>`;
    vai.querySelector("button").onclick = goToWorksPage;
    canvas.appendChild(vai);
    const cont = renderContinue();
    if (cont) canvas.appendChild(cont);
    const hasEventsBlock = (page.blocchi || []).some((b) => b.tipo === "eventi");
    if (!hasEventsBlock && sortedEvents().length) {
      const sec = document.createElement("section");
      sec.className = "block";
      sec.innerHTML = `<h3>Attività & mostre</h3>`;
      sec.appendChild(renderEventsList(5));
      canvas.appendChild(sec);
      observeReveal(sec);
    }
  }
  (page.blocchi || []).forEach((blk, idx) => {
    if (blk.visibile === false && !state.editing) return;
    const sec = document.createElement("section");
    sec.className = "block" + (blk.visibile === false ? " invisible-block" : "") +
      (state.selectedBlockId === blk.id ? " selected" : "");
    sec.dataset.blockId = blk.id;
    applyBlockStyle(sec, blk, idx);
    renderBlockContent(sec, blk);
    if (blk.contenuto?.icona && blk.tipo !== "pulsante" && blk.tipo !== "opere") {
      const badge = document.createElement("span");
      badge.className = "block-icon-badge";
      badge.innerHTML = icon(blk.contenuto.icona);
      badge.setAttribute("aria-hidden", "true");
      sec.appendChild(badge);
    }
    if (state.editing) {
      sec.addEventListener("click", (e) => {
        if (e.target.closest("button,a,input,select,textarea,video")) return;
        selectBlock(blk.id);
      });
      sec.querySelectorAll("img").forEach((im) => { im.draggable = false; });
      addBlockEditorChrome(sec, blk);
      enableDrag(sec, blk);
    }
    canvas.appendChild(sec);
    observeReveal(sec);
    sec.querySelectorAll(".work-card").forEach((card, i) => {
      card.style.animationDelay = Math.min(i, 10) * 50 + "ms";
    });
  });
  renderLayersPanel();
}
/* Maniglia di trascinamento + aggiunta rapida media, solo in modifica. */
function addBlockEditorChrome(sec, blk) {
  const editable = blockEditableByMe(blk);
  const handle = document.createElement("button");
  handle.type = "button";
  handle.className = "drag-handle" + (blk.bloccato ? " locked" : "");
  handle.dataset.dragHandle = "1";
  handle.innerHTML = icon(blk.bloccato ? "lock" : "grip") + `<span>L${blk.livello}</span>`;
  handle.title = blk.bloccato
    ? "Elemento bloccato (livello " + blk.livello + ")"
    : "Trascina per spostare · Livello " + blk.livello;
  handle.setAttribute("aria-label", handle.title);
  if (!editable) handle.disabled = true;
  sec.appendChild(handle);
  /* Maniglia di ridimensionamento in basso a destra (mouse + tocco). */
  const resize = document.createElement("button");
  resize.type = "button";
  resize.className = "resize-handle" + (blk.bloccato ? " locked" : "");
  resize.dataset.resizeHandle = "1";
  resize.innerHTML = blk.bloccato ? icon("lock") : icon("move");
  resize.title = blk.bloccato
    ? "Elemento bloccato: sbloccalo per ridimensionarlo"
    : "Trascina per ridimensionare · frecce da tastiera";
  resize.setAttribute("aria-label", resize.title);
  if (!editable) resize.disabled = true;
  sec.appendChild(resize);
  enableResize(sec, blk, resize);
  if (!editable || blk.bloccato) return;
  const bar = document.createElement("span");
  bar.className = "block-add-media";
  const b = document.createElement("button");
  b.type = "button"; b.className = "icon-btn";
  b.innerHTML = iconBtn("gallery", "Media");
  b.title = "Aggiungi foto e video qui (selezione multipla)";
  b.setAttribute("aria-label", b.title);
  b.onclick = async (e) => {
    e.stopPropagation();
    try {
      const medias = await pickMultipleAndUpload(showUploadProgress, "all");
      if (medias.length) {
        applyMediasToBlock(blk, medias);
        toast(medias.length + " media aggiunti alla bozza.");
      }
    } catch (err) { toast("Errore: " + err.message); }
    finally { hideUploadProgress(); }
  };
  bar.appendChild(b);
  sec.appendChild(bar);
}
/* ================= Eventi & mostre (in site config) ================= */
function sortedEvents() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return [...(activeConfig().eventi || [])]
    .filter((e) => e && e.titolo)
    .map((e) => ({ ...e, _date: e.data ? new Date(e.data + "T00:00:00") : null }))
    .sort((a, b) => {
      const aPast = a._date && a._date < today, bPast = b._date && b._date < today;
      if (aPast !== bPast) return aPast ? 1 : -1;
      return (a._date || 0) - (b._date || 0);
    });
}
function renderEventsList(limit) {
  const wrap = document.createElement("div");
  wrap.className = "events-list";
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const events = sortedEvents().slice(0, limit || 12);
  if (!events.length) {
    wrap.innerHTML = `<div class="empty">Nessuna attività in programma.</div>`;
    return wrap;
  }
  for (const ev of events) {
    const past = ev._date && ev._date < today;
    const row = document.createElement("article");
    row.className = "event-item" + (past ? " event-past" : "");
    const dateLabel = ev._date
      ? ev._date.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "long", year: "numeric" })
      : "Data da definire";
    const linked = ev.tutorial_id
      ? state.tutorials.find((t) => t.id === ev.tutorial_id && t.pubblico) : null;
    row.innerHTML = `
      <div class="event-date"><strong>${ev._date ? ev._date.getDate() : "—"}</strong>
        <span>${ev._date ? escapeHtml(ev._date.toLocaleDateString("it-IT", { month: "short" })) : ""}</span></div>
      <div class="event-main">
        <h4>${escapeHtml(ev.titolo)} ${past ? `<span class="tag">Passato</span>` : ""}</h4>
        <p class="mono small muted">${escapeHtml(dateLabel)}${ev.ora ? " · " + escapeHtml(ev.ora) : ""}
          ${ev.luogo ? " · " + escapeHtml(ev.luogo) : ""}</p>
        ${ev.descrizione ? `<p>${escapeHtml(ev.descrizione)}</p>` : ""}
        <span class="row" data-event-actions></span>
      </div>`;
    const actions = row.querySelector("[data-event-actions]");
    if (linked) {
      const open = document.createElement("button");
      open.type = "button"; open.className = "btn btn-sm btn-yellow";
      open.textContent = "Apri opera";
      open.onclick = () => openDrawer(linked.id);
      const qr = document.createElement("button");
      qr.type = "button"; qr.className = "btn btn-sm btn-alt";
      qr.textContent = "QR mostra";
      qr.onclick = () => openQr(linked);
      actions.append(open, qr);
    }
    wrap.appendChild(row);
  }
  return wrap;
}
function renderBlockContent(sec, blk) {
  const c = blk.contenuto || {};
  const now = Date.now();
  if (blk.tipo === "opere") {
    const works = filteredTutorials(c.solo_evidenza);
    const head = document.createElement("div");
    head.className = "works-head";
    head.innerHTML = `<h2>${c.icona ? icon(c.icona, "ic-title") : ""}${escapeHtml(c.titolo || "Opere & tutorial")}</h2>
      <span class="count-chip" title="${works.length} opere">${works.length}</span>
      <span class="works-filter-tools"></span>`;
    sec.appendChild(head);
    /* Area personale (tablet/desktop e telefono): i miei Like e Salvati.
       Solo con account approvato, icona + piccola etichetta + conteggio. */
    if (isApproved() && !filtersClaimed) {
      const personal = document.createElement("div");
      personal.className = "personal-bar";
      personal.setAttribute("aria-label", "Le mie opere");
      const mode = state.onlyLikes ? "like" : state.onlyBookmarks ? "salvati" : "tutti";
      personal.innerHTML = `
        <button type="button" class="personal-btn ${mode === "tutti" ? "active" : ""}" data-personal="tutti">${iconBtn("grid", "Tutte")}</button>
        <button type="button" class="personal-btn ${mode === "like" ? "active" : ""}" data-personal="like">${iconBtn("heart", "Mi piace · " + state.myLikes.size)}</button>
        <button type="button" class="personal-btn ${mode === "salvati" ? "active" : ""}" data-personal="salvati">${iconBtn("bookmark", "Salvati · " + state.myBookmarks.size)}</button>`;
      personal.querySelectorAll("[data-personal]").forEach((b) => b.onclick = () => {
        state.onlyLikes = b.dataset.personal === "like";
        state.onlyBookmarks = b.dataset.personal === "salvati";
        state.bottomTab = state.onlyBookmarks ? "preferiti" : "tutorial";
        if (state.onlyLikes && !state.myLikes.size) toast("Nessun like ancora: tocca Like su un'opera.");
        if (state.onlyBookmarks && !state.myBookmarks.size) toast("Nessuna opera salvata: tocca Salva su un'opera.");
        animateFilterChange(); renderChromeButtons();
      });
      sec.appendChild(personal);
    }
    if (!filtersClaimed) {
      filtersClaimed = true;
      const tools = head.querySelector(".works-filter-tools");
      const cat = $("category-filter"), tog = $("filter-toggle"), bar = $("filter-bar");
      if (cat) tools.appendChild(cat);
      if (tog) tools.appendChild(tog);
      if (bar) sec.appendChild(bar);
    }
    if (state.loading) {
      sec.appendChild(skeletonCards(6));
    } else if (!works.length) {
      const empty = document.createElement("div");
      empty.className = "empty empty-cta";
      const msg = state.offline && !state.tutorials.length
        ? "Connessione non disponibile e nessuna copia salvata su questo dispositivo."
        : state.onlyLikes
        ? "Nessuna opera con Like: apri un'opera e tocca Like."
        : state.onlyBookmarks
        ? "Nessuna opera salvata: apri un'opera e tocca Salva."
        : "Nessuna opera corrisponde ai filtri.";
      empty.innerHTML = `<p>${escapeHtml(msg)}</p>
        <span class="row" style="justify-content:center">
        ${state.offline && !state.tutorials.length
          ? `<button type="button" class="btn btn-yellow" data-empty-retry>${icon("refresh")}<span>Riprova</span></button>`
          : state.onlyLikes || state.onlyBookmarks
          ? `<button type="button" class="btn btn-yellow" data-empty-all>${icon("grid")}<span>Vedi tutte</span></button>`
          : `<button type="button" class="btn btn-yellow" data-empty-reset>${icon("refresh")}<span>Azzera filtri</span></button>
             <button type="button" class="btn btn-alt" data-empty-new>${icon("plus")}<span>Nuovo tutorial</span></button>`}
        </span>`;
      sec.appendChild(empty);
      empty.querySelector("[data-empty-retry]")?.addEventListener("click", () => location.reload());
      empty.querySelector("[data-empty-all]")?.addEventListener("click", () => {
        state.onlyLikes = false; state.onlyBookmarks = false;
        animateFilterChange(); renderChromeButtons();
      });
      empty.querySelector("[data-empty-reset]")?.addEventListener("click", () => {
        $("filter-reset")?.click();
      });
      empty.querySelector("[data-empty-new]")?.addEventListener("click", () =>
        $("new-tutorial-btn")?.click());
    } else {
      const grid = document.createElement("div");
      grid.className = "works-grid";
      works.forEach((t, i) => grid.appendChild(workCard(t, i < 4)));
      sec.appendChild(grid);
    }
    return;
  }
  if (blk.tipo === "annuncio") {
    sec.classList.add("stripes");
    const items = (c.items || []).filter((it) => {
      const sOk = !it.inizio || new Date(it.inizio).getTime() <= now;
      const eOk = !it.fine || new Date(it.fine).getTime() >= now;
      return sOk && eOk;
    });
    sec.innerHTML = `<div class="block-inner"><h3>${escapeHtml(c.titolo || "Annunci")}</h3>
      ${items.length ? items.map((it) => `<p class="announcement-item">• ${escapeHtml(it.testo)}</p>`).join("")
        : `<p class="muted small">Nessun annuncio attivo.</p>`}</div>`;
    return;
  }
  if (blk.tipo === "galleria") {
    sec.innerHTML = `<h3>${escapeHtml(c.titolo || "Galleria")}</h3>`;
    const grid = document.createElement("div");
    grid.className = "gallery-grid";
    for (const im of c.immagini || []) {
      const fig = document.createElement("figure");
      fig.className = "gallery-item";
      fig.innerHTML = `${mediaHtml({ tipo: im.tipo || "image", src: im.src, thumb: im.thumb }, im.didascalia)}
        <figcaption>${escapeHtml(im.didascalia || "")}</figcaption>`;
      const img = fig.querySelector("img");
      if (img) img.onclick = () => openLightbox(im.src, im.didascalia || "",
        (c.immagini || []).filter((x) => x.src && x.tipo !== "video")
          .map((x) => ({ src: x.src, caption: x.didascalia || "" })));
      grid.appendChild(fig);
    }
    if (!(c.immagini || []).length) grid.innerHTML = `<div class="empty">Galleria vuota.</div>`;
    sec.appendChild(grid);
    return;
  }
  if (blk.tipo === "eventi") {
    sec.innerHTML = `<h3>${escapeHtml(c.titolo || "Attività & mostre")}</h3>`;
    sec.appendChild(renderEventsList());
    return;
  }
  if (blk.tipo === "timeline") {
    sec.innerHTML = `<h3>${escapeHtml(c.titolo || "Timeline")}</h3>
      <div class="timeline-grid">${(c.eventi || []).map((ev) =>
        `<div class="timeline-item"><div class="year">${escapeHtml(ev.anno || "")}</div>
         <p>${escapeHtml(ev.testo || "")}</p></div>`).join("")}</div>`;
    return;
  }
  if (blk.tipo === "immagine" || blk.tipo === "video") {
    sec.innerHTML = `${c.titolo ? `<h3>${escapeHtml(c.titolo)}</h3>` : ""}
      ${mediaHtml({ tipo: blk.tipo === "video" ? "video" : "image", src: c.src, thumb: c.thumb }, c.didascalia, "block-media")}
      ${c.didascalia ? `<p class="mono small">${escapeHtml(c.didascalia)}</p>` : ""}
      ${c.testo ? `<p>${escapeHtml(c.testo)}</p>` : ""}`;
    const img = sec.querySelector("img");
    if (img) img.onclick = () => openLightbox(c.src, c.didascalia || c.titolo || "");
    return;
  }
  if (blk.tipo === "pulsante") {
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-yellow";
    b.innerHTML = (c.icona ? icon(c.icona) : "") +
      `<span>${escapeHtml(c.etichetta || "Apri")}</span>`;
    b.onclick = () => {
      if (state.editing) return;
      if (c.azione === "nuovo_tutorial") openTutorialEditor(null);
      else if (c.azione === "esposizione") {
        const f = state.tutorials.find((t) => t.in_evidenza && t.pubblico) ||
                  state.tutorials.find((t) => t.pubblico);
        if (f) location.hash = "#esposizione=" + encodeURIComponent(f.id);
      } else if (c.azione === "su") window.scrollTo({ top: 0, behavior: "smooth" });
      else if (c.url) {
        const u = safeUrl(c.url);
        if (u.startsWith("#")) location.hash = u;
        else window.open(u, "_blank", "noopener");
      }
    };
    sec.appendChild(b);
    if (c.testo) sec.insertAdjacentHTML("beforeend", `<p>${escapeHtml(c.testo)}</p>`);
    return;
  }
  /* testo, contatti, esposizione e fallback */
  sec.classList.add("dots");
  sec.innerHTML = `<div class="block-inner">
    ${c.tag ? `<span class="tag tag-red">${escapeHtml(c.tag)}</span>` : ""}
    ${c.titolo ? `<h2>${escapeHtml(c.titolo)}</h2>` : ""}
    ${c.testo ? `<p>${escapeHtml(c.testo)}</p>` : ""}
    ${blk.tipo === "esposizione" ? `<p class="mono small">Scansiona il QR accanto a un'opera, oppure apri il QR da una scheda opera.</p>` : ""}
  </div>`;
}

/* ================= Dettaglio, commenti, esposizione, QR ================= */
function openDrawer(id, fromRoute, resumeFase) {
  const t = state.tutorials.find((x) => x.id === id);
  if (!t) return;
  state.drawerId = id;
  /* Link condivisibile per opera: #opera=<id>. pushState = il tasto
     Indietro del browser torna alla lista, non esce dal sito. */
  if (!fromRoute && t.pubblico && location.hash !== "#opera=" + encodeURIComponent(id)) {
    try { history.pushState(null, "", "#opera=" + encodeURIComponent(id));
      state.drawerPushed = true; } catch (_) { /* file:// ecc. */ }
  }
  updateShareMeta(t);
  recordRecent(t, resumeFase);
  renderDrawer(t, null, resumeFase);
  loadComments(t);
}
function closeDrawer(fromRoute) {
  if (!fromRoute && /^#opera=/.test(location.hash)) {
    if (state.drawerPushed) { state.drawerPushed = false; history.back(); return; }
    try { history.replaceState(null, "", location.pathname + location.search); }
    catch (_) { location.hash = ""; }
  }
  state.drawerPushed = false;
  state.drawerId = null;
  refreshContinue();
  $("detail-drawer").classList.add("hidden");
  $("drawer-backdrop").classList.add("hidden");
  document.body.classList.remove("drawer-open");
}
function operaUrl(id) {
  return location.href.split("#")[0] + "#opera=" + encodeURIComponent(id);
}
function updateShareMeta(t) {
  const c = contentOf(t);
  const cover = coverMedia(c);
  const set = (sel, val) => { const el = document.querySelector(sel);
    if (el && val) el.setAttribute("content", val); };
  const title = (c.titolo || "Opera") + " · " + activeConfig().nome_sito;
  set('meta[property="og:title"]', title);
  set('meta[name="twitter:title"]', title);
  set('meta[property="og:description"]', c.descrizione || "");
  set('meta[name="twitter:description"]', c.descrizione || "");
  if (cover.src && cover.tipo !== "video") {
    set('meta[property="og:image"]', cover.src);
    set('meta[name="twitter:image"]', cover.src);
  }
  set('meta[property="og:url"]', operaUrl(t.id));
}
function renderDrawer(t, previewContent, resumeFase) {
  const c = previewContent || contentOf(t);
  const cat = CATEGORIES[c.categoria] || { sym: "■", label: c.categoria || "" };
  const drawer = $("detail-drawer");
  drawer.classList.remove("hidden");
  $("drawer-backdrop").classList.remove("hidden");
  document.body.classList.add("drawer-open");
  const liked = state.myLikes.has(t.id);
  const saved = state.myBookmarks.has(t.id);
  const m = tutorialMeta(c);
  const siteSafety = activeConfig().sicurezza_default || "";
  const progress = loadProgress(t.id);
  const cover = coverMedia(c); /* fallback: prima foto delle fasi */
  const passi = contentSteps(c);
  const totalSteps = passi.length;
  const doneSteps = [...progress].filter((i) => i < totalSteps).length;
  drawer.innerHTML = `
    <div class="drawer-head">
      <span class="row"><span class="tag tag-yellow">${escapeHtml(cat.label)}</span>
      ${t.in_evidenza ? `<span class="tag tag-red">${icon("star")} In evidenza</span>` : ""}
      ${canEditTutorial(t) || canModerate() ? statusTag(t) : ""}</span>
      <span class="row">
        ${t.pubblico ? `<button type="button" class="icon-btn" data-qr title="Codice QR" aria-label="Codice QR">${iconBtn("qr", "QR")}</button>` : ""}
        ${canEditTutorial(t) ? `<button type="button" class="icon-btn" data-edit title="Modifica" aria-label="Modifica">${iconBtn("pencil", "Modifica")}</button>` : ""}
        ${canModerate() ? `<button type="button" class="icon-btn icon-btn-danger" data-delete title="Elimina" aria-label="Elimina">${iconBtn("trash", "Elimina")}</button>` : ""}
        <button type="button" class="icon-btn" data-close title="Chiudi" aria-label="Chiudi">${iconBtn("x", "Chiudi")}</button>
      </span>
    </div>
    <div class="drawer-progress" aria-hidden="true"><span data-drawer-progress></span></div>
    <div class="drawer-body">
     <div class="detail-layout">
      <section class="detail-stage" aria-label="Media dell'opera">
        <div class="detail-stage-media" data-stage></div>
        <div class="detail-stage-bar">
          <span class="detail-stage-caption" data-stage-caption></span>
          <span class="row">
            <button type="button" class="icon-btn" data-stage-zoom title="Ingrandisci" aria-label="Ingrandisci">${iconBtn("image", "Ingrandisci")}</button>
            <button type="button" class="icon-btn" data-stage-download title="Scarica foto o video" aria-label="Scarica foto o video">${iconBtn("download", "Scarica")}</button>
          </span>
        </div>
        <div class="detail-thumbs" data-thumbs aria-label="Tutti i media"></div>
      </section>
      <aside class="detail-side">
      <div><h2>${escapeHtml(c.titolo || "Senza titolo")}</h2></div>
      ${t.stato === "rifiutato" && t.nota && canEditTutorial(t)
        ? `<div class="warn">Motivo del rifiuto: ${escapeHtml(t.nota)}</div>` : ""}
      <div class="drawer-actions">
        <button type="button" class="btn btn-sm ${liked ? "btn-primary" : "btn-alt"}" data-like data-like-for="${t.id}" title="Mi piace" aria-label="Mi piace">${icon("heart")}<span>${t.likes_count || 0}</span></button>
        <button type="button" class="btn btn-sm ${saved ? "btn-yellow" : "btn-alt"}" data-bookmark data-bookmark-for="${t.id}">${icon("bookmark")}<span>${saved ? "Salvato" : "Salva"}</span></button>
        <button type="button" class="icon-btn" data-print title="Stampa / PDF" aria-label="Stampa o PDF">${iconBtn("printer", "Stampa")}</button>
        <button type="button" class="btn btn-sm btn-blue" data-share>${icon("share")}<span>Condividi</span></button>
        <a class="btn btn-sm btn-green" data-whatsapp target="_blank" rel="noopener" title="Condividi su WhatsApp" aria-label="Condividi su WhatsApp">${icon("share")}<span>WhatsApp</span></a>
        ${totalSteps ? `<button type="button" class="btn btn-sm btn-dark" data-present title="Modalità presentazione per la classe" aria-label="Presentazione in classe">${icon("monitor")}<span>Presenta</span></button>` : ""}
        ${hasPermesso("in_evidenza") ? `<button type="button" class="icon-btn ${t.in_evidenza ? "icon-btn-accent" : ""}" data-feature title="${t.in_evidenza ? "Rimuovi dall'evidenza" : "Metti in evidenza"}" aria-label="${t.in_evidenza ? "Rimuovi dall'evidenza" : "Metti in evidenza"}">${iconBtn("star", "Evidenza")}</button>` : ""}
      </div>
      <div class="row between">
        <h3 class="section-title">Fasi di lavorazione</h3>
        ${totalSteps ? `<span class="row mono small"><span data-progress-label>${doneSteps}/${totalSteps} completate</span>
          <button type="button" class="btn btn-sm btn-alt" data-progress-reset>Azzera</button></span>` : ""}
      </div>
      ${totalSteps ? `<div class="progress-track"><div class="progress-bar" data-progress-bar
        style="width:${Math.round(doneSteps / totalSteps * 100)}%"></div></div>` : ""}
      <div data-steps></div>
      ${c.descrizione ? `<p class="drawer-desc">${escapeHtml(c.descrizione)}</p>` : ""}
      ${infoCardHtml(c, cat)}
      ${(m.sicurezza || siteSafety) ? `<div class="safety-box" role="note">
        <strong>${icon("shield")} Sicurezza</strong>
        ${m.sicurezza ? `<p>${escapeHtml(m.sicurezza)}</p>` : ""}
        ${siteSafety && siteSafety !== m.sicurezza ? `<p class="small">${escapeHtml(siteSafety)}</p>` : ""}
      </div>` : ""}
      <div data-related></div>
      <h3 class="section-title">Commenti</h3>
      <div data-comments><p class="muted small">Caricamento…</p></div>
      ${isApproved() && t.pubblico ? `<form class="comment-form" data-comment-form>
          <input type="text" maxlength="2000" placeholder="Scrivi un commento…" aria-label="Commento" />
          <button type="submit" class="btn btn-sm btn-yellow">Invia</button></form>`
        : `<p class="muted small">${t.pubblico ? "Accedi con un account approvato per commentare, mettere like o salvare." : "I commenti sono attivi dopo la pubblicazione."}</p>`}
      </aside>
     </div>
    </div>`;
  const imageGroup = [];
  if (cover.src && cover.tipo !== "video") {
    imageGroup.push({ src: cover.src, caption: c.titolo || "" });
  }
  passi.forEach((s, i) => {
    s.media.forEach((m) => {
      if (m.tipo !== "video" && !imageGroup.some((x) => x.src === m.src)) {
        imageGroup.push({ src: m.src, caption: (c.titolo || "") + " · Fase " + (i + 1) });
      }
    });
  });
  /* Palco a sinistra: copertina + tutti i media delle fasi (senza doppioni).
     Toccare una fase a destra o una miniatura cambia il media grande. */
  const stageMedia = [];
  if (cover.src) stageMedia.push({ ...cover, label: "Copertina", fase: -1 });
  passi.forEach((s, i) => s.media.forEach((mm) => {
    if (!stageMedia.some((x) => x.src === mm.src && x.tipo === mm.tipo))
      stageMedia.push({ ...mm, label: "Fase " + (i + 1), fase: i });
  }));
  let stageIndex = 0;
  const stageBox = drawer.querySelector("[data-stage]");
  const stageCaption = drawer.querySelector("[data-stage-caption]");
  const thumbsBox = drawer.querySelector("[data-thumbs]");
  const stepBoxes = [];
  function selectStage(idx, fase) {
    if (!stageMedia.length) {
      stageBox.innerHTML = `<div class="empty">Nessun media per questa opera.</div>`;
      stageCaption.textContent = "";
      drawer.querySelector("[data-stage-zoom]").classList.add("hidden");
      drawer.querySelector("[data-stage-download]").classList.add("hidden");
      return;
    }
    stageIndex = Math.max(0, Math.min(idx, stageMedia.length - 1));
    const cur = stageMedia[stageIndex];
    stageBox.innerHTML = mediaHtml(cur, (c.titolo || "") + " · " + cur.label, "detail-stage-item", true, true);
    stageCaption.textContent = cur.label + " · " + (stageIndex + 1) + "/" + stageMedia.length;
    drawer.querySelector("[data-stage-zoom]").classList.toggle("hidden", cur.tipo === "video");
    const img = stageBox.querySelector("img");
    if (img) img.onclick = () => openLightbox(cur.src, (c.titolo || "") + " · " + cur.label, imageGroup);
    thumbsBox.querySelectorAll("[data-thumb]").forEach((b, k) =>
      b.classList.toggle("active", k === stageIndex));
    const activeFase = fase !== undefined ? fase : cur.fase;
    stepBoxes.forEach((b, k) => b.classList.toggle("step-active", k === activeFase));
    if (activeFase >= 0 && !previewContent) recordRecent(t, activeFase);
  }
  thumbsBox.innerHTML = stageMedia.map((mm, k) => `
    <button type="button" class="detail-thumb" data-thumb="${k}" title="${escapeHtml(mm.label)}"
      aria-label="Mostra ${escapeHtml(mm.label)}">
      ${mm.tipo === "video"
        ? `<video src="${escapeHtml(safeUrl(mm.src))}" muted playsinline preload="metadata"></video><span class="detail-thumb-play">${icon("play")}</span>`
        : `<img src="${escapeHtml(safeUrl(thumbSrc(mm)))}"${corsAttr(thumbSrc(mm))}${thumbFallback(mm)} alt="" loading="lazy" decoding="async" fetchpriority="low" />`}
      <small>${escapeHtml(mm.label)}</small>
    </button>`).join("");
  thumbsBox.querySelectorAll("[data-thumb]").forEach((b) =>
    b.onclick = () => selectStage(Number(b.dataset.thumb)));
  drawer.querySelector("[data-stage-download]").onclick = () => {
    const cur = stageMedia[stageIndex];
    if (cur) downloadMedia(cur.src, (c.titolo || "opera") + "-" + cur.label);
  };
  drawer.querySelector("[data-stage-zoom]").onclick = () => {
    const cur = stageMedia[stageIndex];
    if (cur && cur.tipo !== "video")
      openLightbox(cur.src, (c.titolo || "") + " · " + cur.label, imageGroup);
  };
  const steps = drawer.querySelector("[data-steps]");
  passi.forEach((s, i) => {
    const box = document.createElement("div");
    box.className = "step-box" + (progress.has(i) ? " step-done" : "");
    box.innerHTML = `<div class="row between">
        <span class="tag tag-blue">Fase ${String(i + 1).padStart(2, "0")}</span>
        <label class="mono small step-check"><input type="checkbox" data-step-done
          ${progress.has(i) ? "checked" : ""} /> Fatta ✓</label>
      </div>
      <p>${escapeHtml(s.testo || "")}</p>
      ${s.media.length ? `<div class="step-media-list">${s.media.map((m, k) =>
        /* Solo il primo media eager: più video preload=auto insieme
           su iPad si bloccano a vicenda. */
        `<span class="step-media-wrap">${mediaHtml(m, (c.titolo || "") + " fase " + (i + 1), "step-media-item", i === 0 && k === 0)}
          <button type="button" class="media-download-btn" data-media-download="${k}"
            title="Scarica" aria-label="Scarica foto o video della fase ${i + 1}">${iconBtn("download", "Scarica")}</button>
        </span>`).join("")}</div>` : ""}
      <div class="row"><button type="button" class="btn btn-sm btn-alt step-question"
        data-step-question>${icon("question")}<span>Domanda su questa fase</span></button></div>`;
    box.querySelector("[data-step-done]").onchange = (e) => {
      if (e.target.checked) progress.add(i); else progress.delete(i);
      saveProgress(t.id, progress);
      if (!previewContent) recordRecent(t, i);
      box.classList.toggle("step-done", e.target.checked);
      const done = [...progress].filter((n) => n < totalSteps).length;
      const label = drawer.querySelector("[data-progress-label]");
      const bar = drawer.querySelector("[data-progress-bar]");
      if (label) label.textContent = done + "/" + totalSteps + " completate" +
        (done === totalSteps && totalSteps ? " · Finito!" : "");
      if (bar) bar.style.width = Math.round(done / totalSteps * 100) + "%";
      renderBlocks();
    };
    box.querySelectorAll("img").forEach((img, k) => {
      const m = s.media.filter((x) => x.tipo !== "video")[k];
      if (m) img.onclick = () => openLightbox(m.src,
        (c.titolo || "") + " · Fase " + (i + 1), imageGroup);
    });
    box.querySelectorAll("[data-media-download]").forEach((b) => b.onclick = (e) => {
      e.stopPropagation();
      const m = s.media[Number(b.dataset.mediaDownload)];
      if (m) downloadMedia(m.src, (c.titolo || "opera") + "-fase-" + (i + 1));
    });
    box.querySelector("[data-step-question]").onclick = (e) => {
      e.stopPropagation();
      if (!t.pubblico) { toast("Le domande sono attive dopo la pubblicazione."); return; }
      if (!requireApproved("fare una domanda")) return;
      const input = drawer.querySelector("[data-comment-form] input");
      if (!input) return;
      input.value = "Fase " + (i + 1) + ": ";
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => input.focus(), 350);
    };
    box.onclick = (e) => {
      if (e.target.closest("button,input,label,a,video")) return;
      const first = s.media[0];
      const idx = first ? stageMedia.findIndex((x) => x.src === first.src && x.tipo === first.tipo) : -1;
      if (idx >= 0) selectStage(idx, i);
      else { stepBoxes.forEach((b, k) => b.classList.toggle("step-active", k === i));
        if (!previewContent) recordRecent(t, i); }
    };
    stepBoxes.push(box);
    steps.appendChild(box);
  });
  if (Number.isInteger(resumeFase) && totalSteps) {
    const rf = Math.max(0, Math.min(resumeFase, totalSteps - 1));
    let idx = stageMedia.findIndex((x) => x.fase === rf);
    if (idx < 0 && passi[rf].media[0])
      idx = stageMedia.findIndex((x) => x.src === passi[rf].media[0].src);
    selectStage(idx >= 0 ? idx : 0, rf);
    requestAnimationFrame(() => setTimeout(() =>
      stepBoxes[rf]?.scrollIntoView({ behavior: "smooth", block: "center" }), 60));
  } else selectStage(0);
  const presentBtn = drawer.querySelector("[data-present]");
  if (presentBtn) presentBtn.onclick = () => openPresentation(t, c);
  /* Swipe orizzontale sul dettaglio: media/fase precedente-successiva. */
  let swipeStart = null;
  drawer.ontouchstart = (e) => {
    if (e.target.closest("input,textarea,select,video,.detail-thumbs")) { swipeStart = null; return; }
    const p = e.touches[0]; swipeStart = { x: p.clientX, y: p.clientY };
  };
  drawer.ontouchend = (e) => {
    if (!swipeStart || stageMedia.length < 2) { swipeStart = null; return; }
    const p = e.changedTouches[0];
    const dx = p.clientX - swipeStart.x, dy = p.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 50)
      selectStage(stageIndex + (dx < 0 ? 1 : -1));
  };
  const delBtn = drawer.querySelector("[data-delete]");
  if (delBtn) delBtn.onclick = () => deleteTutorial(t);
  drawer.querySelector("[data-close]").onclick = closeDrawer;
  const qrBtn = drawer.querySelector("[data-qr]");
  if (qrBtn) qrBtn.onclick = () => openQr(t);
  const editBtn = drawer.querySelector("[data-edit]");
  if (editBtn) editBtn.onclick = () => { closeDrawer(); openTutorialEditor(t.id); };
  const drawerBody = drawer.querySelector(".drawer-body");
  const detailSide = drawer.querySelector(".detail-side");
  const drawerBar = drawer.querySelector("[data-drawer-progress]");
  const paintDrawerProgress = rafCoalesce(() => {
    const el = detailSide.scrollHeight > detailSide.clientHeight + 4 ? detailSide : drawerBody;
    const max = el.scrollHeight - el.clientHeight;
    if (drawerBar) drawerBar.style.transform =
      `scaleX(${max > 0 ? Math.min(1, el.scrollTop / max) : 0})`;
  });
  drawerBody.onscroll = paintDrawerProgress;
  detailSide.onscroll = paintDrawerProgress;
  const authorBtn = drawer.querySelector("[data-author]");
  if (authorBtn) authorBtn.onclick = () => openAuthorPage(c.autore);
  drawer.querySelector("[data-print]").onclick = async () => {
    const mode = await choiceDialog("Cosa vuoi stampare?", [
      { label: "Solo foto", value: "foto", icon: "image", cls: "btn-yellow" },
      { label: "Tutto il documento", value: "tutto", icon: "book", cls: "btn-alt" }
    ]);
    if (mode) printTutorial(t, c, mode);
  };
  drawer.querySelector("[data-share]").onclick = () => shareTutorial(t);
  drawer.querySelector("[data-whatsapp]").href = whatsappShareUrl(t);
  const resetBtn = drawer.querySelector("[data-progress-reset]");
  if (resetBtn) resetBtn.onclick = () => {
    saveProgress(t.id, new Set()); renderDrawer(t, previewContent); loadComments(t); renderBlocks();
  };
  renderRelated(drawer.querySelector("[data-related]"), t, c);
  drawer.querySelector("[data-like]").onclick = () => toggleLike(t);
  drawer.querySelector("[data-bookmark]").onclick = () => toggleBookmark(t);
  paintLikeBookmarkButtons(t, drawer);
  const feat = drawer.querySelector("[data-feature]");
  if (feat) feat.onclick = () => toggleFeatured(t);
  const form = drawer.querySelector("[data-comment-form]");
  if (form) form.onsubmit = async (e) => {
    e.preventDefault();
    const input = form.querySelector("input");
    const text = input.value.trim();
    if (!text) return;
    if (rateLimited("commento", 1, 5000)) {
      toast("Aspetta qualche secondo tra un commento e l'altro."); return;
    }
    const { error } = await state.sb.from("tutorial_comments")
      .insert({ tutorial_id: t.id, corpo: text });
    if (error) { toast("Errore: " + error.message); return; }
    input.value = "";
    t.comments_count = (t.comments_count || 0) + 1;
    loadComments(t); renderBlocks();
  };
}
/* Modalità presentazione/classe: una fase per schermata, testo grande,
   frecce/tasti/swipe per cambiare. Pensata per proiettore e LIM. */
function openPresentation(t, c) {
  const passi = contentSteps(c);
  if (!passi.length) { toast("Nessuna fase da presentare."); return; }
  document.querySelector(".presentation")?.remove();
  const root = document.createElement("section");
  root.className = "presentation";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", "Presentazione: " + (c.titolo || "opera"));
  document.body.appendChild(root);
  document.body.classList.add("presentation-open");
  let idx = 0;
  const render = () => {
    const s = passi[idx];
    root.innerHTML = `
      <div class="presentation-head">
        <span class="mono">${escapeHtml(c.titolo || "Opera")} · Fase ${idx + 1}/${passi.length}</span>
        <button type="button" class="btn btn-dark" data-pres-close>${icon("x")}<span>Chiudi</span></button>
      </div>
      <div class="presentation-body">
        ${s.media.length ? `<div class="presentation-media">${s.media.map((mm) =>
          mediaHtml(mm, (c.titolo || "") + " fase " + (idx + 1), "presentation-item", true, true)).join("")}</div>` : ""}
        <p class="presentation-text">${escapeHtml(s.testo || "")}</p>
      </div>
      <div class="presentation-nav">
        <button type="button" class="btn btn-dark presentation-arrow" data-pres-prev ${idx === 0 ? "disabled" : ""}>${icon("chevLeft")}<span>Prima</span></button>
        <span class="presentation-dots">${passi.map((_, k) =>
          `<span class="${k === idx ? "on" : ""}"></span>`).join("")}</span>
        <button type="button" class="btn btn-yellow presentation-arrow" data-pres-next ${idx === passi.length - 1 ? "disabled" : ""}><span>Dopo</span>${icon("chevRight")}</button>
      </div>`;
    root.querySelector("[data-pres-close]").onclick = close;
    root.querySelector("[data-pres-prev]").onclick = () => { if (idx > 0) { idx--; render(); } };
    root.querySelector("[data-pres-next]").onclick = () => { if (idx < passi.length - 1) { idx++; render(); } };
  };
  const onKey = (e) => {
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight" && idx < passi.length - 1) { idx++; render(); }
    else if (e.key === "ArrowLeft" && idx > 0) { idx--; render(); }
  };
  let touchX = null;
  root.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  root.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX; touchX = null;
    if (dx < -60 && idx < passi.length - 1) { idx++; render(); }
    else if (dx > 60 && idx > 0) { idx--; render(); }
  }, { passive: true });
  function close() {
    document.removeEventListener("keydown", onKey);
    document.body.classList.remove("presentation-open");
    root.remove();
  }
  document.addEventListener("keydown", onKey);
  render();
  try { root.requestFullscreen?.().catch(() => {}); } catch (_) { /* niente fullscreen: va bene lo stesso */ }
}
function relatedTutorials(t, c) {
  const m = tutorialMeta(c);
  return state.tutorials
    .filter((x) => x.id !== t.id && x.pubblico)
    .map((x) => {
      const xm = tutorialMeta(x.pubblico);
      let score = 0;
      if (x.pubblico.categoria === c.categoria) score += 3;
      score += xm.materiali.filter((v) => m.materiali.includes(v)).length * 2;
      score += xm.tecniche.filter((v) => m.tecniche.includes(v)).length * 2;
      if (xm.classe && xm.classe === m.classe) score += 1;
      return { x, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3).map((r) => r.x);
}
function renderRelated(box, t, c) {
  if (!box) return;
  const related = relatedTutorials(t, c);
  if (!related.length) { box.innerHTML = ""; return; }
  box.innerHTML = `<h3 class="section-title">Tutorial correlati</h3>
    <div class="works-grid related-grid"></div>`;
  const grid = box.querySelector(".related-grid");
  related.forEach((x) => grid.appendChild(workCard(x)));
}
/* Scarica un singolo media (foto/video): fetch -> blob -> a[download].
   Su iPad Safari il download diretto puo' fallire: fallback condivisione
   file, poi apertura in nuova scheda (tocco lungo per salvare). */
function mediaFilename(src, hint) {
  let name = "";
  try { name = decodeURIComponent(new URL(src, location.href).pathname.split("/").pop() || ""); }
  catch (_) { name = ""; }
  name = name.replace(/[^\w.\- ]+/g, "_").trim();
  if (!name || !/\.[a-z0-9]{2,5}$/i.test(name)) {
    const ext = /\.mp4/i.test(src) ? ".mp4" : /\.mov/i.test(src) ? ".mov"
      : /\.webm/i.test(src) ? ".webm" : ".jpg";
    name = String(hint || "media").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() + ext;
  }
  return name;
}
async function downloadMedia(src, hint) {
  const url = safeUrl(src);
  if (!url || url === "#") { toast("Media non disponibile per il download."); return; }
  const filename = mediaFilename(url, hint);
  toast("Download in corso…");
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const blob = await res.blob();
    const obj = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = obj; link.download = filename;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(obj), 4000);
    toast("Scaricato ✓ " + filename);
  } catch (err) {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const file = new File([blob], filename, { type: blob.type || "application/octet-stream" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return;
      }
      throw err;
    } catch (e2) {
      if (e2 && e2.name === "AbortError") return;
      window.open(url, "_blank", "noopener");
      toast("Download diretto non riuscito: ho aperto il file, tocca a lungo per salvarlo.");
    }
  }
}
function printTutorial(t, c, mode) {
  if (mode === "foto") {
    const seen = new Set(); const photos = [];
    const cover = coverMedia(c);
    if (cover.src && cover.tipo !== "video") { seen.add(cover.src); photos.push({ src: cover.src, label: "Copertina" }); }
    contentSteps(c).forEach((s, i) => s.media.forEach((mm) => {
      if (mm.tipo !== "video" && !seen.has(mm.src)) { seen.add(mm.src); photos.push({ src: mm.src, label: "Fase " + (i + 1) }); }
    }));
    if (!photos.length) { toast("Nessuna foto da stampare in questa opera."); return; }
    const area = $("print-area");
    area.innerHTML = `<h1>${escapeHtml(c.titolo || "Opera")}</h1>
      <p class="print-meta">${escapeHtml(activeConfig().nome_sito)} · Solo foto</p>
      <div class="print-photos">${photos.map((p) =>
        `<figure><img src="${escapeHtml(safeUrl(p.src))}" alt="" /><figcaption>${escapeHtml(p.label)}</figcaption></figure>`).join("")}</div>`;
    document.body.classList.add("printing-tutorial");
    const cleanup = () => { document.body.classList.remove("printing-tutorial");
      area.innerHTML = ""; window.removeEventListener("afterprint", cleanup); };
    window.addEventListener("afterprint", cleanup);
    setTimeout(() => { window.print(); setTimeout(cleanup, 600); }, 60);
    return;
  }
  const m = tutorialMeta(c);
  const progress = loadProgress(t.id);
  const area = $("print-area");
  const siteSafety = activeConfig().sicurezza_default || "";
  area.innerHTML = `
    <h1>${escapeHtml(c.titolo || "Tutorial")}</h1>
    <p class="print-meta">${escapeHtml(activeConfig().nome_sito)} ·
      Autore: ${escapeHtml(c.autore || "Anonimo")}
      ${m.difficolta ? " · Difficoltà: " + escapeHtml(DIFFICULTIES[m.difficolta]) : ""}
      ${m.tempo_minuti ? " · Tempo stimato: " + escapeHtml(formatTempo(m.tempo_minuti)) : ""}
      ${m.classe ? " · Classe " + escapeHtml(m.classe) : ""}${m.anno ? " · " + escapeHtml(m.anno) : ""}</p>
    <p>${escapeHtml(c.descrizione || "")}</p>
    ${coverMedia(c).src && coverMedia(c).tipo !== "video"
      ? `<img class="print-cover" src="${escapeHtml(safeUrl(coverMedia(c).src))}" alt="" />` : ""}
    ${(m.sicurezza || siteSafety) ? `<div class="print-safety"><strong>Sicurezza</strong>
      ${m.sicurezza ? `<p>${escapeHtml(m.sicurezza)}</p>` : ""}
      ${siteSafety && siteSafety !== m.sicurezza ? `<p>${escapeHtml(siteSafety)}</p>` : ""}</div>` : ""}
    ${m.materiali.length ? `<h2>Materiali</h2><ul>${m.materiali.map((x) =>
      `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : ""}
    ${m.tecniche.length ? `<p><strong>Tecniche:</strong> ${escapeHtml(m.tecniche.join(", "))}</p>` : ""}
    <h2>Fasi di lavorazione</h2>
    ${contentSteps(c).map((s, i) => `<section class="print-step">
      <h3>${progress.has(i) ? "☑" : "☐"} Fase ${i + 1}</h3>
      <p>${escapeHtml(s.testo || "")}</p>
      ${s.media.filter((m) => m.tipo !== "video").map((m) =>
        `<img src="${escapeHtml(safeUrl(m.src))}" alt="" />`).join("")}
    </section>`).join("")}`;
  document.body.classList.add("printing-tutorial");
  const cleanup = () => {
    document.body.classList.remove("printing-tutorial");
    area.innerHTML = "";
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  setTimeout(() => { window.print(); setTimeout(cleanup, 600); }, 60);
}
async function loadComments(t) {
  const box = document.querySelector("#detail-drawer [data-comments]");
  if (!box) return;
  if (state.demo || !t.pubblico) {
    box.innerHTML = `<p class="muted small">${state.offline ? "Commenti non disponibili senza connessione." : "Nessun commento."}</p>`; return;
  }
  const { data, error } = await state.sb.from("tutorial_comments")
    .select("*").eq("tutorial_id", t.id).order("creato", { ascending: true });
  if (error) { box.innerHTML = `<p class="muted small">Commenti non disponibili.</p>`; return; }
  box.innerHTML = "";
  if (!data.length) box.innerHTML = `<p class="muted small">Nessun commento. Scrivi il primo!</p>`;
  for (const cm of data) {
    const item = document.createElement("div");
    item.className = "comment";
    const when = new Date(cm.creato).toLocaleString("it-IT");
    item.innerHTML = `<div><div class="mono small"><strong>${escapeHtml(cm.autore_nome)}</strong>
      <span class="muted">${escapeHtml(when)}</span></div><p>${escapeHtml(cm.corpo)}</p></div>`;
    if (canModerate() || cm.user_id === state.user?.id) {
      const del = document.createElement("button");
      del.type = "button"; del.className = "icon-btn icon-btn-sm icon-btn-danger"; del.innerHTML = iconBtn("trash", "Elimina"); del.setAttribute("aria-label", "Elimina commento");
      del.title = "Elimina commento";
      del.onclick = async () => {
        if (!await confirmDialog("Eliminare questo commento?")) return;
        const { error: e2 } = await state.sb.from("tutorial_comments").delete().eq("id", cm.id);
        if (e2) { toast("Errore: " + e2.message); return; }
        t.comments_count = Math.max(0, (t.comments_count || 1) - 1);
        loadComments(t); renderBlocks();
      };
      item.appendChild(del);
    }
    box.appendChild(item);
  }
}
function requireApproved(action) {
  if (state.demo) { toast("Connessione non disponibile: impossibile " + action + " ora. Riprova più tardi."); return false; }
  if (!state.user) {
    toast("Accedi per " + action + ": serve un account approvato.");
    openAuth(); return false;
  }
  if (!isApproved()) {
    toast("Account in attesa di approvazione: potrai " + action +
      " dopo l'approvazione dell'amministratore.");
    return false;
  }
  return true;
}
/* Errori like/salvataggi in italiano chiaro, non il messaggio grezzo.
   Il caso reale visto online (2026-12-25): tutorial_stats senza
   bookmarks_count = schema nuovo non ancora eseguito su Supabase. */
function likeBookmarkError(error, what) {
  const code = String(error?.code || "");
  const msg = String(error?.message || error || "");
  if (code === "42P01" || code === "PGRST205" || /does not exist|schema cache/i.test(msg)) {
    return what + " non attivi sul database: l'amministratore deve eseguire " +
      "la sezione 9 di supabase/schema.sql in Supabase → SQL Editor → Run, poi ricaricare la pagina.";
  }
  if (code === "42501" || /row-level security|permission denied/i.test(msg)) {
    return what + " non permessi per questo account (serve un account approvato; " +
      "se sei già approvato, l'amministratore deve eseguire la sezione 9 di supabase/schema.sql).";
  }
  if (code === "23503") {
    return what + " non riusciti: profilo o opera non trovati sul database. Ricarica la pagina e riprova.";
  }
  return "Errore " + what.toLowerCase() + ": " + msg + (code ? " (" + code + ")" : "");
}
/* Aggiorna TUTTI i pulsanti Like/Salva di un'opera (card + dettaglio)
   sul posto: niente re-render del drawer, niente scroll che salta. */
function paintLikeBookmarkButtons(t, root) {
  const liked = state.myLikes.has(t.id);
  const saved = state.myBookmarks.has(t.id);
  const scope = root || document;
  scope.querySelectorAll(`[data-like-for="${CSS.escape(t.id)}"]`).forEach((b) => {
    const inDrawer = b.hasAttribute("data-like");
    b.className = inDrawer
      ? "btn btn-sm " + (liked ? "btn-primary" : "btn-alt")
      : "icon-btn" + (liked ? " icon-btn-accent" : "");
    b.innerHTML = inDrawer
      ? icon("heart") + `<span>Like · ${t.likes_count || 0}</span>`
      : iconBtn("heart", "Like " + (t.likes_count || 0));
    b.title = liked ? "Togli il like" : "Mi piace";
    b.setAttribute("aria-label", b.title);
    b.setAttribute("aria-pressed", String(liked));
  });
  scope.querySelectorAll(`[data-bookmark-for="${CSS.escape(t.id)}"]`).forEach((b) => {
    const inDrawer = b.hasAttribute("data-bookmark");
    b.className = inDrawer
      ? "btn btn-sm " + (saved ? "btn-yellow" : "btn-alt")
      : "icon-btn" + (saved ? " icon-btn-accent" : "");
    b.innerHTML = inDrawer
      ? icon("bookmark") + `<span>${saved ? "Salvato" : "Salva"}</span>`
      : iconBtn("bookmark", saved ? "Salvato" : "Salva");
    b.title = saved ? "Togli dai preferiti" : "Salva nei preferiti";
    b.setAttribute("aria-label", b.title);
    b.setAttribute("aria-pressed", String(saved));
  });
}
const likeBookmarkPending = new Set();
async function toggleLike(t) {
  if (rateLimited("like-salva", 20, 60000)) {
    toast("Troppe azioni di fila: aspetta un minuto."); return;
  }
  if (!requireApproved("mettere like")) return;
  if (!t.pubblico) { toast("Disponibile dopo la pubblicazione."); return; }
  const key = "like:" + t.id;
  if (likeBookmarkPending.has(key)) return; /* anti doppio tap */
  likeBookmarkPending.add(key);
  const wasLiked = state.myLikes.has(t.id);
  /* Ottimistico: il pulsante cambia subito, il server conferma dopo. */
  if (wasLiked) { state.myLikes.delete(t.id); t.likes_count = Math.max(0, (t.likes_count || 1) - 1); }
  else { state.myLikes.add(t.id); t.likes_count = (t.likes_count || 0) + 1; }
  paintLikeBookmarkButtons(t);
  try {
    let error = null;
    if (wasLiked) {
      ({ error } = await state.sb.from("tutorial_likes").delete()
        .eq("tutorial_id", t.id).eq("user_id", state.user.id));
    } else {
      /* user_id esplicito: non dipendere dal default auth.uid() della
         tabella (se lo schema online è vecchio, il default può mancare). */
      ({ error } = await state.sb.from("tutorial_likes")
        .insert({ tutorial_id: t.id, user_id: state.user.id }));
      if (error && String(error.code) === "23505") error = null; /* già presente */
    }
    if (error) throw error;
    toast(wasLiked ? "Like rimosso." : "Mi piace ✓");
    if (state.onlyLikes) renderBlocks();
  } catch (error) {
    if (wasLiked) { state.myLikes.add(t.id); t.likes_count = (t.likes_count || 0) + 1; }
    else { state.myLikes.delete(t.id); t.likes_count = Math.max(0, (t.likes_count || 1) - 1); }
    paintLikeBookmarkButtons(t);
    toast(likeBookmarkError(error, "Like"));
  } finally { likeBookmarkPending.delete(key); }
}
async function toggleBookmark(t) {
  if (rateLimited("like-salva", 20, 60000)) {
    toast("Troppe azioni di fila: aspetta un minuto."); return;
  }
  if (!requireApproved("salvare nei preferiti")) return;
  if (!t.pubblico) { toast("Disponibile dopo la pubblicazione."); return; }
  const key = "bookmark:" + t.id;
  if (likeBookmarkPending.has(key)) return;
  likeBookmarkPending.add(key);
  const wasSaved = state.myBookmarks.has(t.id);
  if (wasSaved) { state.myBookmarks.delete(t.id); t.bookmarks_count = Math.max(0, (t.bookmarks_count || 1) - 1); }
  else { state.myBookmarks.add(t.id); t.bookmarks_count = (t.bookmarks_count || 0) + 1; }
  paintLikeBookmarkButtons(t);
  try {
    let error = null;
    if (wasSaved) {
      ({ error } = await state.sb.from("tutorial_bookmarks").delete()
        .eq("tutorial_id", t.id).eq("user_id", state.user.id));
    } else {
      ({ error } = await state.sb.from("tutorial_bookmarks")
        .insert({ tutorial_id: t.id, user_id: state.user.id }));
      if (error && String(error.code) === "23505") error = null;
    }
    if (error) throw error;
    toast(wasSaved ? "Rimosso dai preferiti." : "Salvato nei preferiti ✓");
    if (state.onlyBookmarks) renderBlocks(); /* lista Preferiti aggiornata */
  } catch (error) {
    if (wasSaved) { state.myBookmarks.add(t.id); t.bookmarks_count = (t.bookmarks_count || 0) + 1; }
    else { state.myBookmarks.delete(t.id); t.bookmarks_count = Math.max(0, (t.bookmarks_count || 1) - 1); }
    paintLikeBookmarkButtons(t);
    toast(likeBookmarkError(error, "Salvataggi"));
  } finally { likeBookmarkPending.delete(key); }
}
async function toggleFeatured(t) {
  if (!hasPermesso("in_evidenza")) return;
  const next = !t.in_evidenza;
  const { error } = await state.sb.rpc("imposta_evidenza", { tid: t.id, valore: next });
  if (error) return toast("Errore: " + error.message);
  t.in_evidenza = next;
  toast(next ? "Opera in evidenza." : "Rimossa dall'evidenza.");
  renderAll();
}
async function shareTutorial(t) {
  const c = contentOf(t);
  const url = t.pubblico ? operaUrl(t.id) : location.href.split("#")[0];
  const data = { title: c.titolo || activeConfig().nome_sito,
    text: (c.titolo || "Opera") + " · " + activeConfig().nome_sito, url };
  if (navigator.share) {
    try { await navigator.share(data); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast("Link copiato: " + url);
  } catch (_) {
    toast("Copia questo link: " + url);
  }
}
function whatsappShareUrl(t) {
  const c = contentOf(t);
  const url = t.pubblico ? operaUrl(t.id) : location.href.split("#")[0];
  return "https://wa.me/?text=" + encodeURIComponent(
    (c.titolo || "Opera") + " · " + activeConfig().nome_sito + " " + url);
}
function exhibitionUrl(id) {
  return location.href.split("#")[0] + "#esposizione=" + encodeURIComponent(id);
}
function routeFromHash() {
  const exh = location.hash.match(/^#esposizione=(.+)$/);
  const opera = location.hash.match(/^#opera=(.+)$/);
  if (exh) { closeDrawer(true); openExhibition(decodeURIComponent(exh[1])); }
  else if (opera) {
    closeExhibition();
    const id = decodeURIComponent(opera[1]);
    if (state.drawerId !== id) openDrawer(id, true);
    else if ($("detail-drawer").classList.contains("hidden")) openDrawer(id, true);
  } else { closeExhibition(); if (state.drawerId) closeDrawer(true); }
}
function closeExhibition() {
  $("exhibition-view").classList.add("hidden");
  $("main-shell").classList.remove("hidden");
}
function openExhibition(id) {
  const t = state.tutorials.find((x) => x.id === id && x.pubblico) ||
            state.tutorials.find((x) => x.in_evidenza && x.pubblico) ||
            state.tutorials.find((x) => x.pubblico);
  const view = $("exhibition-view");
  if (!t) { toast("Opera non trovata o non pubblicata."); closeExhibition(); return; }
  const c = t.pubblico;
  const cat = CATEGORIES[c.categoria] || { label: c.categoria || "" };
  $("main-shell").classList.add("hidden");
  view.classList.remove("hidden");
  const media = [];
  const exhCover = coverMedia(c);
  if (exhCover.src) media.push({ ...exhCover, label: c.titolo || "" });
  contentSteps(c).forEach((s, i) => {
    s.media.forEach((m) => {
      if (!media.some((x) => x.src === m.src))
        media.push({ ...m, label: "Fase " + (i + 1) });
    });
  });
  view.innerHTML = `<div class="exhibition-inner">
    <div class="row between no-print">
      <span class="tag tag-red">Guida espositiva // Exhibition</span>
      <span class="row">
      ${canEditTutorial(t) ? `<button type="button" class="btn btn-sm btn-yellow" data-edit>${icon("pencil")}<span>Modifica</span></button>` : ""}
      ${canModerate() ? `<button type="button" class="btn btn-sm btn-primary" data-delete>${icon("trash")}<span>Elimina</span></button>` : ""}
      <button type="button" class="btn btn-sm btn-blue" data-share>${icon("share")}<span>Condividi</span></button>
      <a class="btn btn-sm btn-green" data-whatsapp target="_blank" rel="noopener">WhatsApp</a>
      <button type="button" class="btn btn-sm btn-alt" data-qr>QR</button>
      <button type="button" class="btn btn-sm btn-alt" data-back>← Torna alla home</button></span>
    </div>
    <article class="exhibition-card"><div class="block-inner">
      <span class="row"><span class="tag tag-blue">${escapeHtml(cat.label)}</span>
      <span class="tag">${escapeHtml(c.autore || "Anonimo")}</span></span>
      <h1>${escapeHtml(c.titolo || "")}</h1>
      <p class="lead">${escapeHtml(c.descrizione || "")}</p>
      ${c.nota_esposizione ? `<p class="mono small muted">${escapeHtml(c.nota_esposizione)}</p>` : ""}
    </div>
    <div class="gallery-grid" style="margin-top:1rem">
      ${media.map((m) => `<figure class="gallery-item">${mediaHtml(m, m.label)}
        <figcaption>${escapeHtml(m.label)}</figcaption></figure>`).join("")}
    </div>
    <div style="display:flex;flex-direction:column;gap:.8rem;margin-top:1rem">
      ${contentSteps(c).map((s, i) => `<div class="step-box">
        <span class="tag tag-blue">Fase ${String(i + 1).padStart(2, "0")}</span>
        <p>${escapeHtml(s.testo || "")}</p></div>`).join("")}
    </div></article></div>`;
  view.querySelector("[data-back]").onclick = () => { location.hash = ""; };
  view.querySelector("[data-qr]").onclick = () => openQr(t);
  view.querySelector("[data-share]").onclick = () => shareTutorial(t);
  view.querySelector("[data-whatsapp]").href = whatsappShareUrl(t);
  const exhEdit = view.querySelector("[data-edit]");
  if (exhEdit) exhEdit.onclick = () => openTutorialEditor(t.id);
  const exhDel = view.querySelector("[data-delete]");
  if (exhDel) exhDel.onclick = async () => {
    await deleteTutorial(t);
    if (!state.tutorials.some((x) => x.id === t.id)) location.hash = "";
  };
  const imageGroup = media.filter((m) => m.tipo !== "video")
    .map((m) => ({ src: m.src, caption: m.label || "" }));
  view.querySelectorAll("img").forEach((img, i) => {
    img.onclick = () => openLightbox(imageGroup[i]?.src, imageGroup[i]?.caption || "", imageGroup);
  });
  window.scrollTo({ top: 0 });
}
let qrLibPromise = null;
function loadQrLib() {
  if (typeof qrcode === "function") return Promise.resolve();
  if (!qrLibPromise) {
    qrLibPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js";
      s.onload = resolve;
      s.onerror = () => { qrLibPromise = null; reject(new Error("libreria QR non caricata")); };
      document.head.appendChild(s);
    });
  }
  return qrLibPromise;
}
function drawQr(canvas, text) {
  let qr = null, lastErr = null;
  for (const type of [0, 5, 6, 7, 8, 10, 12, 16, 20]) {
    try { qr = qrcode(type, "M"); qr.addData(text); qr.make(); break; }
    catch (e) { lastErr = e; qr = null; }
  }
  if (!qr) throw lastErr || new Error("contenuto troppo lungo");
  const n = qr.getModuleCount(), scale = 9, pad = 24;
  canvas.width = n * scale + pad * 2;
  canvas.height = n * scale + pad * 2;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#111111";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (qr.isDark(r, c)) ctx.fillRect(pad + c * scale, pad + r * scale, scale, scale);
  }
}
function openQr(t) {
  const c = t.pubblico || contentOf(t);
  const url = exhibitionUrl(t.id);
  const { body } = openModal("QR code espositivo", "yellow", true);
  body.innerHTML = `<div class="qr-wrap"><canvas id="qr-canvas"></canvas></div>
    <p class="mono" style="text-align:center"><strong>${escapeHtml(c.titolo || "")}</strong></p>
    <p class="mono small muted" style="text-align:center;word-break:break-all">${escapeHtml(url)}</p>
    <div class="row" style="justify-content:center">
      <button type="button" class="btn btn-primary" data-open-guide>${icon("frame")}<span>Guida mostra</span></button>
      <button type="button" class="btn btn-yellow" data-download>${icon("image")}<span>PNG</span></button>
      <button type="button" class="btn btn-alt" data-print>${icon("printer")}<span>Stampa</span></button>
    </div>`;
  loadQrLib()
    .then(() => drawQr(body.querySelector("#qr-canvas"), url))
    .catch((e) => toast("QR non generato: " + e.message));
  body.querySelector("[data-open-guide]").onclick = () => {
    closeModal(); location.hash = "#esposizione=" + encodeURIComponent(t.id);
  };
  body.querySelector("[data-download]").onclick = () => {
    const a = document.createElement("a");
    a.href = body.querySelector("#qr-canvas").toDataURL("image/png");
    a.download = "qr-" + t.id + ".png"; a.click();
  };
  body.querySelector("[data-print]").onclick = () => {
    document.body.classList.add("printing-qr");
    window.print();
    setTimeout(() => document.body.classList.remove("printing-qr"), 400);
  };
}
/* Lightbox: pinch, trascinamento, doppio tocco/click, rotella, gruppo immagini */
let lb = { scale: 1, x: 0, y: 0, group: [], index: 0, pointers: new Map(),
           pinchDist: 0, pinchScale: 1, pinchMid: null, lastTap: 0, swipeX: null };
function clampLbPan() {
  const img = $("lightbox-img"), vp = $("lightbox-viewport");
  if (lb.scale <= 1) { lb.x = 0; lb.y = 0; return; }
  const maxX = Math.max(0, (img.clientWidth * lb.scale - vp.clientWidth) / 2 + 40);
  const maxY = Math.max(0, (img.clientHeight * lb.scale - vp.clientHeight) / 2 + 40);
  lb.x = Math.max(-maxX, Math.min(maxX, lb.x));
  lb.y = Math.max(-maxY, Math.min(maxY, lb.y));
}
function applyLb() {
  clampLbPan();
  $("lightbox-img").style.transform = `translate(${lb.x}px,${lb.y}px) scale(${lb.scale})`;
  $("lightbox-viewport").classList.toggle("zoomed", lb.scale > 1);
}
function setLbScale(s, cx, cy, defer) {
  const prev = lb.scale;
  lb.scale = Math.min(5, Math.max(1, s));
  if (lb.scale === 1) { lb.x = 0; lb.y = 0; }
  else if (cx !== undefined && prev > 0) {
    /* Zoom verso il punto toccato/cursore (coordinate rispetto al centro). */
    const k = lb.scale / prev;
    lb.x = cx - (cx - lb.x) * k;
    lb.y = cy - (cy - lb.y) * k;
  }
  if (defer) scheduleLb(); else applyLb();
}
function showLbImage(i) {
  if (!lb.group.length) return;
  lb.index = (i + lb.group.length) % lb.group.length;
  const item = lb.group[lb.index];
  const lbImg = $("lightbox-img");
  if (/\.supabase\.co\//.test(item.src || "")) lbImg.crossOrigin = "anonymous";
  else lbImg.removeAttribute("crossorigin");
  lbImg.decoding = "async";
  lbImg.src = safeUrl(item.src);
  $("lightbox-counter").textContent =
    lb.group.length > 1 ? (lb.index + 1) + " / " + lb.group.length : "";
  $("lightbox-prev").classList.toggle("hidden", lb.group.length < 2);
  $("lightbox-next").classList.toggle("hidden", lb.group.length < 2);
  lb.scale = 1; lb.x = 0; lb.y = 0; applyLb();
}
function openLightbox(src, caption, group) {
  if (!src) return;
  const clean = (group || []).filter((g) => g?.src);
  lb.group = clean.length ? clean : [{ src, caption: caption || "" }];
  const found = lb.group.findIndex((g) => g.src === src);
  lb.pointers.clear();
  showLbImage(found >= 0 ? found : 0);
  $("lightbox").classList.remove("hidden");
  document.body.classList.add("lightbox-open");
}
function closeLightbox() {
  $("lightbox").classList.add("hidden");
  document.body.classList.remove("lightbox-open");
  lb.pointers.clear();
}
const scheduleLb = rafCoalesce(() => applyLb());
function initLightbox() {
  const vp = $("lightbox-viewport");
  document.querySelectorAll(".lb-zoom").forEach((b) =>
    b.onclick = () => setLbScale(Number(b.dataset.zoom)));
  $("lightbox-close").onclick = closeLightbox;
  $("lightbox-download").onclick = () => {
    const item = lb.group[lb.index];
    if (item) downloadMedia(item.src, item.caption || "foto");
  };
  $("lightbox-prev").onclick = () => showLbImage(lb.index - 1);
  $("lightbox-next").onclick = () => showLbImage(lb.index + 1);
  const centerOffset = (clientX, clientY) => {
    const r = vp.getBoundingClientRect();
    return [clientX - (r.left + r.width / 2), clientY - (r.top + r.height / 2)];
  };
  vp.addEventListener("wheel", (e) => {
    e.preventDefault();
    const [cx, cy] = centerOffset(e.clientX, e.clientY);
    setLbScale(lb.scale * (e.deltaY < 0 ? 1.18 : 1 / 1.18), cx, cy);
  }, { passive: false });
  vp.addEventListener("dblclick", (e) => {
    const [cx, cy] = centerOffset(e.clientX, e.clientY);
    if (lb.scale > 1) setLbScale(1); else setLbScale(2.5, cx, cy);
  });
  vp.addEventListener("pointerdown", (e) => {
    vp.setPointerCapture(e.pointerId);
    lb.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (lb.pointers.size === 1) {
      lb.swipeX = e.clientX;
      const now = Date.now();
      if (e.pointerType === "touch" && now - lb.lastTap < 320) {
        const [cx, cy] = centerOffset(e.clientX, e.clientY);
        if (lb.scale > 1) setLbScale(1); else setLbScale(2.5, cx, cy);
        lb.lastTap = 0;
      } else lb.lastTap = now;
    }
    if (lb.pointers.size === 2) {
      const [a, b] = [...lb.pointers.values()];
      lb.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      lb.pinchScale = lb.scale;
      lb.pinchMid = centerOffset((a.x + b.x) / 2, (a.y + b.y) / 2);
      lb.swipeX = null;
    }
    vp.classList.add("dragging");
  });
  vp.addEventListener("pointermove", (e) => {
    const prev = lb.pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    lb.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (lb.pointers.size === 2 && lb.pinchDist > 0) {
      const [a, b] = [...lb.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const [cx, cy] = lb.pinchMid || [0, 0];
      setLbScale(lb.pinchScale * d / lb.pinchDist, cx, cy, true);
    } else if (lb.pointers.size === 1 && lb.scale > 1) {
      lb.x += dx; lb.y += dy; scheduleLb();
    }
  });
  const endPointer = (e) => {
    const wasSwipe = lb.pointers.size === 1 && lb.scale <= 1 && lb.swipeX !== null;
    const swipeDx = wasSwipe ? e.clientX - lb.swipeX : 0;
    lb.pointers.delete(e.pointerId);
    if (!lb.pointers.size) {
      vp.classList.remove("dragging");
      lb.pinchDist = 0; lb.swipeX = null;
      if (Math.abs(swipeDx) > 56 && lb.group.length > 1) {
        showLbImage(lb.index + (swipeDx < 0 ? 1 : -1));
      }
    } else if (lb.pointers.size === 1) {
      lb.pinchDist = 0;
      lb.swipeX = [...lb.pointers.values()][0].x;
    }
  };
  vp.addEventListener("pointerup", endPointer);
  vp.addEventListener("pointercancel", endPointer);
  document.addEventListener("keydown", (e) => {
    if ($("lightbox").classList.contains("hidden")) return;
    if (e.key === "ArrowLeft") showLbImage(lb.index - 1);
    else if (e.key === "ArrowRight") showLbImage(lb.index + 1);
    else if (e.key === "+" || e.key === "=") setLbScale(lb.scale * 1.25);
    else if (e.key === "-") setLbScale(lb.scale / 1.25);
  });
}
/* ================= Modali generiche ================= */
function openModal(title, color, narrow) {
  closeModal();
  const root = $("modal-root");
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `<div class="modal-card ${narrow ? "narrow" : ""}" role="dialog" aria-modal="true">
    <div class="modal-head ${color || ""}"><h2>${escapeHtml(title)}</h2>
    <button type="button" class="icon-btn modal-close" data-close title="Chiudi" aria-label="Chiudi">${iconBtn("x", "Chiudi")}</button></div>
    <div class="modal-body"></div></div>`;
  backdrop.querySelector("[data-close]").onclick = closeModal;
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
  root.appendChild(backdrop);
  return { backdrop, body: backdrop.querySelector(".modal-body"), card: backdrop.querySelector(".modal-card") };
}
function closeModal() { $("modal-root").innerHTML = ""; }
function confirmDialog(message, withInput, placeholder) {
  return new Promise((resolve) => {
    const { body } = openModal("Conferma", "", true);
    body.innerHTML = `<p>${escapeHtml(message)}</p>
      ${withInput ? `<input type="text" data-input placeholder="${escapeHtml(placeholder || "")}" style="width:100%" />` : ""}
      <div class="row" style="justify-content:flex-end">
        <button type="button" class="btn btn-alt" data-no>Annulla</button>
        <button type="button" class="btn btn-yellow" data-yes>Conferma</button></div>`;
    body.querySelector("[data-no]").onclick = () => { closeModal(); resolve(withInput ? null : false); };
    body.querySelector("[data-yes]").onclick = () => {
      const v = withInput ? body.querySelector("[data-input]").value : true;
      closeModal(); resolve(v);
    };
  });
}
/* Scelta tra più azioni (es. salva / abbandona / annulla): chiudere
   con X o fuori dal modale vale "annulla" (null). */
function choiceDialog(message, choices) {
  return new Promise((resolve) => {
    const { body, backdrop } = openModal("Conferma", "", true);
    let done = false;
    const finish = (v) => { if (!done) { done = true; closeModal(); resolve(v); } };
    body.innerHTML = `<p>${escapeHtml(message)}</p>
      <div class="row" style="justify-content:flex-end;flex-wrap:wrap">
        ${choices.map((c, i) => `<button type="button" class="btn ${c.cls || "btn-alt"}"
          data-choice="${i}">${c.icon ? icon(c.icon) : ""}<span>${escapeHtml(c.label)}</span></button>`).join("")}
      </div>`;
    body.querySelectorAll("[data-choice]").forEach((b) =>
      b.onclick = () => finish(choices[Number(b.dataset.choice)].value));
    backdrop.querySelector("[data-close]").onclick = () => finish(null);
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) finish(null); });
  });
}

/* ================= Account ================= */
function openAuth(startMode, explainFlow) {
  if (state.demo) {
    toast("Connessione non disponibile: accesso impossibile ora. Riprova più tardi.");
    return;
  }
  const { body } = openModal("Account & accesso studio", "blue", true);
  let mode = startMode === "register" ? "register" : "login";
  body.innerHTML = `
    ${explainFlow ? `<div class="warn"><strong>Per pubblicare un tutorial:</strong>
      <ol class="steps-list">
        <li><strong>Registrati</strong> con email e password</li>
        <li><strong>Conferma l'email</strong> dal link che ricevi</li>
        <li><strong>Attendi l'approvazione</strong> dell'amministratore, poi tocca ＋ Nuovo</li>
      </ol></div>` : ""}
    <div class="row">
      <button type="button" class="btn btn-sm btn-yellow" data-tab="login">Accedi</button>
      <button type="button" class="btn btn-sm btn-alt" data-tab="register">Registrati</button>
    </div>
    <label class="field"><span>Email *</span>
      <input type="email" data-email autocomplete="email" placeholder="nome@esempio.it" /></label>
    <label class="field"><span>Password *</span>
      <input type="password" data-pass autocomplete="current-password" placeholder="••••••••" /></label>
    <div data-extra class="hidden">
      <label class="field"><span>Nome (facoltativo)</span><input type="text" data-nome /></label>
      <div class="grid2">
        <label class="field"><span>Identità (facoltativo)</span>
          <input type="text" data-identita placeholder="Studente / Docente" /></label>
        <label class="field"><span>Classe (facoltativo)</span>
          <input type="text" data-classe placeholder="Es. 3A Arti Figurative" /></label>
      </div>
      <p class="muted small">La registrazione richiede l'approvazione dell'amministratore.</p>
    </div>
    <div class="row">
      <button type="button" class="btn btn-primary" data-submit>Accedi</button>
    </div>`;
  const tabs = body.querySelectorAll("[data-tab]");
  const submit = body.querySelector("[data-submit]");
  const applyMode = () => {
    tabs.forEach((t) => t.className = "btn btn-sm " + (t.dataset.tab === mode ? "btn-dark" : "btn-alt"));
    body.querySelector("[data-extra]").classList.toggle("hidden", mode !== "register");
    submit.textContent = mode === "register" ? "Registrati (in attesa)" : "Accedi";
  };
  tabs.forEach((tab) => tab.onclick = () => { mode = tab.dataset.tab; applyMode(); });
  applyMode();
  submit.onclick = async () => {
    const email = body.querySelector("[data-email]").value.trim().toLowerCase();
    const password = body.querySelector("[data-pass]").value;
    if (!email.includes("@")) return toast("Inserisci un indirizzo email valido.");
    if (password.length < 6) return toast("Password obbligatoria (almeno 6 caratteri).");
    submit.disabled = true;
    const submitLabel = submit.textContent;
    submit.textContent = mode === "register" ? "Registrazione…" : "Accesso in corso…";
    try {
      if (mode === "register") {
        const nome = body.querySelector("[data-nome]").value.trim();
        const identita = body.querySelector("[data-identita]").value.trim();
        const classe = body.querySelector("[data-classe]").value.trim();
        safeSet("sculpture_pending_profile",
          JSON.stringify({ email, nome, identita, classe }));
        const { data, error } = await state.sb.auth.signUp({
          email, password,
          options: { data: { nome }, emailRedirectTo: location.href.split("#")[0] }
        });
        if (error) throw error;
        if (data.session) {
          /* Chiudi subito: i dati arrivano in background (con cache istantanea). */
          state.user = data.session.user;
          state.profile = state.profile || cachedProfile(state.user.id);
          closeModal(); renderAll();
          await loadAll(data.session); renderAll();
          toast(state.profile?.approvato ? "Benvenuto!" : "Registrazione completata: in attesa di approvazione.");
        } else {
          closeModal();
          toast("Controlla la tua email per confermare l'account, poi accedi.");
        }
      } else {
        const { data, error } = await state.sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        /* Appena autenticato: chiudi il modale e mostra subito l'UI da loggato
           (profilo in cache), il resto si aggiorna in background. */
        state.user = data.session?.user || null;
        state.profile = state.profile || (state.user ? cachedProfile(state.user.id) : null);
        closeModal(); renderAll();
        toast("Accesso effettuato: " + email);
        await loadAll(data.session); renderAll();
      }
    } catch (e) { toast("Errore: " + e.message); }
    submit.disabled = false;
    submit.textContent = submitLabel;
  };
}
/* Uscita affidabile: mai bloccata da rete lenta/errori.
   Timeout su signOut, pulizia locale forzata, verifica sessione, reload di riserva. */
let loggingOut = false;
function withTimeout(promise, ms) {
  return Promise.race([Promise.resolve(promise),
    new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
}
function clearAuthStorage() {
  for (const store of [localStorage, sessionStorage]) {
    try {
      Object.keys(store).forEach((k) => {
        if (/^sb-.*-auth-token/.test(k) || k === "sculpture_pending_profile") store.removeItem(k);
      });
    } catch (_) { /* storage non disponibile */ }
  }
}
async function performLogout(btn) {
  if (loggingOut) return;
  loggingOut = true;
  if (btn) { btn.disabled = true; btn.innerHTML = iconBtn("logout", "Uscita…"); }
  try { await withTimeout(releaseEditLock(), 1500); } catch (_) { /* ignora */ }
  try {
    const { error } = await withTimeout(state.sb.auth.signOut(), 4000);
    if (error) console.warn("signOut:", error.message);
  } catch (e) { console.warn("signOut non completato:", e); }
  clearAuthStorage();
  try { localStorage.removeItem("sl-profile-cache"); } catch (_) {}
  state.user = null; state.profile = null; state.accessToken = null;
  state.myLikes = new Set(); state.myBookmarks = new Set(); state.notifications = [];
  state.editing = false; state.previewDraft = false; state.selectedBlockId = null;
  state.dragMode = false; state.layersOpen = false; state.onlyBookmarks = false; state.onlyLikes = false;
  closeModal(); closeDrawer(); renderAll(); toast("Disconnesso.");
  /* Se in memoria resta una sessione (signOut andato in timeout), ricarica pulita. */
  let stillIn = false;
  try {
    const { data } = await withTimeout(state.sb.auth.getSession(), 2000);
    stillIn = Boolean(data?.session?.user);
  } catch (_) { /* ignora */ }
  loggingOut = false;
  if (stillIn) { clearAuthStorage(); location.reload(); return; }
  try { await loadAll(null); } catch (_) { /* loadAll gestisce già gli errori */ }
  renderAll();
}
function openAccount() {
  const p = state.profile || {};
  const { body } = openModal("Il mio account", "blue", true);
  body.innerHTML = `
    <div class="list-item"><div>
      <div class="mono"><strong>${escapeHtml(p.nome || state.user.email)}</strong></div>
      <div class="mono small muted">${escapeHtml(state.user.email)} · Ruolo: ${escapeHtml(p.ruolo || "—")}
      · ${p.approvato ? "approvato" : "in attesa"}${p.laureato ? " · laureato/a" : ""}</div>
      <div class="mono small">${escapeHtml(p.identita || "")}${p.classe ? " · " + escapeHtml(p.classe) : ""}</div>
    </div></div>
    <label class="field"><span>Nome</span><input type="text" data-nome value="${escapeHtml(p.nome || "")}" /></label>
    <div class="grid2">
      <label class="field"><span>Identità</span><input type="text" data-identita value="${escapeHtml(p.identita || "")}" /></label>
      <label class="field"><span>Classe</span><input type="text" data-classe value="${escapeHtml(p.classe || "")}" /></label>
    </div>
    <div class="row between">
      <button type="button" class="btn btn-primary logout-btn" data-logout aria-label="Esci dall'account">${iconBtn("logout", "Esci")}</button>
      <button type="button" class="btn btn-yellow" data-save>Salva profilo</button>
    </div>`;
  body.querySelector("[data-save]").onclick = async () => {
    const patch = {
      nome: body.querySelector("[data-nome]").value.trim(),
      identita: body.querySelector("[data-identita]").value.trim(),
      classe: body.querySelector("[data-classe]").value.trim()
    };
    const { data, error } = await state.sb.from("profiles").update(patch)
      .eq("id", state.user.id).select("*").maybeSingle();
    if (error) return toast("Errore: " + error.message);
    state.profile = data; renderAll(); toast("Profilo salvato.");
  };
  body.querySelector("[data-logout]").onclick = (e) => performLogout(e.currentTarget);
}
async function openNotifications() {
  await loadPersonal(); renderChromeButtons();
  const { body } = openModal("Notifiche", "yellow", true);
  if (!state.notifications.length) {
    body.innerHTML = `<p class="muted">Nessuna notifica.</p>`; return;
  }
  body.innerHTML = `<div class="row" style="justify-content:flex-end">
      <button type="button" class="btn btn-sm btn-alt" data-read-all>Segna tutte come lette</button></div>
    <div data-list style="display:flex;flex-direction:column;gap:.5rem"></div>`;
  const list = body.querySelector("[data-list]");
  /* Opera collegata: tutorial_id se presente (schema sez.10), altrimenti
     titolo tra virgolette nel messaggio (notifiche vecchie). */
  const linkedWork = (n) => {
    if (n.tutorial_id) {
      const t = state.tutorials.find((x) => x.id === n.tutorial_id);
      if (t) return t;
    }
    const m = String(n.messaggio || "").match(/"([^"]+)"/);
    if (!m) return null;
    return state.tutorials.find((x) =>
      (contentOf(x).titolo || "").trim().toLowerCase() === m[1].trim().toLowerCase()) || null;
  };
  const markRead = async (n) => {
    if (n.letto) return;
    n.letto = true; renderChromeButtons();
    try { await state.sb.from("notifications").update({ letto: true }).eq("id", n.id); }
    catch (_) {}
  };
  for (const n of state.notifications) {
    const work = linkedWork(n);
    const msg = String(n.messaggio || "");
    const dest = work ? { icona: "frame", testo: "Apri opera", titolo: contentOf(work).titolo || "Opera" }
      : /account|registraz|approvat.*profilo|utente/i.test(msg) && isSuper()
        ? { icona: "users", testo: "Apri Utenti", titolo: "" }
      : /revisione|tutorial|opera/i.test(msg) && canModerate()
        ? { icona: "check", testo: "Apri Revisione", titolo: "" }
        : { icona: "bell", testo: "Dettagli", titolo: "" };
    const item = document.createElement("button");
    item.type = "button";
    item.className = "list-item notif-item";
    item.setAttribute("aria-label", dest.testo + (dest.titolo ? ": " + dest.titolo : ""));
    item.innerHTML = `<div style="text-align:left"><div>${escapeHtml(n.messaggio)}</div>
      ${dest.titolo ? `<div class="mono small"><strong>${escapeHtml(dest.titolo)}</strong></div>` : ""}
      <div class="mono small muted">${escapeHtml(new Date(n.creato).toLocaleString("it-IT"))}</div>
      <div class="notif-detail mono small muted" hidden>${escapeHtml(msg)} · ${escapeHtml(new Date(n.creato).toLocaleString("it-IT"))}</div></div>
      <span class="notif-go">${n.letto ? "" : `<span class="tag tag-red">Nuova</span>`}
      ${iconBtn(dest.icona, dest.testo)}</span>`;
    item.onclick = async () => {
      await markRead(n);
      item.querySelector(".tag-red")?.remove();
      if (work) { closeModal(); openDrawer(work.id); }
      else if (dest.testo === "Apri Utenti") openUsers();
      else if (dest.testo === "Apri Revisione") openReviewQueue();
      else item.querySelector(".notif-detail").hidden = !item.querySelector(".notif-detail").hidden;
    };
    list.appendChild(item);
  }
  body.querySelector("[data-read-all]").onclick = async () => {
    const { error } = await state.sb.from("notifications")
      .update({ letto: true }).eq("user_id", state.user.id).eq("letto", false);
    if (error) return toast("Errore: " + error.message);
    state.notifications.forEach((n) => n.letto = true);
    renderChromeButtons(); openNotifications();
  };
}
async function openUsers() {
  if (!isSuper()) return;
  const { body } = openModal("Utenti & ruoli", "yellow");
  body.innerHTML = `<p class="muted small">Caricamento…</p>`;
  const { data, error } = await state.sb.from("profiles").select("*")
    .order("email", { ascending: true });
  if (error) { body.innerHTML = `<p>Errore: ${escapeHtml(error.message)}</p>`; return; }
  state.users = data || [];
  body.innerHTML = `<p class="muted small">Approva le registrazioni, assegna ruoli e permessi.
    Gli account dei laureati e le loro opere restano conservati.</p><div data-list
    style="display:flex;flex-direction:column;gap:.6rem"></div>`;
  const list = body.querySelector("[data-list]");
  for (const u of state.users) {
    const row = document.createElement("div");
    row.className = "list-item";
    const isSelf = u.id === state.user.id;
    row.innerHTML = `<div style="flex:1;min-width:200px">
        <div class="mono"><strong>${escapeHtml(u.email || "")}</strong> ${escapeHtml(u.nome ? "(" + u.nome + ")" : "")}</div>
        <div class="mono small muted">${escapeHtml(u.identita || "")}${u.classe ? " · " + escapeHtml(u.classe) : ""}
        · ${u.approvato ? "approvato" : "in attesa"}${u.laureato ? " · laureato/a" : ""}</div>
      </div>
      <div class="row">
        <label class="mono small"><input type="checkbox" data-approvato ${u.approvato ? "checked" : ""} ${isSelf ? "disabled" : ""}/> Approvato</label>
        <select data-ruolo ${isSelf ? "disabled" : ""}>
          ${["utente", "revisore", "super"].map((r) =>
            `<option value="${r}" ${u.ruolo === r ? "selected" : ""}>${r}</option>`).join("")}
        </select>
        <label class="mono small"><input type="checkbox" data-laureato ${u.laureato ? "checked" : ""} ${isSelf ? "disabled" : ""}/> Laureato/a</label>
      </div>
      <div class="row" data-permessi>
        <span class="mono small muted">Permessi revisore:</span>
        ${[["annunci", "Annunci"], ["in_evidenza", "Evidenza"], ["esposizione", "Esposizione"]]
          .map(([k, label]) => `<label class="mono small">
            <input type="checkbox" data-perm="${k}" ${u.permessi?.[k] ? "checked" : ""} ${isSelf ? "disabled" : ""}/> ${label}</label>`).join("")}
        <button type="button" class="btn btn-sm btn-yellow" data-save ${isSelf ? "disabled" : ""}>Salva</button>
      </div>`;
    row.querySelector("[data-save]").onclick = async () => {
      const permessi = {};
      row.querySelectorAll("[data-perm]").forEach((cb) => permessi[cb.dataset.perm] = cb.checked);
      const { error: e2 } = await state.sb.rpc("gestisci", {
        uid: u.id,
        approvato: row.querySelector("[data-approvato]").checked,
        ruolo: row.querySelector("[data-ruolo]").value,
        laureato: row.querySelector("[data-laureato]").checked,
        permessi
      });
      if (e2) return toast("Errore: " + e2.message);
      toast("Utente aggiornato: " + u.email);
      openUsers();
    };
    list.appendChild(row);
  }
}
function reviewDiffHtml(t) {
  if (!t.pubblico) return `<p class="muted small">Nuova opera: nessuna versione online da confrontare.</p>`;
  const a = t.pubblico, b = t.bozza || {};
  const fmt = (v) => Array.isArray(v) ? v.join(", ") : String(v ?? "");
  const fields = [["Titolo", a.titolo, b.titolo], ["Descrizione", a.descrizione, b.descrizione],
    ["Categoria", CATEGORIES[a.categoria]?.label || a.categoria, CATEGORIES[b.categoria]?.label || b.categoria],
    ["Materiali", asList(a.materiali), asList(b.materiali)],
    ["Tecniche", asList(a.tecniche), asList(b.tecniche)],
    ["Classe", a.classe, b.classe], ["Anno", a.anno_scolastico || a.anno, b.anno_scolastico || b.anno],
    ["Difficoltà", DIFFICULTIES[a.difficolta] || a.difficolta, DIFFICULTIES[b.difficolta] || b.difficolta],
    ["Tempo (min)", a.tempo_minuti, b.tempo_minuti],
    ["Fasi", contentSteps(a).length, contentSteps(b).length],
    ["Copertina", coverMedia(a).src ? "foto" : "—", coverMedia(b).src ? "foto" : "—"]];
  const changed = fields.filter(([, x, y]) => fmt(x) !== fmt(y));
  const stepTextsA = contentSteps(a).map((s) => s.testo).join("\n");
  const stepTextsB = contentSteps(b).map((s) => s.testo).join("\n");
  if (stepTextsA !== stepTextsB) changed.push(["Testi delle fasi", "versione online", "modificati"]);
  if (!changed.length) return `<p class="muted small">Nessuna differenza nei campi principali rispetto alla versione online.</p>`;
  return `<table class="diff-table"><thead><tr><th>Campo</th><th>Online</th><th>Nuova</th></tr></thead>
    <tbody>${changed.map(([label, x, y]) => `<tr><td><strong>${escapeHtml(label)}</strong></td>
      <td>${escapeHtml(fmt(x) || "—")}</td><td>${escapeHtml(fmt(y) || "—")}</td></tr>`).join("")}</tbody></table>`;
}
const REJECT_TEMPLATES = [
  "Copertina/foto da migliorare: carica una foto più chiara dell'opera finita.",
  "Fasi poco chiare o incomplete: aggiungi testo e foto per ogni passaggio.",
  "Materiali e sicurezza mancanti: completa materiali e note di sicurezza.",
  "Titolo/descrizione da sistemare: rendili più chiari e completi."];
function openReviewQueue() {
  if (!canModerate()) return;
  const { body } = openModal("Coda di revisione", "");
  const waiting = state.tutorials.filter((t) => t.stato === "attesa");
  const rejected = state.tutorials.filter((t) => t.stato === "rifiutato");
  const approveOne = async (t) => {
    const { error } = await state.sb.rpc("modera",
      { tid: t.id, ok: true, motivo: null, contenuto: t.bozza });
    if (error) throw error;
  };
  if (waiting.length) {
    const bar = document.createElement("div");
    bar.className = "row between review-batch-bar";
    bar.innerHTML = `<label class="mono small"><input type="checkbox" data-select-all /> Seleziona tutte (${waiting.length})</label>
      <button type="button" class="btn btn-sm btn-green" data-approve-selected disabled>✓ Approva selezionate (0)</button>`;
    body.appendChild(bar);
    const syncBatch = () => {
      const n = body.querySelectorAll("[data-review-check]:checked").length;
      const btn = bar.querySelector("[data-approve-selected]");
      btn.disabled = !n;
      btn.textContent = "✓ Approva selezionate (" + n + ")";
    };
    bar.querySelector("[data-select-all]").onchange = (e) => {
      body.querySelectorAll("[data-review-check]").forEach((cb) => cb.checked = e.target.checked);
      syncBatch();
    };
    bar.querySelector("[data-approve-selected]").onclick = async (e) => {
      const ids = [...body.querySelectorAll("[data-review-check]:checked")]
        .map((cb) => cb.dataset.reviewCheck);
      const items = waiting.filter((t) => ids.includes(t.id));
      if (!items.length) return;
      if (!await confirmDialog("Approvare e pubblicare " + items.length + " opere selezionate?")) return;
      e.currentTarget.disabled = true;
      let ok = 0; const failed = [];
      for (const t of items) {
        try { await approveOne(t); ok++; }
        catch (err) { failed.push((t.bozza?.titolo || t.id) + ": " + err.message); }
      }
      toast("Approvate " + ok + "/" + items.length + (failed.length ? " · Fallite: " + failed.join("; ") : ""));
      await loadTutorials(); renderAll(); openReviewQueue();
    };
    bar._syncBatch = syncBatch;
    body._syncBatch = syncBatch;
  }
  const renderList = (title, items, selectable) => {
    const h = document.createElement("h3");
    h.className = "section-title"; h.textContent = title + " (" + items.length + ")";
    body.appendChild(h);
    if (!items.length) {
      body.insertAdjacentHTML("beforeend", `<p class="muted small">Nessun elemento.</p>`);
      return;
    }
    for (const t of items) {
      const c = t.bozza || {};
      const row = document.createElement("div");
      row.className = "list-item review-item";
      row.innerHTML = `<div style="flex:1;min-width:220px">
          ${selectable ? `<label class="mono small"><input type="checkbox" data-review-check="${escapeHtml(t.id)}" /> Seleziona</label>` : ""}
          <strong>${escapeHtml(c.titolo || "Senza titolo")}</strong>
          <div class="mono small muted">${escapeHtml(CATEGORIES[c.categoria]?.label || c.categoria || "")}
          ${t.pubblico ? " · modifica di opera già online" : " · nuova opera"}</div>
          <div class="small">${escapeHtml(c.descrizione || "")}</div>
          <details class="review-diff"><summary>Differenze con la versione online</summary>
            ${reviewDiffHtml(t)}</details></div>
        <div class="row">
          <button type="button" class="btn btn-sm btn-alt" data-preview>Anteprima</button>
          <button type="button" class="btn btn-sm btn-yellow" data-edit>${icon("pencil")}<span>Modifica</span></button>
          <button type="button" class="btn btn-sm btn-green" data-approve>✓ Approva</button>
          <button type="button" class="btn btn-sm btn-primary" data-reject>↩ Rifiuta</button>
        </div>`;
      row.querySelector("[data-review-check]")?.addEventListener("change", () => body._syncBatch?.());
      row.querySelector("[data-preview]").onclick = () => {
        closeModal(); state.drawerId = t.id; renderDrawer(t, t.bozza); loadComments(t);
      };
      row.querySelector("[data-edit]").onclick = () => { closeModal(); openTutorialEditor(t.id); };
      row.querySelector("[data-approve]").onclick = async () => {
        try { await approveOne(t); }
        catch (error) { return toast("Errore: " + error.message); }
        toast("Approvato e pubblicato.");
        await loadTutorials(); renderAll(); openReviewQueue();
      };
      row.querySelector("[data-reject]").onclick = async () => {
        const picked = await choiceDialog("Motivo del rifiuto (obbligatorio):", [
          ...REJECT_TEMPLATES.map((label, i) => ({ label, value: i, cls: "btn-alt" })),
          { label: "Altro: scrivi tu…", value: "altro", cls: "btn-yellow" }]);
        if (picked === null || picked === undefined) return;
        let motivo = picked === "altro" ? "" : REJECT_TEMPLATES[picked];
        if (picked === "altro") {
          motivo = await confirmDialog("Scrivi il motivo del rifiuto (obbligatorio):", true, "Nota per l'autore…");
          if (motivo === null) return;
          motivo = String(motivo || "").trim();
          if (!motivo) { toast("Motivo obbligatorio: rifiuto annullato."); return; }
        }
        const { error } = await state.sb.rpc("modera",
          { tid: t.id, ok: false, motivo, contenuto: t.bozza });
        if (error) return toast("Errore: " + error.message);
        toast("Rifiutato; l'autore ha ricevuto una notifica con il motivo.");
        await loadTutorials(); renderAll(); openReviewQueue();
      };
      body.appendChild(row);
    }
  };
  renderList("In attesa di revisione", waiting, true);
  renderList("Rifiutati di recente", rejected, false);
}

/* ================= Upload con progresso reale ================= */
/* POLITICA PREDEFINITA: QUALITÀ INTATTA, NESSUNA RICODIFICA.
   Foto e video fino a 50 MB partono come file ORIGINALI, byte per
   byte: risoluzione, bitrate, audio e metadati restano quelli di
   partenza. La velocità si cerca solo sul trasporto (upload
   resumable TUS con ripresa anche dopo Riprova, più file in
   parallelo, token/connessione scaldati in anticipo, niente
   getSession() ripetuti), mai abbassando la qualità.
   Limite onesto: nessun trucco supera la banda in salita
   dell'utente: un originale da 40 MB su una linea lenta richiede
   il suo tempo; in cambio non si aspetta più la ricodifica in
   tempo reale prima dell'invio.
   prepareImage/prepareVideo restano SOLO come ripiego per file
   oltre 50 MB, il tetto gratuito Supabase (bucket e piano): lì
   senza ridurre il file l'upload è proprio rifiutato, e la
   scheda lo dice chiaramente. Remux senza ricodifica (es.
   .mov -> .mp4 stessi codec) valutato e scartato: non riduce i
   byte da inviare, quindi non accelera nulla. */
const IMG_MAX_EDGE = 1280;
const IMG_QUALITY = 0.8;
async function decodeImage(file) {
  if (window.createImageBitmap) {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch (_) { try { return await createImageBitmap(file); } catch (_) {} }
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    try { canvas.toBlob((b) => resolve(b && b.type === type ? b : null), type, quality); }
    catch (_) { resolve(null); }
  });
}
/* Tipo media affidabile: su iPad/iPhone i file da File/Foto a volte
   arrivano con type vuoto o generico (es. .mov/.m4v/.heic): senza
   questo controllo un video finiva nella corsia foto o veniva
   rifiutato come "formato non supportato" e il blocco si fermava. */
function mediaKind(file) {
  const type = (file?.type || "").toLowerCase();
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("image/")) return "image";
  const ext = (file?.name || "").toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] || "";
  if (["mp4","mov","m4v","webm","3gp","3gpp","avi","mkv"].includes(ext)) return "video";
  if (["jpg","jpeg","png","webp","gif","heic","heif","avif","bmp","svg"].includes(ext)) return "image";
  return "";
}
/* Formati che il bucket rifiuta (whitelist sezione 7: jpeg/png/
   webp/gif + mp4/webm/quicktime): avvisa PRIMA di caricare, senza
   convertire nulla — l'originale resta intatto, decide l'utente. */
function unsupportedUploadReason(file) {
  const type = (file?.type || "").toLowerCase();
  const ext = (file?.name || "").toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] || "";
  if (type === "image/heic" || type === "image/heif" ||
      ext === "heic" || ext === "heif")
    return "Foto HEIC/HEIF: il server la rifiuta. Su iPhone/iPad: " +
      "Impostazioni → Fotocamera → Formati → Più compatibile, " +
      "oppure esporta/condividi la foto come JPEG e ricaricala.";
  if (type === "image/svg+xml" || ext === "svg")
    return "File SVG: il server lo rifiuta. Carica la stessa " +
      "immagine come PNG o JPEG.";
  if (type === "image/avif" || type === "image/bmp" ||
      ext === "avif" || ext === "bmp")
    return "Formato " + ext.toUpperCase() + " non accettato dal " +
      "server: carica la foto come JPEG, PNG o WebP.";
  return "";
}
function mediaMime(file) {
  if (file?.type) return file.type;
  const ext = (file?.name || "").toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] || "";
  return { mov:"video/quicktime", m4v:"video/mp4", mp4:"video/mp4",
    webm:"video/webm", heic:"image/heic", heif:"image/heif",
    jpg:"image/jpeg", jpeg:"image/jpeg", png:"image/png" }[ext] ||
    "application/octet-stream";
}
/* Anteprima leggera da affiancare all'originale (che resta intatto):
   lato lungo ~800px, WebP q0.82 (JPEG su Safari vecchi). Solo per
   liste/carte/carousel/anteprime: lightbox, palco, download e stampa
   usano sempre l'originale. Se la foto è già piccola o la generazione
   fallisce, niente thumb: si mostra l'originale, upload mai bloccato. */
const THUMB_MAX_EDGE = 800;
async function makeThumbFile(file) {
  try {
    if (mediaKind(file) !== "image" || file.type === "image/gif" ||
        file.type === "image/svg+xml") return null;
    const bmp = await decodeImage(file);
    const edge = Math.max(bmp.width, bmp.height);
    if (edge <= THUMB_MAX_EDGE && file.size <= 200 * 1024) { bmp.close?.(); return null; }
    const scale = Math.min(1, THUMB_MAX_EDGE / edge);
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    canvas.getContext("2d").drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    let blob = await canvasToBlob(canvas, "image/webp", 0.82);
    let type = "image/webp", ext = ".webp";
    if (!blob) { /* Safari vecchi: JPEG su fondo bianco */
      const flat = document.createElement("canvas");
      flat.width = w; flat.height = h;
      const fctx = flat.getContext("2d");
      fctx.fillStyle = "#ffffff"; fctx.fillRect(0, 0, w, h);
      fctx.drawImage(canvas, 0, 0);
      blob = await canvasToBlob(flat, "image/jpeg", 0.82);
      type = "image/jpeg"; ext = ".jpg";
    }
    if (!blob || blob.size >= file.size) return null;
    const base = (file.name || "foto").replace(/\.[^.]+$/, "") || "foto";
    return new File([blob], base + "-thumb" + ext, { type });
  } catch (_) { return null; }
}
const prepareCache = new WeakMap();
async function prepareImage(file) {
  if (prepareCache.has(file)) return prepareCache.get(file);
  const info = await prepareImageInner(file);
  prepareCache.set(file, info);
  return info;
}
async function prepareImageInner(file) {
  const info = { file, originalSize: file.size, processedSize: file.size, note: "" };
  if (mediaKind(file) !== "image" || file.type === "image/gif" ||
      file.type === "image/svg+xml") return info;
  const isPng = file.type === "image/png";
  if (isPng && file.size <= 60 * 1024) return info; /* icona/logo: già leggero */
  let bmp;
  try { bmp = await decodeImage(file); } catch (_) { return info; }
  const srcW = bmp.width, srcH = bmp.height;
  const scale = Math.min(1, IMG_MAX_EDGE / Math.max(srcW, srcH));
  const width = Math.max(1, Math.round(srcW * scale));
  const height = Math.max(1, Math.round(srcH * scale));
  /* Già ottimizzata: niente ricodifica (evita lavoro e perdita di qualità). */
  if (!isPng && scale === 1 && file.size <= 250 * 1024) { bmp.close?.(); return info; }
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bmp, 0, 0, width, height);
  bmp.close?.();
  /* Trasparenza presente? Campiona l'alfa (serve per il fallback JPEG). */
  let hasAlpha = false;
  if (isPng) {
    try {
      const data = ctx.getImageData(0, 0, width, height).data;
      for (let i = 3; i < data.length; i += 64) {
        if (data[i] < 250) { hasAlpha = true; break; }
      }
    } catch (_) { hasAlpha = true; }
  }
  const base = file.name.replace(/\.[^.]+$/, "") || "foto";
  let blob = await canvasToBlob(canvas, "image/webp", IMG_QUALITY);
  let type = "image/webp", ext = ".webp";
  if (!blob && !hasAlpha) {
    /* Safari vecchi non codificano WebP: JPEG su fondo bianco. */
    const flat = document.createElement("canvas");
    flat.width = width; flat.height = height;
    const fctx = flat.getContext("2d");
    fctx.fillStyle = "#ffffff"; fctx.fillRect(0, 0, width, height);
    fctx.drawImage(canvas, 0, 0);
    blob = await canvasToBlob(flat, "image/jpeg", IMG_QUALITY);
    type = "image/jpeg"; ext = ".jpg";
  }
  if (!blob && hasAlpha) { /* trasparenza da salvare: PNG ridimensionato */
    blob = await canvasToBlob(canvas, "image/png");
    type = "image/png"; ext = ".png";
  }
  if (!blob || blob.size >= file.size) return info; /* mai più pesante dell'originale */
  info.file = new File([blob], base + ext, { type });
  info.processedSize = blob.size;
  info.note = (isPng ? "PNG" : "Foto") + " " + formatFileSize(file.size) +
    " → " + ext.slice(1).toUpperCase() + " " + formatFileSize(blob.size) +
    " (−" + Math.round((1 - blob.size / file.size) * 100) + "%)";
  return info;
}
async function compressImage(file) { return (await prepareImage(file)).file; }
/* Compressione video nel browser: SOLO ripiego oltre 50 MB.
   - Fino a 50 MB il video parte originale, senza ricodifica e
     senza attesa di analisi/compressione: qualità e audio intatti.
   - Oltre 50 MB (tetto gratuito Supabase) serve rientrare nel
     limite: ricodifica come sotto, dichiarata nella scheda.
   - Ricodifica in tempo reale con canvas.captureStream + MediaRecorder:
     massimo 720p (lato lungo 1280, lato corto 720), circa 1,38 Mbps
     video (meno a risoluzioni minori) + 80 kbps audio: qualità buona
     per opere/tutorial senza caricare l'originale enorme. Non è un
     transcodifica in background: sul piano gratuito Supabase non la
     offre, quindi la compressione avviene qui, nel browser, prima
     dell'upload (vedi README).
     WebM/VP9 dove supportato, MP4/H.264 su Safari.
   - AUDIO PRIMA DI TUTTO: l'audio passa da WebAudio
     (MediaStreamDestination, contesto sbloccato al gesto dell'utente)
     o da captureStream dell'elemento, e resta nel file; il video
     sorgente NON si sente durante la compressione. Se nessuna via
     garantisce l'audio (contesto sospeso su iPad, play() con audio
     negato, traccia muta), NON si comprime: si carica l'originale
     con il suono, e la scheda lo dice chiaramente. Un video muto
     non deve mai uscire da qui. Eccezione: sorgente davvero senza
     traccia audio (rilevata), allora la compressione è senza audio
     perché non c'era nulla da perdere.
   - Un video alla volta (coda globale): su iPad due ricodifiche insieme
     saturano CPU/memoria. Le foto degli altri file continuano in parallelo.
   - Se il browser non supporta la ricodifica, o fallisce, o il risultato
     non è più leggero, si carica l'originale e la scheda lo segnala.
   Nota: MediaRecorder registra in tempo reale, quindi comprimere un
   video da 1 minuto richiede circa 1 minuto; in cambio l'upload dopo
   è molto più leggero: 40 s a 720p -> circa 7,3 MB, contro i
   30-60 MB tipici dell'originale del telefono. La scheda mostra
   dimensione attesa, velocità e tempo mancante durante l'upload.
   "Comprimi e carica insieme" sullo stesso file non è affidabile
   qui: MediaRecorder produce pezzi senza dimensione finale nota,
   mentre l'upload resumable di Supabase vuole la lunghezza totale
   alla creazione. Per gli originali diretti il problema non
   esiste: lunghezza nota subito, invio immediato e resumable. */
const VIDEO_COMPRESS_MIN_BYTES = 8 * 1024 * 1024;
const VIDEO_MAX_LONG_EDGE = 1280;
const VIDEO_MAX_SHORT_EDGE = 720;
const VIDEO_BITRATE = 1382400; /* tetto a 720p: circa 1,38 Mbps */
const VIDEO_AUDIO_BITRATE = 80000;
/* Bitrate video in base ai pixel reali (circa 0,05 bit/pixel a 30 fps):
   1280x720 -> circa 1,38 Mbps, 854x480 -> circa 0,62 Mbps. Mai sopra il
   75% dell'originale, così un video già leggero non ingrassa. */
function videoTargetBitrate(width, height, duration, fileSize) {
  const byPixels = Math.round(width * height * 30 * 0.05);
  let target = Math.min(VIDEO_BITRATE, Math.max(450000, byPixels));
  if (duration > 0 && fileSize > 0) {
    const originalBitrate = fileSize * 8 / duration;
    target = Math.min(target, Math.max(400000, Math.round(originalBitrate * 0.75)));
  }
  return target;
}
const VIDEO_MAX_SOURCE_BYTES = 200 * 1024 * 1024;
const prepareVideoCache = new WeakMap();
let videoCompressChain = Promise.resolve();
let videoCompressActive = 0;
function queueVideoCompression(task, preview) {
  if (preview?.cancelled) {
    return Promise.reject(new Error("Caricamento annullato."));
  }
  if (videoCompressActive > 0) {
    /* videoCompressActive conta chi comprime + chi aspetta: la
       posizione in coda è quel numero (1 = prossimo a partire). */
    preview?.setStatus("In attesa di compressione (posizione " +
      videoCompressActive + "): un video alla volta, le foto intanto partono…");
  }
  videoCompressActive++;
  const guarded = () => {
    if (preview?.cancelled) throw new Error("Caricamento annullato.");
    return task();
  };
  const run = videoCompressChain.then(guarded, guarded);
  videoCompressChain = run.catch(() => {});
  const dec = () => { videoCompressActive--; };
  run.then(dec, dec);
  if (!preview?.onCancel) return run;
  /* Annulla anche mentre aspetta in coda: chi chiama si libera
     subito (corsia/scheda), il task in coda quando arriva il suo
     turno vede cancelled e esce senza comprimere. */
  let unsub = null;
  const raced = Promise.race([run, new Promise((_, reject) => {
    unsub = preview.onCancel(() =>
      reject(new Error("Caricamento annullato.")));
  })]);
  return raced.finally(() => unsub?.());
}
async function prepareVideo(file, preview, onProgress) {
  if (prepareVideoCache.has(file)) return prepareVideoCache.get(file);
  const info = await queueVideoCompression(
    () => prepareVideoInner(file, preview, onProgress), preview);
  /* Cache anche il fallback: un Riprova non ricomprime da capo.
     L'annullamento invece lancia e non viene salvato. */
  prepareVideoCache.set(file, info);
  return info;
}
function isAppleWebKit() {
  try {
    return /iPad|iPhone|iPod/.test(navigator.userAgent || "") ||
      (/Macintosh/.test(navigator.userAgent || "") &&
        (navigator.maxTouchPoints || 0) > 1) ||
      /Apple/.test(navigator.vendor || "");
  } catch (_) { return false; }
}
/* Elenco mime da provare, in ordine. Su iPad/iPhone Safari MediaRecorder
   registra MP4/H.264 (WebM, se dichiarato, spesso non si avvia o non si
   riproduce): lì MP4 va per primo. isTypeSupported su Safari a volte dice
   "no" anche per formati che poi funzionano con le impostazioni di
   default, quindi "" (nessun mimeType) resta sempre come ultima prova. */
function videoMimeCandidates(hasAudio) {
  const mp4 = hasAudio
    ? ["video/mp4;codecs=avc1.42E01E,mp4a.40.2",
       "video/mp4;codecs=avc1,mp4a.40.2",
       "video/mp4;codecs=h264,aac", "video/mp4"]
    : ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1",
       "video/mp4", "video/x-m4v"];
  const webm = hasAudio
    ? ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus",
       "video/webm"]
    : ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  const ordered = isAppleWebKit() ? mp4.concat(webm) : webm.concat(mp4);
  const supported = ordered.filter((mime) => {
    try {
      return typeof MediaRecorder.isTypeSupported !== "function" ||
        MediaRecorder.isTypeSupported(mime);
    } catch (_) { return false; }
  });
  return supported.concat([""]);
}
function describeVideoError(e) {
  const name = e?.name || "";
  const message = String(e?.message || e || "errore sconosciuto");
  const known = {
    NotAllowedError: "riproduzione negata dal browser",
    NotSupportedError: "formato o codec non supportato",
    InvalidStateError: "registratore in stato non valido",
    AbortError: "operazione interrotta",
    SecurityError: "bloccato dalle regole di sicurezza del browser"
  }[name];
  const detail = (name ? name + ": " : "") + message;
  const text = known ? known + " (" + detail + ")" : detail;
  return text.length > 180 ? text.slice(0, 177) + "…" : text;
}
function promiseWithTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(
      () => reject(new Error(label + " (timeout " +
        Math.round(ms / 1000) + " s)")), ms))
  ]);
}
function loadVideoForTranscode(file, preview) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata"; /* "auto" decodificava tutto il file grande in memoria */
    video.playsInline = true;
    video.muted = true; /* per i metadati; si riattiva prima di registrare */
    video.setAttribute("aria-hidden", "true");
    /* Su iPad Safari un <video> fuori dal DOM spesso non decodifica o non
       avanza: va tenuto nel documento, invisibile ma presente. */
    video.style.cssText = "position:fixed;left:0;bottom:0;width:2px;" +
      "height:2px;opacity:0;pointer-events:none;z-index:-1";
    document.body.appendChild(video);
    const timer = setTimeout(() => {
      cleanup(); video.remove(); URL.revokeObjectURL(url);
      reject(new Error("metadati video non letti entro 20 s"));
    }, 20000);
    let unsub = null;
    function cleanup() {
      clearTimeout(timer);
      unsub?.(); unsub = null;
      video.onloadedmetadata = null;
      video.onerror = null;
    }
    /* Annulla subito anche in attesa dei metadati (fino a 20 s). */
    unsub = preview?.onCancel(() => {
      cleanup(); video.remove(); URL.revokeObjectURL(url);
      reject(new Error("Caricamento annullato."));
    });
    video.onloadedmetadata = () => { cleanup(); resolve({ video, url }); };
    video.onerror = () => {
      cleanup(); video.remove(); URL.revokeObjectURL(url);
      const code = video.error?.code;
      reject(new Error("video non leggibile dal browser" +
        (code ? " (codice " + code + ")" : "") +
        (video.error?.message ? ": " + video.error.message : "")));
    };
    video.src = url;
  });
}
async function prepareVideoInner(file, preview, onProgress) {
  const info = { file, originalSize: file.size, processedSize: file.size, note: "" };
  const report = (pct, extra) => {
    if (onProgress) onProgress(pct, "Compressione video", extra);
    else preview?.setProgress(pct, "Compressione video", extra);
  };
  if (preview?.cancelled) throw new Error("Caricamento annullato.");
  let video = null, objectUrl = "";
  try {
    /* Fallback rapido: se la ricodifica è impossibile si scopre subito,
       senza aspettare i metadati di un file grande. */
    if (file.size > VIDEO_COMPRESS_MIN_BYTES &&
        (typeof MediaRecorder === "undefined" ||
         !document.createElement("canvas").captureStream)) {
      throw new Error("MediaRecorder/captureStream non disponibili " +
        "in questo browser");
    }
    const loaded = await loadVideoForTranscode(file, preview);
    video = loaded.video; objectUrl = loaded.url;
    if (preview?.cancelled) throw new Error("Caricamento annullato.");
    const srcW = video.videoWidth || 0, srcH = video.videoHeight || 0;
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const needsCompress = file.size > VIDEO_COMPRESS_MIN_BYTES ||
      Math.max(srcW, srcH) > VIDEO_MAX_LONG_EDGE;
    if (!needsCompress) return info;
    if (!srcW || !srcH) {
      throw new Error("dimensioni video non lette (codec non supportato?)");
    }
    const scale = Math.min(1, VIDEO_MAX_LONG_EDGE / Math.max(srcW, srcH),
      VIDEO_MAX_SHORT_EDGE / Math.min(srcW, srcH));
    const width = Math.max(2, Math.round(srcW * scale / 2) * 2);
    const height = Math.max(2, Math.round(srcH * scale / 2) * 2);
    /* Bitrate bersaglio dai pixel reali: circa 1,38 Mbps a 720p. */
    const videoBitrate = videoTargetBitrate(width, height, duration, file.size);
    const estimated = duration > 0
      ? Math.round((videoBitrate + VIDEO_AUDIO_BITRATE) / 8 * duration) : 0;
    /* Qui si arriva solo oltre 50 MB: se il risultato stimato
       rientra nel limite si comprime comunque; si salta solo se
       resterebbe oltre il limite (attesa inutile). */
    if (estimated && estimated > MAX_UPLOAD_BYTES &&
        estimated >= file.size * 0.8) {
      info.note = "Video " + formatFileSize(file.size) +
        " · già leggero, nessuna compressione";
      return info;
    }
    if (typeof MediaRecorder === "undefined" ||
        !document.createElement("canvas").captureStream) {
      throw new Error("MediaRecorder/captureStream non disponibili " +
        "in questo browser");
    }
    /* Ferma l'anteprima nella scheda: due decodifiche insieme su iPad
       rallentano la ricodifica e consumano memoria. */
    preview?.card?.querySelector("video")?.pause();
    preview?.setMeta("Video " + formatFileSize(file.size) + " · compressione " +
      width + "×" + height + " · circa " +
      (videoBitrate / 1000000).toFixed(1).replace(".", ",") + " Mbps" +
      (estimated ? ", atteso circa " + formatFileSize(estimated) : ""));
    report(0, formatFileSize(file.size) +
      (estimated ? " → circa " + formatFileSize(estimated) : "") +
      " · non chiudere la pagina");
    const result = await transcodeVideo(video, {
      width, height, videoBitrate, duration, preview, report,
      originalSize: file.size, estimated
    });
    const blob = result.blob;
    const audioNote = result.silentOriginal
      ? " · sorgente senza audio"
      : " · audio conservato ✓";
    if (!blob || !blob.size || blob.size >= file.size) {
      info.note = "Video " + formatFileSize(file.size) +
        " · compressione senza vantaggio, carico l'originale" + audioNote;
      return info;
    }
    const actualMime = result.mime || blob.type || "video/mp4";
    const isMp4 = /mp4|m4v|quicktime/.test(actualMime);
    const base = file.name.replace(/\.[^.]+$/, "") || "video";
    info.file = new File([blob], base + "-720p" + (isMp4 ? ".mp4" : ".webm"),
      { type: isMp4 ? "video/mp4" : "video/webm" });
    info.processedSize = blob.size;
    info.note = "Video " + formatFileSize(file.size) + " → " +
      (isMp4 ? "MP4" : "WEBM") + " " + formatFileSize(blob.size) +
      " (−" + Math.round((1 - blob.size / file.size) * 100) + "%) · " +
      width + "×" + height + audioNote;
    return info;
  } catch (e) {
    if (preview?.cancelled || e?.message === "Caricamento annullato.") throw e;
    /* Fallback trasparente e rapido: originale + motivo concreto in
       scheda (resta visibile) e toast. */
    const reason = describeVideoError(e);
    if (e?.audioPreservation) {
      info.note = "Video " + formatFileSize(file.size) +
        " · compressione saltata per conservare l'audio (" + reason +
        "): carico l'originale con il suono";
      toast("Per non perdere l'audio carico il video originale con il suono.");
    } else {
      info.note = "Video " + formatFileSize(file.size) +
        " · compressione non riuscita (" + reason +
        "), carico l'originale con il suono";
      toast("Compressione video non riuscita (" + reason +
        "): carico il video originale con il suono.");
    }
    return info;
  } finally {
    if (video) {
      try { video.pause(); video.removeAttribute("src"); video.load(); } catch (_) {}
      try { video.remove(); } catch (_) {}
    }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
function transcodeVideo(video, opts) {
  const { width, height, videoBitrate, duration, preview, report,
    originalSize, estimated } = opts;
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, width, height);
    let audioCtx = null, stream = null, recorder = null;
    let audioSource = null, audioDest = null;
    let rafId = 0, vfcId = 0, timer = 0, settled = false, finishing = false;
    let actualMime = "", silentOriginal = false;
    let lastDraw = 0;
    const chunks = [];
    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (vfcId && video.cancelVideoFrameCallback) {
        try { video.cancelVideoFrameCallback(vfcId); } catch (_) {}
      }
      if (timer) clearInterval(timer);
      video.onended = null; video.onerror = null;
      try { stream?.getTracks().forEach((t) => t.stop()); } catch (_) {}
      /* Scollega il grafo audio: senza, il secondo video del blocco
         trovava nodi vecchi attaccati al contesto condiviso. */
      try { audioSource?.disconnect(); } catch (_) {}
      try { audioDest?.disconnect(); } catch (_) {}
      audioSource = null; audioDest = null;
      /* Il contesto condiviso resta aperto (sbloccato dal gesto):
         chiuderlo riporterebbe il problema audio su iPad. */
    };
    const fail = (err) => {
      if (settled) return; settled = true;
      try { if (recorder && recorder.state !== "inactive") recorder.stop(); } catch (_) {}
      try { video.pause(); } catch (_) {}
      cleanup(); reject(err);
    };
    const draw = () => {
      lastDraw = Date.now();
      try { ctx.drawImage(video, 0, 0, width, height); } catch (_) {}
    };
    const drawLoop = () => {
      if (settled) return;
      draw();
      if (video.requestVideoFrameCallback) {
        vfcId = video.requestVideoFrameCallback(drawLoop);
      } else {
        rafId = requestAnimationFrame(drawLoop);
      }
    };
    (async () => {
      try { stream = canvas.captureStream(30); }
      catch (_) { stream = canvas.captureStream(); }
      if (!stream || !stream.getVideoTracks().length) {
        throw new Error("captureStream senza traccia video");
      }
      /* Audio prima di tutto. Vie provate in ordine:
         1) WebAudio col contesto condiviso sbloccato al gesto
            dell'utente (su iPad è la via che conserva il suono;
            l'audio va solo nella registrazione, non si sente).
         2) captureStream() dell'elemento video (Chrome/desktop).
         Se nessuna via dà una traccia audio viva e non muta, si
         ABORTISCE la compressione e si carica l'originale con il
         suono: mai più video muti. Solo una sorgente davvero senza
         traccia audio viene compressa senza audio. */
      const knownSilent = (video.audioTracks && video.audioTracks.length === 0) ||
        video.mozHasAudio === false;
      let audioMode = knownSilent ? "none" : "";
      silentOriginal = knownSilent;
      const liveAudioTracks = (tracks) => (tracks || []).filter((t) =>
        t && t.kind === "audio" && t.readyState === "live" && t.enabled && !t.muted);
      if (!knownSilent) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (AudioCtor) {
          try {
            unlockAudio();
            audioCtx = sharedAudioCtx || new AudioCtor();
            await promiseWithTimeout(
              Promise.resolve(audioCtx.resume()).catch(() => {}),
              2500, "AudioContext non avviato").catch(() => {});
            if (audioCtx.state === "running") {
              const source = audioCtx.createMediaElementSource(video);
              const dest = audioCtx.createMediaStreamDestination();
              audioSource = source; audioDest = dest;
              source.connect(dest);
              const tracks = liveAudioTracks(dest.stream.getAudioTracks());
              tracks.forEach((t) => stream.addTrack(t));
              if (tracks.length) audioMode = "webaudio";
              else { try { source.disconnect(); } catch (_) {} }
            }
          } catch (_) { /* si prova la via successiva */ }
          if (audioMode !== "webaudio") audioCtx = null; /* non chiudere il condiviso */
        }
        if (!audioMode) {
          const captureFn = video.captureStream || video.mozCaptureStream;
          if (captureFn) {
            try {
              const mediaStream = captureFn.call(video);
              const tracks = liveAudioTracks(mediaStream?.getAudioTracks());
              tracks.forEach((t) => stream.addTrack(t));
              if (tracks.length) audioMode = "capture";
            } catch (_) { /* sotto: originale con suono */ }
          }
        }
        if (!audioMode) {
          const err = new Error("audio non catturabile su questo browser");
          err.audioPreservation = true;
          throw err;
        }
      }
      const hasAudio = audioMode === "webaudio" || audioMode === "capture";
      /* Costruzione del registratore con ripieghi progressivi: Safari
         rifiuta spesso mime con codec espliciti o bitrate audio senza
         traccia audio, anche se isTypeSupported aveva detto sì. */
      let lastRecorderError = null;
      for (const mime of videoMimeCandidates(hasAudio)) {
        const variants = mime
          ? [{ mimeType: mime, videoBitsPerSecond: videoBitrate,
               ...(hasAudio ? { audioBitsPerSecond: VIDEO_AUDIO_BITRATE } : {}) },
             { mimeType: mime, videoBitsPerSecond: videoBitrate },
             { mimeType: mime }]
          : [{}];
        for (const options of variants) {
          try {
            recorder = new MediaRecorder(stream, options);
            actualMime = recorder.mimeType || mime || "video/mp4";
            break;
          } catch (e) { lastRecorderError = e; recorder = null; }
        }
        if (recorder) break;
      }
      if (!recorder) {
        throw new Error("MediaRecorder non avviabile (" +
          describeVideoError(lastRecorderError) + ")");
      }
      recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      recorder.onerror = (e) => fail(new Error("MediaRecorder: " +
        describeVideoError(e?.error || e)));
      const stopped = new Promise((res) => { recorder.onstop = res; });
      const finish = async () => {
        if (settled || finishing) return; finishing = true;
        draw();
        /* Un attimo per far arrivare l'ultimo fotogramma/audio. */
        await new Promise((r) => setTimeout(r, 200));
        const wasRecording = recorder.state !== "inactive";
        try { if (wasRecording) recorder.stop(); } catch (_) {}
        if (wasRecording) await promiseWithTimeout(stopped, 5000,
          "arresto registrazione").catch(() => {});
        if (settled) return;
        const blob = new Blob(chunks,
          { type: (actualMime || "video/mp4").split(";")[0] });
        if (!blob.size) {
          return fail(new Error("registrazione di compressione vuota"));
        }
        settled = true;
        cleanup();
        resolve({ blob, mime: actualMime, silentOriginal });
      };
      video.onended = finish;
      video.onerror = () => fail(new Error("lettura video interrotta" +
        (video.error?.code ? " (codice " + video.error.code + ")" : "")));
      /* Riproduzione: con WebAudio il video va smutato (l'audio va solo
         nella registrazione, non si sente). Se il browser nega play()
         con audio, NON si ripiega sul muto: si abortisce e si carica
         l'originale con il suono. */
      video.muted = audioMode === "none";
      video.volume = 1;
      try { video.currentTime = 0; } catch (_) {}
      drawLoop();
      /* Registratore PRIMA di play(): se il video finiva o partiva
         subito, onended scattava a registratore fermo e il blocco
         restava appeso in attesa di un onstop mai arrivato. */
      try { recorder.start(1000); }
      catch (_) { recorder.start(); }
      try {
        await promiseWithTimeout(video.play(), 10000, "avvio riproduzione");
      } catch (playError) {
        if (preview?.cancelled) throw new Error("Caricamento annullato.");
        if (audioMode === "none") throw playError;
        const err = new Error("riproduzione con audio negata dal browser (" +
          describeVideoError(playError) + ")");
        err.audioPreservation = true;
        throw err;
      }
      if (preview?.cancelled) throw new Error("Caricamento annullato.");
      let lastTime = -1, lastAdvance = Date.now(), lastReport = 0;
      const startedAt = Date.now();
      let advanced = false;
      timer = setInterval(() => {
        if (settled || finishing) return;
        if (preview?.cancelled) return fail(new Error("Caricamento annullato."));
        const now = Date.now();
        /* Rete di sicurezza: se requestVideoFrameCallback non scatta
           (video invisibile su Safari) si disegna comunque. */
        if (now - lastDraw > 200) draw();
        if (document.hidden) {
          /* In background rAF/riproduzione si fermano: non è un blocco,
             non far scattare il timeout di stallo. */
          lastAdvance = now;
          return;
        }
        if (video.currentTime > lastTime + 0.05) {
          lastTime = video.currentTime; lastAdvance = now; advanced = true;
        } else if (!video.ended && !advanced && now - startedAt > 15000) {
          return fail(new Error(
            "riproduzione per compressione mai partita"));
        } else if (!video.ended && advanced && now - lastAdvance > 30000) {
          return fail(new Error("compressione video bloccata da 30 s"));
        }
        if (duration > 0 && video.currentTime >= duration - 0.05) {
          return finish();
        }
        if (now - lastReport >= 250) {
          lastReport = now;
          const extra = formatFileSize(originalSize) +
            (estimated ? " → circa " + formatFileSize(estimated) : "") +
            (silentOriginal ? " · sorgente senza audio" : " · audio conservato") +
            " · non chiudere la pagina";
          if (duration > 0) {
            report(Math.min(99, Math.round(video.currentTime / duration * 100)), extra);
          } else {
            preview?.setStatus("Compressione video… " +
              Math.round(video.currentTime) + " s · " + extra);
          }
        }
      }, 250);
    })().catch(fail);
  });
}
/* Anteprima immediata di ogni caricamento: appena scelto il file si vede
   la miniatura locale (foto o primo fotogramma video riproducibile),
   nome, dimensione e progresso. A fine caricamento resta visibile con
   "Caricato ✓" e l'indirizzo online; se fallisce resta visibile con
   l'errore e i pulsanti Riprova / Elimina. Non sparisce da sola. */
function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10 * 1024 ? 1 : 0) + " KB";
  return (n / (1024 * 1024)).toFixed(n < 10 * 1024 * 1024 ? 1 : 0) + " MB";
}
/* Progresso totale dei caricamenti in blocco: uploadFiles registra
   qui il suo lotto (totale/completati/falliti/%), la scheda mostra
   "X/Y completati" con barra. Un nuovo lotto azzera quelli finiti. */
const uploadBatches = new Map();
let uploadBatchSeq = 0;
function renderUploadBatchSummary() {
  const box = $("upload-progress");
  const wrap = box?.querySelector("[data-up-summary]");
  if (!wrap) return;
  if (!uploadBatches.size) { wrap.classList.add("hidden"); return; }
  let total = 0, finished = 0, failed = 0, pctSum = 0, running = false;
  for (const b of uploadBatches.values()) {
    total += b.total; finished += b.finished; failed += b.failed;
    pctSum += b.pct * b.total; running = running || b.running;
  }
  const pct = total ? Math.round(pctSum / total) : 0;
  wrap.classList.remove("hidden");
  wrap.querySelector("[data-up-summary-text]").textContent =
    "In blocco: " + finished + "/" + total + " completati · " + pct + "%" +
    (failed ? " · " + failed + " non riusciti" : "") +
    (running ? "" : " ✓");
  wrap.querySelector("[data-up-summary-bar]").style.width = pct + "%";
}
function uploadTray() {
  const box = $("upload-progress");
  if (!box) return null;
  if (!box.querySelector("[data-up-list]")) {
    box.innerHTML = `<div class="upload-tray-head"><strong>Caricamenti</strong>
      <button type="button" class="btn btn-sm btn-alt hidden" data-up-clear>Chiudi completati</button></div>
      <div class="upload-tray-summary hidden" data-up-summary>
        <span data-up-summary-text></span>
        <span class="progress-track"><span class="progress-bar" data-up-summary-bar style="width:0%"></span></span>
      </div>
      <div class="upload-tray-list" data-up-list></div>`;
  }
  const clear = box.querySelector("[data-up-clear]");
  if (clear && !clear.dataset.bound) {
    clear.dataset.bound = "1";
    clear.onclick = () => {
      box.querySelectorAll('.upload-card[data-state="done"]')
        .forEach((el) => el.querySelector("[data-up-close]")?.click());
    };
  }
  return box;
}
function refreshUploadTray() {
  const box = uploadTray(); if (!box) return;
  const cards = box.querySelectorAll(".upload-card");
  box.classList.toggle("hidden", !cards.length);
  const done = box.querySelectorAll('.upload-card[data-state="done"]').length;
  const active = box.querySelectorAll('.upload-card[data-state="uploading"]').length;
  const head = box.querySelector(".upload-tray-head strong");
  if (head) head.textContent = active
    ? "Caricamento in corso… (" + active + ")"
    : done ? "Caricamenti completati ✓" : "Caricamenti";
  box.classList.toggle("upload-active", active > 0);
  box.querySelector("[data-up-clear]")?.classList.toggle("hidden", !done);
  if (!cards.length) uploadBatches.clear();
  renderUploadBatchSummary();
}
function createUploadPreview(file, batchInfo) {
  const box = uploadTray();
  const isVideo = mediaKind(file) === "video";
  const isImage = mediaKind(file) === "image";
  /* Niente object URL/decoder per i video in attesa: su iPad due
     anteprime video + la ricodifica insieme saturano decoder e
     memoria e i metadati non arrivano mai ("non carica"). La
     miniatura video si carica solo a fine upload (indirizzo online);
     intanto icona + nome + progresso. Le foto restano immediate. */
  const localUrl = isImage ? URL.createObjectURL(file) : "";
  const card = document.createElement("div");
  card.className = "upload-card";
  card.dataset.state = "uploading";
  if (batchInfo) {
    card.dataset.batchId = String(batchInfo.batchId);
    card.dataset.batchIndex = String(batchInfo.index);
  }
  const batchTag = batchInfo && batchInfo.total > 1
    ? "File " + (batchInfo.index + 1) + " di " + batchInfo.total + " · " : "";
  card.innerHTML = `
    <span class="upload-thumb">${isVideo
      ? `<span class="upload-thumb-fallback">${icon("video")}</span>`
      : isImage
        ? `<img src="${localUrl}" alt="" />`
        : `<span class="upload-thumb-fallback">${icon("upload")}</span>`}</span>
    <span class="upload-card-main">
      <span class="upload-card-name" title="${escapeHtml(file.name || "file")}">${escapeHtml(file.name || "file")}</span>
      <span class="upload-card-meta" data-up-meta>${batchTag}${formatFileSize(file.size)} · ${isVideo ? "Video" : isImage ? "Foto" : "File"}</span>
      <span class="progress-track"><span class="progress-bar" data-up-bar style="width:0%"></span></span>
      <span class="upload-card-status" data-up-status>${batchInfo ? (isVideo && batchInfo.total > 1 ? "In attesa di partire…" : "In attesa di partire…") : "Preparazione…"}</span>
      <span class="upload-card-actions">
        <button type="button" class="btn btn-sm btn-yellow hidden" data-up-retry>${icon("refresh")}<span>Riprova</span></button>
        <button type="button" class="btn btn-sm btn-alt" data-up-cancel>${icon("x")}<span>Annulla</span></button>
        <button type="button" class="btn btn-sm btn-alt hidden" data-up-close>${icon("check")}<span>Chiudi</span></button>
      </span>
    </span>`;
  const bar = card.querySelector("[data-up-bar]");
  const meta = card.querySelector("[data-up-meta]");
  const status = card.querySelector("[data-up-status]");
  const retryBtn = card.querySelector("[data-up-retry]");
  const cancelBtn = card.querySelector("[data-up-cancel]");
  const closeBtn = card.querySelector("[data-up-close]");
  let choiceResolve = null;
  let startedAt = Date.now();
  let baseStatus = batchInfo
    ? (isVideo && batchInfo.total > 1
        ? "In attesa di partire…"
        : "In attesa di partire…")
    : "Preparazione…";
  let elapsedTimer = null;
  const startElapsed = () => {
    if (elapsedTimer) return;
    elapsedTimer = setInterval(() => {
      if (card.dataset.state !== "uploading" || !card.isConnected) return;
      const secs = Math.round((Date.now() - startedAt) / 1000);
      if (secs >= 3) status.textContent = baseStatus + " · " + secs + " s";
    }, 1000);
  };
  const stopElapsed = () => { clearInterval(elapsedTimer); elapsedTimer = null; };
  startElapsed();
  const cancelListeners = [];
  const preview = {
    card,
    cancelled: false,
    started: false,
    xhr: null,
    /* Chi aspetta (coda compressione, metadati, invio) si sveglia
       subito all'annullamento, senza polling né attese. */
    onCancel(fn) {
      if (preview.cancelled) { try { fn(); } catch (_) {} return () => {}; }
      cancelListeners.push(fn);
      return () => {
        const i = cancelListeners.indexOf(fn);
        if (i >= 0) cancelListeners.splice(i, 1);
      };
    },
    requestCancel() {
      if (preview.cancelled) return;
      preview.cancelled = true;
      stopElapsed();
      card.dataset.state = "cancelled";
      bar.classList.remove("progress-indeterminate");
      status.textContent = "Annullato";
      retryBtn.classList.add("hidden");
      cancelBtn.classList.add("hidden");
      closeBtn.classList.add("hidden");
      try { preview.xhr?.abort(); } catch (_) {}
      for (const fn of cancelListeners.splice(0)) {
        try { fn(); } catch (_) {}
      }
      /* Mai partito (in coda nelle corsie): la scheda sparisce
         subito; la corsia, quando arriva, lo salta. Se è in corso
         ci pensa uploadMedia a rimuoverla appena si ferma. */
      if (!preview.started) preview.remove();
      refreshUploadTray();
    },
    setMeta(text) { if (meta && text) meta.textContent = batchTag + text; },
    setStatus(text) {
      if (preview.cancelled) return;
      card.dataset.state = "uploading";
      baseStatus = text;
      status.textContent = text;
      bar.classList.add("progress-indeterminate");
      retryBtn.classList.add("hidden");
      closeBtn.classList.add("hidden");
      cancelBtn.classList.remove("hidden");
      refreshUploadTray();
    },
    setProgress(pct, label, extra) {
      if (preview.cancelled) return;
      const p = Math.max(0, Math.min(100, Math.round(pct || 0)));
      card.dataset.state = "uploading";
      bar.classList.remove("progress-indeterminate");
      bar.style.width = p + "%";
      baseStatus = (label ? label + " · " : "Caricamento… ") + p + "%" +
        (extra ? " · " + extra : "");
      status.textContent = baseStatus;
      retryBtn.classList.add("hidden");
      closeBtn.classList.add("hidden");
      cancelBtn.classList.remove("hidden");
      refreshUploadTray();
    },
    setDone(media) {
      if (preview.cancelled) return;
      stopElapsed();
      card.dataset.state = "done";
      bar.classList.remove("progress-indeterminate");
      bar.style.width = "100%";
      status.innerHTML = `<strong class="upload-ok">Caricato ✓</strong>`;
      retryBtn.classList.add("hidden");
      cancelBtn.classList.add("hidden");
      closeBtn.innerHTML = icon("check") + "<span>Chiudi</span>";
      closeBtn.classList.remove("hidden");
      /* Dalla anteprima locale all'indirizzo online definitivo.
         Per i video la miniatura nasce solo ora (un decoder alla
         volta, a upload finito). */
      const thumbBox = card.querySelector(".upload-thumb");
      if (thumbBox && media?.src && media.tipo === "video") {
        thumbBox.innerHTML = `<video src="${escapeHtml(media.src)}" controls preload="metadata" muted playsinline></video>`;
      } else {
        const thumb = card.querySelector(".upload-thumb img");
        if (thumb && media?.src) thumb.src = media.src;
      }
      if (localUrl) setTimeout(() => URL.revokeObjectURL(localUrl), 4000);
      refreshUploadTray();
    },
    setError(err) {
      if (preview.cancelled) return;
      stopElapsed();
      card.dataset.state = "error";
      bar.classList.remove("progress-indeterminate");
      status.innerHTML = `<strong class="upload-err">Non caricato:</strong> ${escapeHtml(err?.message || err || "errore sconosciuto")}`;
      retryBtn.classList.remove("hidden");
      cancelBtn.classList.add("hidden");
      closeBtn.classList.remove("hidden");
      closeBtn.innerHTML = icon("trash") + "<span>Elimina</span>";
      refreshUploadTray();
    },
    restartTimer() { startedAt = Date.now(); startElapsed(); },
    waitChoice() {
      return new Promise((resolve) => { choiceResolve = resolve; });
    },
    remove() {
      stopElapsed();
      if (localUrl) URL.revokeObjectURL(localUrl);
      card.remove();
      refreshUploadTray();
    }
  };
  retryBtn.onclick = () => {
    preview.cancelled = false;
    choiceResolve?.("retry"); choiceResolve = null;
  };
  closeBtn.onclick = () => {
    if (choiceResolve) { choiceResolve("delete"); choiceResolve = null; }
    else preview.remove();
  };
  cancelBtn.onclick = () => preview.requestCancel();
  box?.querySelector("[data-up-list]")?.appendChild(card);
  card.scrollIntoView({ block: "nearest" });
  refreshUploadTray();
  return preview;
}
/* Token di sessione in cache e deduplicato: file in parallelo
   condividono UNA getSession(), poi il token si riusa fino a un
   minuto dalla scadenza vera (niente richieste di sessione a ogni
   file, niente attese tra un file e l'altro). */
let cachedToken = { value: "", until: 0 };
let tokenInFlight = null;
async function authToken() {
  if (cachedToken.value && Date.now() < cachedToken.until) return cachedToken.value;
  if (tokenInFlight) return tokenInFlight;
  tokenInFlight = (async () => {
    const { data } = await state.sb.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("Sessione scaduta: accedi di nuovo.");
    const exp = (data.session.expires_at || 0) * 1000;
    cachedToken = { value: token,
      until: exp > Date.now() + 120000 ? exp - 60000 : Date.now() + 5 * 60000 };
    return token;
  })().finally(() => { tokenInFlight = null; });
  return tokenInFlight;
}
function invalidateAuthToken() { cachedToken = { value: "", until: 0 }; }
/* Scalda token + connessione verso lo Storage mentre l'utente
   sceglie/trascina i file: al primo byte non si paga handshake
   TLS/HTTP2 né attesa di sessione. Throttle 30 s. */
let uploadWarmedAt = 0;
function warmUploadConnection() {
  authToken().catch(() => {});
  const now = Date.now();
  if (now - uploadWarmedAt < 30000) return;
  uploadWarmedAt = now;
  try {
    const ref = new URL(SUPABASE_URL).hostname.split(".")[0];
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = "https://" + ref + ".storage.supabase.co";
    link.crossOrigin = "anonymous";
    document.head.appendChild(link);
    setTimeout(() => link.remove(), 10000);
  } catch (_) {}
}
document.addEventListener("dragenter", warmUploadConnection, { passive: true });
/* Velocità + tempo stimato dai byte reali inviati: finestra scorrevole
   degli ultimi ~5 s (la velocità in salita oscilla molto, la media da
   inizio file darebbe un ETA sbagliato). Mostra anche inviati/totale. */
function formatEta(secs) {
  secs = Math.max(1, Math.round(secs));
  if (secs < 60) return "circa " + secs + " s";
  const m = Math.floor(secs / 60), s = secs % 60;
  return "circa " + m + " min" + (s ? " " + s + " s" : "");
}
function speedTracker(onProgress, total) {
  let samples = []; /* {t, loaded} */
  return (loaded) => {
    const now = Date.now();
    loaded = Math.max(0, Math.min(loaded, total || loaded));
    if (samples.length && loaded < samples[samples.length - 1].loaded) {
      samples = []; /* ripresa da un offset minore: ricomincia la stima */
    }
    if (!samples.length || now - samples[samples.length - 1].t >= 250 ||
        loaded >= total) {
      samples.push({ t: now, loaded });
    }
    while (samples.length > 2 && now - samples[1].t > 5000) samples.shift();
    let extra = formatFileSize(loaded) + " / " + formatFileSize(total);
    const first = samples[0];
    const secs = (now - first.t) / 1000;
    if (secs > 0.8 && loaded > first.loaded && loaded < total) {
      const bps = (loaded - first.loaded) / secs;
      extra += " · " + formatFileSize(bps) + "/s · mancano " +
        formatEta((total - loaded) / bps);
    }
    onProgress?.(total ? Math.round(loaded / total * 100) : 0, "Caricamento", extra);
  };
}
const STORAGE_CACHE = "public, max-age=31536000, immutable";
function xhrSend(method, url, headers, body, preview, onBytes) {
  return new Promise((resolve, reject) => {
    if (preview?.cancelled) {
      return reject(new Error("Caricamento annullato."));
    }
    const xhr = new XMLHttpRequest();
    if (preview) preview.xhr = xhr;
    xhr.open(method, url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    if (onBytes) xhr.upload.onprogress = (e) => { if (e.lengthComputable) onBytes(e.loaded); };
    xhr.onload = () => resolve(xhr);
    xhr.onerror = () => reject(new Error("errore di rete"));
    xhr.onabort = () => reject(new Error("Caricamento annullato."));
    xhr.send(body);
  });
}
async function uploadRest(processed, path, token, preview, onProgress) {
  const url = SUPABASE_URL + "/storage/v1/object/media/" +
    path.split("/").map(encodeURIComponent).join("/");
  const track = speedTracker(onProgress, processed.size);
  const xhr = await xhrSend("POST", url, {
    Authorization: "Bearer " + token,
    apikey: SUPABASE_PUBLISHABLE_KEY,
    "x-upsert": "true",
    "Content-Type": mediaMime(processed),
    /* Nome file unico (timestamp+casuale): cache lunga = meno traffico/quota. */
    "Cache-Control": STORAGE_CACHE
  }, processed, preview, track);
  if (xhr.status < 200 || xhr.status >= 300) {
    const err = new Error("Upload fallito (" + xhr.status + "): " + xhr.responseText.slice(0, 160));
    err.status = xhr.status;
    throw err;
  }
}
/* Upload resumable TUS per file grandi (>6 MB, quasi sempre video):
   pezzi da 6 MB (misura fissa imposta da Supabase: chunk più grandi
   o paralleli sullo stesso file non sono supportati, la
   concatenazione TUS non è offerta) inviati in sequenza con offset
   confermato a ogni pezzo. Se la rete cade si riprende dall'ultimo
   byte confermato; l'indirizzo di ripresa resta in memoria per
   quel file, così anche Riprova dopo un errore continua da dove
   si era arrivati invece di ricominciare da zero (su una linea
   lenta è il risparmio più grande). File diversi vanno in
   parallelo (uploadFiles). Nessun chunking supera la banda in
   salita: rende solo l'attesa senza sprechi né riavvii. */
const TUS_CHUNK = 6 * 1024 * 1024;
const tusResumeCache = new WeakMap(); /* file -> { path, location } */
const uploadPathCache = new WeakMap(); /* file -> path (stesso oggetto al Riprova) */
function tusMetadata(obj) {
  return Object.entries(obj).map(([k, v]) => {
    const bytes = new TextEncoder().encode(String(v));
    let bin = ""; bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return k + " " + btoa(bin);
  }).join(",");
}
async function uploadTus(processed, path, token, preview, onProgress, file) {
  const ref = new URL(SUPABASE_URL).hostname.split(".")[0];
  const endpoint = "https://" + ref + ".storage.supabase.co/storage/v1/upload/resumable";
  const headers = {
    Authorization: "Bearer " + token,
    apikey: SUPABASE_PUBLISHABLE_KEY,
    "x-upsert": "true",
    "Tus-Resumable": "1.0.0"
  };
  const track = speedTracker(onProgress, processed.size);
  let location = "", offset = 0, failures = 0;
  /* Ripresa da un tentativo precedente dello stesso file (Riprova):
     chiedi al server l'offset confermato e continua da lì. */
  const saved = file ? tusResumeCache.get(file) : null;
  if (saved && saved.path === path && saved.location) {
    location = saved.location;
    try {
      const head = await xhrSend("HEAD", location, headers, null, preview, null);
      if (head.status === 404 || head.status === 410) { location = ""; offset = 0; }
      else {
        const confirmed = parseInt(head.getResponseHeader("Upload-Offset"), 10);
        if (Number.isFinite(confirmed)) offset = Math.min(confirmed, processed.size);
      }
    } catch (_) { /* rete incerta: il loop sotto riprova/riprende */ }
    if (offset > 0) track(offset);
  }
  if (!location) {
    const create = await xhrSend("POST", endpoint, {
      ...headers,
      "Upload-Length": String(processed.size),
      "Upload-Metadata": tusMetadata({
        bucketName: "media", objectName: path,
        contentType: mediaMime(processed),
        cacheControl: "31536000"
      })
    }, null, preview, null);
    if (create.status < 200 || create.status >= 300) {
      const err = new Error("Upload fallito (" + create.status + "): " + create.responseText.slice(0, 160));
      err.status = create.status;
      throw err;
    }
    location = create.getResponseHeader("Location");
    if (!location) throw new Error("Upload fallito: risposta senza indirizzo di ripresa.");
    if (location.startsWith("/")) location = new URL(endpoint).origin + location;
    if (file) tusResumeCache.set(file, { path, location });
  }
  while (offset < processed.size) {
    if (preview?.cancelled) {
      if (file) tusResumeCache.delete(file);
      xhrSend("DELETE", location, headers, null, null, null).catch(() => {});
      throw new Error("Caricamento annullato.");
    }
    const chunk = processed.slice(offset, Math.min(offset + TUS_CHUNK, processed.size));
    try {
      const res = await xhrSend("PATCH", location, {
        ...headers,
        "Content-Type": "application/offset+octet-stream",
        "Upload-Offset": String(offset)
      }, chunk, preview, (loaded) => track(offset + loaded));
      if (res.status === 409) throw new Error("offset");
      if (res.status < 200 || res.status >= 300) {
        const err = new Error("Upload fallito (" + res.status + "): " + res.responseText.slice(0, 160));
        err.status = res.status;
        throw err;
      }
      const confirmed = parseInt(res.getResponseHeader("Upload-Offset"), 10);
      offset = Number.isFinite(confirmed) ? confirmed : offset + chunk.size;
      failures = 0;
      track(offset);
    } catch (e) {
      if (preview?.cancelled || e.message === "Caricamento annullato.") throw e;
      if (++failures > 5) throw e;
      /* Chiedi al server quanti byte ha davvero e riprendi da lì. */
      await new Promise((r) => setTimeout(r, failures * 1500));
      if (preview?.cancelled) throw new Error("Caricamento annullato.");
      try {
        const head = await xhrSend("HEAD", location, headers, null, preview, null);
        const confirmed = parseInt(head.getResponseHeader("Upload-Offset"), 10);
        if (Number.isFinite(confirmed)) { offset = confirmed; track(offset); }
      } catch (_) { /* riprova il pezzo */ }
    }
  }
  if (file) tusResumeCache.delete(file);
  track(processed.size);
}
async function uploadMediaOnce(file, onProgress, preview) {
  if (!file) throw new Error("Nessun file selezionato");
  const kind = mediaKind(file);
  const isVideo = kind === "video";
  if (!kind) {
    throw new Error("Formato non supportato (" + (file.name || "file") +
      (file.type ? ", " + file.type : ", tipo non dichiarato") +
      "): usa immagini o video.");
  }
  if (isVideo && file.size > VIDEO_MAX_SOURCE_BYTES) {
    throw new Error("Video oltre 200 MB: riducilo prima di caricarlo.");
  }
  /* QUALITÀ INTATTA: fino a 50 MB parte l'originale, byte per byte,
     senza analisi né ricodifica (niente attesa di compressione in
     tempo reale). Solo oltre 50 MB — tetto gratuito Supabase, oltre
     il quale il server rifiuta il file — si ricodifica per
     rientrare nel limite, e la scheda lo dichiara. */
  let processed = file, fitNote = "";
  if (preview) preview.twoPhase = false;
  if (file.size > MAX_UPLOAD_BYTES && isVideo) {
    if (preview) preview.twoPhase = true;
    preview?.setStatus("Video oltre 50 MB (limite gratuito) · " +
      "Fase 1 di 2 · Compressione per rientrare nel limite…");
    const prepared = await prepareVideo(file, preview, onProgress);
    processed = prepared.file; fitNote = prepared.note || "";
    preview?.setMeta(fitNote);
  } else if (file.size > MAX_UPLOAD_BYTES) {
    if (preview) preview.twoPhase = true;
    preview?.setStatus("Foto oltre 50 MB (limite gratuito) · " +
      "compressione per rientrare nel limite…");
    onProgress?.(2, "Compressione");
    const prepared = await prepareImage(file);
    processed = prepared.file; fitNote = prepared.note || "";
    preview?.setMeta(fitNote);
  } else {
    preview?.setMeta((isVideo ? "Video " : "Foto ") +
      formatFileSize(file.size) + " · originale, qualità intatta" +
      (file.size > 15 * 1024 * 1024
        ? " · file grande: consigliato sotto 15 MB per il piano gratuito"
        : "") +
      (file.size > TUS_CHUNK ? " · ripresa automatica se cade la rete" : ""));
  }
  if (preview?.cancelled) throw new Error("Caricamento annullato.");
  if (processed.size > MAX_UPLOAD_BYTES) {
    throw new Error((isVideo
      ? "Video ancora oltre 50 MB: è il limite gratuito per file; " +
        "accorcialo o comprimilo prima di caricarlo."
      : "File oltre il limite gratuito di 50 MB.") +
      (fitNote ? " (" + fitNote + ")" : ""));
  }
  let token = await authToken();
  if (preview?.cancelled) throw new Error("Caricamento annullato.");
  /* Stesso path al Riprova: l'upload resumable può riprendere
     dall'offset confermato invece di ripartire da zero. */
  let path = uploadPathCache.get(file);
  if (!path) {
    const safeName = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "-" +
      processed.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    path = state.user.id + "/" + safeName;
    uploadPathCache.set(file, path);
  }
  /* Invio subito visibile con la dimensione, anche prima del
     primo byte (creazione TUS / handshake). */
  onProgress?.(0, "Caricamento", "0 B / " + formatFileSize(processed.size));
  const send = (tok) => processed.size > TUS_CHUNK
    ? uploadTus(processed, path, tok, preview, onProgress, file)
    : uploadRest(processed, path, tok, preview, onProgress);
  try {
    await send(token);
  } catch (e) {
    /* Token scaduto a metà: rinnova una volta e riprova (TUS
       riprende dall'offset, REST riparte: stesso path, upsert). */
    if (e?.status !== 401 || preview?.cancelled) throw e;
    invalidateAuthToken();
    token = await authToken();
    await send(token);
  }
  const media = { tipo: isVideo ? "video" : "image", nome: file.name,
           src: SUPABASE_URL + "/storage/v1/object/public/media/" + path };
  /* Anteprima leggera in più (foto): se fallisce, resta l'originale
     e l'upload è comunque riuscito. Mai bloccante, mai al posto
     dell'originale: la qualità piena resta in src. */
  if (!isVideo && !preview?.cancelled) {
    try {
      const thumbFile = await makeThumbFile(processed);
      if (thumbFile && !preview?.cancelled) {
        const thumbPath = path.replace(/\.[^/.]+$/, "") + "-thumb" +
          (thumbFile.type === "image/webp" ? ".webp" : ".jpg");
        await uploadRest(thumbFile, thumbPath, token, null, null);
        media.thumb = SUPABASE_URL + "/storage/v1/object/public/media/" + thumbPath;
      }
    } catch (_) { /* niente anteprima: si mostra l'originale */ }
  }
  return media;
}
async function uploadMedia(file, onProgress, existingPreview, opts) {
  const unsupported = unsupportedUploadReason(file);
  if (unsupported) {
    const preview0 = existingPreview || createUploadPreview(file);
    preview0.setError(new Error(unsupported));
    toast(unsupported);
    throw new Error(unsupported);
  }
  const preview = existingPreview || createUploadPreview(file);
  preview.started = true;
  /* Annullato mentre era in coda nelle corsie: salta subito,
     senza partire (prima il flag veniva azzerato e l'annullamento
     in attesa non funzionava mai). */
  if (preview.cancelled) {
    preview.remove();
    throw new Error("Caricamento annullato.");
  }
  const isVideoFile = mediaKind(file) === "video";
  if (isVideoFile && !opts?.batch) {
    toast("Caricamento video iniziato: segui la scheda Caricamenti.");
  }
  /* Scalda token/connessione: all'invio non si aspetta la sessione. */
  warmUploadConnection();
  for (;;) {
    preview.restartTimer?.();
    preview.setProgress(0, "Preparazione");
    let unsubCancel = null;
    try {
      /* Gara con l'annullamento: in qualunque fase (coda,
         compressione, attesa rete/backoff, invio) la scheda si
         chiude e la corsia si libera subito; sotto, XHR abortito
         e controlli cancelled fermano il lavoro vero. */
      const media = await Promise.race([
        uploadMediaOnce(file, (pct, label, extra) => {
          const phase = label === "Compressione video"
            ? "Fase 1 di 2 · Compressione video"
            : label === "Caricamento" && isVideoFile
              ? (preview.twoPhase
                  ? "Fase 2 di 2 · Caricamento video"
                  : "Caricamento video · originale")
              : label;
          preview.setProgress(pct, phase, extra);
          onProgress?.(pct, phase || file.name, extra);
        }, preview),
        new Promise((_, reject) => {
          unsubCancel = preview.onCancel(() =>
            reject(new Error("Caricamento annullato.")));
        })
      ]);
      unsubCancel?.();
      preview.setDone(media);
      if (isVideoFile && !opts?.batch) toast("Video caricato ✓");
      onProgress?.(100, file.name);
      return media;
    } catch (e) {
      unsubCancel?.();
      if (preview.cancelled) { preview.remove(); throw e; }
      /* L'anteprima resta: l'utente riprova o elimina. In blocco, chi
         aspetta la scelta libera il posto: gli altri file partono
         comunque (opts.onErrorWait), questo resta in attesa. */
      preview.setError(e);
      toast((isVideoFile ? "Video non caricato: " : "Caricamento fallito: ") +
        (e?.message || e) + " — usa Riprova nella scheda.");
      opts?.onErrorWait?.();
      const choice = await preview.waitChoice();
      if (choice === "retry") continue;
      preview.remove();
      throw e;
    }
  }
}
/* Wildcard, non elenchi di mime precisi: su iPad Safari un accept
   dettagliato (mp4/quicktime/...) può far aprire File in selezione
   singola o nascondere i video di Foto; image/*,video/* + multiple
   è la combinazione che permette davvero di scegliere più video. */
const ACCEPT_MEDIA = {
  image: "image/*",
  video: "video/*",
  all: "image/*,video/*"
};
function openFilePicker(input, onFiles) {
  /* Input nel DOM (invisibile): fuori dal documento, su iOS a volte
     onchange non scatta o files arriva vuoto dopo la scelta multipla. */
  input.style.display = "none";
  document.body.appendChild(input);
  let done = false;
  const finish = (files) => {
    if (done) return; done = true;
    input.remove();
    onFiles(files);
  };
  input.onchange = () => finish([...(input.files || [])]);
  input.oncancel = () => finish([]);
  /* Rete di sicurezza se l'utente chiude il selettore senza eventi. */
  window.addEventListener("focus", () => {
    setTimeout(() => { if (!done && !(input.files || []).length) finish([]); }, 800);
  }, { once: true });
  input.click();
}
/* Un solo file: solo per la copertina, che è una foto sola.
   Tutti gli altri ingressi usano pickMultipleAndUpload. */
function pickAndUpload(onProgress, kind) {
  warmUploadConnection();
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ACCEPT_MEDIA[kind] || ACCEPT_MEDIA.all;
    openFilePicker(input, async (files) => {
      const f = files[0];
      if (!f) return resolve(null);
      try { resolve(await uploadMedia(f, onProgress)); }
      catch (e) { reject(e); }
    });
  });
}
/* Scegli più foto/video insieme, misti (fasi, carosello, editor). */
function pickMultipleAndUpload(onProgress, kind) {
  warmUploadConnection();
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file"; input.multiple = true;
    input.accept = ACCEPT_MEDIA[kind] || ACCEPT_MEDIA.all;
    openFilePicker(input, async (files) => {
      if (!files.length) return resolve([]);
      /* Quanti file ha davvero restituito il selettore: se su iPad
         ne arriva uno solo si vede subito, non sembra un blocco. */
      toast(files.length === 1
        ? "1 file selezionato: caricamento iniziato."
        : files.length + " file selezionati: caricamento in blocco iniziato.");
      try { resolve(await uploadFiles(files, onProgress)); }
      catch (e) { reject(e); }
    });
  });
}
/* Caricamento in blocco, foto e video misti:
   - anteprime di TUTTI i file subito, ognuna con il suo progresso;
   - foto in parallelo (max 3), video su 2 corsie anche su iPad:
     senza ricodifica non c'è decoder da saturare, è solo rete;
     la compressione-ripiego (>50 MB) resta in coda uno alla volta
     e le foto non aspettano dietro ai video;
   - progresso totale "completati n/totale" nella scheda e nel
     callback (barra dell'editor tutorial);
   - un file fallito aspetta Riprova/Elimina nella sua scheda senza
     bloccare gli altri: il suo posto si libera subito;
   - ordine dei risultati = ordine di scelta, anche se finiscono
     in ordine diverso. I riusciti si restituiscono comunque. */
async function uploadFiles(files, onProgress) {
  const list = [...files];
  if (!list.length) throw new Error("Nessuna immagine o video nei file rilasciati.");
  /* Un nuovo lotto sostituisce il riepilogo dei lotti già finiti. */
  for (const [id, b] of uploadBatches) if (!b.running) uploadBatches.delete(id);
  const batchId = ++uploadBatchSeq;
  const batch = { total: list.length, finished: 0, failed: 0, pct: 0, running: true };
  uploadBatches.set(batchId, batch);
  const previews = list.map((f, i) =>
    createUploadPreview(f, { batchId, index: i, total: list.length }));
  const pcts = list.map(() => 0); /* % effettiva: compressione+invio */
  const extras = list.map(() => ""), labels = list.map(() => "");
  const states = list.map(() => "attesa"); /* attesa|corso|errore|fatto|fallito|annullato */
  const report = () => {
    batch.finished = states.filter((x) => x === "fatto" || x === "fallito" || x === "annullato").length;
    batch.failed = states.filter((x) => x === "fallito").length;
    batch.pct = Math.round(pcts.reduce((a, b) => a + b, 0) / list.length);
    renderUploadBatchSummary();
    if (list.length === 1) {
      onProgress?.(batch.pct, labels[0] || "Caricamento", extras[0]);
      return;
    }
    const active = states.findIndex((x) => x === "corso");
    onProgress?.(batch.pct,
      "Caricamento in blocco · " + batch.finished + "/" + list.length + " completati",
      (active >= 0 ? extras[active] : "") +
        (states.includes("errore") ? " · un file aspetta Riprova/Elimina" : ""));
  };
  /* % di fase -> % del file. Originale diretto: la % è già quella
     dell'invio. Solo il ripiego >50 MB ha due fasi (compressione
     0-50, invio 50-100; foto 0-10 / 10-100), così il totale non
     torna indietro quando parte la fase 2. */
  /* Annullamento in attesa: riepilogo aggiornato subito, anche se
     la corsia non è ancora arrivata a quel file. */
  previews.forEach((pv, i) => pv.onCancel(() => {
    if (states[i] === "attesa") {
      states[i] = "annullato"; pcts[i] = 100; report();
    }
  }));
  const effectivePct = (file, pct, label, preview) => {
    const p = Math.max(0, Math.min(100, pct || 0));
    if (!preview?.twoPhase) return p;
    if (mediaKind(file) === "video") {
      return label && label.includes("Fase 1") ? p / 2 : 50 + p / 2;
    }
    return label === "Compressione" ? p / 10 : 10 + p * 0.9;
  };
  const out = new Array(list.length);
  const errors = [];
  const itemPromises = [];
  const startItem = (i) => {
    /* Annullato mentre aspettava in corsia: salta e libera subito
       il posto, gli altri file non restano bloccati dietro. */
    if (previews[i].cancelled) {
      states[i] = "annullato"; pcts[i] = 100; report();
      const skipped = Promise.resolve();
      itemPromises.push(skipped);
      return skipped;
    }
    states[i] = "corso"; report();
    let release;
    const gate = new Promise((r) => { release = r; });
    const promise = uploadMedia(list[i], (pct, label, extra) => {
      if (states[i] === "errore") states[i] = "corso"; /* Riprova premuto */
      pcts[i] = pct >= 100 && label === list[i].name ? 100
        : effectivePct(list[i], pct, label, previews[i]);
      extras[i] = extra || ""; labels[i] = label || ""; report();
    }, previews[i], {
      batch: list.length > 1,
      onErrorWait: () => { states[i] = "errore"; report(); release(); }
    }).then((media) => {
      out[i] = media; states[i] = "fatto"; pcts[i] = 100; report();
    }, (e) => {
      if (previews[i].cancelled) {
        states[i] = "annullato"; /* non è un errore, niente toast rosso */
      } else {
        errors.push(e); states[i] = "fallito";
      }
      pcts[i] = 100; report();
    });
    itemPromises.push(promise);
    /* Il posto si libera a fine file OPPURE quando il file fallito
       aspetta la scelta dell'utente: gli altri non si fermano. */
    return Promise.race([gate, promise]);
  };
  const lane = async (indexes, concurrency) => {
    let next = 0;
    const worker = async () => {
      while (next < indexes.length) await startItem(indexes[next++]);
    };
    await Promise.all(Array.from(
      { length: Math.min(concurrency, indexes.length) }, worker));
  };
  const imageIdx = [], videoIdx = [];
  list.forEach((f, i) =>
    (mediaKind(f) === "video" ? videoIdx : imageIdx).push(i));
  if (list.length > 1) {
    toast("Caricamento in blocco iniziato: " + list.length +
      " file, segui la scheda Caricamenti.");
  }
  report();
  /* Corsie separate: le foto non restano dietro ai video in coda.
     Video: 2 corsie ovunque, iPad incluso — l'originale diretto
     non decodifica nulla, due invii in parallelo riempiono meglio
     la banda ed evitano tempi morti tra un file e l'altro (la
     banda totale resta quella della linea: non si supera).
     Le anteprime in attesa non creano decoder, come prima. */
  const videoLanes = 2;
  await Promise.all([lane(imageIdx, 3), lane(videoIdx, videoLanes)]);
  await Promise.all(itemPromises); /* include eventuali Riprova */
  batch.running = false;
  report();
  const done = out.filter(Boolean);
  if (list.length > 1) {
    toast(done.length + "/" + list.length + " file caricati" +
      (errors.length ? " · " + errors.length + " non riusciti" : " ✓"));
  }
  if (!done.length && errors.length) throw errors[0];
  return done;
}
function mediaFilesFrom(dataTransfer) {
  if (!dataTransfer) return [];
  const files = [...(dataTransfer.files || [])];
  if (files.length) return files.filter((f) => mediaKind(f));
  return [...(dataTransfer.items || [])]
    .filter((it) => it.kind === "file" &&
      (it.type.startsWith("image/") || it.type.startsWith("video/")))
    .map((it) => it.getAsFile()).filter((f) => f && mediaKind(f));
}
function showUploadProgress() { refreshUploadTray(); }
function hideUploadProgress() { refreshUploadTray(); }
/* Zona di rilascio file su un elemento (copertina, fase tutorial…). */
function makeDropZone(el, onFiles) {
  if (!el) return;
  el.classList.add("dropzone");
  el.addEventListener("dragover", (e) => {
    if (![...(e.dataTransfer?.types || [])].includes("Files")) return;
    e.preventDefault(); e.stopPropagation();
    el.classList.add("drop-active");
  });
  el.addEventListener("dragleave", () => el.classList.remove("drop-active"));
  el.addEventListener("drop", (e) => {
    el.classList.remove("drop-active");
    const files = mediaFilesFrom(e.dataTransfer);
    if (!files.length) return;
    e.preventDefault(); e.stopPropagation();
    onFiles(files);
  });
}
/* ================= Editor tutorial ================= */
let draftTutorial = null;
function localDraftKey(id) {
  return "sl-local-draft-" + (state.user?.id || "anon") + "-" + (id || "nuovo");
}
function openTutorialEditor(id, restoredContent) {
  if (!requireApproved("creare tutorial")) return;
  const existing = id ? state.tutorials.find((t) => t.id === id) : null;
  if (existing && !canEditTutorial(existing)) {
    toast("Non hai i permessi per modificare questa opera."); return;
  }
  const base = restoredContent ? clone(restoredContent)
    : existing ? clone(existing.bozza || existing.pubblico || {}) : {};
  const baseSteps = contentSteps(base);
  draftTutorial = {
    id: existing?.id || null,
    stato: existing?.stato || "bozza",
    hasPublic: Boolean(existing?.pubblico),
    content: {
      titolo: base.titolo || "", descrizione: base.descrizione || "",
      categoria: base.categoria || "gesso", firma: base.firma || "completo",
      /* Una sola foto: un eventuale vecchio video resta come sorgente
         per scegliere un fotogramma, non viene mostrato come copertina. */
      copertina: normalizeMedia(base.copertina || base.cover || base.immagine || base.image),
      nota_esposizione: base.nota_esposizione || "",
      difficolta: base.difficolta || "",
      tempo_minuti: base.tempo_minuti || "",
      materiali: asList(base.materiali),
      tecniche: asList(base.tecniche),
      sicurezza: base.sicurezza || "",
      classe: base.classe || state.profile?.classe || "",
      anno_scolastico: base.anno_scolastico || base.anno || currentSchoolYear(),
      passi: (baseSteps.length ? baseSteps : [{ testo: "", media: [] }])
        .map((s) => ({ testo: s.testo || "", media: normalizeMediaList(s.media) }))
    }
  };
  const { body, card } = openModal(existing ? "Modifica opera / tutorial" : "Nuova opera / tutorial", "");
  const c = draftTutorial.content;
  body.innerHTML = `
    ${draftTutorial.hasPublic ? `<div class="warn">La versione pubblicata resta online finché la modifica non viene approvata.</div>` : ""}
    <div data-local-draft></div>
    <div class="grid2">
      <label class="field"><span>Titolo *</span><input type="text" data-titolo value="${escapeHtml(c.titolo)}" placeholder="Titolo dell'opera" /></label>
      <label class="field"><span>Categoria</span><select data-categoria>
        ${Object.entries(CATEGORIES).map(([k, v]) =>
          `<option value="${k}" ${c.categoria === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
      </select></label>
    </div>
    <label class="field"><span>Descrizione</span>
      <textarea data-descrizione rows="2" placeholder="In breve: cosa hai fatto?">${escapeHtml(c.descrizione)}</textarea></label>
    <div>
      <div class="row between"><strong class="mono small">COPERTINA · 1 FOTO</strong></div>
      <div class="cover-preview upload-zone" data-cover-preview title="Tocca per caricare una foto, oppure trascinala qui"></div>
      <div class="row cover-actions">
        <button type="button" class="btn btn-sm btn-yellow" data-cover-image>${icon("upload")}<span>Nuova foto</span></button>
        <button type="button" class="btn btn-sm btn-alt" data-cover-pick="image" aria-expanded="false">${icon("gallery")}<span>Dalle foto</span></button>
        <button type="button" class="btn btn-sm btn-alt" data-cover-pick="video" aria-expanded="false">${icon("video")}<span>Da video</span></button>
      </div>
      <div class="cover-picker hidden" data-cover-picker></div>
    </div>
    <div class="progress-wrap hidden" data-progress-wrap>
      <div class="row between mono small"><span data-upload-label>Caricamento…</span>
      <span data-upload-pct>0%</span></div>
      <div class="progress-track"><div class="progress-bar" data-upload-bar></div></div>
    </div>
    <div class="row between"><strong class="mono small">FASI</strong>
      <button type="button" class="btn btn-sm btn-yellow" data-add-step>${icon("plus")}<span>Fase</span></button></div>
    <div data-steps style="display:flex;flex-direction:column;gap:.7rem"></div>
    <details class="more-options">
      <summary>${icon("sliders")}<span>Altre opzioni</span></summary>
      <div class="more-options-body">
        <div class="grid2">
          <label class="field"><span>Firma autore</span><select data-firma>
            <option value="completo" ${c.firma === "completo" ? "selected" : ""}>Nome completo</option>
            <option value="nome" ${c.firma === "nome" ? "selected" : ""}>Solo nome</option>
            <option value="anonimo" ${c.firma === "anonimo" ? "selected" : ""}>Anonimo</option>
          </select></label>
          <label class="field"><span>Nota esposizione</span>
            <input type="text" data-nota value="${escapeHtml(c.nota_esposizione)}" placeholder="Es. Sala A · Basamento 01" /></label>
        </div>
        <div class="grid3">
          <label class="field"><span>Difficoltà</span><select data-difficolta>
            <option value="">—</option>
            ${Object.entries(DIFFICULTIES).map(([k, v]) =>
              `<option value="${k}" ${c.difficolta === k ? "selected" : ""}>${v}</option>`).join("")}
          </select></label>
          <label class="field"><span>Tempo (minuti)</span>
            <input type="number" min="0" step="5" data-tempo value="${escapeHtml(c.tempo_minuti)}" placeholder="Es. 90" /></label>
          <label class="field"><span>Classe</span>
            <input type="text" data-classe value="${escapeHtml(c.classe)}" placeholder="Es. 3A Arti Figurative" /></label>
          <label class="field"><span>Anno scolastico</span>
            <input type="text" data-anno value="${escapeHtml(c.anno_scolastico)}" placeholder="Es. 2025/26" /></label>
          <label class="field"><span>Tecniche</span>
            <input type="text" data-tecniche value="${escapeHtml(c.tecniche.join(", "))}" placeholder="Es. Calco, Armatura" /></label>
        </div>
        <label class="field"><span>Materiali (uno per riga)</span>
          <textarea data-materiali rows="3" placeholder="Gesso alabastrino&#10;Plastilina">${escapeHtml(c.materiali.join("\n"))}</textarea></label>
        <label class="field"><span>Sicurezza</span>
          <textarea data-sicurezza rows="2" placeholder="Es. Guanti e mascherina con la polvere di gesso…">${escapeHtml(c.sicurezza)}</textarea></label>
        <div class="step-edit">
          <strong class="mono small">Testo → fasi</strong>
          <p class="muted small" style="margin:0">Una riga = una fase. Le foto restano in ordine.</p>
          <textarea data-multiline rows="3" placeholder="Prepara la base…&#10;Versa il gesso…"></textarea>
          <div class="row"><button type="button" class="btn btn-sm btn-yellow" data-split>${icon("layers")}<span>Dividi in fasi</span></button></div>
        </div>
      </div>
    </details>
    <p class="muted small checklist-hint">${icon("check")} Per inviare in revisione servono:
      <strong>foto di copertina</strong> · <strong>almeno 2 fasi</strong> ·
      <strong>materiali</strong> (in Altre opzioni). La bozza si salva sempre.</p>
    <p class="muted small" data-autosave-note>Bozza automatica <strong>solo su questo dispositivo</strong> (non è un backup cloud: altro dispositivo o cache svuotata = bozza persa). Max 50 MB per file; consigliato sotto 15 MB per non riempire lo spazio gratuito.</p>`;
  const foot = document.createElement("div");
  foot.className = "modal-foot";
  foot.innerHTML = `<span class="row">
      ${existing ? `<button type="button" class="icon-btn icon-btn-danger" data-delete title="Elimina" aria-label="Elimina">${iconBtn("trash", "Elimina")}</button>` : ""}
      ${canModerate() && existing ? `<button type="button" class="btn btn-green" data-approve>${icon("check")}<span>Approva</span></button>` : ""}
    </span>
    <span class="row">
      <button type="button" class="btn btn-blue" data-preview>${icon("eye")}<span>Anteprima</span></button>
      <button type="button" class="btn btn-alt" data-save-draft>${icon("save")}<span>Bozza</span></button>
      <button type="button" class="btn btn-primary" data-submit-review>${icon("send")}<span>Invia</span></button>
    </span>`;
  card.appendChild(foot);
  const progress = (pct, label, extra) => {
    body.querySelector("[data-progress-wrap]")?.classList.remove("hidden");
    body.querySelector("[data-upload-bar]").style.width = pct + "%";
    body.querySelector("[data-upload-pct]").textContent = Math.round(pct) + "%";
    if (label) body.querySelector("[data-upload-label]").textContent =
      (pct >= 100 ? "Caricato ✓ · " + label : label) +
      (extra && pct < 100 ? " · " + extra : "");
  };
  const syncInputs = () => {
    c.titolo = body.querySelector("[data-titolo]").value.trim();
    c.categoria = body.querySelector("[data-categoria]").value;
    c.firma = body.querySelector("[data-firma]").value;
    c.nota_esposizione = body.querySelector("[data-nota]").value.trim();
    c.descrizione = body.querySelector("[data-descrizione]").value.trim();
    c.difficolta = body.querySelector("[data-difficolta]").value;
    c.tempo_minuti = Number(body.querySelector("[data-tempo]").value) || 0;
    c.classe = body.querySelector("[data-classe]").value.trim();
    c.anno_scolastico = body.querySelector("[data-anno]").value.trim();
    c.tecniche = asList(body.querySelector("[data-tecniche]").value);
    c.materiali = asList(body.querySelector("[data-materiali]").value);
    c.sicurezza = body.querySelector("[data-sicurezza]").value.trim();
  };
  const renderCover = () => {
    const box = body.querySelector("[data-cover-preview]");
    const cover = normalizeMedia(c.copertina);
    if (cover.src && cover.tipo === "image") {
      box.innerHTML = mediaHtml(cover, c.titolo) +
        `<span class="media-caption cover-caption">${icon("check")} Foto di copertina${cover.nome ? " · " + escapeHtml(cover.nome) : ""}</span>`;
    } else if (cover.src) {
      /* Vecchia copertina video: la copertina ora è una foto sola. */
      box.innerHTML = `<span class="upload-empty">${icon("video")}<strong>La copertina deve essere una foto</strong>
         <small>Tocca qui e scegli un fotogramma da questo video</small></span>`;
    } else {
      box.innerHTML = `<span class="upload-empty">${icon("image")}<strong>Foto di copertina</strong>
         <small>Nuova foto, dalle foto o da un video · trascina o incolla (Ctrl+V)</small></span>`;
    }
  };
  /* --- Scegli copertina: foto già nel tutorial, o fotogramma da un video --- */
  let coverPickerMode = null; /* "image" | "video" | null */
  let coverVideoSrc = "", coverVideoTime = 0, coverScrubbing = false;
  const fmtCoverTime = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ":" + String(s).padStart(2, "0");
  };
  const coverSources = (tipo) => {
    const seen = new Set(), out = [];
    const add = (media, label) => {
      const m = normalizeMedia(media);
      if (!m.src || m.tipo !== tipo || seen.has(m.src)) return;
      seen.add(m.src); out.push({ media: m, label });
    };
    c.passi.forEach((s, i) => normalizeMediaList(s.media)
      .forEach((m) => add(m, "Fase " + (i + 1))));
    add(c.copertina, "Copertina attuale");
    return out;
  };
  const syncCoverPickButtons = () => {
    body.querySelectorAll("[data-cover-pick]").forEach((b) => {
      const on = b.dataset.coverPick === coverPickerMode;
      b.classList.toggle("cover-action-active", on);
      b.setAttribute("aria-expanded", on ? "true" : "false");
    });
  };
  const closeCoverPicker = () => {
    coverPickerMode = null; coverScrubbing = false;
    const panel = body.querySelector("[data-cover-picker]");
    panel.querySelector("video")?.pause();
    panel.classList.add("hidden"); panel.innerHTML = "";
    syncCoverPickButtons();
  };
  const captureCoverFrame = async (video, btn) => {
    if (!video || video.readyState < 2 || !video.videoWidth) {
      toast("Aspetta che il fotogramma sia caricato, poi riprova."); return;
    }
    const old = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = icon("refresh") + "<span>Creo la foto…</span>";
    try {
      video.pause();
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve, reject) => {
        try { canvas.toBlob(resolve, "image/jpeg", 0.88); }
        catch (e) { reject(e); }
      });
      if (!blob) throw new Error("fotogramma vuoto");
      const file = new File([blob], "copertina-fotogramma.jpg",
        { type: "image/jpeg", lastModified: Date.now() });
      const media = await uploadMedia(file, progress);
      c.copertina = { ...media, tipo: "image" };
      renderCover(); closeCoverPicker();
      toast("Copertina creata dal video ✓");
    } catch (e) {
      toast(e?.name === "SecurityError"
        ? "Il browser blocca la cattura da questo video: usa «Nuova foto»."
        : "Fotogramma non riuscito: " + (e?.message || e));
    } finally {
      if (btn.isConnected) { btn.disabled = false; btn.innerHTML = old; }
    }
  };
  const renderCoverPicker = () => {
    const panel = body.querySelector("[data-cover-picker]");
    syncCoverPickButtons();
    if (!coverPickerMode) { panel.classList.add("hidden"); panel.innerHTML = ""; return; }
    panel.classList.remove("hidden");
    if (coverPickerMode === "image") {
      const photos = coverSources("image");
      panel.innerHTML = `<div class="cover-picker-head">${icon("gallery")}
          <span><strong>Scegli una foto</strong><small>Tocca una foto del tutorial: diventa la copertina.</small></span></div>` +
        (photos.length
          ? `<div class="cover-pick-grid">${photos.map((p, i) => `
              <button type="button" class="cover-pick-btn${normalizeMedia(c.copertina).src === p.media.src ? " selected" : ""}"
                data-cover-photo="${i}" title="Usa come copertina">
                <img src="${escapeHtml(safeUrl(thumbSrc(p.media)))}"${corsAttr(thumbSrc(p.media))}${thumbFallback(p.media)} alt="" loading="lazy" decoding="async" fetchpriority="low" />
                <span>${icon("image")} ${escapeHtml(p.label)}</span></button>`).join("")}</div>`
          : `<p class="muted small">Nessuna foto nelle fasi. Aggiungi prima una foto a una fase, oppure usa «Nuova foto».</p>`);
      panel.querySelectorAll("[data-cover-photo]").forEach((btn) => {
        btn.onclick = () => {
          c.copertina = { ...photos[Number(btn.dataset.coverPhoto)].media, tipo: "image" };
          renderCover(); closeCoverPicker(); toast("Copertina scelta ✓");
        };
      });
      return;
    }
    const videos = coverSources("video");
    if (!videos.length) {
      panel.innerHTML = `<div class="cover-picker-head">${icon("video")}
          <span><strong>Da un video</strong><small>Nessun video nelle fasi: aggiungine uno a una fase, poi torna qui.</small></span></div>`;
      return;
    }
    if (!videos.some((v) => v.media.src === coverVideoSrc)) {
      coverVideoSrc = videos[0].media.src; coverVideoTime = 0;
    }
    panel.innerHTML = `<div class="cover-picker-head">${icon("video")}
        <span><strong>Scegli un fotogramma</strong><small>Trascina la barra, poi tocca «Usa fotogramma».</small></span></div>
      <div class="cover-pick-grid">${videos.map((v, i) => `
        <button type="button" class="cover-pick-btn${v.media.src === coverVideoSrc ? " selected" : ""}"
          data-cover-video-pick="${i}" title="Scegli questo video">
          <video src="${escapeHtml(safeUrl(v.media.src))}" muted playsinline preload="metadata"></video>
          <span>${icon("video")} ${escapeHtml(v.label)}</span></button>`).join("")}</div>
      <video class="cover-frame-video" data-cover-frame crossorigin="anonymous"
        src="${escapeHtml(safeUrl(coverVideoSrc))}" muted playsinline preload="auto"
        title="Tocca per riprodurre o mettere in pausa"></video>
      <div class="row cover-frame-controls">
        <button type="button" class="btn btn-sm btn-alt" data-cover-play>${icon("play")}<span>Play</span></button>
        <input type="range" class="cover-scrub" data-cover-scrub min="0" max="1000" value="0"
          aria-label="Posizione nel video" />
        <span class="cover-time" data-cover-time>0:00 / 0:00</span>
      </div>
      <div class="row" style="justify-content:flex-end">
        <button type="button" class="btn btn-yellow" data-cover-use-frame disabled>${icon("camera")}<span>Usa fotogramma</span></button>
      </div>`;
    panel.querySelectorAll("[data-cover-video-pick]").forEach((btn) => {
      btn.onclick = () => {
        coverVideoSrc = videos[Number(btn.dataset.coverVideoPick)].media.src;
        coverVideoTime = 0; renderCoverPicker();
      };
    });
    const video = panel.querySelector("[data-cover-frame]");
    const scrub = panel.querySelector("[data-cover-scrub]");
    const timeLabel = panel.querySelector("[data-cover-time]");
    const playBtn = panel.querySelector("[data-cover-play]");
    const useBtn = panel.querySelector("[data-cover-use-frame]");
    const syncTime = () => {
      timeLabel.textContent = fmtCoverTime(video.currentTime) + " / " + fmtCoverTime(video.duration);
      if (!coverScrubbing && Number.isFinite(video.duration) && video.duration > 0) {
        scrub.value = String(Math.round(video.currentTime / video.duration * 1000));
      }
    };
    const syncPlayBtn = () => {
      playBtn.innerHTML = video.paused
        ? icon("play") + "<span>Play</span>" : icon("pause") + "<span>Pausa</span>";
    };
    video.addEventListener("loadedmetadata", () => {
      /* Evita il primo fotogramma nero: parti un po' avanti. */
      const start = coverVideoTime > 0 && coverVideoTime < video.duration
        ? coverVideoTime : Math.min(1, video.duration * 0.1);
      if (start > 0) video.currentTime = start; else { useBtn.disabled = false; syncTime(); }
    });
    video.addEventListener("seeked", () => {
      coverVideoTime = video.currentTime; useBtn.disabled = false; syncTime();
    });
    video.addEventListener("timeupdate", () => { coverVideoTime = video.currentTime; syncTime(); });
    video.addEventListener("play", syncPlayBtn);
    video.addEventListener("pause", syncPlayBtn);
    video.addEventListener("error", () => {
      /* Senza CORS il video non parte con crossorigin: riprova per
         mostrarlo; la cattura, se bloccata, lo dirà con un messaggio. */
      if (video.hasAttribute("crossorigin")) {
        video.removeAttribute("crossorigin");
        video.src = safeUrl(coverVideoSrc); video.load();
      } else toast("Video non caricabile per il fotogramma.");
    });
    const togglePlay = () => {
      if (video.paused) video.play().catch(() => toast("Riproduzione negata dal browser."));
      else video.pause();
    };
    playBtn.onclick = togglePlay;
    video.onclick = togglePlay;
    scrub.addEventListener("input", () => {
      coverScrubbing = true; video.pause(); useBtn.disabled = true;
      if (Number.isFinite(video.duration) && video.duration > 0) {
        video.currentTime = Number(scrub.value) / 1000 * video.duration;
        coverVideoTime = video.currentTime; syncTime();
      }
    });
    scrub.addEventListener("change", () => { coverScrubbing = false; syncTime(); });
    useBtn.onclick = () => captureCoverFrame(video, useBtn);
  };
  const toggleCoverPicker = (mode) => {
    if (coverPickerMode === mode) { closeCoverPicker(); return; }
    coverPickerMode = mode; renderCoverPicker();
    body.querySelector("[data-cover-picker]")
      .scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  /* Tutti i media caricati insieme restano nella STESSA fase
     (array), in ordine di scelta: mai una fase nuova per file. */
  const appendToStep = (step, medias) => {
    if (!step) { c.passi.push({ testo: "", media: [...medias] }); return; }
    step.media = [...normalizeMediaList(step.media), ...medias];
  };
  const setCoverFiles = async (files) => {
    try {
      const medias = await uploadFiles(files, progress);
      const imgIdx = medias.findIndex((m) => m.tipo === "image");
      if (imgIdx >= 0) {
        c.copertina = { ...medias.splice(imgIdx, 1)[0], tipo: "image" };
        renderCover();
      }
      if (medias.length) {
        appendToStep(c.passi[0], medias);
        renderSteps();
      } else if (coverPickerMode) renderCoverPicker();
      toast(imgIdx >= 0 ? "Copertina caricata."
        : "La copertina è una foto: file aggiunto alle fasi. Usa «Da video» per un fotogramma.");
    } catch (e) { toast("Errore: " + e.message); }
  };
  const uploadCover = async () => {
    try {
      const media = await pickAndUpload(progress, "image");
      if (media) {
        c.copertina = { ...media, tipo: "image" };
        renderCover(); closeCoverPicker(); toast("Copertina caricata.");
      }
    } catch (e) { toast("Errore: " + e.message); }
  };
  body.querySelector("[data-cover-image]").onclick = uploadCover;
  body.querySelectorAll("[data-cover-pick]").forEach((b) => {
    b.onclick = () => toggleCoverPicker(b.dataset.coverPick);
  });
  body.querySelector("[data-cover-preview]").onclick = () => {
    const cover = normalizeMedia(c.copertina);
    if (cover.src && cover.tipo === "video") {
      coverVideoSrc = cover.src; coverVideoTime = 0;
      coverPickerMode = "video"; renderCoverPicker();
      body.querySelector("[data-cover-picker]")
        .scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else uploadCover();
  };
  makeDropZone(body.querySelector("[data-cover-preview]"), setCoverFiles);
  const renderSteps = () => {
    const wrap = body.querySelector("[data-steps]");
    wrap.innerHTML = "";
    c.passi.forEach((step, i) => {
      const row = document.createElement("div");
      row.className = "step-edit";
      row.dataset.stepIndex = String(i);
      row.title = "Trascina qui una foto o un video";
      row.innerHTML = `<div class="row between">
          <span class="step-num" aria-label="Fase ${i + 1}">${i + 1}</span>
          <span class="row">
            <button type="button" class="icon-btn icon-btn-sm" data-up ${i === 0 ? "disabled" : ""} title="Sposta su" aria-label="Sposta fase su">${iconBtn("chevUp", "Su")}</button>
            <button type="button" class="icon-btn icon-btn-sm" data-down ${i === c.passi.length - 1 ? "disabled" : ""} title="Sposta giù" aria-label="Sposta fase giù">${iconBtn("chevDown", "Giù")}</button>
            <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del title="Elimina fase" aria-label="Elimina fase">${iconBtn("trash", "Elimina")}</button>
          </span></div>
        <textarea rows="2" data-step-text placeholder="Cosa fai in questa fase?">${escapeHtml(step.testo)}</textarea>
        <div class="step-media-row">
          ${normalizeMediaList(step.media).length
            ? `<span class="step-media-grid">${normalizeMediaList(step.media).map((m, k) => `
              <span class="step-media-cell">
                ${m.tipo === "video"
                  ? `<video class="thumb thumb-video" src="${escapeHtml(safeUrl(m.src))}" controls preload="metadata" muted playsinline title="Anteprima video"></video>`
                  : `<img class="thumb" src="${escapeHtml(safeUrl(thumbSrc(m)))}"${corsAttr(thumbSrc(m))}${thumbFallback(m)} alt="" loading="lazy" decoding="async" fetchpriority="low" />`}
                <small class="media-caption">${icon(m.tipo === "video" ? "video" : "image")} ${k + 1}${m.nome ? " · " + escapeHtml(m.nome) : ""}</small>
                <span class="step-media-actions">
                  <button type="button" class="icon-btn icon-btn-sm" data-media-left="${k}" ${k === 0 ? "disabled" : ""} title="Sposta prima" aria-label="Sposta media prima">${iconBtn("chevLeft", "Prima")}</button>
                  <button type="button" class="icon-btn icon-btn-sm" data-media-right="${k}" ${k === normalizeMediaList(step.media).length - 1 ? "disabled" : ""} title="Sposta dopo" aria-label="Sposta media dopo">${iconBtn("chevRight", "Dopo")}</button>
                  <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-media-del="${k}" title="Togli dalla fase" aria-label="Togli media dalla fase">${iconBtn("trash", "Togli")}</button>
                </span>
              </span>`).join("")}</span>`
            : `<span class="upload-empty upload-empty-sm">${icon("image")}<small>Trascina o incolla foto/video qui (anche più file insieme)</small></span>`}
          <span class="row">
            <button type="button" class="btn btn-sm btn-yellow" data-step-media
              title="Aggiungi più foto e video a questa fase (selezione multipla)">${icon("gallery")}<span>Foto/Video</span></button>
          </span>
        </div>`;
      row.querySelector("[data-step-text]").oninput = (e) => step.testo = e.target.value;
      row.querySelector("[data-up]").onclick = () => {
        [c.passi[i - 1], c.passi[i]] = [c.passi[i], c.passi[i - 1]]; renderSteps();
      };
      row.querySelector("[data-down]").onclick = () => {
        [c.passi[i + 1], c.passi[i]] = [c.passi[i], c.passi[i + 1]]; renderSteps();
      };
      row.querySelector("[data-del]").onclick = () => {
        c.passi.splice(i, 1);
        if (!c.passi.length) c.passi.push({ testo: "", media: [] });
        renderSteps();
      };
      const addMedias = (medias) => {
        if (!medias.length) return;
        appendToStep(step, medias);
        renderSteps();
        toast(medias.length + (medias.length === 1
          ? " media aggiunto alla fase " + (i + 1) + "."
          : " media aggiunti alla fase " + (i + 1) + " in ordine."));
      };
      const setStepFiles = async (files) => {
        try { addMedias(await uploadFiles(files, progress)); }
        catch (e) { toast("Errore: " + e.message); }
      };
      const up = async () => {
        try { addMedias(await pickMultipleAndUpload(progress, "all")); }
        catch (e) { toast("Errore: " + e.message); }
      };
      row.querySelector("[data-step-media]").onclick = up;
      /* Ordinamento/eliminazione dei singoli media nella fase. */
      row.querySelectorAll("[data-media-del]").forEach((btn) => {
        btn.onclick = () => {
          step.media = normalizeMediaList(step.media);
          step.media.splice(Number(btn.dataset.mediaDel), 1);
          renderSteps(); toast("Media tolto dalla fase.");
        };
      });
      const moveMedia = (k, dir) => {
        step.media = normalizeMediaList(step.media);
        const j = k + dir;
        if (j < 0 || j >= step.media.length) return;
        [step.media[k], step.media[j]] = [step.media[j], step.media[k]];
        renderSteps();
      };
      row.querySelectorAll("[data-media-left]").forEach((btn) => {
        btn.onclick = () => moveMedia(Number(btn.dataset.mediaLeft), -1);
      });
      row.querySelectorAll("[data-media-right]").forEach((btn) => {
        btn.onclick = () => moveMedia(Number(btn.dataset.mediaRight), 1);
      });
      makeDropZone(row, setStepFiles);
      wrap.appendChild(row);
    });
    /* Le sorgenti copertina (foto/video delle fasi) restano aggiornate. */
    if (coverPickerMode) renderCoverPicker();
  };
  body.querySelector("[data-split]").onclick = () => {
    const lines = body.querySelector("[data-multiline]").value
      .split(/\r?\n/).map((l) => l.replace(/^\s*\d+[\.\)]\s*/, "").trim()).filter(Boolean);
    if (!lines.length) return toast("Scrivi almeno una riga.");
    const oldMedia = c.passi.map((s) => normalizeMediaList(s.media));
    c.passi = lines.map((testo, i) => ({ testo, media: oldMedia[i] || [] }));
    /* Se le righe sono meno delle fasi vecchie, i media in più non
       si perdono: vanno in coda all'ultima fase. */
    if (oldMedia.length > lines.length && c.passi.length) {
      c.passi[c.passi.length - 1].media.push(...oldMedia.slice(lines.length).flat());
    }
    renderSteps(); toast("Fasi create: ora puoi sostituire le foto.");
  };
  body.querySelector("[data-add-step]").onclick = () => {
    c.passi.push({ testo: "", media: [] });
    renderSteps();
  };
  const save = async (stato) => {
    syncInputs();
    if (!c.titolo) { toast("Il titolo è obbligatorio."); return null; }
    /* Copertina = una foto: un vecchio video non scelto come fotogramma
       viene conservato come fase, non salvato come copertina. */
    const coverNow = normalizeMedia(c.copertina);
    if (coverNow.src && coverNow.tipo === "video") {
      if (!c.passi.some((s) => normalizeMediaList(s.media)
          .some((m) => m.src === coverNow.src))) {
        if (!c.passi.length) c.passi.push({ testo: "", media: [] });
        c.passi[0].media = [clone(coverNow), ...normalizeMediaList(c.passi[0].media)];
      }
      c.copertina = { tipo: "image", src: "" };
      renderCover(); renderSteps();
    }
    c.passi = c.passi
      .map((s) => ({ testo: s.testo, media: normalizeMediaList(s.media) }))
      .filter((s) => s.testo.trim() || s.media.length);
    if (!c.passi.length) c.passi = [{ testo: "", media: [] }];
    /* Porta di qualità per l'invio in revisione (la bozza resta libera):
       copertina foto + almeno 2 fasi con contenuto + materiali. */
    if (stato === "attesa") {
      const missing = [];
      const cov = normalizeMedia(c.copertina);
      if (!cov.src || cov.tipo !== "image") missing.push("foto di copertina");
      const realSteps = c.passi.filter((s) => s.testo.trim() || s.media.length);
      if (realSteps.length < 2) missing.push("almeno 2 fasi (ora " + realSteps.length + ")");
      if (!asList(c.materiali).length) missing.push("materiali (in Altre opzioni)");
      if (missing.length) {
        if (missing.some((x) => x.startsWith("materiali")))
          body.querySelector(".more-options")?.setAttribute("open", "");
        toast("Per inviare in revisione manca: " + missing.join(", ") + ". Puoi salvare come bozza.");
        renderSteps();
        return null;
      }
    }
    let res;
    if (draftTutorial.id) {
      res = await state.sb.from("tutorials")
        .update({ bozza: c, stato }).eq("id", draftTutorial.id).select("*").maybeSingle();
    } else {
      res = await state.sb.from("tutorials")
        .insert({ bozza: c, stato }).select("*").maybeSingle();
    }
    if (res.error) { toast("Errore: " + res.error.message); return null; }
    draftTutorial.justSaved = true;
    try { localStorage.removeItem(localDraftKey(draftTutorial.id)); } catch (_) {}
    draftTutorial.id = res.data.id;
    draftTutorial.stato = stato;
    await loadTutorials(); renderAll();
    return res.data;
  };
  foot.querySelector("[data-save-draft]").onclick = async () => {
    if (await save("bozza")) toast("Bozza salvata.");
  };
  foot.querySelector("[data-submit-review]").onclick = async () => {
    if (await save("attesa")) {
      closeModal();
      toast(canModerate() ? "Inviato in revisione (puoi approvarlo dalla coda)."
                          : "Inviato in revisione: riceverai una notifica.");
    }
  };
  foot.querySelector("[data-preview]").onclick = async () => {
    syncInputs();
    const saved = await save(draftTutorial.stato === "attesa" ? "attesa" : "bozza");
    if (!saved) return;
    closeModal();
    const t = state.tutorials.find((x) => x.id === draftTutorial.id);
    if (t) { state.drawerId = t.id; renderDrawer(t, clone(c)); loadComments(t); }
  };
  const approveBtn = foot.querySelector("[data-approve]");
  if (approveBtn) approveBtn.onclick = async () => {
    const saved = await save("attesa");
    if (!saved) return;
    const { error } = await state.sb.rpc("modera",
      { tid: draftTutorial.id, ok: true, motivo: null, contenuto: c });
    if (error) return toast("Errore: " + error.message);
    await loadTutorials(); closeModal(); renderAll(); toast("Approvato e pubblicato.");
  };
  const delBtn = foot.querySelector("[data-delete]");
  if (delBtn) delBtn.onclick = async () => {
    const existing = state.tutorials.find((x) => x.id === draftTutorial.id);
    if (existing) { closeModal(); await deleteTutorial(existing); }
  };
  /* Incolla immagini: nella fase sotto il cursore, altrimenti copertina/fasi nuove. */
  card.addEventListener("paste", async (e) => {
    const files = mediaFilesFrom(e.clipboardData);
    if (!files.length) return;
    e.preventDefault();
    const stepRow = e.target.closest?.("[data-step-index]");
    try {
      const medias = await uploadFiles(files, progress);
      if (stepRow) {
        const i = Number(stepRow.dataset.stepIndex);
        appendToStep(c.passi[i], medias);
        renderSteps();
      } else if (normalizeMedia(c.copertina).tipo !== "image" || !c.copertina?.src) {
        /* In copertina solo una foto: il resto va nelle fasi. */
        const imgIdx = medias.findIndex((m) => m.tipo === "image");
        if (imgIdx >= 0) {
          c.copertina = { ...medias.splice(imgIdx, 1)[0], tipo: "image" };
          renderCover();
        }
        if (medias.length) appendToStep(c.passi[c.passi.length - 1], medias);
        if (medias.length) renderSteps();
        else if (coverPickerMode) renderCoverPicker();
      } else {
        if (medias.length) appendToStep(c.passi[c.passi.length - 1], medias);
        renderSteps();
      }
      toast("Immagine incollata e caricata.");
    } catch (err) { toast("Errore: " + err.message); }
  });
  /* Bozza locale: salvataggio automatico + ripristino */
  const draftKey = localDraftKey(id);
  if (!restoredContent) {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) || "null");
      if (saved?.content && JSON.stringify(saved.content) !== JSON.stringify(c)) {
        const box = body.querySelector("[data-local-draft]");
        box.innerHTML = `<div class="warn">Bozza locale non inviata del
          ${escapeHtml(new Date(saved.savedAt).toLocaleString("it-IT"))}:
          <button type="button" class="btn btn-sm btn-yellow" data-restore-local>Ripristina</button>
          <button type="button" class="btn btn-sm btn-alt" data-discard-local>Scarta</button></div>`;
        box.querySelector("[data-restore-local]").onclick = () =>
          openTutorialEditor(id, saved.content);
        box.querySelector("[data-discard-local]").onclick = () => {
          try { localStorage.removeItem(draftKey); } catch (_) {}
          box.innerHTML = "";
        };
      }
    } catch (_) { /* bozza locale illeggibile: ignora */ }
  }
  let autosaveTimer = null;
  const autosave = () => {
    if (!document.body.contains(card) || draftTutorial.justSaved) return;
    try {
      syncInputs();
      safeSet(draftKey,
        JSON.stringify({ savedAt: Date.now(), content: clone(c) }));
      const note = body.querySelector("[data-autosave-note]");
      if (note) note.textContent = "Bozza salvata alle " +
        new Date().toLocaleTimeString("it-IT") + " su questo dispositivo.";
    } catch (_) { /* storage pieno/non disponibile */ }
  };
  card.addEventListener("input", () => {
    draftTutorial.justSaved = false;
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(autosave, 900);
  });
  const autosaveInterval = setInterval(() => {
    if (!document.body.contains(card)) { clearInterval(autosaveInterval); return; }
    autosave();
  }, 15000);
  renderCover(); renderSteps();
}

/* ================= Modifica sito ================= */
async function loadSiteDraft() {
  if (state.siteDraft) return;
  const { data } = await state.sb.from("site_config")
    .select("config").eq("id", "bozza").maybeSingle();
  state.siteDraft = data?.config?.pagine?.length
    ? normalizeConfig(data.config) : clone(state.sitePublic);
  state.savedDraftJson = JSON.stringify(state.siteDraft);
}
function draftDirty() {
  return Boolean(state.siteDraft) && state.savedDraftJson !== null &&
    JSON.stringify(state.siteDraft) !== state.savedDraftJson;
}
/* Uscita dalla modifica (pulsante Modifica o Fine modifica): se la
   bozza ha modifiche non ancora salvate (l'autosalvataggio è dopo
   1,2 s, o un salvataggio è fallito) si chiede prima. */
async function requestExitSiteEditing() {
  if (!state.editing) return;
  if (!draftDirty()) {
    await exitSiteEditing();
    toast("Modalità modifica chiusa.");
    return;
  }
  const choice = await choiceDialog(
    "Ci sono modifiche non salvate nella bozza del sito. Cosa vuoi fare?",
    [{ value: "annulla", label: "Resta in modifica", cls: "btn-alt", icon: "x" },
     { value: "abbandona", label: "Chiudi senza salvare", cls: "btn-primary", icon: "trash" },
     { value: "salva", label: "Salva e chiudi", cls: "btn-yellow", icon: "save" }]);
  if (choice === "salva") {
    clearTimeout(saveDraftTimer);
    if (await saveSiteDraft(true)) {
      await exitSiteEditing();
      toast("Modalità modifica chiusa.");
    } /* salvataggio fallito: si resta in modifica, avviso già mostrato */
  } else if (choice === "abbandona") {
    clearTimeout(saveDraftTimer);
    state.siteDraft = normalizeConfig(JSON.parse(state.savedDraftJson));
    state.undoStack = []; state.redoStack = [];
    if (!state.siteDraft.pagine.some((p) => p.id === state.pageId)) {
      state.pageId = state.siteDraft.pagine[0]?.id;
    }
    await exitSiteEditing();
    toast("Modifiche non salvate abbandonate.");
  }
  /* annulla / chiusura modale: si resta in modifica */
}
async function enterSiteEditing() {
  if (!canEditSite()) { toast("Non hai i permessi per modificare il sito."); return; }
  await loadSiteDraft();
  state.editing = true; state.previewDraft = false;
  /* Solo la barra in basso: il pannello si apre con "Pannello" o selezionando. */
  state.layersOpen = false; state.layersCollapsed = false;
  await claimEditLock();
  renderAll();
  toast("Modalità modifica attiva.");
}
async function exitSiteEditing(silent) {
  state.editing = false; state.previewDraft = false;
  state.selectedBlockId = null; state.dragMode = false; state.layersOpen = false;
  await releaseEditLock();
  if (!silent) renderAll();
}
async function claimEditLock() {
  try {
    const { data: locks } = await state.sb.from("edit_locks").select("*").eq("scope", "sito");
    const other = (locks || []).find((l) => l.user_id !== state.user.id &&
      Date.now() - new Date(l.aggiornato).getTime() < 90000);
    state.otherLock = other || null;
    const banner = $("lock-banner");
    if (other) {
      banner.classList.remove("hidden");
      banner.textContent = "Attenzione: " + (other.user_email || "Un altro utente") +
        " sta modificando il sito ora: le modifiche simultanee possono sovrascriversi.";
    } else banner.classList.add("hidden");
    const beat = async () => {
      await state.sb.from("edit_locks").upsert({
        scope: "sito", user_id: state.user.id,
        user_email: state.user.email, aggiornato: new Date().toISOString()
      });
    };
    await beat();
    clearInterval(state.lockTimer);
    state.lockTimer = setInterval(beat, 30000);
  } catch (e) { console.warn("Edit lock:", e); }
}
async function releaseEditLock() {
  clearInterval(state.lockTimer); state.lockTimer = null;
  $("lock-banner").classList.add("hidden");
  if (state.sb && state.user) {
    try {
      await state.sb.from("edit_locks").delete()
        .eq("scope", "sito").eq("user_id", state.user.id);
    } catch (_) { /* ignora */ }
  }
}
window.addEventListener("beforeunload", () => {
  if (state.editing && state.user) {
    fetch(SUPABASE_URL + "/rest/v1/edit_locks?scope=eq.sito&user_id=eq." + state.user.id, {
      method: "DELETE", keepalive: true,
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY,
                 Authorization: "Bearer " + (state.accessToken || SUPABASE_PUBLISHABLE_KEY) }
    }).catch(() => {});
  }
});
const UNDO_MAX = 50;
function pushUndo() {
  if (!state.siteDraft) return;
  const snap = JSON.stringify(state.siteDraft);
  if (state.undoStack[state.undoStack.length - 1] !== snap) {
    state.undoStack.push(snap);
    if (state.undoStack.length > UNDO_MAX) state.undoStack.shift();
  }
  state.redoStack = [];
  updateUndoButtons();
}
function updateUndoButtons() {
  const canUndo = state.undoStack.length > 0;
  const canRedo = state.redoStack.length > 0;
  document.querySelectorAll("[data-undo-btn]").forEach((b) => {
    b.disabled = !canUndo;
    b.classList.toggle("has-history", canUndo);
    b.title = canUndo
      ? "Annulla ultima modifica (Ctrl+Z) · " + state.undoStack.length + " passi"
      : "Niente da annullare";
  });
  document.querySelectorAll("[data-redo-btn]").forEach((b) => {
    b.disabled = !canRedo;
    b.classList.toggle("has-history", canRedo);
    b.title = canRedo
      ? "Ripeti modifica annullata (Ctrl+Shift+Z) · " + state.redoStack.length + " passi"
      : "Niente da ripetere";
  });
}
function restoreDraftSnapshot(snap) {
  state.siteDraft = normalizeConfig(JSON.parse(snap));
  if (!state.siteDraft.pagine.some((p) => p.id === state.pageId)) {
    state.pageId = state.siteDraft.pagine[0]?.id;
  }
  const page = currentPage();
  if (state.selectedBlockId &&
      !page?.blocchi.some((b) => b.id === state.selectedBlockId)) {
    state.selectedBlockId = null;
  }
  renderAll();
  scheduleSaveDraft();
  updateUndoButtons();
}
function performUndo() {
  if (!state.siteDraft) return;
  const current = JSON.stringify(state.siteDraft);
  let prev = state.undoStack.pop();
  while (prev && prev === current) prev = state.undoStack.pop();
  if (!prev) { updateUndoButtons(); toast("Niente da annullare."); return; }
  state.redoStack.push(current);
  if (state.redoStack.length > UNDO_MAX) state.redoStack.shift();
  restoreDraftSnapshot(prev);
  toast("Modifica annullata" + (state.undoStack.length
    ? " · ancora " + state.undoStack.length + " passi" : "") + ".");
}
function performRedo() {
  if (!state.siteDraft) return;
  const current = JSON.stringify(state.siteDraft);
  let next = state.redoStack.pop();
  while (next && next === current) next = state.redoStack.pop();
  if (!next) { updateUndoButtons(); toast("Niente da ripetere."); return; }
  state.undoStack.push(current);
  if (state.undoStack.length > UNDO_MAX) state.undoStack.shift();
  restoreDraftSnapshot(next);
  toast("Modifica ripetuta.");
}
let saveDraftTimer = null;
function scheduleSaveDraft() {
  clearTimeout(saveDraftTimer);
  saveDraftTimer = setTimeout(() => saveSiteDraft(false), 1200);
}
/* Registro azioni sito: chi salva/pubblica la bozza finisce in
   audit_logs (visibile in Studio). Limite onesto: è il client a
   scrivere il log; chi scrive site_config via API diretta bypassa
   questo registro — la sezione 12 aggiunge un trigger nel DB che
   registra comunque ogni scrittura su site_config. */
async function logSiteAction(azione, dettaglio) {
  if (!state.user || state.demo) return;
  try {
    await state.sb.from("audit_logs").insert({
      attore_email: state.user.email, azione, dettaglio });
  } catch (_) { /* il log non deve bloccare il salvataggio */ }
}
async function saveSiteDraft(notify) {
  if (!state.siteDraft || !canEditSite()) return false;
  const sentJson = JSON.stringify(state.siteDraft);
  const { error } = await state.sb.from("site_config")
    .upsert({ id: "bozza", config: state.siteDraft });
  if (error) { toast("Salvataggio bozza fallito: " + error.message); return false; }
  state.savedDraftJson = sentJson;
  if (!isSuper()) logSiteAction("SALVA_BOZZA_SITO",
    "Bozza sito salvata da " + (state.profile?.ruolo || "revisore"));
  if (notify) toast("Bozza del sito salvata.");
  return true;
}
async function publishSite() {
  if (!await saveSiteDraft(false)) return;
  if (!await confirmDialog("Pubblicare la bozza del sito? La versione precedente resta nello storico (10 versioni).")) return;
  const { error } = await state.sb.rpc("pubblica_sito");
  if (error) return toast("Pubblicazione fallita: " + error.message);
  logSiteAction("PUBBLICA_SITO", "Sito pubblicato da " +
    (state.profile?.ruolo || "utente"));
  state.sitePublic = clone(state.siteDraft);
  state.previewDraft = false;
  renderAll(); toast("Sito pubblicato.");
}
function selectedBlock() {
  return currentPage()?.blocchi.find((b) => b.id === state.selectedBlockId) || null;
}
function blockEditableByMe(blk) {
  if (isSuper()) return true;
  if (blk.tipo === "annuncio") return hasPermesso("annunci");
  if (blk.tipo === "esposizione") return hasPermesso("esposizione");
  return false;
}
function selectBlock(id) {
  const blk = currentPage()?.blocchi.find((b) => b.id === id);
  if (!blk) return;
  if (!blockEditableByMe(blk)) {
    toast("Il tuo ruolo può modificare solo blocchi annunci/esposizione abilitati.");
    return;
  }
  if (blk.bloccato && !isSuper()) { toast("Elemento bloccato."); return; }
  state.selectedBlockId = id;
  /* Selezionare un elemento apre il pannello (su ogni schermo). */
  state.layersOpen = true; state.layersCollapsed = false;
  renderBlocks(); renderQuickBar(); renderEditBanner();
}
function mutateDraft(fn, save) {
  pushUndo(); fn(); renderAll();
  if (save !== false) scheduleSaveDraft();
}
function renderQuickBar() {
  const bar = $("quick-bar");
  const blk = state.editing ? selectedBlock() : null;
  if (!blk) { bar.classList.add("hidden"); bar.innerHTML = ""; return; }
  bar.classList.remove("hidden");
  ensureLayers(currentPage());
  bar.innerHTML = `<span class="qb-label">${icon(BLOCK_ICONS[blk.tipo] || "cube")}
    <span>${escapeHtml(BLOCK_TYPES[blk.tipo] || blk.tipo)} · L${blk.livello}${blk.bloccato ? " · bloccato" : ""}</span></span>`;
  const add = (name, label, fn, cls, short) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "icon-btn " + (cls || "");
    b.innerHTML = iconBtn(name, short || label); b.title = label; b.setAttribute("aria-label", label);
    b.onclick = fn; bar.appendChild(b); return b;
  };
  add("type", "Modifica testo", quickEditText, "", "Testo");
  add("gallery", "Aggiungi foto e video (selezione multipla)", () => quickAddMedia(), "", "Media");
  add("panel", state.layersOpen ? "Nascondi pannello" : "Pannello di modifica",
    () => { state.layersOpen = !state.layersOpen; state.layersCollapsed = false; renderAll(); },
    state.layersOpen ? "icon-btn-accent" : "", "Pannello");
  add("move", state.dragMode ? "Trascinamento attivo" : "Trascina da qualsiasi punto",
    () => { state.dragMode = !state.dragMode; renderAll(); },
    state.dragMode ? "icon-btn-accent" : "", "Muovi");
  add("settings", "Proprietà avanzate", () => openAdvancedPanel(blk), "", "Opzioni");
  add("trash", "Elimina elemento", async () => {
    if (!await confirmDialog("Eliminare questo elemento? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
    trashAdd("elemento", (BLOCK_TYPES[blk.tipo] || blk.tipo) + " · " +
      (blk.contenuto?.titolo || blk.contenuto?.etichetta || "elemento"),
      { pagina_id: currentPage()?.id || "", blocco: blk });
    mutateDraft(() => {
      const page = currentPage();
      page.blocchi = page.blocchi.filter((b) => b.id !== blk.id);
      state.selectedBlockId = null;
    });
  }, "icon-btn-danger", "Elimina");
  add("x", "Deseleziona", () => {
    state.selectedBlockId = null; renderBlocks(); renderQuickBar();
  }, "", "Chiudi");
}
function moveBlock(dir) {
  const page = currentPage();
  const i = page.blocchi.findIndex((b) => b.id === state.selectedBlockId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= page.blocchi.length) return;
  mutateDraft(() => { [page.blocchi[i], page.blocchi[j]] = [page.blocchi[j], page.blocchi[i]]; });
}
/* azione: "avanti" | "indietro" | "primo" (in primo piano) | "fondo" (in fondo) */
function changeLayer(blockId, azione) {
  const page = currentPage();
  if (!page) return;
  ensureLayers(page);
  const blk = page.blocchi.find((b) => b.id === blockId);
  if (!blk) return;
  if (!blockEditableByMe(blk)) {
    toast("Permesso insufficiente per questo blocco."); return;
  }
  if (blk.bloccato) { toast("Elemento bloccato: sbloccalo dalle proprietà avanzate."); return; }
  const ordered = [...page.blocchi].sort((a, b) => a.livello - b.livello); /* fondo → primo piano */
  const i = ordered.findIndex((b) => b.id === blockId);
  let j = i;
  if (azione === "avanti") j = Math.min(i + 1, ordered.length - 1);
  else if (azione === "indietro") j = Math.max(i - 1, 0);
  else if (azione === "primo") j = ordered.length - 1;
  else if (azione === "fondo") j = 0;
  if (j === i) {
    toast(azione === "primo" || azione === "avanti"
      ? "È già in primo piano." : "È già in fondo.");
    return;
  }
  mutateDraft(() => {
    ordered.splice(i, 1);
    ordered.splice(j, 0, blk);
    ordered.forEach((b, pos) => { b.livello = pos + 1; });
  });
}
/* Pannello editor laterale: Aggiungi (griglia icone) + Elemento selezionato
   (colori, icona, azioni) + Livelli. Lato/larghezza regolabili e salvati. */
function addBlockOfType(tipo) {
  if (!isSuper()) { toast("Solo il super amministratore aggiunge nuovi elementi."); return; }
  const blk = emptyBlock(tipo);
  mutateDraft(() => {
    ensureLayers(currentPage());
    blk.livello = currentPage().blocchi.length + 1;
    currentPage().blocchi.push(blk);
    state.selectedBlockId = blk.id;
  });
  requestAnimationFrame(() =>
    document.querySelector(`[data-block-id="${CSS.escape(blk.id)}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" }));
}
function renderEditorPanel() {
  const panel = $("layers-panel");
  if (!panel) return;
  if (!state.editing || !state.layersOpen) {
    panel.classList.add("hidden");
    document.body.classList.remove("panel-open", "panel-left");
    return;
  }
  const page = currentPage();
  panel.classList.remove("hidden");
  panel.classList.toggle("collapsed", state.layersCollapsed);
  panel.classList.toggle("side-left", state.panelSide === "left");
  document.documentElement.style.setProperty("--panel-w", state.panelWidth + "px");
  if (innerWidth > 820) panel.style.width = state.panelWidth + "px";
  else panel.style.width = "";
  document.body.classList.add("panel-open");
  document.body.classList.toggle("panel-left", state.panelSide === "left");
  const title = panel.querySelector("[data-layers-title]");
  if (title) title.textContent = "Modifica · " + (page?.titolo || "");
  const collapseBtn = $("layers-collapse");
  if (collapseBtn) collapseBtn.innerHTML = iconBtn(state.layersCollapsed ? "chevUp" : "chevDown", state.layersCollapsed ? "Apri" : "Riduci");

  /* --- Aggiungi: griglia di icone --- */
  const addGrid = panel.querySelector("[data-add-blocks]");
  const addNote = panel.querySelector("[data-add-note]");
  addGrid.innerHTML = "";
  for (const [tipo, label] of Object.entries(BLOCK_TYPES)) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "add-tile";
    b.innerHTML = icon(BLOCK_ICONS[tipo] || "cube") + `<span>${escapeHtml(label)}</span>`;
    b.title = "Aggiungi: " + label;
    b.setAttribute("aria-label", "Aggiungi elemento " + label);
    b.disabled = !isSuper();
    b.onclick = () => addBlockOfType(tipo);
    addGrid.appendChild(b);
  }
  addNote?.classList.toggle("hidden", isSuper());

  /* --- Elemento selezionato --- */
  const sel = panel.querySelector("[data-selection]");
  const blk = selectedBlock();
  sel.innerHTML = "";
  if (!blk) {
    sel.innerHTML = `<p class="panel-note">Tocca un elemento nella pagina per modificarlo.</p>`;
  } else {
    const editable = blockEditableByMe(blk);
    const st = blk.stile || (blk.stile = {});
    const head = document.createElement("div");
    head.className = "sel-head";
    head.innerHTML = `<span class="sel-type">${icon(BLOCK_ICONS[blk.tipo] || "cube")}
      <span><strong>${escapeHtml(BLOCK_TYPES[blk.tipo] || blk.tipo)}</strong>
      <small>${escapeHtml(blockShortTitle(blk).slice(0, 42))} · Livello ${blk.livello}</small></span></span>`;
    sel.appendChild(head);

    const actions = document.createElement("div");
    actions.className = "sel-actions";
    const act = (name, label, fn, cls, short) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "icon-btn " + (cls || "");
      b.innerHTML = iconBtn(name, short || label); b.title = label; b.setAttribute("aria-label", label);
      b.disabled = !editable;
      b.onclick = fn; actions.appendChild(b); return b;
    };
    act("type", "Modifica testo", quickEditText, "", "Testo");
    act("gallery", "Aggiungi foto e video (selezione multipla)", () => quickAddMedia(), "", "Media");
    act(blk.visibile === false ? "eyeOff" : "eye",
      blk.visibile === false ? "Mostra elemento" : "Nascondi elemento",
      () => mutateDraft(() => blk.visibile = blk.visibile === false), "",
      blk.visibile === false ? "Mostra" : "Nascondi");
    act(blk.bloccato ? "lock" : "unlock",
      blk.bloccato ? "Sblocca elemento" : "Blocca elemento",
      () => mutateDraft(() => blk.bloccato = !blk.bloccato), "",
      blk.bloccato ? "Sblocca" : "Blocca");
    act("settings", "Proprietà avanzate", () => openAdvancedPanel(blk), "", "Opzioni");
    act("trash", "Elimina elemento", async () => {
      if (!await confirmDialog("Eliminare questo elemento? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
      trashAdd("elemento", (BLOCK_TYPES[blk.tipo] || blk.tipo) + " · " +
        (blk.contenuto?.titolo || blk.contenuto?.etichetta || "elemento"),
        { pagina_id: currentPage()?.id || "", blocco: blk });
      mutateDraft(() => {
        const pg = currentPage();
        pg.blocchi = pg.blocchi.filter((b) => b.id !== blk.id);
        state.selectedBlockId = null;
      });
    }, "icon-btn-danger", "Elimina");
    sel.appendChild(actions);

    /* Colori sfondo / testo */
    const colors = document.createElement("div");
    colors.className = "sel-colors";
    const colorField = (label, key, fallback) => {
      const wrap = document.createElement("label");
      wrap.className = "color-field";
      wrap.innerHTML = `<span>${label}</span>`;
      const input = document.createElement("input");
      input.type = "color"; input.value = st[key] || fallback;
      input.title = label; input.setAttribute("aria-label", label);
      input.disabled = !editable || blk.bloccato;
      let undoDone = false;
      input.addEventListener("focus", () => { if (!undoDone) { pushUndo(); undoDone = true; } });
      input.addEventListener("input", () => {
        st[key] = input.value;
        /* Aggiorna solo il blocco: ri-renderizzare chiuderebbe il selettore colore. */
        const sec = document.querySelector(`[data-block-id="${CSS.escape(blk.id)}"]`);
        if (sec) sec.style[key === "bg" ? "backgroundColor" : "color"] = input.value;
        scheduleSaveDraft();
      });
      const clear = document.createElement("button");
      clear.type = "button"; clear.className = "icon-btn icon-btn-sm";
      clear.innerHTML = iconBtn("x", "Togli"); clear.title = "Rimuovi " + label.toLowerCase();
      clear.setAttribute("aria-label", clear.title);
      clear.disabled = input.disabled;
      clear.onclick = () => mutateDraft(() => { st[key] = ""; });
      wrap.append(input, clear);
      return wrap;
    };
    colors.append(colorField("Sfondo", "bg", "#ffffff"),
                  colorField("Testo", "colore", "#111111"));
    sel.appendChild(colors);

    /* Icona dell'elemento */
    const iconTitle = document.createElement("p");
    iconTitle.className = "panel-note"; iconTitle.textContent = "Icona";
    sel.appendChild(iconTitle);
    const iconGrid = document.createElement("div");
    iconGrid.className = "icon-grid";
    for (const name of PICKABLE_ICONS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "icon-pick" + ((blk.contenuto.icona || "") === name ? " active" : "");
      b.innerHTML = iconBtn(name || "none", name || "Nessuna");
      b.title = name ? "Icona: " + name : "Nessuna icona";
      b.setAttribute("aria-label", b.title);
      b.disabled = !editable || blk.bloccato;
      b.onclick = () => mutateDraft(() => { blk.contenuto.icona = name; });
      iconGrid.appendChild(b);
    }
    sel.appendChild(iconGrid);

    /* Livello + posizione nella pagina */
    const layerRow = document.createElement("div");
    layerRow.className = "sel-actions";
    const lbtn = (name, label, fn, short) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "icon-btn";
      b.innerHTML = iconBtn(name, short || label); b.title = label; b.setAttribute("aria-label", label);
      b.disabled = !editable || blk.bloccato;
      b.onclick = fn; layerRow.appendChild(b);
    };
    lbtn("front", "In primo piano", () => changeLayer(blk.id, "primo"), "Primo");
    lbtn("chevUp", "Porta avanti", () => changeLayer(blk.id, "avanti"), "Avanti");
    lbtn("chevDown", "Porta indietro", () => changeLayer(blk.id, "indietro"), "Indietro");
    lbtn("back", "In fondo", () => changeLayer(blk.id, "fondo"), "Fondo");
    lbtn("arrowUp", "Sposta su nella pagina", () => moveBlock(-1), "Su");
    lbtn("arrowDown", "Sposta giù nella pagina", () => moveBlock(1), "Giù");
    if (blk.x || blk.y) {
      lbtn("home", "Riporta alla posizione originale",
        () => mutateDraft(() => { blk.x = 0; blk.y = 0; }), "Centro");
    }
    /* Dimensione anche a tocchi (oltre alla maniglia in basso a destra). */
    const size = blockSize(blk);
    const stepSize = (dir) => mutateDraft(() => {
      const cur = blockSize(blk);
      blk.dimensione = {
        larghezza: Math.max(30, Math.min(100, Math.round(cur.larghezza + dir * 10))),
        scala: Math.max(0.7, Math.min(1.6, Math.round((cur.scala + dir * 0.1) * 100) / 100))
      };
    });
    lbtn("chevDown", "Riduci elemento", () => stepSize(-1), "Piccolo");
    lbtn("chevUp", "Ingrandisci elemento", () => stepSize(1), "Grande");
    if (size.larghezza !== 100 || size.scala !== 1) {
      lbtn("ruler", "Dimensione originale",
        () => mutateDraft(() => { blk.dimensione = { larghezza: 100, scala: 1 }; }), "Misura");
    }
    sel.appendChild(layerRow);
  }

  /* --- Livelli --- */
  const list = panel.querySelector("[data-layers-list]");
  list.innerHTML = "";
  if (!page) return;
  for (const b of blocksByLayer(page)) { /* dal primo piano al fondo */
    const row = document.createElement("div");
    const editable = blockEditableByMe(b);
    row.className = "layer-row" +
      (state.selectedBlockId === b.id ? " selected" : "") +
      (b.visibile === false ? " invisible-block" : "");
    row.innerHTML = `<span class="layer-num">${b.livello}</span>
      <span class="layer-ic">${icon(b.contenuto?.icona || BLOCK_ICONS[b.tipo] || "cube")}</span>
      <span class="layer-main"><strong>${escapeHtml(BLOCK_TYPES[b.tipo] || b.tipo)}</strong>
      <span class="layer-title">${escapeHtml(blockShortTitle(b).slice(0, 48))}</span></span>
      <span class="row layer-tools">
        <button type="button" class="icon-btn icon-btn-sm" data-layer-up title="Porta avanti" aria-label="Porta avanti">${iconBtn("chevUp", "Avanti")}</button>
        <button type="button" class="icon-btn icon-btn-sm" data-layer-down title="Porta indietro" aria-label="Porta indietro">${iconBtn("chevDown", "Indietro")}</button>
        <button type="button" class="icon-btn icon-btn-sm" data-layer-vis
          title="${b.visibile === false ? "Mostra" : "Nascondi"}" aria-label="${b.visibile === false ? "Mostra elemento" : "Nascondi elemento"}">${iconBtn(b.visibile === false ? "eyeOff" : "eye", b.visibile === false ? "Mostra" : "Nascondi")}</button>
        <button type="button" class="icon-btn icon-btn-sm" data-layer-lock
          title="${b.bloccato ? "Sblocca" : "Blocca"}" aria-label="${b.bloccato ? "Sblocca elemento" : "Blocca elemento"}">${iconBtn(b.bloccato ? "lock" : "unlock", b.bloccato ? "Sblocca" : "Blocca")}</button>
      </span>`;
    const up = row.querySelector("[data-layer-up]");
    const down = row.querySelector("[data-layer-down]");
    const vis = row.querySelector("[data-layer-vis]");
    const lock = row.querySelector("[data-layer-lock]");
    if (!editable || b.bloccato || b.livello >= page.blocchi.length) up.disabled = true;
    if (!editable || b.bloccato || b.livello <= 1) down.disabled = true;
    vis.disabled = !editable;
    lock.disabled = !editable || (b.bloccato && !isSuper());
    up.onclick = (e) => { e.stopPropagation(); changeLayer(b.id, "avanti"); };
    down.onclick = (e) => { e.stopPropagation(); changeLayer(b.id, "indietro"); };
    vis.onclick = (e) => {
      e.stopPropagation();
      mutateDraft(() => b.visibile = b.visibile === false);
    };
    lock.onclick = (e) => {
      e.stopPropagation();
      mutateDraft(() => b.bloccato = !b.bloccato);
    };
    row.onclick = () => {
      selectBlock(b.id);
      document.querySelector(`[data-block-id="${CSS.escape(b.id)}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    list.appendChild(row);
  }
  if (!page.blocchi.length) {
    list.innerHTML = `<p class="panel-note">Nessun elemento: aggiungine uno qui sopra.</p>`;
  }
}
function renderLayersPanel() { renderEditorPanel(); }
async function quickEditText() {
  const blk = selectedBlock(); if (!blk) return;
  const c = blk.contenuto;
  const current = blk.tipo === "pulsante" ? c.etichetta : (c.titolo || c.testo || "");
  const val = await confirmDialog("Testo principale del blocco:", true, current);
  if (val === null || !val.trim()) return;
  mutateDraft(() => {
    if (blk.tipo === "pulsante") c.etichetta = val.trim();
    else c.titolo = val.trim();
  });
}
async function quickAddMedia() {
  const blk = selectedBlock(); if (!blk) return;
  try {
    const medias = await pickMultipleAndUpload(showUploadProgress, "all");
    if (medias.length) {
      applyMediasToBlock(blk, medias);
      toast(medias.length + " media aggiunti alla bozza.");
    }
  } catch (e) { toast("Errore: " + e.message); }
  finally { hideUploadProgress(); }
}
function mediaCaption(media) {
  return String(media.nome || "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
}
function newMediaBlock(media) {
  const blk = emptyBlock(media.tipo === "video" ? "video" : "immagine");
  blk.contenuto.src = media.src;
  blk.contenuto.thumb = media.thumb || "";
  blk.contenuto.titolo = "";
  blk.contenuto.didascalia = mediaCaption(media);
  return blk;
}
/* Inserisce blocchi media dopo `afterBlk` (o in fondo), sopra gli altri livelli. */
function insertMediaBlocks(medias, afterBlk) {
  const page = currentPage();
  if (!page || !medias.length) return [];
  ensureLayers(page);
  let nextLayer = page.blocchi.length;
  const created = [];
  /* Ordine di scelta conservato: solo le foto consecutive diventano
     una galleria, i video restano dove erano nella selezione. */
  for (let i = 0; i < medias.length;) {
    if (medias[i].tipo === "video") { created.push(newMediaBlock(medias[i++])); continue; }
    const run = [];
    while (i < medias.length && medias[i].tipo !== "video") run.push(medias[i++]);
    if (run.length > 1) {
      const gal = emptyBlock("galleria");
      gal.contenuto.titolo = "Galleria";
      gal.contenuto.immagini = run.map((m) =>
        ({ src: m.src, thumb: m.thumb || "", tipo: "image", didascalia: mediaCaption(m) }));
      created.push(gal);
    } else created.push(newMediaBlock(run[0]));
  }
  for (const b of created) b.livello = ++nextLayer;
  const at = afterBlk ? page.blocchi.findIndex((b) => b.id === afterBlk.id) : -1;
  if (at >= 0) page.blocchi.splice(at + 1, 0, ...created);
  else page.blocchi.push(...created);
  if (created[0]) state.selectedBlockId = created[0].id;
  return created;
}
/* Aggiunge media a un blocco: galleria = accoda, immagine/video = sostituisce,
   altri tipi = crea nuovi blocchi media subito dopo (serve il super admin). */
function applyMediasToBlock(blk, medias) {
  if (!blk || !medias.length) return false;
  if (blk.bloccato) { toast("Elemento bloccato."); return false; }
  if (!blockEditableByMe(blk)) { toast("Permesso insufficiente per questo blocco."); return false; }
  if (blk.tipo === "galleria") {
    mutateDraft(() => {
      blk.contenuto.immagini = blk.contenuto.immagini || [];
      for (const m of medias) {
        blk.contenuto.immagini.push({ src: m.src, thumb: m.thumb || "", tipo: m.tipo, didascalia: mediaCaption(m) });
      }
      state.selectedBlockId = blk.id;
    });
    return true;
  }
  if (blk.tipo === "immagine" || blk.tipo === "video") {
    mutateDraft(() => {
      const [first, ...rest] = medias;
      blk.contenuto.src = first.src;
      blk.contenuto.thumb = first.thumb || "";
      blk.tipo = first.tipo === "video" ? "video" : "immagine";
      if (!blk.contenuto.didascalia) blk.contenuto.didascalia = mediaCaption(first);
      state.selectedBlockId = blk.id;
      if (rest.length && isSuper()) insertMediaBlocks(rest, blk);
      else if (rest.length) toast("Aggiunto solo il primo file: per nuovi blocchi serve il super amministratore.");
    });
    return true;
  }
  if (!isSuper()) {
    toast("Solo il super amministratore può aggiungere nuovi blocchi media.");
    return false;
  }
  mutateDraft(() => insertMediaBlocks(medias, blk));
  return true;
}
/* Ridimensiona trascinando l'angolo in basso a destra.
   Orizzontale = larghezza (% pagina); verticale = scala font/media.
   Foto/video/galleria: scala proporzionale alla larghezza (proporzioni ok).
   Testo: larghezza libera, scala dolce dal movimento verticale.
   Bloccato o senza permessi: niente ridimensionamento. */
function enableResize(sec, blk, handle) {
  if (!handle) return;
  const isMedia = ["immagine", "video", "galleria"].includes(blk.tipo);
  const applySize = (larghezza, scala) => {
    blk.dimensione = { larghezza, scala };
    sec.style.width = larghezza + "%";
    sec.style.alignSelf = larghezza < 100 ? "flex-start" : "";
    sec.style.setProperty("--blk-scale", String(scala));
  };
  handle.addEventListener("click", (e) => {
    e.stopPropagation();
    if (blk.bloccato) toast("Elemento bloccato: sbloccalo per ridimensionarlo.");
  });
  handle.addEventListener("keydown", (e) => {
    if (blk.bloccato || !blockEditableByMe(blk)) return;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const cur = blockSize(blk);
    const now = Date.now();
    if (now - (state.lastResizeAt || 0) > 900) pushUndo();
    state.lastResizeAt = now;
    let { larghezza, scala } = cur;
    if (e.key === "ArrowRight") larghezza = Math.min(100, larghezza + 5);
    if (e.key === "ArrowLeft") larghezza = Math.max(30, larghezza - 5);
    if (e.key === "ArrowUp") scala = Math.min(1.6, Math.round((scala + 0.05) * 100) / 100);
    if (e.key === "ArrowDown") scala = Math.max(0.7, Math.round((scala - 0.05) * 100) / 100);
    applySize(Math.round(larghezza), scala);
    scheduleSaveDraft();
  });
  handle.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    if (blk.bloccato) { toast("Elemento bloccato: sbloccalo per ridimensionarlo."); return; }
    if (!blockEditableByMe(blk)) {
      toast("Permesso insufficiente per questo blocco."); return;
    }
    state.selectedBlockId = blk.id;
    document.querySelectorAll(".block.selected").forEach((el) => el.classList.remove("selected"));
    sec.classList.add("selected");
    const canvas = $("page-canvas");
    const containerW = Math.max(200, canvas?.clientWidth || sec.offsetWidth);
    const startX = e.clientX, startY = e.clientY;
    const start = blockSize(blk);
    const startWpx = containerW * start.larghezza / 100;
    let moved = false, undoPushed = false;
    const chip = document.createElement("span");
    chip.className = "drag-coords resize-coords";
    chip.textContent = `${Math.round(start.larghezza)}% · ${start.scala.toFixed(2)}×`;
    sec.appendChild(chip);
    const prevZ = sec.style.zIndex;
    sec.classList.add("resizing-block");
    sec.style.zIndex = "60";
    document.body.classList.add("dragging", "resizing");
    try { handle.setPointerCapture(e.pointerId); } catch (_) { /* ignora */ }
    const move = rafCoalesce((clientX, clientY) => {
      const dx = clientX - startX, dy = clientY - startY;
      const larghezza = Math.max(30, Math.min(100,
        Math.round((startWpx + dx) / containerW * 100)));
      let scala;
      if (isMedia) {
        /* Proporzionale: la scala segue la larghezza. */
        scala = start.scala * (larghezza / start.larghezza);
      } else {
        scala = start.scala + dy / 260;
      }
      scala = Math.max(0.7, Math.min(1.6, Math.round(scala * 20) / 20));
      const cur = blockSize(blk);
      if (larghezza === Math.round(cur.larghezza) && scala === cur.scala) return;
      if (!undoPushed) { pushUndo(); undoPushed = true; }
      moved = true;
      applySize(larghezza, scala);
      chip.textContent = `${larghezza}% · ${scala.toFixed(2)}×`;
    });
    const onMove = (ev) => move(ev.clientX, ev.clientY);
    const up = () => {
      move.flush();
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      document.body.classList.remove("dragging", "resizing");
      chip.remove();
      sec.classList.remove("resizing-block");
      sec.style.zIndex = prevZ;
      if (moved) { scheduleSaveDraft(); renderBlocks(); renderQuickBar(); }
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  });
}
function enableDrag(sec, blk) {
  if (blk.bloccato || !blockEditableByMe(blk)) return;
  const handle = sec.querySelector("[data-drag-handle]");
  const startDrag = (e, fromHandle) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!fromHandle &&
        e.target.closest("button,a,input,select,textarea,video,img,.block-add-media")) return;
    e.preventDefault(); e.stopPropagation();
    /* Seleziona senza ri-renderizzare (il blocco deve restare sotto il dito). */
    state.selectedBlockId = blk.id;
    document.querySelectorAll(".block.selected").forEach((el) => el.classList.remove("selected"));
    sec.classList.add("selected");
    renderQuickBar(); renderLayersPanel();
    const canvas = $("page-canvas");
    const startX = e.clientX, startY = e.clientY;
    const origX = blk.x || 0, origY = blk.y || 0;
    /* Limiti: almeno 64px del blocco restano dentro la pagina, così non si perde. */
    const minX = -(sec.offsetLeft + sec.offsetWidth - 64);
    const maxX = canvas.clientWidth - sec.offsetLeft - 64;
    const minY = -sec.offsetTop;
    const maxY = canvas.offsetHeight - sec.offsetTop - 48 + 480;
    const snap = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v / 24) * 24));
    let moved = false, undoPushed = false;
    const chip = document.createElement("span");
    chip.className = "drag-coords";
    chip.textContent = `x ${origX} · y ${origY}`;
    sec.appendChild(chip);
    const prevZ = sec.style.zIndex;
    sec.classList.add("dragging-block");
    sec.style.zIndex = "60"; /* sopra gli altri mentre trascini, sotto header/quick-bar */
    document.body.classList.add("dragging");
    canvas.classList.add("grid-snap");
    try { sec.setPointerCapture(e.pointerId); } catch (_) { /* ignora */ }
    const move = rafCoalesce((clientX, clientY) => {
      const nx = snap(origX + clientX - startX, minX, maxX);
      const ny = snap(origY + clientY - startY, minY, maxY);
      if (nx === (blk.x || 0) && ny === (blk.y || 0)) return;
      if (!undoPushed) { pushUndo(); undoPushed = true; }
      moved = true;
      blk.x = nx; blk.y = ny;
      sec.style.transform = `translate3d(${nx}px,${ny}px,0)`;
      chip.textContent = `x ${nx} · y ${ny}`;
    });
    const onMove = (ev) => move(ev.clientX, ev.clientY);
    const up = () => {
      move.flush();
      sec.removeEventListener("pointermove", onMove);
      sec.removeEventListener("pointerup", up);
      sec.removeEventListener("pointercancel", up);
      document.body.classList.remove("dragging");
      canvas.classList.toggle("grid-snap", state.editing && state.dragMode);
      chip.remove();
      sec.classList.remove("dragging-block");
      sec.style.zIndex = prevZ;
      if (moved) { scheduleSaveDraft(); renderBlocks(); renderQuickBar(); }
    };
    sec.addEventListener("pointermove", onMove);
    sec.addEventListener("pointerup", up);
    sec.addEventListener("pointercancel", up);
  };
  if (handle) {
    handle.addEventListener("pointerdown", (e) => startDrag(e, true));
    handle.addEventListener("click", (e) => e.stopPropagation());
  }
  if (state.dragMode) sec.addEventListener("pointerdown", (e) => startDrag(e, false));
}
function luminance(hex) {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6) return 0.5;
  const chan = (i) => {
    const c = parseInt(clean.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan(0) + 0.7152 * chan(2) + 0.0722 * chan(4);
}
function contrastRatio(a, b) {
  const l1 = luminance(a), l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function openAdvancedPanel(blk) {
  const c = blk.contenuto, st = blk.stile || (blk.stile = {});
  const { body } = openModal("Proprietà avanzate · " + (BLOCK_TYPES[blk.tipo] || blk.tipo), "blue");
  body.innerHTML = `
    <label class="field"><span>Titolo / etichetta</span>
      <input type="text" data-titolo value="${escapeHtml(blk.tipo === "pulsante" ? c.etichetta || "" : c.titolo || "")}" /></label>
    <label class="field"><span>Testo</span>
      <textarea data-testo rows="3">${escapeHtml(c.testo || "")}</textarea></label>
    <div class="grid2">
      <label class="field"><span>Dimensione font (es. 28px)</span>
        <input type="text" data-fontsize value="${escapeHtml(st.fontSize || "")}" /></label>
      <label class="field"><span>Padding (es. 18px 24px)</span>
        <input type="text" data-padding value="${escapeHtml(st.padding || "")}" /></label>
      <label class="field"><span>Font (Google Fonts)</span><select data-fontfamily>
        <option value="">Predefinito</option>
        ${GOOGLE_FONTS.map((f) => `<option value="${f}" ${st.fontFamily === f ? "selected" : ""}>${f}</option>`).join("")}
      </select></label>
      <label class="field"><span>Colore sfondo</span>
        <input type="color" data-bg value="${escapeHtml(st.bg || "#fffdf8")}" /></label>
      <label class="field"><span>Colore testo</span>
        <input type="color" data-colore value="${escapeHtml(st.colore || "#111111")}" /></label>
      <label class="field"><span>Link / ancora</span>
        <input type="text" data-url value="${escapeHtml(c.url || "")}" placeholder="https://… oppure #…" /></label>
    </div>
    <div data-contrast class="warn hidden"></div>
    <div class="grid2">
      <label class="field"><span>Larghezza elemento (% pagina, 30–100)</span>
        <input type="number" min="30" max="100" step="5" data-size-w
          value="${Math.round(blockSize(blk).larghezza)}" /></label>
      <label class="field"><span>Scala testo/media (0.7–1.6)</span>
        <input type="number" min="0.7" max="1.6" step="0.05" data-size-s
          value="${blockSize(blk).scala}" /></label>
    </div>
    <div class="grid2">
      <label class="field"><span>Posizione X (px, griglia 24)</span>
        <input type="number" step="24" data-pos-x value="${Number(blk.x) || 0}" /></label>
      <label class="field"><span>Posizione Y (px, griglia 24)</span>
        <input type="number" step="24" data-pos-y value="${Number(blk.y) || 0}" /></label>
    </div>
    <div class="row between">
      <strong class="mono small">Livello <span data-layer-value>${blockLayerValue(blk, 0)}</span>
        di ${(currentPage()?.blocchi || []).length}</strong>
      <span class="row">
        <button type="button" class="btn btn-sm btn-alt" data-layer="primo">${icon("front")}<span>Primo piano</span></button>
        <button type="button" class="btn btn-sm btn-alt" data-layer="avanti">${icon("chevUp")}<span>Avanti</span></button>
        <button type="button" class="btn btn-sm btn-alt" data-layer="indietro">${icon("chevDown")}<span>Indietro</span></button>
        <button type="button" class="btn btn-sm btn-alt" data-layer="fondo">${icon("back")}<span>Fondo</span></button>
      </span>
    </div>
    <label class="field"><span>Azione pulsante</span><select data-azione>
      ${[["nessuna", "Nessuna / link"], ["nuovo_tutorial", "Nuovo tutorial"],
         ["su", "Torna su"]]
        .map(([v, l]) => `<option value="${v}" ${c.azione === v ? "selected" : ""}>${l}</option>`).join("")}
    </select></label>
    <label class="field"><span>CSS personalizzato (proprietà: valore; …)</span>
      <textarea data-css rows="2" placeholder="border-radius: 10px; letter-spacing: .04em">${escapeHtml(st.css || "")}</textarea></label>
    <label class="field"><span>Contenuto avanzato (JSON: annunci, galleria, timeline…)</span>
      <textarea data-json rows="6" class="mono">${escapeHtml(JSON.stringify(c, null, 2))}</textarea></label>
    <div class="row between">
      <label class="mono small"><input type="checkbox" data-lock ${blk.bloccato ? "checked" : ""} /> Blocca elemento</label>
      <span class="row">
        <button type="button" class="btn btn-alt" data-reset>Ripristina stile</button>
        <button type="button" class="btn btn-primary" data-save>Applica</button>
      </span>
    </div>`;
  const checkContrast = () => {
    const ratio = contrastRatio(body.querySelector("[data-bg]").value,
                                body.querySelector("[data-colore]").value);
    const warn = body.querySelector("[data-contrast]");
    if (ratio < 4.5) {
      warn.classList.remove("hidden");
      warn.textContent = "Contrasto basso tra sfondo e testo: " + ratio.toFixed(1) +
        ":1 (consigliato almeno 4.5:1).";
    } else warn.classList.add("hidden");
  };
  body.querySelector("[data-bg]").oninput = checkContrast;
  body.querySelector("[data-colore]").oninput = checkContrast;
  checkContrast();
  body.querySelectorAll("[data-layer]").forEach((b) => {
    b.onclick = () => {
      changeLayer(blk.id, b.dataset.layer);
      body.querySelector("[data-layer-value]").textContent = blk.livello;
    };
  });
  body.querySelector("[data-reset]").onclick = () => mutateDraft(() => {
    blk.stile = { bg: "", colore: "", fontSize: "", padding: "", fontFamily: "", css: "" };
    blk.x = 0; blk.y = 0; blk.bloccato = false;
    blk.dimensione = { larghezza: 100, scala: 1 };
    closeModal();
  });
  body.querySelector("[data-save]").onclick = () => {
    let parsed;
    try { parsed = JSON.parse(body.querySelector("[data-json]").value); }
    catch (e) { toast("JSON non valido: " + e.message); return; }
    mutateDraft(() => {
      blk.contenuto = { ...parsed };
      const titolo = body.querySelector("[data-titolo]").value.trim();
      if (blk.tipo === "pulsante") blk.contenuto.etichetta = titolo;
      else blk.contenuto.titolo = titolo;
      blk.contenuto.testo = body.querySelector("[data-testo]").value;
      blk.contenuto.url = body.querySelector("[data-url]").value.trim();
      blk.contenuto.azione = body.querySelector("[data-azione]").value;
      blk.stile = { ...st,
        fontSize: body.querySelector("[data-fontsize]").value.trim(),
        padding: body.querySelector("[data-padding]").value.trim(),
        fontFamily: body.querySelector("[data-fontfamily]").value,
        bg: body.querySelector("[data-bg]").value,
        colore: body.querySelector("[data-colore]").value,
        css: body.querySelector("[data-css]").value.trim() };
      blk.bloccato = body.querySelector("[data-lock]").checked;
      blk.dimensione = {
        larghezza: Math.max(30, Math.min(100,
          Math.round(Number(body.querySelector("[data-size-w]").value) || 100))),
        scala: Math.max(0.7, Math.min(1.6,
          Number(body.querySelector("[data-size-s]").value) || 1))
      };
      const clampPos = (v) => Math.max(-2400, Math.min(2400, Math.round((Number(v) || 0) / 24) * 24));
      blk.x = clampPos(body.querySelector("[data-pos-x]").value);
      blk.y = clampPos(body.querySelector("[data-pos-y]").value);
    });
    closeModal(); toast("Blocco aggiornato nella bozza.");
  };
}

/* ================= Studio ================= */
async function openStudio(tab) {
  if (!canEditSite()) return;
  /* Studio e' solo il pannello di gestione: carica la bozza ma NON
     entra in modalita' modifica pagina (quella e' il bottone Modifica).
     Se la modifica pagina e' gia' attiva, resta attiva dietro il modale. */
  await loadSiteDraft();
  if (!state.lockTimer) await claimEditLock();
  const { body, card } = openModal("Studio · " + state.siteDraft.nome_sito, "yellow");
  const tabs = document.createElement("div");
  tabs.className = "tabs";
  const tabDefs = [["sito", "Sito"], ["pagine", "Pagine & blocchi"], ["eventi", "Eventi"],
    ["dati", "Dati"], ["versioni", "Versioni"], ["registro", "Registro"], ["backup", "Backup · Cestino"],
    ["passaggio", "Passaggio"]];
  for (const [key, label] of tabDefs) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn btn-sm " + (key === tab ? "btn-dark" : "btn-alt");
    b.textContent = label;
    b.onclick = () => openStudio(key);
    tabs.appendChild(b);
  }
  if (state.user) {
    const out = document.createElement("button");
    out.type = "button"; out.className = "btn btn-sm btn-primary logout-btn";
    out.innerHTML = iconBtn("logout", "Esci");
    out.setAttribute("aria-label", "Esci dall'account");
    out.onclick = () => performLogout(out);
    tabs.appendChild(out);
  }
  card.insertBefore(tabs, body);
  if (tab === "sito") renderStudioSite(body);
  else if (tab === "pagine") renderStudioPages(body);
  else if (tab === "eventi") renderStudioEvents(body);
  else if (tab === "dati") renderStudioStats(body);
  else if (tab === "versioni") renderStudioVersions(body);
  else if (tab === "registro") renderStudioLogs(body);
  else if (tab === "passaggio") renderStudioHandover(body);
  else renderStudioBackup(body);
}
/* Gestione foto carosello home (config.carosello, nella bozza del sito).
   Chi può modificare il sito (super o revisore con permessi) può gestirle. */
function renderCarouselAdmin(body, cfg) {
  const list = body.querySelector("[data-carousel-list]");
  const note = body.querySelector("[data-carousel-note]");
  const addBtn = body.querySelector("[data-carousel-add]");
  if (!list || !addBtn) return;
  if (!Array.isArray(cfg.carosello)) cfg.carosello = [];
  const refresh = () => {
    list.innerHTML = "";
    if (!cfg.carosello.length) {
      list.innerHTML = `<div class="empty">Nessuna foto caricata: in home scorrono
        le copertine delle opere in evidenza (o il segnaposto della scuola).</div>`;
    }
    cfg.carosello.forEach((item, i) => {
      const row = document.createElement("div");
      row.className = "carousel-admin-row";
      row.innerHTML = `
        ${item.tipo === "video"
          ? `<video class="carousel-admin-thumb" src="${escapeHtml(safeUrl(item.src))}" controls muted preload="metadata" playsinline title="Anteprima video"></video>`
          : `<img class="carousel-admin-thumb" src="${escapeHtml(safeUrl(thumbSrc(item)))}"${corsAttr(thumbSrc(item))}${thumbFallback(item)} alt="" loading="lazy" decoding="async" fetchpriority="low" />`}
        <span class="carousel-admin-fields">
          <small class="media-caption">${icon("check")} Caricato ✓${item.nome ? " · " + escapeHtml(item.nome) : ""}</small>
          <input type="text" data-car-titolo value="${escapeHtml(item.titolo || "")}"
            placeholder="Titolo sulla foto" aria-label="Titolo foto ${i + 1}" />
          <input type="text" data-car-testo value="${escapeHtml(item.testo || "")}"
            placeholder="Testo breve (facoltativo)" aria-label="Testo foto ${i + 1}" />
        </span>
        <span class="row carousel-admin-tools">
          <button type="button" class="icon-btn icon-btn-sm" data-car-up ${i === 0 ? "disabled" : ""}
            title="Sposta prima" aria-label="Sposta foto prima">${iconBtn("chevUp", "Su")}</button>
          <button type="button" class="icon-btn icon-btn-sm" data-car-down ${i === cfg.carosello.length - 1 ? "disabled" : ""}
            title="Sposta dopo" aria-label="Sposta foto dopo">${iconBtn("chevDown", "Giù")}</button>
          <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-car-del
            title="Elimina foto" aria-label="Elimina foto dal carosello">${iconBtn("trash", "Elimina")}</button>
        </span>`;
      const saveField = (key) => (e) => {
        pushUndo(); item[key] = e.target.value.trim();
        renderBlocks(); scheduleSaveDraft();
      };
      row.querySelector("[data-car-titolo]").onchange = saveField("titolo");
      row.querySelector("[data-car-testo]").onchange = saveField("testo");
      row.querySelector("[data-car-up]").onclick = () => {
        mutateDraft(() => { [cfg.carosello[i - 1], cfg.carosello[i]] =
          [cfg.carosello[i], cfg.carosello[i - 1]]; });
        renderCarouselAdmin(body, cfg);
      };
      row.querySelector("[data-car-down]").onclick = () => {
        mutateDraft(() => { [cfg.carosello[i + 1], cfg.carosello[i]] =
          [cfg.carosello[i], cfg.carosello[i + 1]]; });
        renderCarouselAdmin(body, cfg);
      };
      row.querySelector("[data-car-del]").onclick = async () => {
        if (!await confirmDialog("Togliere questa foto dal carosello home? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
        trashAdd("carosello", item.titolo || item.nome || "Foto carosello", { media: item });
        mutateDraft(() => { cfg.carosello.splice(i, 1); });
        renderCarouselAdmin(body, cfg);
      };
      list.appendChild(row);
    });
    if (note) note.textContent = cfg.carosello.length
      ? cfg.carosello.length + " foto nel carosello (bozza: Pubblica per renderle visibili a tutti)."
      : "";
  };
  addBtn.onclick = async () => {
    try {
      const medias = await pickMultipleAndUpload(showUploadProgress, "all");
      if (!medias.length) return;
      mutateDraft(() => {
        for (const m of medias) {
          cfg.carosello.push({ id: uid("car"), src: m.src, thumb: m.thumb || "", tipo: m.tipo, nome: m.nome || "",
            titolo: mediaCaption(m), testo: "" });
        }
      });
      toast(medias.length + " media aggiunti al carosello in ordine (bozza).");
      renderCarouselAdmin(body, cfg);
    } catch (e) { toast("Errore: " + e.message); }
    finally { hideUploadProgress(); }
  };
  refresh();
}
function renderStudioSite(body) {
  const cfg = state.siteDraft;
  const dis = isSuper() ? "" : "disabled";
  body.innerHTML = `
    ${isSuper() ? "" : `<div class="warn">Come revisore puoi modificare annunci ed esposizione secondo i tuoi permessi; impostazioni generali riservate al super amministratore.</div>`}
    <div class="grid3">
      <label class="field"><span>Nome sito</span>
        <input type="text" data-nome value="${escapeHtml(cfg.nome_sito)}" ${dis} /></label>
      <label class="field"><span>Tema</span><select data-tema ${dis}>
        <option value="chiaro" ${cfg.tema !== "scuro" ? "selected" : ""}>Chiaro</option>
        <option value="scuro" ${cfg.tema === "scuro" ? "selected" : ""}>Scuro</option></select></label>
      <label class="field"><span>Font principale (Google Fonts)</span><select data-font ${dis}>
        ${GOOGLE_FONTS.map((f) => `<option value="${f}" ${cfg.font === f ? "selected" : ""}>${f}</option>`).join("")}
      </select></label>
    </div>
    <div class="grid3">
      <label class="field"><span>Colore primario</span>
        <input type="color" data-col-primario value="${escapeHtml(cfg.colori.primario)}" ${dis} /></label>
      <label class="field"><span>Colore secondario</span>
        <input type="color" data-col-secondario value="${escapeHtml(cfg.colori.secondario)}" ${dis} /></label>
      <label class="field"><span>Colore terziario</span>
        <input type="color" data-col-terziario value="${escapeHtml(cfg.colori.terziario)}" ${dis} /></label>
    </div>
    <label class="field"><span>Testo piè di pagina</span>
      <input type="text" data-footer value="${escapeHtml(cfg.footer || "")}" ${dis} /></label>
    <label class="field"><span>Sicurezza predefinita</span>
      <textarea data-sicurezza rows="2" ${dis}>${escapeHtml(cfg.sicurezza_default || "")}</textarea></label>
    <label class="field"><span>Link piè di pagina (uno per riga: Etichetta | https://…)</span>
      <textarea data-footer-links rows="3" ${dis}>${escapeHtml((cfg.footer_links || [])
        .map((l) => l.etichetta + " | " + l.url).join("\n"))}</textarea></label>
    <section class="carousel-admin" aria-label="Foto carosello home">
      <h3 class="section-title">Carosello home</h3>
      <p class="muted small">Foto grandi in cima alla home. Se carichi foto qui,
      il carosello le alterna con le copertine delle opere pubblicate (in evidenza prima); senza foto admin usa solo le opere in
      evidenza. Ordina con Su/Giù, poi Pubblica sito.</p>
      <div data-carousel-list class="carousel-admin-list"></div>
      <div class="row">
        <button type="button" class="btn btn-sm btn-yellow" data-carousel-add title="Aggiungi foto e video (selezione multipla)">${icon("gallery")}<span>Foto/Video</span></button>
        <span class="muted small" data-carousel-note></span>
      </div>
    </section>
    <div class="row between">
      <button type="button" class="btn btn-alt" data-restore-default ${dis}>↺ Ripristina default</button>
      <span class="row">
        <button type="button" class="btn btn-yellow" data-save-draft>Salva bozza</button>
        <button type="button" class="btn btn-primary" data-publish>Pubblica sito</button>
      </span>
    </div>
    <p class="muted small">Le modifiche vanno nella bozza: usa Anteprima nella barra in alto, poi Pubblica.
    Ogni pubblicazione conserva una versione (ultime 10).</p>`;
  const apply = () => {
    if (!isSuper()) return;
    pushUndo();
    cfg.nome_sito = migrateSiteName(body.querySelector("[data-nome]").value);
    cfg.tema = body.querySelector("[data-tema]").value;
    cfg.font = body.querySelector("[data-font]").value;
    cfg.colori = {
      primario: body.querySelector("[data-col-primario]").value,
      secondario: body.querySelector("[data-col-secondario]").value,
      terziario: body.querySelector("[data-col-terziario]").value
    };
    cfg.footer = body.querySelector("[data-footer]").value;
    cfg.sicurezza_default = body.querySelector("[data-sicurezza]").value.trim();
    cfg.footer_links = body.querySelector("[data-footer-links]").value
      .split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
        const [etichetta, url] = l.split("|").map((s) => (s || "").trim());
        return { etichetta: etichetta || url, url: url || etichetta };
      }).filter((l) => /^https?:\/\//i.test(l.url) || l.url.startsWith("#"));
    renderAll(); scheduleSaveDraft();
  };
  renderCarouselAdmin(body, cfg);
  body.querySelectorAll("input,select,textarea").forEach((el) => {
    if (!el.closest(".carousel-admin")) el.onchange = apply;
  });
  body.querySelector("[data-save-draft]").onclick = async () => {
    apply(); await saveSiteDraft(true);
  };
  body.querySelector("[data-publish]").onclick = async () => { apply(); await publishSite(); };
  const restore = body.querySelector("[data-restore-default]");
  if (restore) restore.onclick = async () => {
    if (!await confirmDialog("Ripristinare la configurazione predefinita nella bozza?")) return;
    pushUndo();
    state.siteDraft = defaultSiteConfig();
    state.pageId = state.siteDraft.pagine[0].id;
    renderAll(); scheduleSaveDraft(); openStudio("sito");
    toast("Default ripristinato nella bozza (non ancora pubblicato).");
  };
}
function renderStudioEvents(body) {
  const cfg = state.siteDraft;
  cfg.eventi = Array.isArray(cfg.eventi) ? cfg.eventi : [];
  const published = state.tutorials.filter((t) => t.pubblico);
  body.innerHTML = `
    <p class="muted small">Attività e mostre della scuola: compaiono in home e nel blocco
    “Calendario eventi”. Le modifiche vanno nella bozza del sito: poi Pubblica.</p>
    <div class="grid2">
      <label class="field"><span>Titolo evento *</span>
        <input type="text" data-ev-titolo placeholder="Es. Mostra di fine anno" /></label>
      <label class="field"><span>Data</span><input type="date" data-ev-data /></label>
      <label class="field"><span>Ora</span><input type="time" data-ev-ora /></label>
      <label class="field"><span>Luogo</span>
        <input type="text" data-ev-luogo list="ev-luoghi"
          placeholder="Es. Via Mario Greppi 18, 28100 Novara (NO)" />
        <datalist id="ev-luoghi">
          <option value="Via Mario Greppi 18, 28100 Novara (NO)"></option>
          <option value="Liceo Casorati · sede di Romagnano Sesia"></option>
          <option value="Laboratorio di Scultura"></option>
          <option value="Aula Magna"></option>
        </datalist></label>
      <label class="field"><span>Opera collegata (per QR mostra)</span>
        <select data-ev-tutorial><option value="">— Nessuna —</option>
        ${published.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.pubblico.titolo || "Senza titolo")}</option>`).join("")}
        </select></label>
    </div>
    <label class="field"><span>Descrizione</span>
      <textarea data-ev-descrizione rows="2"></textarea></label>
    <div class="row between">
      <button type="button" class="btn btn-yellow" data-ev-add>+ Aggiungi evento</button>
      <button type="button" class="btn btn-primary" data-ev-publish>Pubblica sito</button>
    </div>
    <h3 class="section-title">Eventi in bozza (${cfg.eventi.length})</h3>
    <div data-ev-list style="display:flex;flex-direction:column;gap:.5rem"></div>`;
  const list = body.querySelector("[data-ev-list]");
  const renderList = () => {
    list.innerHTML = "";
    const events = [...cfg.eventi].sort((a, b) => String(a.data || "").localeCompare(String(b.data || "")));
    if (!events.length) list.innerHTML = `<div class="empty">Nessun evento.</div>`;
    for (const ev of events) {
      const row = document.createElement("div");
      row.className = "list-item";
      row.innerHTML = `<span class="mono small"><strong>${escapeHtml(ev.titolo)}</strong><br />
        ${escapeHtml(ev.data || "—")}${ev.ora ? " · " + escapeHtml(ev.ora) : ""}
        ${ev.luogo ? " · " + escapeHtml(ev.luogo) : ""}</span>
        <span class="row">
          <button type="button" class="btn btn-sm btn-alt" data-ev-edit>${icon("pencil")}<span>Modifica</span></button>
          <button type="button" class="btn btn-sm btn-primary" data-ev-del>${icon("trash")}<span>Elimina</span></button>
        </span>`;
      row.querySelector("[data-ev-del]").onclick = async () => {
        if (!await confirmDialog("Eliminare l'evento “" + ev.titolo + "”? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
        trashAdd("evento", ev.titolo, { evento: ev });
        mutateDraft(() => { cfg.eventi = cfg.eventi.filter((x) => x.id !== ev.id); });
        openStudio("eventi");
      };
      row.querySelector("[data-ev-edit]").onclick = () => {
        body.querySelector("[data-ev-titolo]").value = ev.titolo || "";
        body.querySelector("[data-ev-data]").value = ev.data || "";
        body.querySelector("[data-ev-ora]").value = ev.ora || "";
        body.querySelector("[data-ev-luogo]").value = ev.luogo || "";
        body.querySelector("[data-ev-descrizione]").value = ev.descrizione || "";
        body.querySelector("[data-ev-tutorial]").value = ev.tutorial_id || "";
        body.querySelector("[data-ev-add]").textContent = "Salva modifiche";
        body.querySelector("[data-ev-add]").dataset.editId = ev.id;
        body.querySelector("[data-ev-titolo]").focus();
      };
      list.appendChild(row);
    }
  };
  renderList();
  body.querySelector("[data-ev-add]").onclick = (e) => {
    const titolo = body.querySelector("[data-ev-titolo]").value.trim();
    if (!titolo) return toast("Il titolo dell'evento è obbligatorio.");
    const data = {
      titolo,
      data: body.querySelector("[data-ev-data]").value,
      ora: body.querySelector("[data-ev-ora]").value,
      luogo: body.querySelector("[data-ev-luogo]").value.trim(),
      descrizione: body.querySelector("[data-ev-descrizione]").value.trim(),
      tutorial_id: body.querySelector("[data-ev-tutorial]").value
    };
    const editId = e.currentTarget.dataset.editId;
    mutateDraft(() => {
      if (editId) {
        const i = cfg.eventi.findIndex((x) => x.id === editId);
        if (i >= 0) cfg.eventi[i] = { ...cfg.eventi[i], ...data };
      } else cfg.eventi.push({ id: uid("evt"), ...data });
    });
    toast(editId ? "Evento aggiornato nella bozza." : "Evento aggiunto alla bozza.");
    openStudio("eventi");
  };
  body.querySelector("[data-ev-publish]").onclick = publishSite;
}

/* ===== Studio: quota piano gratuito + autodiagnosi schema =====
   Quota: dal client si puo' contare cosa c'e' nel bucket media
   (se le policy lo permettono) e i media citati nelle opere.
   Egress/cache e uso totale del progetto NON sono visibili dal
   sito: vanno letti nella dashboard Supabase (Usage). Qui non si
   inventano numeri: se un dato non si puo' leggere, lo si dice. */
function collectReferencedMedia() {
  const urls = new Set();
  const scan = (obj) => {
    if (!obj) return;
    const txt = typeof obj === "string" ? obj : JSON.stringify(obj);
    for (const m of txt.matchAll(/https?:\/\/[^\s"'\\]+/g)) {
      const u = m[0].replace(/[),.]+$/, "");
      if (/\.(mp4|mov|m4v|webm|jpe?g|png|webp|gif|heic)(\?|$)/i.test(u)) urls.add(u);
    }
  };
  for (const t of state.tutorials) { scan(t.pubblico); scan(t.bozza); }
  scan(activeConfig().carosello);
  const list = [...urls].sort();
  return { total: list.length, list,
    videos: list.filter((u) => /\.(mp4|mov|m4v|webm)(\?|$)/i.test(u)),
    photos: list.filter((u) => !/\.(mp4|mov|m4v|webm)(\?|$)/i.test(u)).length };
}
async function listBucketMedia() {
  /* Elenco bucket media (cartelle = utenti). Solo lettura, max
     20 cartelle x 100 file: oltre, si dichiara parziale. */
  const out = []; let partial = false;
  const root = await state.sb.storage.from("media").list("", { limit: 100 });
  if (root.error) throw root.error;
  const folders = (root.data || []).filter((x) => !x.metadata);
  for (const f of (root.data || []).filter((x) => x.metadata)) out.push({ path: f.name, size: f.metadata.size || 0, created: f.created_at || f.updated_at || null });
  if (folders.length > 20) partial = true;
  for (const folder of folders.slice(0, 20)) {
    const r = await state.sb.storage.from("media").list(folder.name, { limit: 100 });
    if (r.error) { partial = true; continue; }
    if ((r.data || []).length >= 100) partial = true;
    for (const f of r.data || []) if (f.metadata)
      out.push({ path: folder.name + "/" + f.name, size: f.metadata.size || 0, created: f.created_at || f.updated_at || null });
  }
  return { files: out, partial };
}
/* Pulizia media orfani: file nel bucket non citati da nessuna opera
   (pubblico+bozza), configurazione sito (pubblica+bozza+versioni)
   o cestino locale. Protezioni: file degli ultimi 7 giorni mai
   elencati (potrebbero essere appena caricati e non ancora salvati
   in un'opera); prima di cancellare si rileggono i riferimenti dal
   database e si cancella solo ciò che resta orfano; cancellazione
   solo super (policy sezione 11 di schema.sql). */
function referencedMediaPaths(objects) {
  const paths = new Set();
  const scan = (obj) => {
    if (!obj) return;
    const txt = typeof obj === "string" ? obj : JSON.stringify(obj);
    for (const m of txt.matchAll(/\/object\/public\/media\/([^"'\\\s]+)/g)) {
      try { paths.add(decodeURIComponent(m[1].split("?")[0])); }
      catch (_) { paths.add(m[1].split("?")[0]); }
    }
  };
  (objects || []).forEach(scan);
  return paths;
}
function localReferencedPaths() {
  let trash = [];
  try { trash = JSON.parse(localStorage.getItem(TRASH_KEY) || "[]"); } catch (_) {}
  return referencedMediaPaths([
    ...state.tutorials.flatMap((t) => [t.pubblico, t.bozza]),
    state.sitePublic, state.siteDraft, trash]);
}
async function freshReferencedPaths() {
  const [tut, cfg, ver] = await Promise.all([
    state.sb.from("tutorials").select("pubblico,bozza"),
    state.sb.from("site_config").select("config"),
    state.sb.from("site_versions").select("config")]);
  if (tut.error || cfg.error || ver.error)
    throw new Error("riferimenti non rileggibili dal database");
  let trash = [];
  try { trash = JSON.parse(localStorage.getItem(TRASH_KEY) || "[]"); } catch (_) {}
  return referencedMediaPaths([
    ...(tut.data || []).flatMap((t) => [t.pubblico, t.bozza]),
    ...(cfg.data || []).map((r) => r.config),
    ...(ver.data || []).map((r) => r.config),
    state.siteDraft, trash]);
}
function orphanMedia(files, referenced) {
  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const orphans = [], recent = [];
  for (const f of files) {
    if (referenced.has(f.path)) continue;
    const created = f.created ? new Date(f.created).getTime() : 0;
    if (created > weekAgo) recent.push(f); else orphans.push(f);
  }
  orphans.sort((a, b) => b.size - a.size);
  return { orphans, recent };
}
async function renderStudioQuota(el) {
  if (!el) return;
  const ref = collectReferencedMedia();
  let bucketHtml = `<p class="muted small">Lettura bucket media…</p>`;
  el.innerHTML = `<h3 class="section-title">Spazio e quota (piano gratuito)</h3>
    <div class="warn">Limiti gratuiti da ricordare: circa <strong>1 GB</strong> di
    Storage e <strong>5 GB</strong> di egress cache al mese. I file originali
    (fino a 50 MB) riempiono in fretta: consigliato <strong>sotto 15 MB</strong>
    per file. L'egress reale si vede solo in Supabase → Usage, non da qui.</div>
    <p class="muted small">Media citati nelle opere a te visibili:
    <strong>${ref.total}</strong> (${ref.photos} foto · ${ref.videos.length} video).</p>
    <div data-quota-bucket>${bucketHtml}</div>`;
  const box = el.querySelector("[data-quota-bucket]");
  if (!state.sb) { box.innerHTML = `<p class="muted small">Supabase non collegato: uso bucket non leggibile.</p>`; return; }
  try {
    const { files, partial } = await listBucketMedia();
    const bytes = files.reduce((n, f) => n + f.size, 0);
    const pct = Math.min(100, bytes / (1024 * 1024 * 1024) * 100);
    const big = [...files].sort((a, b) => b.size - a.size)
      .filter((f) => /\.(mp4|mov|m4v|webm)$/i.test(f.path)).slice(0, 10);
    box.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><strong>${files.length}${partial ? "+" : ""}</strong><span>File nel bucket media${partial ? " (elenco parziale)" : ""}</span></div>
        <div class="stat-card"><strong>${formatFileSize(bytes)}</strong><span>Storage usato (stima da elenco)</span></div>
        <div class="stat-card"><strong>${pct.toFixed(1)}%</strong><span>di circa 1 GB gratuito</span></div>
      </div>
      ${pct > 70 ? `<div class="warn">Storage oltre il 70%: archivia o rimuovi i video grandi qui sotto prima che i caricamenti si blocchino.</div>` : ""}
      <h4 class="section-title">Video più grandi (pulizia manuale, nessuna cancellazione automatica)</h4>
      ${big.length ? big.map((f) => `<div class="list-item">
          <span class="mono small">${escapeHtml(f.path)}</span>
          <span class="mono small">${formatFileSize(f.size)}</span></div>`).join("")
        : `<div class="empty">Nessun video nel bucket.</div>`}
      <p class="muted small">Per liberare spazio: elimina o sostituisci l'opera che usa il video,
      poi rimuovi il file da Supabase → Storage → media. Qui si elenca soltanto.</p>
      <div data-orphans></div>`;
    renderOrphans(box.querySelector("[data-orphans]"), files, partial, el);
  } catch (e) {
    box.innerHTML = `<p class="muted small">Uso bucket non leggibile dal sito
      (${escapeHtml(e.message || e)}): controlla Supabase → Storage / Usage.
      I conteggi dei media citati qui sopra restano validi.</p>
      ${ref.videos.length ? `<h4 class="section-title">Video citati nelle opere (dimensione ignota)</h4>` +
        ref.videos.slice(0, 10).map((u) => `<div class="list-item"><span class="mono small">${escapeHtml(u.split("/").pop())}</span></div>`).join("") : ""}`;
  }
}
function renderOrphans(box, files, partial, quotaEl) {
  if (!box) return;
  const { orphans, recent } = orphanMedia(files, localReferencedPaths());
  const totalSize = orphans.reduce((n, f) => n + f.size, 0);
  const typeOf = (path) => /\.(mp4|mov|m4v|webm)$/i.test(path) ? "Video"
    : /\.(jpe?g|png|webp|gif|heic)$/i.test(path) ? "Foto" : "File";
  box.innerHTML = `
    <h4 class="section-title">${icon("trash")} Pulizia media orfani</h4>
    <p class="muted small">File nel bucket non citati da nessuna opera o dalla
    configurazione del sito. I file degli ultimi 7 giorni sono protetti
    (${recent.length} non elencati: potrebbero non essere ancora salvati in un'opera).
    Prima di eliminare, i riferimenti vengono ricontrollati dal database:
    viene cancellato solo ciò che risulta ancora orfano.
    ${partial ? "Elenco bucket parziale." : ""}</p>
    ${orphans.length ? `
      <p class="mono small"><strong>${orphans.length}</strong> file orfani ·
      <strong>${formatFileSize(totalSize)}</strong> recuperabili</p>
      <div data-orphan-list>${orphans.map((f) => `
        <label class="list-item orphan-item">
          <input type="checkbox" data-orphan value="${escapeHtml(f.path)}" />
          <span class="mono small orphan-path">${escapeHtml(f.path)}</span>
          <span class="tag">${typeOf(f.path)}</span>
          <span class="mono small">${formatFileSize(f.size)}</span>
        </label>`).join("")}</div>
      ${isSuper() ? `<div class="row" style="margin-top:.6rem">
        <button type="button" class="btn btn-sm btn-alt" data-orphan-all>${icon("check")}<span>Seleziona tutti</span></button>
        <button type="button" class="btn btn-sm btn-yellow" data-orphan-delete>${icon("trash")}<span>Elimina selezionati</span></button>
      </div>` : `<p class="muted small">Solo il super amministratore può eliminare i file orfani.</p>`}`
    : `<div class="empty">Nessun file orfano: tutto ciò che è nel bucket è usato.</div>`}`;
  const allBtn = box.querySelector("[data-orphan-all]");
  if (allBtn) allBtn.onclick = () =>
    box.querySelectorAll("[data-orphan]").forEach((c) => c.checked = true);
  const delBtn = box.querySelector("[data-orphan-delete]");
  if (delBtn) delBtn.onclick = async () => {
    const chosen = [...box.querySelectorAll("[data-orphan]:checked")].map((c) => c.value);
    if (!chosen.length) { toast("Seleziona almeno un file orfano."); return; }
    const size = orphans.filter((f) => chosen.includes(f.path))
      .reduce((n, f) => n + f.size, 0);
    const ok = await confirmDialog(
      `Eliminare definitivamente ${chosen.length} file orfani (${formatFileSize(size)})? ` +
      "Non sono citati da nessuna opera o configurazione. L'operazione non si può annullare.");
    if (!ok) return;
    delBtn.disabled = true;
    try {
      /* Ricontrollo fresco dal database: cancella solo chi è ancora orfano. */
      const fresh = await freshReferencedPaths();
      const safe = chosen.filter((path) => !fresh.has(path));
      const skipped = chosen.length - safe.length;
      if (!safe.length) {
        toast("Nessun file eliminato: risultano tutti usati al ricontrollo.");
        renderStudioQuota(quotaEl); return;
      }
      const { data, error } = await state.sb.storage.from("media").remove(safe);
      if (error) throw error;
      const removed = (data || []).length;
      if (removed < safe.length)
        toast(`Eliminati ${removed} su ${safe.length}. Se mancano permessi, esegui la sezione 11 di supabase/schema.sql.`);
      else toast(`Eliminati ${removed} file orfani${skipped ? ` · ${skipped} saltati perché usati` : ""} ✓`);
      renderStudioQuota(quotaEl);
    } catch (e) {
      toast("Eliminazione non riuscita: " + (e.message || e));
      delBtn.disabled = false;
    }
  };
}
async function renderStudioSelfCheck(el) {
  if (!el) return;
  el.innerHTML = `<h3 class="section-title">Autodiagnosi database</h3>
    <p class="muted small">Verifica in corso…</p>`;
  if (!state.sb) { el.innerHTML += `<p class="muted small">Supabase non collegato.</p>`; return; }
  const probe = async (table, cols) => {
    const { error } = await state.sb.from(table).select(cols).limit(1);
    if (!error) return { ok: true, note: "raggiungibile" };
    const msg = String(error.message || error);
    if (/permission|row-level|42501/i.test(msg + error.code))
      return { ok: true, note: "esiste, accesso limitato da RLS (normale)" };
    return { ok: false, note: msg };
  };
  const checks = [
    ["Vista pubblicati", () => probe("pubblicati", "id"), "sezione 4 di supabase/schema.sql"],
    ["Vista tutorial_stats con bookmarks_count", () => probe("tutorial_stats", "tutorial_id,likes_count,comments_count,bookmarks_count"), "sezione 8 o 9 di supabase/schema.sql"],
    ["Tabella profiles (laureato, permessi)", () => probe("profiles", "id,approvato,ruolo,laureato,permessi"), "sezioni 1 e 6"],
    ["Tabella tutorials (in_evidenza, aggiornato)", () => probe("tutorials", "id,bozza,pubblico,stato,in_evidenza,aggiornato"), "sezioni 1 e 6"],
    ["Tabella tutorial_comments", () => probe("tutorial_comments", "id"), "sezioni 1 e 6"],
    ["Tabella tutorial_likes", () => probe("tutorial_likes", "tutorial_id,user_id"), "sezione 9"],
    ["Tabella tutorial_bookmarks", () => probe("tutorial_bookmarks", "tutorial_id,user_id"), "sezione 9"],
    ["Tabella notifications", () => probe("notifications", "id"), "sezioni 1 e 6"],
    ["Tabella site_config", () => probe("site_config", "id"), "sezioni 1 e 6"],
    ["Tabella site_versions", () => probe("site_versions", "id"), "sezioni 1 e 6"],
    ["Tabella audit_logs", () => probe("audit_logs", "id"), "sezioni 1 e 6"],
    ["Tabella edit_locks", () => probe("edit_locks", "id"), "sezioni 1 e 6"],
    ["Bucket Storage media", async () => {
        const { error } = await state.sb.storage.from("media").list("", { limit: 1 });
        return error ? { ok: false, note: error.message } : { ok: true, note: "raggiungibile" };
      }, "sezione 7 (Storage)"],
  ];
  const rows = [];
  for (const [label, fn, fix] of checks) {
    let r; try { r = await fn(); } catch (e) { r = { ok: false, note: String(e.message || e) }; }
    rows.push(`<div class="list-item"><span class="mono small">
      ${r.ok ? "✓" : "✗"} <strong>${escapeHtml(label)}</strong> · ${escapeHtml(r.note)}</span>
      ${r.ok ? "" : `<span class="mono small">Esegui: ${escapeHtml(fix)} in Supabase → SQL Editor → Run, poi ricarica.</span>`}
      </div>`);
  }
  const bad = rows.filter((r) => r.includes("✗")).length;
  el.innerHTML = `<h3 class="section-title">Autodiagnosi database</h3>
    ${bad ? `<div class="warn">${bad} controlli falliti: esegui le sezioni indicate di
      supabase/schema.sql in Supabase → SQL Editor (sono idempotenti, non cancellano dati).</div>`
      : `<p class="muted small">Tutti i controlli superati. Le funzioni RPC (modera, gestisci,
        pubblica_sito, imposta_evidenza) non sono verificabili dal client senza eseguirle:
        se una fallisce, riesegui la sezione 5.</p>`}
    ${rows.join("")}`;
}

async function renderStudioStats(body) {
  body.innerHTML = `<p class="muted small">Caricamento dati…</p>`;
  const stats = [
    ["Tutorial totali (visibili a te)", state.tutorials.length],
    ["Pubblicati", state.tutorials.filter((t) => t.pubblico).length],
    ["In attesa di revisione", state.tutorials.filter((t) => t.stato === "attesa").length],
    ["Bozze", state.tutorials.filter((t) => t.stato === "bozza").length],
    ["In evidenza", state.tutorials.filter((t) => t.in_evidenza).length],
    ["Like totali", state.tutorials.reduce((n, t) => n + (t.likes_count || 0), 0)],
    ["Commenti totali", state.tutorials.reduce((n, t) => n + (t.comments_count || 0), 0)],
    ["Salvataggi totali", state.tutorials.reduce((n, t) => n + (t.bookmarks_count || 0), 0)],
    ["Eventi in calendario", (activeConfig().eventi || []).length],
    ["Pagine del sito", activeConfig().pagine.length]
  ];
  let usersHtml = "";
  if (isSuper() && state.sb) {
    const { data, error } = await state.sb.from("profiles").select("id,approvato,ruolo,laureato");
    if (!error && data) {
      stats.push(["Utenti registrati", data.length],
        ["Utenti approvati", data.filter((u) => u.approvato).length],
        ["In attesa di approvazione", data.filter((u) => !u.approvato).length],
        ["Revisori", data.filter((u) => u.ruolo === "revisore").length],
        ["Laureati", data.filter((u) => u.laureato).length]);
    } else usersHtml = `<p class="muted small">Dati utenti non leggibili con i permessi attuali.</p>`;
  } else if (!isSuper()) {
    usersHtml = `<p class="muted small">I dati sugli utenti sono visibili solo al super amministratore; qui vedi i dati dei contenuti a te accessibili.</p>`;
  }
  const byCategory = Object.entries(CATEGORIES).map(([k, v]) =>
    [v.label, state.tutorials.filter((t) => t.pubblico?.categoria === k).length]);
  const top = [...state.tutorials].filter((t) => t.pubblico)
    .sort((a, b) => (b.likes_count || 0) + (b.bookmarks_count || 0) -
                    ((a.likes_count || 0) + (a.bookmarks_count || 0))).slice(0, 5);
  body.innerHTML = `
    <div class="stats-grid">
      ${stats.map(([label, value]) => `<div class="stat-card">
        <strong>${value}</strong><span>${escapeHtml(label)}</span></div>`).join("")}
    </div>
    ${usersHtml}
    <h3 class="section-title">Opere pubblicate per categoria</h3>
    <div class="row">${byCategory.map(([label, n]) =>
      `<span class="tag tag-blue">${escapeHtml(label)} · ${n}</span>`).join("")}</div>
    <h3 class="section-title">Più apprezzate</h3>
    ${top.length ? top.map((t, i) => `<div class="list-item">
        <span class="mono small"><strong>${i + 1}. ${escapeHtml(t.pubblico.titolo || "Senza titolo")}</strong></span>
        <span class="mono small">♥ ${t.likes_count || 0} · ★ ${t.bookmarks_count || 0} · 💬 ${t.comments_count || 0}</span>
      </div>`).join("") : `<div class="empty">Nessuna opera pubblicata.</div>`}
    <div data-studio-quota></div><div data-studio-selfcheck></div>`;
  renderStudioQuota(body.querySelector("[data-studio-quota]"));
  renderStudioSelfCheck(body.querySelector("[data-studio-selfcheck]"));
}
function renderStudioPages(body) {
  const cfg = state.siteDraft;
  body.innerHTML = `<div class="row">
      ${isSuper() ? `<button type="button" class="btn btn-sm btn-yellow" data-add-page>+ Nuova pagina</button>
      <select data-block-type>${Object.entries(BLOCK_TYPES)
        .map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
      <button type="button" class="btn btn-sm btn-blue" data-add-block>+ Aggiungi blocco</button>` : ""}
      <button type="button" class="btn btn-sm btn-alt" data-drag-toggle>
        Trascinamento + griglia 24px: ${state.dragMode ? "ON" : "OFF"}</button>
    </div>
    <div data-pages style="display:flex;flex-direction:column;gap:.6rem"></div>
    <h3 class="section-title">Blocchi della pagina corrente: ${escapeHtml(currentPage()?.titolo || "")}</h3>
    <div data-blocks style="display:flex;flex-direction:column;gap:.5rem"></div>`;
  const pagesWrap = body.querySelector("[data-pages]");
  for (const p of cfg.pagine) {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `<span class="row">
        <strong>${escapeHtml(p.titolo)}</strong>
        <span class="mono small muted">${p.blocchi.length} blocchi</span>
        ${p.id === currentPage()?.id ? `<span class="tag tag-yellow">Corrente</span>` : ""}
      </span>
      <span class="row">
        <label class="mono small"><input type="checkbox" data-menu ${p.menu !== false ? "checked" : ""}
          ${isSuper() ? "" : "disabled"} /> Nel menu</label>
        <button type="button" class="btn btn-sm btn-alt" data-open>Apri</button>
        ${isSuper() ? `<button type="button" class="btn btn-sm btn-alt" data-rename>Rinomina</button>
        <button type="button" class="icon-btn icon-btn-danger" data-del-page title="Elimina pagina" aria-label="Elimina pagina">${iconBtn("trash", "Elimina")}</button>` : ""}
      </span>`;
    row.querySelector("[data-open]").onclick = () => {
      state.pageId = p.id; state.selectedBlockId = null; renderAll(); openStudio("pagine");
    };
    row.querySelector("[data-menu]").onchange = (e) =>
      mutateDraft(() => p.menu = e.target.checked);
    const rename = row.querySelector("[data-rename]");
    if (rename) rename.onclick = async () => {
      const val = await confirmDialog("Titolo della pagina:", true, p.titolo);
      if (val?.trim()) { mutateDraft(() => p.titolo = val.trim()); openStudio("pagine"); }
    };
    const del = row.querySelector("[data-del-page]");
    if (del) del.onclick = async () => {
      if (cfg.pagine.length <= 1) return toast("Deve restare almeno una pagina.");
      if (!await confirmDialog("Eliminare la pagina “" + p.titolo + "”? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
      trashAdd("pagina", p.titolo, { pagina: p });
      mutateDraft(() => {
        cfg.pagine = cfg.pagine.filter((x) => x.id !== p.id);
        if (state.pageId === p.id) state.pageId = cfg.pagine[0].id;
      });
      openStudio("pagine");
    };
    pagesWrap.appendChild(row);
  }
  const blocksWrap = body.querySelector("[data-blocks]");
  (currentPage()?.blocchi || []).forEach((blk, i) => {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `<span class="mono small"><strong>${i + 1}. [${escapeHtml(BLOCK_TYPES[blk.tipo] || blk.tipo)}]</strong>
      ${escapeHtml(blk.contenuto?.titolo || blk.contenuto?.etichetta || "")}
      · livello ${blockLayerValue(blk, i)}
      ${blk.bloccato ? " · bloccato" : ""}${blk.visibile === false ? " · nascosto" : ""}</span>
      <span class="row">
        <button type="button" class="icon-btn" data-gear title="Proprietà" aria-label="Proprietà elemento">${iconBtn("settings", "Opzioni")}</button>
        <button type="button" class="icon-btn" data-vis title="${blk.visibile === false ? "Mostra" : "Nascondi"}" aria-label="${blk.visibile === false ? "Mostra elemento" : "Nascondi elemento"}">${iconBtn(blk.visibile === false ? "eyeOff" : "eye", blk.visibile === false ? "Mostra" : "Nascondi")}</button>
        <button type="button" class="icon-btn icon-btn-danger" data-del title="Elimina blocco" aria-label="Elimina blocco">${iconBtn("trash", "Elimina")}</button>
      </span>`;
    row.querySelector("[data-gear]").onclick = () => {
      if (!blockEditableByMe(blk)) return toast("Permesso insufficiente per questo blocco.");
      state.selectedBlockId = blk.id; closeModal(); renderAll(); openAdvancedPanel(blk);
    };
    row.querySelector("[data-vis]").onclick = () => {
      if (!blockEditableByMe(blk)) return toast("Permesso insufficiente per questo blocco.");
      mutateDraft(() => blk.visibile = blk.visibile === false);
      openStudio("pagine");
    };
    row.querySelector("[data-del]").onclick = async () => {
      if (!blockEditableByMe(blk)) return toast("Permesso insufficiente per questo blocco.");
      if (!await confirmDialog("Eliminare questo blocco? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
      trashAdd("elemento", (BLOCK_TYPES[blk.tipo] || blk.tipo) + " · " +
        (blk.contenuto?.titolo || blk.contenuto?.etichetta || "blocco"),
        { pagina_id: currentPage()?.id || "", blocco: blk });
      mutateDraft(() => {
        currentPage().blocchi = currentPage().blocchi.filter((b) => b.id !== blk.id);
      });
      openStudio("pagine");
    };
    blocksWrap.appendChild(row);
  });
  const addPage = body.querySelector("[data-add-page]");
  if (addPage) addPage.onclick = async () => {
    const val = await confirmDialog("Titolo della nuova pagina:", true, "Es. Scultura 2026");
    if (!val?.trim()) return;
    const page = { id: uid("page"), titolo: val.trim(), menu: true,
      blocchi: [emptyBlock("testo")] };
    page.blocchi[0].contenuto.titolo = val.trim();
    mutateDraft(() => { cfg.pagine.push(page); state.pageId = page.id; });
    openStudio("pagine");
  };
  const addBlock = body.querySelector("[data-add-block]");
  if (addBlock) addBlock.onclick = () => {
    const tipo = body.querySelector("[data-block-type]").value;
    const blk = emptyBlock(tipo);
    mutateDraft(() => {
      ensureLayers(currentPage());
      blk.livello = currentPage().blocchi.length + 1; /* nuovo blocco in primo piano */
      currentPage().blocchi.push(blk); state.selectedBlockId = blk.id;
    });
    openStudio("pagine");
  };
  body.querySelector("[data-drag-toggle]").onclick = () => {
    state.dragMode = !state.dragMode; renderAll(); openStudio("pagine");
  };
}
async function renderStudioVersions(body) {
  body.innerHTML = `<p class="muted small">Caricamento versioni…</p>`;
  const { data, error } = await state.sb.from("site_versions")
    .select("id,autore_email,creato").order("creato", { ascending: false }).limit(10);
  if (error) { body.innerHTML = `<p>Errore: ${escapeHtml(error.message)}</p>`; return; }
  state.versions = data || [];
  body.innerHTML = `<p class="muted small">Ultime 10 versioni pubblicate. Ripristinare copia la versione nella bozza: poi puoi pubblicarla.</p>
    <div data-list style="display:flex;flex-direction:column;gap:.5rem"></div>`;
  const list = body.querySelector("[data-list]");
  if (!state.versions.length) list.innerHTML = `<div class="empty">Nessuna versione salvata: pubblica il sito una prima volta.</div>`;
  for (const v of state.versions) {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `<span class="mono small"><strong>${escapeHtml(new Date(v.creato).toLocaleString("it-IT"))}</strong>
      · ${escapeHtml(v.autore_email || "")}</span>
      <button type="button" class="btn btn-sm btn-yellow" data-restore>Ripristina in bozza</button>`;
    row.querySelector("[data-restore]").onclick = async () => {
      if (!await confirmDialog("Copiare questa versione nella bozza? Le modifiche non pubblicate andranno perse (puoi annullare con Ctrl+Z).")) return;
      const { data: full, error: e2 } = await state.sb.from("site_versions")
        .select("config").eq("id", v.id).maybeSingle();
      if (e2 || !full) return toast("Errore: " + (e2?.message || "versione non trovata"));
      pushUndo();
      state.siteDraft = normalizeConfig(full.config);
      state.pageId = state.siteDraft.pagine[0]?.id;
      renderAll(); scheduleSaveDraft();
      toast("Versione copiata nella bozza.");
      openStudio("versioni");
    };
    list.appendChild(row);
  }
}
async function renderStudioLogs(body) {
  if (!canModerate()) {
    body.innerHTML = `<p class="muted">Registro visibile a revisori e super amministratore.</p>`;
    return;
  }
  body.innerHTML = `<p class="muted small">Caricamento registro…</p>`;
  const { data, error } = await state.sb.from("audit_logs")
    .select("*").order("creato", { ascending: false }).limit(100);
  if (error) { body.innerHTML = `<p>Errore: ${escapeHtml(error.message)}</p>`; return; }
  state.logs = data || [];
  body.innerHTML = state.logs.length
    ? state.logs.map((l) => `<div class="log-line">[${escapeHtml(new Date(l.creato).toLocaleString("it-IT"))}]
        ${escapeHtml(l.attore_email || "")} · <strong>${escapeHtml(l.azione)}</strong>:
        ${escapeHtml(l.dettaglio || "")}</div>`).join("")
    : `<div class="empty">Nessuna operazione registrata.</div>`;
}
/* Ripristino dal Cestino locale. Opere: tornano come bozza (il DB
   gratuito non permette di ricreare pubblico/autore originale da
   client: vanno ripubblicate; commenti/like non si recuperano).
   Elementi/pagine/eventi/carosello: tornano nella bozza del sito. */
async function trashRestore(entry) {
  const p = entry.payload || {};
  if (entry.tipo === "opera") {
    const contenuto = p.pubblico || p.bozza;
    if (!contenuto) throw new Error("copia opera vuota");
    const { error } = await state.sb.from("tutorials")
      .insert({ bozza: contenuto, stato: "bozza" });
    if (error) throw error;
    await loadTutorials(); renderAll();
    return "Opera ripristinata come bozza: controllala e ripubblicala.";
  }
  await loadSiteDraft();
  const cfg = state.siteDraft;
  if (entry.tipo === "elemento" && p.blocco) {
    const page = cfg.pagine.find((x) => x.id === p.pagina_id) || cfg.pagine[0];
    const blk = clone(p.blocco);
    if (page.blocchi.some((b) => b.id === blk.id)) blk.id = uid("blk");
    mutateDraft(() => { ensureLayers(page); blk.livello = page.blocchi.length + 1;
      page.blocchi.push(blk); state.pageId = page.id; state.selectedBlockId = blk.id; });
    return "Elemento ripristinato nella bozza del sito (poi Pubblica).";
  }
  if (entry.tipo === "pagina" && p.pagina) {
    const page = clone(p.pagina);
    if (cfg.pagine.some((x) => x.id === page.id)) page.id = uid("page");
    mutateDraft(() => { cfg.pagine.push(page); state.pageId = page.id; });
    return "Pagina ripristinata nella bozza del sito (poi Pubblica).";
  }
  if (entry.tipo === "evento" && p.evento) {
    cfg.eventi = Array.isArray(cfg.eventi) ? cfg.eventi : [];
    const ev = clone(p.evento);
    if (cfg.eventi.some((x) => x.id === ev.id)) ev.id = uid("evt");
    mutateDraft(() => cfg.eventi.push(ev));
    return "Evento ripristinato nella bozza del sito (poi Pubblica).";
  }
  if (entry.tipo === "carosello" && p.media) {
    cfg.carosello = Array.isArray(cfg.carosello) ? cfg.carosello : [];
    const item = clone(p.media);
    if (cfg.carosello.some((x) => x.id === item.id)) item.id = uid("car");
    mutateDraft(() => cfg.carosello.push(item));
    return "Foto ripristinata nel carosello in bozza (poi Pubblica).";
  }
  throw new Error("tipo di copia non ripristinabile: " + entry.tipo);
}
const TRASH_TYPE_LABEL = { opera: "Opera", elemento: "Elemento", pagina: "Pagina",
  evento: "Evento", carosello: "Carosello" };

/* Passaggio di consegne: il sito non deve dipendere da una sola persona.
   Qui c'è tutto per aggiungere un secondo super admin e ritrovare
   account, schema e backup. La scelta della persona resta umana. */
function renderStudioHandover(body) {
  const ref = (() => { try { return new URL(SUPABASE_URL).hostname.split(".")[0]; }
    catch (_) { return "—"; } })();
  body.innerHTML = `
    <h3 class="section-title">${icon("users")} Secondo amministratore (da fare subito)</h3>
    <div class="warn">Oggi approvazioni, revisione, GitHub e Supabase dipendono da una sola persona.
    Se quella persona si diploma, si ammala o perde l'email, nessuno può più approvare account o ripristinare il sito.
    Aggiungi un <strong>secondo super amministratore</strong> (es. un docente) e verifica che riesca a entrare.</div>
    <ol class="steps-list">
      <li>La persona si <strong>registra dal sito</strong> con la sua email e conferma l'email.</li>
      <li>Tu apri <strong>Altro → Utenti</strong>, la approvi e imposti il ruolo su <strong>super</strong>, poi Salva.</li>
      <li>La persona accede e controlla di vedere <strong>Studio, Revisione e Utenti</strong>.</li>
      <li>Condividi con lei (fuori dal sito) gli accessi a <strong>GitHub</strong> e <strong>Supabase</strong> qui sotto.</li>
    </ol>
    ${isSuper() ? `<div class="row"><button type="button" class="btn btn-yellow" data-handover-users>
      ${icon("users")}<span>Apri Utenti per aggiungere il secondo admin</span></button></div>`
      : `<p class="muted small">Solo il super amministratore può assegnare il ruolo super da Utenti.</p>`}
    <h3 class="section-title">${icon("book")} Dove sta tutto</h3>
    <table class="diff-table"><tbody>
      <tr><td><strong>Sito</strong></td><td>https://fernanz08.github.io/Tutorial/</td></tr>
      <tr><td><strong>Codice</strong></td><td>GitHub: FernanZ08/Tutorial (branch main, GitHub Pages)</td></tr>
      <tr><td><strong>Database/media</strong></td><td>Supabase progetto <span class="mono">${escapeHtml(ref)}</span> (${escapeHtml(SUPABASE_URL)}), bucket Storage <span class="mono">media</span></td></tr>
      <tr><td><strong>Schema</strong></td><td>Nel repo: <span class="mono">supabase/schema.sql</span> — si esegue intero in Supabase → SQL Editor → Run (idempotente). Autocontrollo in Studio → Dati.</td></tr>
      <tr><td><strong>Backup</strong></td><td>Studio → Backup · Cestino → Esporta backup ora (JSON + elenco media). Conservalo fuori dal browser; prova il ripristino almeno una volta a quadrimestre.</td></tr>
      <tr><td><strong>Super admin iniziale</strong></td><td>fernandozhiyu.zhu@gmail.com (automatico da schema)</td></tr>
      <tr><td><strong>Limiti gratuiti</strong></td><td>Supabase: circa 1 GB Storage, 5 GB egress cache/mese; progetto in pausa dopo circa 7 giorni senza attività (ripristino da dashboard entro 1 anno, dati conservati).</td></tr>
    </tbody></table>
    <h3 class="section-title">${icon("shield")} Regole da non perdere</h3>
    <ul class="steps-list">
      <li>Mai mettere la chiave <span class="mono">service_role</span> nel sito o nel repo: nel frontend sta solo la publishable key.</li>
      <li>Prima di cambiare schema: backup esportato, poi SQL Editor, poi autocontrollo in Studio → Dati.</li>
      <li>Ogni quadrimestre: esporta backup, verifica l'elenco media, fai la prova di ripristino (Backup · Cestino).</li>
      <li>Lascia una copia di questa pagina (stampa/screenshot) in un posto che la scuola ritrova.</li>
    </ul>
    <div class="row"><button type="button" class="btn btn-alt" data-handover-print>
      ${icon("printer")}<span>Stampa questa pagina</span></button></div>`;
  body.querySelector("[data-handover-users]")?.addEventListener("click", () => openUsers());
  body.querySelector("[data-handover-print]").onclick = () => window.print();
}

function renderStudioBackup(body) {
  const lastExport = Number(localStorage.getItem("laboratorio_ultimo_backup") || 0);
  const lastTxt = lastExport
    ? "Ultimo backup esportato: " + new Date(lastExport).toLocaleString("it-IT") +
      (Date.now() - lastExport > 30 * 864e5 ? " · più di 30 giorni fa, riesporta." : "")
    : "Nessun backup esportato da questo browser: esportane uno ora.";
  const trash = trashLoad();
  body.innerHTML = `
    <h3 class="section-title">${icon("save")} Backup</h3>
    <p class="muted small">Un clic scarica un JSON con configurazione del sito
    (pubblica e bozza), tutte le opere a te visibili (pubblicate e bozze)
    e il Cestino locale. Non contiene chiavi, password o dati degli utenti.
    Conservalo fuori dal browser (es. Drive/chiavetta): è la copia di
    sicurezza gratuita. ${escapeHtml(lastTxt)}</p>
    <div class="warn">Il JSON contiene testi e <strong>link</strong> ai media, non i file foto/video:
    se Supabase sparisce, senza i file restano link morti. Per questo il backup include
    l'<strong>elenco media</strong>: scaricalo e conserva i file originali fuori da Supabase.</div>
    <div class="row">
      <button type="button" class="btn btn-yellow" data-export>${icon("download")}<span>Esporta backup ora</span></button>
      <button type="button" class="btn btn-alt" data-export-media>${icon("image")}<span>Elenco media (.txt)</span></button>
      <button type="button" class="btn btn-alt" data-verify-backup>${icon("check")}<span>Verifica un backup</span></button>
      <input type="file" accept="application/json,.json" data-verify-file class="hidden" />
      ${isSuper() ? `<button type="button" class="btn btn-alt" data-import>${icon("upload")}<span>Importa sito</span></button>
      <input type="file" accept="application/json,.json" data-import-file class="hidden" />` : ""}
    </div>
    <h3 class="section-title">${icon("trash")} Cestino · solo su questo dispositivo (${trash.length})</h3>
    <div class="warn">Il Cestino e le bozze automatiche vivono <strong>solo in questo browser</strong>: non sono un backup cloud. Cambi dispositivo o svuoti la cache e spariscono. La copia vera è il backup JSON qui sopra: esportalo e conservalo fuori dal browser.</div>
    <p class="muted small">Prima di eliminare opera, elemento, pagina, evento o
    foto del carosello ne viene salvata una copia qui, in <strong>questo
    browser</strong> (max ${TRASH_MAX}, le più recenti). Da un altro dispositivo
    il Cestino è vuoto: per la sicurezza vera usa il backup qui sopra.
    Le opere ripristinate tornano come <strong>bozza</strong> da ripubblicare
    (commenti e like non si recuperano); elementi/pagine/eventi tornano
    nella bozza del sito. In modifica resta anche Annulla (Ctrl+Z).</p>
    <div data-trash-list style="display:flex;flex-direction:column;gap:.5rem"></div>
    ${trash.length ? `<div class="row"><button type="button" class="btn btn-sm btn-alt" data-trash-empty>${icon("trash")}<span>Svuota cestino</span></button></div>` : ""}
    <pre class="json" data-preview></pre>`;
  const mediaManifest = () => {
    const ref = collectReferencedMedia();
    return { generato_il: new Date().toISOString(), totale: ref.total,
      foto: ref.photos, video: ref.videos.length, urls: ref.list,
      nota: "Elenco dei file media referenziati: il JSON non contiene i file. " +
        "Conserva gli originali fuori da Supabase e usa questo elenco per ritrovarli." };
  };
  const backup = () => ({
    esportato_il: new Date().toISOString(),
    elenco_media: mediaManifest(),
    sito_pubblico: state.sitePublic,
    sito_bozza: state.siteDraft,
    opere: state.tutorials.map((t) => ({ id: t.id, stato: t.stato,
      in_evidenza: t.in_evidenza, bozza: t.bozza || null, pubblico: t.pubblico || null })),
    cestino_locale: trashLoad()
  });
  const drill = document.createElement("div");
  drill.innerHTML = `<h3 class="section-title">${icon("refresh")} Prova di ripristino (una volta a quadrimestre)</h3>
    <ol class="steps-list">
      <li>Esporta il backup qui sopra e scarica l'elenco media.</li>
      <li>Tocca <strong>Verifica un backup</strong> e scegli il JSON: deve dire pagine, opere ed elenco media coerenti.</li>
      <li>Controlla a campione 3 link media dell'elenco: devono aprirsi.</li>
      <li>Solo in emergenza: <strong>Importa sito</strong> rimette la configurazione in bozza; le opere si ricreano dal JSON e i media vanno ricaricati dagli originali.</li>
    </ol>
    <div data-verify-result></div>`;
  body.insertBefore(drill, body.querySelector("[data-preview]"));
  body.querySelector("[data-preview]").textContent =
    JSON.stringify(backup(), null, 2).slice(0, 4000) + "\n…";
  const list = body.querySelector("[data-trash-list]");
  if (!trash.length) {
    list.innerHTML = `<div class="empty">Cestino vuoto: nulla di eliminato di recente da questo browser.</div>`;
  }
  for (const entry of trash) {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `<span class="mono small">
        <span class="tag">${escapeHtml(TRASH_TYPE_LABEL[entry.tipo] || entry.tipo)}</span>
        <strong>${escapeHtml(entry.titolo)}</strong><br />
        <span class="muted">Eliminato il ${escapeHtml(new Date(entry.eliminato_il).toLocaleString("it-IT"))}${entry.da ? " · da " + escapeHtml(entry.da) : ""}</span></span>
      <span class="row">
        <button type="button" class="btn btn-sm btn-alt" data-trash-restore>${icon("refresh")}<span>Ripristina</span></button>
        <button type="button" class="icon-btn icon-btn-danger" data-trash-del title="Elimina definitivamente la copia" aria-label="Elimina definitivamente la copia">${iconBtn("trash", "Elimina")}</button>
      </span>`;
    row.querySelector("[data-trash-restore]").onclick = async (e) => {
      e.currentTarget.disabled = true;
      try {
        const msg = await trashRestore(entry);
        trashRemove(entry.id);
        toast(msg);
        openStudio("backup");
      } catch (err) {
        e.currentTarget.disabled = false;
        toast("Ripristino fallito: " + (err.message || err));
      }
    };
    row.querySelector("[data-trash-del]").onclick = async () => {
      if (!await confirmDialog("Eliminare definitivamente la copia di “" +
        entry.titolo + "”? Non sarà più ripristinabile.")) return;
      trashRemove(entry.id);
      openStudio("backup");
    };
    list.appendChild(row);
  }
  const emptyBtn = body.querySelector("[data-trash-empty]");
  if (emptyBtn) emptyBtn.onclick = async () => {
    if (!await confirmDialog("Svuotare il Cestino? Le copie non saranno più ripristinabili.")) return;
    trashSave([]);
    openStudio("backup");
  };
  body.querySelector("[data-export]").onclick = async () => {
    const blob = new Blob([JSON.stringify(backup(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "laboratorio-casorati-backup-" +
      new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    try { safeSet("laboratorio_ultimo_backup", String(Date.now())); } catch (_) {}
    if (state.user) {
      await state.sb.from("audit_logs").insert({
        attore_email: state.user.email, azione: "EXPORT_BACKUP",
        dettaglio: "Backup JSON esportato manualmente"
      });
    }
    toast("Backup esportato: conservalo fuori dal browser.");
    openStudio("backup");
  };
  body.querySelector("[data-export-media]").onclick = () => {
    const man = mediaManifest();
    const txt = "Laboratorio Casorati — elenco media\nGenerato: " + man.generato_il +
      "\nTotale: " + man.totale + " (foto " + man.foto + ", video " + man.video + ")\n" +
      man.nota + "\n\n" + man.urls.join("\n") + "\n";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" }));
    a.download = "laboratorio-casorati-media-" + new Date().toISOString().slice(0, 10) + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast("Elenco media scaricato: " + man.totale + " file.");
  };
  const verifyInput = body.querySelector("[data-verify-file]");
  body.querySelector("[data-verify-backup]").onclick = () => verifyInput.click();
  verifyInput.onchange = async () => {
    const f = verifyInput.files?.[0];
    const out = body.querySelector("[data-verify-result]");
    if (!f || !out) return;
    try {
      const parsed = JSON.parse(await f.text());
      const pagine = parsed.sito_bozza?.pagine?.length || parsed.sito_pubblico?.pagine?.length || 0;
      const opere = Array.isArray(parsed.opere) ? parsed.opere.length : 0;
      const pubblicate = Array.isArray(parsed.opere)
        ? parsed.opere.filter((o) => o.pubblico).length : 0;
      const media = parsed.elenco_media?.urls?.length ?? parsed.elenco_media?.totale ?? 0;
      const ok = pagine > 0 && Array.isArray(parsed.opere);
      out.innerHTML = `<div class="${ok ? "warn" : "warn"}">
        <strong>${ok ? "Backup leggibile ✓" : "Backup incompleto ✗"}</strong>
        Esportato: ${escapeHtml(parsed.esportato_il || "—")} · Pagine sito: ${pagine} ·
        Opere: ${opere} (${pubblicate} pubblicate) · Media in elenco: ${media}.
        ${media ? "Controlla a campione qualche link media." :
          "Nessun elenco media: riesporta con la versione attuale."}</div>`;
      toast(ok ? "Verifica backup riuscita." : "Backup incompleto: controlla il file.");
    } catch (e) {
      out.innerHTML = `<div class="warn"><strong>Verifica fallita ✗</strong> ${escapeHtml(e.message || e)}</div>`;
    }
    verifyInput.value = "";
  };
  const importBtn = body.querySelector("[data-import]");
  if (importBtn) {
    const fileInput = body.querySelector("[data-import-file]");
    importBtn.onclick = () => fileInput.click();
    fileInput.onchange = async () => {
      const f = fileInput.files?.[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        const cfg = parsed.sito_bozza || parsed.sito_pubblico || parsed;
        if (!cfg || !Array.isArray(cfg.pagine) || !cfg.pagine.length) {
          throw new Error("Struttura non valida: manca pagine[]");
        }
        if (!await confirmDialog("Importare questa configurazione nella bozza del sito?")) return;
        pushUndo();
        state.siteDraft = normalizeConfig(cfg);
        state.pageId = state.siteDraft.pagine[0].id;
        renderAll(); scheduleSaveDraft();
        toast("Configurazione importata nella bozza.");
        openStudio("backup");
      } catch (e) { toast("Importazione fallita: " + e.message); }
    };
  }
}

document.addEventListener("DOMContentLoaded", init);
