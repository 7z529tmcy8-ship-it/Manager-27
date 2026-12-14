// Drehende 3D-Vorschau der eigenen Figur (eigener kleiner Renderer, nur solange der Editor offen ist).
import * as THREE from '../../vendor/three.module.min.js';
import { VB, makeMaterials } from './voxel.js';
import * as M from './models.js';

export function createPreview(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  r.setSize(canvas.clientWidth || 110, canvas.clientHeight || 150, false);
  r.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xcfeefb, 0x7a8a50, 1.3));
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.2); sun.position.set(2, 4, 3); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(26, (canvas.clientWidth || 110) / (canvas.clientHeight || 150), 0.1, 50);
  cam.position.set(0, 1.25, 5.4); cam.lookAt(0, 0.95, 0);
  const mats = makeMaterials();
  const ground = new VB(); ground.box(0, -1, 0, 10, 1, 10, 0x8a5a38); ground.box(0, -1.02, 0, 12, 1, 12, 0x6a4428);
  const base = ground.build(mats); scene.add(base);
  let fig = null, raf = 0, alive = true, spin = false;
  function set(look) {
    if (fig) { fig.traverse((o) => o.geometry?.dispose()); scene.remove(fig); }
    const b = new VB(); M.playerBody(b, look);
    b.at(-0.13, 0.75, 0); M.personLeg(b, M.playerPants(look)); b.at(0.13, 0.75, 0); M.personLeg(b, M.playerPants(look));
    fig = b.build(mats); scene.add(fig);
  }
  /** Pflanze einer Sorte statt Figur zeigen */
  function setPlant(st, locked = false) {
    spin = true;
    if (fig) { fig.traverse((o) => o.geometry?.dispose()); scene.remove(fig); }
    const b = new VB(); b.at(0, 0, 0, 0, 1); M.plantModel(b, st, 1, locked);
    fig = b.build(mats); fig.scale.setScalar(1.95 / (1.7 * 1.47 * st.h)); scene.add(fig);
  }
  const loop = (t) => { if (!alive) return; if (fig) fig.rotation.y = spin ? t / 2600 : Math.sin(t / 1400) * 0.7 + 0.35; base.rotation.y = fig?.rotation.y ?? 0; r.render(scene, cam); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  return { set, setPlant, dispose() { alive = false; cancelAnimationFrame(raf); r.dispose(); r.forceContextLoss(); } };
}
