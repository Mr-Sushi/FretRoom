// What is kept, and who may change it.
// Marks and notes belong to one reader and nobody else can see them.
// The library (papers added or corrected later) is shared by everyone who can open the page, and only the owner can change it.
// Anybody else can suggest papers. Suggestions wait in that person's own document until the owner answers; the answers
// live in a second document that only the owner can write. Without an account everything stays in this browser.
// On a public website (the page names its GitHub repository) nobody can change the library from the page: suggestions
// become issues, and the papers the owner approves there arrive in added.json.
const MARKS = 'overtones.marks.v1', PAPERS = 'overtones.added.v1';
const load = (key, otherwise) => { try { return JSON.parse(localStorage.getItem(key)) || otherwise; } catch (e) { return otherwise; } };
const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} };

export const repo = document.querySelector('meta[name="fretroom:repo"]')?.content || '';
const hosted = !!(window.claude && window.claude.use), site = !hosted && !!repo;
let marks = load(MARKS, {}), added = site ? [] : load(PAPERS, []), mine = null, shared = null, tell = () => {};
let base = null, user = null, me = null, who = hosted ? 'wait' : site ? 'public' : 'local';   // wait, local, owner, guest (may suggest), reader (may only look) or public (a website)
const timers = {}, pending = {}; let ready = false;             // edits made before the stored copy has arrived are laid on top of it, never under it

export const mark = id => marks[id] || {}, allMarks = () => marks, addedWorks = () => added, onChange = f => { tell = f; };
export const where = () => mine ? 'account' : 'browser', role = () => who, canEdit = () => who === 'owner' || who === 'local';

// ---------------------------------------------------------------- marks and notes
async function flush(id) {
  if (!mine || !ready || !pending[id]) return; const m = marks[id] || {}; delete pending[id];
  try { await mine.doc(id).set({ read: !!m.read, star: !!m.star, note: String(m.note || '').slice(0, 20000) }); }
  catch (e) { pending[id] = { ...m }; tell('fail'); }
}
export function setMark(id, change) {
  marks = { ...marks, [id]: { ...marks[id], ...change } }; pending[id] = { ...pending[id], ...change }; save(MARKS, marks); tell('marks');
  clearTimeout(timers[id]); timers[id] = setTimeout(() => flush(id), 'note' in change ? 800 : 50);
}

// ---------------------------------------------------------------- the library
const without = id => added.filter(w => w.id !== id);
export async function addWork(w) {                              // also replaces a paper of the same id
  const before = added; added = [...without(w.id), w];
  if (!shared) { save(PAPERS, added); return tell('papers'); }
  try { await shared.doc(w.id).set(w); tell('papers'); } catch (e) { added = before; throw e; }
}
export async function removeWork(id) {
  const local = load(PAPERS, []); if (shared) await shared.doc(id).delete(); if (local.some(w => w.id === id)) save(PAPERS, local.filter(w => w.id !== id)); added = without(id); tell('papers');
}

// ---------------------------------------------------------------- suggestions and answers
let sent = {}, said = {}, people = {};                          // by person: what they suggested, what the owner answered, what they are called
function clean(w) {                                             // a suggestion is somebody else's text: keep only the fields and lengths the page knows
  const s = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n); if (!w || !/^s[a-z0-9]{5,30}$/.test(w.id)) return null;
  const t = s(w.t, 400), u = s(w.u, 600); if (!t) return null;
  return { id: w.id, t, a: (Array.isArray(w.a) ? w.a : []).slice(0, 80).map(x => s(x, 120)).filter(Boolean), more: !!w.more, y: Math.round(+w.y) || 0, v: s(w.v, 120), u: /^https:\/\//.test(u) ? u : '', d: (s(w.d, 200).match(/^10\.\d{4,9}\/\S+$/) || [''])[0], s: s(w.s, 24), th: [...'LABT'].filter(c => String(w.th || '').includes(c)).join(''), note: s(w.note, 1200), at: +w.at || 0, ...(w.k === 'book' ? { k: 'book' } : {}) };
}
const list = d => (d.exists && Array.isArray(d.data().items) ? d.data().items : []), answers = d => (d.exists && d.data().items) || {};
export const suggestions = () => Object.entries(sent).flatMap(([by, L]) => L.map(w => ({ ...w, by, name: people[by] || '', answer: (said[by] || {})[w.id] || null }))).sort((a, b) => b.at - a.at);
export const waiting = () => who === 'owner' ? suggestions().filter(w => !w.answer).length : 0;
export async function suggest(works) {
  const ref = base.doc('suggestions/' + me), old = list(await ref.get()), items = [...old, ...works.map(w => ({ ...w, at: Date.now() }))].slice(-60);
  await ref.set({ items }); sent = { ...sent, [me]: items.map(clean).filter(Boolean) }; tell('inbox');
}
export async function withdraw(id) {
  const ref = base.doc('suggestions/' + me), items = list(await ref.get()).filter(w => w.id !== id); await ref.set({ items }); sent = { ...sent, [me]: items.map(clean).filter(Boolean) }; tell('inbox');
}
export async function answer(by, id, ok) {                      // true, false, or null to put it back in the queue
  const ref = base.doc('decisions/' + by), items = { ...answers(await ref.get()) }; if (ok == null) delete items[id]; else items[id] = { ok, at: Date.now() };
  await ref.set({ items }); said = { ...said, [by]: items }; tell('inbox');
}
async function names() { const ids = Object.keys(sent); if (!user || !ids.length) return; try { const p = await user.profiles(ids); for (const id of ids) people[id] = (p[id] && p[id].name) || ''; tell('inbox'); } catch (e) {} }

// ---------------------------------------------------------------- the account
export async function connect() {
  if (site) { try { const r = await fetch('added.json', { cache: 'no-cache' }), L = r.ok ? await r.json() : []; if (Array.isArray(L) && L.length) { added = L; tell('papers'); } } catch (e) {} return; }
  const c = window.claude; if (!hosted) return;
  try {
    const [db, u] = await Promise.all([c.use('db'), c.use('user')]), owner = u ? await u.isOwner() : false; user = u;
    if (!db) { who = owner ? 'local' : 'reader'; return tell('role'); }
    base = db; me = u ? await u.id() : null; who = owner ? 'owner' : me && await u.can('data.write') !== false ? 'guest' : 'reader'; tell('role');
    shared = db.collection('works');
    shared.onSnapshot(s => { const a = s.docs.map(d => ({ ...d.data(), id: d.id })).filter(w => w.t); added = [...a, ...load(PAPERS, []).filter(w => !a.some(x => x.id === w.id))]; tell('papers'); }, () => { shared = null; if (who === 'owner') who = 'local'; tell('role'); });
    if (owner) {
      db.collection('suggestions').onSnapshot(s => { sent = Object.fromEntries(s.docs.map(d => [d.id, list({ exists: true, data: () => d.data() }).map(clean).filter(Boolean)])); tell('inbox'); names(); }, () => {});
      db.collection('decisions').onSnapshot(s => { said = Object.fromEntries(s.docs.map(d => [d.id, d.data().items || {}])); tell('inbox'); }, () => {});
    } else if (who === 'guest') {
      db.doc('suggestions/' + me).onSnapshot(d => { sent = { [me]: list(d).map(clean).filter(Boolean) }; tell('inbox'); }, () => { who = 'reader'; tell('role'); });
      db.doc('decisions/' + me).onSnapshot(d => { said = { [me]: answers(d) }; tell('inbox'); }, () => {});
    }
    if (!me) return; mine = db.collection('data/users/' + me);
    mine.onSnapshot(s => {
      const m = { ...marks }; for (const d of s.docs) m[d.id] = { ...d.data(), ...pending[d.id] }; marks = m; save(MARKS, marks); tell('marks');
      if (!ready && !(s.metadata && s.metadata.fromCache)) { ready = true; Object.keys(pending).forEach(flush); }
    }, () => { mine = null; });
  } catch (e) { if (who === 'wait') { who = 'reader'; tell('role'); } }
}
