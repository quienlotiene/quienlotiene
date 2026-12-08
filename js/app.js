import { SUPABASE_URL, SUPABASE_KEY, WEB_URL } from "./config.js";
import { createSupa } from "./data.js";
import { createDemo } from "./demo.js";
import { art } from "./art.js";

// Dirección pública de la web: se usa en los links de invitación y de correo (dentro de la app instalada la dirección real es interna)
const webBase = () => WEB_URL || location.origin + location.pathname;
const db = SUPABASE_URL && SUPABASE_KEY ? createSupa({ SUPABASE_URL, SUPABASE_KEY, webBase: webBase() }) : createDemo();
const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const sheet = $("#sheet");

/* ---------------------------------------------------------------- utilidades */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ICONS = {
  home: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  box: "M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .6 3.5 2.3 3.5 5.2",
  sliders: "M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6",
  plus: "M12 5v14M5 12h14",
  back: "M15 5l-7 7 7 7",
  camera: "M4 8h3l1.5-2h7L17 8h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5h.01",
  check: "M5 12.5l4.5 4.5L19 7.5",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  chat: "M4 5h16v11H9l-5 4z",
  copy: "M9 9h11v11H9zM5 15V5h10",
  eye: "M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  eyeoff: "M3 3l18 18M10.6 6.2A9.6 9.6 0 0 1 12 5.5c6.4 0 10 6.5 10 6.5a17 17 0 0 1-3.2 4M6.5 7.6A16.6 16.6 0 0 0 2 12s3.6 6.5 10 6.5c1.6 0 3-.4 4.3-1M9.9 10a3 3 0 0 0 4.1 4.1",
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
const pwField = (id, name, label, auto, hint = "") => `<div class="field"><label for="${id}">${label}</label><div class="pw"><input id="${id}" name="${name}" type="password" autocomplete="${auto}" autocapitalize="none" required><button type="button" class="eye" data-act="toggle-pw" aria-label="Mostrar contraseña" aria-pressed="false">${ic("eye")}</button></div>${hint}</div>`;
const pwPair = (id, label, label2) => pwField(id, "password", label, "new-password", `<span class="hint">Mínimo 8 caracteres.</span>`) + pwField(id + "2", "password2", label2, "new-password", `<span class="hint" data-match aria-live="polite"></span>`);
const MARK = `<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="rotate(-10 20 20)"><rect x="4" y="7" width="32" height="26" rx="9" fill="var(--brand)"/><circle cx="12.5" cy="20" r="3" fill="var(--bg)"/><path d="M19.5 20.5l3.5 3.5 6.5-7" fill="none" stroke="var(--brand-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;

const CATS = [["cocina", "Cocina"], ["herramientas", "Herramientas"], ["ropa", "Ropa"], ["libros", "Libros"], ["deportes", "Deportes y camping"], ["electronica", "Electrónica"], ["otros", "Otros"]];
const catName = (id) => (CATS.find((c) => c[0] === id) || [, "Otros"])[1];
const TINTS = ["#ffd9a0", "#ffc2b3", "#bfe9d9", "#c9d0ff", "#f6c9e8", "#dcec9f"];
const tint = (s) => TINTS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];
const initials = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const pad = (n) => String(n).padStart(2, "0");
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const daysSince = (s) => Math.max(0, Math.round((new Date(today() + "T00:00:00") - new Date(String(s).slice(0, 10) + "T00:00:00")) / 864e5));
const fmtDate = (s) => new Date(String(s).slice(0, 10) + "T00:00:00").toLocaleDateString("es-AR", { day: "numeric", month: "short" });
const plural = (n, one, many) => (n === 1 ? one : many);
const agoText = (d) => (d === 0 ? "desde hoy" : `hace ${d} ${plural(d, "día", "días")}`);

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 3200);
}
function errMsg(e) {
  const m = String((e && e.message) || e || "");
  if (/Invalid login/i.test(m)) return "El correo o la contraseña no coinciden.";
  if (/not confirmed/i.test(m)) return "Todavía no confirmaste tu correo. Revisá tu bandeja de entrada.";
  if (/already registered|already been registered/i.test(m)) return "Ese correo ya tiene una cuenta. Entrá o recuperá la contraseña.";
  if (/duplicate key|unique/i.test(m)) return "Eso ya existe.";
  if (/rate limit|too many/i.test(m)) return "Demasiados intentos. Esperá unos minutos y probá de nuevo.";
  if (/request closed/i.test(m)) return "Ese pedido ya se resolvió.";
  if (/not allowed/i.test(m)) return "No podés responder ese pedido.";
  if (/Failed to fetch|NetworkError/i.test(m)) return "No hay conexión. Revisá internet y probá de nuevo.";
  return m || "Algo salió mal. Probá de nuevo.";
}

/* ---------------------------------------------------------------- tema y apariencia */
function applyTheme(t) {
  const r = document.documentElement;
  if (t === "light" || t === "dark") r.dataset.theme = t; else delete r.dataset.theme;
  try { localStorage.setItem("ltv-theme", t); } catch {}
}
const savedTheme = () => { try { return localStorage.getItem("ltv-theme") || "auto"; } catch { return "auto"; } };

const STYLES = [["clasico", "Clásico", ["#eef1f8", "#2b44ff", "#11162b"]], ["rosa", "Rosa pastel", ["#fdf0f4", "#d6407f", "#3a1830"]], ["oceano", "Océano", ["#e9f4f6", "#0b7c8f", "#0a2a33"]], ["bosque", "Bosque", ["#eef3ea", "#2f7d3a", "#16241a"]], ["atardecer", "Atardecer", ["#fbf0e6", "#e2551d", "#2b1710"]]];
const ACCENTS = ["#2b44ff", "#d6407f", "#0b7c8f", "#2f7d3a", "#e2551d", "#7a3cff", "#c79100", "#e03131"];
const FONTS = [["moderna", "Moderna"], ["sistema", "Simple"], ["serif", "Con serif"]];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const inkOn = (h) => (lum(h) > .35 ? "#11162b" : "#ffffff");
const lighten = (h, k) => hex(rgb(h).map((v) => v + (255 - v) * k));
function savedLook() { try { return { style: "clasico", accent: "", font: "moderna", ...JSON.parse(localStorage.getItem("ltv-look") || "{}") }; } catch { return { style: "clasico", accent: "", font: "moderna" }; } }
function applyLook(look) {
  const r = document.documentElement;
  if (look.style && look.style !== "clasico") r.dataset.style = look.style; else delete r.dataset.style;
  if (look.font && look.font !== "moderna") r.dataset.font = look.font; else delete r.dataset.font;
  const vars = {};
  if (look.accent) {
    const d = lighten(look.accent, .45);
    Object.assign(vars, { "--a-l": look.accent, "--a-li": inkOn(look.accent), "--a-d": d, "--a-di": inkOn(d) });
    r.dataset.accent = "custom";
  } else delete r.dataset.accent;
  ["--a-l", "--a-li", "--a-d", "--a-di"].forEach((k) => r.style.removeProperty(k));
  Object.entries(vars).forEach(([k, v]) => r.style.setProperty(k, v));
  try { localStorage.setItem("ltv-look", JSON.stringify({ style: look.style, accent: look.accent, font: look.font, vars })); } catch {}
}
function setLook(patch) {
  applyLook({ ...savedLook(), ...patch });
  const m = $("#main"); if (m && location.hash.startsWith("#/ajustes")) m.innerHTML = viewSettings();
}

/* ---------------------------------------------------------------- estado */
const S = { user: null, me: null, email: "", items: [], friends: [], recovery: false, authMode: "in", authNote: "", filter: "todas", q: "", draft: null, lend: null, requests: { incoming: [], mine: [] }, ask: null, reply: null, batch: null, afterSave: null, preName: "", freq: {}, labelFor: null };
const fold = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const LABELS = ["Esposo/a", "Pareja", "Hijo/a", "Mamá/Papá", "Hermano/a", "Cuñado/a", "Suegro/a", "Abuelo/a", "Primo/a", "Amigo/a", "Vecino/a", "Compañero/a de trabajo"];
const FREQ_MAX = 5;
const sTxt = (p) => esc(fold(`${p.display_name} ${p.username} ${p.label || ""}`));
const whoHtml = (p) => `${esc(p.display_name)}${p.label ? `<small>${esc(p.label)}</small>` : ""}`;
const finder = (target) => `<input type="search" class="finder" data-find="${target}" placeholder="Buscar por nombre o etiqueta" aria-label="Buscar por nombre o etiqueta" autocomplete="off" autocapitalize="none">`;
const noneMsg = (extra = "") => `<p class="hint" data-none hidden>No encontramos a nadie con ese nombre.${extra}</p>`;
const accepted = () => S.friends.filter((f) => f.status === "accepted").map((f) => f.profile);
const personName = (id) => (id === S.me.id ? S.me.display_name : (S.friends.find((f) => f.profile.id === id) || { profile: { display_name: "alguien" } }).profile.display_name);
const borrowedByMe = (it) => it.loan && it.loan.borrower_user_id === S.me.id;
const isOut = (it) => it.loan && !borrowedByMe(it);
const mineOrShared = (it) => !borrowedByMe(it) || it.owner_id === S.me.id;

async function refresh() { [S.items, S.friends, S.requests, S.freq] = await Promise.all([db.items(), db.friends(), db.requests(), db.borrowerCounts()]); }
async function load(session) {
  try {
    S.user = session.user;
    S.me = await db.profile();
    S.email = await db.email();
    await refresh();
  } catch (e) {
    S.user = null; S.me = null;
    try { await db.signOut(); } catch {}
    toast("No se pudo cargar tu cuenta: " + errMsg(e));
    throw e;
  }
}

/* ---------------------------------------------------------------- piezas visuales */
function sticker(loan) {
  const d = daysSince(loan.lent_at);
  const late = loan.due_at && loan.due_at < today();
  const cls = late || d >= 21 ? "warn" : d <= 3 ? "ok" : "";
  return `<span class="sticker ${cls}" title="${late ? "Pasó la fecha de devolución" : agoText(d)}">${d}<small>${plural(d, "día", "días")}</small></span>`;
}
function tile(it) {
  const photo = it.photo_path ? `<img data-p="${esc(it.photo_path)}" alt="" loading="lazy">` : `<b aria-hidden="true">${esc((it.name.trim()[0] || "?").toUpperCase())}</b>`;
  let st = `<div class="st in">En casa</div>`;
  if (borrowedByMe(it)) st = `<div class="st">De ${esc(personName(it.owner_id))}</div>`;
  else if (it.loan) st = `<div class="st">Lo tiene ${esc(it.loan.borrower_name)}</div>`;
  return `<a class="tile" href="#/cosa/${it.id}" style="--tint:${tint(it.name)}">${it.loan ? sticker(it.loan) : ""}<div class="ph">${photo}</div><div class="nm">${esc(it.name)}</div>${st}</a>`;
}
const avatar = (p, big, zoom) => {
  const name = typeof p === "string" ? p : p.display_name, cls = "avatar" + (big ? " lg" : "");
  if (p && p.avatar_path) return `<img class="${cls}${zoom ? " zoomable" : ""}" data-p="${esc(p.avatar_path)}" ${zoom ? `data-zoom="${esc(name)}" tabindex="0" role="button" ` : ""}alt="${zoom ? `Ver foto de ${esc(name)} más grande` : ""}" style="background:${tint(name)}">`;
  return `<span class="${cls}" style="background:${tint(name)}" aria-hidden="true">${esc(initials(name))}</span>`;
};
function zoomPhoto(path, name) {
  openSheet(`<div class="zoom"><img data-p="${esc(path)}" alt="Foto de ${esc(name)}"><p class="t">${esc(name)}</p><div class="acts"><button class="btn alt" data-act="close">Cerrar</button></div></div>`);
  hydratePhotos(sheet);
}

async function hydratePhotos(root = document) {
  const imgs = [...root.querySelectorAll("img[data-p]")];
  if (!imgs.length) return;
  const map = await db.photoUrls([...new Set(imgs.map((i) => i.dataset.p))]);
  imgs.forEach((i) => { if (map[i.dataset.p]) i.src = map[i.dataset.p]; });
}

function shell(active, inner) {
  const links = [["#/", "home", "Inicio", "/"], ["#/cosas", "box", "Mis cosas", "/cosas"], ["#/personas", "users", "Personas", "/personas"], ["#/ajustes", "sliders", "Ajustes", "/ajustes"]];
  const cur = (p) => (active === p ? ' aria-current="page"' : "");
  const badge = (l) => (l[3] === "/" && pendingCount() ? `<b class="badge" aria-label="${pendingCount()} pedidos">${pendingCount()}</b>` : "");
  const nav = (l) => `<a href="${l[0]}"${cur(l[3])}>${ic(l[1])}<span>${l[2]}</span>${badge(l)}</a>`;
  app.innerHTML = `
  <div class="shell">
    <aside class="side">
      <a class="brandmark" href="#/">${MARK}¿Quién lo tiene?</a>
      ${links.map((l) => `<a class="nl" href="${l[0]}"${cur(l[3])}>${ic(l[1])}${l[2]}${badge(l)}</a>`).join("")}
      <a class="btn" href="#/nueva">${ic("plus")}Agregar cosa</a>
      <div class="me">${avatar(S.me)}<span>${esc(S.me.display_name)}</span></div>
    </aside>
    <div>
      <header class="topbar"><a class="brandmark" href="#/">${MARK}¿Quién lo tiene?</a><a href="#/ajustes" aria-label="Ajustes">${avatar(S.me)}</a></header>
      <main class="main" id="main">${inner}</main>
    </div>
    <nav class="nav" aria-label="Principal">${nav(links[0])}${nav(links[1])}<a class="fab" href="#/nueva" aria-label="Agregar cosa">${ic("plus")}</a>${nav(links[2])}${nav(links[3])}</nav>
  </div>`;
  window.scrollTo(0, 0);
  hydratePhotos();
}

/* ---------------------------------------------------------------- pantallas */
function viewHome() {
  const out = S.items.filter(isOut).sort((a, b) => a.loan.lent_at.localeCompare(b.loan.lent_at));
  const mine = S.items.filter(borrowedByMe);
  const own = S.items.filter(mineOrShared);
  let hero;
  if (!own.length && !mine.length) {
    hero = `<div class="hero"><h1>Todavía no cargaste nada.</h1><p>Sacale una foto a lo que más prestás y anotá a quién se lo diste.</p></div>
      <div class="empty"><h2>Empecemos por una cosa</h2><p>Un tupper, una herramienta, un libro. Con foto y nombre alcanza.</p><a class="btn" href="#/nueva">${ic("plus")}Agregar mi primera cosa</a></div>`;
    return homeExtras() + hero;
  }
  if (!out.length) {
    hero = `<div class="hero"><h1>Todo está en casa.</h1><p>No hay nada prestado. Cuando prestes algo, aparece acá con los días que lleva afuera.</p></div>`;
  } else {
    const o = out[0], d = daysSince(o.loan.lent_at);
    hero = `<div class="hero"><h1>${out.length} ${plural(out.length, "cosa anda", "cosas andan")} de paseo.</h1><p>La que más hace que salió es ${esc(o.name)}: la tiene ${esc(o.loan.borrower_name)} ${agoText(d)}.</p></div>`;
  }
  const groups = new Map();
  out.forEach((it) => { const k = it.loan.borrower_user_id || "n:" + it.loan.borrower_name.toLowerCase(); if (!groups.has(k)) groups.set(k, { name: it.loan.borrower_name, items: [] }); groups.get(k).items.push(it); });
  let html = hero + homeExtras();
  groups.forEach((g) => {
    html += `<section class="person"><div class="person-head">${avatar(g.name, true)}<div><h2>${esc(g.name)}</h2><div class="sub">tiene ${g.items.length} ${plural(g.items.length, "cosa tuya", "cosas tuyas")}</div></div></div><div class="grid">${g.items.map(tile).join("")}</div></section>`;
  });
  if (mine.length) html += `<h2 class="h2">Tenés prestado</h2><div class="grid">${mine.map(tile).join("")}</div>`;
  return html;
}

/* ---------------------------------------------------------------- avisos y pedidos en Inicio */
const REMIND_AFTER = 14; // días afuera a partir de los cuales la app empieza a recordar
function reminders() {
  return S.items.filter((it) => it.loan)
    .map((it) => ({ it, d: daysSince(it.loan.lent_at), lateDue: !!(it.loan.due_at && it.loan.due_at < today()) }))
    .filter((r) => r.lateDue || r.d >= REMIND_AFTER).sort((a, b) => b.d - a.d).slice(0, 4);
}
function remindText({ it, d, lateDue }) {
  const l = it.loan, name = `“${esc(it.name)}”`, who = esc(l.borrower_name);
  if (borrowedByMe(it)) return lateDue ? `Te tocaba devolver ${name} el ${fmtDate(l.due_at)}. ${esc(personName(it.owner_id))} lo está esperando.` : `Hace ${d} días que tenés ${name} de ${esc(personName(it.owner_id))}. ¿Ya lo devolviste?`;
  if (lateDue) return `${who} se pasó de la fecha: ${name} tenía que volver el ${fmtDate(l.due_at)}.`;
  const v = [`${name} lleva ${d} días de vacaciones en lo de ${who}.`, `Hace ${d} días que ${name} anda de paseo con ${who}.`, `${who} ya se encariñó con ${name}: van ${d} días.`];
  return v[[...it.id].reduce((a, c) => a + c.charCodeAt(0), 0) % v.length];
}
const pendingCount = () => S.requests.incoming.filter((r) => r.status === "open" && !r.my_answer).length;

function reqCard(r) {
  const yes = r.targets.find((t) => t.answer === "yes");
  const line = (t) => `<span class="pill ${t.answer === "yes" ? "in" : ""}">${esc(personName(t.user_id))}: ${t.answer === "yes" ? "dijo que sí" : t.answer === "no" ? "no tiene" : "sin responder"}</span>${t.note ? `<span class="hint">“${esc(t.note)}”</span>` : ""}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(`Hola! Vi que me podés prestar: ${r.text}. ¿Cuándo lo paso a buscar? Gracias 🙂`)}`;
  return `<div class="req"><h3>${esc(r.text)}</h3>${r.needed_by ? `<div class="sub">Para el ${fmtDate(r.needed_by)}</div>` : ""}
    ${yes ? `<div class="notice" style="background:var(--mint-soft);color:var(--ink)">${esc(personName(yes.user_id))} te lo presta${yes.note ? `: “${esc(yes.note)}”` : ""}.</div>` : ""}
    <div class="tg">${r.targets.map(line).join("")}</div>
    <div class="btnrow" style="margin-top:12px">${yes ? `<a class="btn soft sm" target="_blank" rel="noopener" href="${wa}">${ic("chat")}Coordinar por WhatsApp</a>` : ""}${r.status === "open" ? `<button class="btn alt sm" data-act="req-close" data-id="${r.id}">Cerrar pedido</button>` : ""}</div></div>`;
}
function homeExtras() {
  let h = `<div class="btnrow"><a class="btn soft" href="#/pedir">Pedir algo prestado</a></div>`;
  const rem = reminders();
  if (rem.length) h += `<section aria-label="Para recordar"><h2 class="h2">Para recordar</h2><div class="list remind">${rem.map((r) => `<div class="row"><a class="grow t" href="#/cosa/${r.it.id}">${remindText(r)}</a>${borrowedByMe(r.it) ? "" : `<a class="btn soft sm" target="_blank" rel="noopener" href="${waLink(r.it)}">${ic("chat")}Recordarle</a>`}</div>`).join("")}</div></section>`;
  const inc = S.requests.incoming.filter((r) => r.status === "open" && !r.my_answer);
  if (inc.length) h += `<section aria-label="Te piden"><h2 class="h2">Te piden</h2><div class="list">${inc.map((r) => `<div class="req"><div class="person-head" style="margin-bottom:12px">${avatar(personName(r.requester_id))}<div><div class="sub">${esc(personName(r.requester_id))} necesita</div><h3>${esc(r.text)}</h3>${r.needed_by ? `<div class="sub">Para el ${fmtDate(r.needed_by)}</div>` : ""}</div></div><div class="btnrow"><button class="btn sm" data-act="req-yes" data-id="${r.id}">Sí, tengo</button><button class="btn alt sm" data-act="req-no" data-id="${r.id}">No tengo</button></div></div>`).join("")}</div></section>`;
  const mine = S.requests.mine.filter((r) => r.status === "open" || daysSince(r.created_at) <= 7);
  if (mine.length) h += `<section aria-label="Tus pedidos"><h2 class="h2">Tus pedidos</h2><div class="list">${mine.map(reqCard).join("")}</div></section>`;
  return h;
}

function viewThings() {
  const filters = [["todas", "Todas"], ["casa", "En casa"], ["afuera", "Afuera"], ["compartidas", "Compartidas"]];
  const html = `
  <div class="hero"><h1>Mis cosas</h1></div>
  <div class="drop" id="drop"><div><b>Cargá varias de una vez</b><p class="hint">Elegí o arrastrá las fotos. Cada una se convierte en una cosa y después les ponés nombre.</p></div><label class="btn sm">${ic("image")}Elegir fotos<input class="sr" type="file" accept="image/*" multiple data-batch></label></div>
  <div class="searchbar">${ic("search")}<label class="sr" for="q">Buscar</label><input id="q" type="search" placeholder="Buscar por nombre" value="${esc(S.q)}" autocomplete="off"></div>
  <div class="chips filters" role="group" aria-label="Filtrar">${filters.map((f) => `<button class="chip" type="button" data-act="filter" data-v="${f[0]}" aria-pressed="${S.filter === f[0]}">${f[1]}</button>`).join("")}</div>
  <div id="grid"></div>`;
  return html;
}
function fillGrid() {
  const g = $("#grid"); if (!g) return;
  const q = S.q.trim().toLowerCase();
  const list = S.items.filter(mineOrShared).filter((it) => {
    if (q && !it.name.toLowerCase().includes(q)) return false;
    if (S.filter === "casa") return !it.loan;
    if (S.filter === "afuera") return !!it.loan;
    if (S.filter === "compartidas") return it.shared_with.length > 0 || it.owner_id !== S.me.id;
    return true;
  });
  g.innerHTML = list.length ? `<div class="grid">${list.map(tile).join("")}</div>` : `<div class="empty"><h2>${S.items.length ? "No hay nada con ese filtro" : "Todavía no hay cosas"}</h2><p>${S.items.length ? "Probá con otra búsqueda o cambiá el filtro." : "Agregá la primera con una foto y un nombre."}</p>${S.items.length ? "" : `<a class="btn" href="#/nueva">${ic("plus")}Agregar cosa</a>`}</div>`;
  hydratePhotos(g);
}

function waLink(it) {
  const l = it.loan, phone = String(l.borrower_phone || "").replace(/\D/g, "");
  const msg = `Hola ${l.borrower_name}! Te escribo por ${it.name}, que te presté el ${fmtDate(l.lent_at)}. ¿Cuándo me lo podés devolver? Gracias 🙂`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

function viewItem(id) {
  const it = S.items.find((x) => x.id === id);
  if (!it) return `<button class="back" data-act="back">${ic("back")}Volver</button><div class="empty"><h2>No encontramos esa cosa</h2><p>Puede que la hayan borrado o que ya no esté compartida con vos.</p><a class="btn" href="#/cosas">Ir a Mis cosas</a></div>`;
  const mine = it.owner_id === S.me.id, loan = it.loan;
  const photo = it.photo_path ? `<img data-p="${esc(it.photo_path)}" alt="Foto de ${esc(it.name)}">` : `<b aria-hidden="true">${esc((it.name.trim()[0] || "?").toUpperCase())}</b>`;
  const owner = mine ? (it.shared_with.length ? `Compartido con ${it.shared_with.map(personName).map(esc).join(", ")}` : "Es tuyo") : `De ${esc(personName(it.owner_id))}`;
  let state = "";
  if (borrowedByMe(it)) {
    const d = daysSince(loan.lent_at);
    state = `<div class="status"><h2>Lo tenés vos</h2><p>Te lo prestó ${esc(personName(it.owner_id))} ${agoText(d)}${loan.due_at ? `, para devolver el ${fmtDate(loan.due_at)}` : ""}.</p>
      <div class="acts">${loan.borrower_says_returned_at ? `<span class="pill in">Ya avisaste que lo devolviste</span>` : `<button class="btn" data-act="say-returned" data-loan="${loan.id}">${ic("check")}Ya lo devolví</button>`}</div></div>`;
  } else if (loan) {
    const d = daysSince(loan.lent_at), late = loan.due_at && loan.due_at < today();
    state = `<div class="status"><h2>Lo tiene ${esc(loan.borrower_name)}</h2>
      <p>Se lo prestaste el ${fmtDate(loan.lent_at)} (${agoText(d)}).${loan.due_at ? ` Quedó en devolverlo el ${fmtDate(loan.due_at)}${late ? ", y ya pasó la fecha" : ""}.` : ""}</p>
      ${loan.borrower_says_returned_at ? `<div class="notice">${esc(loan.borrower_name)} avisó que ya lo devolvió. Confirmalo con “Ya volvió”.</div>` : ""}
      ${loan.place_note || loan.place_photo_path ? `<div class="placeph">${loan.place_photo_path ? `<img data-p="${esc(loan.place_photo_path)}" alt="Foto de dónde quedó">` : ""}<small>${esc(loan.place_note || "Dónde quedó")}</small></div>` : ""}
      <div class="acts"><button class="btn" data-act="return" data-id="${it.id}">${ic("check")}Ya volvió</button><a class="btn alt" href="${waLink(it)}" target="_blank" rel="noopener">${ic("chat")}Recordarle por WhatsApp</a></div></div>`;
  } else {
    state = `<div class="status"><h2>Está en casa</h2><p>${it.home_place ? `Se guarda en: ${esc(it.home_place)}.` : "Todavía no anotaste dónde se guarda."}</p><div class="acts"><button class="btn" data-act="lend" data-id="${it.id}">Prestar</button></div></div>`;
  }
  return `<button class="back" data-act="back">${ic("back")}Volver</button>
  <div class="detail">
    <div class="tile" style="--tint:${tint(it.name)}">${loan ? sticker(loan) : ""}<div class="ph">${photo}</div></div>
    <div>
      <h1>${esc(it.name)}</h1>
      <div class="meta"><span class="pill">${catName(it.category)}</span><span class="pill">${owner}</span>${!loan ? `<span class="pill in">En casa</span>` : late(loan) ? `<span class="pill late">Fuera de fecha</span>` : `<span class="pill out">Afuera</span>`}</div>
      ${it.note ? `<p class="sub" style="margin-top:14px">${esc(it.note)}</p>` : ""}
      ${state}
      <div class="history" id="hist"></div>
      ${mine ? `<div class="acts" style="display:flex;gap:10px;margin-top:26px"><a class="btn alt sm" href="#/editar/${it.id}">Editar</a><button class="btn danger sm" data-act="delete-item" data-id="${it.id}">Eliminar</button></div>` : ""}
    </div>
  </div>`;
}
const late = (l) => l.due_at && l.due_at < today();

async function fillHistory(id) {
  const h = await db.loanHistory(id);
  const el = $("#hist"); if (!el || !h.length) return;
  el.innerHTML = `<h2 style="font-size:20px;margin-bottom:6px">Ya viajó ${h.length} ${plural(h.length, "vez", "veces")}</h2><ul>${h.slice(0, 6).map((x) => `<li>${fmtDate(x.lent_at)} a ${fmtDate(x.returned_at)}: con ${esc(x.borrower_name)}${x.return_note ? ` · ${esc(x.return_note)}` : ""}</li>`).join("")}</ul>`;
}

function viewForm(id) {
  if (!S.draft || S.draft.key !== (id || "new")) {
    const it = id && S.items.find((x) => x.id === id);
    S.draft = it ? { key: id, id, name: it.name, category: it.category, home_place: it.home_place || "", note: it.note || "", photo_path: it.photo_path, shared_with: [...it.shared_with], share: it.shared_with.length > 0 }
      : { key: "new", name: S.preName || "", category: "otros", home_place: "", note: "", photo_path: null, shared_with: [], share: false };
  }
  S.preName = "";
  const d = S.draft, friends = accepted();
  const has = d.preview || d.photo_path;
  const prev = d.preview ? `<img src="${d.preview}" alt="Foto elegida">` : d.photo_path ? `<img data-p="${esc(d.photo_path)}" alt="Foto actual">` : "";
  return `<button class="back" data-act="back">${ic("back")}Volver</button>
  <form class="form" data-form="item" novalidate>
    <h1>${d.id ? "Editar cosa" : "Agregar cosa"}</h1>
    <div class="field"><span class="lbl">Foto</span>
      <div class="photo-pick ${has ? "has" : ""}">${prev}${has ? "" : `<p class="hint">Una foto ayuda a reconocerla rápido</p>`}
        <div class="acts"><label class="btn sm">${ic("camera")}Sacar foto<input class="sr" type="file" accept="image/*" capture="environment" data-photo="draft"></label>
        <label class="btn sm alt">${ic("image")}Elegir de la galería<input class="sr" type="file" accept="image/*" data-photo="draft"></label></div></div></div>
    <div class="field"><label for="f-name">Nombre</label><input id="f-name" type="text" maxlength="80" required placeholder="Ej.: Martillo, Tupper rojo" value="${esc(d.name)}" data-bind="draft.name"></div>
    <div class="field"><span class="lbl">Categoría</span><div class="chips" role="group" aria-label="Categoría">${CATS.map((c) => `<button type="button" class="chip" data-act="cat" data-v="${c[0]}" aria-pressed="${d.category === c[0]}">${c[1]}</button>`).join("")}</div></div>
    <div class="field"><label for="f-place">¿Dónde se guarda en casa?</label><input id="f-place" type="text" maxlength="80" placeholder="Ej.: Caja de herramientas" value="${esc(d.home_place)}" data-bind="draft.home_place"></div>
    <div class="field"><label for="f-note">Nota (opcional)</label><textarea id="f-note" maxlength="300" data-bind="draft.note">${esc(d.note)}</textarea></div>
    <div class="field"><span class="lbl">¿De quién es?</span>
      <div class="seg"><button type="button" data-act="share-mode" data-v="0" aria-pressed="${!d.share}">Mío</button><button type="button" data-act="share-mode" data-v="1" aria-pressed="${d.share}">Compartido</button></div>
      ${d.share ? (friends.length ? `<p class="hint">Elegí con quién lo compartís. Los dos lo ven y cualquiera puede prestarlo o marcarlo devuelto.</p>${finder("#share-chips")}<div class="chips" id="share-chips">${friends.map((f) => `<button type="button" class="chip" data-act="toggle-share" data-id="${f.id}" data-s="${sTxt(f)}" aria-pressed="${d.shared_with.includes(f.id)}">${whoHtml(f)}</button>`).join("")}${noneMsg()}</div>` : `<p class="hint">Primero agregá a alguien en <a class="link" href="#/personas">Personas</a>.</p>`) : ""}
    </div>
    <button class="btn block" type="submit">${d.id ? "Guardar cambios" : "Guardar cosa"}</button>
  </form>`;
}

const waAsk = (t) => `https://wa.me/?text=${encodeURIComponent(`Hola! ¿Me prestás ${t.trim().toLowerCase() || "algo"}? Gracias 🙂`)}`;
function viewAsk() {
  const d = S.ask || (S.ask = { text: "", needed_by: "", to: [] }), friends = accepted();
  return `<button class="back" data-act="back">${ic("back")}Volver</button>
  <form class="form" data-form="ask" novalidate><h1>Pedir algo prestado</h1>
    <div class="field"><label for="ask-text">¿Qué necesitás?</label><input id="ask-text" type="text" maxlength="120" placeholder="Ej.: Una escalera, un tupper grande" value="${esc(d.text)}" data-bind="ask.text"></div>
    <div class="field"><label for="ask-date">¿Para cuándo? (opcional)</label><input id="ask-date" type="date" min="${today()}" value="${d.needed_by}" data-bind="ask.needed_by"></div>
    <div class="field"><span class="lbl">¿A quién se lo pedís?</span>
      ${friends.length ? `${finder("#ask-chips")}<div class="chips" id="ask-chips"><button type="button" class="chip" data-act="ask-all" aria-pressed="${d.to.length === friends.length}">Todos</button>${friends.map((f) => `<button type="button" class="chip" data-act="ask-to" data-id="${f.id}" data-s="${sTxt(f)}" aria-pressed="${d.to.includes(f.id)}">${whoHtml(f)}</button>`).join("")}${noneMsg()}</div><p class="hint">Si alguien dice que sí, el pedido se cierra para los demás.</p>` : `<p class="hint">Primero agregá a alguien en <a class="link" href="#/personas">Personas</a>.</p>`}</div>
    <button class="btn block" type="submit">Mandar pedido</button>
    <p class="hint" style="margin-top:16px">¿Alguien no tiene la app? <a class="link" id="ask-wa" target="_blank" rel="noopener" href="${waAsk(d.text)}">Pedilo por WhatsApp</a></p>
  </form>`;
}

function viewReview() {
  const list = (S.batch || []).map((id) => S.items.find((x) => x.id === id)).filter(Boolean);
  if (!list.length) return `<div class="empty"><h2>No hay nada para revisar</h2><p>Cuando cargues varias fotos juntas, acá les ponés nombre.</p><a class="btn" href="#/cosas">Ir a Mis cosas</a></div>`;
  return `<div class="hero"><h1>Poneles nombre</h1><p>Subimos ${list.length} ${plural(list.length, "foto", "fotos")}. Escribí cómo se llama cada cosa; lo demás lo podés cambiar después.</p></div>
  <form data-form="review" novalidate><div class="list">${list.map((it) => `<div class="row rv"><div class="rv-ph"><img data-p="${esc(it.photo_path)}" alt=""></div><div class="grow"><label class="sr" for="n-${it.id}">Nombre</label><input id="n-${it.id}" type="text" maxlength="80" name="n-${it.id}" value="${esc(it.name)}"><label class="sr" for="c-${it.id}">Categoría</label><select id="c-${it.id}" name="c-${it.id}">${CATS.map((c) => `<option value="${c[0]}" ${it.category === c[0] ? "selected" : ""}>${c[1]}</option>`).join("")}</select></div></div>`).join("")}</div>
  <button class="btn block" style="margin-top:20px" type="submit">Guardar nombres</button></form>`;
}

function viewPeople() {
  const inc = S.friends.filter((f) => f.status === "pending" && f.incoming);
  const sent = S.friends.filter((f) => f.status === "pending" && !f.incoming);
  const ok = S.friends.filter((f) => f.status === "accepted");
  const link = inviteLink();
  return `<div class="hero"><h1>Personas</h1><p>Agregá a tu pareja, familia y amigos para prestarles cosas y compartir las tuyas.</p></div>
  <h2 class="h2">Tu gente</h2>
  ${ok.length ? `${finder("#gente")}<div class="list" id="gente">${ok.map((f) => { const n = S.items.filter((it) => isOut(it) && it.loan.borrower_user_id === f.profile.id).length; return `<div class="row" data-s="${sTxt(f.profile)}">${avatar(f.profile, false, true)}<div class="grow"><div class="t">${esc(f.profile.display_name)}${f.profile.label ? ` <span class="pill sm">${esc(f.profile.label)}</span>` : ""}</div><div class="hint">@${esc(f.profile.username)}${n ? ` · tiene ${n} ${plural(n, "cosa tuya", "cosas tuyas")}` : ""}</div><button class="link sm" data-act="label" data-id="${f.profile.id}">${f.profile.label ? "Cambiar etiqueta" : "Poner etiqueta"}</button></div><button class="btn alt sm" data-act="unfriend" data-id="${f.id}">Quitar</button></div>`; }).join("")}${noneMsg()}</div>` : `<div class="empty"><h2>Todavía no agregaste a nadie</h2><p>Buscala por usuario o mandale tu link de invitación.</p></div>`}
  ${inc.length ? `<h2 class="h2">Quieren agregarte</h2><div class="list">${inc.map((f) => `<div class="row">${avatar(f.profile, false, true)}<div class="grow"><div class="t">${esc(f.profile.display_name)}</div><div class="hint">@${esc(f.profile.username)}</div></div><button class="btn sm" data-act="accept" data-id="${f.id}">Aceptar</button><button class="btn alt sm" data-act="reject" data-id="${f.id}">Rechazar</button></div>`).join("")}</div>` : ""}
  <div class="panel"><form data-form="find" novalidate><div class="field" style="margin-bottom:12px"><label for="p-q">Buscar por usuario o correo</label><input id="p-q" type="text" autocapitalize="none" autocomplete="off" placeholder="@usuario o correo completo"><span class="hint">Por correo solo aparece si lo escribís completo.</span></div><button class="btn" type="submit">Buscar</button></form><div id="found" style="margin-top:14px"></div></div>
  <div class="panel" style="margin-top:14px"><h2 style="font-size:20px">Tu link de invitación</h2><p class="hint" style="margin:6px 0 12px">Mandalo por WhatsApp. Quien lo abra se registra (o entra) y te puede agregar.</p><div class="row"><span class="grow t" style="font-size:14px;overflow-wrap:anywhere">${esc(link)}</span></div><div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><button class="btn soft sm" data-act="copy-link">${ic("copy")}Copiar</button><a class="btn soft sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent("Sumate a ¿Quién lo tiene? para anotar lo que nos prestamos: " + link)}">${ic("chat")}Mandar por WhatsApp</a></div></div>
  ${sent.length ? `<h2 class="h2">Esperando respuesta</h2><div class="list">${sent.map((f) => `<div class="row">${avatar(f.profile, false, true)}<div class="grow"><div class="t">${esc(f.profile.display_name)}</div><div class="hint">@${esc(f.profile.username)}</div></div><button class="btn alt sm" data-act="unfriend" data-id="${f.id}">Cancelar</button></div>`).join("")}</div>` : ""}`;
}
const inviteLink = () => `${webBase()}#/u/${S.me.username}`;

function viewInvite(username) {
  return `<div class="hero"><h1>Invitación</h1></div><div class="panel" id="invite"><p class="sub">Buscando a @${esc(username)}…</p></div>`;
}
async function fillInvite(username) {
  const box = $("#invite"); if (!box) return;
  if (username === S.me.username) { box.innerHTML = `<h2>Este es tu link</h2><p class="sub" style="margin-top:8px">Mandalo a quien quieras sumar. Lo abre y te puede agregar.</p><a class="btn" style="margin-top:16px" href="#/personas">Volver a Personas</a>`; return; }
  const p = await db.profileByUsername(username);
  if (!p) { box.innerHTML = `<h2>No encontramos a @${esc(username)}</h2><p class="sub" style="margin-top:8px">Revisá que el link esté completo.</p>`; return; }
  box.innerHTML = `<div class="row" style="border:0;padding:0">${avatar(p.display_name, true)}<div class="grow"><h2 style="font-size:24px">${esc(p.display_name)}</h2><div class="hint">@${esc(p.username)}</div></div></div><button class="btn block" style="margin-top:18px" data-act="add" data-id="${p.id}">Agregar a ${esc(p.display_name)}</button>`;
}

function viewSettings() {
  const t = savedTheme(), lk = savedLook();
  return `<div class="hero"><h1>Ajustes</h1></div>
  <div class="panel"><div class="row" style="border:0;padding:0">${avatar(S.me, true, true)}<div class="grow"><div class="t">${esc(S.me.display_name)}</div><div class="hint">@${esc(S.me.username)} · ${esc(S.email)}</div></div></div>
    <div class="photo-acts"><label class="btn soft sm">${ic("camera")}${S.me.avatar_path ? "Cambiar foto" : "Subir foto"}<input class="sr" type="file" accept="image/*" data-photo="avatar"></label>${S.me.avatar_path ? `<button type="button" class="btn alt sm" data-act="avatar-remove">Quitar foto</button>` : ""}</div>
    <form data-form="name" style="margin-top:18px" novalidate><div class="field"><label for="s-name">Nombre que ven los demás</label><input id="s-name" type="text" maxlength="40" value="${esc(S.me.display_name)}"></div><button class="btn soft sm" type="submit">Guardar nombre</button></form></div>
  <h2 class="h2">Apariencia</h2>
  <div class="panel look">
    <div><span class="lbl">Modo</span><div class="seg" role="group" aria-label="Modo">${[["auto", "Automático"], ["light", "Claro"], ["dark", "Oscuro"]].map((m) => `<button type="button" data-act="theme" data-v="${m[0]}" aria-pressed="${t === m[0]}">${m[1]}</button>`).join("")}</div><p class="hint" style="margin-top:10px">Automático sigue el modo de tu celular.</p></div>
    <div><span class="lbl">Estilo</span><div class="styles">${STYLES.map((x) => `<button type="button" class="style-opt" data-act="look-style" data-v="${x[0]}" aria-pressed="${lk.style === x[0]}">${x[1]}<span class="sw"><i style="background:${x[2][0]}"></i><i style="background:${x[2][1]}"></i><i style="background:${x[2][2]}"></i></span></button>`).join("")}</div></div>
    <div><span class="lbl">Color principal</span><div class="swatches" role="group" aria-label="Color principal"><button type="button" class="swatch none" data-act="look-accent" data-v="" aria-pressed="${!lk.accent}" aria-label="Color del estilo">Auto</button>${ACCENTS.map((c) => `<button type="button" class="swatch" data-act="look-accent" data-v="${c}" style="background:${c}" aria-pressed="${lk.accent === c}" aria-label="Color ${c}"></button>`).join("")}<input type="color" data-look="accent" value="${lk.accent || "#2b44ff"}" aria-label="Elegir otro color"></div></div>
    <div><span class="lbl">Letra</span><div class="seg" role="group" aria-label="Letra">${FONTS.map((f) => `<button type="button" data-act="look-font" data-v="${f[0]}" aria-pressed="${lk.font === f[0]}">${f[1]}</button>`).join("")}</div><p class="hint" style="margin-top:10px">La apariencia se guarda en este dispositivo.</p></div>
  </div>
  <h2 class="h2">Privacidad</h2>
  <div class="panel"><label class="row" style="border:0;padding:0;cursor:pointer"><input type="checkbox" data-act="findable" ${S.me.findable_by_email ? "checked" : ""} style="width:22px;height:22px"><span class="grow"><span class="t">Que me encuentren por correo</span><br><span class="hint">Solo si escriben tu correo completo. Siempre te pueden buscar por usuario.</span></span></label></div>
  <h2 class="h2">Cuenta</h2>
  <div class="list"><button class="btn alt" data-act="change-password">Cambiar contraseña</button><button class="btn alt" data-act="change-email">Cambiar correo</button><button class="btn alt" data-act="logout">Cerrar sesión</button><button class="btn danger" data-act="delete-account">Borrar mi cuenta</button></div>
  ${db.demo ? `<p class="hint" style="margin-top:18px">Modo demo: los datos son de ejemplo y no se guardan.</p>` : ""}`;
}

/* ---------------------------------------------------------------- entrada */
function viewAuth() {
  const m = S.authMode;
  const col = [["martillo", "Martillo", "Lo tiene Tomás", 19, ""], ["tupper", "Tupper rojo", "Lo tiene Marta", 27, "warn"], ["mesa", "Mesita de camping", "Lo tiene Majo", 4, "ok"]];
  const collage = col.map((c, i) => `<div class="tile" style="--tint:${tint(c[1])}"><span class="sticker ${c[4]}">${c[3]}<small>días</small></span><div class="ph"><img src="${art(c[0])}" alt=""></div><div class="nm">${c[1]}</div><div class="st">${c[2]}</div></div>`).join("");
  const seg = m === "forgot" || m === "recovery" ? "" : `<div class="seg" role="group"><button type="button" data-act="auth-mode" data-v="in" aria-pressed="${m === "in"}">Entrar</button><button type="button" data-act="auth-mode" data-v="up" aria-pressed="${m === "up"}">Crear cuenta</button></div>`;
  let form;
  if (m === "up") form = `<h2>Creá tu cuenta</h2><form data-form="signup" novalidate>
      <div class="field"><label for="a-name">Tu nombre</label><input id="a-name" name="name" type="text" maxlength="40" autocomplete="name" required></div>
      <div class="field"><label for="a-user">Usuario</label><input id="a-user" name="username" type="text" maxlength="20" autocapitalize="none" autocomplete="username" placeholder="emanuel" required><span class="hint" id="u-hint">Letras minúsculas, números y guión bajo. Te encuentran con este usuario.</span></div>
      <div class="field"><label for="a-mail">Correo</label><input id="a-mail" name="email" type="email" autocomplete="email" required></div>
      ${pwPair("a-pass", "Contraseña", "Repetí la contraseña")}
      <button class="btn block" type="submit">Crear cuenta</button></form>`;
  else if (m === "forgot") form = `<h2>Recuperar contraseña</h2><p class="sub" style="margin-bottom:16px">Escribí tu correo y te mandamos un link para elegir una nueva.</p><form data-form="forgot" novalidate><div class="field"><label for="a-mail">Correo</label><input id="a-mail" name="email" type="email" autocomplete="email" required></div><button class="btn block" type="submit">Mandar link</button></form><p style="margin-top:14px"><button class="link" data-act="auth-mode" data-v="in">Volver a entrar</button></p>`;
  else if (m === "recovery") form = `<h2>Elegí una contraseña nueva</h2><form data-form="recovery" novalidate>${pwPair("a-pass", "Contraseña nueva", "Repetí la contraseña nueva")}<button class="btn block" type="submit">Guardar contraseña</button></form>`;
  else form = `<h2>Entrá a tu cuenta</h2><form data-form="signin" novalidate>
      <div class="field"><label for="a-mail">Correo</label><input id="a-mail" name="email" type="email" autocomplete="email" required></div>
      ${pwField("a-pass", "password", "Contraseña", "current-password")}
      <button class="btn block" type="submit">Entrar</button></form><p style="margin-top:14px"><button class="link" data-act="auth-mode" data-v="forgot">Olvidé mi contraseña</button></p>`;
  app.innerHTML = `<div class="auth">
    <section class="auth-art"><a class="brandmark" href="#/">${MARK}¿Quién lo tiene?</a><h1>¿Quién lo tiene?</h1><p>Anotá qué prestaste y a quién. Así te acordás vos, y se acuerdan ellos.</p><div class="collage" aria-hidden="true">${collage}</div></section>
    <section class="auth-form"><div class="auth-card">${S.authNote ? `<div class="notice" style="margin:0 0 14px">${esc(S.authNote)}</div>` : ""}${seg}${form}</div></section></div>`;
}

/* ---------------------------------------------------------------- enrutador */
function route() {
  if (!location.hash.startsWith("#/nueva")) { S.afterSave = null; S.preName = ""; }
  closeSheet();
  if (!S.user) {
    const h = location.hash;
    if (h.startsWith("#/u/")) { try { sessionStorage.setItem("ltv-invite", h.split("/")[2]); } catch {} S.authMode = "up"; }
    return viewAuth();
  }
  if (S.recovery) { S.authMode = "recovery"; return viewAuth(); }
  let invite = null; try { invite = sessionStorage.getItem("ltv-invite"); sessionStorage.removeItem("ltv-invite"); } catch {}
  if (invite) { location.hash = `#/u/${invite}`; return; }
  const [, a, b] = (location.hash.replace(/^#/, "") || "/").split("/");
  if (a === "cosa") { shell("/cosas", viewItem(b)); fillHistory(b); }
  else if (a === "nueva") shell("/cosas", viewForm());
  else if (a === "pedir") shell("/", viewAsk());
  else if (a === "revisar") { shell("/cosas", viewReview()); }
  else if (a === "editar") shell("/cosas", viewForm(b));
  else if (a === "cosas") { S.draft = null; shell("/cosas", viewThings()); fillGrid(); }
  else if (a === "personas") shell("/personas", viewPeople());
  else if (a === "ajustes") shell("/ajustes", viewSettings());
  else if (a === "u") { shell("/personas", viewInvite(b)); fillInvite(b); }
  else { S.draft = null; S.ask = null; shell("/", viewHome()); }
}

/* ---------------------------------------------------------------- ventanas (sheets) */
function openSheet(html) { sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); }
function closeSheet() { if (sheet.open) sheet.close(); }
sheet.addEventListener("click", (e) => { if (e.target === sheet) closeSheet(); });

const hasContacts = () => "contacts" in navigator && "ContactsManager" in window;
function normPhone(raw) {
  let n = String(raw).replace(/\D/g, "");
  if (n.startsWith("00")) n = n.slice(2);
  if (n.startsWith("0")) n = n.slice(1);
  if (n.length === 12 && !n.startsWith("54")) for (const a of [3, 4, 2]) if (n.slice(a, a + 2) === "15") { n = n.slice(0, a) + n.slice(a + 2); break; }
  if (n.length === 10) n = "549" + n;
  else if (n.startsWith("54") && !n.startsWith("549") && n.length === 12) n = "549" + n.slice(2);
  return n;
}
function sheetLend() {
  const L = S.lend, friends = accepted();
  const ranked = [...friends].sort((a, b) => (S.freq[b.id] || 0) - (S.freq[a.id] || 0) || a.display_name.localeCompare(b.display_name));
  const top = new Set(ranked.slice(0, FREQ_MAX).map((f) => f.id));
  const it = S.items.find((x) => x.id === L.item_id);
  openSheet(`<form data-form="lend" novalidate><h2>Prestar ${esc(it.name)}</h2><p class="sub">¿A quién se lo das?</p>
    <div class="pick">${friends.length ? finder("#lend-chips") : ""}<div class="chips" id="lend-chips">${ranked.map((f) => { const rest = !top.has(f.id) && L.who !== f.id; return `<button type="button" class="chip" data-act="lend-who" data-v="${f.id}" data-s="${sTxt(f)}"${rest ? " data-rest hidden" : ""} aria-pressed="${L.who === f.id}">${whoHtml(f)}</button>`; }).join("")}<button type="button" class="chip" data-act="lend-who" data-v="other" aria-pressed="${L.who === "other"}">Otra persona</button>${noneMsg(" Si no tiene la app, usá Otra persona.")}</div>${friends.length > FREQ_MAX ? `<p class="hint">Primero van tus personas de siempre. Buscá para ver al resto.</p>` : ""}</div>
    ${L.who === "other" ? `<button type="button" class="btn soft contact-btn" data-act="pick-contact">${ic("users")}Elegir de mis contactos</button><div class="field"><label for="l-name">Nombre</label><input id="l-name" type="text" maxlength="60" value="${esc(L.name)}" data-bind="lend.name" placeholder="Ej.: Vecina del 3°A"></div><div class="field"><label for="l-phone">Celular (opcional)</label><input id="l-phone" type="tel" value="${esc(L.phone)}" data-bind="lend.phone" placeholder="Con código de país, ej. 5493434123456"><span class="hint">Sirve para mandarle el recordatorio por WhatsApp.</span></div>` : ""}
    <div class="field"><label for="l-date">Fecha en que se lo diste</label><input id="l-date" type="date" max="${today()}" value="${L.lent_at}" data-bind="lend.lent_at"></div>
    <div class="field"><label for="l-due">Quedó en devolverlo antes del (opcional)</label><input id="l-due" type="date" min="${L.lent_at}" value="${L.due_at}" data-bind="lend.due_at"></div>
    <div class="field"><label for="l-place">Dónde quedó (opcional)</label><input id="l-place" type="text" maxlength="200" value="${esc(L.place_note)}" data-bind="lend.place_note" placeholder="Ej.: Lo dejé en la mesada"></div>
    <div class="field"><span class="lbl">Foto de dónde quedó (opcional)</span><div class="photo-pick ${L.preview ? "has" : ""}" style="min-height:${L.preview ? 200 : 120}px">${L.preview ? `<img src="${L.preview}" alt="Foto elegida">` : ""}<div class="acts"><label class="btn sm">${ic("camera")}Sacar foto<input class="sr" type="file" accept="image/*" capture="environment" data-photo="lend"></label><label class="btn sm alt">${ic("image")}Galería<input class="sr" type="file" accept="image/*" data-photo="lend"></label></div></div></div>
    <div class="acts"><button type="button" class="btn alt" data-act="close">Cancelar</button><button class="btn" type="submit">Anotar préstamo</button></div></form>`);
}
function openLendFor(itemId, whoId) {
  S.lend = { item_id: itemId, who: whoId, name: "", phone: "", lent_at: today(), due_at: "", place_note: "" };
  sheetLend();
}
function sheetYes() {
  const R = S.reply, r = S.requests.incoming.find((x) => x.id === R.id);
  const mine = S.items.filter((it) => it.owner_id === S.me.id && !it.loan);
  const opt = (v, l) => `<button type="button" class="chip" data-act="yes-item" data-v="${esc(v)}" aria-pressed="${R.item === v}">${esc(l)}</button>`;
  openSheet(`<form data-form="yes" novalidate><h2>Sí, tengo</h2><p class="sub">${esc(personName(r.requester_id))} necesita: ${esc(r.text)}</p>
    <div class="field"><span class="lbl">¿Cuál le prestás?</span><div class="chips">${mine.map((it) => opt(it.id, it.name)).join("")}${opt("new", "Otra: la cargo ahora")}${opt("", "Todavía no sé cuál")}</div></div>
    <div class="field"><label for="y-note">Mensaje (opcional)</label><input id="y-note" type="text" maxlength="200" value="${esc(R.note)}" data-bind="reply.note" placeholder="Ej.: Pasá el sábado"></div>
    <div class="acts"><button type="button" class="btn alt" data-act="close">Cancelar</button><button class="btn" type="submit">Decir que sí</button></div></form>`);
}
function sheetNo() {
  const R = S.reply, r = S.requests.incoming.find((x) => x.id === R.id);
  openSheet(`<form data-form="no" novalidate><h2>No tengo</h2><p class="sub">${esc(personName(r.requester_id))} necesita: ${esc(r.text)}</p>
    <div class="field"><label for="n-note">Mensaje (opcional)</label><input id="n-note" type="text" maxlength="200" value="${esc(R.note)}" data-bind="reply.note" placeholder="Ej.: Se la presté a mi hermano"></div>
    <div class="acts"><button type="button" class="btn alt" data-act="close">Cancelar</button><button class="btn" type="submit">Responder</button></div></form>`);
}
function sheetReturn(it) {
  openSheet(`<form data-form="return" data-id="${it.id}" novalidate><h2>${esc(it.name)} volvió</h2><p class="sub">Lo devolvió ${esc(it.loan.borrower_name)}.</p>
    <div class="field"><label for="r-note">¿Dónde lo guardaste?</label><input id="r-note" name="note" type="text" maxlength="200" value="${esc(it.home_place || "")}" placeholder="Ej.: Caja de herramientas"></div>
    <div class="acts"><button type="button" class="btn alt" data-act="close">Cancelar</button><button class="btn" type="submit">Está en casa</button></div></form>`);
}
function sheetLabel(pid, text) {
  const f = S.friends.find((x) => x.profile.id === pid);
  if (text === undefined) text = f.profile.label || "";
  S.labelFor = { id: pid, label: text };
  openSheet(`<form data-form="label" novalidate><h2>Etiqueta para ${esc(f.profile.display_name)}</h2><p class="sub">Solo la ves vos. Te ayuda a ubicar a cada persona.</p>
    <div class="chips">${LABELS.map((l) => `<button type="button" class="chip" data-act="label-pick" data-v="${esc(l)}" aria-pressed="${text === l}">${esc(l)}</button>`).join("")}</div>
    <div class="field" style="margin-top:14px"><label for="lb-t">O escribí otra</label><input id="lb-t" type="text" maxlength="30" value="${esc(text)}" data-bind="labelFor.label" placeholder="Ej.: Compadre"><span class="hint">Dejalo vacío para sacar la etiqueta.</span></div>
    <div class="acts"><button type="button" class="btn alt" data-act="close">Cancelar</button><button class="btn" type="submit">Guardar</button></div></form>`);
}
function sheetConfirm({ title, text, ok, danger, run }) {
  sheetConfirm.run = run;
  openSheet(`<h2>${esc(title)}</h2><p class="sub">${esc(text)}</p><div class="acts"><button class="btn alt" data-act="close">Cancelar</button><button class="btn ${danger ? "danger" : ""}" data-act="confirm-ok">${esc(ok)}</button></div>`);
}

/* ---------------------------------------------------------------- fotos */
async function compress(file, max = 1280, square = false) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  if (square) {
    const side = Math.min(bmp.width, bmp.height), out = Math.min(max, side);
    const c = document.createElement("canvas"); c.width = c.height = out;
    c.getContext("2d").drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, out, out);
    return new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
  }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
}

/* ---------------------------------------------------------------- acciones (clics) */
const A = {
  back: () => (history.length > 1 ? history.back() : (location.hash = "#/")),
  close: () => closeSheet(),
  "req-yes": (el) => { S.reply = { id: el.dataset.id, item: "", note: "" }; sheetYes(); },
  "req-no": (el) => { S.reply = { id: el.dataset.id, note: "" }; sheetNo(); },
  "yes-item": (el) => { S.reply.item = el.dataset.v; sheetYes(); },
  "req-close": async (el) => { await db.closeRequest(el.dataset.id); await refresh(); route(); },
  "ask-to": (el) => {
    const l = S.ask.to, i = l.indexOf(el.dataset.id); i < 0 ? l.push(el.dataset.id) : l.splice(i, 1);
    el.setAttribute("aria-pressed", String(i < 0));
    const all = $("[data-act=ask-all]"); if (all) all.setAttribute("aria-pressed", String(l.length === accepted().length));
  },
  "ask-all": () => { const f = accepted(); S.ask.to = S.ask.to.length === f.length ? [] : f.map((x) => x.id); $("#main").innerHTML = viewAsk(); },
  "confirm-ok": async () => { const r = sheetConfirm.run; closeSheet(); await r(); },
  filter: (el) => { S.filter = el.dataset.v; document.querySelectorAll("[data-act=filter]").forEach((b) => b.setAttribute("aria-pressed", String(b === el))); fillGrid(); },
  cat: (el) => { S.draft.category = el.dataset.v; document.querySelectorAll("[data-act=cat]").forEach((b) => b.setAttribute("aria-pressed", String(b === el))); },
  "share-mode": (el) => { S.draft.share = el.dataset.v === "1"; if (!S.draft.share) S.draft.shared_with = []; $("#main").innerHTML = viewForm(S.draft.id); hydratePhotos(); },
  "toggle-share": (el) => { const l = S.draft.shared_with, i = l.indexOf(el.dataset.id); i < 0 ? l.push(el.dataset.id) : l.splice(i, 1); el.setAttribute("aria-pressed", String(i < 0)); },
  theme: (el) => { applyTheme(el.dataset.v); document.querySelectorAll("[data-act=theme]").forEach((b) => b.setAttribute("aria-pressed", String(b === el))); },
  label: (el) => sheetLabel(el.dataset.id),
  "label-pick": (el) => sheetLabel(S.labelFor.id, S.labelFor.label === el.dataset.v ? "" : el.dataset.v),
  "toggle-pw": (el) => {
    const inp = el.parentElement.querySelector("input"), show = inp.type === "password";
    inp.type = show ? "text" : "password";
    el.setAttribute("aria-pressed", String(show)); el.setAttribute("aria-label", show ? "Ocultar contraseña" : "Mostrar contraseña");
    el.innerHTML = ic(show ? "eyeoff" : "eye");
  },
  "avatar-remove": async () => {
    const old = S.me.avatar_path; await db.updateProfile({ avatar_path: null }); S.me.avatar_path = null;
    if (old) db.removePhoto(old).catch(() => {});
    route(); toast("Foto quitada.");
  },
  "look-style": (el) => setLook({ style: el.dataset.v }),
  "look-accent": (el) => setLook({ accent: el.dataset.v }),
  "look-font": (el) => setLook({ font: el.dataset.v }),
  "pick-contact": async () => {
    if (!hasContacts()) return toast(window.Capacitor ? "Esta versión de la app todavía no puede abrir los contactos. Escribí el nombre a mano." : "Este navegador no permite abrir los contactos. Probá con Chrome en Android o escribilos a mano.");
    try {
      const [c] = await navigator.contacts.select(["name", "tel"], { multiple: false });
      if (!c) return;
      S.lend.name = (c.name && c.name[0]) || S.lend.name;
      S.lend.phone = c.tel && c.tel[0] ? normPhone(c.tel[0]) : S.lend.phone;
      sheetLend();
    } catch (err) { if (err && err.name !== "AbortError") toast(`No pudimos abrir tus contactos (${err.name || "error"}). Escribilos a mano.`); }
  },
  "auth-mode": (el) => { S.authMode = el.dataset.v; S.authNote = ""; viewAuth(); },
  lend: (el) => openLendFor(el.dataset.id, accepted().length ? null : "other"),
  "lend-who": (el) => { S.lend.who = el.dataset.v; sheetLend(); },
  return: (el) => sheetReturn(S.items.find((x) => x.id === el.dataset.id)),
  "say-returned": async (el) => { await db.sayReturned(el.dataset.loan); await refresh(); route(); toast("Listo, le avisamos a quien te lo prestó."); },
  "delete-item": (el) => {
    const it = S.items.find((x) => x.id === el.dataset.id);
    sheetConfirm({ title: `¿Eliminar ${it.name}?`, text: "Se borra con su foto y su historial de préstamos. No se puede deshacer.", ok: "Eliminar", danger: true, run: async () => { await db.deleteItem(it.id, [it.photo_path, it.loan && it.loan.place_photo_path].filter((p) => p && !p.startsWith("demo:"))); await refresh(); location.hash = "#/cosas"; toast("Eliminado."); } });
  },
  "copy-link": async () => { try { await navigator.clipboard.writeText(inviteLink()); toast("Link copiado."); } catch { toast("No se pudo copiar. Seleccionalo y copialo a mano."); } },
  add: async (el) => { await sendRequest(el.dataset.id); location.hash = "#/personas"; },
  accept: async (el) => { await db.respond(el.dataset.id, true); await refresh(); route(); toast("Listo, ya son contactos."); },
  reject: async (el) => { await db.respond(el.dataset.id, false); await refresh(); route(); },
  unfriend: (el) => {
    const f = S.friends.find((x) => x.id === el.dataset.id);
    const pend = f.status === "pending";
    sheetConfirm({ title: pend ? "¿Cancelar la invitación?" : `¿Quitar a ${f.profile.display_name}?`, text: pend ? "" : "Dejan de verse. Los préstamos que ya anotaste quedan guardados.", ok: pend ? "Cancelar invitación" : "Quitar", danger: true, run: async () => { await db.removeFriend(f.id); await refresh(); route(); } });
  },
  findable: async (el) => { await db.updateProfile({ findable_by_email: el.checked }); S.me.findable_by_email = el.checked; toast(el.checked ? "Te pueden encontrar por correo." : "Ya no te encuentran por correo."); },
  logout: async () => { await db.signOut(); S.user = null; location.hash = "#/"; route(); },
  "change-password": () => openSheet(`<form data-form="newpass" novalidate><h2>Cambiar contraseña</h2><p class="sub">Elegí una nueva. Mínimo 8 caracteres.</p>${pwPair("n-pass", "Contraseña nueva", "Repetí la contraseña nueva")}<div class="acts"><button type="button" class="btn alt" data-act="close">Cancelar</button><button class="btn" type="submit">Guardar</button></div></form>`),
  "change-email": () => openSheet(`<form data-form="newmail" novalidate><h2>Cambiar correo</h2><p class="sub">Te mandamos un mail para confirmar el cambio.</p><div class="field"><label for="n-mail">Correo nuevo</label><input id="n-mail" name="email" type="email" autocomplete="email" required></div><div class="acts"><button type="button" class="btn alt" data-act="close">Cancelar</button><button class="btn" type="submit">Cambiar</button></div></form>`),
  "delete-account": () => openSheet(`<form data-form="delacc" novalidate><h2>Borrar mi cuenta</h2><p class="sub">Se borran tus cosas, tus fotos y tus préstamos. No se puede deshacer. Para confirmar, escribí BORRAR.</p><div class="field"><label for="d-t" class="sr">Confirmación</label><input id="d-t" name="t" type="text" autocomplete="off" autocapitalize="characters"></div><div class="acts"><button type="button" class="btn alt" data-act="close">Cancelar</button><button class="btn danger" type="submit">Borrar cuenta</button></div></form>`),
};

async function sendRequest(userId) {
  const ex = S.friends.find((f) => f.profile.id === userId);
  if (ex) {
    if (ex.status === "pending" && ex.incoming) { await db.respond(ex.id, true); toast("Listo, ya son contactos."); }
    else toast(ex.status === "accepted" ? "Ya son contactos." : "Ya le mandaste la invitación.");
  } else { await db.request(userId); toast("Invitación enviada."); }
  await refresh();
}

/* ---------------------------------------------------------------- formularios */
const F = {
  async label() { await db.setLabel(S.labelFor.id, S.labelFor.label.trim().slice(0, 30)); await refresh(); closeSheet(); route(); toast("Etiqueta guardada."); },
  async signin(f) {
    const d = new FormData(f);
    await db.signIn({ email: d.get("email").trim(), password: d.get("password") });
    if (db.demo) { const s = await db.session(); await load(s); route(); }
  },
  async signup(f) {
    const d = new FormData(f), username = d.get("username").trim().toLowerCase(), name = d.get("name").trim(), email = d.get("email").trim(), password = d.get("password");
    if (!name) return toast("Escribí tu nombre.");
    if (!/^[a-z0-9_]{3,20}$/.test(username)) return toast("El usuario tiene entre 3 y 20 letras minúsculas, números o guión bajo.");
    if (password.length < 8) return toast("La contraseña tiene que tener al menos 8 caracteres.");
    if (password !== d.get("password2")) return toast("Las contraseñas no coinciden. Revisalas.");
    if (!(await db.usernameAvailable(username))) return toast("Ese usuario ya está en uso. Probá con otro.");
    const r = await db.signUp({ email, password, username, name });
    if (r && r.session) { if (db.demo) { await load(await db.session()); route(); } return; }
    S.authMode = "in"; S.authNote = `Te mandamos un mail a ${email}. Confirmalo y después entrá.`; viewAuth();
  },
  async forgot(f) {
    const email = new FormData(f).get("email").trim();
    await db.resetPassword(email);
    S.authMode = "in"; S.authNote = "Si ese correo tiene cuenta, te mandamos un link para elegir una contraseña nueva."; viewAuth();
  },
  async recovery(f) {
    const fd = new FormData(f), pw = fd.get("password");
    if (pw.length < 8) return toast("La contraseña tiene que tener al menos 8 caracteres.");
    if (pw !== fd.get("password2")) return toast("Las contraseñas no coinciden. Revisalas.");
    await db.updatePassword(pw);
    S.recovery = false; S.authMode = "in";
    const s = await db.session(); if (s) await load(s);
    location.hash = "#/"; route(); toast("Contraseña cambiada.");
  },
  async newpass(f) {
    const fd = new FormData(f), pw = fd.get("password");
    if (pw.length < 8) return toast("La contraseña tiene que tener al menos 8 caracteres.");
    if (pw !== fd.get("password2")) return toast("Las contraseñas no coinciden. Revisalas.");
    await db.updatePassword(pw); closeSheet(); toast("Contraseña cambiada.");
  },
  async newmail(f) { await db.updateEmail(new FormData(f).get("email").trim()); closeSheet(); toast("Revisá tu correo nuevo para confirmar el cambio."); },
  async delacc(f) {
    if (new FormData(f).get("t").trim().toUpperCase() !== "BORRAR") return toast("Escribí BORRAR para confirmar.");
    await db.deleteAccount(); S.user = null; closeSheet(); location.hash = "#/"; route();
  },
  async name(f) {
    const n = $("#s-name", f).value.trim(); if (!n) return toast("El nombre no puede quedar vacío.");
    await db.updateProfile({ display_name: n }); S.me.display_name = n; route(); toast("Nombre guardado.");
  },
  async find(f) {
    const q = $("#p-q", f).value.trim(); if (!q) return;
    const r = await db.find(q), box = $("#found");
    box.innerHTML = r.length ? r.map((p) => `<div class="row">${avatar(p.display_name)}<div class="grow"><div class="t">${esc(p.display_name)}</div><div class="hint">@${esc(p.username)}</div></div><button class="btn sm" data-act="add-here" data-id="${p.id}">Agregar</button></div>`).join("") : `<p class="hint bad">No encontramos a nadie. Revisá que el usuario o el correo estén escritos completos.</p>`;
  },
  async item(f) {
    const d = S.draft;
    if (!d.name.trim()) { $("#f-name").focus(); return toast("Ponele un nombre a la cosa."); }
    let photo_path = d.photo_path;
    if (d.photoBlob) photo_path = await db.uploadPhoto(d.photoBlob);
    const id = await db.saveItem({ id: d.id, name: d.name.trim(), category: d.category, home_place: d.home_place.trim(), note: d.note.trim(), photo_path, shared_with: d.share ? d.shared_with : [] });
    S.draft = null; await refresh(); location.hash = `#/cosa/${id}`; toast(d.id ? "Cambios guardados." : "Cosa guardada.");
    if (S.afterSave) { const a = S.afterSave; S.afterSave = null; setTimeout(() => openLendFor(id, a.lendTo), 120); }
  },
  async lend() {
    const L = S.lend, it = S.items.find((x) => x.id === L.item_id);
    if (!L.who) return toast("Elegí a quién se lo das.");
    let name = L.name.trim(), user = null;
    if (L.who !== "other") { user = L.who; name = personName(L.who); }
    if (!name) return toast("Escribí el nombre de la persona.");
    let place_photo_path = null;
    if (L.photoBlob) place_photo_path = await db.uploadPhoto(L.photoBlob);
    await db.lend({ item_id: L.item_id, borrower_user_id: user, borrower_name: name, borrower_phone: user ? null : (L.phone.trim() || null), lent_at: L.lent_at || today(), due_at: L.due_at || null, place_note: L.place_note.trim() || null, place_photo_path });
    S.lend = null; await refresh(); route(); toast(`Anotado: ${it.name} anda de paseo.`);
  },
  async ask() {
    const a = S.ask;
    if (!a.text.trim()) { $("#ask-text").focus(); return toast("Escribí qué necesitás."); }
    if (!a.to.length) return toast("Elegí a quién se lo pedís.");
    await db.createRequest({ text: a.text.trim(), needed_by: a.needed_by || null, to: a.to });
    S.ask = null; await refresh(); location.hash = "#/"; toast("Pedido enviado.");
  },
  async yes() {
    const R = S.reply, r = S.requests.incoming.find((x) => x.id === R.id);
    await db.answerRequest(R.id, "yes", R.note.trim());
    S.reply = null; await refresh();
    if (R.item === "new") { S.draft = null; S.afterSave = { lendTo: r.requester_id }; S.preName = r.text; closeSheet(); location.hash = "#/nueva"; toast("Listo, dijiste que sí. Cargá la cosa y después la prestás."); }
    else if (R.item) { route(); openLendFor(R.item, r.requester_id); toast("Listo, dijiste que sí. Ahora anotá el préstamo."); }
    else { route(); toast("Listo, le avisamos que sí."); }
  },
  async no() {
    const R = S.reply;
    await db.answerRequest(R.id, "no", R.note.trim());
    S.reply = null; await refresh(); route(); toast("Listo, le avisamos.");
  },
  async review(f) {
    const d = new FormData(f);
    for (const id of S.batch || []) {
      const it = S.items.find((x) => x.id === id); if (!it) continue;
      await db.saveItem({ id, name: (d.get("n-" + id) || "").trim() || "Sin nombre", category: d.get("c-" + id) || "otros", home_place: it.home_place || "", note: it.note || "", photo_path: it.photo_path, shared_with: it.shared_with });
    }
    S.batch = null; await refresh(); location.hash = "#/cosas"; toast("Nombres guardados.");
  },
  async return(f) {
    const it = S.items.find((x) => x.id === f.dataset.id);
    await db.markReturned(it.loan.id, new FormData(f).get("note").trim());
    await refresh(); route(); toast(`${it.name} volvió a casa.`);
  },
};
A["add-here"] = async (el) => { await sendRequest(el.dataset.id); route(); };

/* ---------------------------------------------------------------- eventos globales */
document.addEventListener("click", async (e) => {
  const z = e.target.closest("img[data-zoom]");
  if (z) { zoomPhoto(z.dataset.p, z.dataset.zoom); return; }
  const el = e.target.closest("[data-act]");
  if (!el || el.tagName === "INPUT") return;
  const fn = A[el.dataset.act]; if (!fn) return;
  e.preventDefault();
  try { await fn(el, e); } catch (err) { console.error(err); toast(errMsg(err)); }
});
document.addEventListener("change", async (e) => {
  const el = e.target;
  if (el.matches("input[data-look=accent]")) { setLook({ accent: el.value }); return; }
  if (el.matches("input[data-act=findable]")) { try { await A.findable(el); } catch (err) { toast(errMsg(err)); el.checked = !el.checked; } return; }
  if (el.matches("input[type=file][data-batch]")) { const fs = [...el.files]; el.value = ""; return batchUpload(fs); }
  if (!el.matches("input[type=file][data-photo]") || !el.files[0]) return;
  if (el.dataset.photo === "avatar") {
    const file = el.files[0]; el.value = "";
    try {
      const old = S.me.avatar_path, path = await db.uploadPhoto(await compress(file, 512, true));
      await db.updateProfile({ avatar_path: path }); S.me.avatar_path = path;
      if (old) db.removePhoto(old).catch(() => {});
      route(); toast("Foto actualizada.");
    } catch (err) { console.error(err); toast("No pudimos guardar la foto. Probá con otra."); }
    return;
  }
  try {
    const blob = await compress(el.files[0]);
    const target = el.dataset.photo === "draft" ? S.draft : S.lend;
    target.photoBlob = blob; target.preview = URL.createObjectURL(blob);
    if (el.dataset.photo === "draft") { $("#main").innerHTML = viewForm(S.draft.id); hydratePhotos(); } else sheetLend();
  } catch (err) { console.error(err); toast("No pudimos usar esa foto. Probá con otra."); }
});
document.addEventListener("keydown", (e) => {
  const z = e.target.closest && e.target.closest("img[data-zoom]");
  if (z && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); zoomPhoto(z.dataset.p, z.dataset.zoom); }
});
document.addEventListener("submit", async (e) => {
  const f = e.target.closest("form[data-form]"); if (!f) return;
  e.preventDefault();
  const btn = f.querySelector("button[type=submit]"); if (btn) btn.disabled = true;
  try { await F[f.dataset.form](f); } catch (err) { console.error(err); toast(errMsg(err)); } finally { if (btn) btn.disabled = false; }
});
document.addEventListener("input", (e) => {
  if (e.target.name === "password" || e.target.name === "password2") {
    const f = e.target.form, p2 = f && f.elements.password2, h = f && f.querySelector("[data-match]");
    if (p2 && h) {
      const a = f.elements.password.value, b = p2.value;
      h.className = "hint" + (b ? (a === b ? " ok" : " bad") : "");
      h.textContent = b ? (a === b ? "Las contraseñas coinciden." : "Todavía no coinciden.") : "";
    }
  }
  if (e.target.matches("input[data-find]")) {
    const box = $(e.target.dataset.find), q = fold(e.target.value.trim()); let n = 0;
    box.querySelectorAll("[data-s]").forEach((el) => { const hit = q ? el.dataset.s.includes(q) : !el.hasAttribute("data-rest"); el.hidden = !hit; if (hit) n++; });
    const none = box.querySelector("[data-none]"); if (none) none.hidden = n > 0 || !q;
    return;
  }
  if (e.target.matches("input[data-look=accent]")) { applyLook({ ...savedLook(), accent: e.target.value }); return; }
  const b = e.target.dataset && e.target.dataset.bind;
  if (b) { const [o, k] = b.split("."); S[o][k] = e.target.value; }
  if (e.target.id === "q") { S.q = e.target.value; fillGrid(); }
  if (e.target.id === "ask-text") { const a = $("#ask-wa"); if (a) a.href = waAsk(e.target.value); }
  if (e.target.id === "a-user") checkUsername(e.target.value);
});
let uTimer;
function checkUsername(v) {
  const hint = $("#u-hint"); clearTimeout(uTimer);
  const u = v.trim().toLowerCase();
  if (!u) return;
  if (!/^[a-z0-9_]{3,20}$/.test(u)) { hint.className = "hint bad"; hint.textContent = "Usá de 3 a 20 letras minúsculas, números o guión bajo."; return; }
  uTimer = setTimeout(async () => { try { const ok = await db.usernameAvailable(u); hint.className = ok ? "hint ok" : "hint bad"; hint.textContent = ok ? "Está libre." : "Ya está en uso."; } catch {} }, 350);
}
/* ---------------------------------------------------------------- carga rápida de fotos */
const nameFromFile = (f) => {
  const n = f.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  return n.length < 2 || /\d{4,}/.test(n) ? "Sin nombre" : n.charAt(0).toUpperCase() + n.slice(1);
};
async function batchUpload(files) {
  files = files.filter((f) => f.type.startsWith("image/"));
  if (!files.length) return toast("Elegí fotos (imágenes).");
  if (files.length > 40) { toast("Son muchas: cargamos las primeras 40."); files = files.slice(0, 40); }
  const ids = [];
  for (let i = 0; i < files.length; i++) {
    toast(`Subiendo ${i + 1} de ${files.length}…`);
    try {
      const photo_path = await db.uploadPhoto(await compress(files[i]));
      ids.push(await db.saveItem({ name: nameFromFile(files[i].name), category: "otros", home_place: "", note: "", photo_path, shared_with: [] }));
    } catch (e) { console.error(e); toast(`No se pudo subir ${files[i].name}.`); }
  }
  if (!ids.length) return;
  S.batch = ids; await refresh(); location.hash = "#/revisar";
}
document.addEventListener("dragover", (e) => { if (e.target.closest && e.target.closest("#drop")) { e.preventDefault(); $("#drop").classList.add("over"); } });
document.addEventListener("dragleave", (e) => { const d = $("#drop"); if (d && !d.contains(e.relatedTarget)) d.classList.remove("over"); });
document.addEventListener("drop", (e) => {
  const d = e.target.closest && e.target.closest("#drop"); if (!d) return;
  e.preventDefault(); d.classList.remove("over"); batchUpload([...e.dataTransfer.files]);
});

window.addEventListener("hashchange", route);

/* ---------------------------------------------------------------- arranque */
(async function boot() {
  applyTheme(savedTheme());
  applyLook(savedLook());
  db.onAuth(async (event, session) => {
    if (event === "PASSWORD_RECOVERY") { S.recovery = true; if (session && !S.user) { S.user = session.user; try { S.me = await db.profile(); } catch {} } route(); }
    else if (event === "SIGNED_OUT") { S.user = null; S.me = null; route(); }
    else if (event === "SIGNED_IN" && session && !S.user) { try { await load(session); } catch (e) { console.error(e); } route(); }
  });
  try { const s = await db.session(); if (s) await load(s); } catch (e) { console.error(e); }
  route();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http") && !db.demo && !window.Capacitor) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
