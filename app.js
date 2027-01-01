import { createStage, COLOR } from './scene.js?v=8b5d83f0';
import { TX, about } from './words.js?v=8b5d83f0';
import * as snd from './sound.js?v=8b5d83f0';
import * as store from './store.js?v=8b5d83f0';
import * as lib from './library.js?v=8b5d83f0';

const $ = (s, r = document) => r.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const I = {
  play: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5v11l9.5-5.5z"/></svg>', stop: '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="3.5" y="3.5" width="9" height="9" rx="1"/></svg>',
  snd: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.8v4.4h3L10 16V4L6 7.8z"/><path d="M13 7.3a4 4 0 0 1 0 5.4M15.3 5a7.2 7.2 0 0 1 0 10"/></svg>', mute: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.8v4.4h3L10 16V4L6 7.8z"/><path d="m13.2 7.8 4.4 4.4m0-4.4-4.4 4.4"/></svg>',
  x: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m5 5 10 10M15 5 5 15"/></svg>', l: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 4.5-5.5 5.5 5.5 5.5"/></svg>', r: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m8 4.5 5.5 5.5L8 15.5"/></svg>',
  star: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.5l-3.8 2.1.7-4.3-3.1-3 4.3-.6z"/></svg>'
};
const DRAFT = 'overtones.draft';                                 // a half-filled form survives a reload
const S = { lang: mem.get('overtones.lang') || (/^zh/i.test(navigator.language || '') ? 'zh' : 'en'), view: 'over', work: null, sheet: null, thread: null, sound: false, solo: null, q: '', sec: '', st: '', feat: false };
let frame, works, byId = {}, secs = {}, stage = null, labels = {}, touch = matchMedia('(pointer: coarse)').matches, toastT;
const t = k => TX[S.lang][k], zh = () => S.lang === 'zh', L = o => zh() ? o.zh : o.en, Sh = o => zh() ? o.sz || o.zh : o.se || o.en, Q = o => zh() ? o.qz : o.qe, zoneCol = z => `var(--${z})`, small = () => innerWidth <= 860;

// ---------------------------------------------------------------- the papers
let papers = [], index = {}; const score0 = {};
function gather() {                                              // the papers that came with the page, with the owner's later additions and corrections laid over them
  const own = {}; for (const w of store.addedWorks()) if (secs[w.s]) own[w.id] = { ...(byId[w.id] || {}), ...w, z: secs[w.s].z, t: String(w.t), a: (Array.isArray(w.a) ? w.a : []).map(String), y: +w.y || 0, v: String(w.v || ''), th: String(w.th || ''), x: w.x ? 1 : 0, u1: 1 };
  papers = works.filter(w => !own[w.id]).concat(Object.values(own)); index = Object.fromEntries(papers.map(w => [w.id, w]));
}
function sync() {                                                // the same, and the stage follows: a note, a card or a melody changes with the papers
  gather(); for (const s of frame.sections) if (s.m) s.m = lib.melody(score0[s.id] ||= s.m, feats(s.id).length); if (stage) stage.library(papers.filter(w => !w.x));
}
const find = id => index[id], on = w => !S.thread || (w.th || '').includes(S.thread), zoneSecs = z => frame.sections.filter(s => s.z === z), secOf = v => secs[v] || null, zoneOf = v => v === 'over' ? null : secs[v] ? secs[v].z : v, topic = id => frame.threads.find(q => q.id === id);
const feats = s => papers.filter(w => w.s === s && !w.x).sort((a, b) => a.y - b.y || a.id.localeCompare(b.id)), rest = s => papers.filter(w => w.s === s && w.x).sort((a, b) => b.y - a.y || a.t.localeCompare(b.t)), inSec = s => papers.filter(w => w.s === s);   // feats are the notes on a staff, rest are the others of the same group
const sur = a => /[\u4e00-\u9fff]/.test(a) ? a : (p => { let i = p.length - 1; while (i > 1 && /^(van|von|de|der|den|di|du|la|le|del|dos|da)$/.test(p[i - 1])) i--; return p.slice(i).join(' '); })(a.replace(/,.*/, '').trim().split(/\s+/));
const short = w => !w.a.length ? '' : w.a.length === 1 && !w.more ? sur(w.a[0]) : w.a.length === 2 && !w.more ? `${sur(w.a[0])} & ${sur(w.a[1])}` : `${sur(w.a[0])} ${t('and')}`, when = w => [short(w), w.y || ''].filter(Boolean).join(', ');
const people = (w, n) => w.a.slice(0, n).join(', ') + (w.a.length > n ? t('more')(w.a.length, n) : w.more ? t('etc') : ''), says = w => (zh() ? w.zh || w.en : w.en || w.zh) || '';
const nh = (w, z) => `<i class="nh${store.mark(w.id).read ? ' f' : ''}" style="--z:${zoneCol(z || w.z)}"></i>`;
const row = (w, sel, sub) => `<li><button data-w="${esc(w.id)}" ${sel ? 'aria-current="true"' : ''}>${nh(w, secs[w.s].z)}<span><b>${esc(w.t)}</b><span class="m">${esc([sub, when(w)].filter(Boolean).join(' · '))}</span></span></button></li>`;

// ---------------------------------------------------------------- navigation
const SHEETS = ['list', 'score', 'about', 'add', 'review'];
function parse() { const h = decodeURIComponent(location.hash.slice(1)); if (SHEETS.includes(h)) return { sheet: h }; if (h.startsWith('w-')) { const w = find(h.slice(2)); return w ? { work: w.id, view: w.s } : { view: 'over' }; } return secs[h] || ['why', 'how', 'what', 'over'].includes(h) ? { view: h } : { view: 'over' }; }
function to(h, rep) { const u = '#' + h; if (location.hash === u) return apply(); if (rep) { history.replaceState(null, '', u); apply(); } else location.hash = u; }
function apply() {
  const n = parse(), was = { ...S }; S.sheet = n.sheet || null; if (!n.sheet) { S.view = n.view; S.work = n.work || null; }
  if (S.solo && S.view !== S.solo) halt();
  drawSheet(); stage && stage.pause(!!S.sheet); if (S.sheet) return drawNav(); drawNav(); drawPanel(); drawCard(); drawPlay(); document.body.classList.toggle('in', S.view !== 'over');
  if (S.view !== was.view && secs[was.view] && secs[was.view].m) hang.id = was.view;   // back in the room, the staff shows the instrument one comes from
  if (!stage) return; stage.pads(pads(), 700); if (S.view !== was.view || was.sheet === undefined) stage.go(S.view); stage.select(S.work); hint(false); drawLabels();
  if (S.work && S.work !== was.work) { const w = find(S.work); if (w.z === 'what') ring(w.id); else if (S.sound && !snd.isPlaying()) w.z === 'why' ? snd.needle() : w.s === 'forks' && snd.fork(); }
}
function pads() { const W = innerWidth, H = innerHeight; if (small()) { const h = S.work ? H * .62 + 57 : S.view !== 'over' ? H * .46 : 130; return { l: 0, r: 0, t: 70, b: h }; } if (S.view === 'over') return { l: 0, r: 0, t: 16, b: 40 }; const both = W > 1180; return { l: S.work && !both ? 0 : 372, r: S.work ? Math.min(430, W - 48) + 30 : 0, t: 76, b: 76 }; }
const up = () => { const s = secOf(S.view); S.work ? to(S.view) : to(s ? s.z : 'over'); };

function drawNav() {
  const cur = S.sheet === 'about' ? 'about' : S.sheet ? 'list' : zoneOf(S.view) || 'over', b = (id, txt) => `<button data-go="${id}" ${cur === id ? 'aria-current="page"' : ''}>${txt}</button>`, n = store.waiting();
  $('#nav').innerHTML = `${n ? `<button class="inbox" data-go="review">${t('r').nav} <b>${n}</b></button>` : ''}<div class="pill">${b('over', t('over'))}${frame.zones.map(q => b(q.id, L(q))).join('')}${b('list', small() ? t('allS') : t('all'))}${b('about', t('about'))}</div><button class="icon" id="b-lang" title="${t('lang')}" aria-label="${t('lang')}">${t('langs')}</button><button class="icon" id="b-snd" aria-pressed="${S.sound}" title="${t('snd')}" aria-label="${t('snd')}">${S.sound ? I.snd : I.mute}</button>`;
  $('#tagline').innerHTML = t('tag').map(esc).join('<br>'); document.documentElement.lang = zh() ? 'zh-CN' : 'en';
  const q = S.thread && topic(S.thread); $('#threads').innerHTML = (q ? `<p class="thq"><b>${L(q)}</b> ${esc(Q(q))} ${t('n')(papers.filter(on).length)}</p>` : '') + `<span class="k">${t('topics')}</span>` + frame.threads.map(q => `<button class="chip" style="--c:${COLOR[q.id]}" data-th="${q.id}" aria-pressed="${S.thread === q.id}" title="${esc(Q(q))}"><i></i>${L(q)}</button>`).join('');
}

// ---------------------------------------------------------------- music
function drawPlay() {
  const s = secOf(S.view), on = snd.isPlaying(), wait = snd.isLoading(), z = zoneOf(S.view), show = on || wait || (z !== 'why' && z !== 'how' && !(S.work && !small()));
  $('#play').innerHTML = show ? `<button class="go${wait ? ' wait' : ''}" id="b-play">${on || wait ? I.stop : I.play}${wait ? t('fetch') : on ? t('stop') : s ? t('solo') : t('play')}</button>` : '';
}
function halt() { snd.stop(); S.solo = hang.music = null; stage && stage.play(null); drawPlay(); }
async function togglePlay() {                                      // a station by itself when one is open, otherwise the whole piece
  if (snd.isPlaying() || snd.isLoading()) return halt(); const s = secOf(S.view), id = s && s.m ? s.id : null; S.sound = true; S.solo = id; const p = snd.play(id); drawNav(); drawPlay();
  try { const m = await p; if (m && stage) stage.play(m); if (m) { hang.music = m; snd.ahead('notes'); } } catch (e) { S.solo = null; toast(t('noMusic')); } drawPlay();
}

// The large staff on the curtain carries the notes of one instrument: the one pointed at, or, while the piece plays, the one that has the tune.
const hang = { id: 'guitar', over: null, until: 0, timer: 0, music: null };
function point(id, wait = 90) {
  clearTimeout(hang.timer); if (!id) { hang.over = null; hang.until = performance.now() + 1400; return; }
  hang.timer = setTimeout(() => { hang.id = hang.over = id; curtain(); }, wait);
}
function curtain() {
  if (!stage || S.view !== 'over' && S.view !== 'what') return; const m = hang.music, T = m && m.tune && snd.isPlaying() ? m.t() : null;
  if (T != null && !hang.over && performance.now() > hang.until) for (const [b, id] of m.tune) if (T >= b - .5) hang.id = id; stage.show(hang.id);
}
function ring(id) { const w = find(id), s = w && secs[w.s]; if (!s || !s.m || snd.isPlaying()) return; const i = feats(w.s).findIndex(x => x.id === id); if (!s.m[i]) return; if (S.sound) snd.note(w.s, s.m[i][0]); stage && stage.strike(w.s, id); }   // one paper, one note: the instrument plays it

// ---------------------------------------------------------------- the list on the left
const ico = s => `<span class="ic">${s}</span>`, addLink = id => store.role() === 'wait' ? '' : `<p class="foot"><button class="lnk" data-add="${id}">${store.canEdit() ? t('a').here : t('a').hereS}</button></p>`;
const only = n => S.thread ? `<p class="only"><span>${esc(t('only')(L(topic(S.thread)), n))}</span><button class="lnk" data-th="${S.thread}">${t('showAll')}</button></p>` : '';
function drawPanel() {
  const p = $('#panel'), z = zoneOf(S.view), s = secOf(S.view); if (!z || (S.work && innerWidth <= 1180)) { p.hidden = true; return; } const top = p.dataset.v === S.view ? p.scrollTop : 0; p.hidden = false; p.dataset.v = S.view; p.style.setProperty('--z', zoneCol(z)); const Z = frame.zones.find(q => q.id === z), back = (to, txt) => `<button class="back" data-go="${to}">${ico(I.l)}${txt}</button>`;
  if (!s) {
    const list = zoneSecs(z).map(q => [q, inSec(q.id).filter(on).length]).filter(([, n]) => n);
    p.innerHTML = `${back('over', t('over'))}<h2>${esc(L(Z))}</h2><p class="q">${esc(Q(Z))}</p>${only(papers.filter(w => w.z === z && on(w)).length)}<ul class="rows">${list.map(([q, n]) => `<li><button data-go="${q.id}" data-hs="${q.id}"><span><b>${esc(L(q))}</b><span class="m">${esc(Q(q))}</span></span><span class="n">${n}</span></button></li>`).join('')}</ul>`;
  } else {
    const all = inSec(s.id), F = feats(s.id).filter(on), R = rest(s.id).filter(on), ul = A => `<ul class="rows">${A.map(w => row(w, S.work === w.id)).join('')}</ul>`;
    p.innerHTML = `${back(z, L(Z))}<h2>${esc(L(s))}</h2><p class="q">${esc(Q(s))}</p>${S.thread ? only(F.length + R.length) : `<p class="cntl">${t('readN')(all.length, all.filter(w => store.mark(w.id).read).length)}</p>`}${!F.length && !R.length ? `<p>${esc(t('nothing')(L(topic(S.thread))))}</p>` : R.length ? `${F.length ? `<h3>${t('staff')(F.length)}</h3>${ul(F)}` : ''}<h3>${t('rest')(R.length)}</h3>${ul(R)}` : ul(F)}${addLink(s.id)}`;
  }
  p.scrollTop = top; const now = S.work && S.work !== seenRow && p.querySelector('[aria-current=true]'); seenRow = S.work; if (now) { const a = now.offsetTop, b = a + now.offsetHeight; if (a < p.scrollTop + 40 || b > p.scrollTop + p.clientHeight - 20) p.scrollTop = a - p.clientHeight / 3; }   // bring the open paper into view
}
let seenRow = null;

// ---------------------------------------------------------------- one paper
function cite(w) { return `${w.a.join(', ')}${w.more ? ', et al.' : ''}. ${w.y}. ${w.t}. ${w.v}.${w.d ? ' https://doi.org/' + w.d : w.u ? ' ' + w.u : ''}`; }
const JOUR = /Journal|Psycholog|TOCHI|TiiS|PACM|IMWUT|PNAS|Trans\.|TVCG|CACM|Computers|Education|Leonardo|Sound|Automatica|PLoS|Review|IJHC|IJHCS|Interaction$|Frontiers|TISMIR|Science|Comput|Front\.|Appl|Sensors|Access|Psychol|Reality|IJ|Sci\.|Inf\.|Biol|Robot|Instr\.|MTAP|Hodie|Learn\./;
function bib(w) { const k = (sur(w.a[0] || 'anon').normalize('NFD').replace(/[^a-zA-Z]/g, '') || 'anon').toLowerCase() + w.y + ((w.t.toLowerCase().match(/[a-z]{4,}/g) || ['work']).find(x => !['with', 'from', 'that', 'what', 'this', 'towards'].includes(x)) || 'work'), ty = w.k === 'book' ? 'book' : JOUR.test(w.v) ? 'article' : w.v === 'arXiv' || w.v === 'Zenodo' ? 'misc' : 'inproceedings', f = ty === 'book' ? 'publisher' : ty === 'article' ? 'journal' : ty === 'misc' ? 'howpublished' : 'booktitle', c = s => String(s).replace(/[{}\\]/g, '').replace(/([&%$#_])/g, '\\$1'); return `@${ty}{${k},\n  title = {{${c(w.t)}}},\n  author = {${w.a.map(c).join(' and ')}${w.more ? ' and others' : ''}},\n  year = {${w.y}},\n  ${f} = {${c(w.v)}}${w.d ? `,\n  doi = {${w.d}}` : w.u ? `,\n  url = {${w.u}}` : ''}\n}`; }
const link = w => /^https?:\/\//.test(w.u || '') ? w.u : '', run = s => { const A = feats(s), B = rest(s), a = [...A, ...B]; return S.thread && !(S.work && find(S.work) && !on(find(S.work))) ? a.filter(on) : a; };   // the order the arrows follow
const near = w => w.e ? w.e.map(find).filter(Boolean) : inSec(w.s).filter(o => o.id !== w.id).map(o => [o, [...(w.th || '')].filter(c => (o.th || '').includes(c)).length * 3 + (o.x ? 0 : 1) - Math.abs(o.y - w.y) / 6]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(a => a[0]);
function drawCard() {
  const c = $('#card'), w = S.work && find(S.work); if (!w) { c.hidden = true; c.dataset.cur = ''; return; } const s = secs[w.s], m = store.mark(w.id), F = run(w.s), i = F.findIndex(x => x.id === w.id), same = c.dataset.cur === w.id, top = same ? c.scrollTop : 0, kv = w.f || {}, kz = w.fz || {}; c.hidden = false; c.dataset.cur = w.id; c.style.setProperty('--z', zoneCol(s.z));
  const k = covers.indexOf(w.id), held = same && c.contains(document.activeElement) ? document.activeElement.dataset.mark : null, N = near(w), a = t('a');
  c.innerHTML = `<div class="top"><button class="kick bare" data-go="${s.id}">${esc(L(s))}</button><button class="sq" data-step="-1" aria-label="${t('prev')}" title="${t('prev')}" ${i < 1 ? 'disabled' : ''}>${I.l}</button><button class="sq" data-step="1" aria-label="${t('next')}" title="${t('next')}" ${i < 0 || i >= F.length - 1 ? 'disabled' : ''}>${I.r}</button><button class="sq" data-close aria-label="${t('close')}" title="${t('close')}">${I.x}</button></div>
  <div class="in">${k >= 0 ? `<div class="cover"><i style="background-image:url(covers.webp);background-position:${k % 6 * 20}% ${Math.floor(k / 6) * 20}%"></i></div>` : ''}<h1 tabindex="-1">${esc(w.t)}</h1><p class="by">${esc(people(w, 8))}</p><p class="by"><b>${esc(w.v)}</b> ${w.y || ''}</p>${w.own ? `<span class="own">${t('own')}</span>` : ''}
  <p class="note">${esc(says(w) || t('nonote'))}</p>
  <div class="acts">${link(w) ? `<a class="btn main" href="${esc(link(w))}" target="_blank" rel="noopener">${w.k === 'book' ? t('openB') : t('open')}</a>` : ''}<button class="btn" data-mark="read" aria-pressed="${!!m.read}">${m.read ? t('read') : t('unread')}</button><button class="btn" data-mark="star" aria-pressed="${!!m.star}">${I.star}${m.star ? t('starred') : t('star')}</button></div>
  ${w.th ? `<div class="tags">${[...w.th].map(h => { const q = topic(h); return q ? `<button class="tag" style="--c:${COLOR[h]}" data-th="${h}" title="${esc(Q(q))}"><i></i>${L(q)}</button>` : ''; }).join('')}</div>` : ''}
  ${Object.keys(kv).length ? `<dl class="facts">${['n', 'len', 'tech', 'lv', 'age'].filter(q => kv[q]).map(q => `<div><dt>${t('f')[q]}</dt><dd>${esc((zh() && kz[q]) || kv[q].charAt(0).toUpperCase() + kv[q].slice(1))}</dd></div>`).join('')}</dl><p class="fine">${t('src')}</p>` : ''}
  ${N.length ? `<h3>${w.e ? t('echo') : t('peers')}</h3><ul class="rows">${N.map(o => row(o, false, w.e ? L(secs[o.s]) : '')).join('')}</ul>` : ''}
  <h3><label for="mynote">${t('my')}</label></h3><textarea id="mynote" placeholder="${t('myP')}"></textarea><p class="fine">${store.where() === 'account' ? t('savA') : t('savB')}</p>
  <div class="acts"><button class="btn" data-copy="cite">${t('cite')}</button><button class="btn" data-copy="bib">${t('bib')}</button>${store.canEdit() ? `<button class="btn" data-edit>${a.edit}</button>${w.x ? `<button class="btn" data-stage>${a.stage}</button>` : ''}${w.u1 ? `<button class="btn" data-del="${esc(w.id)}">${byId[w.id] ? a.undo : a.del}</button>` : ''}` : ''}</div></div>`;
  $('#mynote').value = m.note || ''; $('#mynote').addEventListener('input', e => store.setMark(w.id, { note: e.target.value })); c.scrollTop = top; if (held) $(`#card [data-mark=${held}]`).focus({ preventScroll: true });
}
let covers = [];

// ---------------------------------------------------------------- labels over the scene
function drawLabels() {
  const z = zoneOf(S.view), s = secOf(S.view), want = [], box = $('#labels'); if (S.view === 'over') want.push(...zoneSecs('what').map(q => [q.id, '']), ['why', 'trunk'], ['how', 'trunk']); else if (z === 'what' && !s) want.push(...zoneSecs('what').map(q => [q.id, ''])); else if ((z === 'why' || z === 'how') && !s) want.push(...zoneSecs(z).map(q => [q.id, 'shelf']));
  box.innerHTML = ''; labels = {}; edge = !$('#panel').hidden && !small() ? $('#panel').offsetLeft + $('#panel').offsetWidth + 8 : 4;
  for (const [id, cls] of want) {
    const q = secs[id] || frame.zones.find(x => x.id === id), n = papers.filter(w => (secs[id] ? w.s === id : w.z === id) && on(w)).length; if (!n) continue;
    const b = document.createElement('button'); b.className = 'lab ' + cls; b.dataset.go = id; b.tabIndex = -1; b.textContent = Sh(q); if (cls !== 'shelf' && (cls || !small())) { const c = document.createElement('small'); c.textContent = n; b.append(c); }
    box.append(b); labels[id] = { el: b, w: b.offsetWidth, h: b.offsetHeight, cls }; b.addEventListener('pointerenter', () => hover({ place: id }, null)); b.addEventListener('pointerleave', () => hover(null));
  }
  if (S.view === 'over' || S.view === 'what') { const b = document.createElement('button'); b.className = 'lab head'; b.tabIndex = -1; box.append(b); title = { el: b, id: null }; b.addEventListener('pointerenter', () => hover({ place: b.dataset.go }, null)); b.addEventListener('pointerleave', () => hover(null)); } else title = null;
  place(); stage && stage.wake(3);
}
let title = null, edge = 4;                                      // the name of the large staff; where the room left of the list begins
function place() {                                               // called after every drawn frame: keep the words next to their things
  let pin = $('#pin'); if (!pin) { pin = document.createElement('i'); pin.id = 'pin'; $('#labels').append(pin); } const sw = S.work && find(S.work), q = stage && sw && sw.z === 'how' && stage.top(S.work); pin.style.visibility = q ? 'visible' : ''; if (q) pin.style.transform = `translate(${Math.round(q.x - 9)}px,${Math.round(q.y - 9)}px) rotate(-20deg)`;
  curtain(); const W = innerWidth, shown = stage && title ? stage.shown() : null, R = [];
  if (title) {
    const p = stage && stage.head(), e = title.el; if (title.id !== shown + S.lang && secs[shown]) { title.id = shown + S.lang; e.dataset.go = shown; e.textContent = Sh(secs[shown]); title.w = e.offsetWidth; title.h = e.offsetHeight; e.animate?.([{ opacity: 0 }, { opacity: 1 }], 260); }
    e.style.visibility = p ? '' : 'hidden'; if (p) { const side = p.x - title.w - 14 >= edge, x = side ? p.x - title.w - 14 : Math.max(edge, p.over.x), y = (side ? p.y : p.over.y) - title.h / 2; e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; }
  }
  for (const id in labels) {
    const o = labels[id], p = stage && stage.anchor(id), mid = o.cls === 'trunk' || !o.cls || zoneOf(S.view) === 'how'; if (!p || p.z > 1 || !o.cls && (p.x < edge - 12 || p.x > W)) { o.el.style.visibility = 'hidden'; continue; }
    R.push({ o, x: Math.max(edge, Math.min(W - o.w - 4, p.x - (mid ? o.w / 2 : 0))), y: o.cls === 'trunk' ? p.y + 8 : o.cls === 'shelf' ? p.y - o.h / 2 : p.up > 0 ? p.y - o.h : p.y }); o.el.style.visibility = '';
    const loud = !o.cls && stage.level(id) > .3; if (loud !== o.loud) o.el.classList.toggle('loud', o.loud = loud); const cur = id === shown; if (cur !== o.cur) o.el.classList.toggle('cur', o.cur = cur);
  }
  if (title) for (let k = 0, again = true; again && k < 12; k++) {       // names that would touch make room for each other
    again = false; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
      const a = R[i], b = R[j], dx = (a.x + a.o.w / 2) - (b.x + b.o.w / 2), dy = (a.y + a.o.h / 2) - (b.y + b.o.h / 2), ox = (a.o.w + b.o.w) / 2 + 5 - Math.abs(dx), oy = (a.o.h + b.o.h) / 2 + 3 - Math.abs(dy); if (ox <= 0 || oy <= 0) continue;
      again = true; const fa = a.o.cls ? 0 : b.o.cls ? 1 : .5, fb = a.o.cls && b.o.cls ? 0 : 1 - fa; if (ox < oy * 1.6) { const s = dx < 0 ? -1 : 1; a.x += s * ox * fa; b.x -= s * ox * fb; } else { const s = dy < 0 ? -1 : 1; a.y += s * oy * fa; b.y -= s * oy * fb; } for (const r of [a, b]) r.x = Math.max(edge, Math.min(W - r.o.w - 4, r.x));
    }
  }
  for (const { o, x, y } of R) o.el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
}
let hov = null; function hover(h, x, y) {
  const k = h ? h.work || h.place : null, tip = $('#tip'), move = () => { tip.style.transform = `translate(${Math.min(innerWidth - tip.offsetWidth - 12, x + 16)}px,${Math.max(8, Math.min(innerHeight - tip.offsetHeight - 10, y + 18))}px)`; }; if (x != null && h && h.work) move();
  const up = y != null && hang.y != null && y < hang.y - 3; if (y != null) hang.y = y; if (k === hov) return; hov = k; h && h.work ? (clearTimeout(hang.timer), hang.over = hang.id) : point(h && secs[h.place] && secs[h.place].m ? h.place : null, up ? 380 : 90);   // on the way up to the staff one crosses other instruments for (const id in labels) labels[id].el.classList.toggle('on', id === k); document.querySelectorAll('#panel .hot').forEach(e => e.classList.remove('hot')); const r = h && document.querySelector(h.work ? `#panel [data-w="${CSS.escape(h.work)}"]` : `#panel [data-hs="${h.place}"]`); if (r) r.classList.add('hot');
  if (h && h.work) { const w = find(h.work); tip.innerHTML = `<b>${esc(w.t)}</b><span>${esc([when(w), w.v].filter(Boolean).join(' · '))}</span>`; tip.classList.add('on'); stage.hot(w.id); if (S.sound && !snd.isPlaying()) w.s === 'forks' ? snd.fork() : ring(w.id); if (x != null) move(); }
  else { tip.classList.remove('on'); stage && stage.hot(null); }
}
function hint(show) { $('#hint').textContent = touch ? t('hintT') : t('hint'); $('#hint').classList.toggle('gone', !(show ?? S.view === 'over') || S.view !== 'over'); }

// ---------------------------------------------------------------- all papers: list and timeline
const X = y => { const P = [[1974, 0], [2000, .15], [2010, .30], [2016, .46], [2027, 1]]; for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (y - a) / (c - a); } return 1; };
function match(w) { const m = store.mark(w.id); if (S.sec && w.s !== S.sec || S.feat && w.x || !on(w)) return false; if (S.st === 'read' && !m.read || S.st === 'unread' && m.read || S.st === 'star' && !m.star || S.st === 'note' && !m.note) return false; if (!S.q) return true; const h = `${w.t} ${w.a.join(' ')} ${w.v} ${w.y} ${w.zh || ''} ${w.en || ''} ${m.note || ''}`.toLowerCase(); return S.q.toLowerCase().split(/\s+/).every(q => h.includes(q)); }
const filtered = () => papers.filter(match).sort((a, b) => b.y - a.y || a.t.localeCompare(b.t)), narrowed = () => !!(S.q || S.sec || S.st || S.feat || S.thread);
function scoreSvg() {
  const Wd = 1240, x0 = 196, x1 = Wd - 16, rowH = 70, sp = 8.4; let o = '', y = 34; const sx = v => x0 + 14 + X(v) * (x1 - x0 - 34), A = papers.filter(match), ord = { L: 0, A: 1, B: 2, T: 3 }, rows = [];
  for (const z of frame.zones) {                               // three areas, each with its own row of years
    const q = zoneSecs(z.id), y0 = y; for (const s of q) { rows.push([s, y]); y += rowH; } const end = y - rowH + 4 * sp; o += `<path d="M${x0 - 9} ${y0 - 2} V${end + 2}" stroke="var(--${z.id})" stroke-width="5" stroke-linecap="round"/><text x="${x0 - 20}" y="${y0 - 16}" font-size="13" font-weight="700" text-anchor="end" style="fill:var(--${z.id})">${L(z)}</text>`;
    for (const v of [1980, 1990, 2000, 2005, 2010, 2013, 2016, 2018, 2020, 2022, 2024, 2026]) o += `<text x="${sx(v)}" y="${y0 - 16}" font-size="13" text-anchor="middle">${v}</text><path d="M${sx(v)} ${y0 - 9} V${end + 22}" stroke="var(--rule)" stroke-width="1"/>`;
    y += 42;
  }
  for (const [s, yy] of rows) {
    o += `<g data-go="${s.id}" style="cursor:pointer"><text x="${x0 - 20}" y="${yy + 19}" font-size="14" font-weight="600" text-anchor="end">${esc(Sh(s))}</text></g>`; for (let k = 0; k < 5; k++) o += `<path d="M${x0} ${yy + k * sp} H${x1}" stroke="var(--ink)" stroke-width=".8" opacity=".55"/>`; const used = {}, dots = {};
    for (const w of A.filter(w => w.s === s.id).sort((a, b) => a.y - b.y)) {
      const f = store.mark(w.id).read, cx = sx(w.y); if (w.x) { const n = dots[w.y] = (dots[w.y] || 0) + 1, r = Math.floor((n - 1) / 8), c = (n - 1) % 8; o += `<circle class="nt" data-w="${w.id}" cx="${(cx + (c - 3.5) * 5).toFixed(1)}" cy="${yy + 4 * sp + 9 + r * 5.5}" r="${f ? 2.5 : 1.9}" fill="${f ? 'var(--ink)' : 'var(--paper)'}" stroke="var(--ink)" stroke-width="1"><title>${esc(w.t)} (${w.y})</title></circle>`; continue; }
      const h = S.thread || (w.th || 'A')[0], k = ord[h], u = `${w.y}|${k}`, n = used[u] = (used[u] || 0) + 1, px = cx + (n - 1) * 12 - 3, c = `color-mix(in oklab, ${COLOR[h]} 62%, var(--ink))`; o += `<g class="nt" data-w="${esc(w.id)}" tabindex="0" role="button" aria-label="${esc(w.t)}"><title>${esc(w.t)}\n${esc(when(w))}</title><rect x="${px - 8}" y="${yy + k * sp - 18}" width="16" height="30" fill="transparent"/><path d="M${px + 5.2} ${yy + k * sp + 3} v-20" stroke="${c}" stroke-width="1.5"/><ellipse cx="${px}" cy="${yy + k * sp + 4.2}" rx="5.6" ry="3.7" transform="rotate(-20 ${px} ${yy + k * sp + 4.2})" fill="${f ? c : 'var(--paper)'}" stroke="${c}" stroke-width="2.3"/></g>`;
    }
  }
  return `<svg viewBox="0 0 ${Wd} ${y - 30}" role="img" aria-label="${t('time')}">${o}</svg>`;
}
const none = () => `<p class="none">${t('none')} <button class="lnk" data-clear>${t('clear')}</button></p>`;
const rowsHtml = A => A.length ? `<ol>${A.map(w => `<li>${nh(w, secs[w.s].z)}<div><button class="t" data-w="${esc(w.id)}">${esc(w.t)}</button><p>${esc(people(w, 5))}</p>${says(w) ? `<p class="say">${esc(says(w))}</p>` : ''}</div><span class="s">${esc(L(secs[w.s]))}</span><span class="s y">${esc(w.v)} ${w.y || ''}</span></li>`).join('')}</ol>` : none();
function drawBody() { const A = filtered(), n = $('#sheet .cnt'), c = $('#sheet .r2 [data-clear]'); if (n) n.textContent = t('n')(A.length); if (c) c.hidden = !narrowed(); const b = $('#sbody'); if (b) b.innerHTML = S.sheet === 'score' ? `<p class="lead">${t('timeP')}</p>${A.length ? `<div class="scroll"><div id="score">${scoreSvg()}</div></div>` : `<div id="list">${none()}</div>`}` : `<div id="list">${rowsHtml(A)}</div>`; }
function drawSheet() {
  const e = $('#sheet'); if (!S.sheet) { if (!e.hidden) { e.hidden = true; e.innerHTML = ''; } return; } const open = e.hidden, both = S.sheet === 'score' || S.sheet === 'list'; e.hidden = false; if (S.sheet !== 'about') halt();
  const head = (h, r2 = '') => `<div class="shead"><div class="r1"><h2>${h}</h2>${both ? `<div class="seg">${[['list', 'list'], ['score', 'time']].map(([k, w]) => `<button data-go="${k}" aria-pressed="${S.sheet === k}">${t(w)}</button>`).join('')}</div>` : ''}<button class="sq" data-close aria-label="${t('close')}" title="${t('close')}">${I.x}</button></div>${r2}</div>`, opt = (v, l, c) => `<option value="${v}" ${c === v ? 'selected' : ''}>${l}</option>`;
  if (S.sheet === 'about') e.innerHTML = head(t('about')) + `<div id="about">${aboutPage()}</div>`;
  else if (S.sheet === 'add') drawForm(e, head);
  else if (S.sheet === 'review') drawReview(e, head);
  else { e.innerHTML = head(t('all'), `<div class="r2"><input type="search" id="fq" placeholder="${t('q')}" aria-label="${t('q')}"><select id="fs" aria-label="${t('secs')}">${opt('', t('secs'), S.sec)}${frame.zones.map(z => `<optgroup label="${L(z)}">${zoneSecs(z.id).map(s => opt(s.id, L(s), S.sec)).join('')}</optgroup>`).join('')}</select><select id="fm" aria-label="${t('st')['']}">${Object.entries(t('st')).map(([v, l]) => opt(v, l, S.st)).join('')}</select><div class="seg">${frame.threads.map(q => `<button data-th="${q.id}" aria-pressed="${S.thread === q.id}" title="${esc(Q(q))}">${L(q)}</button>`).join('')}</div><button class="btn" data-feat aria-pressed="${S.feat}">${t('feat')}</button><button class="btn" data-clear hidden>${t('clear')}</button><span class="cnt"></span><button class="btn" data-exp>${t('exp')}</button>${store.role() === 'wait' ? '' : `<button class="btn" data-go="add">${store.canEdit() ? t('add') : t('sug')}</button>`}</div>`) + '<div id="sbody"></div>'; $('#fq').value = S.q; drawBody(); }
  if (open || e.dataset.k !== S.sheet) e.scrollTop = 0; e.dataset.k = S.sheet;
}
function aboutPage() {
  const c = z => papers.filter(w => w.z === z).length, go = (id, txt) => `<button class="lnk in" data-w="${id}">${esc(txt)}</button>`, sep = zh() ? '：' : ': ';
  const topics = `<dl class="topics">${frame.threads.map(q => { const w = find(q.root[0]); return `<div><dt><i class="nh f" style="--z:${COLOR[q.id]}"></i>${L(q)}</dt><dd>${esc(Q(q))}<br>${zh() ? '经典来源：' : 'Classic source: '}${esc(zh() ? q.rz : q.re)}${zh() ? '，' : ', '}${w ? go(w.id, `${w.a.length > 2 ? w.a.slice(0, -1).map(sur).join(', ') + ' & ' + sur(w.a[w.a.length - 1]) : w.a.map(sur).join(' & ')}, ${w.y}`) : ''}<br>${frame.zones.map(z => `${L(z)} ${papers.filter(w => w.z === z.id && (w.th || '').includes(q.id)).length}`).join(zh() ? '，' : ', ')}</dd></div>`; }).join('')}</dl>`;
  return about(S.lang, { topics, link: go, why: c('why'), how: c('how'), what: c('what'), total: papers.length }, store.role());
}

// ---------------------------------------------------------------- adding, correcting, suggesting
let found = [];                                                  // what the pasted BibTeX holds
const known = w => papers.find(o => lib.same(o, w)), draft = () => { try { return JSON.parse(mem.get(DRAFT)) || {}; } catch (e) { return {}; } }, day = at => at ? new Date(at).toLocaleDateString(zh() ? 'zh-CN' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' }) : '';
function fill(f, v) { for (const k in v) if (k === 'th') f.querySelectorAll('[name=th]').forEach(c => { c.checked = v.th.includes(c.value); }); else if (f.elements[k] && v[k] != null) f.elements[k].value = v[k]; }
const mode = () => S.fix ? 'approve' : S.edit && store.canEdit() ? 'edit' : store.canEdit() ? 'add' : store.role() === 'guest' ? 'suggest' : store.role() === 'public' ? 'issue' : 'copy';
function drawForm(e, head) {
  const a = t('a'), g = t('g'), m = mode(), w = m === 'edit' ? find(S.edit) : m === 'approve' ? store.suggestions().find(q => q.id === S.fix.id) : null, fixed = m === 'edit' && w && stage && stage.baked(w.id); found = [];   // a record or a tool that is part of the model stays on its shelf
  if (m === 'approve' && !w) { S.fix = null; return to('review'); }
  const box = (k, cls, input, label) => `<label class="${cls}">${label || a[k]}${input}</label>`, guest = m === 'suggest' || m === 'copy' || m === 'issue';
  e.innerHTML = head(m === 'edit' || m === 'approve' ? a.edt : guest ? t('sug') : t('add')) + `<form class="form" id="addf">${guest ? `<p class="w">${m === 'copy' ? g.ro : m === 'issue' ? g.issue : g.intro}</p>` : ''}
    ${w ? '' : box('bt', 'w', '<textarea name="bib" rows="4" spellcheck="false" placeholder="@inproceedings{ … }"></textarea>') + '<p class="w fine" id="bibn" role="status"></p>'}
    ${box('t', 'w one', '<input name="t" required maxlength="400">')}${box('a', 'w one', '<input name="a" maxlength="1500">')}
    ${box('y', 'one', '<input name="y" type="number" min="1800" max="2100" required>')}${box('v', 'one', '<input name="v" maxlength="120">')}
    ${box('u', 'w one', '<input name="u" type="url" placeholder="https://" maxlength="600">')}
    ${fixed ? '' : box('s', 'w', `<select name="s">${guest ? `<option value="">${g.unsure}</option>` : ''}${frame.zones.map(z => `<optgroup label="${L(z)}">${zoneSecs(z.id).map(s => `<option value="${s.id}">${L(s)}</option>`).join('')}</optgroup>`).join('')}</select>`)}
    <fieldset class="w ths"><legend>${a.th}</legend>${frame.threads.map(q => `<label style="--c:${COLOR[q.id]}" title="${esc(Q(q))}"><input type="checkbox" name="th" value="${q.id}"><i></i>${L(q)}</label>`).join('')}</fieldset>
    ${box('n', 'w one', '<textarea name="n" rows="3" maxlength="1200"></textarea>', guest ? g.note : '')}
    <div class="acts w"><button class="btn main" style="--z:var(--what)">${m === 'edit' ? a.save : m === 'approve' ? t('r').yes : m === 'suggest' ? g.send : m === 'copy' ? g.copy : m === 'issue' ? g.open : a.ok}</button>${m === 'issue' ? `<button class="btn" name="how" value="copy">${g.copy}</button>` : ''}<button type="button" class="btn" data-quit>${a.no}</button></div>${m === 'issue' ? `<p class="w fine">${g.alone} <a class="lnk in" href="https://github.com/${esc(store.repo)}/issues" target="_blank" rel="noopener">${g.all}</a></p>` : ''}</form><div id="mine"></div>`;
  const f = $('#addf'), d = draft(); if (m === 'suggest') drawMine(); if (m === 'edit') return fill(f, { t: w.t, a: w.a.join(', '), y: w.y || '', v: w.v, u: w.u, s: w.s, th: w.th || '', n: says(w) }); if (m === 'approve') return fill(f, { t: w.t, a: w.a.join(', '), y: w.y || '', v: w.v, u: w.u, s: secs[w.s] ? w.s : frame.sections[0].id, th: w.th, n: w.note });
  fill(f, { y: new Date().getFullYear(), ...d, s: S.at || d.s || (guest ? '' : frame.sections[0].id) }); if (d.bib) readPaste(f, true);
}
function readPaste(f, keep) {                                    // one entry fills the fields, several are added together
  const a = t('a'), text = f.elements.bib.value.trim(); found = text ? lib.readBib(text) : []; const many = found.length > 1, seen = found.filter(known).length, w = found[0];
  $('#bibn').textContent = !text ? '' : !w ? a.bad : many ? a.many(found.length, seen) : seen ? a.dup : a.one; f.classList.toggle('many', many); f.querySelectorAll('.one > input, .one > textarea').forEach(q => { q.disabled = many; });
  if (w && !many && !keep) fill(f, { t: w.t, a: w.a.join(', '), y: w.y || '', v: w.v, u: w.u });
}
const keepDraft = f => { if (S.edit || S.fix) return; const q = new FormData(f); mem.set(DRAFT, JSON.stringify({ ...Object.fromEntries(q), th: q.getAll('th').join('') })); };
async function submit(f, how) {
  const a = t('a'), g = t('g'), m = mode(), q = new FormData(f), val = k => String(q.get(k) || '').trim(), old = m === 'edit' ? find(S.edit) : m === 'approve' ? store.suggestions().find(x => x.id === S.fix.id) : null, s = val('s') || (old && old.s), th = q.getAll('th').join(''), id = (c, n) => c + Date.now().toString(36) + n.toString(36) + Math.random().toString(36).slice(2, 5), guest = m === 'suggest' || m === 'copy' || m === 'issue', main = f.querySelector('.main'); main.disabled = true;
  try {
    const many = found.length > 1 ? found.filter(w => !known(w)) : null, u = val('u'), n = val('n'), names = val('a').split(/[,，;；、]/).map(p => p.trim()).filter(Boolean), src = old || found[0] || {};
    const one = { t: val('t'), a: names, y: +val('y'), v: val('v'), u: /^https?:\/\//.test(u) ? u : '', d: (u.match(/10\.\d{4,9}\/\S+/) || [''])[0], s, th, more: !!src.more && src.a.join() === names.join(), ...(src.k ? { k: src.k } : {}) };
    if (!many && m !== 'edit') { const twin = known(one); if (twin) { if (m !== 'approve') mem.set(DRAFT, ''); main.disabled = false; to('w-' + twin.id); return toast(a.dup); } }
    if (guest) {
      const list = (many || [one]).map((w, i) => ({ id: id('s', i), t: w.t, a: w.a, more: !!w.more, y: w.y, v: w.v, u: w.u, d: w.d || '', s, th, note: many ? '' : n, ...(w.k ? { k: w.k } : {}) }));
      if (m === 'issue' && how !== 'copy') { main.disabled = false; const [title, body] = issue(list), at = `https://github.com/${store.repo}/issues/new?title=${encodeURIComponent(title)}`, url = at + `&body=${encodeURIComponent(body)}`, fits = url.length < 7500; window.open(fits ? url : at, '_blank', 'noopener'); if (!fits) { await copy(body); toast(g.long); } return mem.set(DRAFT, ''); }
      if (m !== 'suggest') { await copy([g.head, ...list.map(w => [`${a.t}: ${w.t}`, `${zh() ? '作者' : 'Authors'}: ${w.a.join(', ')}`, `${a.v}: ${w.v} ${w.y}`, `${a.u}: ${w.u}`, s && `${a.s}: ${L(secs[s])}`, w.note].filter(Boolean).join('\n'))].join('\n\n')); main.disabled = false; return; }
      await store.suggest(list); mem.set(DRAFT, ''); S.at = null; drawSheet(); return toast(g.sent);
    }
    if (many) {
      let n = 0; for (const w of many) { await store.addWork({ ...w, id: id('u', n), s, th, zh: '', en: '' }); toast(`${++n} / ${many.length}`); await new Promise(r => setTimeout(r, 120)); }
      mem.set(DRAFT, ''); sync(); S.q = S.st = ''; S.sec = s; S.feat = false; S.thread = null; to('list'); return toast(a.done(n));
    }
    const two = m === 'edit' && old.zh && old.en && old.zh !== old.en, w = { ...one, id: m === 'edit' ? old.id : id('u', 0), zh: two && !zh() ? old.zh : n, en: two && zh() ? old.en : n, ...(m === 'edit' && old.x ? { x: 1 } : {}) };   // a summary that exists in two languages is corrected in the one on screen
    await store.addWork(w); if (m === 'approve') { await store.answer(S.fix.by, S.fix.id, true); S.fix = null; sync(); to('review'); return toast(t('r').in); }
    if (m === 'add') mem.set(DRAFT, ''); sync(); to('w-' + w.id); toast(t('saved'));
  } catch (x) { console.error(x); toast(t('fail')); main.disabled = false; }
}

// A suggestion as a GitHub issue: plain lines the owner can read and correct. .github/scripts/approve.mjs reads the same lines.
function issue(list) {
  const a = t('a'), g = t('g'), k = zh() ? ['标题', '作者', '年份', '会议或期刊', '链接', '分类', '主题', '介绍'] : ['Title', 'Authors', 'Year', 'Venue', 'Link', 'Group', 'Topics', 'Summary'], one = s => String(s || '').replace(/\s+/g, ' ').trim();
  const body = list.map((w, i) => `### ${i + 1}\n` + [w.t, w.a.join(', ') + (w.more ? ', et al.' : ''), w.y, w.v, w.u, secs[w.s] ? L(secs[w.s]) : '', [...w.th].map(h => L(topic(h))).join(', '), w.note].map((v, j) => `- ${k[j]}: ${one(v)}`).join('\n')).join('\n\n') + `\n\n---\n${g.owner}`;
  return [`${t('sug')}: ${one(list[0].t).slice(0, 120)}${list.length > 1 ? ` +${list.length - 1}` : ''}`, body];
}

// ---------------------------------------------------------------- what others suggested, and what I suggested
const about1 = w => `<h3>${esc(w.t)}</h3><p>${esc(people(w, 12))}</p><p>${esc([w.v, w.y || ''].filter(Boolean).join(' '))}</p>`, where1 = w => [secs[w.s] && t('r').into + L(secs[w.s]), w.th && t('r').topic + [...w.th].map(h => L(topic(h))).join(zh() ? '、' : ', ')].filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
function drawReview(e, head) {
  const r = t('r'); if (!store.canEdit()) { e.innerHTML = head(r.title) + `<div class="inb"><p>${store.role() === 'wait' ? '' : r.only}</p></div>`; return; }
  const A = store.suggestions(), W = A.filter(w => !w.answer), D = A.filter(w => w.answer), key = w => `data-sid="${esc(w.id)}" data-by="${esc(w.by)}"`, from = w => `<p class="from">${esc(r.from(w.name || r.some))} · ${day(w.at)}</p>`, open = e.querySelector('details')?.open;
  e.innerHTML = head(r.title) + `<div class="inb"><p>${r.how}</p>${W.length ? '' : `<p><b>${r.none}</b></p>`}<ul>${W.map(w => { const twin = known(w); return `<li>${from(w)}${about1(w)}${where1(w)}${w.note ? `<p class="why">${r.why}${esc(w.note)}</p>` : ''}${twin ? `<p class="dup">${r.dup}<button class="lnk in" data-w="${esc(twin.id)}">${esc(twin.t)}</button></p>` : ''}<div class="acts">${twin ? '' : secs[w.s] ? `<button class="btn main" style="--z:var(--what)" data-ans="yes" ${key(w)}>${r.yes}</button><button class="btn" data-ans="fix" ${key(w)}>${r.fix}</button>` : `<button class="btn main" style="--z:var(--what)" data-ans="fix" ${key(w)}>${r.pick}</button>`}<button class="btn" data-ans="no" ${key(w)}>${r.no}</button>${link(w) ? `<a class="btn" href="${esc(link(w))}" target="_blank" rel="noopener">${t('open')}</a>` : ''}</div></li>`; }).join('')}</ul>
    ${D.length ? `<details ${open ? 'open' : ''}><summary>${r.done(D.length)}</summary><ul>${D.map(w => `<li>${from(w)}${about1(w)}<div class="acts"><b class="ans">${w.answer.ok ? r.ok : r.nok}</b>${w.answer.ok ? '' : `<button class="btn" data-ans="again" ${key(w)}>${r.again}</button>`}</div></li>`).join('')}</ul></details>` : ''}</div>`;
}
async function decide(kind, id, by) {
  const w = store.suggestions().find(x => x.id === id && x.by === by); if (!w) return;
  if (kind === 'fix') { S.fix = { id, by }; S.edit = null; S.from = 'review'; return to('add'); }
  try {
    if (kind === 'yes') { if (!secs[w.s]) return; if (known(w)) return toast(t('a').dup); await store.addWork({ id: 'u' + id.slice(1), t: w.t, a: w.a, more: w.more, y: w.y, v: w.v, u: w.u, d: w.d, s: w.s, th: w.th, zh: w.note, en: w.note, ...(w.k ? { k: w.k } : {}) }); sync(); }
    await store.answer(by, id, kind === 'yes' ? true : kind === 'no' ? false : null); toast(kind === 'yes' ? t('r').in : kind === 'no' ? t('r').out : t('saved'));
  } catch (x) { console.error(x); toast(t('fail')); }
}
function drawMine() {
  const g = t('g'), A = store.suggestions(), b = $('#mine'); if (b) b.innerHTML = A.length ? `<div class="inb"><h2>${g.mine}</h2><ul>${A.map(w => `<li>${about1(w)}<div class="acts"><b class="ans">${!w.answer ? g.wait : w.answer.ok ? g.ok : g.nok}</b>${w.answer ? '' : `<button class="btn" data-undo="${esc(w.id)}">${g.back}</button>`}</div></li>`).join('')}</ul></div>` : '';
}

// ---------------------------------------------------------------- events
const toast = m => { const p = $('#tip'); p.textContent = m; p.style.transform = `translate(${innerWidth / 2 - p.offsetWidth / 2}px,${innerHeight - 130}px)`; p.style.zIndex = 9; p.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => { p.classList.remove('on'); p.style.zIndex = ''; }, 1900); };
async function copy(s) { try { await navigator.clipboard.writeText(s); toast(t('copied')); } catch (e) { const a = document.createElement('textarea'); a.value = s; document.body.append(a); a.select(); try { document.execCommand('copy'); toast(t('copied')); } catch (x) {} a.remove(); } }
function setThread(h) { S.thread = S.thread === h ? null : h; hint(false); stage && stage.thread(S.thread); drawNav(); drawPanel(); drawCard(); drawLabels(); if (S.sheet) drawSheet(); }
document.addEventListener('click', async e => {
  const b = e.target.closest('button,[data-go],[data-w]'); if (!b) return; const d = b.dataset;
  if (b.id === 'brand') return to('over'); if (b.id === 'b-lang') { S.lang = zh() ? 'en' : 'zh'; mem.set('overtones.lang', S.lang); drawNav(); drawPanel(); drawCard(); drawPlay(); drawLabels(); drawSheet(); hint(); return; } if (b.id === 'b-snd') { S.sound = !S.sound; if (S.sound) { snd.unlock(); snd.ahead('notes'); ring('huang10'); } else halt(); return drawNav(); } if (b.id === 'b-play') return togglePlay();
  if (d.ans) return decide(d.ans, d.sid, d.by); if (d.undo) { b.disabled = true; return store.withdraw(d.undo).catch(() => toast(t('fail'))); }
  if (d.th) return setThread(d.th); if (d.w) { hover(null); return to('w-' + d.w); } if ('stage' in d) { const w = find(S.work), { x, u1, e, z, ...k } = w; try { await store.addWork({ ...k, x: 0 }); sync(); drawPanel(); drawCard(); drawLabels(); ring(w.id); toast(t('saved')); } catch (y) { toast(t('fail')); } return; }
  if ('edit' in d) { S.edit = S.work; S.fix = null; S.from = 'w-' + S.work; return to('add'); } if (d.add) { S.edit = S.fix = null; S.at = S.from = d.add; return to('add'); } if (d.go === 'add') { S.edit = S.fix = null; S.at = S.sec; S.from = S.sheet || S.view; return to('add'); } if ('quit' in d) { if (!S.edit && !S.fix) mem.set(DRAFT, ''); S.fix = null; return to(S.from || 'list'); } if (d.go) { hover(null); return to(d.go); }
  if ('close' in d) return S.sheet ? to(S.sheet === 'add' ? S.from || 'list' : S.work ? 'w-' + S.work : S.view) : to(S.view); if (d.step) { const F = run(find(S.work).s), i = F.findIndex(w => w.id === S.work) + +d.step; return F[i] && to('w-' + F[i].id, true); }
  if (d.mark) { const m = store.mark(S.work); store.setMark(S.work, { [d.mark]: !m[d.mark] }); if (d.mark === 'read' && !m.read) ring(S.work); return; } if (d.copy) return copy(d.copy === 'bib' ? bib(find(S.work)) : cite(find(S.work)));
  if ('feat' in d) { S.feat = !S.feat; return drawSheet(); } if ('clear' in d) { S.q = S.sec = S.st = ''; S.feat = false; if (S.thread) setThread(S.thread); return drawSheet(); } if (d.del) return remove(b);
  if ('exp' in d) { const txt = filtered().map(bib).join('\n\n') + '\n'; let ok = false; try { const q = window.claude && await window.claude.use('downloads'); if (q) { ok = true; await q.save({ filename: 'fretroom.bib', data: txt }); } } catch (x) {} if (!ok) copy(txt); }
});
async function remove(b) {                                       // asks once more on the button itself
  const id = b.dataset.del, s = find(id).s; if (!b.dataset.sure) { const label = b.textContent; b.dataset.sure = 1; b.textContent = t('a').sure; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = label; } }, 6000); return; }
  try { await store.removeWork(id); sync(); to(find(id) ? 'w-' + id : s); } catch (x) { toast(t('fail')); }
}
document.addEventListener('input', e => { const f = e.target.closest?.('#addf'); if (f) { if (e.target.name === 'bib') readPaste(f); keepDraft(f); } if (e.target.id === 'fq') { S.q = e.target.value; clearTimeout(drawBody.t); drawBody.t = setTimeout(drawBody, 120); } });
document.addEventListener('change', e => { if (e.target.id === 'fs') { S.sec = e.target.value; drawBody(); } if (e.target.id === 'fm') { S.st = e.target.value; drawBody(); } });
document.addEventListener('submit', e => { if (e.target.id === 'addf') { e.preventDefault(); submit(e.target, e.submitter?.value); } });
document.addEventListener('keydown', e => { const ty = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName); if (e.key === 'Escape') { if (ty && (!S.sheet || S.sheet === 'add')) return e.target.blur(); if (S.sheet) return to(S.sheet === 'add' ? S.from || 'list' : S.work ? 'w-' + S.work : S.view); if (S.view !== 'over') up(); } else if (!ty && S.work && !S.sheet && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) $(`#card [data-step="${e.key === 'ArrowRight' ? 1 : -1}"]`)?.click(); else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.nt')) { e.preventDefault(); to('w-' + e.target.dataset.w); } });
document.addEventListener('pointerover', e => { const r = e.target.closest?.('#panel [data-w], #card .rows [data-w]'); if (stage) { if (r) stage.hot(r.dataset.w); else if (!hov) stage.hot(null); } const s = e.target.closest?.('#panel [data-hs]'); if (s && secs[s.dataset.hs].m) point(s.dataset.hs); else if (!s && hang.row) point(null); hang.row = s; for (const id in labels) labels[id].el.classList.toggle('on', !!s && s.dataset.hs === id); });
addEventListener('hashchange', apply); addEventListener('resize', () => { if (!frame) return; drawNav(); drawPanel(); drawPlay(); stage && stage.pads(pads(), 0); drawLabels(); });
let later; store.onChange(k => {
  if (!frame) return; if (k === 'fail') return toast(t('fail')); if (k === 'marks') return refresh();
  if (k === 'inbox') { drawNav(); if (S.sheet === 'review') drawSheet(); if (S.sheet === 'add') drawMine(); return; }
  if (k === 'role') { drawNav(); drawPanel(); drawCard(); if (S.sheet) drawSheet(); return; }
  clearTimeout(later); later = setTimeout(() => { sync(); drawLabels(); if (!S.work && /^#w-/.test(location.hash)) apply(); else refresh(); if (S.sheet === 'review') drawSheet(); }, 60);
});
function refresh() { stage && stage.read(new Set(Object.entries(store.allMarks()).filter(([, m]) => m.read).map(([i]) => i))); if (document.activeElement?.id !== 'mynote') drawCard(); drawPanel(); if (S.sheet === 'list' || S.sheet === 'score') drawBody(); }

// ---------------------------------------------------------------- start
function tune(p) { const N = 12, ys = [44, 36, 28, 32, 20, 28, 36, 24, 16, 24, 12, 20]; $('#tune').innerHTML = [10, 20, 30, 40, 50].map(y => `<path d="M0 ${y} H320" stroke="#e3bd74" stroke-opacity=".45"/>`).join('') + ys.map((y, i) => { const on = p * N > i, x = 22 + i * 25; return `<g opacity="${on ? 1 : .22}"><ellipse cx="${x}" cy="${y}" rx="6.4" ry="4.4" transform="rotate(-20 ${x} ${y})" fill="${on ? '#e3bd74' : 'none'}" stroke="#e3bd74" stroke-width="1.8"/><path d="M${x + 5.8} ${y - 1} v-24" stroke="#e3bd74" stroke-width="1.6"/></g>`; }).join(''); $('#load-msg').textContent = t('load')(Math.round(p * 100)); }
(async () => {
  tune(0); document.documentElement.lang = zh() ? 'zh-CN' : 'en'; if (window.claude) document.body.classList.add('cl');   // Claude keeps a round button of its own in the corner
  [works, frame] = await Promise.all(['works.json?v=8b5d83f0', 'frame.json?v=8b5d83f0'].map(async f => (await fetch(f)).json())); covers = frame.covers || []; for (const w of works) byId[w.id] = w; for (const s of frame.sections) secs[s.id] = s; gather(); store.connect(); drawNav();
  try { stage = await createStage($('#stage'), { frame, works, progress: tune }); window.__stage = stage; sync(); stage.on((h, x, y) => hover(h, x, y), h => { if (!h) return; hover(null); h.work ? to('w-' + h.work) : to(h.place); }, place); stage.read(new Set(Object.entries(store.allMarks()).filter(([, m]) => m.read).map(([i]) => i))); if (S.thread) stage.thread(S.thread); }
  catch (err) { console.error(err); $('#load').classList.add('gone'); S.sheet = undefined; history.replaceState(null, '', '#list'); apply(); toast(t('err')); return; }
  const first = parse(); S.sheet = undefined; apply(); if (!first.sheet && first.view === 'over') stage.intro(); hint(true); setTimeout(() => $('#load').classList.add('gone'), 120); setTimeout(() => hint(false), 14000);
  const net = navigator.connection || {}; if (!net.saveData && !/2g|3g/.test(net.effectiveType || '')) setTimeout(() => { snd.learn().catch(() => {}); snd.ahead('canon'); }, 4000);   // the music is there by the time it is asked for
  $('#play').addEventListener('pointerover', () => { const s = secOf(S.view); if (!snd.isPlaying()) snd.ahead(s && s.m ? 'solo-' + s.id : 'canon'); });
})();
