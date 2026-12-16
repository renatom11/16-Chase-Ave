import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { makeMaterials, markerTexture } from './textures.js';
import { buildHouse } from './house.js';
import { buildLot } from './lot.js';
import { fx, fz, PX_PER_FT, ORIGIN, ROOMS, PHOTOS, BLOCKS, DECK, PORCH } from './plan.js';

const $ = (id) => document.getElementById(id);
const coarse = window.matchMedia('(pointer: coarse)').matches;
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.8;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#cfe0ee', 260, 1300);

// Physical sky. It is the backdrop and, prefiltered, the ambient light and
// reflections for every surface.
const sunDir = new THREE.Vector3(-38, 55, 42).normalize();
const sky = new Sky();
sky.scale.setScalar(4000);
Object.assign(sky.material.uniforms.turbidity, { value: 1.6 });
Object.assign(sky.material.uniforms.rayleigh, { value: 2.4 });
Object.assign(sky.material.uniforms.mieCoefficient, { value: 0.002 });
Object.assign(sky.material.uniforms.mieDirectionalG, { value: 0.82 });
sky.material.uniforms.sunPosition.value.copy(sunDir);
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(sky);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;
  scene.environmentIntensity = 0.3;
  pmrem.dispose();
}
scene.add(sky);

const camera = new THREE.PerspectiveCamera(60, 1, 0.2, 2200);
camera.rotation.order = 'YXZ';

scene.add(new THREE.HemisphereLight('#e6f1ff', '#8c8a6c', 0.4));
const sun = new THREE.DirectionalLight('#fff0d2', 4.4);
sun.position.copy(sunDir).multiplyScalar(140).add(new THREE.Vector3(6, 0, -8));
sun.target.position.set(6, 0, -8);
sun.castShadow = true;
sun.shadow.mapSize.set(coarse ? 2048 : 4096, coarse ? 2048 : 4096);
sun.shadow.radius = 2.5;
Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 100, bottom: -100, near: 1, far: 320 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.06;
scene.add(sun, sun.target);

const M = makeMaterials();
const { roof, colliders, wallLines } = buildHouse(scene, M);
buildLot(scene, M, colliders);

// ---------- photo markers ----------
const markerMat = new THREE.SpriteMaterial({ map: markerTexture(), depthWrite: false });
const markers = [];
for (const p of PHOTOS) {
  if (!p.at) continue;
  const s = new THREE.Sprite(markerMat);
  s.position.set(fx(p.at[0]), 4.9, fz(p.at[1]));
  s.scale.setScalar(0.8);
  s.userData.photo = p;
  scene.add(s);
  markers.push(s);
}

// ---------- state ----------
const CENTER = new THREE.Vector3(fx(770), 0, fz(280));
const orbit = new OrbitControls(camera, canvas);
orbit.target.copy(CENTER);
orbit.maxPolarAngle = Math.PI / 2 - 0.06;
orbit.minDistance = 12;
orbit.maxDistance = 230;
orbit.enableDamping = true;

const me = { x: fx(600), z: fz(330), yaw: Math.PI, pitch: 0, base: 0 };
let mode = 'doll';
const EYE = 5.35, RADIUS = 0.55;

const hint = $('hint');
document.body.classList.toggle('touch', coarse);

function setMode(next, keepRoof) {
  mode = next;
  document.body.classList.toggle('walk', mode === 'walk');
  $('btn-walk').setAttribute('aria-pressed', mode === 'walk');
  $('btn-doll').setAttribute('aria-pressed', mode === 'doll');
  orbit.enabled = mode === 'doll';
  if (!keepRoof) setRoof(mode === 'walk');
  if (mode === 'doll') {
    camera.fov = 45;
    const far = Math.max(1, 1.3 / camera.aspect); // pull back on tall phone screens
    camera.position.set(CENTER.x - 10 * far, 62 * far, CENTER.z + 70 * far);
    orbit.target.copy(CENTER);
    orbit.update();
    hint.textContent = 'Drag to orbit, scroll or pinch to zoom. Pick a camera marker or a photo to stand where it was taken.';
  } else {
    camera.fov = 72;
    hint.textContent = coarse
      ? 'Drag to look around. Use the pad to walk. Tap the plan to jump to a room.'
      : 'Click the view to take the mouse, then move it to look. W A S D to walk, Shift to hurry, Esc to get the mouse back.';
  }
  if (mode !== 'walk' && document.pointerLockElement) document.exitPointerLock();
  camera.updateProjectionMatrix();
}
function setRoof(on) {
  roof.visible = on;
  $('btn-roof').setAttribute('aria-pressed', on);
}
$('btn-walk').onclick = () => setMode('walk');
$('btn-doll').onclick = () => setMode('doll');
$('btn-roof').onclick = () => setRoof(!roof.visible);

// ---------- high detail: ambient occlusion pass ----------
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const ao = new GTAOPass(scene, camera, 1, 1);
ao.updateGtaoMaterial({ radius: 1.5, distanceExponent: 1.6, thickness: 1, scale: 1.1, samples: 24, screenSpaceRadius: false });
ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 14, rings: 3, samples: 16 });
ao.blendIntensity = 0.8;
// Keep glass, the sky and the photo markers out of the occlusion pass.
ao.overrideVisibility = function () {
  const cache = this._visibilityCache;
  this.scene.traverse((o) => {
    cache.set(o, o.visible);
    if (o.isPoints || o.isLine || o.isSprite || o === sky || (o.material && o.material.transparent)) o.visible = false;
  });
};
composer.addPass(ao);
composer.addPass(new OutputPass());
let detail = !coarse;
function setDetail(on) {
  detail = on;
  $('btn-detail').setAttribute('aria-pressed', on);
}
$('btn-detail').onclick = () => setDetail(!detail);
setDetail(detail);

function standAt(px, py, lookPx) {
  me.x = fx(px); me.z = fz(py);
  if (lookPx) me.yaw = Math.atan2(-(fx(lookPx[0]) - me.x), -(fz(lookPx[1]) - me.z));
  me.pitch = -0.04;
  me.base = baseAt(me.x, me.z);
  if (mode !== 'walk') setMode('walk');
}

// ---------- photos ----------
const strip = $('strip'), shot = $('shot'), shotImg = $('shot-img');
function setSrc(img, p) {
  img.onerror = () => { img.onerror = null; img.src = p.remote; };
  img.src = p.local;
}
let current = null;
function showPhoto(p) {
  current = p;
  setSrc(shotImg, p);
  shotImg.alt = p.title;
  $('shot-cap').textContent = p.at ? `${p.title}. You are standing roughly where it was taken.` : p.title;
  shot.classList.add('open');
  shot.classList.toggle('big', !p.at);
  $('shot-big').textContent = shot.classList.contains('big') ? 'Shrink' : 'Enlarge';
  for (const b of strip.children) b.setAttribute('aria-current', b.dataset.n === String(p.n));
  if (p.at) standAt(p.at[0], p.at[1], p.look);
}
$('shot-close').onclick = () => { shot.classList.remove('open', 'big'); current = null; for (const b of strip.children) b.removeAttribute('aria-current'); };
$('shot-big').onclick = () => { $('shot-big').textContent = shot.classList.toggle('big') ? 'Shrink' : 'Enlarge'; };
PHOTOS.forEach((p) => {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.n = p.n; b.title = p.title;
  const img = document.createElement('img');
  img.alt = p.title; img.loading = 'lazy';
  setSrc(img, p);
  const tag = document.createElement('span');
  tag.className = 'tag'; tag.textContent = p.at ? 'Stand here' : 'View';
  b.append(img, tag);
  b.onclick = () => showPhoto(p);
  strip.append(b);
});

// ---------- look and move ----------
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('shot-close').click(); return; }
  if (mode !== 'walk') return;
  keys.add(e.code);
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

// Mouse look: clicking the view captures the pointer; Esc releases it.
let locked = false, wantLock = false;
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  document.body.classList.toggle('locked', locked);
  if (!locked) keys.clear();
});
document.addEventListener('mousemove', (e) => {
  if (!locked || mode !== 'walk') return;
  me.yaw -= e.movementX * 0.0023;
  me.pitch = Math.max(-1.35, Math.min(1.35, me.pitch - e.movementY * 0.0023));
});
canvas.addEventListener('click', () => {
  if (!wantLock) return;
  wantLock = false;
  try {
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => document.body.classList.add('nolock'));
  } catch { document.body.classList.add('nolock'); }
});

let drag = null;
const ray = new THREE.Raycaster();
canvas.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
  canvas.classList.add('dragging');
  if (mode === 'walk') canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  if (mode === 'walk' && !locked) {
    me.yaw += dx * 0.0045;
    me.pitch = Math.max(-1.2, Math.min(1.2, me.pitch + dy * 0.0045));
  }
});
const endDrag = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  canvas.classList.remove('dragging');
  if (drag.moved < 6 && e.type === 'pointerup') {
    const r = canvas.getBoundingClientRect();
    // With the mouse captured, the crosshair in the middle of the view does the pointing.
    const aim = locked ? new THREE.Vector2(0, 0) : new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(aim, camera);
    const hit = ray.intersectObjects(markers.filter((m) => m.visible))[0];
    if (hit) showPhoto(hit.object.userData.photo);
    else if (mode === 'walk' && !locked && e.pointerType === 'mouse') wantLock = true;
  }
  drag = null;
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

const stick = $('stick'), knob = stick.firstElementChild, pad = { x: 0, y: 0 };
const stickMove = (e) => {
  const r = stick.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  pad.x = x; pad.y = y;
  knob.style.transform = `translate(${x * 30}px, ${y * 30}px)`;
};
stick.addEventListener('pointerdown', (e) => { stick.setPointerCapture(e.pointerId); stickMove(e); });
stick.addEventListener('pointermove', (e) => { if (stick.hasPointerCapture(e.pointerId)) stickMove(e); });
const stickEnd = () => { pad.x = pad.y = 0; knob.style.transform = ''; };
stick.addEventListener('pointerup', stickEnd);
stick.addEventListener('pointercancel', stickEnd);

const inRect = (r, px, py) => px >= r[0] && px <= r[1] && py >= r[2] && py <= r[3];
const toPx = (x, z) => [x * PX_PER_FT + ORIGIN[0], z * PX_PER_FT + ORIGIN[1]];
function baseAt(x, z) {
  const [px, py] = toPx(x, z);
  if (BLOCKS.some((r) => inRect(r, px, py))) return 0;
  if (inRect(DECK, px, py) || inRect([682, 838, 190, 281], px, py)) return -0.12;
  if (inRect(PORCH, px, py)) return -0.46;
  return -0.6;
}
function collide() {
  for (let pass = 0; pass < 3; pass++) for (const c of colliders) {
    const nx = Math.max(c.x0, Math.min(me.x, c.x1)), nz = Math.max(c.z0, Math.min(me.z, c.z1));
    const dx = me.x - nx, dz = me.z - nz, d2 = dx * dx + dz * dz;
    if (d2 >= RADIUS * RADIUS) continue;
    if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (RADIUS - d) / d; me.x += dx * k; me.z += dz * k; }
    else {
      const out = [me.x - c.x0, c.x1 - me.x, me.z - c.z0, c.z1 - me.z], i = out.indexOf(Math.min(...out));
      if (i === 0) me.x = c.x0 - RADIUS; else if (i === 1) me.x = c.x1 + RADIUS; else if (i === 2) me.z = c.z0 - RADIUS; else me.z = c.z1 + RADIUS;
    }
  }
  me.x = Math.max(-260, Math.min(180, me.x)); me.z = Math.max(-135, Math.min(212, me.z));
}
function step(dt) {
  let f = 0, s = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
  if (keys.has('KeyD')) s += 1;
  if (keys.has('KeyA')) s -= 1;
  if (keys.has('ArrowLeft') || keys.has('KeyQ')) me.yaw += 1.9 * dt;
  if (keys.has('ArrowRight') || keys.has('KeyE')) me.yaw -= 1.9 * dt;
  f -= pad.y; s += pad.x;
  const l = Math.hypot(f, s);
  if (l > 0.01) {
    const v = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 11 : 6) * dt / Math.max(1, l);
    const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw);
    // Take the move in short hops so a fast frame cannot skip through a wall.
    const hops = Math.ceil((v * l) / 0.3);
    for (let i = 0; i < hops; i++) {
      me.x += ((-sin * f + cos * s) * v) / hops;
      me.z += ((-cos * f - sin * s) * v) / hops;
      collide();
    }
  }
  me.base += (baseAt(me.x, me.z) - me.base) * Math.min(1, dt * 10);
  camera.position.set(me.x, me.base + EYE, me.z);
  camera.rotation.set(me.pitch, me.yaw, 0);
}

// ---------- plan ----------
const map = $('map'), mctx = map.getContext('2d');
const MB = [225, 1315, -45, 865];
let ms = 1, mox = 0, moy = 0;
function sizeMap() {
  const r = map.getBoundingClientRect(), d = Math.min(window.devicePixelRatio, 2);
  map.width = Math.round(r.width * d); map.height = Math.round(r.height * d);
  ms = Math.min(map.width / (MB[1] - MB[0]), map.height / (MB[3] - MB[2]));
  mox = (map.width - (MB[1] - MB[0]) * ms) / 2 - MB[0] * ms;
  moy = (map.height - (MB[3] - MB[2]) * ms) / 2 - MB[2] * ms;
}
const mx = (px) => px * ms + mox, my = (py) => py * ms + moy;
function drawMap() {
  const g = mctx, d = map.width / map.getBoundingClientRect().width || 1;
  g.clearRect(0, 0, map.width, map.height);
  const here = toPx(me.x, me.z);
  for (const r of ROOMS) {
    const active = mode === 'walk' && inRect(r.r, here[0], here[1]);
    g.fillStyle = active ? 'rgba(127,178,230,0.45)' : r.outdoor ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.16)';
    g.fillRect(mx(r.r[0]), my(r.r[2]), (r.r[1] - r.r[0]) * ms, (r.r[3] - r.r[2]) * ms);
  }
  g.lineCap = 'butt';
  for (const w of wallLines) {
    const c = w.c * PX_PER_FT + (w.axis === 'h' ? ORIGIN[1] : ORIGIN[0]);
    const conv = (u) => u * PX_PER_FT + (w.axis === 'h' ? ORIGIN[0] : ORIGIN[1]);
    const spans = []; let cur = w.a;
    for (const [g0, g1] of w.gaps) { spans.push([cur, g0]); cur = g1; }
    spans.push([cur, w.b]);
    g.strokeStyle = '#f2efe6'; g.lineWidth = 2 * d;
    for (const [u0, u1] of spans) {
      g.beginPath();
      if (w.axis === 'h') { g.moveTo(mx(conv(u0)), my(c)); g.lineTo(mx(conv(u1)), my(c)); }
      else { g.moveTo(mx(c), my(conv(u0))); g.lineTo(mx(c), my(conv(u1))); }
      g.stroke();
    }
  }
  for (const p of PHOTOS) {
    if (!p.at) continue;
    g.fillStyle = current === p ? '#ffffff' : 'rgba(127,178,230,0.9)';
    g.beginPath(); g.arc(mx(p.at[0]), my(p.at[1]), 2.6 * d, 0, 7); g.fill();
  }
  if (mode === 'walk') {
    g.save();
    g.translate(mx(here[0]), my(here[1])); g.rotate(-me.yaw);
    g.fillStyle = '#ffd166'; g.strokeStyle = '#0e2135'; g.lineWidth = 1 * d;
    g.beginPath(); g.moveTo(0, -8 * d); g.lineTo(5.5 * d, 6 * d); g.lineTo(0, 3 * d); g.lineTo(-5.5 * d, 6 * d); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  const room = mode === 'walk' ? ROOMS.find((r) => inRect(r.r, here[0], here[1])) : null;
  const label = mode === 'doll' ? 'Whole cottage' : room ? room.name : 'Yard';
  const text = room ? `${label} <span>${room.dims}</span>` : label;
  if ($('room').dataset.t !== text) { $('room').dataset.t = text; $('room').innerHTML = text; }
}
map.addEventListener('click', (e) => {
  const r = map.getBoundingClientRect(), d = map.width / r.width;
  const px = ((e.clientX - r.left) * d - mox) / ms, py = ((e.clientY - r.top) * d - moy) / ms;
  standAt(px, py);
  collide();
});

// ---------- loop ----------
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  sizeMap();
}
addEventListener('resize', resize);
resize();
setMode('doll');

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (mode === 'walk') {
    step(dt);
    for (const m of markers) m.visible = Math.hypot(m.position.x - me.x, m.position.z - me.z) > 7;
  } else {
    orbit.update();
    for (const m of markers) m.visible = true;
  }
  if (detail) composer.render(); else renderer.render(scene, camera);
  drawMap();
});

window.__tour = { isLocked: () => locked, standAt, setMode, setRoof, setDetail, showPhoto, PHOTOS, me };
