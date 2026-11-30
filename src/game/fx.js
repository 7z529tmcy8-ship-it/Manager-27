// Partikel: Kielwasser, Gischt, Funken, Trümmer, Rauch, Münz-Glitzer. Ein InstancedMesh mit Farbe pro Teilchen
// (kleine Klötzchen, passend zum Stil). Feste Obergrenze, damit es auf dem iPad flüssig bleibt.

import * as THREE from '../../vendor/three.module.min.js';

const MAX = 700;
/** scale: Größe der Teilchen (für Nah-Szenen wie die Kisten-Show kleiner) */
export function createFx(scene, lite = false, scale = 1) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: false, fog: true }); // unbeleuchtet: Schaum bleibt weiß, auch im Schatten
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const ps = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  const cap = lite ? MAX / 2 : MAX;

  function add(o) {
    if (ps.length >= cap) ps.shift();
    ps.push({ x: o.x, y: o.y ?? 0.2, z: o.z, vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0, life: o.life ?? 1, max: o.life ?? 1,
      size: (o.size ?? 0.5) * scale, grow: o.grow ?? 0, g: o.g ?? 0, drag: o.drag ?? 1.5, color: new THREE.Color(o.color ?? '#ffffff'), rot: Math.random() * 6, spin: (Math.random() - 0.5) * (o.spin ?? 6), float: o.float ?? false });
  }
  const rnd = (a) => (Math.random() - 0.5) * a;
  const api = {
    /** Kielwasser hinter dem Heck und Gischt am Bug */
    wake(x, z, hx, hz, speed, width) {
      if (speed < 2) return;
      const n = Math.min(3, Math.ceil(speed / 10));
      for (let i = 0; i < n; i++) {
        const side = (Math.random() < 0.5 ? -1 : 1) * width * 0.45;
        add({ x: x - hx * 0.5 + hz * side * 0.5, z: z - hz * 0.5 - hx * side * 0.5, y: 0.08, vx: hz * side * 0.4 + rnd(1), vz: -hx * side * 0.4 + rnd(1), life: 1.1 + Math.random() * 0.8, size: 0.45, grow: 1.1, color: '#f4fbff', drag: 1.2, spin: 1, float: true });
      }
    },
    spray(x, z, hx, hz, speed, width) {
      if (speed < 12 || Math.random() > speed / 40) return;
      const side = Math.random() < 0.5 ? -1 : 1;
      add({ x: x + hz * side * width * 0.5, z: z - hx * side * width * 0.5, y: 0.6, vx: hz * side * 4 + hx * speed * 0.3, vz: -hx * side * 4 + hz * speed * 0.3, vy: 3 + Math.random() * 3, g: 12, life: 0.7, size: 0.35, color: '#e9f8ff' });
    },
    sparks(x, z, power) {
      for (let i = 0; i < 6 + power * 14; i++) add({ x, z, y: 1, vx: rnd(14 * power + 4), vz: rnd(14 * power + 4), vy: 3 + Math.random() * 7, g: 18, life: 0.4 + Math.random() * 0.4, size: 0.22, color: i % 3 ? '#ffb02e' : '#fff3b0' });
      for (let i = 0; i < 4 + power * 6; i++) add({ x: x + rnd(2), z: z + rnd(2), y: 0.2, vy: 2 + Math.random() * 3, g: 9, life: 0.8, size: 0.4, color: '#e9f8ff' });
    },
    debris(x, z, vx, vz, colors, n = 12) {
      for (let i = 0; i < n; i++) add({ x: x + rnd(2), z: z + rnd(2), y: 0.8, vx: vx * 0.5 + rnd(8), vz: vz * 0.5 + rnd(8), vy: 3 + Math.random() * 6, g: 16, life: 1.4 + Math.random(), size: 0.3 + Math.random() * 0.4, color: colors[i % colors.length], drag: 0.6, spin: 10 });
    },
    smoke(x, z, y = 2, dark = true) {
      add({ x: x + rnd(1.5), z: z + rnd(1.5), y, vx: rnd(1), vz: rnd(1), vy: 1.6 + Math.random(), life: 1.6, size: 0.45, grow: 1.3, color: dark ? '#7b8089' : '#d9dde3', drag: 0.4, spin: 1 });
    },
    flame(x, z, vx, vz) {
      const c = ['#ffffff', '#fff3b0', '#ffb02e', '#ff6a1f', '#29e0ff'][Math.floor(Math.random() * 5)];
      add({ x: x + rnd(1), z: z + rnd(1), y: 0.9 + Math.random() * 0.6, vx: vx + rnd(3), vz: vz + rnd(3), vy: 1 + Math.random() * 2, life: 0.35 + Math.random() * 0.2, size: 0.5, grow: 0.8, color: c, drag: 2 });
    },
    sparkle(x, z, color = '#ffd23f') {
      for (let i = 0; i < 10; i++) add({ x, z, y: 1.2, vx: rnd(7), vz: rnd(7), vy: 3 + Math.random() * 4, g: 10, life: 0.6, size: 0.3, color });
    },
    splash(x, z, n = 30) {
      for (let i = 0; i < n; i++) add({ x: x + rnd(4), z: z + rnd(4), y: 0.3, vx: rnd(8), vz: rnd(8), vy: 4 + Math.random() * 8, g: 16, life: 1, size: 0.5, color: '#f4fbff' });
    },
    update(dt) {
      let n = 0;
      for (let i = ps.length - 1; i >= 0; i--) {
        const o = ps[i];
        o.life -= dt;
        if (o.life <= 0) { ps.splice(i, 1); continue; }
        const d = Math.exp(-o.drag * dt);
        o.vx *= d; o.vz *= d; o.vy -= o.g * dt;
        o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
        if (o.float) o.y = 0.08; else if (o.y < 0 && o.g > 0) { o.y = 0; o.vy *= -0.2; o.vx *= 0.5; o.vz *= 0.5; }
        o.rot += o.spin * dt;
      }
      for (const o of ps) {
        const t = o.life / o.max;
        const sz = o.size * (1 + o.grow * (1 - t)) * Math.min(1, t * 3);
        e.set(o.rot * 0.7, o.rot, 0); q.setFromEuler(e);
        s.set(sz, o.float ? sz * 0.25 : sz, sz); p.set(o.x, o.y, o.z);
        mesh.setMatrixAt(n, m4.compose(p, q, s));
        c.copy(o.color); mesh.setColorAt(n, c);
        n++;
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    clear() { ps.length = 0; mesh.count = 0; },
  };
  return api;
}
