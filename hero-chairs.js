// A revolving ring of chairs shared by heroes K, L and M.
// Each chair can hold a person: chairs are white clay when empty and blue when taken.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const COUNT = 8, FOV = 26;
const ABSENT = 4; // the seat that stays empty
const BLUE = new THREE.Color('#33598f'), WHITE = new THREE.Color('#f1f3f6');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const root = document.documentElement;

function chairGeometry() {
  // One closed molded shell: seat front lip, seat, bend, backrest
  const spine = new THREE.CatmullRomCurve3([[.44, .27], [.468, .22], [.455, .1], [.448, -.04], [.462, -.15], [.52, -.225], [.64, -.262], [.78, -.292], [.89, -.322], [.925, -.334]].map(p => new THREE.Vector3(0, p[0], p[1])));
  const width = new THREE.CatmullRomCurve3([.2, .245, .25, .235, .215, .235, .25, .23, .19].map((w, i, a) => new THREE.Vector3(i / (a.length - 1), w, 0)));
  const V = 72, U = 48, pos = [], idx = [];
  for (let j = 0; j <= V; j++) {
    const v = j / V, p = spine.getPointAt(v), t = spine.getTangentAt(v), n = new THREE.Vector3(0, -t.z, t.y).multiplyScalar(-1);
    if (n.y + n.z < 0) n.multiplyScalar(-1); // towards the sitter
    const half = width.getPoint(v).y * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * v - 1), 7)), .42);
    const cup = mix(.03, .085, smooth((v - .35) / .4));
    for (let i = 0; i < U; i++) {
      const a = i / U * Math.PI * 2, u = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), .75);
      const th = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), .6) * .013 * Math.min(1, half * 14);
      const lift = th + cup * u * u * Math.min(1, half * 5);
      pos.push(u * half, p.y + n.y * lift, p.z + n.z * lift);
    }
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * U + i, b = j * U + (i + 1) % U, c = a + U, d = b + U; idx.push(a, b, c, b, d, c); }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); shell.setIndex(idx); shell.computeVertexNormals();
  const parts = [shell], up = new THREE.Vector3(0, 1, 0);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const top = new THREE.Vector3(sx * .12, .452, sz * .1 - .01), foot = new THREE.Vector3(sx * .235, 0, sz * .235 - .02), d = top.clone().sub(foot);
    const leg = new THREE.CylinderGeometry(.021, .012, d.length(), 14); leg.deleteAttribute('uv');
    leg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())); leg.translate((top.x + foot.x) / 2, (top.y + foot.y) / 2, (top.z + foot.z) / 2);
    parts.push(leg);
  }
  return mergeGeometries(parts);
}

const LIGHT = matchMedia('(pointer: coarse)').matches; // phones and tablets get cheaper shaders and shadows
// Starting up is split into pieces, each run when the opening allows it (ringMay in index.html), so the pencil and the door never freeze
const turn = () => window.ringMay ? window.ringMay() : new Promise(f => setTimeout(f));
await turn();
const canvas = document.createElement('canvas'); canvas.className = 'ring'; canvas.setAttribute('aria-hidden', 'true');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
// Sharpness follows the size of the window (about 3 million pixels at most)
// A computer that can't keep up goes down a level: fewer pixels, then shadows and letters refreshed less often, then every other frame
const LEVELS = [{ quality: 1, shadows: 1, letters: 1, every: 1 }, { quality: .78, shadows: 2, letters: 2, every: 1 }, { quality: .6, shadows: 3, letters: 3, every: 1 }, { quality: .6, shadows: 2, letters: 2, every: 2 }];
let level = 0, quality = 1;
const sharpness = () => Math.max(.9, Math.min(LIGHT ? 1.75 : 2, devicePixelRatio || 1, Math.sqrt(3e6 / Math.max(1, w * h))) * quality);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;

await turn();
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, .5, 80);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
scene.add(new THREE.HemisphereLight('#ffffff', '#cfd8e8', .75));
const sun = new THREE.DirectionalLight('#fffaf2', 2.3); sun.position.set(-3.2, 11, -3); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 26 }); sun.shadow.radius = 5.5; sun.shadow.blurSamples = 10; sun.shadow.bias = -.0004; scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#5b6f94', opacity: .2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

await turn();
const ring = new THREE.Group(); scene.add(ring);
const geometry = chairGeometry();
const chairs = Array.from({ length: COUNT }, (_, i) => {
  const m = new THREE.Mesh(geometry, LIGHT ? new THREE.MeshStandardMaterial({ color: BLUE.clone(), roughness: .47, side: THREE.DoubleSide }) : new THREE.MeshPhysicalMaterial({ color: BLUE.clone(), roughness: .5, clearcoat: .25, clearcoatRoughness: .55, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true; ring.add(m);
  return { mesh: m, angle: i / COUNT * Math.PI * 2, taken: 1, here: false };
});

let pace = 0, mode = null, box = null, seats = [], counter = null, spin = 0, last = 0, start = 0, touched = false, w = 0, h = 0;
const q = () => window.heroQ ?? (parseFloat(getComputedStyle(root).getPropertyValue('--q')) || 0); // a plain number: reading styles every frame is slow

// K ends with a headline above the ring. Size and lower the ring so no chair can reach the words, at any angle of
// the revolution: measure the tallest point (a chair at the back) and the lowest one (feet at the front).
const wide = matchMedia('(min-width: 900px) and (orientation: landscape)'), side = () => wide.matches ? .155 : 0; // the app takes the right side
const probe = new THREE.PerspectiveCamera(FOV, 1, .5, 80), pt = new THREE.Vector3();
let fitKey = '', fitted = null;
function fitUnderText(tilt, wantPx) {
  const text = box.closest('.stage').querySelector('.two'), one = box.closest('.stage').querySelector('.one'); if (!text) return { px: wantPx, shift: .2 };
  const top = text.offsetTop + text.offsetHeight + 22, app = box.closest('.stage').querySelector('.roster'), bottom = app && !wide.matches ? app.offsetTop - 6 : (one ? one.offsetHeight : h) - 44, key = [w, h, top, bottom].join();
  if (key === fitKey) return fitted; fitKey = key;
  const R = 2.5, S = 2.1, a = tilt * Math.PI / 180; let px = wantPx, hi = 0, lo = 0;
  for (let i = 0; i < 6; i++) {
    const dist = 2 * (R + .38 * S) * w / px / (2 * Math.tan(FOV / 2 * Math.PI / 180) * (w / h));
    probe.aspect = w / h; probe.position.set(0, Math.sin(a) * dist, Math.cos(a) * dist); probe.lookAt(0, 0, 0); probe.updateProjectionMatrix(); probe.updateMatrixWorld();
    const y = (py, pz) => (1 - pt.set(0, py, pz).project(probe).y) / 2 * h;
    hi = y(.97 * S, -(R + .33 * S)); lo = y(0, R + .27 * S);
    if (lo - hi <= bottom - top) break; px *= Math.max(.6, (bottom - top) / (lo - hi) * .995);
  }
  return fitted = { px, shift: (top - hi + Math.max(0, bottom - top - (lo - hi)) * .3) / h };
}

// Camera for each hero: tilt in degrees from the floor, ring width in pixels, vertical shift as a fraction of the height
function view(t) {
  const small = w < 700, k = mode === 'k' ? smooth((q() - .06) / .38) : 0;
  if (mode === 'k') {
    const tilt = small ? 48 : 30, end = fitUnderText(tilt, small ? w * .98 : Math.min(w * (side() ? .56 : .6), h * .94));
    return { tilt: mix(89, tilt, k), px: mix(Math.max(1.32 * h, small ? 0 : .98 * w), end.px, k), shift: mix(0, end.shift, k), side: side() * k, k };
  }
  if (mode === 'l') return { tilt: 38, px: w * 1.02, shift: .12, k: 1 };
  return { tilt: small ? 48 : 38, px: small ? w * .98 : Math.min(w * .9, h * 1.46), shift: small ? .32 : .075, k: 1 };
}
function setHere(i, on) { const c = chairs[i]; if (c.here === on) return; c.here = on; const b = seats[i]; if (b) { b.setAttribute('aria-pressed', String(on)); } count(); }
function count() { if (counter && window.heroCount) window.heroCount(chairs.map(c => c.here)); }

// Words that sit over the ring get a white twin. Its mask is the silhouette of the blue chairs, so letters
// switch color exactly where a chair is behind them. Only pages that define .twin styles (v3) use it.
let twin = null, maskCtx = null, maskAt = -1;
const flat = chairs.map(() => new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide }));
function makeTwin(stage) {
  twin = document.createElement('div'); twin.className = 'twin'; twin.setAttribute('aria-hidden', 'true');
  stage.querySelectorAll('.one').forEach(el => twin.append(el.cloneNode(true)));
  twin.querySelectorAll('[id]').forEach(el => el.removeAttribute('id')); twin.querySelectorAll('[aria-live]').forEach(el => el.removeAttribute('aria-live'));
  const c = document.createElement('canvas'); maskCtx = c.getContext('2d'); twin.append(c); stage.append(twin);
}
function drawMask() {
  const ratio = renderer.getPixelRatio(), c = maskCtx.canvas, W = Math.round(w / 2), H = Math.round(h / 2); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const own = chairs.map(x => x.mesh.material); chairs.forEach((x, i) => { flat[i].color.setScalar(smooth((x.taken - .3) / .4)); x.mesh.material = flat[i]; });
  floor.visible = false; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0x000000, 1); renderer.setViewport(0, 0, W / ratio, H / ratio);
  renderer.render(scene, camera); maskCtx.drawImage(canvas, 0, canvas.height - H, W, H, 0, 0, W, H);
  chairs.forEach((x, i) => { x.mesh.material = own[i]; }); floor.visible = true; renderer.setClearColor(0x000000, 0); renderer.setViewport(0, 0, w, h);
}

// Shaders compile in the background so the headline never stalls; the ring fades in when it is ready
canvas.style.cssText = 'opacity:0;transition:opacity .7s';
const maskScene = new THREE.Scene(); maskScene.add(new THREE.Mesh(geometry, flat[0]));
const ready = Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(maskScene, camera)]).catch(() => {});

const tmp = new THREE.Vector3();
let gaps = [], good = 0, bad = 0, raises = 2, drawn = 0;
function setLevel(n) { level = n; good = bad = 0; if (quality !== LEVELS[n].quality) { quality = LEVELS[n].quality; renderer.setPixelRatio(sharpness()); } root.dataset.chairs = n; }
function keepUp(ms) { // looks at 40 frames at a time
  if (ms > 600) return; gaps.push(ms); if (gaps.length < 40) return;
  const late = gaps.filter(g => g > 24).length, sorted = gaps.sort((a, b) => a - b), middle = sorted[20], capped = middle > 28 && middle < 36 && sorted[34] < middle * 1.3; gaps = [];
  if (capped) { if (!level) setLevel(1); return; } // a steady 30 is a power-saving limit, not a struggle
  if (late > 12) { good = 0; if (level < LEVELS.length - 1) setLevel(level + 1); else if (middle > 34 && ++bad > 3) try { localStorage.setItem('chairs-light', Date.now()); } catch (e) {} } // still struggling: pictures next time (index.html)
  else if (late < 3 && level && raises && ++good > 9) { raises--; setLevel(level - 1); } // the rush is over: go back up, twice at most
}
function frame(now, still) {
  if (!mode) return;
  if (!still && (document.hidden || box.getBoundingClientRect().bottom < 8)) { last = 0; setTimeout(() => requestAnimationFrame(frame), 150); return; } // out of sight: rest
  const L = LEVELS[level]; if (!still && last && now - pace > 0) keepUp(now - pace); pace = now;
  if (!still && last && ++drawn % L.every) { requestAnimationFrame(frame); return; }
  const dt = last ? Math.min(.05, (now - last) / 1000 || 0) : 0; last = now; const t = (now - start) / 1000;
  const small = box.clientWidth < 700, RADIUS = mode === 'm' && !small ? 2.95 : 2.5, SCALE = mode === 'm' && !small ? 1.4 : 2.1, OUTER = RADIUS + .38 * SCALE;
  const cw = box.clientWidth, ch = box.clientHeight;
  if (cw !== w || ch !== h) { w = cw; h = ch; renderer.setPixelRatio(sharpness()); renderer.setSize(w, h, false); camera.aspect = w / h; }
  const v = view(t), gather = calm ? 1 : 1 - Math.pow(1 - clamp((t - (mode === 'm' ? .1 : .7)) / 2.4), 4);
  if (!calm) spin += dt * (.11 + (1 - gather) * 1.5);
  ring.rotation.y = spin + (mode === 'k' ? q() * 2.4 : 0);
  const mx = parseFloat(root.style.getPropertyValue('--mx')) || 0, my = parseFloat(root.style.getPropertyValue('--my')) || 0;
  const tilt = clamp(v.tilt + my * 2.2, 8, 89.4) * Math.PI / 180, yaw = mx * .05;
  const worldW = 2 * OUTER * w / v.px, dist = worldW / (2 * Math.tan(FOV / 2 * Math.PI / 180) * camera.aspect);
  camera.position.set(Math.sin(yaw) * Math.cos(tilt) * dist, Math.sin(tilt) * dist, Math.cos(yaw) * Math.cos(tilt) * dist); camera.lookAt(0, 0, 0);
  camera.setViewOffset(w, h, (v.side || 0) * w, -v.shift * h, w, h); camera.updateMatrixWorld();

  // Who has arrived: K follows the scroll, L and M follow the clock
  if (!touched) chairs.forEach((c, i) => { const order = (i * 3) % COUNT, on = i !== ABSENT && (calm && mode !== 'k' || (mode === 'k' ? q() > .5 + order * .05 : t > (mode === 'l' ? 3 : 2.4) + order * .28)); setHere(i, on); });
  const r = RADIUS * mix(2.1, 1, gather);
  chairs.forEach((c, i) => {
    const a = c.angle, m = c.mesh; m.scale.setScalar(SCALE); m.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); m.rotation.y = a + Math.PI;
    const want = mode === 'k' && q() < .3 ? 1 : c.here ? 1 : 0; c.taken += (want - c.taken) * Math.min(1, dt * 5 + (calm ? 1 : 0)); m.material.color.lerpColors(WHITE, BLUE, c.taken);
    const b = seats[i]; if (!b) return;
    m.getWorldPosition(tmp); tmp.multiplyScalar(.95); tmp.y = .74 * SCALE; const d = tmp.distanceTo(camera.position); tmp.project(camera);
    const size = (mode === 'l' ? .47 : .43) * SCALE / (2 * Math.tan(FOV / 2 * Math.PI / 180) * d) * h;
    b.style.transform = `translate(${((tmp.x + 1) / 2 * w - size / 2).toFixed(1)}px, ${((1 - tmp.y) / 2 * h - size / 2).toFixed(1)}px)`; b.style.width = b.style.height = size.toFixed(1) + 'px'; b.style.zIndex = Math.round(1000 - d * 10);
  });
  if (twin) { twin.classList.toggle('live', calm || t > 2.9); if (q() < .22 && (still || calm || t > 2.7)) { const at = q(); if (still || drawn % (at === maskAt ? 2 * L.letters : L.letters) === 0) drawMask(); maskAt = at; } } // every other frame is enough while nobody scrolls
  renderer.shadowMap.autoUpdate = still || drawn % L.shadows === 0; renderer.render(scene, camera); if (!still) requestAnimationFrame(frame);
}

function attach(id) {
  const host = document.querySelector('#' + id + ' .ringbox'), was = mode;
  mode = host ? id : null; if (!host) return;
  box = host; box.prepend(canvas); w = h = 0; touched = false; start = performance.now(); spin = -.4; counter = document.querySelector('#' + id + ' .ringcount');
  const stage = box.closest('.stage'); if (id === 'k' && !twin && getComputedStyle(root).getPropertyValue('--twin')) makeTwin(stage);
  seats = [...box.querySelectorAll('.sit')]; chairs.forEach((c, i) => { c.here = false; c.taken = id === 'k' ? 1 : 0; if (seats[i]) { seats[i].setAttribute('aria-pressed', 'false'); seats[i].onclick = () => { touched = true; setHere(i, !c.here); }; } }); count();
  if (!was) Promise.all([ready, window.introDone]).then(() => { last = performance.now(); start = last - (window.introDone ? 500 : 0); requestAnimationFrame(now => { frame(now); canvas.style.opacity = 1; }); });
}
// The opening calls this while its logo stands still: one hidden frame, so the first visible one is already cheap
window.ringWarm = () => ready.then(turn).then(() => { last = start = performance.now(); frame(last, true); });
window.ringAttach = attach; document.querySelectorAll('#k.flat').forEach(el => el.classList.remove('flat'));
addEventListener('scroll', () => { if (mode === 'k' && scrollY < 40) touched = false; }, { passive: true });
attach((document.querySelector('.hero.on') || {}).id);
