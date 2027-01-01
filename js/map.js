// Map drawing: a sheet of flat triangles plus vector roads, shared by the corner map and the big map.
import * as T from './track.js';
import { FOOT } from './town.js';

const octa = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); };
export const MAP = { town: T.TOWN };
const E = 1900, PX = 1520, G = 62; // half size in metres, picture size in pixels, triangles per side
let relief = null, roads = null, wood = null, bare = null;
export const layers = () => { if (!relief) build(); return { relief, bare, roads, wood, R: E }; };
function build() {
  relief = document.createElement('canvas'); relief.width = relief.height = PX; const c = relief.getContext('2d'), n = G + 1, r = T.rng(515), V = [], cell = 2 * E / G, q = PX / (2 * E);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const e = i && j && i < G && j < G ? cell * 0.7 : 0, x = E - i * cell + (r() - 0.5) * e, z = E - j * cell + (r() - 0.5) * e; V.push([x, z, T.natural(x, z)]); } // left is +x, up is +z
  wood = (x, z, h) => T.smooth(1, 1.35, T.townDist(x, z)) * T.clamp(0.42 + 0.75 * T.fbm(x / 75, z / 75, 3)) * T.clamp(1.5 - h / 60);
  const face = (a, b, d) => {
    const x = (a[0] + b[0] + d[0]) / 3, z = (a[1] + b[1] + d[1]) / 3, h = (a[2] + b[2] + d[2]) / 3, ux = b[0] - a[0], uz = b[1] - a[1], uh = b[2] - a[2], vx = d[0] - a[0], vz = d[1] - a[1], vh = d[2] - a[2], k = ux * vz - uz * vx || 1, gx = (uh * vz - vh * uz) / k, gz = (vh * ux - uh * vx) / k;
    const l = T.clamp(0.96 - gx * 0.55 - gz * 0.75, 0.62, 1.12), s = T.snowAt(x, z) > 0.5, w = wood(x, z, h) > 0.48; let q3 = s ? (w ? [176, 205, 204] : [226, 235, 245]) : w ? [98, 148, 84] : [150, 178, 98]; if (h > 75) q3 = s ? [205, 216, 232] : [150, 152, 150];
    const j2 = 0.97 + r() * 0.06; c.fillStyle = c.strokeStyle = `rgb(${q3.map(v => Math.min(255, v * l * j2) | 0)})`; c.beginPath(); for (const p of [a, b, d]) c.lineTo((E - p[0]) * q, (E - p[1]) * q); c.closePath(); c.fill(); c.stroke();
  };
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const a = V[j * n + i], b = V[j * n + i + 1], d = V[j * n + n + i], e = V[j * n + n + i + 1]; if (i + j & 1) { face(a, b, d); face(b, e, d); } else { face(a, b, e); face(a, e, d); } }
  // the lake as one many-sided shape
  c.beginPath(); for (let k = 0; k < 26; k++) { const a = k / 26 * 6.28318, dx = Math.cos(a), dz = Math.sin(a); let R = 10; while (R < 700 && T.lakeDist(T.LAKE.x + dx * R, T.LAKE.z + dz * R) < 1.1) R += 6; c.lineTo((E - T.LAKE.x - dx * R) * q, (E - T.LAKE.z - dz * R) * q); } c.closePath(); c.fillStyle = '#7fc3e0'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#a9dcf0'; c.stroke();
  bare = document.createElement('canvas'); bare.width = bare.height = PX; bare.getContext('2d').drawImage(relief, 0, 0); // the big map draws its own trees
  for (let k = 0; k < 5200; k++) { const x = (r() - 0.5) * 2 * E, z = (r() - 0.5) * 2 * E; if (T.lakeDist(x, z) < 1.2 || T.natural(x, z) > 70 || wood(x, z, 0) < 0.45) continue; const X = (E - x) * q, Y = (E - z) * q, s = T.snowAt(x, z) > 0.5; c.fillStyle = s ? '#5d9a86' : '#4d8f4e'; c.beginPath(); c.moveTo(X, Y - 6); c.lineTo(X - 3, Y + 2); c.lineTo(X, Y + 2); c.fill(); c.fillStyle = s ? '#3f7a6a' : '#386f3d'; c.beginPath(); c.moveTo(X, Y - 6); c.lineTo(X, Y + 2); c.lineTo(X + 3, Y + 2); c.fill(); }
  roads = T.ROADS.map(R => { const p = new Path2D(); for (let i = R.a; i < R.b; i += i + 2 < R.b ? 2 : 1) p.lineTo(-T.RX[i], -T.RZ[i]); if (R.loop) p.closePath(); return p; });
}
let cache = [];
export function pathOf(from, to) { if (cache[0] !== from || cache[1] !== to) cache = [from, to, T.path(from, T.field(to))]; return cache[2]; }
const DOT = { shop: '#d8a012', site: '#2b6cb0', home: '#8447b5', house: '#b5476b', food: '#d8a012', fuel: '#1b9e58', shelter: '#8a5a2a', view: '#8b96a5' };

// o: w,h canvas size; x,z centre; k pixels per metre; rot heading that points up; route sample list
export function drawMap(c, o) {
  if (!relief) build();
  const { w, h, k, dpr } = o; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.save();
  if (o.round) { octa(c, w / 2, h / 2, w / 2 - 3); c.clip(); }
  c.fillStyle = '#d5e0ea'; c.fillRect(0, 0, w, h);
  const cy = o.round ? h * 0.62 : h / 2; c.translate(w / 2, cy); if (o.rot !== undefined) c.rotate(Math.atan2(Math.sin(o.rot), Math.cos(o.rot))); c.scale(k, k); c.translate(o.x, o.z);
  c.imageSmoothingEnabled = true; c.drawImage(relief, -E, -E, 2 * E, 2 * E); c.lineCap = c.lineJoin = 'bevel'; c.lineCap = 'square';
  if (o.feet) { c.fillStyle = '#54708a'; for (const f of FOOT) { if (Math.abs(f.x - o.x) > w / k || Math.abs(f.z - o.z) > h / k) continue; c.save(); c.translate(-f.x, -f.z); c.rotate(-f.ry); c.fillRect(-f.w / 2, -f.d / 2, f.w, f.d); c.restore(); } }
  const W = Math.max(8, 3.2 * dpr / k); for (const [a, s] of [[W * 1.6, '#2c3e52'], [W, '#ffffff']]) { c.lineWidth = a; c.strokeStyle = s; for (const p of roads) c.stroke(p); }
  if (o.route) { c.beginPath(); for (let i = 0; i < o.route.length; i += i + 2 < o.route.length ? 2 : 1) c.lineTo(-T.RX[o.route[i]], -T.RZ[o.route[i]]); c.lineWidth = W * 0.8; c.strokeStyle = '#ff5a1a'; c.stroke(); }
  if (o.stops) for (const s of o.stops) {
    // every mark stays on its real spot; beyond the edge the orange route line shows the way
    const x = s.x, z = s.z, g = s.id === o.goal, R = (g ? 11 : 8) / k; if (Math.hypot(x - o.x, z - o.z) > Math.hypot(w, h) / k) continue;
    c.beginPath(); c.save(); c.translate(-x, -z); if (o.rot !== undefined) c.rotate(-o.rot); c.moveTo(0, -R * 1.35); c.lineTo(R * 1.35, 0); c.lineTo(0, R * 1.35); c.lineTo(-R * 1.35, 0); c.closePath(); c.restore(); c.fillStyle = g ? '#ff5a1a' : DOT[s.type]; c.strokeStyle = '#fff'; c.lineWidth = 3 / k; c.fill(); c.stroke();
  }
  if (o.parked) { const q = 6 / k; c.save(); c.translate(-o.parked.x, -o.parked.z); c.rotate(-o.parked.yaw); c.fillStyle = '#16233a'; c.strokeStyle = '#fff'; c.lineWidth = 3 / k; c.beginPath(); c.rect(-q, -q * 1.7, q * 2, q * 3.4); c.stroke(); c.fill(); c.restore(); }
  if (o.car) { c.translate(-o.car.x, -o.car.z); c.rotate(-o.car.yaw); const q = 1.15 * dpr / k; c.scale(q, q); c.beginPath(); c.moveTo(0, -9); c.lineTo(6.5, 7); c.lineTo(0, 4); c.lineTo(-6.5, 7); c.closePath(); c.fillStyle = '#16233a'; c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.stroke(); c.fill(); }
  c.restore();
  if (o.round) { octa(c, w / 2, h / 2, w / 2 - 4); c.lineWidth = 8; c.strokeStyle = '#16293a'; c.stroke(); }
}
