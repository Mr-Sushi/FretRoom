// What moves when an instrument sounds.
// Every movable part of the model has a rest frame: an origin and three axes in stage space (x right, y upstage, z up).
// A pose is a small movement written in that frame, strings also bend between their two ends, and the poses travel to
// the graphics card as one small table with a row for each part. The code below plays each instrument from its own melody.
import * as THREE from 'three';

export const COLS = 6, ROWS = 512, SPB = 60 / 84, LOOP = 16;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), rad = d => d * Math.PI / 180, { sin, cos, exp, max, min, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, fade = (age, half) => age < 0 ? 0 : exp(-age / half);
const hold = (e, on = .045, off = .14) => e.age < 0 ? 0 : e.age < e.len ? clamp(e.age / on) : clamp(1 - (e.age - e.len) / off);      // 1 while a note lasts
const latest = E => E.reduce((p, e) => e.age >= 0 && (!p || e.age < p.age) ? e : p, null), coming = E => E.reduce((p, e) => e.in < Infinity && (!p || e.in < p.in) ? e : p, null);
const under = (open, m) => { let i = 0; while (i < open.length - 1 && open[i + 1] <= m) i++; return i; };

// The player nobody sees is made of light: fingertips, a plectrum, strings that shine while they vibrate, and little notes that rise when something sounds.
const SPOTS = 96, CELLS = 6, [SPOT, RING, NOTE, PAIR, PICK, BEAM] = [0, 1, 2, 3, 4, 5], GLYPHS = () => {
  const c = document.createElement('canvas'); c.width = 128 * CELLS; c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 62);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,255,255,.55)'); r.addColorStop(.55, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(192, 64, 56, 0, 7); g.stroke(); g.globalAlpha = .35; g.lineWidth = 12; g.stroke(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  const head = (x, y) => { g.save(); g.translate(x, y); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, 17, 12, 0, 0, 7); g.fill(); g.restore(); };
  head(304, 98); g.lineWidth = 6.5; g.beginPath(); g.moveTo(319, 94); g.lineTo(319, 20); g.stroke(); g.beginPath(); g.moveTo(319, 20); g.bezierCurveTo(324, 42, 348, 44, 342, 74); g.bezierCurveTo(338, 54, 326, 52, 319, 48); g.fill();
  head(416, 102); head(470, 92); g.lineWidth = 6; g.beginPath(); g.moveTo(431, 98); g.lineTo(431, 34); g.moveTo(485, 88); g.lineTo(485, 24); g.stroke(); g.beginPath(); g.moveTo(428, 32); g.lineTo(488, 20); g.lineTo(488, 36); g.lineTo(428, 48); g.fill();
  g.beginPath(); g.moveTo(536, 30); g.quadraticCurveTo(576, 6, 616, 30); g.quadraticCurveTo(622, 72, 576, 120); g.quadraticCurveTo(530, 72, 536, 30); g.globalAlpha = .55; g.fill(); g.globalAlpha = 1; g.lineWidth = 7; g.stroke();
  const m = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = Math.abs(y - 63.5) / 63.5, u = Math.sin(Math.PI * (x + .5) / 128), o = (y * 128 + x) * 4; m.data[o] = m.data[o + 1] = m.data[o + 2] = 255; m.data[o + 3] = 255 * Math.sqrt(u) * Math.min(1, Math.exp(-((v / .12) ** 2)) + .38 * Math.exp(-((v / .4) ** 2)) * (1 - v)); } g.putImageData(m, 640, 0);
  const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
};

export function createMotion(rig, { still = false } = {}) {
  const data = new Float32Array(COLS * ROWS * 4), table = new THREE.DataTexture(data, COLS, ROWS, THREE.RGBAFormat, THREE.FloatType); table.minFilter = table.magFilter = THREE.NearestFilter;
  const row = {}, F = {}, Fi = {}, up = {}, ends = {}, O = {}, crew = {};                    // by name of the part: its row, rest frame and inverse, what it hangs from, the ends of a string, its origin; the parts of each instrument
  const OWNER = { tanggu: 'gong' }, names = [...new Set([...rig.parts, ...Object.keys(rig.frames)])].sort((a, b) => a.split('.').length - b.split('.').length);
  const write = (r, m, glow, bx = 0, by = 0, bz = 0) => { const o = r * COLS * 4, e = m.elements; data[o] = bx; data[o + 1] = by; data[o + 2] = bz; data[o + 3] = glow; for (let k = 0; k < 3; k++) { const q = o + 4 * (k + 1); data[q] = e[k]; data[q + 1] = e[k + 4]; data[q + 2] = e[k + 8]; data[q + 3] = e[k + 12]; } };
  const ONE = M4(); for (let r = 0; r < ROWS; r++) write(r, ONE, 0); rig.parts.forEach((n, i) => { row[n] = i + 1; }); table.needsUpdate = true;
  for (const n in rig.frames) { const v = rig.frames[n], ax = [3, 6, 9].map(i => V(v[i], v[i + 1], v[i + 2]).normalize()); O[n] = V(v[0], v[1], v[2]); F[n] = M4().makeBasis(...ax).setPosition(O[n]); Fi[n] = F[n].clone().invert(); }
  for (const n in rig.lines) { const v = rig.lines[n], a = V(v[0], v[1], v[2]), b = V(v[3], v[4], v[5]), d = b.clone().sub(a), o = row[n] * COLS * 4 + 16; ends[n] = [a, b]; data.set([a.x, a.y, a.z, 1 / d.lengthSq(), d.x, d.y, d.z, 1], o); }
  for (const n of names) { const p = n.split('.').slice(0, -1).join('.'); if (F[p]) up[n] = p; const s = n.split('.')[0]; (crew[OWNER[s] || s] ||= []).push(n); }
  const axis = (n, k) => V().setFromMatrixColumn(F[n], k);

  // ---- the vocabulary of a pose
  let act = {}, glow = {}, bow = {}, W = {};
  const then = (n, m) => { act[n] = act[n] ? act[n].multiply(m) : m; }, local = (n, m) => then(n, F[n].clone().multiply(m).multiply(Fi[n]));
  const turn = (n, k, deg) => { if (still || !F[n]) return; const a = rad(deg); local(n, k === 'x' ? M4().makeRotationX(a) : k === 'y' ? M4().makeRotationY(a) : M4().makeRotationZ(a)); };
  const shift = (n, x, y, z) => { if (!still && F[n]) local(n, M4().makeTranslation(x, y, z)); };
  const lit = (n, g) => { if (row[n]) glow[n] = max(glow[n] || 0, g); };
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), s0 = V(1, 1, 1);
  const take = (n, G, w, arc = .12) => { if (still || w < .001) return; const k = smooth(w), p = O[n].clone().lerp(V().setFromMatrixPosition(G), k); p.z += arc * sin(PI * k); q0.setFromRotationMatrix(F[n]); q1.setFromRotationMatrix(G); act[n] = M4().compose(p, q0.clone().slerp(q1, k), s0).multiply(Fi[n]); };   // carry a part from where it rests to a new frame
  const frame = (o, x, y, z) => M4().makeBasis(x, y, z).setPosition(o), along = (tip, y, hint = V(0, 0, 1)) => { const x = V().crossVectors(y, hint).normalize(); return frame(tip, x, y, V().crossVectors(x, y)); };
  const ring = (n, a, amp, part = 1, dir = V(0, 0, 1), hum = 1, wide = .05) => { if (!row[n] || a < .004) return; lit(n, a); if (!still) bow[n] = [dir, amp * a * hum, part]; beam(spot(n, 0), spot(n, part), wide, .9 * a); };   // a string sounds over part of its length
  const spot = (n, part) => { const p = ends[n][0].clone().lerp(ends[n][1], part); return act[up[n]] ? p.applyMatrix4(act[up[n]]) : p; };

  // ---- sprites
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), A = { aP: [new Float32Array(SPOTS * 4), 4], aQ: [new Float32Array(SPOTS * 3), 3], aC: [new Float32Array(SPOTS * 4), 4], aK: [new Float32Array(SPOTS * 2), 2] };
  for (const k in A) { const q = new THREE.InstancedBufferAttribute(...A[k]); q.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, q); } geo.instanceCount = 0;
  const sprites = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: GLYPHS() } },
    vertexShader: `attribute vec4 aP, aC; attribute vec3 aQ; attribute vec2 aK; varying vec2 vU; varying vec4 vC; varying float vS;
      void main() { vC = aC; vS = aK.x > 1.5 && aK.x < 4.5 ? 1. : 0.; vU = vec2( ( clamp( uv.x, .01, .99 ) + aK.x ) / ${CELLS}., uv.y ); vec4 p = viewMatrix * vec4( aP.x, aP.z, -aP.y, 1. );
        if ( aK.x > ${BEAM - .5} ) { vec4 q = viewMatrix * vec4( aQ.x, aQ.z, -aQ.y, 1. ); vec2 d = normalize( q.xy / q.z - p.xy / p.z + 1e-5 ) * ( -1. ); p = mix( p, q, uv.x ); p.xyz *= 1. - .03 / max( length( p.xyz ), .5 ); p.xy += vec2( -d.y, d.x ) * position.y * aP.w; }
        else { float c = cos( aK.y ), s = sin( aK.y ); p.xyz *= 1. - .05 / max( length( p.xyz ), .5 ); p.xy += mat2( c, s, -s, c ) * position.xy * aP.w; }
        gl_Position = projectionMatrix * p; }`,
    fragmentShader: 'uniform sampler2D map; varying vec2 vU; varying vec4 vC; varying float vS; void main() { float a = vC.a * texture2D( map, vU ).a; gl_FragColor = vec4( vC.rgb * a, a * vS ); }'   /* light adds up, notes and the plectrum cover what is behind them */ })); sprites.frustumCulled = false; sprites.renderOrder = 7;
  const free = []; let dots = [];                                // free: what has been let go; dots: what is set anew in every frame
  const GOLD = [1, .74, .32], WARM = [1, .8, .45], CORAL = [1, .5, .32], emit = (p, kind, c = GOLD, o = {}) => { if (free.length > SPOTS - 44) free.shift(); free.push({ p: p.clone(), kind, c, age: 0, life: 1.5, size: .17, grow: 0, v: V((Math.random() - .5) * .16, -.05, .34), spin: (Math.random() - .5) * .5, ...o }); };
  const dot = (p, size, a, c = WARM, kind = SPOT, rot = 0) => { if (a > .01) dots.push([p, size, kind, rot, c, a]); }, beam = (p, q, size, a, c = WARM) => { if (a > .01) dots.push([p, size, BEAM, 0, c, a, q]); };
  function paint(dt) {
    let n = 0; const put = (p, size, kind, rot, c, a, q) => { if (n >= SPOTS) return; A.aP[0].set([p.x, p.y, p.z, size], n * 4); if (q) A.aQ[0].set([q.x, q.y, q.z], n * 3); A.aC[0].set([c[0], c[1], c[2], a], n * 4); A.aK[0].set([kind, rot], n * 2); n++; };
    for (const d of dots) put(...d);
    for (let i = free.length - 1; i >= 0; i--) { const s = free[i]; s.age += dt; if (s.age > s.life) { free.splice(i, 1); continue; } s.p.addScaledVector(s.v, still ? 0 : dt); const k = s.age / s.life; put(s.p, s.size + s.grow * smooth(k), s.kind, s.spin + .25 * sin(s.age * 3 + s.spin * 9), s.c, (s.kind === RING ? .55 : .95) * clamp(s.age / .08) * (1 - k) ** (s.kind === RING ? 1.2 : .8)); }
    geo.instanceCount = n; for (const k in A) geo.attributes[k].needsUpdate = true; return n > 0;
  }

  // ---- hands that are not there: a stick, a bow, a mallet
  const swing = (E, top, rise, drop) => { const a = latest(E), b = coming(E), up_ = a ? 1 - exp(-a.age / rise) : 1, down = b ? clamp(b.in / drop) ** 1.6 : 1; return [a || b, b || a, top * min(up_, down), a && b ? smooth(a.age / max(.001, a.age + b.in)) : 0]; };
  function strike(stick, E, at, hand, c, top = .17) {           // at(e): where the tip lands for a note; hand: where the stick is held, seen from there
    if (!E.length) return; const [a, b, h, k] = swing(E, top, .075, .17), p = at(a).lerp(at(b), k), grip = p.clone().add(hand); p.z += h; grip.z += h * .35; const d = grip.sub(p).normalize(); take(stick, along(p, d), c.w, .1); beam(p.clone().addScaledVector(d, -.03), p.clone().addScaledVector(d, .4), .055, .6 * c.w);
  }
  function bowing(bowN, body, bw, strings, open, E, c, st, L, drop = 0) {  // the bow crosses the string that carries the note and turns round at every new note
    const e = latest(E) || coming(E); if (!e) return; const i = under(open, e.m - drop), s = strings + i, x = axis(bw, 0), y = axis(bw, 1), z = axis(bw, 2), a = rad([24, 9, -9, -24][i] ?? 0), f = e.age < 0 ? 0 : .5 - .5 * cos(PI * clamp(e.age / max(.3, e.len))), goal = mix(.13, L, e.i % 2 ? 1 - f : f);
    st.u = st.u == null ? goal : mix(st.u, goal, 1 - exp(-c.dt / .05)); st.a = st.a == null ? a : mix(st.a, a, 1 - exp(-c.dt / .07)); const d = x.clone().multiplyScalar(cos(st.a)).addScaledVector(z, sin(st.a)), out = z.clone().multiplyScalar(cos(st.a)).addScaledVector(x, -sin(st.a));
    const at = ends[s][0].clone().lerp(ends[s][1], .07); st.p = st.p ? st.p.lerp(at, 1 - exp(-c.dt / .07)) : at; const G = frame(st.p.clone().addScaledVector(d, -st.u).addScaledVector(out, .0035), y.clone().negate(), d, out); if (act[body]) G.premultiply(act[body]);
    take(bowN, G, c.w, .1); const on = hold(e, .08, .25); ring(s, .85 * on, .004, .93, x, sin(c.s * 140)); return on;
  }

  function plucking(E, at, x, reach) {                          // at(e): a point on the string of that note, x: the way across the strings
    const a = latest(E), b = coming(E), off = e => at(e).addScaledVector(x, (e.i % 2 ? 1 : -1) * reach * (e === a ? clamp(e.age / .09) : -1)); if (!a && !b) return null;
    if (a && (!b || b.in > 3)) return off(a); const to = at(b).addScaledVector(x, (b.i % 2 ? -1 : 1) * reach * smooth(b.in / .11)); return a ? off(a).lerp(to, smooth((a.age - .09) / max(.02, a.age + b.in - .2))) : to;
  }

  // ---- the instruments. E: the notes of the melody with their age, their length and the time until they sound again
  const GZ = [38, 40, 42, 45, 47, 50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86], FING = ['', '12', '1', '2', '', '1', '2', '', '23', '12', '1', '2'], disc = V(3.42, 2.55, 1.37);
  const PLAY = {
    guitar(E, c) {                                              // the acoustic has the first half of the tune, the electric answers
      const open = [40, 45, 50, 55, 59, 64];
      for (const g of ['ac', 'el']) {
        const n = 'guitar.' + g, x = axis(n, 0), out = axis(n, 1).multiplyScalar(-.018), mine = E.filter(e => c.once ? g === 'ac' : (e.start >= 8) === (g === 'el')), hit = max(0, ...mine.map(e => fade(e.age, .2))); if (!mine.length) continue;
        turn(n, 'y', 2.6 * sin(c.t * PI / 2 + (g === 'el' ? 1.4 : 0)) * c.w); turn(n, 'x', -2.6 * hit * c.w);
        for (const e of mine) { if (e.age < 0) continue; const i = under(open, e.m), fret = e.m - open[i], part = 2 ** (-fret / 12), s = `${n}.s${i}`; ring(s, fade(e.age, .8), .006, part, x, sin(c.s * 120 + i)); if (fret) dot(spot(s, part + .012).add(out), .1, hold(e, .03, .3)); if (g === 'el') lit('guitar.am.g', .13 * fade(e.age, .3)); }
        const P = plucking(mine, e => spot(`${n}.s${under(open, e.m)}`, .15).add(out), x, .012); if (P) dot(P, .1, .9 * c.w, CORAL, PICK, .9);
      }
      lit('guitar.am.lamp', c.w);
    },
    piano(E, c) {
      for (const e of E) { const d = hold(e), k = 'piano.k' + e.m; if (d && F[k]) { turn(k, 'x', 6.5 * d); lit(k, .3 * d); dot(O[k].clone().addScaledVector(axis(k, 1), -.11).add(V(0, 0, .02)), .11, .9 * d); } const i = Math.round((e.m - 24) / 87 * 43); for (const j of [-1, 0, 1]) ring('piano.s' + (i + j), (j ? .5 : 1) * fade(e.age, 1), .007, 1, undefined, sin(c.s * 130 + j), .08); }
      const e = latest(E); if (e) turn('piano.ped', 'x', -10 * c.w * clamp(e.age / .12));
    },
    strings(E, c, st) {                                         // the violin has the tune, the cello goes along an octave lower
      turn('strings.vn', 'y', 2 * sin(c.t * PI / 4) * c.w); turn('strings.vc', 'y', -1 * sin(c.t * PI / 4) * c.w);
      bowing('strings.bv', 'strings.vn', 'strings.vn.bw', 'strings.vn.s', [55, 62, 69, 76], E, c, st.v ||= {}, .56);
      bowing('strings.bc', 'strings.vc', 'strings.vc.bw', 'strings.vc.s', [36, 43, 50, 57], E, c, st.c ||= {}, .52, 12);
    },
    winds(E, c) {                                               // saxophone first, then the trumpet, which rises from its table
      const sx = E.filter(e => c.once || e.start < 8), tp = E.filter(e => !c.once && e.start >= 8), a = max(0, ...sx.map(e => hold(e, .15, .4))), b = max(0, ...tp.map(e => hold(e, .15, .4)));
      turn('winds.sx', 'x', -4 * a * c.w); turn('winds.sx', 'y', 2.5 * sin(c.t * PI / 2) * c.w);
      for (const e of sx) { const d = hold(e, .04, .06); if (d) for (let j = 0; j < 9; j++) if ((e.m * 7 + j * 5) % 9 < 5) { shift('winds.sx.p' + j, 0, 0, -.007 * d); dot((act['winds.sx'] ? O['winds.sx.p' + j].clone().applyMatrix4(act['winds.sx']) : O['winds.sx.p' + j].clone()).addScaledVector(axis('winds.sx.p' + j, 2), .015), .07, .8 * d); } }
      const o = O['winds.tp'].clone().add(V(-.05, -.12, .13 + .012 * sin(c.t * PI / 2) + .03 * b)), x = V(-.86, -.46, .06 + .2 * b).normalize(), y = V().crossVectors(V(0, 0, 1), x).normalize(); take('winds.tp', frame(o, x, y, V().crossVectors(x, y)), c.once ? 0 : c.w, .05);
      for (const e of tp) { const d = hold(e, .04, .06); if (d) for (const v of FING[e.m % 12]) shift('winds.tp.v' + (v - 1), 0, 0, -.014 * d); }
    },
    drums(E, c) {
      const lo = E.filter(e => e.m < 60), hi = E.filter(e => e.m >= 60), head = e => e.m < 60 ? 'drums.sn' : e.start > 8 && e.start < 13 ? 'drums.t1' : 'drums.t0', at = (dx, dy) => e => O[head(e)].clone().add(V(dx, dy, .008));
      strike('drums.st0', lo, at(-.03, -.04), V(-.13, .36, .15), c); strike('drums.st1', hi.length ? hi : lo, at(.03, .0), V(.12, .37, .16), c);
      for (const e of E) { const n = head(e), k = fade(e.age, .1); if (k > .01) { lit(n, .55 * k); shift(n, 0, 0, -.006 * k * c.w); dot(O[n].clone().add(V(0, 0, .02)), .42, .5 * k); } }
    },
    voice(E, c) { const on = max(0, ...E.map(e => hold(e, .1, .3))); turn('voice.hd', 'x', (4 * sin(c.t * PI / 4) - 3 * on) * c.w); turn('voice.hd', 'z', 9 * sin(c.t * PI / 8) * c.w); lit('voice.hd', .1 * on); lit('voice.mon', .1 * on * (.8 + .2 * sin(c.s * 30))); dot(O['voice.hd'].clone().add(V(0, -.06, .13)), .5, .35 * on); },
    guzheng(E, c, st) {
      const near = m => GZ.reduce((p, q, j) => Math.abs(q - m) < Math.abs(GZ[p] - m) ? j : p, 0);
      for (const e of E) { if (e.age < 0) continue; const i = near(e.m), s = 'guzheng.s' + i; ring(s, fade(e.age, 1.1), .008, 1, undefined, sin(c.s * 110 + i)); dot(spot(s, .45), .09, .8 * hold(e, .05, .3)); }
      const P = plucking(E, e => spot('guzheng.s' + near(e.m), .84).add(V(0, 0, .012)), V(0, -1, 0), .012); if (P) { dot(P, .1, .95 * c.w, CORAL); dot(P.clone().add(V(-.035, -.03, .008)), .08, .6 * c.w, CORAL); }
      const long = E.filter(e => e.len > 1.2); if (!long.length || c.once) return; turn('guzheng.eh', 'y', 1.5 * sin(c.t * PI / 4) * c.w);             // the erhu joins on the long notes
      const e = latest(long) || coming(long), x = axis('guzheng.eh.bw', 0), y = axis('guzheng.eh.bw', 1), z = axis('guzheng.eh.bw', 2), f = e.age < 0 ? 0 : .5 - .5 * cos(PI * clamp(e.age / e.len)), goal = mix(.12, .5, long.indexOf(e) % 2 ? 1 - f : f); st.u = mix(st.u ?? goal, goal, 1 - exp(-c.dt / .05));
      const G = frame(O['guzheng.eh.bw'].clone().addScaledVector(x, -st.u).addScaledVector(y, -.004), z.clone().negate(), x, y.clone().negate()); if (act['guzheng.eh']) G.premultiply(act['guzheng.eh']); take('guzheng.eb', G, c.w, .03); const on = hold(e, .1, .3); for (const s of ['guzheng.eh.s0', 'guzheng.eh.s1']) ring(s, .7 * on, .003, 1, x, sin(c.s * 140));
    },
    synth(E, c) {
      for (const e of E) { const d = hold(e, .03, .1), k = 'synth.k' + e.m; if (d && F[k]) { turn(k, 'x', 6 * d); lit(k, .3 * d); dot(O[k].clone().addScaledVector(axis(k, 1), -.1).add(V(0, 0, .02)), .1, .9 * d); } const r = (e.m * 3) % 8; lit(`synth.g${e.i % 8}${r}`, 1.1 * fade(e.age, .25)); lit(`synth.g${(e.i + 1) % 8}${(r + 3) % 8}`, .6 * fade(e.age, .2)); }
      if (!c.once) { const col = Math.floor(c.t * 2) % 8; for (let j = 0; j < 8; j++) lit(`synth.g${col}${j}`, .16); } lit('synth.scr', .45 * c.w);
    },
    cabinet(E, c) {                                             // each pitch has its own drawer, the metronome keeps the beat
      const P = [...new Set(E.map(e => e.m))].sort((a, b) => a - b); for (const e of E) { const d = e.age < 0 ? 0 : smooth(e.age / .09) * (1 - smooth((e.age - e.len) / .35)), n = 'cabinet.d' + (c.once ? e.m % 9 : 1 + P.indexOf(e.m) % 8); if (d > .002) { shift(n, 0, -.11 * d, 0); lit(n, .03 * d); } }
      turn('cabinet.rod', 'y', c.w * (25 * sin(c.t * PI) - 17)); const e = latest(E); if (e) turn('cabinet.sh', 'x', 2.5 * fade(e.age, .25));
    },
    podium(E, c, st) {                                          // the baton beats four, and the page turns at the end of every round
      const P = [[0, 0], [-.24, .07], [.27, .09], [.02, .36]], b = ((c.t % 4) + 4) % 4, i = Math.floor(b), f = b - i, p = P[i], q = P[(i + 1) % 4], k = f < .5 ? 2 * f * f : 1 - (2 - 2 * f) ** 2 / 2, x = mix(p[0], q[0], smooth(f)), z = mix(p[1], q[1], k) + .1 * sin(PI * f) * (i === 3 ? .2 : 1);
      const grip = V(.17 + .55 * x, -2.36, 1.06 + .36 * z), d = V(-.34 + 1.5 * x, 1, .22 + 1.1 * z).normalize(); take('podium.bt', along(grip, d), c.w, .1); beam(grip, grip.clone().addScaledVector(d, .37), .05, .5 * c.w);
      const tip = grip.clone().addScaledVector(d, .36); if (!still && c.w > .9) { st.tail = [tip, ...(st.tail || [])].slice(0, 12); st.tail.forEach((t, j) => dot(t, .085 * (1 - j / 14), .5 * (1 - j / 12) ** 2)); }
      if (!c.once) { const l = ((c.t % LOOP) + LOOP) % LOOP; turn('podium.pg', 'z', -180 * smooth((l - 14.6) / 1.3)); }
    },
    gong(E, c) {
      const big = E.filter(e => e.m < 45), small = E.filter(e => e.m >= 45), x = axis('gong.dc', 0), y = axis('gong.dc', 1), g = latest(big);
      if (g) { turn('gong.dc', 'x', 5 * fade(g.age, 2.4) * sin(2 * PI * g.age / 1.5) * c.w); lit('gong.dc', .08 * fade(g.age, .9)); dot(disc.clone().addScaledVector(y, -.08), 1.3, .2 * fade(g.age, .5)); }
      if (big.length) { const [, , h] = swing(big, .42, .5, .55), p = disc.clone().addScaledVector(y, -.085 - h).addScaledVector(x, .25 * h), d = x.clone().multiplyScalar(.74).addScaledVector(y, -.42).add(V(0, 0, .5)).normalize(); const yy = V().crossVectors(d, x).normalize(); take('gong.ml', frame(p.clone().addScaledVector(d, .44), V().crossVectors(yy, d), yy, d), c.w, 0); }
      const at = dx => () => O['tanggu.hd'].clone().add(V(dx, -.03, .012)); strike('tanggu.st0', small.filter(e => e.i % 2), at(-.07), V(-.17, .32, .15), c, .2); strike('tanggu.st1', small.filter(e => !(e.i % 2)), at(.07), V(.17, .32, .15), c, .2);
      for (const e of small) { const k = fade(e.age, .1); if (k > .01) { lit('tanggu.hd', .5 * k); dot(O['tanggu.hd'].clone().add(V(0, 0, .03)), .5, .45 * k); } }
    },
    marimba(E, c, st) {                                         // four carriages share the bars, and the head follows the last note
      const arm = [[], [], [], []], X = [0, 1, 2, 3].map(i => O['marimba.c' + i]), ax = axis('marimba.hd', 0), pos = p => p.clone().sub(O['marimba.hd']).dot(ax); let was = -1;
      for (const e of E) { const b = O['marimba.b' + e.m]; if (!b) continue; const order = [0, 1, 2, 3].sort((p, q) => Math.abs(pos(X[p]) - pos(b)) - Math.abs(pos(X[q]) - pos(b))), i = order[0] === was ? order[1] : order[0]; was = i; arm[i].push(e); const k = fade(e.age, .3); if (k > .01) { lit('marimba.b' + e.m, .75 * k); shift('marimba.b' + e.m, 0, 0, -.005 * fade(e.age, .06)); } }
      arm.forEach((A, i) => { if (!A.length) return; const n = 'marimba.c' + i, [a, b, h, k] = swing(A, 15, .09, .16), to = e => O['marimba.b' + e.m].clone().applyMatrix4(Fi[n]).sub(O[n + '.a.tip'].clone().applyMatrix4(Fi[n])), d = to(a).lerp(to(b), smooth((k - .15) / .6)); shift(n, d.x * c.w, 0, 0); shift(n + '.a', 0, d.y * c.w, 0); turn(n + '.a', 'x', (9 - h) * c.w); });
      const e = latest(E); if (e && O['marimba.b' + e.m]) { const g = clamp(pos(O['marimba.b' + e.m]) * 38, -42, 42); st.g = mix(st.g || 0, g, 1 - exp(-c.dt / .14)); turn('marimba.hd', 'z', st.g * c.w); turn('marimba.hd', 'x', (5 + 3.5 * cos(c.t * 2 * PI)) * c.w); } lit('marimba.hd.eye', (.35 + .5 * (e ? fade(e.age, .2) : 0)) * c.w);
    }
  };
  // where a note leaves the instrument, and the instruments that send out a ring as well
  const FROM = { guitar: (e, c) => O['guitar.' + (!c.once && e.start >= 8 ? 'el' : 'ac')].clone().add(V(0, -.12, .32)), piano: e => spot('piano.s' + clamp(Math.round((e.m - 24) / 87 * 43), 0, 43), .25), strings: () => O['strings.vn.bw'].clone(), winds: (e, c) => c.once || e.start < 8 ? O['winds.sx.bell'].clone() : O['winds.tp'].clone().add(V(-.33, -.27, .17)), drums: e => O[e.m < 60 ? 'drums.sn' : 'drums.t0'].clone(), voice: () => O['voice.hd'].clone().add(V(0, -.08, .13)),
    guzheng: e => V(-1.75, -.9, .82), synth: e => O['synth.k' + e.m].clone(), cabinet: () => O['cabinet.sh'].clone().add(V(0, -.1, .25)), podium: () => V(.05, -2.1, 1.35), gong: e => e.m < 45 ? disc.clone().add(V(-.03, -.12, 0)) : O['tanggu.hd'].clone(), marimba: e => (O['marimba.b' + e.m] || O['marimba.hd']).clone() };
  const RINGS = { voice: [.15, .9], winds: [.12, .6], gong: [.5, 1.2] };

  // ---- the clock
  const part = {}; let last = 0, spin = 0; for (const id in PLAY) part[id] = { w: 0, st: {}, done: {}, once: null, T: 0, from: 0, until: Infinity, list: [] };
  const notes = (list, T, from, until) => list.map((n, i) => {  // beats: now, when this instrument came in, when it was stopped
    const [m, start, len] = n.m, on = start + LOOP * Math.floor((min(T, until - 1e-4) - start) / LOOP), heard = on >= from; let next = on + LOOP; while (next < from) next += LOOP;
    return { m, start, len: len * SPB * .96, i, c: n.c, on, age: heard ? (T - on) * SPB : -1, in: (next - min(T, until)) * SPB };
  });
  // clock: { t: beats since the music began or null, who: id -> beat at which it joins, tunes: id -> [{ m: [pitch, beat, length], c: colour }] }
  function update(now, clock) {
    const dt = clamp((now - last) / 1000, .001, .1); last = now; dots = []; let busy = false, changed = false; const level = {};
    for (const id in PLAY) {
      const p = part[id], start = clock.who[id], joined = clock.t != null && start != null && clock.t >= start && !!clock.tunes[id]?.length, once = !joined && p.once && now - p.once.at < 1300 ? p.once : null, on = joined || !!once;
      if (joined) { if (!p.on || p.solo) { p.done = {}; p.st = {}; } p.T = clock.t; p.from = start; p.until = Infinity; p.list = clock.tunes[id]; p.solo = false; p.once = null; }
      else if (once) { if (once !== p.was) { p.was = once; p.done = {}; p.st = {}; } p.T = (now - once.at) / 1000 / SPB; p.from = 0; p.until = 1; p.list = [{ m: [once.m, 0, 1.2], c: once.c }]; p.solo = true; }
      else { if (p.on && !p.solo) p.until = p.T; p.T += dt / SPB; }
      p.on = on; p.w = on ? min(1, p.w + dt / (once ? .2 : .5)) : max(0, p.w - dt / .6);
      if (!p.w) { if (p.live) { for (const n of crew[id]) if (row[n]) write(row[n], ONE, 0); p.live = false; p.st = {}; changed = true; } continue; }
      act = {}; glow = {}; bow = {}; W = {}; const E = notes(p.list, p.T, p.from, p.until), c = { t: p.T, w: p.w, dt, s: now / 1000, once: p.solo }; if (E.length) PLAY[id](E, c, p.st);
      let hit = 0; for (const e of E) if (e.age >= 0) { hit = max(hit, fade(e.age, .3)); if (on && e.age < .2 && p.done[e.i] !== e.on) { p.done[e.i] = e.on; const from = FROM[id](e, c); emit(from, 2 + (e.i % 3 === 1), e.c); if (RINGS[id]) emit(from, 1, e.c, { size: RINGS[id][0], grow: RINGS[id][1], v: V(), spin: 0, life: .9 }); } }
      level[id] = hit * p.w; p.live = busy = changed = true;
      for (const n of crew[id]) { const m = act[n], q = up[n] && W[up[n]]; W[n] = m ? (q ? q.clone().multiply(m) : m) : q || null; if (!row[n]) continue; const b = bow[n]; write(row[n], W[n] || ONE, glow[n] || 0, ...(b ? [b[0].x * b[1], b[0].y * b[1], b[0].z * b[1]] : [0, 0, 0])); if (b) data[row[n] * COLS * 4 + 23] = b[2]; }
    }
    if (clock.t != null && row['gramophone.rec'] && !still) { spin -= dt * 3.4; const n = 'gramophone.rec'; write(row[n], F[n].clone().multiply(M4().makeRotationZ(spin)).multiply(Fi[n]), 0); changed = true; }
    const sprite = paint(dt); if (changed) table.needsUpdate = true; return { moving: busy || sprite, level };
  }
  return { table, sprites, update, strike(id, m, c) { if (part[id]) part[id].once = { m, c: c || GOLD, at: performance.now() }; }, has: n => !!row[n], row, F };
}
