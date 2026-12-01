/* Scan section: GT-R in rear three-quarter (as the reference), turning
   slowly with scroll while the DOM scan runs beside it. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const stage = document.getElementById('scanStage');
const canvas = document.getElementById('scanCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
try {
  const hdr = await new RGBELoader().loadAsync('assets/studio.hdr');
  scene.environment = pmrem.fromEquirectangular(hdr).texture;
  hdr.dispose();
} catch (e) { /* lights below still carry it */ }
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
camera.position.set(4.6, 1.55, 4.2);
camera.lookAt(0, 0.42, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.7));
const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 9, 4); scene.add(key);
const rim = new THREE.DirectionalLight(0xff6a50, 1.1); rim.position.set(-6, 4, -6); scene.add(rim);

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const gltf = await loader.loadAsync('assets/cars/nissan-skyline-gtr-r35.glb');
const obj = gltf.scene;
obj.traverse(o => {
  if (!o.isMesh) return;
  (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
    if (!m) return;
    m.envMapIntensity = 0.85;
    if ('clearcoat' in m && m.clearcoat > 0) { m.clearcoatRoughness = 0.06; if (m.roughness > 0.32) m.roughness = 0.32; }
  });
});
const box = new THREE.Box3().setFromObject(obj);
const size = box.getSize(new THREE.Vector3());
const s = 5.1 / Math.max(size.x, size.z);
obj.scale.setScalar(s);
const c = box.getCenter(new THREE.Vector3());
obj.position.set(-c.x * s, -box.min.y * s, -c.z * s);
const group = new THREE.Group();
group.add(obj);
const baseRot = (size.z >= size.x ? Math.PI / 2 : 0) + 2.45; /* rear three-quarter */
group.rotation.y = baseRot;
scene.add(group);

function resize() {
  const r = stage.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  camera.updateProjectionMatrix();
}
resize(); addEventListener('resize', resize);
let visible = false;
new IntersectionObserver(en => visible = en[0].isIntersecting, { threshold: 0.04 }).observe(stage);
renderer.setAnimationLoop(() => {
  if (!visible) return;
  const r = stage.getBoundingClientRect();
  const prog = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
  group.rotation.y = baseRot + prog * 1.15;
  renderer.render(scene, camera);
});
