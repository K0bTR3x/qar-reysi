// What people do when nobody talks to them: they walk to a shelf, a desk or the stove, work there with their hands and come back when we step up to them.
import * as THREE from 'three';
import * as T from './track.js';
import { indoors, toWorld, floorAt } from './room.js';
import { BENCH } from './trip.js';

const B = Math.PI, F = 0, L = -Math.PI / 2, R = Math.PI / 2, { sin, cos, max, min, abs } = Math, wrap = a => Math.atan2(sin(a), cos(a));
// [what, x, z, faces, height of the top]: a place in the frame of the building, tried for walls and furniture. Only a name: done where they stand.
export const JOBS = {
  baytar: [['shelf', -0.17, -2.96, B, 1.3], ['shelf', -1.33, -2.96, B, 1.3], ['write', 0.45, -1.47, F, 1.05], ['pad'], ['mug']],
  meteo: [['tinker', 2.07, -2.02, B, 0.79], ['shelf', -0.98, 0.55, L, 1.25], ['book'], ['mug'], ['pad']],
  qaraj: [['tinker', 0.07, -3.54, B, 1.02], ['wipe', 1.5, -3.54, B, 0.97], ['rag'], ['mug']],
  restoran: [['wipe', 1.65, -2.9, L, 1.05], ['stir', 4.24, -2.93, B, 0.88], ['wipe', 5.46, -2.57, F, 1.06], ['polish'], ['pad']],
  nene: [['knead', 0.01, -2.28, B, 0.9], ['tinker', -0.59, -2.28, B, 0.8], ['low', 2.65, -0.98, B, 0.5], ['warm'], ['rag']],
  mbazar: [['write', 1.1, -0.99, F, 0.8], ['wipe', 3.5, -1.26, B, 0.86], ['call'], ['mug'], ['pad']],
  gul: [['water', 1.09, -2.66, B, 0.98], ['tinker', -0.55, -2.66, B, 0.98], ['water', 1.9, -2.66, B, 0.98], ['wipe', -0.15, -1.93, F, 0.97], ['tinker', 0.25, -2.66, B, 0.98]],
  bazar: [['shelf', 1.1, -3.46, B, 1.3], ['shelf', -0.22, -3.46, B, 1.3], ['shelf', 2.42, -3.46, B, 1.3], ['write', -0.69, -2.69, F, 1.01], ['pad']],
  aptek: [['shelf', -2.05, -2.94, B, 1.35], ['shelf', 0.5, -2.94, B, 1.35], ['write', -2.3, -1.68, F, 1.02], ['book'], ['pad']],
  xestexana: [['shelf', 1.47, -3.43, B, 1.3], ['tinker', 0, -3.43, B, 0.85], ['write', 0.87, -1.9, R, 0.96], ['pad'], ['mug']],
  polis: [['write', -1.5, -1.99, F, 0.8], ['tinker', -3.42, -2.81, B, 1.2], ['call'], ['mug'], ['pad']],
  ydm1: [['shelf', -2.05, -2.03, B, 1.3], ['shelf', -0.65, -2.03, B, 1.3], ['wipe', -0.41, -1.63, F, 0.97], ['mug'], ['rag']],
  ydm2: [['shelf', -3.45, -2.03, B, 1.3], ['write', -2.79, -1.63, F, 0.97], ['shelf', -0.65, -2.03, B, 1.3], ['polish'], ['mug']],
  ydm3: [['mug'], ['book'], ['shelf', -2.05, -2.03, B, 1.3], ['wipe', -0.41, -1.63, F, 0.97], ['warm']],
  poct: [['shelf', -0.56, -2.94, B, 1.35, 'letter'], ['stamp', -2.3, -1.67, F, 1.01], ['shelf', -2.45, -2.94, B, 1.35, 'letter'], ['write', -0.3, -1.67, F, 1.01], ['pad']],
  geyim: [['fold', -2.15, -1.72, F, 1.02], ['shelf', -1.3, -2.94, B, 1.3, 'cloth'], ['shelf', 0.24, -2.94, B, 1.3, 'cloth'], ['fold', -0.05, -1.72, F, 1.02], ['pad']],
  universitet: [['book'], ['shelf', -4.35, -4.46, B, 1.35, 'book'], ['write', -4.5, -3.14, F, 0.85], ['shelf', -2.7, -4.46, B, 1.35, 'book'], ['mug']],
  ulduz: [['write', 4.44, -3.17, F, 0.84], ['shelf', 4.35, -4.46, B, 1.35, 'book'], ['tinker', 2.97, -3.17, F, 0.83], ['book'], ['mug']],
  orxan: [['tinker', -5.54, 0.96, R, 0.9], ['tinker', -5.54, 2.44, R, 0.87], ['wipe', -6.45, 2.73, F, 1.0], ['call'], ['mug']],
  yataqxana: [['write', -3.68, -1.82, F, 1.0], ['wipe', -1.72, -1.82, F, 1.0], ['mug'], ['rag'], ['book']],
  herbi: [['pin', -2.1, -2.66, B, 1.75], ['write', -3.27, -1.94, F, 0.81], ['tinker', 0.28, -2.9, R, 0.9], ['call'], ['mug']],
  tikinti: [['shelf', 1.45, -3.87, B, 1.3], ['tinker', 2.6, -3.87, B, 0.8], ['shelf', 0.3, -3.87, B, 1.3], ['write', 1.13, -3.01, F, 1.04], ['pad']],
};
// in the yards: round the place where they wait
const yard = (x, z, ...own) => [['sweep', x + 1.15, z + 0.35, 0.5], ['sweep', x + 0.5, z - 0.9, -0.6], ['wipe', 0.92, z, L, 0.78, 'brush'], ['warm'], ...own];
Object.assign(JOBS, { ferma: yard(1.5, 7.15, ['mug'], ['pad']), taxta: yard(1.55, 8.75, ['pad'], ['rag']), karxana: yard(1.55, 11.65, ['mug'], ['rag']), kend: yard(1.5, 6.65, ['mug']), koma: yard(1.5, 6.45, ['mug'], ['rag']), dusherge: yard(1.5, 4.45, ['pad'], ['book']), baliqci: yard(1.5, 6.55, ['mug'], ['rag']) });
const HOME = { baytar: [['book'], ['mug']], ferma: [['mug'], ['warm']] }; // in the evening, in their own room

// after a delivery: beside the table [x, z, faces], then beside the place for it [x, z, faces, height of the top]
const HAUL = { meteo: [[-1.75, -0.22, F], [-0.85, -2.36, B, 0.61]], herbi: [[1.7, -0.58, F], [-4.29, 0.75, L, 0.42]] };
for (const id in BENCH) { const [, x, z] = BENCH[id], h = JOBS[id].find(q => q[0] === 'wipe')[2]; HAUL[id] = [[0, h + 0.3, B], [x, z + 0.6, B, 0.42], [1.05, h + 0.6]]; } // the last one: round the corner of the table

// things for the hands
const mat = new Map(), M = (c, side) => { const k = c + '' + !!side; if (!mat.has(k)) mat.set(k, indoors(new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true, side: side ? THREE.DoubleSide : THREE.FrontSide }))); return mat.get(k); };
const add = (g, geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, M(c)); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 9) => new THREE.CylinderGeometry(a, b, h, n);
const MAKE = {
  jar(g) { add(g, cyl(0.05, 0.05, 0.13), 0xc98a3a); add(g, cyl(0.053, 0.053, 0.03), 0xe9e2d0, 0, 0.08); add(g, box(0.07, 0.06, 0.012), 0xf3ecd8, 0, 0, 0.046); },
  letter(g) { add(g, box(0.19, 0.12, 0.012), 0xefe6cf); add(g, box(0.035, 0.03, 0.014), 0xb5432e, 0.065, 0.03); },
  cloth(g) { add(g, box(0.2, 0.025, 0.15), 0xd8d2c2); add(g, box(0.17, 0.02, 0.12), 0xb9c6c4, 0.01, 0.022, 0.005, 0, 0.2); },
  brush(g) { add(g, box(0.06, 0.035, 0.24), 0x9c6b3f, 0, 0.03); add(g, box(0.05, 0.05, 0.2), 0x3b3430, 0, -0.01); },
  mug(g) { add(g, cyl(0.042, 0.036, 0.095), 0xe8e1cf); add(g, cyl(0.036, 0.036, 0.004), 0x6b3a1c, 0, 0.046); add(g, new THREE.TorusGeometry(0.026, 0.008, 5, 9), 0xe8e1cf, -0.05); },
  pad(g) { add(g, box(0.2, 0.28, 0.012), 0x8a5a34); add(g, box(0.18, 0.24, 0.006), 0xf5efdf, 0, -0.01, 0.009); add(g, box(0.07, 0.025, 0.018), 0x9aa3a8, 0, 0.13, 0.008); },
  paper(g) { add(g, box(0.21, 0.006, 0.28), 0xf5efdf); for (let i = 0; i < 5; i++) add(g, box(0.15, 0.002, 0.008), 0x6c7a86, 0, 0.004, -0.09 + i * 0.035); },
  pen(g) { add(g, cyl(0.007, 0.005, 0.15, 6), 0x2f4f78, 0, 0.05, 0, 0.5, 0, 0.3); },
  book(g) { for (const s of [-1, 1]) { add(g, box(0.15, 0.012, 0.21), 0x7c3b2e, s * 0.074, 0, 0, 0, 0, s * 0.2); add(g, box(0.138, 0.016, 0.195), 0xf3ecda, s * 0.072, 0.013, 0, 0, 0, s * 0.2); } },
  tome(g) { add(g, box(0.05, 0.22, 0.16), 0x7c3b2e); add(g, box(0.042, 0.205, 0.155), 0xf3ecda, 0, 0, 0.008); },
  spoon(g) { add(g, cyl(0.009, 0.011, 0.34, 6), 0xb98a52, 0, 0.06); add(g, box(0.05, 0.07, 0.016), 0xb98a52, 0, -0.12); },
  pot(g) { add(g, cyl(0.15, 0.13, 0.15, 14), 0x41525c, 0, 0.075); add(g, cyl(0.135, 0.135, 0.006, 14), 0xc87f35, 0, 0.145); for (const s of [-1, 1]) add(g, box(0.06, 0.02, 0.05), 0x2b3236, s * 0.17, 0.12); },
  dough(g) { add(g, new THREE.IcosahedronGeometry(0.13, 1), 0xf0dfb8, 0, 0.03); g.children[0].scale.set(1.15, 0.45, 0.9); },
  phone(g) { add(g, box(0.045, 0.19, 0.035), 0xb5432e); add(g, box(0.05, 0.045, 0.05), 0xb5432e, 0, 0.08, 0.012); add(g, box(0.05, 0.045, 0.05), 0xb5432e, 0, -0.08, 0.012); },
  can(g) { add(g, cyl(0.075, 0.09, 0.17, 10), 0x5f8f7a); add(g, cyl(0.014, 0.02, 0.24, 7), 0x5f8f7a, 0, 0.03, 0.15, 1.0); add(g, cyl(0.035, 0.014, 0.03, 8), 0x5f8f7a, 0, 0.1, 0.255, 1.0); add(g, new THREE.TorusGeometry(0.07, 0.01, 5, 10), 0x5f8f7a, 0, 0.1, -0.02, 0, R); },
  seal(g) { add(g, box(0.06, 0.03, 0.05), 0x3b3430, 0, -0.03); add(g, cyl(0.016, 0.022, 0.07, 8), 0x9c6b3f, 0, 0.015); },
  log(g) { add(g, cyl(0.05, 0.05, 0.34, 8), 0x6b4a30, 0, 0, 0, R); add(g, cyl(0.042, 0.042, 0.346, 8), 0xd9b27c, 0, 0, 0, R); },
  broom(g) { add(g, cyl(0.014, 0.014, 1.25, 7), 0xb98a52, 0, 0.75); add(g, box(0.3, 0.07, 0.07), 0x9c6b3f, 0, 0.16); add(g, box(0.33, 0.15, 0.06), 0xd6b065, 0, 0.07); },
};
const pool = {}, take = (scene, k) => { const P = pool[k] ||= []; let o = P.find(q => !q.used); if (!o) { o = { g: new THREE.Group(), used: false, k }; MAKE[k](o.g); scene.add(o.g); P.push(o); } o.used = true; o.g.visible = false; return o; };
const USE = { shelf: ['jar'], wipe: ['cloth'], write: ['paper', 'pen'], pad: ['pad', 'pen'], mug: ['mug'], book: ['book'], stir: ['pot', 'spoon'], knead: ['dough'], low: ['log'], rag: ['cloth'], polish: ['cloth', 'mug'], call: ['phone'], water: ['can'], stamp: ['paper', 'seal'], fold: ['cloth'], sweep: ['broom'] };
const KIND = { jar: 'jar', letter: 'letter', cloth: 'cloth', book: 'tome', brush: 'brush' };

// One picture of the work: t seconds since the hands arrived, y the top, s the size of the body. l and r are the wrists, in the frame of the body: x to its left, y up, z ahead.
// out.put(n, x, y, z, rx, ry, rz) places the n-th thing
const sm = (a, b, t) => T.smooth(a, b, t), mix = (a, b, k) => a + (b - a) * k;
const DO = {
  // takes a thing from one spot, looks at it, turns it and puts it back in another
  shelf(o, t, y, s) { const C = 5.2, n = Math.floor(t / C), u = t % C, a = (n % 3 - 1) * 0.2, b = ((n + 1) % 3 - 1) * 0.2, ya = y + (n % 2 ? 0.16 : -0.06), yb = y + (n % 2 ? -0.06 : 0.16), off = sm(0.5, 1.4, u), on = sm(3.0, 4.0, u), x = mix(mix(a, 0, off), b, on), h = mix(mix(ya, 1.15 * s, off), yb, on), z = mix(mix(0.52, 0.34, off), 0.52, on), away = sm(4.3, 4.8, u) * (1 - 0), back = 1 - sm(0, 0.45, u), g = max(away, back);
    o.l.set(x + 0.075 + g * 0.05, h - 0.02 - g * 0.12, z - 0.09 - g * 0.1); o.r.set(x - 0.075 - g * 0.05, h - 0.02 - g * 0.12, z - 0.09 - g * 0.1); o.put(0, x, h, z, 0, sin(sm(1.5, 2.8, u) * 6.28) * 0.5, 0); o.nod = mix(h > 1.3 * s ? -0.05 : 0.1, 0.38, off * (1 - on)); o.look = x * 0.9; },
  wipe(o, t, y) { const x = sin(t * 0.55) * 0.13, a = t * 4.4; o.r.set(x - 0.1 + cos(a) * 0.07, y + 0.05, 0.38 + sin(a) * 0.06); o.l.set(0.2, y + 0.05, 0.3); o.put(0, o.r.x + 0.01, y + 0.02, o.r.z + 0.09, 0, sin(a) * 0.25, 0); o.nod = 0.36; o.look = x; o.lean = 0.1; },
  write(o, t, y) { const c = t % 7, think = sm(4.6, 5.1, c) * (1 - sm(6.5, 7, c)), x = -0.09 + (c * 0.9 % 1) * 0.1; o.l.set(0.16, y + 0.05, 0.3); o.r.set(x - 0.02, y + 0.07 + abs(sin(t * 11)) * 0.008 + think * 0.07, 0.3 + sin(t * 17) * 0.005 - think * 0.05); o.put(0, 0.03, y + 0.008, 0.42, 0, 0.12, 0); o.put(1, o.r.x + 0.03, o.r.y - 0.02, o.r.z + 0.09, 0, 0, 0); o.nod = mix(0.42, 0.02, think); o.look = think * 0.35; o.lean = 0.1 * (1 - think); },
  pad(o, t, y, s) { const c = t % 8, up = sm(3.6, 4.1, c) * (1 - sm(6.6, 7.1, c)), h = 1.08 * s; o.l.set(0.13, h - 0.07, 0.27); o.put(0, 0.05, h + 0.05, 0.37, -0.75, B, 0); o.r.set(-0.05 + (c * 0.8 % 1) * 0.05, h + 0.02 - up * 0.07, 0.24 - up * 0.02); o.put(1, o.r.x + 0.02, o.r.y + 0.03, o.r.z + 0.07, -0.4, 0, 0); o.nod = mix(0.4, -0.04, up); o.look = up * sin(t * 1.4) * 0.5; },
  mug(o, t, y, s) { const c = t % 7.5, up = sm(2, 3, c) * (1 - sm(4.4, 5.3, c)), m = o.mouth, h = mix(1.12 * s, m.y - 0.03, up), z = mix(0.3, m.z + 0.06, up), x = mix(-0.09, m.x - 0.005, up); o.r.set(x - 0.055, h - 0.02, z - 0.07); o.l.set(mix(0.06, 0.14, up), mix(h - 0.03, 1.0 * s, up), mix(z - 0.07, 0.2, up)); o.put(0, x, h, z, -up * 0.75, 0, 0); o.grip = 0.9; o.nod = mix(0.16, -0.12, up); o.look = (1 - up) * sin(t * 0.5) * 0.3; },
  book(o, t, y, s) { const c = t % 9, p = sm(6, 6.5, c) * (1 - sm(7, 7.6, c)), h = 1.1 * s; o.l.set(0.13, h - 0.04, 0.24); o.r.set(-0.13 + p * 0.12, h - 0.04 + p * 0.09, 0.24 + p * 0.04); o.put(0, 0, h + 0.015, 0.34, 0.6, 0, 0); o.nod = 0.4; o.look = sin(t * 0.9) * 0.1; },
  tinker(o, t, y) { const a = sin(t * 0.7) * 0.1, w = t % 3.4 < 2.3 ? 1 : 0.15; o.r.set(-0.09 + a + sin(t * 6) * 0.012 * w, y + 0.13 + cos(t * 5) * 0.012 * w, 0.41); o.l.set(0.1 + a * 0.5, y + 0.11 + sin(t * 3.1) * 0.01 * w, 0.39 + cos(t * 2.2) * 0.015); o.nod = 0.33; o.look = a; o.lean = 0.1; },
  stir(o, t, y) { const a = t * 2.6; o.put(0, 0, y, 0.47); o.r.set(-0.02 + cos(a) * 0.045, y + 0.3, 0.36 + sin(a) * 0.045); o.l.set(0.2, y + 0.1, 0.33); o.put(1, cos(a) * 0.055, y + 0.2, 0.46 + sin(a) * 0.05, 0.12 * sin(a), 0, -0.12 * cos(a)); o.nod = 0.36; },
  knead(o, t, y) { const p = (1 - cos(t * 3.2)) / 2; o.put(0, 0, y + 0.02, 0.44 + p * 0.02, 0, sin(t * 0.4), 0); o.l.set(0.07, y + 0.11 - p * 0.03, 0.29 + p * 0.07); o.r.set(-0.07, y + 0.11 - p * 0.03, 0.29 + p * 0.07); o.nod = 0.38; o.lean = 0.06 + p * 0.1; },
  low(o, t) { const c = t % 5, p = sm(0.6, 1.4, c) * (1 - sm(2.6, 3.4, c)); o.down = sm(0, 1, t); o.l.set(0.1, 0.5, 0.36 + p * 0.13); o.r.set(-0.1, 0.5, 0.36 + p * 0.13); if (c < 2.3) o.put(0, 0, 0.55, 0.44 + p * 0.16); o.nod = 0.1; },
  rag(o, t, y, s) { const a = sin(t * 5) * 0.045 * (t % 5 < 3.6 ? 1 : 0.2), h = 1.06 * s; o.l.set(0.06, h + 0.02, 0.27 + a); o.r.set(-0.06, h, 0.27 - a); o.put(0, 0, h + 0.03, 0.35, 0.5, 0, a * 4); o.nod = 0.3; o.look = sin(t * 0.45) * 0.2; },
  polish(o, t, y, s) { const a = t * 5.5, h = 1.1 * s; o.l.set(0.09, h - 0.03, 0.27); o.r.set(-0.05 + cos(a) * 0.02, h + 0.05 + sin(a) * 0.015, 0.26); o.put(1, 0.05, h + 0.02, 0.35, 0.3, 0, -0.35); o.put(0, 0.0 + cos(a) * 0.02, h + 0.08 + sin(a) * 0.012, 0.35, 0.3, a * 0.2, 0.2); o.nod = 0.3; },
  call(o, t, y, s) { const m = o.mouth, k = sin(t * 2.2) * 0.02 * (t % 6 < 3.5 ? 1 : 0.1); o.l.set(m.x + 0.125, m.y - 0.07, m.z - 0.15); o.put(0, m.x + 0.105, m.y + 0.005, m.z - 0.07, 0.45, -R, 0); o.grip = 0.6; o.nod = 0.05 + k * 2; o.look = sin(t * 0.4) * 0.3; },
  water(o, t, y) { const c = t % 4.4, p = sm(0.4, 1.2, c) * (1 - sm(3.2, 4, c)), x = (Math.floor(t / 4.4) % 3 - 1) * 0.16 * sm(0, 0.8, c); o.r.set(x - 0.02, y + 0.3, 0.27); o.l.set(0.2, 1.0, 0.2); o.put(0, x, y + 0.2 + p * 0.03, 0.33, p * 0.55, 0, 0); o.grip = 0.8; o.nod = 0.3; o.look = x; },
  stamp(o, t, y) { const c = t % 1.5, p = sm(0.15, 0.5, c) * (1 - sm(0.62, 0.95, c)); o.l.set(0.17, y + 0.05, 0.3); o.r.set(-0.05, y + 0.24 - p * 0.13, 0.33); o.put(0, 0.02, y + 0.008, 0.42, 0, 0.06, 0); o.put(1, -0.03, y + 0.17 - p * 0.12, 0.42); o.nod = 0.34; },
  fold(o, t, y) { const c = t % 3.6, p = sm(0.3, 1.4, c) * (1 - sm(2.4, 3.3, c)), h = sin(p * B) * 0.1; o.l.set(0.17 - p * 0.13, y + 0.06 + h, 0.34); o.r.set(-0.15, y + 0.06, 0.34); o.put(0, 0, y + 0.02, 0.44, 0, 0.05, 0, 1.5 - p * 0.55); o.nod = 0.36; },
  sweep(o, t, y, s) { const a = sin(t * 2.3), x = a * 0.2; o.r.set(-0.06 + x * 0.25, 1.18 * s, 0.24); o.l.set(0.1 + x * 0.6, 0.9 * s, 0.33); const tx = 0.05 + x * 1.8; o.put(0, tx, 0.02 + max(0, cos(t * 2.3)) * 0.02, 0.62, -0.32, 0, (tx - o.r.x) * 0.8); o.grip = 0.9; o.nod = 0.28; o.look = x; o.lean = 0.12; },
  warm(o, t, y, s) { const c = t % 6, up = sm(3, 3.6, c) * (1 - sm(5, 5.6, c)), a = sin(t * 9) * 0.03 * (1 - up), m = o.mouth, h = mix(1.13 * s, m.y - 0.07, up), z = mix(0.27, m.z + 0.03, up); o.l.set(0.045, h, z + a); o.r.set(-0.045, h, z - a); o.nod = mix(0.1, 0.16, up); },
  pin(o, t, y) { const c = Math.floor(t / 2.6), u = sm(0, 0.7, t % 2.6), q = n => [(n * 37 % 5 - 2) * 0.13 - 0.08, y + (n * 23 % 4 - 1.5) * 0.11], a = q(c), b = q(c + 1); o.r.set(mix(a[0], b[0], u), mix(a[1], b[1], u), 0.46); o.nod = -0.12; o.look = o.r.x; },
};

export function makeChores(scene) {
  const o = { l: new THREE.Vector3(), r: new THREE.Vector3(), mouth: new THREE.Vector3() }, A = new THREE.Vector3(), HL = new THREE.Vector3(), HR = new THREE.Vector3(), feet = [new THREE.Vector3(), new THREE.Vector3()], E = new THREE.Euler(), m4 = new THREE.Matrix4(), SC = new THREE.Vector3(); let g = null, c0 = null;
  o.put = (n, x, y, z, rx = 0, ry = 0, rz = 0, wide = 1) => { const q = c0.props[n]; if (!q || c0.w < 0.55) return; q.g.visible = true; q.g.matrixAutoUpdate = false; m4.makeRotationFromEuler(E.set(rx, ry, rz)); m4.setPosition(x, y, z); q.g.matrix.multiplyMatrices(g.matrix, m4).scale(SC.set(wide, 1, 1)); q.g.matrixWorldNeedsUpdate = true; };
  const spots = new Map(), clear = (R, a, b) => { if (!R) return true; const s = sin(R.ry), c = cos(R.ry), q = (x, z) => [c * (x - R.x) - s * (z - R.z), s * (x - R.x) + c * (z - R.z)], [x0, z0] = q(...a), [x1, z1] = q(...b), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.1); for (let i = 1; i <= n; i++) { const x = mix(x0, x1, i / n), z = mix(z0, z1, i / n); if (R.solid.some(w => abs(x - w.x) < w.w / 2 + 0.22 && abs(z - w.z) < w.d / 2 + 0.22)) return false; } return true; };
  // straight if nothing is in the way, else round one corner
  const route = (p, a, b) => { if (clear(p.room, a, b)) return [b]; for (const d of [0.5, 0.9, 1.4]) for (let i = 0; i < 12; i++) for (const o of [a, b]) { const m = [o[0] + sin(i * B / 6) * d, o[1] + cos(i * B / 6) * d]; if (clear(p.room, a, m) && clear(p.room, m, b)) return [m, b]; } return [b]; };
  const list = p => { const k = p.id + (p.spot || 0); if (!spots.has(k)) spots.set(k, ((p.spot ? HOME[p.id] : JOBS[p.id]) || []).map(([kind, x, z, face = 0, y = 1, thing]) => { const at = x !== undefined, f = { x: p.base.x, z: p.base.z, ry: p.base.ry }, [X, Z] = at ? toWorld(f, x, z) : [p.x, p.z]; return { kind, at, x: X, z: Z, a: at ? p.base.ry + face : p.yaw, y, thing }; })); return spots.get(k); };
  const drop = c => { for (const q of c.props) { q.used = false; q.g.visible = false; } c.props = []; };
  const api = {
    list, route, parcel: null, // what stands on the table now
    stop(p) { const c = p.ch; if (!c) return; drop(c); if (c.load && c.n < 4) c.load.m.copy(c.end); p.ch = null; },
    // takes the parcel from the table and puts it away
    haul(p, load, hold) {
      const H = HAUL[p.id]; if (!H || p.ch) return; const f = { x: p.base.x, z: p.base.z, ry: p.base.ry }, W = q => toWorld(f, q[0], q[1]), A0 = W(H[0]), B0 = W(H[1]), t = new THREE.Vector3().setFromMatrixPosition(load.m), from = { q: new THREE.Quaternion().setFromRotationMatrix(load.m), v: t }, y = p.room ? p.y : 0, a = p.base.ry + H[1][2], ex = B0[0] + sin(a) * 0.62, ez = B0[1] + cos(a) * 0.62;
      const top = (p.room ? y : T.surface(ex, ez)) + H[1][3], end = new THREE.Matrix4().makeRotationY(a + 0.08).setPosition(ex, top, ez); let q0 = Math.atan2(load.m.elements[8], load.m.elements[10]); const way = (x, z) => p.room ? route(p, x, z) : [W(H[2]), z];
      p.ch = { j: { kind: 'haul' }, load, hold, from, end, n: 0, k: 'haul', x: p.x, z: p.z, y: p.y, a: p.yaw + p.body, t: 0, w: 0, props: [], way: way([p.x, p.z], A0), face: [Math.atan2(t.x - A0[0], t.z - A0[1]), a], next: p.room ? route(p, A0, B0) : [W(H[2]), B0], look: p.look, stuck: 0, turn: q0, dn: 0 }; p.body = 0;
    },
    haulTick(p, dt, who, near) {
      const c = p.ch, r = p.rig, h = c.hold; g = r.group; c.t += dt; let v = 0, face = c.a, dn = 0, hands = c.n === 2 ? 1 : 0; const gone = api.parcel !== c.load; if (gone && c.n < 4) { c.n = 4; c.t = 0; c.way = route(p, [c.x, c.z], [p.x, p.z]); }
      if (c.way.length) { const [x, z] = c.way[0], dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); face = d > 0.05 ? Math.atan2(dx, dz) : c.a; const e = wrap(face - c.a), b = near && Math.hypot(who.x - c.x, who.z - c.z) < 0.75 && abs(wrap(Math.atan2(who.x - c.x, who.z - c.z) - face)) < 1; c.stuck = b ? c.stuck + dt : 0;
        if ((!b || c.stuck > 2.5) && abs(e) < 0.6) { v = min(c.n === 2 ? 0.9 : 1.1, d * 2.6 + 0.22); const m = min(d, v * dt); c.x += dx / (d || 1) * m; c.z += dz / (d || 1) * m; } if (d < (c.way.length > 1 ? 0.12 : 0.03)) c.way.shift(); if (!c.way.length) c.t = 0; }
      else if (c.n === 0 || c.n === 2) { face = c.face[c.n / 2]; if (abs(wrap(face - c.a)) < 0.05) { c.n++; c.t = 0; } }
      else if (c.n === 1) { hands = 1; if (c.t > 1.5) { c.n = 2; c.t = 0; c.way = c.next.slice(); } }
      else if (c.n === 3) { dn = sm(0, 1.1, c.t) * (1 - sm(1.7, 2.5, c.t)); hands = c.t < 1.35 ? 1 : 0; if (c.t > 2.5) { c.n = 4; c.t = 0; c.load.m.copy(c.end); c.way = p.room ? route(p, [c.x, c.z], [p.x, p.z]) : [[p.x, p.z]]; } }
      else { face = p.yaw; if (abs(wrap(face - c.a)) < 0.05 && c.w < 0.02) { p.ch = null; p.look = c.look; p.t = 0; p.rest = 2 + Math.random() * 3; r.play('idle', 0.3); g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; r.step(dt, 0); r.turn(c.look); return; } }
      const e = wrap(face - c.a); c.a += T.clamp(e, -2.8 * dt, 2.8 * dt); const turning = abs(e) > 0.15; r.play(v > 0 || turning ? 'walk' : 'idle', 0.28); r.step(dt, max(v, turning ? 0.65 : 0));
      if (!p.room) c.y = floorAt(c.x, c.z) ?? T.surface(c.x, c.z); g.position.set(c.x, c.y, c.z); g.rotation.y = c.a; g.updateMatrix(); g.updateMatrixWorld(true); c.w += T.clamp(hands - c.w, -dt * 2.4, dt * 2.2); const w = c.w * c.w * (3 - 2 * c.w);
      // the parcel: lifted off the table, in front of the chest, down onto its place
      if (c.n > 0 && c.n < 4) { const k = c.n === 1 ? sm(0.55, 1.4, c.t) : 1, l = c.n === 3 ? sm(0.1, 1.25, c.t) : 0, M0 = c.load.m; HL.set(0, h.y, h.z).applyMatrix4(g.matrix); const yaw = c.a + 0, turn = wrap(c.turn - c.face[0]), flip = Math.round(turn / (B / 2)) * (B / 2); // it keeps the side that is nearest to us
        const ya = mix(c.turn, c.turn + wrap(yaw + flip - c.turn), k), yb = Math.atan2(c.end.elements[8], c.end.elements[10]) + flip; A.copy(c.from.v).lerp(HL, k); if (k < 1) A.y += sin(k * B) * 0.05; HR.setFromMatrixPosition(c.end); if (l) { const s = sm(0, 0.75, l); A.x = mix(A.x, HR.x, s); A.z = mix(A.z, HR.z, s); A.y = mix(A.y, HR.y, l); } M0.makeRotationY(ya + wrap(yb - ya) * l).setPosition(A.x, A.y, A.z); c.at ||= new THREE.Vector3(); c.at.copy(A); }
      const tall = T.clamp((0.95 - (c.end.elements[13] - c.y)) / 0.5, 0, 1); dn *= tall; const lean = c.n === 1 ? T.clamp((Math.hypot(c.from.v.x - c.x, c.from.v.z - c.z) - 0.42) * 1.6, 0.15, 0.6) * w * (1 - sm(0.6, 1.35, c.t)) : 0;
      if (r.stance && (dn > 0.01 || lean > 0.01)) { A.set(0, r.hipY() - dn * 0.34, -lean * 0.25 - dn * 0.17).applyMatrix4(g.matrix); feet[0].set(0.12, 0, 0.02 + dn * 0.12).applyMatrix4(g.matrix); feet[1].set(-0.12, 0, 0.02 - dn * 0.12).applyMatrix4(g.matrix); r.stance(1, A, feet, lean + dn * 0.62, 0); }
      if (w > 0.01 && c.at) { const S = sin(c.a), C = cos(c.a), back = c.n === 2 ? 0 : 0; HL.set(c.at.x + C * h.hx - S * back, c.at.y + h.hy, c.at.z - S * h.hx - C * back); HR.set(c.at.x - C * h.hx - S * back, c.at.y + h.hy, c.at.z + S * h.hx - C * back); r.hold(w, HL, HR); }
      const q = wrap(Math.atan2(who.x - c.x, who.z - c.z) - c.a), look = near && c.n === 2 && abs(q) < 1.5 && c.t % 5 > 3.4 ? T.clamp(q, -0.9, 0.9) : 0; c.look += (look - c.look) * (1 - Math.exp(-dt * 5)); c.dn += ((c.n === 1 || c.n === 3 ? 0.35 : 0) - c.dn) * (1 - Math.exp(-dt * 5)); r.turn(c.look, 0.4, c.dn);
    },
    start(p, n) { const L = list(p); if (!L.length) return; if (n === undefined) { do n = Math.floor(Math.random() * L.length); while (L.length > 1 && n === p.last); } p.last = n; const j = L[n]; p.ch = { j, k: 'go', x: p.x, z: p.z, a: p.yaw + p.body, y: p.y, t: 0, w: 0, props: [], dur: 9 + Math.random() * 8, way: j.at ? route(p, [p.x, p.z], [j.x, j.z]) : [], look: 0, stuck: 0 }; p.body = 0; },
    // wanted: we have come to talk; who: us. Returns false when they are back at their place
    tick(p, dt, who, wanted, near) {
      const c = p.ch, r = p.rig, j = c.j; g = r.group; c0 = c; c.t += dt; let v = 0, face = c.a, turning = false;
      if (wanted && c.k !== 'back' && c.k !== 'end') { c.k = 'end'; c.t = 0; } // finishes the movement, then comes
      if (c.way.length && (c.k === 'go' || c.k === 'back')) { const [x, z] = c.way[0], dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); face = d > 0.05 ? Math.atan2(dx, dz) : c.a; const e = wrap(face - c.a), b = Math.hypot(who.x - c.x, who.z - c.z) < 0.75 && abs(wrap(Math.atan2(who.x - c.x, who.z - c.z) - face)) < 1;
        if (b && near) { c.stuck += dt; if (c.stuck > 2 && c.k === 'go') { c.k = 'end'; c.t = 1; c.stuck = 0; } } else { c.stuck = 0; if (abs(e) < 0.6) { v = min(wanted ? 1.3 : 1.05, d * 2.6 + 0.22); const m = min(d, v * dt); c.x += dx / (d || 1) * m; c.z += dz / (d || 1) * m; } } if (d < (c.way.length > 1 ? 0.12 : 0.03)) c.way.shift(); }
      else if (c.k === 'go') { face = j.a; if (abs(wrap(face - c.a)) < 0.05) { c.k = 'do'; c.t = 0; c.props = (USE[j.kind] || []).map((q, i) => take(scene, i === 0 && j.thing ? KIND[j.thing] : q)); } }
      else if (c.k === 'do') { if (c.t > c.dur) { c.k = 'end'; c.t = 0; } }
      else if (c.k === 'end') { if (c.w < 0.03) { drop(c); // on to the next job, or home
        const L = list(p), rest = L.filter(q => q.at && q !== j), nx = !wanted && j.at && Math.random() < 0.55 && rest.length ? rest[Math.floor(Math.random() * rest.length)] : null;
        if (nx) { c.j = nx; p.last = L.indexOf(nx); c.k = 'go'; c.dur = 9 + Math.random() * 8; c.way = route(p, [c.x, c.z], [nx.x, nx.z]); } else { c.k = 'back'; c.way = Math.hypot(c.x - p.x, c.z - p.z) > 0.04 ? route(p, [c.x, c.z], [p.x, p.z]) : []; } c.t = 0; } }
      else { face = p.yaw; if (abs(wrap(face - c.a)) < 0.05) { api.stop(p); p.t = 0; p.rest = 2 + Math.random() * 4; r.play('idle', 0.3); g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; r.step(dt, 0); r.turn(c.look); p.look = c.look; return false; } }
      const e = wrap(face - c.a); c.a += T.clamp(e, -3.2 * dt, 3.2 * dt); turning = abs(e) > 0.15; r.play(v > 0 || turning ? 'walk' : 'idle', 0.28); r.step(dt, max(v, turning ? 0.65 : 0));
      if (!p.room) c.y = floorAt(c.x, c.z) ?? T.surface(c.x, c.z); g.position.set(c.x, c.y, c.z); g.rotation.y = c.a; g.updateMatrix(); g.updateMatrixWorld(true);
      c.w += T.clamp((c.k === 'do' ? 1 : 0) - c.w, -dt * 2.0, dt * 1.9); const w = c.w * c.w * (3 - 2 * c.w);
      // a glance at us when we come in, and now and then later
      c.seen = near ? (c.seen || 0) + dt : 0; const q = wrap(Math.atan2(who.x - c.x, who.z - c.z) - c.a), glance = near && abs(q) < 1.9 && (c.seen > 0.3 && c.seen < 2.4 || c.seen % 11 > 9.4) ? 1 : 0; c.gl = (c.gl || 0) + (glance - (c.gl || 0)) * (1 - Math.exp(-dt * 4)); let nod = 0, look = 0;
      if (c.w > 0.004 && c.k !== 'go' && c.k !== 'back') {
        r.headAt(A); g.worldToLocal(A); p.tall ||= T.clamp(A.y / 1.5, 0.85, 1.12); o.mouth.set(A.x, A.y + 0.05, A.z + 0.1); o.l.set(NaN, 0, 0); o.r.set(NaN, 0, 0); o.nod = o.look = o.lean = o.down = o.grip = 0; for (const q of c.props) if (c.w < 0.55 || j.kind === 'low') q.g.visible = false; c.h = (c.h || 0) + dt; DO[j.kind](o, c.k === 'do' ? c.h : c.h, j.y, p.tall);
        if (r.stance && (o.lean || o.down)) { const lean = o.lean * w, dn = o.down * w, hy = r.hipY(); A.set(0, hy - dn * 0.3, -lean * 0.25 - dn * 0.16).applyMatrix4(g.matrix); feet[0].set(0.11, 0, 0.02 + dn * 0.1).applyMatrix4(g.matrix); feet[1].set(-0.11, 0, 0.02 - dn * 0.12).applyMatrix4(g.matrix); r.stance(w, A, feet, o.lean + o.down * 0.5, 0); }
        nod = o.nod * w; look = T.clamp(o.look * w, -0.6, 0.6); const a = isNaN(o.l.x) ? null : HL.copy(o.l).applyMatrix4(g.matrix), b = isNaN(o.r.x) ? null : HR.copy(o.r).applyMatrix4(g.matrix); r.hold(w, a, b, o.grip);
      }
      const turn = mix(look, T.clamp(q, -1.1, 1.1), c.gl); c.look += (turn - c.look) * (1 - Math.exp(-dt * 7)); r.turn(c.look, 0.4, nod * (1 - c.gl)); return true;
    },
  };
  return api;
}
