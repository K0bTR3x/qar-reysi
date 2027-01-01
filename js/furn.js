// Ready furniture (furnmesh.js) in our own colours, for the rooms in room.js. Fronts look along +z.
import * as THREE from 'three';
import { MODELS, DATA } from './furnmesh.js';

const TINT = { Wood: 0x9a6238, Wood_Dark: 0x6b4126, Wood_Light: 0xb98350, White: 0xf0ebe0, 'White.002': 0xf0ebe0, LightMetal: 0xaab3b8, Grey: 0x8b9195, DarkMetal: 0x4a4d52, Metal: 0xb98a45, Black: 0x2f2f33, Kitchen: 0x6f9488, KitchenTop: 0xe6dcc6, Couch_Beige: 0xcdb894, Couch_BeigeDark: 0xb59d78, Couch_Blue: 0x4a7a96, Couch_Green: 0x5b7a52, Couch_Mustard: 0xd39a3a, Red: 0xb5432e, DarkRed: 0x9a4634, LightOrange: 0xe0b264, Plant_Green: 0x6fa24c, DarkGreen: 0x4f7a42, Brown: 0x4a3020, Cushin: 0xe6d3ad, Marble: 0xd9cdb8, Mirror: 0x9fb4bc, Glass: 0x2a3a44, Light: [4.2, 2.9, 1.5] };
let raw = null; const done = new Map();
function parts(name) {
  if (done.has(name)) return done.get(name); raw ||= Uint8Array.from(atob(DATA), c => c.charCodeAt(0)); const [o, n, groups] = MODELS[name], V = new Int16Array(raw.buffer.slice(o, o + n * 6)); let at = o + n * 6;
  const list = groups.map(([mat, , len]) => {
    const I = new Uint16Array(raw.buffer.slice(at, at + len * 2)), P = new Float32Array(len * 3), N = new Float32Array(len * 3), fn = [], by = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); at += len * 2;
    for (let i = 0; i < len; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = V[I[i] * 3 + j] / 2000;
    for (let t = 0; t < len; t += 3) { a.fromArray(P, t * 3); b.fromArray(P, t * 3 + 3).sub(a); c.fromArray(P, t * 3 + 6).sub(a); const q = b.clone().cross(c); fn.push(q); for (let k = 0; k < 3; k++) (by.get(I[t + k]) || by.set(I[t + k], []).get(I[t + k])).push(q); }
    for (let i = 0; i < len; i++) { const f = fn[i / 3 | 0], fl = f.length() || 1; a.set(0, 0, 0); for (const q of by.get(I[i])) if (q.dot(f) > 0.8 * fl * q.length()) a.add(q); a.normalize().toArray(N, i * 3); } // soft where the bend is slight, sharp at edges
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return [mat, g];
  }); done.set(name, list); return list;
}
// put: the drawing helper of town.js, tint: other colours for this piece, s: 0.5 is life size for most of the pack
export const furnish = (put, name, x, y, z, ry = 0, s = 0.5, tint = {}) => { for (const [m, g] of parts(name)) put(g, tint[m] ?? TINT[m] ?? 0x999999, x, y, z, 0, ry, 0, s); };
