// Flowers of Solmaz: how each kind is built, and the one we gave that stands in the room of its new owner.
// Kept in the saved game as G.gul (what is in our bag) and G.vaza { place: { k: kind, day } }.
import * as THREE from 'three';
import * as J from './trip.js';

const STEM = 0x4f8a43, LEAF = 0x5f9a4c, DARK = 0x3f7240;
// one flower on its stem; put(geometry, colour, x, y, z, rx, ry, rz, sx, sy, sz), y is where the stem begins
// lite: for the shop, where there are hundreds of them
export function stem(put, kind, x, y, z, h, lean = 0, turn = 0, c = 0, lite = false) {
  const a = Math.cos(turn) * lean, b = Math.sin(turn) * lean, X = x + a * h, Z = z + b * h, Y = y + h, L = Math.hypot(h, lean * h), s = new THREE.CylinderGeometry(0.004, 0.005, L, lite ? 3 : 4, 1, lite);
  put(s, STEM, x + a * h / 2, y + h / 2, z + b * h / 2, b, 0, -a);
  if (lite) {
    const q = turn || 0.6, C = { qerenfil: [0xd8394f, 0xef8fa3, 0xf5efe6, 0xc22f45], nergiz: [0xf7efd2, 0xf3cf45, 0xf3cf45], qizilgul: [0xa81f34, 0x8f1a2c, 0xc23248], dibcek: [0xe2739c, 0xf2a7c0, 0xd04f80] }[kind], col = C[c % C.length];
    if (kind === 'nergiz') { put(new THREE.CylinderGeometry(0.046, 0.012, 0.016, 6, 1, false), col, X, Y, Z, 0, -q, -Math.PI / 2); put(new THREE.CylinderGeometry(0.018, 0.011, 0.03, 5, 1), 0xe88a24, X + Math.cos(q) * 0.02, Y, Z + Math.sin(q) * 0.02, 0, -q, -Math.PI / 2); }
    else if (kind === 'qerenfil') { put(new THREE.CylinderGeometry(0.038, 0.014, 0.03, 7, 1), col, X, Y + 0.01, Z, b, turn, -a); put(new THREE.ConeGeometry(0.024, 0.022, 5), col, X, Y + 0.034, Z); }
    else if (kind === 'qizilgul') { put(new THREE.IcosahedronGeometry(0.034, 0), col, X, Y + 0.008, Z, turn, turn, 0, 1, 1.1, 1); put(new THREE.ConeGeometry(0.024, 0.03, 4), LEAF, X, Y - 0.022, Z, Math.PI, 0, 0); }
    else put(new THREE.ConeGeometry(0.03, 0.06, 4), col, X, Y + 0.015, Z, Math.PI, turn, 0);
  } else if (kind === 'qerenfil') { const C = [0xd8394f, 0xef8fa3, 0xf5efe6, 0xc22f45][c % 4]; put(new THREE.ConeGeometry(0.014, 0.035, 5), LEAF, X, Y - 0.012, Z, Math.PI, 0, 0); for (let i = 0; i < 3; i++) put(new THREE.CylinderGeometry(0.036 - i * 0.008, 0.014, 0.02, 7), C, X, Y + 0.012 + i * 0.01, Z, b + 0.12 * (i - 1), i * 0.8, -a); }
  else if (kind === 'nergiz') { const q = turn || 0.6; for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3; put(new THREE.SphereGeometry(0.02, 5, 4), c % 3 ? 0xf3cf45 : 0xf7efd2, X + Math.cos(q) * 0.012 - Math.sin(q) * Math.cos(w) * 0.026, Y + Math.sin(w) * 0.026, Z + Math.sin(q) * 0.012 + Math.cos(q) * Math.cos(w) * 0.026, 0, 0, 0, 0.9, 0.9, 0.9); } put(new THREE.CylinderGeometry(0.018, 0.011, 0.034, 7, 1), 0xe88a24, X + Math.cos(q) * 0.034, Y, Z + Math.sin(q) * 0.034, 0, -q, -Math.PI / 2); }
  else if (kind === 'qizilgul') { const C = [0xa81f34, 0x8f1a2c, 0xc23248][c % 3]; put(new THREE.SphereGeometry(0.026, 7, 5), C, X, Y + 0.012, Z, 0, 0, 0, 1, 1.15, 1); for (let i = 0; i < 5; i++) { const w = i * 1.257 + turn; put(new THREE.SphereGeometry(0.02, 5, 4), i & 1 ? C : 0xb5283d, X + Math.cos(w) * 0.019, Y + 0.004, Z + Math.sin(w) * 0.019, 0, -w, 0.3, 0.6, 1.25, 1.1); } put(new THREE.ConeGeometry(0.022, 0.03, 5), LEAF, X, Y - 0.022, Z, Math.PI, 0, 0); put(new THREE.SphereGeometry(0.022, 5, 4), DARK, x + a * h * 0.6 + 0.022, y + h * 0.62, z + b * h * 0.6, 0, turn, 0.5, 1.2, 0.25, 0.7); }
  else { const C = [0xe2739c, 0xf2a7c0, 0xd04f80][c % 3]; for (let i = 0; i < 4; i++) { const w = i * 1.571 + turn; put(new THREE.ConeGeometry(0.014, 0.05, 4), C, X + Math.cos(w) * 0.011, Y + 0.018, Z + Math.sin(w) * 0.011, Math.sin(w) * 0.35, 0, -Math.cos(w) * 0.35); } }
}
// a pot with a living plant, or a vase with cut flowers, standing at the zero point
export function arrange(put, kind, lite = false) {
  const cyl = (r, h, y, c, r2 = r) => put(new THREE.CylinderGeometry(r, r2, h, 11), c, 0, y + h / 2, 0);
  if (kind === 'dibcek') { cyl(0.085, 0.12, 0, 0xb5623c, 0.062); cyl(0.093, 0.03, 0.115, 0xc4704a); cyl(0.078, 0.008, 0.14, 0x4a3324); for (let i = 0; i < (lite ? 7 : 12); i++) { const w = i * 2.4, r = 0.035 + (i % 3) * 0.028; put(lite ? new THREE.OctahedronGeometry(0.045, 0) : new THREE.SphereGeometry(0.038, 6, 4), i % 3 ? DARK : 0x6f9f6a, Math.cos(w) * r, 0.17 + (i % 2) * 0.018, Math.sin(w) * r, Math.sin(w) * 0.5, 0, -Math.cos(w) * 0.5, 1, 0.22, 1); } for (let i = 0; i < (lite ? 4 : 7); i++) stem(put, kind, Math.cos(i * 2.1) * 0.022, 0.15, Math.sin(i * 2.1) * 0.022, 0.12 + (i % 3) * 0.03, 0.28 * (i > 0), i * 2.1, i, lite); return; }
  const V = { qerenfil: [0.035, 0.13, 0xa9cdd0, 5, 0.17], nergiz: [0.055, 0.15, 0x4f7fa3, 9, 0.16], qizilgul: [0.038, 0.19, 0xefe7d8, 3, 0.2] }[kind], [r, h, c, n, l] = V; cyl(r * 1.05, h * 0.55, 0, c, r * 0.95); cyl(r * 0.85, h * 0.45, h * 0.55, c, r * 1.05); cyl(r * 0.95, 0.012, h - 0.006, c);
  for (let i = 0; i < n; i++) stem(put, kind, 0, h - 0.02, 0, l + (i % 3) * 0.022, i ? 0.3 + (i % 2) * 0.16 : 0.04, i * (n > 5 ? 2.4 : 6.283 / Math.max(1, n - 1)), i); if (kind === 'nergiz') for (let i = 0; i < 7; i++) put(new THREE.ConeGeometry(0.01, 0.19, 4), LEAF, Math.cos(i * 0.9) * 0.05, h + 0.07, Math.sin(i * 0.9) * 0.05, Math.sin(i * 0.9) * 0.3, 0, -Math.cos(i * 0.9) * 0.3);
}
function build(kind) { // everything in one mesh, the colours on the corners
  const P = [], N = [], C = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  arrange((g, col, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))); c.set(col); const p = g.attributes.position; P.push(...p.array); N.push(...g.attributes.normal.array); for (let i = 0; i < p.count; i++) C.push(c.r, c.g, c.b); }, kind);
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return g;
}
// where it is put: x, height over the floor, z, turn
const SPOT = { baytar: [1.33, 1.05, -0.98, 0.3], meteo: [4.86, 0.92, -0.58, 0.8], nene: [3.98, 0.865, 2.1, 0.2], restoran: [1.45, 1.06, -1.86, 0], aptek: [0.5, 1.015, -0.98, 0.5], xestexana: [-0.35, 0.96, -1.2, 0.3] };
export const FRESH = 6; // days a cut flower stands; the pot stays
export const stands = id => { const v = J.G.vaza?.[id]; return v && (v.k === 'dibcek' || J.G.day - v.day < FRESH) ? v.k : ''; };
export function buyFlower(k, price) { const G = J.G; if (G.gul || G.money < price) return false; G.money -= price; G.gul = k; J.passTime(0.1); return true; }
export function makeVases(scene, rooms, mat) {
  const G = {}, L = Object.entries(SPOT).map(([id, [x, y, z, a]]) => { const R = rooms.find(r => r.id === id), m = new THREE.Mesh(G.qerenfil ||= build('qerenfil'), mat); m.matrixAutoUpdate = false; m.matrix.makeRotationY(a).setPosition(x, R.floor + y, z).premultiply(R.m); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); return { id, R, m }; });
  return warm => { for (const { id, R, m } of L) { const k = stands(id); m.visible = warm || !!k && !!R.near.visible; if (k && m.visible) m.geometry = G[k] ||= build(k); } };
}
