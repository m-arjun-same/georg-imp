/* Hero: top-down 3D cars on the BREEZY stage. The car drives in from the
   right and stops in the middle; arrows/dots switch cars the same way.
   Drag to spin — it eases back to the flat top view on release. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const CARS = [
  { file: 'mclaren-senna.glb',                 name: 'McLaren Senna',       tag: 'CERAMIC COATING — DEEP GLOSS' },
  { file: 'lamborghini-gallardo-lp560.glb',    name: 'Lamborghini Gallardo', tag: 'FULL DETAIL — INSIDE & OUT' },
  { file: 'nissan-skyline-gtr-r35.glb',        name: 'Nissan GT-R R35',      tag: 'HAND WASH & DETAIL — BY HAND' }
];
const canvas = document.getElementById('heroCanvas');
const stage = document.getElementById('heroStage');
const nameEl = document.getElementById('carName');
const tagEl = document.getElementById('carTag');
const dotsEl = document.getElementById('heroDots');
CARS.forEach((c, i) => {
  const d = document.createElement('button');
  d.setAttribute('aria-label', c.name);
  if (i === 0) d.className = 'on';
  d.addEventListener('click', () => goTo(i));
  dotsEl.appendChild(d);
});
document.getElementById('heroPrev').addEventListener('click', () => goTo((idx - 1 + CARS.length) % CARS.length));
document.getElementById('heroNext').addEventListener('click', () => goTo((idx + 1) % CARS.length));

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.26;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
try {
  const hdr = await new RGBELoader().loadAsync('assets/studio.hdr');
  scene.environment = pmrem.fromEquirectangular(hdr).texture;
  hdr.dispose();
} catch (e) { /* ambient + key lights below still carry it */ }
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 7.6, 1.15);
camera.lookAt(0, 0, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.85));
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 9, 3); scene.add(key);

/* soft contact shadow */
const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 10, 128, 128, 126);
  grad.addColorStop(0, 'rgba(10,10,14,0.42)'); grad.addColorStop(1, 'rgba(10,10,14,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
})();
const shadow = new THREE.Mesh(
  new THREE.PlaneGeometry(6.4, 3.4),
  new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
);
shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01;
scene.add(shadow);

function polish(obj, tint) {
  obj.traverse(o => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (!m) return;
      m.envMapIntensity = 1.12;
      if ('clearcoat' in m && m.clearcoat > 0) { m.clearcoatRoughness = 0.06; if (m.roughness > 0.32) m.roughness = 0.32; }
    });
  });
  if (tint) obj.traverse(o => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (m && m.name === tint.name && m.color) m.color.setRGB(...tint.rgb);
    });
  });
}
const TINTS = { 'lamborghini-gallardo-lp560.glb': { name: 'gallardo_paint.001', rgb: [0.9, 0.1, 0.005] } };

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const groups = [];
let idx = 0, anim = null, dragOff = 0, dragTarget = 0;

async function loadCar(i) {
  const gltf = await loader.loadAsync('assets/cars/' + CARS[i].file);
  const obj = gltf.scene;
  polish(obj, TINTS[CARS[i].file]);
  if (CARS[i].file.includes('gtr')) obj.traverse(o => {
    if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m) m.envMapIntensity = 0.85; });
  });
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const s = 5.15 / Math.max(size.x, size.z);
  obj.scale.setScalar(s);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.set(-c.x * s, -box.min.y * s, -c.z * s);
  const g = new THREE.Group();
  g.add(obj);
  g.userData.base = (size.z >= size.x ? Math.PI / 2 : 0) + Math.PI; /* length across X, nose left */
  g.rotation.y = g.userData.base;
  g.visible = false;
  scene.add(g);
  groups[i] = g;
  return g;
}
const first = await loadCar(0);
first.visible = true;
/* warm-up: compile shaders + upload textures while the site loader still
   covers the screen, so the drive-in never stutters on first frames */
renderer.compile(scene, camera);
renderer.render(scene, camera);
first.position.x = 13;
/* start the drive-in as the loader curtain lifts, not before */
if (window.__siteLoaded) await Promise.race([window.__siteLoaded, new Promise(r => setTimeout(r, 1600))]);
anim = { obj: first, from: 13, to: 0, t: 0, dur: 2.3, spin: 0.5 };
/* the other cars load only after the intro is over — parsing them mid-drive-in caused the lag */
CARS.forEach((_, i) => { if (i) setTimeout(() => loadCar(i), 3400 + 2600 * i); });

function goTo(i) {
  if (i === idx) return;
  if (anim && anim.obj) { anim.obj.position.x = 0; anim.obj.rotation.y = anim.obj.userData.base; anim = null; }
  if (anim) return;
  const next = groups[i];
  if (!next) return;
  const cur = groups[idx];
  idx = i;
  nameEl.textContent = CARS[i].name;
  tagEl.textContent = CARS[i].tag;
  [...dotsEl.children].forEach((d, j) => d.classList.toggle('on', j === i));
  anim = { out: cur, in: next, t: 0 };
  next.visible = true;
  next.position.x = 13;
}

/* drag to spin */
let dragging = false, lastX = 0;
canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (dragging) { dragTarget += (e.clientX - lastX) * 0.008; lastX = e.clientX; } });
addEventListener('pointerup', () => { dragging = false; dragTarget = 0; });

function resize() {
  const r = stage.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  camera.updateProjectionMatrix();
}
resize(); addEventListener('resize', resize);

let visible = true;
new IntersectionObserver(en => visible = en[0].isIntersecting, { threshold: 0.03 }).observe(stage);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeIn = t => t * t * t;
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  if (!visible) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  if (anim && anim.obj) {           /* drive-in */
    anim.t += dt / anim.dur;
    const e = easeOut(Math.min(anim.t, 1));
    anim.obj.position.x = anim.from + (anim.to - anim.from) * e;
    anim.obj.rotation.y = anim.obj.userData.base + (1 - e) * anim.spin + dragOff;
    if (anim.t >= 1) anim = null;
  } else if (anim && anim.out) {    /* switch: out left, in from right */
    anim.t += dt / 0.75;
    const t = Math.min(anim.t, 1);
    if (t < 0.45) {
      anim.out.position.x = -13 * easeIn(t / 0.45);
    } else {
      anim.out.visible = false;
      const e = easeOut((t - 0.45) / 0.55);
      anim.in.position.x = 13 * (1 - e);
      anim.in.rotation.y = anim.in.userData.base + (1 - e) * 0.4 + dragOff;
    }
    if (t >= 1) { anim.in.position.x = 0; anim = null; }
  } else {
    const cur = groups[idx];
    if (cur) cur.rotation.y = cur.userData.base + dragOff;
  }
  dragOff += (dragTarget - dragOff) * 0.08;
  shadow.position.x = groups[idx] ? groups[idx].position.x : 0;
  renderer.render(scene, camera);
});
