// Modo demo: misma interfaz que data.js pero con datos en memoria (se usa cuando config.js no tiene claves de Supabase)
import { art } from "./art.js";

const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
const uid = () => Math.random().toString(36).slice(2, 10);

export function createDemo() {
  let signedIn = true;
  let listener = () => {};
  const ME = "me";
  const profiles = {
    me: { id: "me", username: "emanuel", display_name: "Emanuel", findable_by_email: true },
    majo: { id: "majo", username: "majo", display_name: "Majo" },
    tomas: { id: "tomas", username: "tomi", display_name: "Tomás" },
    marta: { id: "marta", username: "marta_p", display_name: "Marta" },
    lucia: { id: "lucia", username: "lucia", display_name: "Lucía" },
    nico: { id: "nico", username: "nico_r", display_name: "Nico" },
    sofi: { id: "sofi", username: "sofi", display_name: "Sofía" },
    hernan: { id: "hernan", username: "hernan", display_name: "Hernán" },
    vero: { id: "vero", username: "vero_m", display_name: "Vero" },
  };
  const labels = { majo: "Esposo/a", tomas: "Cuñado/a" };
  let friendships = [
    { id: "f1", requester_id: "me", addressee_id: "majo", status: "accepted" },
    { id: "f2", requester_id: "me", addressee_id: "tomas", status: "accepted" },
    { id: "f3", requester_id: "marta", addressee_id: "me", status: "accepted" },
    { id: "f4", requester_id: "lucia", addressee_id: "me", status: "pending" },
    { id: "f5", requester_id: "me", addressee_id: "nico", status: "accepted" },
    { id: "f6", requester_id: "sofi", addressee_id: "me", status: "accepted" },
    { id: "f7", requester_id: "me", addressee_id: "hernan", status: "accepted" },
    { id: "f8", requester_id: "me", addressee_id: "vero", status: "accepted" },
  ];
  const photo = (k) => "demo:" + k;
  let items = [
    { id: "i1", owner_id: "me", name: "Martillo", category: "herramientas", photo_path: photo("martillo"), home_place: "Caja de herramientas", note: "", created_at: day(90), shared_with: [], loan: { id: "l1", borrower_user_id: "tomas", borrower_name: "Tomás", lent_at: day(19), due_at: null, place_note: "", borrower_says_returned_at: null } },
    { id: "i2", owner_id: "me", name: "Tupper rojo grande", category: "cocina", photo_path: photo("tupper"), home_place: "Alacena de arriba", note: "", created_at: day(80), shared_with: [], loan: { id: "l2", borrower_user_id: "marta", borrower_name: "Marta", lent_at: day(27), due_at: day(20), place_note: "Lo dejé en la mesada", place_photo_path: photo("ensaladera"), borrower_says_returned_at: null } },
    { id: "i3", owner_id: "me", name: "Mesita de camping", category: "deportes", photo_path: photo("mesa"), home_place: "Baulera", note: "", created_at: day(60), shared_with: ["majo"], loan: { id: "l3", borrower_user_id: null, borrower_name: "Los vecinos del 2°B", borrower_phone: "", lent_at: day(4), due_at: null, place_note: "", borrower_says_returned_at: null } },
    { id: "i4", owner_id: "me", name: "Llave francesa", category: "herramientas", photo_path: photo("llave"), home_place: "Caja de herramientas", note: "", created_at: day(50), shared_with: [], loan: null },
    { id: "i5", owner_id: "me", name: "Cuchilla de pan", category: "cocina", photo_path: photo("cuchilla"), home_place: "Cajón de cubiertos", note: "", created_at: day(40), shared_with: [], loan: null },
    { id: "i6", owner_id: "majo", name: "Ensaladera de vidrio", category: "cocina", photo_path: photo("ensaladera"), home_place: "Alacena", note: "", created_at: day(30), shared_with: [], loan: { id: "l6", borrower_user_id: "me", borrower_name: "Emanuel", lent_at: day(9), due_at: null, place_note: "", borrower_says_returned_at: null } },
  ];
  let history = { i1: [{ id: "h1", lent_at: day(120), returned_at: day(110) + "T12:00:00Z", borrower_name: "Tomás" }, { id: "h2", lent_at: day(70), returned_at: day(63) + "T12:00:00Z", borrower_name: "Marta" }] };
  const now = () => new Date().toISOString();
  let requests = [
    { id: "q1", requester_id: "majo", text: "Una escalera de 3 escalones", needed_by: null, status: "open", created_at: now(), targets: [{ user_id: "me", answer: null, note: null }] },
    { id: "q2", requester_id: "me", text: "Taladro percutor", needed_by: null, status: "open", created_at: now(), targets: [{ user_id: "tomas", answer: "no", note: "Se lo presté a mi hermano" }, { user_id: "marta", answer: null, note: null }] },
  ];
  const urlOf = (p) => (p && p.startsWith("demo:") ? art(p.slice(5)) : p);

  const friendsList = () => friendships.map((f) => {
    const other = f.requester_id === ME ? f.addressee_id : f.requester_id;
    return { id: f.id, status: f.status, incoming: f.addressee_id === ME, profile: { ...profiles[other], label: labels[other] || "" } };
  });

  return {
    demo: true,
    async session() { return signedIn ? { user: { id: ME, email: "emanuel@demo.com" } } : null; },
    onAuth(cb) { listener = cb; },
    async signUp() { signedIn = true; return { session: {} }; },
    async signIn() { signedIn = true; },
    async signOut() { signedIn = false; },
    async resetPassword() {},
    async updatePassword() {},
    async updateEmail() {},
    async usernameAvailable(u) { return !Object.values(profiles).some((p) => p.username === u); },
    async profile() { return profiles.me; },
    async email() { return "emanuel@demo.com"; },
    async updateProfile(patch) { Object.assign(profiles.me, patch); },
    async items() { return JSON.parse(JSON.stringify(items)); },
    async loanHistory(id) { return history[id] || []; },
    async saveItem(it) {
      const row = { name: it.name, category: it.category, home_place: it.home_place || "", note: it.note || "", photo_path: it.photo_path || null, shared_with: it.shared_with || [] };
      if (it.id) Object.assign(items.find((x) => x.id === it.id), row);
      else { const id = uid(); items.unshift({ id, owner_id: ME, created_at: day(0), loan: null, ...row }); return id; }
      return it.id;
    },
    async deleteItem(id) { items = items.filter((x) => x.id !== id); },
    async uploadPhoto(blob) { return URL.createObjectURL(blob); },
    async removePhoto() {},
    async photoUrls(paths) { return Object.fromEntries(paths.map((p) => [p, urlOf(p)])); },
    async lend(l) {
      const it = items.find((x) => x.id === l.item_id);
      it.loan = { id: uid(), borrower_says_returned_at: null, ...l };
    },
    async markReturned(loanId, note) {
      const it = items.find((x) => x.loan && x.loan.id === loanId);
      (history[it.id] ||= []).unshift({ id: uid(), lent_at: it.loan.lent_at, returned_at: new Date().toISOString(), borrower_name: it.loan.borrower_name, return_note: note });
      it.loan = null;
    },
    async sayReturned(loanId) { const it = items.find((x) => x.loan && x.loan.id === loanId); it.loan.borrower_says_returned_at = new Date().toISOString(); },
    async requests() {
      const mine = requests.filter((r) => r.requester_id === ME);
      const incoming = requests.filter((r) => r.requester_id !== ME).map((r) => { const t = r.targets.find((x) => x.user_id === ME) || {}; return { ...r, my_answer: t.answer || null, my_note: t.note || null }; });
      return JSON.parse(JSON.stringify({ mine, incoming }));
    },
    async createRequest({ text, needed_by, to }) { requests.unshift({ id: uid(), requester_id: ME, text, needed_by, status: "open", created_at: now(), targets: to.map((user_id) => ({ user_id, answer: null, note: null })) }); },
    async answerRequest(id, answer, note) {
      const r = requests.find((x) => x.id === id);
      if (r.status !== "open") throw new Error("request closed");
      const t = r.targets.find((x) => x.user_id === ME); t.answer = answer; t.note = note || null;
      if (answer === "yes") r.status = "closed";
    },
    async closeRequest(id) { requests.find((x) => x.id === id).status = "closed"; },
    async friends() { return friendsList(); },
    async setLabel(id, label) { if (label) labels[id] = label; else delete labels[id]; },
    async borrowerCounts() { const n = {}; items.forEach((it) => { if (it.loan && it.loan.borrower_user_id) n[it.loan.borrower_user_id] = (n[it.loan.borrower_user_id] || 0) + 1; }); return n; },
    async find(q) {
      const s = q.trim().toLowerCase().replace(/^@/, "");
      return Object.values(profiles).filter((p) => p.id !== ME && (p.username === s)).map(({ id, username, display_name }) => ({ id, username, display_name }));
    },
    async profileByUsername(u) { return Object.values(profiles).find((p) => p.username === u) || null; },
    async request(userId) { friendships.push({ id: uid(), requester_id: ME, addressee_id: userId, status: "pending" }); },
    async respond(id, accept) { if (accept) friendships.find((f) => f.id === id).status = "accepted"; else friendships = friendships.filter((f) => f.id !== id); },
    async removeFriend(id) { friendships = friendships.filter((f) => f.id !== id); },
    async deleteAccount() { signedIn = false; },
  };
}
