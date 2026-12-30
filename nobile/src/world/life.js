// Leben in der Welt: Küstenzug, Lieferwagen auf der Straße, Möwen.
import * as THREE from '../../../vendor/three.module.min.js';
import { VB } from '../../../src/world/voxel.js';
import { MAP, HALF, heightAt } from './map.js';
import * as M from './models.js';

export function createLife(mats, scene) {
  const root = new THREE.Group(); scene.add(root);
  const one = (fn, ...a) => { const b = new VB(); b.at(0, 0, 0, 0, 0.25); fn(b, ...a); return b.build(mats); };
  // Zug: drei Wagen fahren hin und her, im Tunnel verschwinden sie im Berg
  let train = null;
  if (MAP.rail.length) {
    train = new THREE.Group(); for (let k = 0; k < 3; k++) { const c = one(M.trainCar, k === 0); c.position.x = -k * 14.6; train.add(c); } root.add(train);
  }
  // Lieferwagen pendelt zwischen Hof und Dorf
  const van = one(M.threeWheeler, 0x5a8aa8); root.add(van);
  const road = MAP.roadPts, segs = []; let total = 0;
  for (let i = 0; i < road.length - 1; i++) { const L = Math.hypot(road[i + 1][0] - road[i][0], road[i + 1][1] - road[i][1]); segs.push(L); total += L; }
  const along = (d) => { d = Math.max(0, Math.min(total - 0.01, d)); for (let i = 0; i < segs.length; i++) { if (d <= segs[i]) { const t = d / segs[i], a = road[i], b = road[i + 1]; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dir: Math.atan2(b[0] - a[0], b[1] - a[1]) }; } d -= segs[i]; } return { x: road.at(-1)[0], z: road.at(-1)[1], dir: 0 }; };
  // Möwen kreisen über der Bucht
  const gulls = []; for (let k = 0; k < 7; k++) { const g = one((b) => { b.box(0, 0, 0, 1.2, 0.6, 2.2, 0xf2f2f0); b.box(0, 0.3, 0, 6, 0.2, 1.2, 0xe8e8e8); b.box(0, 0.4, 0, 1.2, 0.2, 1, 0x6a6a6a); }); g.userData = { r: 20 + k * 7, s: 0.2 + k * 0.03, ph: k * 1.7, y: 18 + k * 3 }; root.add(g); gulls.push(g); }
  const bay = MAP.id === 'riviera' ? { x: -50, z: 40 } : { x: 110, z: 100 };
  return {
    update(dt, t, night, s) {
      if (train) {
        const per = 70, ph = (t % per) / per, dirR = ph < 0.5, k = dirR ? ph * 2 : (1 - ph) * 2, x = -HALF - 40 + k * (HALF * 2 + 80); train.visible = Math.abs(x) < HALF - 4;
        train.position.set(x, MAP.W.rail.y + 0.2, MAP.W.rail.z(Math.max(-HALF, Math.min(HALF, x))));
        train.rotation.y = dirR ? 0 : Math.PI;
      }
      if (road.length > 1) { const per = 40, ph = (t % per) / per, k = ph < 0.5 ? ph * 2 : (1 - ph) * 2, p = along(k * total); van.position.set(p.x, heightAt(p.x, p.z), p.z); van.rotation.y = p.dir + (ph < 0.5 ? 0 : Math.PI); van.visible = s.hour > 6 && s.hour < 21; }
      for (const g of gulls) { const u = g.userData, a = t * u.s + u.ph; g.position.set(bay.x + Math.cos(a) * u.r, u.y + Math.sin(t + u.ph) * 1.5, bay.z + Math.sin(a) * u.r * 0.6); g.rotation.y = -a; g.children[0] && (g.rotation.z = Math.sin(t * 6 + u.ph) * 0.15); g.visible = night < 0.6; }
    },
  };
}
