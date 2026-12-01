/* Packages: the three showcase cars top-down in one stage (Senna / GT-R /
   Gallardo), cobalt glow pools, staggered drive-in when the section arrives. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const canvas = document.getElementById('packCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
try {
  const hdr = await new RGBELoader().loadAsync('assets/studio.hdr');
  scene.environment = pmrem.fromEquirectangular(hdr).texture;
  hdr.dispose();
} catch (e) { /* lights below still carry it */ }
const camera = new THREE.PerspectiveCamera(33, 2, 0.1, 100);
camera.position.set(0, 9.6, 1.6);
camera.lookAt(0, 0, 0.15);
scene.add(new THREE.AmbientLight(0xffffff, 0.75));
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(5, 10, 3); scene.add(key);

/* cobalt glow pool texture */
function glowTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  gr.addColorStop(0, 'rgba(40,60,255,0.55)'); gr.addColorStop(0.55, 'rgba(0,2,204,0.28)'); gr.addColorStop(1, 'rgba(0,2,204,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(cv);
}
const glow = glowTex();

const FILES = [
  { file: 'mclaren-senna.glb', x: -5.1 },
  { file: 'nissan-skyline-gtr-r35.glb', x: 0 },
  { file: 'lamborghini-gallardo-lp560.glb', x: 5.1 }
];
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const groups = [];
for (const c of FILES) {
  try {
    const gltf = await loader.loadAsync('assets/cars/' + c.file);
    const obj = gltf.scene;
    obj.traverse(o => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
        if (!m) return;
        m.envMapIntensity = c.file.includes('gtr') ? 0.85 : 1.05;
        if ('clearcoat' in m && m.clearcoat > 0) { m.clearcoatRoughness = 0.06; if (m.roughness > 0.32) m.roughness = 0.32; }
        if (c.file.includes('gallardo') && m.name === 'gallardo_paint.001' && m.color) m.color.setRGB(0.9, 0.1, 0.005);
      });
    });
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const s = 5.35 / Math.max(size.x, size.z);
    obj.scale.setScalar(s);
    const ctr = box.getCenter(new THREE.Vector3());
    obj.position.set(-ctr.x * s, -box.min.y * s, -ctr.z * s);
    const g = new THREE.Group();
    g.add(obj);
    g.rotation.y = (size.z >= size.x ? Math.PI / 2 : 0) + Math.PI; /* top-down, nose left — same as hero */
    g.position.x = c.x + 17;
    g.userData.targetX = c.x;
    scene.add(g);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.1, 40),
      new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(c.x, 0.02, 0);
    scene.add(disc);
    groups.push(g);
  } catch (e) { /* a missing car leaves its glow out too */ }
}

function resize() {
  const r = canvas.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  camera.updateProjectionMatrix();
}
resize(); addEventListener('resize', resize);

let visible = false, startT = -1;
new IntersectionObserver(en => { visible = en[0].isIntersecting; }, { threshold: 0.12 }).observe(canvas);
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  if (!visible) return;
  const t = clock.getElapsedTime();
  if (startT < 0) startT = t;
  groups.forEach((g, i) => {
    const lt = Math.min(1, Math.max(0, (t - startT - i * 0.28) / 1.9));
    const e = 1 - Math.pow(1 - lt, 3);
    g.position.x = g.userData.targetX + (1 - e) * 17;
  });
  renderer.render(scene, camera);
});
