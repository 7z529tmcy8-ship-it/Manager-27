// Gelände-Meshes (Voxel-Kacheln mit Trockenmauern), Meer mit Wellen und Schaum, Himmel.
import * as THREE from '../../../vendor/three.module.min.js';
import { MAP, N, HALF, T, rnd, fbm } from './map.js';

// Farben der Oberflächen [oben, Mauer/Seite]
const PAL = {
  riviera: {
    [T.TERR]: [0x9a9a58, 0xa8a090], [T.MACCHIA]: [0x56703a, 0x8a8270], [T.ROCK]: [0xb0a690, 0x9a9282], [T.BEACH]: [0xc8c0b0, 0xa8a090],
    [T.SEA]: [0xc8b890, 0xa89878], [T.PAVE]: [0xc4ae90, 0xb09a80], [T.ROAD]: [0x6a6662, 0x8a8478], [T.RAIL]: [0x8a7a68, 0x8a8478],
    [T.YARD]: [0x8f9a5a, 0xb0a68e], [T.VINE]: [0x9a7a52, 0xa8a090], [T.GROVE]: [0x8a7a4e, 0xa09884], [T.WOOD]: [0x5a6a36, 0x8a8270],
    [T.LEMON]: [0x6a8a3a, 0xa8a090], [T.OLIVE]: [0x8a925a, 0xa8a090],
  },
  lavandes: {
    [T.TERR]: [0xb0a060, 0xb8a888], [T.MACCHIA]: [0x6a7a48, 0x9a8a72], [T.ROCK]: [0xb85a3a, 0xa84a30], [T.BEACH]: [0xe0c8a0, 0xc8b088],
    [T.SEA]: [0xd8c098, 0xb89a78], [T.PAVE]: [0xc8b498, 0xb8a284], [T.ROAD]: [0x6e6862, 0x8a8070], [T.RAIL]: [0x8a7a68, 0x8a8478],
    [T.YARD]: [0xd0b88e, 0xc0a682], [T.VINE]: [0xb08a5a, 0xc0ac8a], [T.GROVE]: [0x9a8a5a, 0xb0a084], [T.WOOD]: [0x6a7a40, 0x9a8a72],
    [T.LEMON]: [0x7a8a42, 0xb0a084], [T.OLIVE]: [0x9a9a62, 0xc0ac8a], [T.LAVENDER]: [0x8a8a5a, 0xb8a888], [T.GARRIGUE]: [0x8a8a52, 0xa89a7a], [T.RED]: [0xc0603a, 0xa84a2e],
  },
};
const tmp = new THREE.Color();
const shadeCol = (hex, f, out) => { tmp.setHex(hex); out[0] = tmp.r * f; out[1] = tmp.g * f; out[2] = tmp.b * f; return out; };

export function buildTerrain(mat) {
  const { H, K, id } = MAP, P = PAL[id], g = new THREE.Group(), CH = 32, c = [0, 0, 0];
  const at = (i, j) => (i < 0 || j < 0 || i >= N || j >= N ? -8 : H[j * N + i]);
  for (let cj = 0; cj < N; cj += CH) for (let ci = 0; ci < N; ci += CH) {
    const pos = [], nor = [], col = [], ind = [];
    const quad = (v, n, cc) => { const b = pos.length / 3; for (const p of v) { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(cc[0], cc[1], cc[2]); } ind.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (let j = cj; j < cj + CH; j++) for (let i = ci; i < ci + CH; i++) {
      const h = H[j * N + i], k = K[j * N + i], x0 = i - HALF, z0 = j - HALF, pal = P[k] ?? P[T.TERR];
      // Oberseite: etwas Rauschen, dunkler am Fuß einer Mauer (wirkt wie Schatten in der Ecke)
      let f = 0.92 + rnd(i, j) * 0.16;
      const foot = Math.max(at(i + 1, j), at(i - 1, j), at(i, j + 1), at(i, j - 1)) > h + 0.6;
      if (foot) f *= 0.8;
      if (k === T.VINE || k === T.GROVE) f *= (j & 1) ? 0.95 : 1.04;                       // Pflugfurchen
      if (k === T.MACCHIA || k === T.WOOD) f *= 0.85 + fbm(i / 5, j / 5) * 0.25;
      if (k === T.SEA) { const dep = -h; f *= Math.max(0.55, 1 - dep * 0.05); }
      shadeCol(pal[0], f, c);
      quad([[x0, h, z0 + 1], [x0 + 1, h, z0 + 1], [x0 + 1, h, z0], [x0, h, z0]], [0, 1, 0], c);
      // Seiten: Trockenmauern aus Bruchstein (in Lagen zu 0,5 m mit unterschiedlichen Steinen)
      for (const [di, dj, n] of [[1, 0, [1, 0, 0]], [-1, 0, [-1, 0, 0]], [0, 1, [0, 0, 1]], [0, -1, [0, 0, -1]]]) {
        const hn = at(i + di, j + dj); if (hn >= h - 0.01) continue;
        const lo = Math.max(hn, -9), layers = Math.min(4, Math.ceil((h - lo) / 0.5));
        for (let L = 0; L < layers; L++) {
          const y0 = lo + (h - lo) * L / layers, y1 = lo + (h - lo) * (L + 1) / layers, sf = (0.78 + rnd(i * 3 + L, j * 7 + di) * 0.3) * (di === 0 && dj === 1 ? 1 : di ? 0.9 : 0.8);
          shadeCol(pal[1], sf, c);
          let v;
          if (di === 1) v = [[x0 + 1, y0, z0 + 1], [x0 + 1, y0, z0], [x0 + 1, y1, z0], [x0 + 1, y1, z0 + 1]];
          else if (di === -1) v = [[x0, y0, z0], [x0, y0, z0 + 1], [x0, y1, z0 + 1], [x0, y1, z0]];
          else if (dj === 1) v = [[x0, y0, z0 + 1], [x0 + 1, y0, z0 + 1], [x0 + 1, y1, z0 + 1], [x0, y1, z0 + 1]];
          else v = [[x0 + 1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x0 + 1, y1, z0]];
          quad(v, n, c);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(ind, 1) : new THREE.Uint16BufferAttribute(ind, 1));
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = true; g.add(m);
  }
  return g;
}

/** Ferne Küste und Berge rund um die Karte (einfaches Höhenringnetz, verschwimmt im Dunst) */
export function buildBackdrop(colors) {
  const pos = [], col = [], ind = [], R0 = HALF * 1.05, R1 = 900, NA = 160, NR = 14, cc = new THREE.Color();
  for (let r = 0; r <= NR; r++) for (let a = 0; a <= NA; a++) {
    const t = r / NR, rad = R0 + (R1 - R0) * t * t, ang = a / NA * Math.PI * 2, x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
    const land = MAP.W.coast(Math.max(-HALF, Math.min(HALF, x))) - z * (Math.abs(z) > HALF ? 0.55 : 1) > 0 || z < -HALF * 0.6;
    let h = land ? (z < 0 ? 40 + (-z / R1) * 160 : 25) * (0.6 + 0.5 * fbm(x / 120, z / 120) + 0.3) * Math.min(1, t * 3 + 0.4) : -3;
    if (!land) h = -3;
    pos.push(x, h, z); cc.setHex(land ? (h > 90 ? colors.far2 : colors.far1) : colors.sea); col.push(cc.r, cc.g, cc.b);
  }
  for (let r = 0; r < NR; r++) for (let a = 0; a < NA; a++) { const p = r * (NA + 1) + a; ind.push(p, p + NA + 1, p + 1, p + 1, p + NA + 1, p + NA + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(ind); geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

/** Meer: halbdurchsichtig (der helle Grund schimmert türkis durch), Wellen-Glitzern, Fresnel */
export function buildSea(sunDir) {
  const uni = { uTime: { value: 0 }, uSun: { value: sunDir }, uDeep: { value: new THREE.Color(0x1f5a86) }, uShallow: { value: new THREE.Color(0x3aa8b8) }, uSky: { value: new THREE.Color(0xbfe0f0) }, uNight: { value: 0 },
    fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, fog: true, depthWrite: false,
    vertexShader: `varying vec3 vW; varying float vFogDepth;
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vFogDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime, uNight; uniform vec3 uSun, uDeep, uShallow, uSky, fogColor; uniform float fogNear, fogFar; varying vec3 vW; varying float vFogDepth;
      void main(){
        vec2 p = vW.xz; float t = uTime;
        vec3 n = normalize(vec3(
          sin(p.x*0.21+t*1.1)*0.09 + sin(p.x*0.63+p.y*0.4+t*1.9)*0.05 + sin((p.x+p.y)*1.7+t*2.6)*0.025,
          1.0,
          cos(p.y*0.18+t*0.9)*0.09 + cos(p.y*0.71-p.x*0.3+t*1.6)*0.05 + cos((p.y-p.x)*1.9+t*2.9)*0.025));
        vec3 V = normalize(cameraPosition - vW);
        float fr = pow(1.0 - max(dot(n, V), 0.0), 3.0);
        float dist = length(cameraPosition.xz - vW.xz);
        vec3 base = mix(uShallow, uDeep, clamp(0.35 + fr*0.8, 0.0, 1.0));
        vec3 col = mix(base, uSky, fr*0.55);
        vec3 R = reflect(-V, n); float sp = pow(max(dot(R, normalize(uSun)), 0.0), 180.0);
        col += vec3(1.0,0.95,0.8) * sp * 1.6 * (1.0 - uNight*0.7);
        col *= 1.0 - uNight*0.72;
        float a = clamp(0.62 + fr*0.35 + dist*0.0006, 0.0, 0.94);
        float f = smoothstep(fogNear, fogFar, vFogDepth); col = mix(col, fogColor, f);
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 1, 1).rotateX(-Math.PI / 2), mat); m.position.y = 0.05; m.renderOrder = 2;
  return { mesh: m, uni };
}

/** Schaum an der Brandung: weiße Streifen auf den Meer-Kacheln, die an Land grenzen */
export function buildFoam() {
  const { H, K } = MAP, pos = [], ph = [], ind = [];
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    if (K[j * N + i] !== T.SEA) continue;
    let land = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (H[(j + b) * N + i + a] > 0.05) land++;
    if (!land) continue;
    const x0 = i - HALF, z0 = j - HALF, b = pos.length / 3, p = rnd(i, j) * 6.28;
    pos.push(x0 - 0.3, 0.09, z0 + 1.3, x0 + 1.3, 0.09, z0 + 1.3, x0 + 1.3, 0.09, z0 - 0.3, x0 - 0.3, 0.09, z0 - 0.3); ph.push(p, p, p, p);
    ind.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1)); geo.setIndex(ind);
  const uni = { uTime: { value: 0 }, uNight: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false,
    vertexShader: 'attribute float ph; varying float vP; varying vec2 vXZ; void main(){ vP = ph; vXZ = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float uTime, uNight; varying float vP; varying vec2 vXZ; void main(){ float w = 0.5 + 0.5*sin(uTime*1.6 + vP + vXZ.x*0.3); float n = fract(sin(dot(floor(vXZ*3.0), vec2(12.9,78.2)))*43758.5); float a = w * (0.45 + n*0.4); gl_FragColor = vec4(vec3(0.95,0.97,1.0)*(1.0-uNight*0.6), a*0.75); }' });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 3; return { mesh: m, uni };
}

/** Himmelskuppel mit Verlauf und Sonnenschein */
export function buildSky() {
  const uni = { uTop: { value: new THREE.Color(0x4a8ad0) }, uHor: { value: new THREE.Color(0xcfe6f2) }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(0xfff2d0) }, uNight: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 uTop, uHor, uSun, uSunCol; uniform float uNight; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){ float y = max(vD.y, 0.0); vec3 c = mix(uHor, uTop, pow(y, 0.55));
        float s = max(dot(normalize(vD), normalize(uSun)), 0.0); c += uSunCol * (pow(s, 600.0)*3.0 + pow(s, 12.0)*0.25);
        vec3 q = floor(vD*420.0); float st = step(0.9985, h(q)) * uNight * smoothstep(0.05, 0.3, vD.y); c += vec3(st);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), mat); m.renderOrder = -1; m.frustumCulled = false;
  return { mesh: m, uni };
}
