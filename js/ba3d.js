/* Before/After (Carithom reference): renders the GT-R in pure side profile
   twice — full gloss for AFTER, dulled for BEFORE — into the two split layers. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

try {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(1760, 1000, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    const hdr = await new RGBELoader().loadAsync('assets/studio.hdr');
    scene.environment = pmrem.fromEquirectangular(hdr).texture;
    hdr.dispose();
  } catch (e) { /* lights below still carry it */ }
  const camera = new THREE.PerspectiveCamera(27, 1760 / 1000, 0.1, 100);
  camera.position.set(0, 0.66, 8.4);
  camera.lookAt(0, 0.44, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 8, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff2e0, 1.0); rim.position.set(-6, 3, 5); scene.add(rim);

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync('assets/cars/nissan-skyline-gtr-r35.glb');
  const obj = gltf.scene;
  obj.traverse(o => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (!m) return;
      m.envMapIntensity = 0.9;
      if ('clearcoat' in m && m.clearcoat > 0) { m.clearcoatRoughness = 0.06; if (m.roughness > 0.32) m.roughness = 0.32; }
    });
  });
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const s = 6.6 / Math.max(size.x, size.z);
  obj.scale.setScalar(s);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.set(-c.x * s, -box.min.y * s, -c.z * s);
  const group = new THREE.Group();
  group.add(obj);
  group.rotation.y = size.z >= size.x ? Math.PI / 2 : 0; /* length on X — pure side profile */
  scene.add(group);

  renderer.render(scene, camera);
  document.getElementById('caAfterImg').src = renderer.domElement.toDataURL('image/png');

  obj.traverse(o => { /* the BEFORE pass — same car, tired paint, flat light */
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (!m || !('color' in m)) return;
      const col = m.color; const lum = 0.299 * col.r + 0.587 * col.g + 0.114 * col.b;
      col.setScalar(Math.max(0.03, lum * 0.42));
      if ('roughness' in m) m.roughness = 0.95;
      if ('metalness' in m) m.metalness = 0.05;
      if ('clearcoat' in m) m.clearcoat = 0;
      m.envMapIntensity = 0.1;
    });
  });
  renderer.render(scene, camera);
  document.getElementById('caBeforeImg').src = renderer.domElement.toDataURL('image/png');
  renderer.dispose();
} catch (e) { /* fallback photos stay in place */ }
