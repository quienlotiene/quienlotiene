// Acceso a Supabase. Misma interfaz que demo.js.
export function createSupa({ SUPABASE_URL, SUPABASE_KEY, webBase }) {
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  const unwrap = ({ data, error }) => { if (error) throw error; return data; };
  const redirectTo = webBase;
  const urlCache = new Map();
  let uidCache = null;

  const myId = async () => {
    if (uidCache) return uidCache;
    const { data } = await sb.auth.getSession();
    uidCache = data.session && data.session.user.id;
    return uidCache;
  };

  return {
    demo: false,

    // ---- Cuenta
    async session() { const { data } = await sb.auth.getSession(); return data.session; },
    onAuth(cb) { sb.auth.onAuthStateChange((event, session) => { uidCache = session ? session.user.id : null; cb(event, session); }); },
    async signUp({ email, password, username, name }) {
      return unwrap(await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo, data: { username, display_name: name } } }));
    },
    async signIn({ email, password }) { unwrap(await sb.auth.signInWithPassword({ email, password })); },
    async signOut() { await sb.auth.signOut(); },
    async resetPassword(email) { unwrap(await sb.auth.resetPasswordForEmail(email, { redirectTo })); },
    async updatePassword(password) { unwrap(await sb.auth.updateUser({ password })); },
    async updateEmail(email) { unwrap(await sb.auth.updateUser({ email }, { emailRedirectTo: redirectTo })); },
    async usernameAvailable(u) { return unwrap(await sb.rpc("username_available", { p_username: u })); },
    async email() { const { data } = await sb.auth.getUser(); return data.user ? data.user.email : ""; },
    async profile() { return unwrap(await sb.from("profiles").select("*").eq("id", await myId()).single()); },
    async updateProfile(patch) { unwrap(await sb.from("profiles").update(patch).eq("id", await myId())); },
    async deleteAccount() {
      const me = await myId();
      const { data: files } = await sb.storage.from("fotos").list(me, { limit: 1000 });
      if (files && files.length) await sb.storage.from("fotos").remove(files.map((f) => `${me}/${f.name}`));
      unwrap(await sb.rpc("delete_my_account"));
      await sb.auth.signOut();
    },

    // ---- Objetos
    async items() {
      const rows = unwrap(await sb.from("items").select("*, item_shares(user_id), loans(*)").is("loans.returned_at", null).order("created_at", { ascending: false }));
      return rows.map(({ item_shares, loans, ...it }) => ({ ...it, shared_with: item_shares.map((s) => s.user_id), loan: loans[0] || null }));
    },
    async loanHistory(itemId) {
      return unwrap(await sb.from("loans").select("id, lent_at, returned_at, borrower_name, return_note").eq("item_id", itemId).not("returned_at", "is", null).order("returned_at", { ascending: false }));
    },
    async saveItem({ id, name, category, home_place, note, photo_path, shared_with }) {
      const row = { name, category, home_place: home_place || null, note: note || null, photo_path: photo_path || null };
      let itemId = id;
      if (id) unwrap(await sb.from("items").update(row).eq("id", id));
      else itemId = unwrap(await sb.from("items").insert(row).select("id").single()).id;
      const current = unwrap(await sb.from("item_shares").select("user_id").eq("item_id", itemId)).map((r) => r.user_id);
      const add = shared_with.filter((x) => !current.includes(x));
      const del = current.filter((x) => !shared_with.includes(x));
      if (del.length) unwrap(await sb.from("item_shares").delete().eq("item_id", itemId).in("user_id", del));
      if (add.length) unwrap(await sb.from("item_shares").insert(add.map((user_id) => ({ item_id: itemId, user_id }))));
      return itemId;
    },
    async deleteItem(id, paths) {
      if (paths && paths.length) await sb.storage.from("fotos").remove(paths);
      unwrap(await sb.from("items").delete().eq("id", id));
    },

    // ---- Fotos (bucket privado, se muestran con enlaces firmados)
    async uploadPhoto(blob) {
      const path = `${await myId()}/${crypto.randomUUID()}.jpg`;
      unwrap(await sb.storage.from("fotos").upload(path, blob, { contentType: "image/jpeg" }));
      return path;
    },
    async removePhoto(path) { await sb.storage.from("fotos").remove([path]); },
    async photoUrls(paths) {
      const need = paths.filter((p) => !urlCache.has(p));
      if (need.length) {
        const data = unwrap(await sb.storage.from("fotos").createSignedUrls(need, 3600));
        data.forEach((d) => { if (d.signedUrl) urlCache.set(d.path, d.signedUrl); });
      }
      return Object.fromEntries(paths.map((p) => [p, urlCache.get(p)]));
    },

    // ---- Préstamos
    async lend(l) { unwrap(await sb.from("loans").insert(l)); },
    async markReturned(loanId, note) { unwrap(await sb.from("loans").update({ returned_at: new Date().toISOString(), return_note: note || null }).eq("id", loanId)); },
    async sayReturned(loanId) { unwrap(await sb.rpc("say_returned", { p_loan: loanId })); },

    // ---- Pedidos
    async requests() {
      const me = await myId();
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const rows = unwrap(await sb.from("requests").select("*, request_targets(user_id, answer, note, answered_at)").gte("created_at", since).order("created_at", { ascending: false }));
      const mine = rows.filter((r) => r.requester_id === me).map(({ request_targets, ...r }) => ({ ...r, targets: request_targets }));
      const incoming = rows.filter((r) => r.requester_id !== me).map(({ request_targets, ...r }) => {
        const t = request_targets.find((x) => x.user_id === me) || {};
        return { ...r, my_answer: t.answer || null, my_note: t.note || null };
      });
      return { mine, incoming };
    },
    async createRequest({ text, needed_by, to }) {
      const r = unwrap(await sb.from("requests").insert({ text, needed_by }).select("id").single());
      unwrap(await sb.from("request_targets").insert(to.map((user_id) => ({ request_id: r.id, user_id }))));
    },
    async answerRequest(id, answer, note) { unwrap(await sb.rpc("answer_request", { p_request: id, p_answer: answer, p_note: note || null })); },
    async closeRequest(id) { unwrap(await sb.from("requests").update({ status: "closed" }).eq("id", id)); },

    // ---- Personas
    async friends() {
      const me = await myId();
      const rows = unwrap(await sb.from("friendships").select("*"));
      const ids = [...new Set(rows.flatMap((r) => [r.requester_id, r.addressee_id]))].filter((x) => x !== me);
      const profs = ids.length ? unwrap(await sb.from("profiles").select("id, username, display_name, avatar_path").in("id", ids)) : [];
      const labels = Object.fromEntries(unwrap(await sb.from("contact_labels").select("contact_id, label")).map((r) => [r.contact_id, r.label]));
      const byId = Object.fromEntries(profs.map((p) => [p.id, { ...p, label: labels[p.id] || "" }]));
      return rows.map((r) => {
        const other = r.requester_id === me ? r.addressee_id : r.requester_id;
        return { id: r.id, status: r.status, incoming: r.addressee_id === me, profile: byId[other] };
      }).filter((f) => f.profile);
    },
    async setLabel(contactId, label) {
      const me = await myId();
      unwrap(await sb.from("contact_labels").delete().eq("user_id", me).eq("contact_id", contactId));
      if (label) unwrap(await sb.from("contact_labels").insert({ user_id: me, contact_id: contactId, label }));
    },
    async borrowerCounts() {
      const rows = unwrap(await sb.from("loans").select("borrower_user_id").not("borrower_user_id", "is", null).order("lent_at", { ascending: false }).limit(300));
      const n = {}; rows.forEach((r) => { n[r.borrower_user_id] = (n[r.borrower_user_id] || 0) + 1; });
      return n;
    },
    async find(q) { return unwrap(await sb.rpc("find_user", { p_query: q })); },
    async profileByUsername(u) { const r = unwrap(await sb.rpc("find_user", { p_query: u })); return r[0] || null; },
    async request(userId) { unwrap(await sb.from("friendships").insert({ requester_id: await myId(), addressee_id: userId })); },
    async respond(id, accept) {
      if (accept) unwrap(await sb.from("friendships").update({ status: "accepted" }).eq("id", id));
      else unwrap(await sb.from("friendships").delete().eq("id", id));
    },
    async removeFriend(id) { unwrap(await sb.from("friendships").delete().eq("id", id)); },
  };
}
