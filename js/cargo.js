// The parcel itself and the way it travels: on the counter, in our hands, in the boot, on the table of the one who waits for it.
import * as THREE from 'three';
import { soft, indoors } from './room.js';

const mats = new Map(), mat = c => { let m = mats.get(c); if (!m) mats.set(c, m = indoors(new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 }))); return m; };
const paw = [[0, 0, 0.034], [-0.042, 0.026, 0.015], [-0.016, 0.05, 0.015], [0.016, 0.05, 0.015], [0.042, 0.026, 0.015]];
const MAKE = {
  vaksin(p) { // a cool box with a strap handle
    p(soft(0.44, 0.25, 0.30, 0.03), 0xe6ebec, 0, 0.125, 0); p(soft(0.46, 0.07, 0.32, 0.025), 0x3f7fa6, 0, 0.28, 0); p(soft(0.445, 0.035, 0.305, 0.01), 0x3f7fa6, 0, 0.075, 0);
    p(soft(0.05, 0.05, 0.02, 0.008), 0xd39a3a, 0, 0.25, 0.158); for (const s of [-1, 1]) p(soft(0.02, 0.06, 0.05, 0.008), 0x2f3b45, s * 0.12, 0.335, 0); p(soft(0.27, 0.025, 0.055, 0.01), 0x2f3b45, 0, 0.37, 0);
    for (const [x, y, r] of paw) p(new THREE.CylinderGeometry(r, r, 0.008, 9).rotateX(Math.PI / 2), 0x3f7fa6, x, 0.15 + y, 0.152);
  },
  yem(p) { // a stitched sack of feed
    p(soft(0.62, 0.19, 0.38, 0.085), 0xc9a873, 0, 0.10, 0); p(soft(0.30, 0.012, 0.24, 0.005), 0x5a8a45, 0, 0.196, 0); for (const s of [-1, 1]) { p(soft(0.05, 0.035, 0.34, 0.015), 0xb08d58, s * 0.325, 0.10, 0); p(soft(0.012, 0.045, 0.30, 0.005), 0xb5432e, s * 0.308, 0.10, 0); }
    for (const [x, y, r] of paw) p(new THREE.CylinderGeometry(r * 1.3, r * 1.3, 0.008, 9), 0xeadfc8, x * 1.3, 0.204, -0.02 - y * 1.3);
  },
  sovqat(p) { // a cardboard box tied with red string, a sprig of thyme under the knot
    p(soft(0.40, 0.24, 0.30, 0.015), 0xb98a55, 0, 0.12, 0); for (const s of [-1, 1]) p(soft(0.198, 0.012, 0.31, 0.004), 0xc79a64, s * 0.1, 0.244, 0); p(soft(0.022, 0.255, 0.312, 0.004), 0xb5432e, 0.02, 0.125, 0); p(soft(0.412, 0.255, 0.022, 0.004), 0xb5432e, 0, 0.125, 0.02);
    for (const s of [-1, 1]) p(new THREE.TorusGeometry(0.035, 0.009, 5, 10).rotateX(Math.PI / 2), 0xb5432e, 0.02 + s * 0.045, 0.262, 0.02); for (let i = 0; i < 6; i++) p(new THREE.OctahedronGeometry(0.018, 0), i & 1 ? 0x6f8f4a : 0x8a6fa8, -0.05 - i * 0.02, 0.262, 0.06 + (i % 3) * 0.018); p(soft(0.12, 0.004, 0.08, 0.001), 0xf0ebe0, 0.11, 0.253, -0.08);
  },
  erzaq(p) { // a wooden crate: flour, oil, a loaf, tea
    for (const s of [-1, 1]) { for (const y of [0.045, 0.145]) { p(soft(0.44, 0.075, 0.018, 0.005), 0xb98a55, 0, y, s * 0.15); p(soft(0.018, 0.075, 0.28, 0.005), 0xa97a48, s * 0.212, y, 0); } for (const z of [-1, 1]) p(soft(0.03, 0.19, 0.03, 0.005), 0x8a5f3a, s * 0.2, 0.095, z * 0.13); } p(soft(0.42, 0.016, 0.29, 0.004), 0x9a6f43, 0, 0.012, 0);
    p(soft(0.17, 0.27, 0.15, 0.04), 0xf1ead9, -0.11, 0.155, -0.03); p(soft(0.12, 0.08, 0.008, 0.003), 0xc9553a, -0.11, 0.2, 0.049); p(soft(0.1, 0.04, 0.09, 0.015), 0xe4dac2, -0.11, 0.3, -0.03);
    p(new THREE.CylinderGeometry(0.036, 0.04, 0.22, 10), 0xe0b23c, 0.045, 0.13, -0.07); p(new THREE.CylinderGeometry(0.016, 0.02, 0.05, 8), 0x3f7a4a, 0.045, 0.265, -0.07); p(soft(0.09, 0.13, 0.07, 0.008), 0x2f6f5a, 0.145, 0.14, -0.06); p(soft(0.06, 0.05, 0.006, 0.002), 0xf0d9a0, 0.145, 0.15, -0.022); p(soft(0.24, 0.08, 0.09, 0.035), 0xc98242, 0.07, 0.19, 0.075, 0.2);
  },
  derman(p) { // the chemist's case: white, a green lid, a cross and a card to read first
    p(soft(0.40, 0.23, 0.27, 0.025), 0xf2f0e8, 0, 0.115, 0); p(soft(0.42, 0.06, 0.29, 0.02), 0x2f8a61, 0, 0.255, 0); p(soft(0.407, 0.022, 0.277, 0.008), 0x2f8a61, 0, 0.05, 0); p(soft(0.10, 0.032, 0.008, 0.002), 0x2f8a61, 0, 0.145, 0.137); p(soft(0.032, 0.10, 0.008, 0.002), 0x2f8a61, 0, 0.145, 0.137);
    for (const s of [-1, 1]) { p(soft(0.035, 0.05, 0.02, 0.006), 0xc9963e, s * 0.13, 0.235, 0.145); p(soft(0.02, 0.05, 0.03, 0.006), 0x3b2c22, s * 0.09, 0.305, 0); } p(soft(0.20, 0.022, 0.035, 0.008), 0x3b2c22, 0, 0.332, 0); p(soft(0.13, 0.004, 0.09, 0.001), 0xf6eedb, 0.11, 0.287, 0.07, 0.15); p(soft(0.08, 0.005, 0.01, 0.001), 0xb5432e, 0.11, 0.289, 0.055, 0.15);
  },
  sement(p) { // a paper bag of cement, folded and stitched at the ends
    p(soft(0.60, 0.17, 0.38, 0.06), 0xb3b1a8, 0, 0.088, 0); p(soft(0.20, 0.174, 0.384, 0.06), 0xd06a2c, 0.02, 0.088, 0); p(soft(0.11, 0.006, 0.20, 0.002), 0xf1ead9, 0.02, 0.177, 0); p(soft(0.05, 0.007, 0.12, 0.002), 0x3a4046, 0.02, 0.178, 0);
    for (const s of [-1, 1]) { p(soft(0.05, 0.05, 0.36, 0.015), 0x9d9b92, s * 0.305, 0.088, 0); p(soft(0.008, 0.008, 0.33, 0.002), 0xf1ead9, s * 0.332, 0.095, 0); } p(soft(0.12, 0.004, 0.09, 0.001), 0xcfcdc6, -0.19, 0.175, 0.08, 0.5);
  },
  suse(p) { // three panes standing in a wooden frame, straw and red tape
    for (const s of [-1, 1]) { p(soft(0.035, 0.44, 0.17, 0.006), 0xa97a48, s * 0.285, 0.22, 0); p(soft(0.60, 0.05, 0.02, 0.005), 0xb98a55, 0, 0.035, s * 0.085); p(soft(0.60, 0.045, 0.02, 0.005), 0xb98a55, 0, 0.36, s * 0.085); } p(soft(0.58, 0.02, 0.17, 0.004), 0x8a5f3a, 0, 0.012, 0);
    [-0.045, 0, 0.045].forEach((z, i) => { p(new THREE.BoxGeometry(0.53, 0.40, 0.006), [0x9fc9d6, 0xb4d8e2, 0x8fbccb][i], 0, 0.225, z); p(new THREE.BoxGeometry(0.53, 0.006, 0.008), 0xe2f3f7, 0, 0.427, z); });
    for (const a of [-0.7, 0.7]) p(new THREE.BoxGeometry(0.40, 0.014, 0.003).rotateZ(a), 0xc23b2a, 0, 0.2, 0.05); for (let i = 0; i < 9; i++) p(new THREE.ConeGeometry(0.012, 0.16, 3).rotateZ(1.2 + (i % 3) * 0.3), 0xd9b866, -0.22 + i * 0.055, 0.05, (i % 3 - 1) * 0.06);
  },
  mektub(p) { // the mail: two parcels in string and a bundle of letters
    p(soft(0.40, 0.15, 0.27, 0.02), 0xb98a55, 0, 0.075, 0); p(soft(0.24, 0.1, 0.2, 0.015), 0xcfa873, -0.06, 0.2, -0.01, 0.12); for (const x of [-0.11, 0.11]) p(soft(0.014, 0.156, 0.276, 0.003), 0xf1ead9, x, 0.075, 0); p(soft(0.406, 0.156, 0.014, 0.003), 0xf1ead9, 0, 0.075, 0.03);
    p(soft(0.014, 0.106, 0.206, 0.003), 0xb5432e, -0.06, 0.2, -0.01, 0.12); p(soft(0.246, 0.106, 0.014, 0.003), 0xb5432e, -0.06, 0.2, -0.01, 0.12); for (let i = 0; i < 5; i++) p(soft(0.11, 0.01, 0.17, 0.002), i & 1 ? 0xd8e6ea : 0xf6eedb, 0.135, 0.157 + i * 0.011, 0.005 * (i - 2), 0.05 * (i - 2)); p(soft(0.118, 0.06, 0.016, 0.003), 0x1c4fb0, 0.135, 0.18, 0);
    p(soft(0.09, 0.05, 0.004, 0.001), 0xf6eedb, 0.05, 0.085, 0.137); p(soft(0.022, 0.026, 0.005, 0.001), 0xb5432e, 0.078, 0.092, 0.139);
  },
  odun(p) { // split logs in two turns of rope
    const L = [[-0.14, 0.055], [-0.03, 0.05], [0.075, 0.056], [0.17, 0.05], [-0.09, 0.145], [0.02, 0.15], [0.125, 0.145], [-0.03, 0.235], [0.07, 0.235]];
    L.forEach(([x, y], i) => { const r = 0.054 - (i % 3) * 0.003, h = 0.44 + (i * 7 % 5) * 0.014; p(new THREE.CylinderGeometry(r, r, h, 7).rotateX(Math.PI / 2), i & 1 ? 0x7a5234 : 0x8a6442, x, y, (i % 3 - 1) * 0.01); p(new THREE.CylinderGeometry(r * 0.84, r * 0.84, h + 0.006, 7).rotateX(Math.PI / 2), i & 1 ? 0xd8b27a : 0xcaa068, x, y, (i % 3 - 1) * 0.01); });
    for (const z of [-0.12, 0.12]) { p(soft(0.42, 0.014, 0.022, 0.005), 0xd9c9a8, 0.015, 0.003, z); p(soft(0.17, 0.014, 0.022, 0.005), 0xd9c9a8, 0.02, 0.293, z); for (const s of [-1, 1]) { const m = new THREE.BoxGeometry(0.014, 0.315, 0.022).rotateZ(s * 0.42); p(m, 0xd9c9a8, 0.016 + s * 0.155, 0.148, z); } }
  },
};
// where the bottom of the parcel sits against the chest, and how far apart the hands hold it
export const HOLD = { vaksin: { y: 0.93, z: 0.35, hx: 0.245, hy: 0.10 }, yem: { y: 0.98, z: 0.36, hx: 0.235, hy: -0.015 }, sovqat: { y: 0.94, z: 0.35, hx: 0.215, hy: 0.08 }, erzaq: { y: 0.93, z: 0.36, hx: 0.235, hy: 0.09 }, odun: { y: 0.95, z: 0.38, hx: 0.20, hy: 0.06 },
  derman: { y: 0.94, z: 0.34, hx: 0.215, hy: 0.09 }, sement: { y: 0.97, z: 0.36, hx: 0.235, hy: -0.015 }, suse: { y: 0.88, z: 0.30, hx: 0.315, hy: 0.14 }, mektub: { y: 0.96, z: 0.34, hx: 0.215, hy: 0.07 } };

export function makeCargo(scene, only = ['vaksin', 'yem', 'sovqat', 'erzaq', 'derman', 'sement', 'suse', 'mektub']) {
  const root = new THREE.Group(), kinds = {}; root.matrixAutoUpdate = false; root.visible = false; scene.add(root);
  for (const k of only) { const g = kinds[k] = new THREE.Group(); g.visible = false; root.add(g); MAKE[k]((geo, c, x, y, z) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); }); }
  const A = [new THREE.Vector3(), new THREE.Quaternion()], B = [new THREE.Vector3(), new THREE.Quaternion()], S = new THREE.Vector3(1, 1, 1), tmp = new THREE.Vector3(); let where = '', t = 1;
  return {
    root, get where() { return where; },
    // to: { kind, where, m } with m the matrix it should end at, or null when there is no parcel
    update(dt, to) {
      root.visible = !!to; if (!to) { where = ''; return; } for (const k in kinds) kinds[k].visible = k === to.kind;
      if (to.where !== where) { t = where ? 0 : 1; if (where) root.matrix.decompose(A[0], A[1], tmp); where = to.where; }
      if (t >= 1) root.matrix.copy(to.m); else { t = Math.min(1, t + dt / 0.55); const e = t * t * (3 - 2 * t); to.m.decompose(B[0], B[1], tmp); B[0].lerpVectors(A[0], B[0], e); B[0].y += Math.sin(e * Math.PI) * 0.10; B[1].slerpQuaternions(A[1], B[1], e); root.matrix.compose(B[0], B[1], S); }
      root.matrixWorldNeedsUpdate = true;
    },
  };
}

// The list that G opens beside the car. items(): [{ t: words, off: why not, go }]; the first that can be done is chosen.
export function makeCarMenu(box, { touch, items, done, live = () => false }) { // live: the car is moving under us, only the arrows, digits and Enter belong to the menu
  const list = box.querySelector('div'); let L = [], sel = 0, on = false;
  const mark = i => { sel = i; [...list.children].forEach((b, k) => b.classList.toggle('on', k === i)); };
  function draw(keep = -1) {
    L = items(); list.replaceChildren(...L.map((o, i) => { const b = document.createElement('button'), k = document.createElement('kbd'), s = document.createElement('span'); s.textContent = o.t; k.textContent = i + 1; if (!touch) b.append(k); b.append(s); if (o.off) { const e = document.createElement('small'); e.textContent = o.off; s.append(e); b.setAttribute('aria-disabled', 'true'); } b.onclick = e => { e.stopPropagation(); pick(i); }; b.onpointerenter = () => mark(i); return b; }));
    const m = keep >= 0 && keep < L.length ? keep : L.findIndex(o => o.main); mark(m < 0 ? Math.max(0, L.findIndex(o => !o.off)) : m);
  }
  function pick(i = sel) { const o = L[i]; if (!o) return; mark(i); if (o.off) return; if (o.go() === false) return api.close(); draw(o.keep ? i : -1); }
  const step = d => mark((sel + d + L.length) % L.length);
  const api = {
    get on() { return on; }, get items() { return L; }, pick, step, open() { on = true; box.hidden = false; box.classList.toggle('live', live()); draw(live() ? 0 : -1); },
    refresh() { if (!on) return; const N = items(); if (N.length !== L.length || N.some((o, i) => (o.off || '') !== (L[i].off || ''))) return draw(sel); N.forEach((o, i) => { if (o.t !== L[i].t) list.children[i].querySelector('span').firstChild.data = o.t; }); L = N; }, close() { if (!on) return; on = false; box.hidden = true; done?.(); },
    key(e) {
      const c = e.code, n = /^(Digit|Numpad)([1-9])$/.exec(c)?.[2];
      if (live()) { if (c === 'ArrowDown') step(1); else if (c === 'ArrowUp') step(-1); else if (e.repeat) return /^Arrow|^Enter|^Digit/.test(c); else if (c === 'Enter' || c === 'NumpadEnter' || c === 'ArrowRight') pick(); else if (n) pick(n - 1); else if (c === 'KeyG' || c === 'Escape' || c === 'Backspace') api.close(); else return false; return true; }
      if (c === 'ArrowDown' || c === 'KeyS') { step(1); return true; } if (c === 'ArrowUp' || c === 'KeyW') { step(-1); return true; } if (e.repeat) return true;
      if (c === 'KeyG' || c === 'Escape' || c === 'Backspace') { api.close(); return true; } if (n) { pick(n - 1); return true; } if (c === 'KeyF' || c === 'Enter' || c === 'Space') { pick(); return true; }
      if (/^Key[AD]$|^Arrow/.test(c)) return true; api.close(); return false;
    },
  };
  return api;
}
