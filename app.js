"use strict";
/* Sculpture Lab — GitHub Pages + Supabase (RLS lato database).
   La publishable key è pubblica per design: la sicurezza è nelle policy RLS.
   Non inserire mai la chiave service_role in questo file. */
const SUPABASE_URL = "https://dzusojwmstgcjkczjlpk.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Sixz65P9OJqDy6Pg5_oXMQ_Js1fr8fb";
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const CATEGORIES = {
  gesso: { sym: "△", label: "Gesso" },
  filo: { sym: "◈", label: "Filo & Armatura" },
  terracotta: { sym: "▢", label: "Terracotta" },
  assemblaggio: { sym: "○", label: "Assemblaggio" }
};
const BLOCK_TYPES = {
  testo: "Testo", immagine: "Immagine", galleria: "Galleria", video: "Video",
  pulsante: "Pulsante", opere: "Lista opere", timeline: "Timeline",
  contatti: "Contatti", annuncio: "Annunci", esposizione: "Esposizione"
};
const GOOGLE_FONTS = ["Syne", "Space Grotesk", "JetBrains Mono", "Inter",
  "Playfair Display", "Archivo", "DM Sans", "Libre Baskerville", "Montserrat", "Lora"];
const CONFIGURED = /^https:\/\/.+\.supabase\.co$/.test(SUPABASE_URL) &&
  SUPABASE_PUBLISHABLE_KEY.length > 20;

const $ = (id) => document.getElementById(id);
const clone = (o) => JSON.parse(JSON.stringify(o));
const uid = (p) => p + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function safeUrl(u) {
  const s = String(u || "").trim();
  if (/^https?:\/\//i.test(s) || s.startsWith("#") || s.startsWith("data:image/")) return s;
  return "#";
}
function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast"; el.textContent = msg;
  $("toast-stack").appendChild(el);
  setTimeout(() => el.remove(), 3600);
}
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
function emptyBlock(tipo) {
  return {
    id: uid("blk"), tipo, visibile: true, bloccato: false, x: 0, y: 0,
    stile: { bg: "", colore: "", fontSize: "", padding: "", fontFamily: "", css: "" },
    contenuto: {
      tag: "", titolo: BLOCK_TYPES[tipo] || tipo, testo: "", etichetta: "Apri",
      url: "", azione: "nessuna", src: "", didascalia: "",
      immagini: [], eventi: [], items: [], solo_evidenza: false
    }
  };
}
function defaultSiteConfig() {
  const img1 = artSvg("#fffdf8", "#e62e2d", "#ffd400", "GESSO // MODULO BAUHAUS", "tri");
  const img2 = artSvg("#eae1c8", "#1d4ed8", "#ffd400", "FILO // TENSIONE SPAZIALE", "arch");
  const img3 = artSvg("#ffd400", "#e62e2d", "#1d4ed8", "TERRACOTTA // RILIEVO", "blocks");
  const hero = emptyBlock("testo");
  hero.contenuto = { ...hero.contenuto, tag: "LABORATORIO DI SCULTURA // BAUHAUS & MEMPHIS",
    titolo: "FORMA, MATERIA & ARCHITETTURA DELLO SPAZIO",
    testo: "Tutorial operativi, calchi in gesso, armature in filo, rilievi in terracotta e composizioni tridimensionali." };
  const ann = emptyBlock("annuncio");
  ann.contenuto = { ...ann.contenuto, titolo: "Avvisi & mostre in corso",
    items: [{ testo: "Mostra del laboratorio aperta: scansiona il QR code su ogni opera per la guida espositiva.", inizio: "", fine: "" }] };
  const opere = emptyBlock("opere");
  opere.contenuto = { ...opere.contenuto, titolo: "Opere & tutorial" };
  const cta = emptyBlock("pulsante");
  cta.contenuto = { ...cta.contenuto, etichetta: "Apri la guida mostra in evidenza", azione: "esposizione" };
  const exhHero = emptyBlock("esposizione");
  exhHero.contenuto = { ...exhHero.contenuto, titolo: "Spazio espositivo & QR code",
    testo: "Ogni scultura ha una scheda espositiva ad alta leggibilità, raggiungibile con il QR code accanto all'opera." };
  const gal = emptyBlock("galleria");
  gal.contenuto = { ...gal.contenuto, titolo: "Galleria tavole & studi", immagini: [
    { src: img1, didascalia: "Tavola 01 · Matrice" },
    { src: img2, didascalia: "Tavola 02 · Tensione" },
    { src: img3, didascalia: "Tavola 03 · Rilievo" }] };
  const tl = emptyBlock("timeline");
  tl.contenuto = { ...tl.contenuto, titolo: "Cronologia del laboratorio", eventi: [
    { anno: "2024", testo: "Fondazione dell'archivio digitale di scultura e modelli." },
    { anno: "2025", testo: "QR espositivi e schede delle opere." },
    { anno: "2026", testo: "Editor visuale a blocchi e collaborazione in studio." }] };
  const cont = emptyBlock("contatti");
  cont.contenuto = { ...cont.contenuto, titolo: "Contatti & orari laboratorio",
    testo: "Padiglione Arti Visive · Lun–Ven 09:30–18:30" };
  return {
    nome_sito: "Sculpture Lab",
    footer: "Sculpture Lab · Bauhaus & Memphis Studio",
    tema: "chiaro", font: "Syne",
    colori: { primario: "#e62e2d", secondario: "#ffd400", terziario: "#1d4ed8" },
    pagine: [
      { id: "page-home", titolo: "Home", menu: true, blocchi: [hero, ann, opere, cta] },
      { id: "page-mostra", titolo: "Mostra & QR", menu: true, blocchi: [exhHero, gal, tl, cont] }
    ],
    footer_links: []
  };
}
function demoTutorials() {
  const img1 = artSvg("#fffdf8", "#e62e2d", "#ffd400", "GESSO // MODULO BAUHAUS", "tri");
  const img2 = artSvg("#eae1c8", "#1d4ed8", "#ffd400", "FILO // TENSIONE SPAZIALE", "arch");
  const img3 = artSvg("#ffd400", "#e62e2d", "#1d4ed8", "TERRACOTTA // RILIEVO", "blocks");
  const mk = (id, categoria, titolo, descrizione, img, autore, evidenza, passi) => ({
    id, author_id: null, stato: "approvato", nota: null, in_evidenza: evidenza,
    bozza: null,
    pubblico: { titolo, descrizione, categoria, firma: "completo", autore,
      copertina: { tipo: "image", src: img }, nota_esposizione: "Sala A",
      passi: passi.map((t) => ({ testo: t, media: { tipo: "image", src: img } })) },
    likes_count: 0, comments_count: 0
  });
  return [
    mk("demo-gesso", "gesso", "Calco geometrico modulare in gesso",
      "Modulo scultoreo geometrico con cassaforma smontabile, colata in gesso alabastrino e rifinitura a secco.",
      img1, "Studio", true,
      ["Prepara la base piana e monta i pannelli perimetrali sigillando gli angoli con plastilina.",
       "Versa il gesso miscelato lentamente lungo una parete per evitare bolle, poi sforma dopo l'indurimento."]),
    mk("demo-filo", "filo", "Armatura lineare in filo di ferro & equilibrio",
      "Costruzione tridimensionale in filo metallico: volumi negativi, ombra proiettata e baricentro.",
      img2, "Studio", true,
      ["Ancora il perno verticale su una base pesante e imposta gli assi principali nello spazio.",
       "Collega i nodi con filo sottile di legatura mantenendo rigida la geometria."]),
    mk("demo-terracotta", "terracotta", "Rilievo scavato in terracotta refrattaria",
      "Lastra d'argilla incisa e scavata, con contrasti netti tra piani rialzati e cavità.",
      img3, "Anonimo", false,
      ["Spiana la lastra a spessore costante e traccia le geometrie principali."])
  ];
}

const state = {
  sb: null, demo: !CONFIGURED, configError: "", accessToken: null,
  user: null, profile: null,
  sitePublic: defaultSiteConfig(), siteDraft: null,
  editing: false, previewDraft: false, dragMode: false,
  pageId: null, selectedBlockId: null, undoStack: [],
  tutorials: [], myLikes: new Set(), myBookmarks: new Set(),
  notifications: [], users: [], versions: [], logs: [],
  drawerId: null, lockTimer: null, otherLock: null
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

async function init() {
  buildFilters();
  bindChrome();
  if (CONFIGURED && window.supabase) {
    try {
      state.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
      state.demo = false;
    } catch (e) { state.demo = true; state.configError = String(e.message || e); }
  } else if (CONFIGURED && !window.supabase) {
    state.demo = true; state.configError = "Libreria Supabase non caricata.";
  }
  if (state.demo) {
    state.tutorials = demoTutorials();
    showConfigBanner();
  } else {
    await loadAll();
    state.sb.auth.onAuthStateChange(async (_ev, session) => {
      const newId = session?.user?.id || null;
      if (newId !== (state.user?.id || null)) await loadAll();
    });
  }
  state.pageId = activeConfig().pagine[0]?.id;
  renderAll();
  routeFromHash();
  window.addEventListener("hashchange", routeFromHash);
}
function showConfigBanner() {
  const b = $("config-banner");
  b.classList.remove("hidden");
  b.textContent = "Modalità dimostrativa: Supabase non raggiungibile o non configurato" +
    (state.configError ? " (" + state.configError + ")" : "") +
    ". Stai vedendo contenuti di esempio in sola lettura; configura URL e publishable key in app.js ed esegui supabase/schema.sql per attivare account e pubblicazione.";
}
async function loadAll() {
  try {
    const { data: sessionData } = await state.sb.auth.getSession();
    state.user = sessionData.session?.user || null;
    state.accessToken = sessionData.session?.access_token || null;
    state.profile = null;
    if (state.user) {
      const { data } = await state.sb.from("profiles").select("*").eq("id", state.user.id).maybeSingle();
      state.profile = data || null;
      await completePendingProfile();
    }
    const { data: cfgRow, error: cfgErr } = await state.sb
      .from("site_config").select("config").eq("id", "pubblico").maybeSingle();
    if (cfgErr) throw cfgErr;
    if (cfgRow?.config?.pagine?.length) state.sitePublic = normalizeConfig(cfgRow.config);
    await loadTutorials();
    await loadPersonal();
  } catch (e) {
    console.warn("Caricamento Supabase fallito:", e);
    state.demo = true;
    state.configError = e.message || "richiesta fallita (schema non ancora eseguito?)";
    if (!state.tutorials.length) state.tutorials = demoTutorials();
    showConfigBanner();
  }
}
function normalizeConfig(cfg) {
  const def = defaultSiteConfig();
  const out = { ...def, ...cfg, colori: { ...def.colori, ...(cfg.colori || {}) } };
  if (!Array.isArray(out.pagine) || !out.pagine.length) out.pagine = def.pagine;
  if (!Array.isArray(out.footer_links)) out.footer_links = [];
  return out;
}
async function loadTutorials() {
  const [{ data: pubs, error }, { data: stats }] = await Promise.all([
    state.sb.from("pubblicati").select("*").order("aggiornato", { ascending: false }),
    state.sb.from("tutorial_stats").select("*")
  ]);
  if (error) throw error;
  const statMap = new Map((stats || []).map((s) => [s.tutorial_id, s]));
  const byId = new Map();
  for (const p of pubs || []) {
    byId.set(p.id, { id: p.id, author_id: null, bozza: null, pubblico: p.pubblico,
      stato: "approvato", nota: null, in_evidenza: p.in_evidenza,
      likes_count: statMap.get(p.id)?.likes_count || 0,
      comments_count: statMap.get(p.id)?.comments_count || 0 });
  }
  if (isApproved()) {
    const { data: mine } = await state.sb.from("tutorials").select("*")
      .order("aggiornato", { ascending: false });
    for (const t of mine || []) {
      const prev = byId.get(t.id);
      byId.set(t.id, { ...t,
        likes_count: prev?.likes_count ?? statMap.get(t.id)?.likes_count ?? 0,
        comments_count: prev?.comments_count ?? statMap.get(t.id)?.comments_count ?? 0 });
    }
  }
  state.tutorials = [...byId.values()];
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
function bindChrome() {
  $("search-input").addEventListener("input", renderBlocks);
  $("category-filter").addEventListener("change", renderBlocks);
  $("status-filter").addEventListener("change", renderBlocks);
  $("mine-filter").addEventListener("change", renderBlocks);
  $("auth-btn").addEventListener("click", () => state.user ? openAccount() : openAuth());
  $("new-tutorial-btn").addEventListener("click", () => openTutorialEditor(null));
  $("review-btn").addEventListener("click", openReviewQueue);
  $("users-btn").addEventListener("click", openUsers);
  $("studio-btn").addEventListener("click", () => openStudio("sito"));
  $("notifications-btn").addEventListener("click", openNotifications);
  $("undo-btn").addEventListener("click", performUndo);
  $("drawer-backdrop").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && state.editing) {
      e.preventDefault(); performUndo();
    }
    if (e.key === "Escape") { closeDrawer(); closeLightbox(); }
  });
  initLightbox();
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
function renderAll() {
  const cfg = activeConfig();
  document.body.dataset.theme = cfg.tema === "scuro" ? "scuro" : "chiaro";
  document.body.classList.toggle("editing", state.editing);
  document.body.classList.toggle("drag-mode", state.editing && state.dragMode);
  const root = document.documentElement.style;
  root.setProperty("--primary", cfg.colori.primario || "#e62e2d");
  root.setProperty("--secondary", cfg.colori.secondario || "#ffd400");
  root.setProperty("--tertiary", cfg.colori.terziario || "#1d4ed8");
  loadGoogleFont(cfg.font);
  if (cfg.font) root.setProperty("--font-display", `'${cfg.font}','Syne',sans-serif`);
  document.title = cfg.nome_sito + " — Laboratorio di Scultura";
  $("site-name").textContent = cfg.nome_sito;
  $("footer-text").textContent = cfg.footer || "";
  renderNav(); renderFooterLinks(); renderChromeButtons(); renderBlocks(); renderQuickBar();
  if (state.drawerId) {
    const t = state.tutorials.find((x) => x.id === state.drawerId);
    if (t) renderDrawer(t);
  }
}
function renderNav() {
  const nav = $("main-nav"); nav.innerHTML = "";
  for (const p of activeConfig().pagine.filter((x) => x.menu !== false)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn btn-sm " + (p.id === currentPage()?.id ? "btn-yellow" : "btn-alt");
    b.textContent = p.titolo;
    b.onclick = () => { state.pageId = p.id; state.selectedBlockId = null; renderAll(); window.scrollTo({ top: 0 }); };
    nav.appendChild(b);
  }
}
function renderFooterLinks() {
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
function renderChromeButtons() {
  const pending = $("pending-banner");
  if (state.user && state.profile && !state.profile.approvato) {
    pending.classList.remove("hidden");
    pending.textContent = "Account in attesa di approvazione (" + state.user.email +
      "): puoi consultare le pagine pubbliche e le opere approvate.";
  } else pending.classList.add("hidden");
  $("new-tutorial-btn").classList.toggle("hidden", !isApproved());
  $("review-btn").classList.toggle("hidden", !canModerate());
  const waiting = state.tutorials.filter((t) => t.stato === "attesa").length;
  $("review-count").textContent = waiting;
  $("review-count").classList.toggle("hidden", !waiting);
  $("users-btn").classList.toggle("hidden", !isSuper());
  $("studio-btn").classList.toggle("hidden", !canEditSite());
  $("notifications-btn").classList.toggle("hidden", !isApproved());
  const unread = state.notifications.filter((n) => !n.letto).length;
  $("notifications-count").textContent = unread;
  $("notifications-count").classList.toggle("hidden", !unread);
  $("status-filter").classList.toggle("hidden", !canModerate());
  $("mine-wrap").classList.toggle("hidden", !isApproved());
  $("undo-btn").classList.toggle("hidden", !state.editing);
  $("undo-btn").disabled = !state.undoStack.length;
  const authBtn = $("auth-btn");
  if (state.user) {
    const label = state.profile?.nome || state.user.email;
    const role = state.profile ? state.profile.ruolo + (state.profile.approvato ? "" : " · in attesa") : "";
    authBtn.textContent = label + (role ? " (" + role + ")" : "");
  } else authBtn.textContent = "Accedi / Registrati";
  renderEditBanner();
}
function renderEditBanner() {
  const b = $("edit-banner");
  if (!state.editing && !state.previewDraft) { b.classList.add("hidden"); return; }
  b.classList.remove("hidden"); b.innerHTML = "";
  const span = document.createElement("span");
  span.textContent = state.previewDraft && !state.editing
    ? "Anteprima della bozza del sito (non ancora pubblicata)."
    : "Modalità modifica sito: clicca un blocco per modificarlo. Le modifiche vanno nella bozza.";
  b.appendChild(span);
  const row = document.createElement("span"); row.className = "row";
  const mk = (label, cls, fn) => {
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "btn btn-sm " + cls; btn.textContent = label;
    btn.onclick = fn; row.appendChild(btn);
  };
  if (state.editing) {
    mk(state.dragMode ? "Trascinamento: ON" : "Trascinamento: OFF", "btn-alt",
      () => { state.dragMode = !state.dragMode; renderAll(); });
    mk("Salva bozza", "btn-yellow", () => saveSiteDraft(true));
    mk("Anteprima", "btn-alt", () => { state.previewDraft = true; state.editing = false; renderAll(); });
    mk("Pubblica sito", "btn-primary", publishSite);
    mk("Esci", "btn-alt", exitSiteEditing);
  } else {
    mk("Torna alla modifica", "btn-yellow", () => { state.previewDraft = false; state.editing = true; renderAll(); });
    mk("Pubblica sito", "btn-primary", publishSite);
    mk("Chiudi anteprima", "btn-alt", () => { state.previewDraft = false; renderAll(); });
  }
  b.appendChild(row);
}
function filteredTutorials(onlyFeatured) {
  const q = ($("search-input").value || "").trim().toLowerCase();
  const cat = $("category-filter").value || "tutte";
  const st = canModerate() ? ($("status-filter").value || "tutti") : "tutti";
  const mine = isApproved() && $("mine-filter").checked;
  return state.tutorials.filter((t) => {
    const c = contentOf(t);
    if (!t.pubblico && !canEditTutorial(t)) return false;
    if (onlyFeatured && !t.in_evidenza) return false;
    if (mine && t.author_id !== state.user?.id) return false;
    if (cat !== "tutte" && c.categoria !== cat) return false;
    if (st === "evidenza" && !t.in_evidenza) return false;
    if (st !== "tutti" && st !== "evidenza" && t.stato !== st) return false;
    if (!q) return true;
    const hay = [c.titolo, c.descrizione, c.categoria, c.autore,
      ...(c.passi || []).map((s) => s.testo)].join(" ").toLowerCase();
    return hay.includes(q);
  }).sort((a, b) => Number(b.in_evidenza) - Number(a.in_evidenza));
}
function mediaHtml(media, alt, cls) {
  if (!media?.src) return "";
  if (media.tipo === "video") {
    return `<video src="${escapeHtml(safeUrl(media.src))}" class="${cls || ""}" controls preload="metadata"></video>`;
  }
  return `<img src="${escapeHtml(safeUrl(media.src))}" alt="${escapeHtml(alt || "")}" class="${cls || ""}" loading="lazy" />`;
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
function workCard(t) {
  const c = contentOf(t);
  const cat = CATEGORIES[c.categoria] || { sym: "■", label: c.categoria || "" };
  const card = document.createElement("article");
  card.className = "work-card";
  const cover = c.copertina || {};
  card.innerHTML = `
    <div class="work-media" data-open>
      ${cover.tipo === "video"
        ? `<video src="${escapeHtml(safeUrl(cover.src))}" muted preload="metadata"></video>`
        : cover.src ? `<img src="${escapeHtml(safeUrl(cover.src))}" alt="${escapeHtml(c.titolo || "")}" loading="lazy" />` : ""}
      ${t.in_evidenza ? `<span class="tag tag-yellow featured-flag">★ In evidenza</span>` : ""}
    </div>
    <div class="work-body">
      <div class="work-meta"><span class="tag">${escapeHtml(cat.sym)} ${escapeHtml(cat.label)}</span>
      ${canEditTutorial(t) || canModerate() ? statusTag(t) : ""}</div>
      <h3 data-open>${escapeHtml(c.titolo || "Senza titolo")}</h3>
      <p class="work-desc">${escapeHtml(c.descrizione || "")}</p>
      <div class="work-foot"><span>${escapeHtml(c.autore || "Anonimo")}</span>
      <span>♥ ${t.likes_count || 0} · 💬 ${t.comments_count || 0}</span></div>
      <div class="work-actions"></div>
    </div>`;
  card.querySelectorAll("[data-open]").forEach((el) => el.onclick = () => openDrawer(t.id));
  const actions = card.querySelector(".work-actions");
  const addBtn = (label, cls, fn) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-sm " + cls; b.textContent = label;
    b.onclick = (e) => { e.stopPropagation(); fn(); }; actions.appendChild(b);
  };
  addBtn("QR", "btn-alt", () => openQr(t));
  if (hasPermesso("in_evidenza")) {
    addBtn(t.in_evidenza ? "★ Evidenza" : "☆ Evidenza", "btn-yellow", () => toggleFeatured(t));
  }
  if (canEditTutorial(t)) addBtn("✎ Modifica", "btn-yellow", () => openTutorialEditor(t.id));
  return card;
}
function applyBlockStyle(sec, blk) {
  const st = blk.stile || {};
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
}
function renderBlocks() {
  const canvas = $("page-canvas");
  canvas.innerHTML = "";
  canvas.classList.toggle("grid-snap", state.editing && state.dragMode);
  const page = currentPage();
  if (!page) return;
  for (const blk of page.blocchi || []) {
    if (blk.visibile === false && !state.editing) continue;
    const sec = document.createElement("section");
    sec.className = "block" + (blk.visibile === false ? " invisible-block" : "") +
      (state.selectedBlockId === blk.id ? " selected" : "");
    sec.dataset.blockId = blk.id;
    applyBlockStyle(sec, blk);
    renderBlockContent(sec, blk);
    if (state.editing) {
      sec.addEventListener("click", (e) => {
        if (e.target.closest("button,a,input,select,textarea,video")) return;
        selectBlock(blk.id);
      });
      enableDrag(sec, blk);
    }
    canvas.appendChild(sec);
  }
}
function renderBlockContent(sec, blk) {
  const c = blk.contenuto || {};
  const now = Date.now();
  if (blk.tipo === "opere") {
    const works = filteredTutorials(c.solo_evidenza);
    const head = document.createElement("div");
    head.className = "works-head";
    head.innerHTML = `<h2>${escapeHtml(c.titolo || "Opere & tutorial")}</h2>
      <span class="row">${isApproved() ? `<button type="button" class="btn btn-sm btn-primary" data-new>+ Nuovo tutorial</button>` : ""}
      <span class="mono small"><strong>${works.length}</strong></span></span>`;
    const nb = head.querySelector("[data-new]");
    if (nb) nb.onclick = () => openTutorialEditor(null);
    sec.appendChild(head);
    if (!works.length) {
      sec.insertAdjacentHTML("beforeend", `<div class="empty">Nessuna opera corrisponde ai filtri.</div>`);
    } else {
      const grid = document.createElement("div");
      grid.className = "works-grid";
      works.forEach((t) => grid.appendChild(workCard(t)));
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
      fig.innerHTML = `${mediaHtml({ tipo: im.tipo || "image", src: im.src }, im.didascalia)}
        <figcaption>${escapeHtml(im.didascalia || "")}</figcaption>`;
      const img = fig.querySelector("img");
      if (img) img.onclick = () => openLightbox(im.src, im.didascalia || "");
      grid.appendChild(fig);
    }
    if (!(c.immagini || []).length) grid.innerHTML = `<div class="empty">Galleria vuota.</div>`;
    sec.appendChild(grid);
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
      ${mediaHtml({ tipo: blk.tipo === "video" ? "video" : "image", src: c.src }, c.didascalia, "block-media")}
      ${c.didascalia ? `<p class="mono small">${escapeHtml(c.didascalia)}</p>` : ""}
      ${c.testo ? `<p>${escapeHtml(c.testo)}</p>` : ""}`;
    const img = sec.querySelector("img");
    if (img) img.onclick = () => openLightbox(c.src, c.didascalia || c.titolo || "");
    return;
  }
  if (blk.tipo === "pulsante") {
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-yellow";
    b.textContent = c.etichetta || "Apri";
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
function openDrawer(id) {
  const t = state.tutorials.find((x) => x.id === id);
  if (!t) return;
  state.drawerId = id;
  renderDrawer(t);
  loadComments(t);
}
function closeDrawer() {
  state.drawerId = null;
  $("detail-drawer").classList.add("hidden");
  $("drawer-backdrop").classList.add("hidden");
}
function renderDrawer(t, previewContent) {
  const c = previewContent || contentOf(t);
  const cat = CATEGORIES[c.categoria] || { sym: "■", label: c.categoria || "" };
  const drawer = $("detail-drawer");
  drawer.classList.remove("hidden");
  $("drawer-backdrop").classList.remove("hidden");
  const liked = state.myLikes.has(t.id);
  const saved = state.myBookmarks.has(t.id);
  drawer.innerHTML = `
    <div class="drawer-head">
      <span class="row"><span class="tag tag-yellow">${escapeHtml(cat.sym)} ${escapeHtml(cat.label)}</span>
      ${t.in_evidenza ? `<span class="tag tag-red">★ In evidenza</span>` : ""}
      ${canEditTutorial(t) || canModerate() ? statusTag(t) : ""}</span>
      <span class="row">
        ${t.pubblico ? `<button type="button" class="btn btn-sm btn-alt" data-qr>QR</button>` : ""}
        ${canEditTutorial(t) ? `<button type="button" class="btn btn-sm btn-yellow" data-edit>✎ Modifica</button>` : ""}
        <button type="button" class="btn btn-sm btn-alt" data-close>✕ Chiudi</button>
      </span>
    </div>
    <div class="drawer-body">
      <div><h2>${escapeHtml(c.titolo || "Senza titolo")}</h2>
      <p class="mono small muted">Autore: ${escapeHtml(c.autore || (c.firma === "anonimo" ? "Anonimo" : "—"))}</p></div>
      ${t.stato === "rifiutato" && t.nota && canEditTutorial(t)
        ? `<div class="warn">Motivo del rifiuto: ${escapeHtml(t.nota)}</div>` : ""}
      <p class="drawer-desc">${escapeHtml(c.descrizione || "")}</p>
      ${c.copertina?.src ? `<div class="drawer-cover">${mediaHtml(c.copertina, c.titolo)}</div>` : ""}
      <div class="drawer-actions">
        <button type="button" class="btn btn-sm ${liked ? "btn-primary" : "btn-alt"}" data-like>♥ ${t.likes_count || 0}</button>
        <button type="button" class="btn btn-sm ${saved ? "btn-yellow" : "btn-alt"}" data-bookmark>★ ${saved ? "Salvato" : "Salva"}</button>
        ${hasPermesso("in_evidenza") ? `<button type="button" class="btn btn-sm btn-yellow" data-feature>${t.in_evidenza ? "★ In evidenza" : "☆ Metti in evidenza"}</button>` : ""}
      </div>
      <h3 class="section-title">Fasi di lavorazione</h3>
      <div data-steps></div>
      <h3 class="section-title">Commenti</h3>
      <div data-comments><p class="muted small">Caricamento…</p></div>
      ${isApproved() && t.pubblico ? `<form class="comment-form" data-comment-form>
          <input type="text" maxlength="2000" placeholder="Scrivi un commento…" aria-label="Commento" />
          <button type="submit" class="btn btn-sm btn-yellow">Invia</button></form>`
        : `<p class="muted small">${t.pubblico ? "Accedi con un account approvato per commentare, mettere like o salvare." : "I commenti sono attivi dopo la pubblicazione."}</p>`}
    </div>`;
  const steps = drawer.querySelector("[data-steps]");
  (c.passi || []).forEach((s, i) => {
    const box = document.createElement("div");
    box.className = "step-box";
    box.innerHTML = `<span class="tag tag-blue">Fase ${String(i + 1).padStart(2, "0")}</span>
      <p>${escapeHtml(s.testo || "")}</p>
      ${s.media?.src ? mediaHtml(s.media, (c.titolo || "") + " fase " + (i + 1)) : ""}`;
    const img = box.querySelector("img");
    if (img) img.onclick = () => openLightbox(s.media.src, (c.titolo || "") + " · Fase " + (i + 1));
    steps.appendChild(box);
  });
  const coverImg = drawer.querySelector(".drawer-cover img");
  if (coverImg) coverImg.onclick = () => openLightbox(c.copertina.src, c.titolo || "");
  drawer.querySelector("[data-close]").onclick = closeDrawer;
  const qrBtn = drawer.querySelector("[data-qr]");
  if (qrBtn) qrBtn.onclick = () => openQr(t);
  const editBtn = drawer.querySelector("[data-edit]");
  if (editBtn) editBtn.onclick = () => { closeDrawer(); openTutorialEditor(t.id); };
  drawer.querySelector("[data-like]").onclick = () => toggleLike(t);
  drawer.querySelector("[data-bookmark]").onclick = () => toggleBookmark(t);
  const feat = drawer.querySelector("[data-feature]");
  if (feat) feat.onclick = () => toggleFeatured(t);
  const form = drawer.querySelector("[data-comment-form]");
  if (form) form.onsubmit = async (e) => {
    e.preventDefault();
    const input = form.querySelector("input");
    const text = input.value.trim();
    if (!text) return;
    const { error } = await state.sb.from("tutorial_comments")
      .insert({ tutorial_id: t.id, corpo: text });
    if (error) { toast("Errore: " + error.message); return; }
    input.value = "";
    t.comments_count = (t.comments_count || 0) + 1;
    loadComments(t); renderBlocks();
  };
}
async function loadComments(t) {
  const box = document.querySelector("#detail-drawer [data-comments]");
  if (!box) return;
  if (state.demo || !t.pubblico) {
    box.innerHTML = `<p class="muted small">Nessun commento.</p>`; return;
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
      del.type = "button"; del.className = "btn btn-sm btn-primary"; del.textContent = "✕";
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
  if (state.demo) { toast("Modalità dimostrativa: configura Supabase per " + action + "."); return false; }
  if (!isApproved()) { toast("Accedi con un account approvato per " + action + "."); openAuth(); return false; }
  return true;
}
async function toggleLike(t) {
  if (!requireApproved("mettere like")) return;
  if (!t.pubblico) { toast("Disponibile dopo la pubblicazione."); return; }
  if (state.myLikes.has(t.id)) {
    const { error } = await state.sb.from("tutorial_likes").delete()
      .eq("tutorial_id", t.id).eq("user_id", state.user.id);
    if (error) return toast("Errore: " + error.message);
    state.myLikes.delete(t.id); t.likes_count = Math.max(0, (t.likes_count || 1) - 1);
  } else {
    const { error } = await state.sb.from("tutorial_likes").insert({ tutorial_id: t.id });
    if (error) return toast("Errore: " + error.message);
    state.myLikes.add(t.id); t.likes_count = (t.likes_count || 0) + 1;
  }
  renderDrawer(t); loadComments(t); renderBlocks();
}
async function toggleBookmark(t) {
  if (!requireApproved("salvare")) return;
  if (state.myBookmarks.has(t.id)) {
    const { error } = await state.sb.from("tutorial_bookmarks").delete()
      .eq("tutorial_id", t.id).eq("user_id", state.user.id);
    if (error) return toast("Errore: " + error.message);
    state.myBookmarks.delete(t.id);
  } else {
    const { error } = await state.sb.from("tutorial_bookmarks").insert({ tutorial_id: t.id });
    if (error) return toast("Errore: " + error.message);
    state.myBookmarks.add(t.id);
  }
  renderDrawer(t); loadComments(t);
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
function exhibitionUrl(id) {
  return location.href.split("#")[0] + "#esposizione=" + encodeURIComponent(id);
}
function routeFromHash() {
  const m = location.hash.match(/^#esposizione=(.+)$/);
  if (m) openExhibition(decodeURIComponent(m[1]));
  else closeExhibition();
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
  if (c.copertina?.src) media.push({ ...c.copertina, label: c.titolo || "" });
  (c.passi || []).forEach((s, i) => { if (s.media?.src) media.push({ ...s.media, label: "Fase " + (i + 1) }); });
  view.innerHTML = `<div class="exhibition-inner">
    <div class="row between no-print">
      <span class="tag tag-red">Guida espositiva // Exhibition</span>
      <span class="row"><button type="button" class="btn btn-sm btn-alt" data-qr>QR</button>
      <button type="button" class="btn btn-sm btn-yellow" data-back>← Torna alla home</button></span>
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
      ${(c.passi || []).map((s, i) => `<div class="step-box">
        <span class="tag tag-blue">Fase ${String(i + 1).padStart(2, "0")}</span>
        <p>${escapeHtml(s.testo || "")}</p></div>`).join("")}
    </div></article></div>`;
  view.querySelector("[data-back]").onclick = () => { location.hash = ""; };
  view.querySelector("[data-qr]").onclick = () => openQr(t);
  view.querySelectorAll("img").forEach((img, i) => {
    img.onclick = () => openLightbox(media[i]?.src, media[i]?.label || "");
  });
  window.scrollTo({ top: 0 });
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
      <button type="button" class="btn btn-primary" data-open-guide>↗ Apri guida mostra</button>
      <button type="button" class="btn btn-yellow" data-download>⬇ PNG</button>
      <button type="button" class="btn btn-alt" data-print>🖨 Stampa</button>
    </div>`;
  try { drawQr(body.querySelector("#qr-canvas"), url); }
  catch (e) { toast("QR non generato: " + e.message); }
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
/* Lightbox con zoom, rotella, trascinamento e pinch */
let lb = { scale: 1, x: 0, y: 0, drag: false, sx: 0, sy: 0, pinch: 0, pinchScale: 1 };
function applyLb() {
  $("lightbox-img").style.transform = `translate(${lb.x}px,${lb.y}px) scale(${lb.scale})`;
}
function setLbScale(s) {
  lb.scale = Math.min(5, Math.max(1, s));
  if (lb.scale === 1) { lb.x = 0; lb.y = 0; }
  applyLb();
}
function openLightbox(src, caption) {
  if (!src) return;
  $("lightbox-img").src = safeUrl(src);
  $("lightbox-caption").textContent = caption || "";
  lb = { scale: 1, x: 0, y: 0, drag: false, sx: 0, sy: 0, pinch: 0, pinchScale: 1 };
  applyLb();
  $("lightbox").classList.remove("hidden");
}
function closeLightbox() { $("lightbox").classList.add("hidden"); lb.drag = false; }
function initLightbox() {
  const vp = $("lightbox-viewport");
  document.querySelectorAll(".lb-zoom").forEach((b) =>
    b.onclick = () => setLbScale(Number(b.dataset.zoom)));
  $("lightbox-close").onclick = closeLightbox;
  vp.addEventListener("wheel", (e) => {
    e.preventDefault(); setLbScale(lb.scale + (e.deltaY < 0 ? .35 : -.35));
  }, { passive: false });
  vp.addEventListener("pointerdown", (e) => {
    if (lb.scale <= 1) return;
    lb.drag = true; lb.sx = e.clientX - lb.x; lb.sy = e.clientY - lb.y;
    vp.classList.add("dragging"); vp.setPointerCapture(e.pointerId);
  });
  vp.addEventListener("pointermove", (e) => {
    if (!lb.drag) return;
    lb.x = e.clientX - lb.sx; lb.y = e.clientY - lb.sy; applyLb();
  });
  const end = () => { lb.drag = false; vp.classList.remove("dragging"); };
  vp.addEventListener("pointerup", end); vp.addEventListener("pointercancel", end);
  vp.addEventListener("touchstart", (e) => {
    if (e.touches.length === 2) {
      lb.pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
                            e.touches[0].clientY - e.touches[1].clientY);
      lb.pinchScale = lb.scale; lb.drag = false;
    }
  }, { passive: true });
  vp.addEventListener("touchmove", (e) => {
    if (e.touches.length === 2 && lb.pinch > 0) {
      e.preventDefault();
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
                           e.touches[0].clientY - e.touches[1].clientY);
      setLbScale(lb.pinchScale * d / lb.pinch);
    }
  }, { passive: false });
}
/* ================= Modali generiche ================= */
function openModal(title, color, narrow) {
  closeModal();
  const root = $("modal-root");
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `<div class="modal-card ${narrow ? "narrow" : ""}" role="dialog" aria-modal="true">
    <div class="modal-head ${color || ""}"><h2>${escapeHtml(title)}</h2>
    <button type="button" class="btn btn-sm btn-alt" data-close>✕</button></div>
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

/* ================= Account ================= */
function openAuth() {
  if (state.demo) {
    toast("Modalità dimostrativa: configura Supabase in app.js per accedere.");
    return;
  }
  const { body } = openModal("Account & accesso studio", "blue", true);
  let mode = "login";
  body.innerHTML = `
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
          <input type="text" data-classe placeholder="Es. 3° anno" /></label>
      </div>
      <p class="muted small">La registrazione richiede l'approvazione dell'amministratore.</p>
    </div>
    <div class="row">
      <button type="button" class="btn btn-primary" data-submit>Accedi</button>
      <button type="button" class="btn btn-yellow" data-google>G · Google</button>
    </div>`;
  const tabs = body.querySelectorAll("[data-tab]");
  const submit = body.querySelector("[data-submit]");
  tabs.forEach((tab) => tab.onclick = () => {
    mode = tab.dataset.tab;
    tabs.forEach((t) => t.className = "btn btn-sm " + (t === tab ? "btn-yellow" : "btn-alt"));
    body.querySelector("[data-extra]").classList.toggle("hidden", mode !== "register");
    submit.textContent = mode === "register" ? "Registrati (in attesa)" : "Accedi";
  });
  submit.onclick = async () => {
    const email = body.querySelector("[data-email]").value.trim().toLowerCase();
    const password = body.querySelector("[data-pass]").value;
    if (!email.includes("@")) return toast("Inserisci un indirizzo email valido.");
    if (password.length < 6) return toast("Password obbligatoria (almeno 6 caratteri).");
    submit.disabled = true;
    try {
      if (mode === "register") {
        const nome = body.querySelector("[data-nome]").value.trim();
        const identita = body.querySelector("[data-identita]").value.trim();
        const classe = body.querySelector("[data-classe]").value.trim();
        localStorage.setItem("sculpture_pending_profile",
          JSON.stringify({ email, nome, identita, classe }));
        const { data, error } = await state.sb.auth.signUp({
          email, password, options: { data: { nome } }
        });
        if (error) throw error;
        if (data.session) {
          await loadAll(); closeModal(); renderAll();
          toast(state.profile?.approvato ? "Benvenuto!" : "Registrazione completata: in attesa di approvazione.");
        } else {
          closeModal();
          toast("Controlla la tua email per confermare l'account, poi accedi.");
        }
      } else {
        const { error } = await state.sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await loadAll(); closeModal(); renderAll();
        toast("Accesso effettuato: " + email);
      }
    } catch (e) { toast("Errore: " + e.message); }
    submit.disabled = false;
  };
  body.querySelector("[data-google]").onclick = async () => {
    const { error } = await state.sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: location.href.split("#")[0] }
    });
    if (error) toast("Google: " + error.message + " (provider da abilitare in Supabase).");
  };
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
      <button type="button" class="btn btn-primary" data-logout>Esci</button>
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
  body.querySelector("[data-logout]").onclick = async () => {
    await state.sb.auth.signOut();
    state.user = null; state.profile = null;
    exitSiteEditing(true);
    await loadAll(); closeModal(); renderAll(); toast("Disconnesso.");
  };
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
  for (const n of state.notifications) {
    const item = document.createElement("div");
    item.className = "list-item";
    item.innerHTML = `<div><div>${escapeHtml(n.messaggio)}</div>
      <div class="mono small muted">${escapeHtml(new Date(n.creato).toLocaleString("it-IT"))}</div></div>
      ${n.letto ? "" : `<span class="tag tag-red">Nuova</span>`}`;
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
function openReviewQueue() {
  if (!canModerate()) return;
  const { body } = openModal("Coda di revisione", "");
  const waiting = state.tutorials.filter((t) => t.stato === "attesa");
  const rejected = state.tutorials.filter((t) => t.stato === "rifiutato");
  const renderList = (title, items) => {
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
      row.className = "list-item";
      row.innerHTML = `<div style="flex:1;min-width:200px">
          <strong>${escapeHtml(c.titolo || "Senza titolo")}</strong>
          <div class="mono small muted">${escapeHtml(CATEGORIES[c.categoria]?.label || c.categoria || "")}
          ${t.pubblico ? " · modifica di opera già online" : " · nuova opera"}</div>
          <div class="small">${escapeHtml(c.descrizione || "")}</div></div>
        <div class="row">
          <button type="button" class="btn btn-sm btn-alt" data-preview>Anteprima</button>
          <button type="button" class="btn btn-sm btn-yellow" data-edit>✎ Modifica</button>
          <button type="button" class="btn btn-sm btn-green" data-approve>✓ Approva</button>
          <button type="button" class="btn btn-sm btn-primary" data-reject>↩ Rifiuta</button>
        </div>`;
      row.querySelector("[data-preview]").onclick = () => {
        closeModal(); state.drawerId = t.id; renderDrawer(t, t.bozza); loadComments(t);
      };
      row.querySelector("[data-edit]").onclick = () => { closeModal(); openTutorialEditor(t.id); };
      row.querySelector("[data-approve]").onclick = async () => {
        const { error } = await state.sb.rpc("modera",
          { tid: t.id, ok: true, motivo: null, contenuto: t.bozza });
        if (error) return toast("Errore: " + error.message);
        toast("Approvato e pubblicato.");
        await loadTutorials(); renderAll(); openReviewQueue();
      };
      row.querySelector("[data-reject]").onclick = async () => {
        const motivo = await confirmDialog("Motivo del rifiuto (facoltativo):", true, "Nota per l'autore…");
        if (motivo === null) return;
        const { error } = await state.sb.rpc("modera",
          { tid: t.id, ok: false, motivo: motivo || null, contenuto: t.bozza });
        if (error) return toast("Errore: " + error.message);
        toast("Rifiutato; l'autore ha ricevuto una notifica.");
        await loadTutorials(); renderAll(); openReviewQueue();
      };
      body.appendChild(row);
    }
  };
  renderList("In attesa di revisione", waiting);
  renderList("Rifiutati di recente", rejected);
}

/* ================= Upload con progresso reale ================= */
function compressImage(file) {
  return new Promise((resolve) => {
    if (!file.type.startsWith("image/") || file.type === "image/gif") return resolve(file);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const max = 1440;
      let { width, height } = img;
      if (width <= max && height <= max && file.size < 900 * 1024) return resolve(file);
      if (width > max || height > max) {
        const ratio = Math.min(max / width, max / height);
        width = Math.round(width * ratio); height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      canvas.getContext("2d").drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => {
        if (blob && blob.size < file.size) {
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg",
            { type: "image/jpeg" }));
        } else resolve(file);
      }, "image/jpeg", 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}
async function uploadMedia(file, onProgress) {
  if (!file) throw new Error("Nessun file selezionato");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("File oltre il limite di 50 MB.");
  const isVideo = file.type.startsWith("video/");
  if (!isVideo && !file.type.startsWith("image/")) {
    throw new Error("Formato non supportato: usa immagini o video.");
  }
  onProgress?.(5, "Preparazione " + file.name);
  const processed = isVideo ? file : await compressImage(file);
  if (processed.size > MAX_UPLOAD_BYTES) throw new Error("File oltre il limite di 50 MB.");
  const { data } = await state.sb.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sessione scaduta: accedi di nuovo.");
  const safeName = Date.now() + "-" + processed.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = state.user.id + "/" + safeName;
  const url = SUPABASE_URL + "/storage/v1/object/media/" +
    path.split("/").map(encodeURIComponent).join("/");
  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.setRequestHeader("Authorization", "Bearer " + token);
    xhr.setRequestHeader("apikey", SUPABASE_PUBLISHABLE_KEY);
    xhr.setRequestHeader("x-upsert", "true");
    xhr.setRequestHeader("Content-Type", processed.type || "application/octet-stream");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round(e.loaded / e.total * 100), file.name);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error("Upload fallito (" + xhr.status + "): " + xhr.responseText.slice(0, 160)));
    };
    xhr.onerror = () => reject(new Error("Upload fallito: errore di rete."));
    xhr.send(processed);
  });
  onProgress?.(100, file.name);
  return { tipo: isVideo ? "video" : "image",
           src: SUPABASE_URL + "/storage/v1/object/public/media/" + path };
}
function pickAndUpload(onProgress) {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime";
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      try { resolve(await uploadMedia(f, onProgress)); }
      catch (e) { reject(e); }
    };
    input.click();
  });
}
/* ================= Editor tutorial ================= */
let draftTutorial = null;
function openTutorialEditor(id) {
  if (!requireApproved("creare tutorial")) return;
  const existing = id ? state.tutorials.find((t) => t.id === id) : null;
  if (existing && !canEditTutorial(existing)) {
    toast("Non hai i permessi per modificare questa opera."); return;
  }
  const base = existing ? clone(existing.bozza || existing.pubblico || {}) : {};
  draftTutorial = {
    id: existing?.id || null,
    stato: existing?.stato || "bozza",
    hasPublic: Boolean(existing?.pubblico),
    content: {
      titolo: base.titolo || "", descrizione: base.descrizione || "",
      categoria: base.categoria || "gesso", firma: base.firma || "completo",
      copertina: base.copertina || { tipo: "image", src: "" },
      nota_esposizione: base.nota_esposizione || "",
      passi: (base.passi?.length ? base.passi : [{ testo: "", media: { tipo: "image", src: "" } }])
        .map((s) => ({ testo: s.testo || "", media: s.media || { tipo: "image", src: "" } }))
    }
  };
  const { body, card } = openModal(existing ? "Modifica opera / tutorial" : "Nuova opera / tutorial", "");
  const c = draftTutorial.content;
  body.innerHTML = `
    ${draftTutorial.hasPublic ? `<div class="warn">La versione pubblicata resta online finché la modifica non viene approvata.</div>` : ""}
    <div class="grid2">
      <label class="field"><span>Titolo *</span><input type="text" data-titolo value="${escapeHtml(c.titolo)}" /></label>
      <label class="field"><span>Categoria</span><select data-categoria>
        ${Object.entries(CATEGORIES).map(([k, v]) =>
          `<option value="${k}" ${c.categoria === k ? "selected" : ""}>${v.sym} ${escapeHtml(v.label)}</option>`).join("")}
      </select></label>
    </div>
    <div class="grid2">
      <label class="field"><span>Firma autore</span><select data-firma>
        <option value="completo" ${c.firma === "completo" ? "selected" : ""}>Nome completo</option>
        <option value="nome" ${c.firma === "nome" ? "selected" : ""}>Solo nome</option>
        <option value="anonimo" ${c.firma === "anonimo" ? "selected" : ""}>Anonimo</option>
      </select></label>
      <label class="field"><span>Nota esposizione (facoltativa)</span>
        <input type="text" data-nota value="${escapeHtml(c.nota_esposizione)}" placeholder="Es. Sala A · Basamento 01" /></label>
    </div>
    <label class="field"><span>Descrizione</span>
      <textarea data-descrizione rows="3">${escapeHtml(c.descrizione)}</textarea></label>
    <div class="progress-wrap">
      <div class="row between mono small"><span data-upload-label>Max 50 MB · compressione immagini automatica</span>
      <span data-upload-pct>0%</span></div>
      <div class="progress-track"><div class="progress-bar" data-upload-bar></div></div>
    </div>
    <div>
      <div class="row between"><strong class="mono small">COPERTINA (foto o video)</strong>
      <button type="button" class="btn btn-sm btn-yellow" data-cover-upload>⬆ Carica media</button></div>
      <div class="cover-preview" data-cover-preview title="Tocca per sostituire"></div>
    </div>
    <div class="step-edit">
      <strong class="mono small">TESTO MULTI-RIGA → FASI</strong>
      <p class="muted small" style="margin:0">Una riga = una fase. Le foto esistenti vengono mantenute in ordine.</p>
      <textarea data-multiline rows="3" placeholder="1. Prepara la base…&#10;2. Versa il gesso…"></textarea>
      <div class="row"><button type="button" class="btn btn-sm btn-yellow" data-split>✂ Dividi in fasi</button>
      <button type="button" class="btn btn-sm btn-alt" data-add-step>+ Aggiungi fase</button></div>
    </div>
    <strong class="mono small">FASI DI LAVORAZIONE</strong>
    <div data-steps style="display:flex;flex-direction:column;gap:.7rem"></div>`;
  const foot = document.createElement("div");
  foot.className = "modal-foot";
  foot.innerHTML = `<span class="row">
      ${existing ? `<button type="button" class="btn btn-dark" data-delete>🗑 Elimina</button>` : ""}
      ${canModerate() && existing ? `<button type="button" class="btn btn-green" data-approve>✓ Approva e pubblica</button>` : ""}
    </span>
    <span class="row">
      <button type="button" class="btn btn-blue" data-preview>👁 Anteprima</button>
      <button type="button" class="btn btn-alt" data-save-draft>Salva bozza</button>
      <button type="button" class="btn btn-primary" data-submit-review>Invia in revisione</button>
    </span>`;
  card.appendChild(foot);
  const progress = (pct, label) => {
    body.querySelector("[data-upload-bar]").style.width = pct + "%";
    body.querySelector("[data-upload-pct]").textContent = Math.round(pct) + "%";
    if (label) body.querySelector("[data-upload-label]").textContent = label;
  };
  const syncInputs = () => {
    c.titolo = body.querySelector("[data-titolo]").value.trim();
    c.categoria = body.querySelector("[data-categoria]").value;
    c.firma = body.querySelector("[data-firma]").value;
    c.nota_esposizione = body.querySelector("[data-nota]").value.trim();
    c.descrizione = body.querySelector("[data-descrizione]").value.trim();
  };
  const renderCover = () => {
    const box = body.querySelector("[data-cover-preview]");
    box.innerHTML = c.copertina?.src ? mediaHtml(c.copertina, c.titolo)
      : `<p class="muted small" style="padding:1rem">Nessuna copertina: tocca per caricare.</p>`;
  };
  const uploadCover = async () => {
    try {
      const media = await pickAndUpload(progress);
      if (media) { c.copertina = media; renderCover(); toast("Copertina caricata."); }
    } catch (e) { toast("Errore: " + e.message); }
  };
  body.querySelector("[data-cover-upload]").onclick = uploadCover;
  body.querySelector("[data-cover-preview]").onclick = uploadCover;
  const renderSteps = () => {
    const wrap = body.querySelector("[data-steps]");
    wrap.innerHTML = "";
    c.passi.forEach((step, i) => {
      const row = document.createElement("div");
      row.className = "step-edit";
      row.innerHTML = `<div class="row between">
          <span class="tag">Fase ${i + 1}</span>
          <span class="row">
            <button type="button" class="btn btn-sm btn-alt" data-up ${i === 0 ? "disabled" : ""}>↑</button>
            <button type="button" class="btn btn-sm btn-alt" data-down ${i === c.passi.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" class="btn btn-sm btn-primary" data-del>✕</button>
          </span></div>
        <textarea rows="2" data-step-text placeholder="Descrivi questa fase…">${escapeHtml(step.testo)}</textarea>
        <div class="row">
          ${step.media?.src
            ? (step.media.tipo === "video"
              ? `<span class="tag tag-blue">Video ▶</span>`
              : `<img class="thumb" data-thumb src="${escapeHtml(safeUrl(step.media.src))}" alt="" />`)
            : `<span class="muted small">Nessuna foto/video</span>`}
          <button type="button" class="btn btn-sm btn-alt" data-step-upload>Sostituisci foto / video</button>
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
        if (!c.passi.length) c.passi.push({ testo: "", media: { tipo: "image", src: "" } });
        renderSteps();
      };
      const up = async () => {
        try {
          const media = await pickAndUpload(progress);
          if (media) { step.media = media; renderSteps(); toast("Media caricato."); }
        } catch (e) { toast("Errore: " + e.message); }
      };
      row.querySelector("[data-step-upload]").onclick = up;
      const thumb = row.querySelector("[data-thumb]");
      if (thumb) thumb.onclick = up;
      wrap.appendChild(row);
    });
  };
  body.querySelector("[data-split]").onclick = () => {
    const lines = body.querySelector("[data-multiline]").value
      .split(/\r?\n/).map((l) => l.replace(/^\s*\d+[\.\)]\s*/, "").trim()).filter(Boolean);
    if (!lines.length) return toast("Scrivi almeno una riga.");
    const oldMedia = c.passi.map((s) => s.media);
    c.passi = lines.map((testo, i) => ({
      testo, media: oldMedia[i] || clone(c.copertina || { tipo: "image", src: "" })
    }));
    renderSteps(); toast("Fasi create: ora puoi sostituire le foto.");
  };
  body.querySelector("[data-add-step]").onclick = () => {
    c.passi.push({ testo: "", media: clone(c.copertina || { tipo: "image", src: "" }) });
    renderSteps();
  };
  const save = async (stato) => {
    syncInputs();
    if (!c.titolo) { toast("Il titolo è obbligatorio."); return null; }
    c.passi = c.passi.filter((s) => s.testo.trim() || s.media?.src);
    if (!c.passi.length) c.passi = [{ testo: "", media: { tipo: "image", src: "" } }];
    let res;
    if (draftTutorial.id) {
      res = await state.sb.from("tutorials")
        .update({ bozza: c, stato }).eq("id", draftTutorial.id).select("*").maybeSingle();
    } else {
      res = await state.sb.from("tutorials")
        .insert({ bozza: c, stato }).select("*").maybeSingle();
    }
    if (res.error) { toast("Errore: " + res.error.message); return null; }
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
    if (!await confirmDialog("Eliminare definitivamente questa opera?")) return;
    const { error } = await state.sb.from("tutorials").delete().eq("id", draftTutorial.id);
    if (error) return toast("Errore: " + error.message);
    await loadTutorials(); closeModal(); renderAll(); toast("Opera eliminata.");
  };
  renderCover(); renderSteps();
}

/* ================= Modifica sito ================= */
async function enterSiteEditing() {
  if (!canEditSite()) { toast("Non hai i permessi per modificare il sito."); return; }
  if (!state.siteDraft) {
    const { data } = await state.sb.from("site_config")
      .select("config").eq("id", "bozza").maybeSingle();
    state.siteDraft = data?.config?.pagine?.length
      ? normalizeConfig(data.config) : clone(state.sitePublic);
  }
  state.editing = true; state.previewDraft = false;
  await claimEditLock();
  renderAll();
  toast("Modalità modifica attiva.");
}
async function exitSiteEditing(silent) {
  state.editing = false; state.previewDraft = false;
  state.selectedBlockId = null; state.dragMode = false;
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
      banner.textContent = "⚠ " + (other.user_email || "Un altro utente") +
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
function pushUndo() {
  if (!state.siteDraft) return;
  state.undoStack.push(JSON.stringify(state.siteDraft));
  if (state.undoStack.length > 25) state.undoStack.shift();
  renderChromeButtons();
}
function performUndo() {
  const prev = state.undoStack.pop();
  if (!prev) return;
  state.siteDraft = JSON.parse(prev);
  renderAll(); toast("Ultima modifica annullata.");
}
let saveDraftTimer = null;
function scheduleSaveDraft() {
  clearTimeout(saveDraftTimer);
  saveDraftTimer = setTimeout(() => saveSiteDraft(false), 1200);
}
async function saveSiteDraft(notify) {
  if (!state.siteDraft || !canEditSite()) return false;
  const { error } = await state.sb.from("site_config")
    .upsert({ id: "bozza", config: state.siteDraft });
  if (error) { toast("Salvataggio bozza fallito: " + error.message); return false; }
  if (notify) toast("Bozza del sito salvata.");
  return true;
}
async function publishSite() {
  if (!await saveSiteDraft(false)) return;
  if (!await confirmDialog("Pubblicare la bozza del sito? La versione precedente resta nello storico (10 versioni).")) return;
  const { error } = await state.sb.rpc("pubblica_sito");
  if (error) return toast("Pubblicazione fallita: " + error.message);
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
  renderBlocks(); renderQuickBar();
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
  bar.innerHTML = `<span class="qb-label">${escapeHtml(BLOCK_TYPES[blk.tipo] || blk.tipo)}${blk.bloccato ? " 🔒" : ""}</span>`;
  const add = (label, fn, cls) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-sm " + (cls || "btn-alt");
    b.textContent = label; b.onclick = fn; bar.appendChild(b);
  };
  add("T Testo", quickEditText);
  add("🖼 Media", quickSwapMedia);
  const color = document.createElement("input");
  color.type = "color"; color.title = "Colore testo";
  color.value = blk.stile?.colore || "#111111";
  color.oninput = () => { blk.stile = blk.stile || {}; blk.stile.colore = color.value; renderBlocks(); scheduleSaveDraft(); };
  bar.appendChild(color);
  add("↕ Dim/Spazio", () => mutateDraft(() => {
    blk.stile = blk.stile || {};
    const sizes = ["", "1.1rem", "1.35rem", "0.95rem"];
    const pads = ["16px", "28px", "36px", "10px"];
    const next = (sizes.indexOf(blk.stile.fontSize || "") + 1) % sizes.length;
    blk.stile.fontSize = sizes[next]; blk.stile.padding = pads[next];
  }));
  add(blk.visibile === false ? "Mostra" : "👁 Nascondi",
    () => mutateDraft(() => blk.visibile = blk.visibile === false));
  add("↑", () => moveBlock(-1));
  add("↓", () => moveBlock(1));
  add(state.dragMode ? "✥ Trascina ON" : "✥ Trascina",
    () => { state.dragMode = !state.dragMode; renderAll(); },
    state.dragMode ? "btn-yellow" : "btn-alt");
  add("+ Avanzate", () => openAdvancedPanel(blk), "btn-blue");
  add("🗑", async () => {
    if (!await confirmDialog("Eliminare questo blocco?")) return;
    mutateDraft(() => {
      const page = currentPage();
      page.blocchi = page.blocchi.filter((b) => b.id !== blk.id);
      state.selectedBlockId = null;
    });
  }, "btn-primary");
  add("✕", () => { state.selectedBlockId = null; renderBlocks(); renderQuickBar(); });
}
function moveBlock(dir) {
  const page = currentPage();
  const i = page.blocchi.findIndex((b) => b.id === state.selectedBlockId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= page.blocchi.length) return;
  mutateDraft(() => { [page.blocchi[i], page.blocchi[j]] = [page.blocchi[j], page.blocchi[i]]; });
}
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
async function quickSwapMedia() {
  const blk = selectedBlock(); if (!blk) return;
  try {
    const media = await pickAndUpload((pct, label) => toast("Upload " + label + ": " + pct + "%"));
    if (!media) return;
    mutateDraft(() => {
      if (blk.tipo === "galleria") {
        blk.contenuto.immagini = blk.contenuto.immagini || [];
        blk.contenuto.immagini.unshift({ src: media.src, tipo: media.tipo, didascalia: "" });
      } else if (blk.tipo === "video" || blk.tipo === "immagine") {
        blk.contenuto.src = media.src;
        blk.tipo = media.tipo === "video" ? "video" : "immagine";
      } else {
        blk.contenuto.immagini = blk.contenuto.immagini || [];
        blk.contenuto.immagini.unshift({ src: media.src, tipo: media.tipo, didascalia: "" });
        blk.contenuto.src = media.src;
      }
    });
    toast("Media aggiornato nella bozza.");
  } catch (e) { toast("Errore: " + e.message); }
}
function enableDrag(sec, blk) {
  if (!state.dragMode || blk.bloccato || !blockEditableByMe(blk)) return;
  sec.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.target.closest("button,a,input,select,textarea,video,img")) return;
    e.preventDefault(); e.stopPropagation();
    pushUndo();
    const startX = e.clientX, startY = e.clientY;
    const origX = blk.x || 0, origY = blk.y || 0;
    document.body.classList.add("dragging");
    sec.setPointerCapture(e.pointerId);
    const move = (ev) => {
      let nx = origX + ev.clientX - startX;
      let ny = origY + ev.clientY - startY;
      nx = Math.max(-240, Math.min(240, Math.round(nx / 24) * 24));
      ny = Math.max(-240, Math.min(240, Math.round(ny / 24) * 24));
      blk.x = nx; blk.y = ny;
      sec.style.transform = `translate3d(${nx}px,${ny}px,0)`;
    };
    const up = () => {
      sec.removeEventListener("pointermove", move);
      sec.removeEventListener("pointerup", up);
      sec.removeEventListener("pointercancel", up);
      document.body.classList.remove("dragging");
      scheduleSaveDraft();
    };
    sec.addEventListener("pointermove", move);
    sec.addEventListener("pointerup", up);
    sec.addEventListener("pointercancel", up);
  });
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
    <label class="field"><span>Azione pulsante</span><select data-azione>
      ${[["nessuna", "Nessuna / link"], ["nuovo_tutorial", "Nuovo tutorial"],
         ["esposizione", "Guida mostra in evidenza"], ["su", "Torna su"]]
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
      warn.textContent = "⚠ Contrasto basso tra sfondo e testo: " + ratio.toFixed(1) +
        ":1 (consigliato almeno 4.5:1).";
    } else warn.classList.add("hidden");
  };
  body.querySelector("[data-bg]").oninput = checkContrast;
  body.querySelector("[data-colore]").oninput = checkContrast;
  checkContrast();
  body.querySelector("[data-reset]").onclick = () => mutateDraft(() => {
    blk.stile = { bg: "", colore: "", fontSize: "", padding: "", fontFamily: "", css: "" };
    blk.x = 0; blk.y = 0; blk.bloccato = false;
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
    });
    closeModal(); toast("Blocco aggiornato nella bozza.");
  };
}

/* ================= Studio ================= */
async function openStudio(tab) {
  if (!canEditSite()) return;
  if (!state.siteDraft) await enterSiteEditing();
  else if (!state.editing) { state.editing = true; await claimEditLock(); renderAll(); }
  const { body, card } = openModal("Studio · " + activeConfig().nome_sito, "yellow");
  const tabs = document.createElement("div");
  tabs.className = "tabs";
  const tabDefs = [["sito", "Sito"], ["pagine", "Pagine & blocchi"],
    ["versioni", "Versioni"], ["registro", "Registro"], ["backup", "Backup"]];
  for (const [key, label] of tabDefs) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn btn-sm " + (key === tab ? "btn-yellow" : "btn-alt");
    b.textContent = label;
    b.onclick = () => openStudio(key);
    tabs.appendChild(b);
  }
  card.insertBefore(tabs, body);
  if (tab === "sito") renderStudioSite(body);
  else if (tab === "pagine") renderStudioPages(body);
  else if (tab === "versioni") renderStudioVersions(body);
  else if (tab === "registro") renderStudioLogs(body);
  else renderStudioBackup(body);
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
    <label class="field"><span>Link piè di pagina (uno per riga: Etichetta | https://…)</span>
      <textarea data-footer-links rows="3" ${dis}>${escapeHtml((cfg.footer_links || [])
        .map((l) => l.etichetta + " | " + l.url).join("\n"))}</textarea></label>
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
    cfg.nome_sito = body.querySelector("[data-nome]").value.trim() || "Sculpture Lab";
    cfg.tema = body.querySelector("[data-tema]").value;
    cfg.font = body.querySelector("[data-font]").value;
    cfg.colori = {
      primario: body.querySelector("[data-col-primario]").value,
      secondario: body.querySelector("[data-col-secondario]").value,
      terziario: body.querySelector("[data-col-terziario]").value
    };
    cfg.footer = body.querySelector("[data-footer]").value;
    cfg.footer_links = body.querySelector("[data-footer-links]").value
      .split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
        const [etichetta, url] = l.split("|").map((s) => (s || "").trim());
        return { etichetta: etichetta || url, url: url || etichetta };
      }).filter((l) => /^https?:\/\//i.test(l.url) || l.url.startsWith("#"));
    renderAll(); scheduleSaveDraft();
  };
  body.querySelectorAll("input,select,textarea").forEach((el) => el.onchange = apply);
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
        <button type="button" class="btn btn-sm btn-primary" data-del-page>🗑</button>` : ""}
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
      if (!await confirmDialog("Eliminare la pagina “" + p.titolo + "”?")) return;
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
      ${blk.bloccato ? "🔒" : ""}${blk.visibile === false ? " · nascosto" : ""}</span>
      <span class="row">
        <button type="button" class="btn btn-sm btn-yellow" data-gear>⚙</button>
        <button type="button" class="btn btn-sm btn-alt" data-vis>${blk.visibile === false ? "Mostra" : "👁"}</button>
        <button type="button" class="btn btn-sm btn-primary" data-del>🗑</button>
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
      if (!await confirmDialog("Eliminare questo blocco?")) return;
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
    mutateDraft(() => { currentPage().blocchi.push(blk); state.selectedBlockId = blk.id; });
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
function renderStudioBackup(body) {
  body.innerHTML = `
    <p class="muted small">Esportazione manuale in JSON: configurazione del sito (pubblica e bozza)
    e opere pubblicate. Non contiene chiavi, password o dati degli utenti.</p>
    <div class="row">
      <button type="button" class="btn btn-yellow" data-export>⬇ Esporta backup JSON</button>
      ${isSuper() ? `<button type="button" class="btn btn-alt" data-import>⬆ Importa configurazione sito</button>
      <input type="file" accept="application/json,.json" data-import-file class="hidden" />` : ""}
    </div>
    <pre class="json" data-preview></pre>`;
  const backup = () => ({
    esportato_il: new Date().toISOString(),
    sito_pubblico: state.sitePublic,
    sito_bozza: state.siteDraft,
    opere_pubblicate: state.tutorials.filter((t) => t.pubblico)
      .map((t) => ({ id: t.id, in_evidenza: t.in_evidenza, pubblico: t.pubblico }))
  });
  body.querySelector("[data-preview]").textContent =
    JSON.stringify(backup(), null, 2).slice(0, 4000) + "\n…";
  body.querySelector("[data-export]").onclick = async () => {
    const blob = new Blob([JSON.stringify(backup(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "sculpture-lab-backup-" + Date.now() + ".json";
    a.click();
    URL.revokeObjectURL(a.href);
    if (state.user) {
      await state.sb.from("audit_logs").insert({
        attore_email: state.user.email, azione: "EXPORT_BACKUP",
        dettaglio: "Backup JSON esportato manualmente"
      });
    }
    toast("Backup esportato.");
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
