// The music is Pachelbel's Canon, arranged for the twelve stations and made from recorded instruments.
// canon.mp3 is the whole piece, solo-<station>.mp3 one station by itself, notes.mp3 single notes; music.json says what sounds when.
let ctx, bus, fx, wet, now = null, turn = 0, wait = false, info = null, asked = null; const bytes = {}, sounds = {}, cache = {};
export function unlock() {                                        // browsers allow sound only after a click
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); bus = ctx.createGain(); bus.connect(ctx.destination);
    fx = ctx.createGain(); fx.gain.value = .5; fx.connect(ctx.destination); const n = ctx.sampleRate * 2, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.75 - .55 * t); d[i] = lp * (1 - t) ** 3.2; } }
    const cv = ctx.createConvolver(); cv.buffer = ir; wet = ctx.createGain(); wet.gain.value = .34; wet.connect(cv).connect(fx);
  }
  if (ctx.state === 'suspended') ctx.resume(); return ctx;
}
const get = async f => { const r = await fetch(f); if (!r.ok) throw new Error(`${f} ${r.status}`); return r; };
export const learn = () => asked ||= get('music.json?v=bb462b02').then(r => r.json()).then(d => info = d).catch(e => { asked = null; throw e; });
const fetched = n => bytes[n] ||= get(`${n}.mp3`).then(r => r.arrayBuffer()).catch(e => { delete bytes[n]; throw e; });
const load = n => sounds[n] ||= fetched(n).then(b => ctx.decodeAudioData(b)).then(b => { delete bytes[n]; return b; }).catch(e => { delete sounds[n]; delete bytes[n]; throw e; });
export const ahead = n => { if (!sounds[n]) fetched(n).catch(() => {}); };     // fetch a file before it is asked for

// id: a station, or nothing for the whole piece. Resolves to { t, beats, parts } once it sounds: t() is the beat being heard, beats the length after which it starts again. Null if it was stopped meanwhile.
export async function play(id) {
  stop(); const c = unlock(), mine = ++turn; if (!c) return null; wait = true;
  try {
    const [d, b] = await Promise.all([learn(), load(id ? `solo-${id}` : 'canon')]); if (mine !== turn) return null;
    const spb = 60 / d.bpm, beats = id ? d.solo : d.beats + d.rest, len = beats * spb, t0 = c.currentTime + .06, g = c.createGain(), live = []; let k = 0; g.connect(bus);
    const more = () => { while (t0 + k * len < c.currentTime + 4) { const s = c.createBufferSource(); s.buffer = b; s.connect(g); s.start(Math.max(c.currentTime, t0 + k * len)); live.push(s); if (live.length > 3) live.shift(); k++; } };   // the last notes of one round ring on into the next
    more(); now = { g, live, timer: setInterval(more, 700) }; wait = false;
    return { beats, parts: id ? { [id]: d.alone[id] } : d.parts, tune: id ? null : d.tune, t() { const x = (c.currentTime - Math.min(.3, c.outputLatency || 0) - t0 - d.lead) / spb; return x < 0 ? null : x; } };
  } catch (e) { if (mine === turn) wait = false; throw e; }
}
export function stop() {
  turn++; wait = false; if (!now) return; const { g, live, timer } = now, t = ctx.currentTime; now = null; clearInterval(timer);
  g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + .22); for (const s of live) try { s.stop(t + .25); } catch (e) {}
}
export const isPlaying = () => !!now, isLoading = () => wait;
export async function note(id, m) {                               // one note of one station, from the nearest recorded pitch
  const c = unlock(), asked = performance.now(); if (!c) return; let d, b; try { [d, b] = await Promise.all([learn(), load('notes')]); } catch (e) { return; } if (performance.now() - asked > 700 || now) return;
  const [p, at, len] = d.singles[id].reduce((x, y) => Math.abs(y[0] - m) < Math.abs(x[0] - m) ? y : x), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = id === 'drums' || id === 'gong' ? 1 : 2 ** ((m - p) / 12); g.gain.value = .9; s.connect(g).connect(bus); s.start(0, at, len);
}

// the tuning forks on the tool shelf and the needle on a record
function buffer(key, secs, f) { if (cache[key]) return cache[key]; const sr = ctx.sampleRate, n = Math.floor(sr * secs), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); f(d, sr, n); let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= (p ? .9 / p : 1) * Math.min(1, (n - i) / (sr * .03)); return cache[key] = b; }
export function fork() { if (!unlock()) return; const t = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.0005, t + 1.8); const o = ctx.createOscillator(); o.frequency.value = 440; o.connect(g); g.connect(fx); g.connect(wet); o.start(t); o.stop(t + 1.9); }
export function needle() { if (!unlock()) return; const b = buffer('needle', .9, (d, sr) => { for (let i = 0; i < d.length; i++) { const s = i / sr; d[i] = (Math.random() * 2 - 1) * .05 * Math.exp(-s * 2) + (Math.random() > .9994 ? (Math.random() - .5) * 1.4 : 0) + Math.sin(2 * Math.PI * 90 * s) * Math.exp(-s * 40); } }), s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = .22; s.buffer = b; s.connect(g).connect(fx); s.start(); }
