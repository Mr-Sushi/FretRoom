// The stage: loads the baked model, draws the staves, flies the camera, and answers "what is under the pointer".
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createMotion, LOOP } from './motion.js?v=8b5d83f0';

const B = (x, y, z) => new THREE.Vector3(x, z, -y);            // stage plan (x right, y upstage, z up) -> three.js
const rad = d => d * Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;

// where each instrument's staff floats: centre, width, turn, wave
const STAVES = {
  guitar: [-2.96, .2, 1.80, 1.2, 14, .05], piano: [-2.75, 2.35, 2.74, 1.95, 9, .07], strings: [-1.98, .9, 2.10, 1.25, 10, -.05], winds: [-1.12, 1.25, 1.52, 1.0, 5, .03],
  drums: [-.38, 2.9, 2.20, 1.4, 0, -.06], voice: [.02, -.1, 1.86, 1.0, 2, .04], guzheng: [-2.02, -1.0, 1.24, 1.7, 13, .05], synth: [1.16, -.6, 1.60, 1.3, -8, -.05],
  cabinet: [2.9, -.85, 1.62, 1.15, -16, .05], podium: [0, -2.35, 1.40, 1.25, 0, .04], gong: [3.35, 2.3, 2.74, 1.7, -14, -.05], marimba: [2.12, 1.0, 2.30, 1.65, -9, .06]
};
const SP = .046;                                                // distance between two staff lines, metres
// the large staff on the curtain: how far it reaches to each side (degrees round the stage) in a wide and in a narrow window, its two radii, height, wave, distance between lines
const HALL = { wide: 36, slim: 25, rx: 6.75, ry: 5.6, z: 3.0, amp: .07, sp: .122 };
// where each instrument's name stands: a point in the room, and whether the word is above or below it
const TAG = {
  guitar: [-3.42, .5, 1.5, 1], piano: [-2.42, 3.0, 1.9, 1], strings: [-1.95, 1.3, 1.36, 1], winds: [-1.1, 1.4, 1.48, 1], drums: [-.2, 3.2, 1.84, 1], voice: [-.5, -.2, 0, -1],
  guzheng: [-2.0, -.9, .5, -1], synth: [1.14, -.4, .72, -1], cabinet: [2.76, -1.2, 0, -1], podium: [0, -2.9, .12, 1], gong: [3.3, 2.4, 2.36, 1], marimba: [1.72, 1.9, 1.98, 1]
};
// camera: target, azimuth, elevation, width and height that must stay visible
const VIEWS = {
  over: { t: B(0, .2, 1.45), az: 0, el: 9, w: 11.9, h: 6.6, pan: 4.3 }, what: { t: B(-.28, .7, 1.25), az: 0, el: 11, w: 9.5, h: 4.3, pan: 3.2 },
  why: { t: B(-4.22, -1.76, 1.13), az: 23, el: 3, w: 2.25, h: 2.3 }, how: { t: B(4.22, -1.76, 1.13), az: -23, el: 3, w: 2.25, h: 2.3 }
};
const SHELF = { musicking: [0, 1.92], bodies: [0, 1.52], fading: [0, 1.13], handover: [0, .74], machines: [0, .34], clamps: [-.42, 1.94], callipers: [.5, 1.94], chisels: [-.48, 1.55], cables: [.46, 1.55], stethoscope: [-.47, 1.22], forks: [-.44, .96], notebook: [.43, .92] };
const LOW = { voice: .62, gong: .75, winds: .45 };
const PICK = { guitar: [20, 10], piano: [-29, 23], strings: [12, 8], winds: [-6, 10], drums: [-6, 10], voice: [33, 9], guzheng: [12, 17], synth: [-12, 19], cabinet: [-20, 13], podium: [8, 16], gong: [3, 19], marimba: [-8, 15] };
export const COLOR = { L: '#7fd6b4', A: '#ff8f6e', B: '#f7c35a', T: '#94c6f5' };

const STEP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6], step = m => 7 * Math.floor(m / 12) + STEP[m % 12];

export async function createStage(canvas, { frame, works, base = '', progress = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const phone = Math.min(innerWidth, innerHeight) < 600;
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2); renderer.setPixelRatio(ratio); renderer.setClearColor(0x071214);
  // AgX with a little more contrast and colour, to match the offline render
  const T = THREE.ShaderChunk;
  T.tonemapping_pars_fragment = T.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );', 'color = agxDefaultContrastApprox( color );\n\tcolor = pow( max( color, 0.0 ), vec3( 1.2 ) ); { float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ); color = l + 1.08 * ( color - l ); }');
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.66;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(29.5, 1, .1, 60), world = new THREE.Group(); world.rotation.x = -Math.PI / 2; scene.add(world);

  // ---------------------------------------------------------------- loading
  const [info, rig] = await Promise.all(['stage.json?v=8b5d83f0', 'rig.json?v=8b5d83f0'].map(async f => (await fetch(base + f)).json())), motion = createMotion(rig, { still: STILL }); scene.add(motion.sprites);
  const load = async (url, on) => {
    const r = await fetch(base + url); if (!r.ok) throw new Error(url + ' ' + r.status);
    const total = /\.gz$/.test(url) ? +r.headers.get('content-length') || 5.9e6 : 17.8e6; if (!r.body) return r.arrayBuffer();
    const rd = r.body.getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; on(Math.min(1, n / total)); }
    const a = new Uint8Array(n); let o = 0; for (const p of parts) { a.set(p, o); o += p.length; } return a.buffer;
  };
  // the model travels as embedded glTF text; put it back into the binary container so that nothing else has to be fetched
  const toGlb = raw => {
    const j = JSON.parse(new TextDecoder().decode(raw)), s = atob(j.buffers[0].uri.split(',')[1]), n = s.length; delete j.buffers[0].uri; let t = JSON.stringify(j); while (t.length % 4) t += ' ';
    const out = new ArrayBuffer(28 + t.length + n), v = new DataView(out), u = new Uint8Array(out); [0x46546C67, 2, 28 + t.length + n, t.length, 0x4E4F534A].forEach((x, i) => v.setUint32(i * 4, x, true)); for (let i = 0; i < t.length; i++) u[20 + i] = t.charCodeAt(i);
    v.setUint32(20 + t.length, n, true); v.setUint32(24 + t.length, 0x004E4942, true); const o = 28 + t.length; for (let i = 0; i < n; i++) u[o + i] = s.charCodeAt(i); return out;
  };
  const tl = new THREE.TextureLoader(), aniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (f, srgb, tile) => new Promise((ok, no) => tl.load(base + f, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (tile) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, aniso); ok(t); }, undefined, no));
  const LAY = ['spruce', 'maple', 'rosewood', 'ply', 'floor', 'velvet', 'tolex', 'tweed', 'brushed', 'lathe', 'peg', 'snake']; const maps = {};
  const jobs = [...LAY.map(async n => { maps[n] = await tex(`t-${n}.webp`, false, true); }), (async () => { maps.score = await tex('t-score.webp', true); })(), (async () => { maps.rug = await tex('t-rug.webp', true); })(), (async () => { maps.cover = await tex('covers.webp', true); })(), (async () => { maps.light = await tex('light.webp', false); })()];
  const envJob = (async () => {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = base + 'env.png'; });
    const w = im.width, h = im.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const s = g.getImageData(0, 0, w, h).data, d = new Float32Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + (x + w / 4) % w) * 4, o = (y * w + x) * 4; for (let k = 0; k < 3; k++) d[o + k] = 42 * (s[i + k] / 255) ** 4; d[o + 3] = 1; }
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    const p = new THREE.PMREMGenerator(renderer), e = p.fromEquirectangular(t).texture; t.dispose(); p.dispose(); return e;
  })();
  const file = document.querySelector('meta[name="fretroom:model"]')?.content || 'model.json', raw = await load(file, p => progress(.9 * p)), zipped = new Uint8Array(raw, 0, 2), unzip = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const buf = file.endsWith('.json') ? toGlb(raw) : zipped[0] === 31 && zipped[1] === 139 ? await unzip(raw) : raw; const [gltf, env] = await Promise.all([new GLTFLoader().parseAsync(buf, ''), envJob, ...jobs]); progress(.95);

  // ---------------------------------------------------------------- materials: baked light + reflections
  const nPick = Object.keys(info.pid).length + 1, pidOf = {}; for (const k in info.pid) pidOf[info.pid[k]] = +k;
  const U = { uHot: { value: 0 }, uHotA: { value: 0 }, uSel: { value: 0 }, uSelA: { value: 0 }, uPull: { value: new THREE.Vector3() }, uDim: { value: new Float32Array(nPick).fill(1) }, uLm: { value: maps.light } };
  const groups = {};                                            // object name -> { glow, goal }
  const mats = {};
  function material(layer, kind) {
    const key = layer + kind; if (mats[key]) return mats[key]; const pick = kind === 'pick', floor = kind === 'floor', img = layer === 'cover' || layer === 'score' || layer === 'rug';
    let map = layer === 'none' ? null : maps[layer]; if (map && !img && !floor) { map = map.clone(); map.repeat.set(16, 16); map.needsUpdate = true; }
    const m = new THREE.MeshStandardMaterial({ map, envMap: env, roughness: floor ? (layer === 'rug' ? .97 : .36) : .5 }), moves = kind === 'rig'; m.userData.g = { value: 1 };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uGlow: m.userData.g }); if (moves) s.uniforms.uRig = { value: motion.table };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        ${layer === 'velvet' ? 'varying float vHi;' : ''} ${floor ? 'attribute vec2 uv1; varying vec2 vLm;' : 'attribute vec4 _alb; attribute vec4 _bake; varying vec4 vAlb; varying vec4 vBk;'}
        ${pick ? `attribute vec4 _pid; uniform float uHot, uHotA, uSel, uSelA, uDim[${nPick}]; uniform vec3 uPull; varying float vHot; varying float vDim;` : ''}
        ${moves ? `attribute vec2 _part; uniform highp sampler2D uRig; varying float vLit; vec4 rig( int c ) { return texelFetch( uRig, ivec2( c, int( _part.x + .5 ) ), 0 ); }` : ''}`)
        .replace('#include <beginnormal_vertex>', moves ? `#include <beginnormal_vertex>
        vec4 r0 = rig( 0 ), r1 = rig( 1 ), r2 = rig( 2 ), r3 = rig( 3 ); vLit = r0.w; objectNormal = vec3( dot( r1.xyz, objectNormal ), dot( r2.xyz, objectNormal ), dot( r3.xyz, objectNormal ) );` : '#include <beginnormal_vertex>')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${floor ? 'vLm = uv1;' : 'vAlb = _alb; vBk = _bake;'} ${layer === 'velvet' ? 'vHi = ( modelMatrix * vec4( transformed, 1. ) ).y;' : ''} ${pick ? 'int pd = int( _pid.x + .5 ); vDim = uDim[ pd ]; vHot = abs( _pid.x - uHot ) < .5 ? uHotA : 0.; if ( abs( _pid.x - uSel ) < .5 ) vHot = max( vHot, uSelA );' : ''}`)
        .replace('#include <project_vertex>', pick ? 'vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 ); mvPosition.xyz += ( viewMatrix * vec4( uPull * vHot, 0. ) ).xyz; gl_Position = projectionMatrix * mvPosition;' : moves ? `vec4 wp = modelMatrix * vec4( transformed, 1.0 ), sp = vec4( wp.x, -wp.z, wp.y, 1. );
        if ( dot( r0.xyz, r0.xyz ) > 0. ) { vec4 r4 = rig( 4 ), r5 = rig( 5 ); float q = dot( sp.xyz - r4.xyz, r5.xyz ) * r4.w; if ( q > 0. && q < r5.w ) sp.xyz += r0.xyz * sin( PI * q / r5.w ); }
        sp.xyz = vec3( dot( r1, sp ), dot( r2, sp ), dot( r3, sp ) ); vec4 mvPosition = viewMatrix * vec4( sp.x, sp.z, -sp.y, 1. ); gl_Position = projectionMatrix * mvPosition;` : '#include <project_vertex>');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uGlow; ${layer === 'velvet' ? 'varying float vHi;' : ''} ${floor ? 'varying vec2 vLm; uniform sampler2D uLm;' : 'varying vec4 vAlb; varying vec4 vBk;'} ${pick ? 'varying float vHot; varying float vDim;' : ''} ${moves ? 'varying float vLit;' : ''}`)
        .replace('#include <map_fragment>', floor
          ? (layer === 'rug' ? 'diffuseColor.rgb = texture2D( map, vMapUv ).rgb;' : 'diffuseColor.rgb = vec3( .558, .254, .0844 ) * texture2D( map, vMapUv ).rgb * 2.;') + ' vec3 bk = texture2D( uLm, vLm ).rgb; bk *= bk * 4.;'
          : (img ? 'diffuseColor.rgb = texture2D( map, vMapUv ).rgb;' : `diffuseColor.rgb = pow( vAlb.rgb, vec3( 2.2 ) )${layer === 'none' ? '' : ' * texture2D( map, vMapUv ).rgb * 2.'};`) + ' vec3 bk = vBk.rgb * vBk.rgb * 4.; float em = step( .99, vBk.a );')
        .replace('#include <roughnessmap_fragment>', floor ? 'float roughnessFactor = roughness;' : 'float roughnessFactor = vAlb.a;').replace('#include <metalnessmap_fragment>', floor ? 'float metalnessFactor = 0.;' : 'float metalnessFactor = em > .5 ? 0. : min( 1., vBk.a * 1.275 );')
        .replace('#include <emissivemap_fragment>', floor ? '' : 'totalEmissiveRadiance += em * diffuseColor.rgb * 3.2;' + (moves ? ' totalEmissiveRadiance += vLit * vec3( 1., .56, .17 ) * 1.5;' : ''))
        .replace('#include <lights_fragment_maps>', `float oc = clamp( dot( bk, vec3( .35, .45, .2 ) ) * 1.5 + .07, 0., 1. ); iblIrradiance += bk * PI; radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * oc;`)
        .replace('#include <opaque_fragment>', `outgoingLight *= uGlow${pick ? ' * vDim * ( 1. + .5 * vHot )' : ''};\n#include <opaque_fragment>`);
      if (layer === 'velvet') s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( .0275, .0706, .0784 ), smoothstep( 3.7, 5.7, vHi ) );');   // the curtain rises into the dark of the page
    };
    m.customProgramCacheKey = () => key; return mats[key] = m;
  }
  const picks = { W: [], H: [] };
  gltf.scene.updateMatrixWorld(true);
  for (const o of [...gltf.scene.children]) {
    const [grp, layer] = o.name.startsWith('F') && /^F\.?(floor|riser1|riser2|rug)$/.test(o.name) ? ['F', o.name.replace(/^F\.?/, '')] : splitName(o.name); const mesh = o.isMesh ? o : o.children[0];
    const kind = grp === 'F' ? 'floor' : grp.startsWith('pick') ? 'pick' : mesh.geometry.attributes._part ? 'rig' : ''; mesh.material = material(grp === 'F' ? (layer === 'rug' ? 'rug' : 'floor') : layer, kind);
    if (kind === 'rig') mesh.frustumCulled = false; const g = groups[grp] ||= { glow: 1, goal: 1, lift: 0 }; mesh.onBeforeRender = (r, s, c, geo, mt) => { mt.userData.g.value = g.glow * (1 + .32 * g.lift); mt.uniformsNeedUpdate = true; };
    if (kind === 'pick') picks[grp === 'pickW' ? 'W' : 'H'].push(mesh); mesh.matrixAutoUpdate = false; mesh.userData.grp = grp; world.add(mesh); mesh.updateMatrix();
  }
  function splitName(n) { const L = ['none', ...LAY, 'score', 'cover'].find(l => n.endsWith(l)); return [n.slice(0, -L.length).replace(/[._]$/, ''), L]; }

  // ---------------------------------------------------------------- what stands where: a coarse map of the stage, ten centimetres to a cell, for answering clicks
  const PLACE = { rtrunk: 'why', gramophone: 'why', pickW: 'why', ttrunk: 'how', benchstool: 'how', pickH: 'how', tanggu: 'gong' }, places = ['', 'why', 'how', ...Object.keys(STAVES)], [GX, GY, GZ] = [126, 34, 92], cells = new Uint8Array(GX * GY * GZ);
  const cell = (x, y, z) => { const i = Math.floor((x + 6.3) * 10), j = Math.floor(y * 10), k = Math.floor((z + 4.6) * 10); return i < 0 || j < 0 || k < 0 || i >= GX || j >= GY || k >= GZ ? -1 : (k * GY + j) * GX + i; };
  world.updateMatrixWorld(true);
  for (const mesh of world.children) {
    const n = places.indexOf(PLACE[mesh.userData.grp] || mesh.userData.grp); if (n < 1) continue; const p = mesh.geometry.attributes.position, e = mesh.matrixWorld.elements;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), c = cell(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); if (c >= 0) cells[c] = n; }
  }
  const standing = r => { const { origin: o, direction: d } = r; for (let t = .3; t < 24; t += .035) { const c = cell(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t); if (c >= 0 && cells[c]) return places[cells[c]]; } return null; };   // the first thing along a line of sight

  // ---------------------------------------------------------------- glow sprites and light beams
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.42)'); r.addColorStop(.5, 'rgba(255,255,255,.10)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  function glow(pts, size, color, op) { const g = new THREE.BufferGeometry().setFromPoints(pts), m = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); scene.add(m); return m; }
  const bulbs = []; for (const [x0, y, z, sag, n] of [[-6.6, .8, 4.45, .75, 15], [-5.9, 2.6, 4.7, .55, 13]]) for (let i = 0; i < n; i++) { const q = (i + .5) / n; bulbs.push(B(x0 - 2 * x0 * q, y, z - sag * (1 - (2 * q - 1) ** 2) - .11)); }
  glow(bulbs, .62, 0xffb765, .8); glow([B(.98, 2.72, 2.05)], 1.1, 0xffc27a, .85);
  const foot = []; for (let i = 0; i < 13; i++) { const a = rad(-48 + i * 8); foot.push(B(7.42 * Math.sin(a), 2.66 - 7.42 * Math.cos(a), .1)); } glow(foot, .7, 0xffb765, .55);
  for (const [x, y, tx, ty, r, o] of [[-3.6, -3.6, -2.7, 1.9, 1.7, .05], [3.6, -3.6, 2.7, 1.7, 1.7, .05], [0, -3.4, 0, 1.6, 1.5, .035]]) {
    const a = B(x, y, 6.6), b = B(tx, ty, .2), L = a.distanceTo(b), g = new THREE.CylinderGeometry(.12, r, L, 40, 1, true); g.translate(0, -L / 2, 0);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { o: { value: o } }, vertexShader: 'varying vec3 n,v; varying float h; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); h=uv.y; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float o; varying vec3 n,v; varying float h; void main(){ float e=pow(abs(dot(normalize(n),v)),2.4); gl_FragColor=vec4(vec3(1.,.86,.62)*o*e*smoothstep(0.,.55,h)*(.45+.55*h),1.); }' }));
    m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), b.clone().sub(a).normalize()); m.renderOrder = 3; scene.add(m);
  }

  // ---------------------------------------------------------------- staves and notes
  const sections = Object.fromEntries(frame.sections.map(s => [s.id, s])), notes = [], staff = {}, clefOf = {}, byYear = (p, q) => p.y - q.y || p.id.localeCompare(q.id);
  const feat = works.filter(w => !w.x); const lineMat = new THREE.MeshBasicMaterial({ color: 0xe9c684, transparent: true, opacity: .72, toneMapped: false, depthWrite: false });
  let clefs = {}; try { await document.fonts.load('120px "Noto Music"', '\u{1D11E}\u{1D122}'); } catch (e) {}
  const clefTex = ch => clefs[ch] ||= (() => { const c = document.createElement('canvas'); c.width = 160; c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '200px "Noto Music"'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; if (ch === 'drum') for (const x of [58, 86]) g.fillRect(x, 122, 15, 76); else g.fillText(ch, 80, 215); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; })();
  const WRITTEN = { guitar: { ch: '\u{1D11E}', mid: 41, sh: 7 }, drums: { ch: 'drum', mid: 41, sh: 0 } };   // guitar music is written an octave above its sound, drums have a clef of their own
  const UP = new THREE.Vector3(0, 1, 0);
  function ribbon({ pos, upv = () => UP, w, sp, clef, from, to }) {   // a staff in the air: pos(t) is its middle line from t = -1 to 1, upv(t) the way up there
    const at = (t, o) => pos(t).addScaledVector(upv(t), o), basis = t => { const e = .01, tx = pos(t + e).sub(pos(t - e)).normalize(), u = upv(t), n = new THREE.Vector3().crossVectors(tx, u).normalize(); return new THREE.Matrix4().makeBasis(tx, new THREE.Vector3().crossVectors(n, tx), n); };
    const seg = (t0, t1, o, n = 44, rr = sp * .0565) => { const P = []; for (let i = 0; i <= n; i++) P.push(at(t0 + (t1 - t0) * i / n, o)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), n, rr, 4, false); };
    return { at, basis, seg, w, sp, clef, from, to, lines: n => [-2, -1, 0, 1, 2].map(k => seg(-1, 1, k * sp, n)) };
  }
  function engrave(q, id, W) {                                  // W: the papers of one station, in order of year; the melody in the frame has one note for each
    const s = sections[id], { sp, w } = q, mel = s.m.slice(0, W.length), N = [], extra = [], room = Math.min(1, .5 * (q.to - q.from) * w / Math.max(1, mel.length) / (sp * 1.35)), st = s.m.map(m => step(m[0])), mean = st.reduce((p, q) => p + q, 0) / st.length; let best = clefOf[id] || WRITTEN[id] || null;
    if (!best) for (const [ch, mid] of [['\u{1D11E}', 41], ['\u{1D122}', 29]]) for (const sh of [0, 7, -7]) { const e = Math.abs(mean + sh - mid) + Math.abs(sh) * .25; if (!best || e < best.e) best = { e, ch, mid, sh }; } clefOf[id] = best;
    mel.forEach((m, i) => {
      const t = q.from + (q.to - q.from) * (i + .5) / mel.length, p = step(m[0]) + best.sh - best.mid, h = 1.63 * sp / w; for (let l = 6; l <= Math.abs(p); l += 2) extra.push(q.seg(t - h, t + h, Math.sign(p) * l * sp / 2, 2));
      N.push({ w: W[i], i, s: id, pos: q.at(t, p * sp / 2), q: q.basis(t), up: p < 0 ? 1 : -1, room, m, lit: 0, f: sp / SP });
    });
    return { notes: N, extra, ch: best.ch };
  }
  const clefAt = (q, ch) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(q.sp * 4.2, q.sp * 8.4), new THREE.MeshBasicMaterial({ map: clefTex(ch), color: 0xf0d9a6, transparent: true, depthWrite: false, toneMapped: false })); c.position.copy(q.at(q.clef, 0)); c.quaternion.setFromRotationMatrix(q.basis(q.clef)); c.renderOrder = 5; scene.add(c); return c; };
  const tubes = G => { const m = new THREE.Mesh(mergeTubes(G), lineMat.clone()); m.renderOrder = 4; scene.add(m); return m; }, drop = m => { if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } };
  function setStaff(id, W) {                                    // the staff beside an instrument, seen when one stands in front of it
    const old = staff[id]; if (old) { drop(old.mesh); drop(old.clef); }
    const [x, y, z, w, r, amp] = STAVES[id], c = B(x, y, z), a = rad(r), dir = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), fw = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const q = ribbon({ w, sp: SP, clef: -.88, from: -.68, to: .92, pos: t => c.clone().addScaledVector(dir, t * w / 2).addScaledVector(fw, .16 * (Math.cos(t * 1.35) - .5)).addScaledVector(UP, amp * Math.sin(t * 2.7)), upv: t => UP.clone().multiplyScalar(Math.cos(.28 * Math.sin(t * 2 + a))).addScaledVector(fw, -Math.sin(.28 * Math.sin(t * 2 + a)) * .6).normalize() });
    const e = engrave(q, id, W); staff[id] = { mesh: tubes([...q.lines(), ...e.extra]), clef: clefAt(q, e.ch), mid: q.at(0, 0), w, notes: e.notes, sign: W.map(q => q.id + q.y + q.th).join() }; groups['staff:' + id] ||= { glow: 0, goal: 0, lift: 0 };
  }

  // the large staff on the curtain carries the notes of one instrument at a time
  const hall = { id: null, notes: [], old: [], extra: null, t: -1, glow: 0, goal: 1, a: 0 };
  function hang(a) {                                            // put up the empty staff
    const A = rad(hall.a = a), w = A * (HALL.rx + HALL.ry), k = HALL.sp * 2 / w, q = hall.q = ribbon({ w, sp: HALL.sp, clef: -1 + 2 * k, from: -1 + 4.4 * k, to: 1 - .8 * k, pos: t => B(HALL.rx * Math.sin(t * A), -1.3 + HALL.ry * Math.cos(t * A), HALL.z + HALL.amp * Math.sin(t * 2.7)) });
    const bar = t => new THREE.TubeGeometry(new THREE.LineCurve3(q.at(t, -2 * q.sp), q.at(t, 2 * q.sp)), 1, q.sp * .0565, 4, false); drop(hall.mesh); drop(hall.clef); hall.mesh = tubes([...q.lines(90), bar(-1), bar(1)]); hall.clef = clefAt(q, '\u{1D11E}'); if (hall.id) show(hall.id, true);
  }
  hang(HALL.wide);
  function show(id, still) {
    if (!staff[id] || (id === hall.id && !still)) return; const e = engrave(hall.q, id, staff[id].notes.map(n => n.w)); drop(hall.extra); hall.extra = e.extra.length ? tubes(e.extra) : null; hall.clef.material.map = clefTex(e.ch);
    hall.old = still || STILL ? [] : hall.notes.filter(n => n.in > .05); for (const n of hall.old) n.was = n.in; for (const n of e.notes) { n.big = true; n.in = still || STILL ? 1 : 0; } hall.notes = e.notes; hall.id = id; hall.t = still || STILL ? -1e6 : performance.now(); allNotes(); paint(); wake(4);
  }
  function turn(now) {                                          // the old notes go, the new ones come in from left to right
    const d = now - hall.t; if (hall.t < 0) return false; for (const n of hall.old) n.in = n.was * clamp(1 - d / 150, 0, 1); for (const n of hall.notes) { const k = clamp((d - 70 - n.i * 30) / 260, 0, 1); n.in = k >= 1 ? 1 : 1 - (1 - k) ** 3 * Math.cos(k * 3.2); }
    if (d > 150 && hall.old.length) { hall.old = []; allNotes(); } if (d > 340 + hall.notes.length * 30) hall.t = -1; return true;
  }
  function cue() {                                              // every note that is played belongs to the note on the staff at that place in the round, and takes its colour
    tunes = {}; if (!piece) return; for (const id in piece.parts) {
      const N = staff[id] && staff[id].notes; if (!N || !N.length) continue; joins[id] = piece.parts[id][0][1]; const n = {};
      tunes[id] = piece.parts[id].map(q => { const at = q[1] % LOOP, v = q[3] || ''; let k = N.length - 1; while (k > 0 && N[k].m[1] > at + .02) k--; n[v] = (n[v] || 0) + 1; return { m: q, j: n[v], k, c: tint(N[k].w) }; });
    }
  }
  const allNotes = () => { notes.length = 0; notes.push(...hall.notes, ...hall.old); for (const id in STAVES) notes.push(...staff[id].notes); notes.length = Math.min(notes.length, CAP); };
  for (const id in STAVES) setStaff(id, feat.filter(q => q.s === id).sort(byYear));
  function mergeTubes(G) { let n = 0, m = 0; for (const g of G) { n += g.attributes.position.count; m += g.index.count; } const P = new Float32Array(n * 3), I = new Uint32Array(m); let a = 0, b = 0; for (const g of G) { P.set(g.attributes.position.array, a * 3); for (let i = 0; i < g.index.count; i++) I[b + i] = g.index.array[i] + a; a += g.attributes.position.count; b += g.index.count; g.dispose(); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o; }
  const CAP = 420; allNotes();                                 // room for that many notes
  const tilt = new THREE.Matrix4().makeRotationZ(rad(20)), rg = new THREE.TorusGeometry(1, .30, 8, 28); rg.applyMatrix4(new THREE.Matrix4().makeScale(SP * .56, SP * .37, SP * .30)).applyMatrix4(tilt); const fg = new THREE.CircleGeometry(1, 24); fg.applyMatrix4(new THREE.Matrix4().makeScale(SP * .62, SP * .42, 1)).applyMatrix4(tilt); const sg = new THREE.BoxGeometry(SP * .11, SP * 3.1, SP * .1);
  const nm = () => new THREE.MeshBasicMaterial({ toneMapped: false }), ring = new THREE.InstancedMesh(rg, nm(), CAP), fill = new THREE.InstancedMesh(fg, nm(), CAP), stem = new THREE.InstancedMesh(sg, nm(), CAP); fill.material.side = THREE.DoubleSide;
  for (const m of [ring, fill, stem]) { m.frustumCulled = false; m.renderOrder = 6; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }

  // ---------------------------------------------------------------- index cards: a paper added to a trunk is pinned to its open door
  const cards = [], cardGeo = new THREE.PlaneGeometry(.33, .17), DOOR = { why: { x: -4.3, turn: 23, side: -1 }, how: { x: 4.3, turn: -23, side: 1 } };
  function cardTexture(w) {
    const c = document.createElement('canvas'), cw = c.width = 528, ch = c.height = 272, g = c.getContext('2d'), name = w.a.length ? w.a[0].replace(/^.*\s/, '') + (w.a.length > 1 ? ' …' : '') + ', ' : '';
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 14; g.shadowOffsetY = 7; g.fillStyle = '#f4efdf'; g.fillRect(22, 18, cw - 44, ch - 44); g.shadowColor = 'transparent';
    g.fillStyle = w.z === 'why' ? '#d8553a' : '#c98a1c'; g.fillRect(22, 18, cw - 44, 13); g.fillStyle = '#1b2623'; g.font = '600 38px "Instrument Sans","Noto Sans SC",sans-serif';
    const words = w.t.match(/[\u2e80-\u9fff\uff00-\uffef]|[^\s\u2e80-\u9fff\uff00-\uffef]+\s*/g) || [], lines = ['']; for (const q of words) { const l = lines.length - 1; if (lines[l] && g.measureText(lines[l] + q.trimEnd()).width > cw - 92) { if (l === 2) { lines[2] = lines[2].trimEnd() + ' …'; break; } lines.push(q); } else lines[l] += q; }
    lines.forEach((l, i) => g.fillText(l, 46, 86 + i * 45, cw - 92)); g.fillStyle = '#5c6b65'; g.font = '30px "Instrument Sans","Noto Sans SC",sans-serif'; g.fillText(name + w.y, 46, ch - 46, cw - 92);
    const r = g.createRadialGradient(cw / 2 - 4, 19, 1, cw / 2, 23, 14); r.addColorStop(0, '#fff3c9'); r.addColorStop(.35, '#dcae55'); r.addColorStop(1, '#7c5618'); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 6; g.shadowOffsetY = 4; g.fillStyle = r; g.beginPath(); g.arc(cw / 2, 23, 13, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, aniso); return t;
  }
  function setCards(list) {
    for (const c of cards) { world.remove(c.mesh); c.mesh.material.map.dispose(); c.mesh.material.dispose(); } cards.length = 0;
    for (const z in DOOR) {
      const L = list.filter(w => w.z === z).sort(byYear), { x, turn, side } = DOOR[z], a = rad(turn), b = rad(side * 24), gap = Math.min(.19, 1.7 / Math.max(1, L.length));
      L.forEach((w, i) => {
        const out = side * (.2232 + (L.length > 9 ? (i % 2 ? .04 : -.04) : .012 * Math.sin(i * 2.4))), deep = .094 - i * .0006, lx = side * .954 + Math.cos(b) * out - Math.sin(b) * deep, ly = Math.sin(b) * out + Math.cos(b) * deep;
        const at = new THREE.Vector3(x + Math.cos(a) * lx - Math.sin(a) * ly, -1.95 + Math.sin(a) * lx + Math.cos(a) * ly, .085 + 1.87 - i * gap), base = new THREE.Matrix4().makeBasis(new THREE.Vector3(Math.cos(a + b), Math.sin(a + b), 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.sin(a + b), -Math.cos(a + b), 0)).multiply(new THREE.Matrix4().makeRotationZ(rad(2.6 * Math.sin(i * 1.9 + 1)))).setPosition(at);
        const mesh = new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({ map: cardTexture(w), transparent: true, toneMapped: false })); mesh.matrixAutoUpdate = false; mesh.matrix.copy(base); mesh.renderOrder = 2; mesh.userData.id = w.id; world.add(mesh); cards.push({ w, mesh, base, at: B(at.x, at.y, at.z) });
      });
    }
  }
  const pinned = () => (sel && cards.find(c => c.w.id === sel && c.w.s === view)) || null;    // the chosen paper, when it is a card

  // ---------------------------------------------------------------- state
  let now = {}, paused = false, thread = null, read = new Set(), view = 'over', hot = null, sel = null, beat = null, piece = null, joins = {}, tunes = {}, level = {}, pads = { l: 0, r: 0, t: 0, b: 0 }, alive = 3, W = 1, H = 1;
  const col = new THREE.Color(), M4 = new THREE.Matrix4(), ivory = new THREE.Color('#fff6e2'), gold = new THREE.Color('#ffcf5c'), coral = new THREE.Color('#ff7d57'), tc = Object.fromEntries(Object.entries(COLOR).map(([k, v]) => [k, new THREE.Color(v)]));
  const inside = {};                                          // who has come in so far
  const tint = w => { const c = (tc[(w.th || '')[0]] || gold).clone().convertLinearToSRGB(); return [c.r, c.g, c.b]; }, wake = (n = 2) => { alive = Math.max(alive, n); };
  const sectionOf = v => sections[v] ? v : null, zoneOf = v => v === 'over' ? null : sections[v] ? sections[v].z : v;
  function paint() {
    const fs = zoneOf(view) === 'what' ? sectionOf(view) : null, X = new THREE.Vector3(), Y = new THREE.Vector3(), at = new THREE.Vector3();
    notes.forEach((n, i) => {
      const on = !thread || n.w.th.includes(thread), isHot = hot === n.w.id, isSel = sel === n.w.id, shown = n.big ? n.in * hall.glow : n.s === fs ? 1 : 0, f = n.f * (shown > .02 ? n.big ? Math.min(1, shown) : 1 : 1e-4);
      const k = f * (n.big ? n.room * (thread ? (on ? 1.15 : .85) : 1) + .2 * (isHot || isSel) + .22 * n.lit : n.room * (thread ? (on ? 1.4 : .8) : 1) + .32 * (isHot || isSel) + .55 * n.lit), b = on ? 1 : n.big ? .38 : .2;
      col.copy(n.lit > .02 ? gold : isSel ? coral : isHot ? gold : thread && on ? tc[thread] : ivory).multiplyScalar(b);
      M4.copy(n.q).scale(at.setScalar(k)).setPosition(n.pos); ring.setMatrixAt(i, M4); ring.setColorAt(i, col);
      const g = read.has(n.w.id) || isSel || n.lit > .02 || thread && on ? 1 : 1e-4; M4.scale(at.set(g, g, 1)); fill.setMatrixAt(i, M4); fill.setColorAt(i, col);
      Y.setFromMatrixColumn(n.q, 1); X.setFromMatrixColumn(n.q, 0); M4.copy(n.q).scale(at.setScalar(f)).setPosition(at.copy(n.pos).addScaledVector(Y, n.up * SP * 1.62 * f).addScaledVector(X, n.up * SP * .66 * f)); stem.setMatrixAt(i, M4); stem.setColorAt(i, col);
    });
    for (const m of [ring, fill, stem]) { m.count = notes.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    for (const c of cards) { const on = !thread || c.w.th.includes(thread), z = zoneOf(view), s = sectionOf(view), lit = hot === c.w.id || sel === c.w.id; c.mesh.material.color.setScalar(.7 * (on ? 1 : .3) * (z === 'what' && s ? .7 : 1) * (s && z === c.w.z && s !== c.w.s ? .5 : 1) * (sel && sel !== c.w.id && z === c.w.z ? .6 : 1) * (lit ? 1.25 : 1)); c.mesh.matrix.copy(c.base); if (lit) c.mesh.matrix.scale(new THREE.Vector3(1.07, 1.07, 1)); c.mesh.matrixWorldNeedsUpdate = true; }
    wake();
  }
  function shade() {                                            // light the place we look at, lower the rest
    const z = zoneOf(view), s = sectionOf(view);
    for (const g in groups) { let k = 1; if (g.startsWith('staff:')) { const id = g.slice(6); k = id === s ? 1.3 : 0; } else if (s && z === 'what' && STAVES[g]) k = g === s ? 1.06 : .62; else if (s && z === 'what' && g !== 'F' && g !== s) k = .78; const id = g.replace(/^staff:/, '').replace('tanggu', 'gong'); if (beat && STAVES[id] && !s) k *= joins[id] != null && inside[id] ? 1.06 : .55; groups[g].goal = k; }
    hall.goal = view === 'over' || view === 'what' ? 1 : 0; if (s === 'gong') groups.tanggu.goal = 1.06; const d = U.uDim.value, sec = z === 'why' || z === 'how' ? s : null;
    for (const q of feat) if (pidOf[q.id]) { const w = now[q.id] || q; d[pidOf[q.id]] = (thread && !w.th.includes(thread) ? .22 : 1) * (sec && w.s !== sec ? .45 : 1) * (sel && pidOf[sel] && w.id !== sel && w.z === z ? .66 : 1); } wake(40);
  }

  // ---------------------------------------------------------------- camera
  const cur = { t: new THREE.Vector3(), az: 0, el: 9, d: 14 }, from = { t: new THREE.Vector3() }, goal = { t: new THREE.Vector3() }, user = { az: 0, el: 0, z: 1, px: 0, gaz: 0, gel: 0, gz: 1, gpx: 0 }; let t0 = 0, dur = 0, shift = { x: 0, y: 0, gx: 0, gy: 0 };
  const box = id => { const b = info.box[id]; return b && new THREE.Box3(B(b[0][0], b[1][1], b[0][2]), B(b[1][0], b[0][1], b[1][2])); };
  function spec(v) {
    if (VIEWS[v]) return VIEWS[v]; const s = sections[v], card = pinned();
    if (card && v === view) return { t: card.at, az: card.w.z === 'why' ? 9 : -9, el: 3, w: 1.15, h: .8 };
    if (s.z !== 'what') { const [x, z] = SHELF[v], a = rad(s.z === 'why' ? 23 : -23), cx = s.z === 'why' ? -4.3 : 4.3, yy = s.z === 'why' ? .12 : .3; return { t: B(cx + x * Math.cos(a) - yy * Math.sin(a), -1.95 + x * Math.sin(a) + yy * Math.cos(a), z), az: s.z === 'why' ? 23 : -23, el: 4, w: s.z === 'why' ? 2.02 : 1.06, h: s.z === 'why' ? .62 : .5 }; }
    const b = box(v), st = staff[v], top = st.mid.y + SP * 5, lo = LOW[v] || b.min.y, c = b.getCenter(new THREE.Vector3()); c.y = (top + lo) / 2; c.x = lerp(c.x, st.mid.x, .6); return { t: c, az: PICK[v][0], el: PICK[v][1], w: Math.max(st.w * 1.16, Math.min(2.5, (b.max.x - b.min.x) * .95)), h: (top - lo) * 1.06 };
  }
  function fit(v) { const s = spec(v), a = Math.max(120, W - pads.l - pads.r), h = Math.max(120, H - pads.t - pads.b), k = Math.tan(rad(camera.fov / 2)); let w = s.w; if (s.pan && a / h < 1.15) w = s.w * clamp(a / h / 1.15, .42, 1); return { ...s, d: Math.max(s.h / 2 / k * H / h, w / 2 / (k * W / H) * W / a), tight: w < s.w }; }
  function aim(v, ms) {
    const f = fit(v), a = f.tight ? HALL.slim : HALL.wide; if ((v === 'over' || v === 'what') && a !== hall.a) hang(a); goal.t.copy(f.t); goal.az = f.az; goal.el = f.el; goal.d = f.d; goal.pan = f.tight ? f.pan : 0; from.t.copy(cur.t); from.az = cur.az; from.el = cur.el; from.d = cur.d; from.u = { ...user }; t0 = performance.now(); dur = STILL ? 0 : ms; shift.gx = (pads.l - pads.r) / 2; shift.gy = (pads.t - pads.b) / 2; user.gaz = user.gel = user.gpx = 0; user.gz = 1; wake(3);
  }
  const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  function place(now) {
    let busy = false; const t = dur ? clamp((now - t0) / dur, 0, 1) : 1, e = ease(t);
    if (t < 1) { busy = true; cur.t.lerpVectors(from.t, goal.t, e); cur.az = lerp(from.az, goal.az, e); cur.el = lerp(from.el, goal.el, e); cur.d = lerp(from.d, goal.d, e) + Math.sin(Math.PI * e) * .35 * Math.min(2.5, from.t.distanceTo(goal.t)) * .5; } else { cur.t.copy(goal.t); cur.az = goal.az; cur.el = goal.el; cur.d = goal.d; }
    for (const [a, b] of [['az', 'gaz'], ['el', 'gel'], ['z', 'gz'], ['px', 'gpx']]) { const d = user[b] - user[a]; if (Math.abs(d) > 1e-4) { user[a] += d * .16; busy = true; } else user[a] = user[b]; }
    for (const [a, b] of [['x', 'gx'], ['y', 'gy']]) { const d = shift[b] - shift[a]; if (Math.abs(d) > .3) { shift[a] += d * (dur ? .12 : 1); busy = true; } else shift[a] = shift[b]; }
    const az = rad(cur.az + user.az), el = rad(clamp(cur.el + user.el, 1.2, 48)), d = cur.d * user.z; camera.position.set(cur.t.x + user.px - Math.sin(az) * Math.cos(el) * -d, cur.t.y + Math.sin(el) * d, cur.t.z + Math.cos(az) * Math.cos(el) * d); camera.position.y = Math.max(.25, camera.position.y); camera.lookAt(cur.t.x + user.px, cur.t.y, cur.t.z);
    camera.setViewOffset(W, H, -shift.x, -shift.y, W, H); camera.updateMatrixWorld(); return busy;
  }
  function resize() { W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); aim(view, 0); wake(4); }

  // ---------------------------------------------------------------- pointer
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v3 = new THREE.Vector3(); let over = () => {}, tap = () => {}, frameCb = () => {};
  const toScreen = p => { v3.copy(p).project(camera); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H, z: v3.z }; };
  const centre = {}; for (const w of feat) { const b = box(w.id); if (b) centre[w.id] = b; }
  function hit(x, y, touch) {
    const z = zoneOf(view), s = sectionOf(view); ndc.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ndc, camera);
    const near1 = (A, bd) => { let best = null; for (const n of A) { const p = toScreen(n.pos), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = n; } } return best && { work: best.w.id }; }, note = z === 'what' && s ? near1(staff[s].notes, touch ? 30 : 20) : hall.goal ? near1(hall.notes, touch ? 26 : 17) : null; if (note) return note;
    if (z === 'why' || z === 'how') { const h = ray.intersectObjects(cards.filter(c => c.w.z === z).map(c => c.mesh), false)[0]; if (h) return { work: h.object.userData.id }; }
    if (z === 'why') { const h = ray.intersectObjects(picks.W, false)[0]; if (h) { const id = info.pid[Math.round(h.object.geometry.attributes._pid.getX(h.face.a))]; if (id) return { work: id }; } }
    if (z === 'how') { let best = null, bd = 1e9; for (const w of feat) if (w.z === 'how' && centre[w.id]) { const b = centre[w.id], p = toScreen(b.getCenter(new THREE.Vector3())), q = toScreen(v3.copy(b.max).setY(b.max.y)), lo = toScreen(new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2)), hi = toScreen(new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2)), yy = clamp(y, hi.y, lo.y), d = Math.hypot(p.x - x, yy - y); if (d < bd) { bd = d; best = w.id; } } if (bd < (touch ? 34 : 24)) return { work: best }; }
    const at = standing(ray.ray); if (at) return at === z || at === s ? null : { place: at };
    if (z === 'why' || z === 'how') return null; const C = [], near = (id, name) => { const b = box(name || id), p = b && ray.ray.intersectBox(b, v3); if (p) C.push([p.distanceTo(camera.position) + (id === s ? 2 : 0), id]); };   // a near miss counts for the instrument whose surroundings were hit
    near('why', 'rtrunk'); near('how', 'ttrunk'); for (const id in STAVES) near(id);
    if (!C.length) return null; C.sort((a, b) => a[0] - b[0]); return C[0][1] === s ? null : { place: C[0][1] };
  }
  const ptr = new Map(); let moved = 0, pinch = 0, last = null;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  canvas.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') { last = [e.clientX, e.clientY]; const h = hit(...last); canvas.style.cursor = h ? 'pointer' : 'grab'; over(h, e.clientX, e.clientY); } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); user.gz = clamp(user.gz * pinch / d, .45, 1.15); pinch = d; }
    else if (moved > 5) { over(null); canvas.style.cursor = 'grabbing'; const wide = view === 'over' || view === 'what'; if (goal.pan) user.gpx = clamp(user.gpx - dx * cur.d * .0022, -goal.pan, goal.pan); else user.gaz = clamp(user.gaz - dx * (wide ? .07 : .2), wide ? -17 : -42, wide ? 17 : 42); user.gel = clamp(user.gel + dy * (wide ? .05 : .13), -12, wide ? 20 : 34); }
    wake();
  });
  const end = e => { if (!ptr.delete(e.pointerId)) return; canvas.style.cursor = 'grab'; if (e.type === 'pointerup' && moved < 8 && !ptr.size) tap(hit(e.clientX, e.clientY, e.pointerType !== 'mouse'), e.pointerType); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('pointerleave', () => over(null));
  canvas.addEventListener('wheel', e => { e.preventDefault(); user.gz = clamp(user.gz * Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0011)), .42, 1.12); wake(); }, { passive: false });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); }); canvas.addEventListener('webglcontextrestored', () => wake(10)); addEventListener('resize', resize);

  // ---------------------------------------------------------------- loop: draws only while something changes
  let was = 0, prev = 0, seen = 0, slow = 0;                              // if the machine cannot keep up, draw fewer pixels
  function pace(now) { const dt = now - was; was = now; if (dt > 250) { seen = slow = 0; return; } seen++; if (dt > 30) slow++; if (seen < 24) return; if (slow > 14 && ratio > 1) { ratio = Math.max(1, ratio * .75); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); wake(3); } seen = slow = 0; }
  function tick(now) {
    requestAnimationFrame(tick); if (paused) return; let busy = place(now);
    for (const g in groups) { const q = groups[g], d = q.goal - q.glow; if (Math.abs(d) > .004) { q.glow += d * .1; busy = true; } else q.glow = q.goal; }
    for (const id in staff) { const k = groups['staff:' + id].glow; staff[id].mesh.material.opacity = Math.min(1, .72 * k); staff[id].clef.material.opacity = Math.min(1, k); staff[id].mesh.visible = staff[id].clef.visible = k > .01; }
    { const d = hall.goal - hall.glow, in1 = clamp((now - hall.t) / 260, 0, 1), turning = turn(now); if (Math.abs(d) > .004) { hall.glow += d * (1 - Math.exp(-Math.min(250, now - prev) / 120)); busy = true; } else hall.glow = hall.goal; prev = now; if (turning || d) { paint(); busy = true; } hall.mesh.material.opacity = .78 * hall.glow; hall.clef.material.opacity = hall.glow; if (hall.extra) hall.extra.material.opacity = .78 * hall.glow * (hall.t < 0 ? 1 : in1); hall.mesh.visible = hall.clef.visible = hall.glow > .01; if (hall.extra) hall.extra.visible = hall.glow > .01; }
    for (const [a, on] of [['uHotA', hot && pidOf[hot]], ['uSelA', sel && pidOf[sel]]]) { const d = (on ? 1 : 0) - U[a].value; if (Math.abs(d) > .005) { U[a].value += d * .22; busy = true; } else U[a].value = on ? 1 : 0; }
    const T = beat ? beat() : null, mv = motion.update(now, { t: T, beats: piece ? piece.beats : 0, who: joins, tunes }); level = mv.level; if (mv.moving) busy = true;
    for (const g in groups) { const q = groups[g], id = g === 'tanggu' ? 'gong' : g, d = (level[id] || 0) - q.lift; if (STAVES[id]) { if (Math.abs(d) > .004) { q.lift += d * (d > 0 ? .5 : .12); busy = true; } else q.lift = level[id] || 0; } }
    if (beat) { let more = false; for (const id in joins) if (!inside[id] && T != null && T >= joins[id] - .6) inside[id] = more = true; if (more) shade(); }
    if (beat) { let ch = false; for (const n of notes) { const on = T != null && mv.sounding[n.s]?.has(n.i), g = on ? 1 : n.lit * .86; if (Math.abs(g - n.lit) > .004) { n.lit = g; ch = true; } else n.lit = on ? 1 : 0; } if (ch) paint(); busy = true; }
    else if (notes.some(n => n.lit)) { for (const n of notes) n.lit = n.lit > .02 ? n.lit * .86 : 0; paint(); busy = true; }
    if (busy) wake(2); if (alive > 0) { alive--; pace(now); renderer.render(scene, camera); frameCb(); }
  }
  resize(); cur.t.copy(goal.t); cur.d = goal.d * 1.0; shade(); paint(); const warm = renderer.compileAsync ? renderer.compileAsync(scene, camera).catch(() => {}) : null; await warm; progress(1); requestAnimationFrame(tick);

  const pull = z => { const a = rad(z === 'why' ? 23 : -23); U.uPull.value.copy(B(Math.sin(a) * .11, -Math.cos(a) * .11, z === 'why' ? .05 : .012)); };
  return {
    go(v, ms = 1250) { view = v; const z = zoneOf(v); if (z === 'why' || z === 'how') pull(z); aim(v, ms); shade(); paint(); }, get view() { return view; },
    intro() { cur.d = goal.d * 1.16; from.d = cur.d; from.el = 15; aim('over', 2600); },
    pads(p, ms = 500) { pads = { ...pads, ...p }; const u = { ...user }; aim(view, ms); user.gaz = u.gaz; user.gel = u.gel; user.gz = u.gz; },
    thread(t) { thread = t; shade(); paint(); }, read(s) { read = s; paint(); },
    hot(id) { if (id === hot) return; hot = id; if (pidOf[id]) U.uHot.value = pidOf[id]; paint(); wake(20); }, select(id) { const was = pinned(); sel = id; if (pidOf[id]) U.uSel.value = pidOf[id]; if (pinned() !== was) aim(view, 900); shade(); paint(); wake(20); }, pause(v) { paused = v; wake(6); },
    baked: id => !!pidOf[id],                                   // has a record or a tool of its own in the model
    library(list) {                                             // the papers as they are now: redraw the staves that changed, pin the rest to the doors
      now = Object.fromEntries(list.map(w => [w.id, w])); for (const id in STAVES) { const W = list.filter(w => w.s === id).sort(byYear); if (W.map(q => q.id + q.y + q.th).join() !== staff[id].sign) setStaff(id, W); else staff[id].notes.forEach(n => { n.w = now[n.w.id]; }); } if (hall.id) show(hall.id, true);
      allNotes(); cue(); setCards(list.filter(w => w.z !== 'what' && !pidOf[w.id])); shade(); paint(); wake(6);
    },
    play(m) {                                                   // m: { t: the clock of the music in beats, beats: its length, parts: station -> [[pitch, beat, length, hand], ...] }, or null
      piece = m; beat = m ? m.t : null; joins = {}; for (const id in inside) delete inside[id]; cue(); shade(); wake(4);
    },
    strike(id, work) { const n = staff[id] && staff[id].notes.find(n => n.w.id === work); if (n) { motion.strike(id, n.m[0], tint(n.w)); wake(4); } }, level: id => level[id] || 0, on(o, t, f) { over = o; tap = t; frameCb = f; },
    show, shown: () => hall.id, dots: id => (id ? staff[id] : hall).notes.map(n => { const p = toScreen(n.pos); return [p.x, p.y]; }), head: () => hall.glow > .3 ? { ...toScreen(hall.q.at(-1, 0)), over: toScreen(hall.q.at(-1, .8)) } : null,   // where the name of the staff goes: beside it or, where there is no room, above
    anchor(id) { const s = sections[id]; if (TAG[id]) { const [x, y, z, up] = TAG[id]; return { ...toScreen(B(x, y, z)), up }; } if (id === 'why' || id === 'how') { const b = box(id === 'why' ? 'rtrunk' : 'ttrunk'); return toScreen(new THREE.Vector3((b.min.x + b.max.x) / 2, .02, b.max.z)); } if (s) { const q = { ...spec(id) }; const [x, z] = SHELF[id], a = rad(s.z === 'why' ? 23 : -23), cx = s.z === 'why' ? -4.3 : 4.3, lx = s.z === 'why' ? -.75 : x, lz = s.z === 'why' ? z - .165 : ({ clamps: 2.0, callipers: 2.0, chisels: 1.64, cables: 1.64, stethoscope: 1.365, forks: .80, notebook: .80 })[id]; return toScreen(B(cx + lx * Math.cos(a), -1.95 + lx * Math.sin(a), lz)); } return null; },
    top(id) { const b = centre[id]; if (!b) return null; const p = b.getCenter(new THREE.Vector3()); p.y = b.max.y + .035; return toScreen(p); },
    sideOf: id => STAVES[id] ? 'left' : 'mid', wake, size: () => [W, H], debug: user, motion, melody: id => staff[id].notes.map(n => ({ m: n.m, id: n.w.id })), works: id => staff[id].notes.map(n => n.w.id), renderer
  };
}
