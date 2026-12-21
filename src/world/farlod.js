// Fernansicht (LOD): Aus großer Höhe werden alle festen Bauteile einer Gruppe je Material zu EINEM Mesh
// zusammengefasst. Spart auf dem Handy hunderte Zeichenaufrufe in der Übersicht.
// Funktionsweise mit Kamera-Ebenen, damit niemand anderes Sichtbarkeiten verändert:
//   Ebene 0 = normal, Ebene 2 = nur Fernansicht (zusammengefasste Kopie), Ebene 3 = nur Nahansicht (Originale).
// Fest = Mesh, dessen Vorfahren alle unbewegt sind (keine Position/Drehung) – Bewegtes bleibt immer echt.
import * as THREE from '../../vendor/three.module.min.js';

export const LAYER_FAR = 2, LAYER_NEAR = 3;
const MIN_R = 1.2;   // ganz kleine Teile (Schilder, Blumentöpfe) fallen in der Fernansicht weg
const CELL = 200;   // Kopie in Kacheln teilen, damit Sicht- und Schattenkamera Unsichtbares weglassen

const isIdentity = (o) => o.position.x === 0 && o.position.y === 0 && o.position.z === 0 && o.rotation.x === 0 && o.rotation.y === 0 && o.rotation.z === 0 && o.scale.x === 1 && o.scale.y === 1 && o.scale.z === 1;

export function createFarLod(parent, root) {
  const far = new THREE.Group(); far.name = 'fernansicht'; parent.add(far);
  let moved = [], ready = false;

  function staticMesh(o) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.material.visible === false || o.userData.noFar) return false;
    const g = o.geometry; if (!g.index || !g.attributes.normal || !g.attributes.color || g.morphAttributes?.position) return false;
    for (let a = o; a && a !== root; a = a.parent) { if (!a.visible || !isIdentity(a) || a.userData.noFar) return false; }
    return true;
  }

  function clear() {
    for (const o of moved) o.layers.set(0);
    moved = [];
    for (const m of far.children) m.geometry.dispose();
    far.clear(); ready = false;
  }

  function build() {
    clear();
    const byMat = new Map();
    root.traverse((o) => {
      if (!staticMesh(o)) return;
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      moved.push(o); o.layers.set(LAYER_NEAR);                       // Original nur noch in der Nähe
      if (g.boundingSphere.radius < MIN_R) return;                    // zu klein für die Ferne
      const c = g.boundingSphere.center, key = Math.floor(c.x / CELL) + ':' + Math.floor(c.z / CELL);
      let M = byMat.get(o.material); if (!M) byMat.set(o.material, (M = new Map()));
      let L = M.get(key); if (!L) M.set(key, (L = []));
      L.push(g);
    });
    for (const [mat, cells] of byMat) for (const list of cells.values()) {
      let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
      const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 3), col = new Uint8Array(nv * 3), idx = new Uint32Array(ni);
      let v = 0, i = 0;
      for (const g of list) {
        const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, I = g.index.array, n = g.attributes.position.count;
        pos.set(P.subarray(0, n * 3), v * 3);
        for (let k = 0; k < n * 3; k++) { nor[v * 3 + k] = Math.round(N[k] * 127); col[v * 3 + k] = Math.round(Math.min(1, Math.max(0, C[k])) * 255); }
        for (let k = 0; k < I.length; k++) idx[i + k] = I[k] + v;
        v += n; i += I.length;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, mat); m.layers.set(LAYER_FAR);
      m.castShadow = !mat.transparent && !(mat.emissive && mat.emissive.r + mat.emissive.g + mat.emissive.b > 0); m.receiveShadow = true;
      far.add(m);
    }
    ready = true;
  }

  return {
    /** Fernansicht bei Bedarf bauen (nur wenn sie gebraucht wird) */
    ensure() { if (!ready) build(); },
    /** Nach Umbauten: Kopie verwerfen, beim nächsten Bedarf neu bauen */
    invalidate() { if (ready) clear(); },
    get ready() { return ready; },
  };
}

/** Kamera auf Nah- oder Fernansicht schalten (Ebene 1 = kleine Figuren, nur nah) */
export function setFarView(camera, far, figures = !far) {
  camera.layers.set(0);
  camera.layers.enable(far ? LAYER_FAR : LAYER_NEAR);
  if (figures) camera.layers.enable(1);
}
