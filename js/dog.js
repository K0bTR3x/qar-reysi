// The dog: a German shepherd modelled in Blender (blender/dog.py), skinned, in flat facets of clean colour like the car and the houses.
// Sits facing +z, origin under its paws. size 1 is a grown dog.
import * as THREE from 'three';
import { DOG } from './dogmesh.js';
import { ENV } from './env.js';

let COAT = null; const GEOS = new Map(); export const dec = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
export function geometry(D) {
  if (GEOS.has(D)) return GEOS.get(D); const n = D.n, p = dec(D.pos, Int16Array), c = dec(D.col, Uint8Array), i = dec(D.idx, Uint8Array), w = dec(D.wgt, Uint8Array);
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
  for (let k = 0; k < n; k++) { const s = w[k * 3] + w[k * 3 + 1] + w[k * 3 + 2]; for (let j = 0; j < 3; j++) { P[k * 3 + j] = p[k * 3 + j] / (D.k || 30000); C[k * 3 + j] = (c[k * 3 + j] / 255) ** 2; I[k * 4 + j] = i[k * 3 + j]; W[k * 4 + j] = w[k * 3 + j] / s; } }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['color', C, 3], ['skinWeight', W, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, s)); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.computeVertexNormals(); GEOS.set(D, g); return g;
}
export function coat() {
  if (COAT) return COAT; const m = COAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, flatShading: true });
  m.onBeforeCompile = s => { s.uniforms.uLum = ENV.uLum; s.fragmentShader = 'uniform float uLum;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(.03+.20*uLum);'); };
  m.customProgramCacheKey = () => 'dogcoat'; return m;
}

const std = (color, roughness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true, ...o });
// eyes, lids, nose and tongue; put(bone, mesh) hangs each one, given in the sitting dog's place
export function makeFace(put) {
  const part = (geo, m, b, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); put(b, o); return o; };
  const ball = (r, a = 1, b = 1, c = 1) => new THREE.SphereGeometry(r, 10, 7).scale(a, b, c), iris = std(0x5a2f10, 0.12), pupil = std(0x050302, 0.06), lidM = std(0x231811, 0.9), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  part(ball(0.0125, 1.4, 1.04, 1), std(0x0c0a0b, 0.32), 'head', 0, 0.7585, 0.3235); const tongue = part(ball(0.013, 1, 0.27, 2.7), std(0xa8474a, 0.45), 'jaw', 0, 0.7185, 0.250), lids = [], glint = [];
  for (const s of [-1, 1]) { part(ball(0.0135), iris, 'head', s * 0.0365, 0.7872, 0.1905); part(ball(0.0098), pupil, 'head', s * 0.0382, 0.7874, 0.1948); glint.push(part(ball(0.0020), white, 'head', s * 0.0400 + 0.002, 0.7915, 0.2035)); const l = part(new THREE.SphereGeometry(0.0148, 10, 5, 0, 6.2832, 0, 1.75), lidM, 'head', s * 0.0365, 0.7872, 0.1905); l.rotation.order = 'YXZ'; l.rotation.y = s * 0.35; lids.push(l); }
  return { lids, glint, tongue };
}
export function makeCollar() {
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.009, 5, 14).scale(0.93, 1, 1).rotateX(Math.PI / 2), std(0x8f2a26, 0.7)); strap.scale.set(1, 2.0, 1.02);
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.003, 8).rotateX(Math.PI / 2), std(0xc9a544, 0.3, { metalness: 0.8 })); tag.position.set(0, -0.022, 0.121); tag.scale.y = 0.5; strap.add(tag); return strap;
}

export function makeDog() {
  const g = new THREE.Group(), B = {}, list = [], at = {}; for (const [n, p, q] of DOG.bones) { const b = B[n] = new THREE.Bone(); at[n] = q; b.position.set(q[0] - (p ? at[p][0] : 0), q[1] - (p ? at[p][1] : 0), q[2] - (p ? at[p][2] : 0)); if (p) B[p].add(b); list.push(b); }
  g.add(B.root); g.updateMatrixWorld(true); const sk = new THREE.Skeleton(list), geo = geometry(DOG);
  const body = new THREE.SkinnedMesh(geo, coat()); body.bind(sk, new THREE.Matrix4()); body.frustumCulled = false; body.castShadow = body.receiveShadow = true; g.add(body);
  const { lids, glint, tongue } = makeFace((b, m) => { m.position.sub(new THREE.Vector3(...at[b])); B[b].add(m); });
  const strap = makeCollar(); strap.position.set(0, 0.03, 0.022); strap.rotation.x = 0.52; B.neck.add(strap);
  const crown = new THREE.Object3D(); crown.position.set(0, 0.842 - at.head[1], 0.112 - at.head[2]); B.head.add(crown);
  let t = Math.random() * 9, look = 0, want = 0, next = 2, joy = 0, blink = 3, tip = 0, bx = 0, flick = 0, fi = 0;
  return {
    group: g, head: crown, collar: v => { strap.visible = v; },
    size(v) { g.scale.setScalar(v); const y = THREE.MathUtils.clamp((0.86 - v) / 0.24, 0, 1); B.head.scale.setScalar(1 + y * 0.15); }, // the young one has a big head
    // o: pet 0..1, face: yaw towards the person, ax and az: body accelerations, cold: shivers
    update(dt, o) {
      t += dt; joy += ((o.pet > 0.5 ? 1 : 0) - joy) * (1 - Math.exp(-dt * (o.pet > 0.5 ? 5 : 0.7))); next -= dt; blink -= dt; flick = Math.max(0, flick - dt * 4);
      if (next < 0) { next = 2.5 + Math.random() * 5; want = Math.random() < 0.4 ? o.face : (Math.random() - 0.5) * 1.5; tip = Math.random() < 0.3 ? (Math.random() - 0.5) * 0.6 : 0; if (Math.random() < 0.5) { flick = 1; fi = Math.random() < 0.5 ? 0 : 1; } } if (o.pet > 0.2 || o.stare) want = o.face;
      look += (want - look) * (1 - Math.exp(-dt * 4)); bx += ((o.ax || 0) - bx) * (1 - Math.exp(-dt * 6)); if (blink < -0.13) blink = 2 + Math.random() * 4;
      const pant = 0.5 + 0.5 * Math.sin(t * 15), hot = o.cold ? 0 : Math.max(joy, 0.3), br = Math.sin(t * 2.6), sh = o.cold ? Math.sin(t * 46) * 0.012 : 0;
      B.chest.scale.set(1 + br * 0.010, 1, 1 + br * 0.014); B.chest.rotation.set((o.az || 0) * 0.015 + (o.cold ? 0.10 : 0), look * 0.10, -bx * 0.035 + sh);
      B.neck.rotation.set((o.cold ? 0.20 : 0.02) - joy * 0.10, look * 0.42, tip * 0.25 + bx * 0.02); B.head.rotation.set((o.cold ? 0.16 : 0.04) - joy * 0.16 + Math.sin(t * 1.3) * 0.015, look * 0.50, tip * (1 - joy) * 0.8 + bx * 0.03 + joy * Math.sin(t * 5) * 0.05);
      B.jaw.rotation.x = -0.055 + hot * (0.10 + 0.05 * pant); tongue.visible = hot > 0.15; tongue.scale.z = 0.9 + hot * 0.25;
      const shut = blink < 0 ? 1 : joy > 0.4 ? 0.85 : o.cold ? 0.45 : 0.2; for (const l of lids) l.rotation.x = -1.05 + shut * 1.25; for (const q of glint) q.visible = shut < 0.6;
      ['earL', 'earR'].forEach((k, i) => { const s = i ? -1 : 1, down = joy * 0.55 + (o.cold ? 0.6 : 0); B[k].rotation.set(-down * 0.75 - (o.bump || 0) * 0.15 + (i === fi ? Math.sin(flick * 12) * flick * 0.2 : 0), s * (down * 0.7 + look * s * -0.15), -s * down * 0.45); });
      const wag = Math.sin(t * (joy > 0.2 ? 15 : 3)) * (0.05 + joy * 0.28) * (o.cold ? 0.2 : 1); B.tail1.rotation.y = wag * 0.5; B.tail2.rotation.y = wag; B.tail3.rotation.y = wag * 1.3; B.tail3.rotation.x = 0;
    },
  };
}
