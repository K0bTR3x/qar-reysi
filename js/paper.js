// The big map: our valley drawn on paper. A slab of land with peaks, woods and little snowy houses, roads on top.
import * as T from './track.js';
import { FOOT } from './town.js';
import { layers } from './map.js';

const E = 1420, PX = 2600, q = PX / (2 * E), WALL = ['#b8473a', '#3f6f94', '#d8973a', '#5f8f5a', '#b9a487', '#8a5a3c'];
let sheet = null, land = null, A = [];
const tri = (c, f, ...p) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
function peak(c, x, y, s) {
  tri(c, '#8fa3ba', x, y - s, x - s * 0.78, y, x + s * 0.1, y); tri(c, '#5f7590', x, y - s, x + s * 0.1, y, x + s * 0.8, y);
  tri(c, '#ffffff', x, y - s, x - s * 0.42, y - s * 0.46, x - s * 0.2, y - s * 0.52, x - s * 0.06, y - s * 0.34, x + s * 0.05, y - s * 0.5); tri(c, '#cddcec', x, y - s, x + s * 0.05, y - s * 0.5, x + s * 0.22, y - s * 0.4, x + s * 0.43, y - s * 0.46);
}
function tree(c, x, y, s) {
  tri(c, 'rgba(50,80,105,.22)', x - s * 0.3, y, x + s * 0.75, y + s * 0.1, x + s * 0.2, y + s * 0.2);
  for (let k = 0; k < 3; k++) { const b = y - k * s * 0.34, w = s * (0.44 - k * 0.09), t = b - s * 0.6; tri(c, '#4f8a78', x, t, x - w, b, x, b + s * 0.05); tri(c, '#35665b', x, t, x, b + s * 0.05, x + w, b); tri(c, '#f4f9fd', x, t, x - w * 0.62, b - s * 0.23, x - w * 0.1, b - s * 0.3, x + w * 0.35, b - s * 0.32); }
}
function build() {
  const { bare, R, wood } = layers(), r = T.rng(909), cv = sheet = document.createElement('canvas'); cv.width = cv.height = PX; const c = cv.getContext('2d'), M = PX / 2, edge = [];
  for (let i = 0; i < 84; i++) { const a = i / 84 * 6.28318, u = Math.cos(a), v = Math.sin(a), k = 1300 / Math.pow(u ** 6 + v ** 6, 1 / 6) * (0.955 + r() * 0.045) * q; edge.push([M + u * k, M + v * k]); }
  const shape = dy => { c.beginPath(); for (const [x, y] of edge) c.lineTo(x, y + dy); c.closePath(); };
  for (const [dy, f] of [[46, 'rgba(70,50,30,.18)'], [34, '#5d748c'], [20, '#8299b1']]) { shape(dy); c.fillStyle = f; c.fill(); }
  c.save(); shape(0); c.clip(); c.imageSmoothingQuality = 'high'; c.drawImage(bare, M - R * q, M - R * q, 2 * R * q, 2 * R * q); c.fillStyle = 'rgba(238,244,250,.3)'; c.fillRect(0, 0, PX, PX); c.restore(); shape(0); c.lineWidth = 5; c.strokeStyle = '#ffffff'; c.stroke();
  // peaks and trees from the back to the front
  land = document.createElement('canvas'); land.width = land.height = PX; land.getContext('2d').drawImage(cv, 0, 0);
  const step = 125; for (let z = E; z > -E; z -= step) for (let x = E; x > -E; x -= step) { const X = x + (r() - 0.5) * 70, Z = z + (r() - 0.5) * 60, h = T.natural(X, Z); const m = Math.max(Math.abs(X), Math.abs(Z)); if ((h > 48 || m > 1080) && m < 1225 && T.nearest(X, Z, Q).d > 75) A.push([M - X * q, M - Z * q + 24, 1, 96 + r() * 52]); }
  for (let z = 1180; z > -1200; z -= 58) for (let x = 1180; x > -1180; x -= 58) { const X = x + (r() - 0.5) * 48, Z = z + (r() - 0.5) * 48; if (T.townDist(X, Z) < 1.15 || T.lakeDist(X, Z) < 1.2 || T.natural(X, Z) > 50 || wood(X, Z, 0) < 0.5 || T.nearest(X, Z, Q).d < 34) continue; A.push([M - X * q, M - Z * q, 0, 40 + r() * 16]); }
  A.sort((a, b) => a[1] - b[1]); for (const [x, y, k, s] of A) (k ? peak : tree)(c, x, y, s);
}
const Q = { d: 0, u: 0, i: 0, t: 0, y: 0, land: 1, r: 0 };
function house(c, f, i, s) {
  const w = Math.max(f.w, f.d) * s, h = w * 0.42, d = w * 0.36, x = -f.x - w / 2, y = -f.z + h * 0.5, C = WALL[i * 7 % WALL.length]; tri(c, 'rgba(50,75,100,.25)', x + w * 0.1, y, x + w * 1.2, y, x + w, y - h);
  c.fillStyle = C; c.fillRect(x, y - h, w, h); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + w * 0.72, y - h, w * 0.28, h); c.fillStyle = '#ffd98a'; c.fillRect(x + w * 0.14, y - h * 0.68, w * 0.16, h * 0.34); c.fillRect(x + w * 0.42, y - h * 0.68, w * 0.16, h * 0.34);
  tri(c, '#ffffff', x - w * 0.07, y - h * 0.9, x + w * 0.1, y - h - d, x + w * 0.72, y - h - d, x + w * 0.72, y - h * 0.9); tri(c, '#c9d8e8', x + w * 0.72, y - h * 0.9, x + w * 0.72, y - h - d, x + w * 0.9, y - h - d, x + w * 1.07, y - h * 0.9);
}
let roads = null;
// o: w, h canvas size, x, z centre, k pixels per metre, dpr, route, car, parked, town
export function drawPaper(c, o) {
  if (!sheet) { build(); roads = layers().roads; }
  const { w, h, k, dpr } = o; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.save(); c.strokeStyle = 'rgba(110,80,50,.28)'; c.lineWidth = dpr; c.setLineDash([5 * dpr, 6 * dpr]);
  const g = 340 * k, x0 = ((w / 2 + o.x * k) % g + g) % g, y0 = ((h / 2 + o.z * k) % g + g) % g; c.beginPath(); for (let x = x0; x < w; x += g) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = y0; y < h; y += g) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke(); c.setLineDash([]);
  c.translate(w / 2, h / 2); c.scale(k, k); c.translate(o.x, o.z); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; const near = k * E * 2 / PX > 0.9 * dpr; c.drawImage(near ? land : sheet, -E, -E, 2 * E, 2 * E); c.lineCap = c.lineJoin = 'round';
  const W = Math.max(8, 3.4 * dpr / k); for (const [a, s] of [[W * 1.55, '#6b4a33'], [W, '#f7ecd4']]) { c.lineWidth = a; c.strokeStyle = s; for (const p of roads) c.stroke(p); }
  if (o.route) { c.beginPath(); for (let i = 0; i < o.route.length; i += i + 2 < o.route.length ? 2 : 1) c.lineTo(-T.RX[o.route[i]], -T.RZ[o.route[i]]); c.lineWidth = W * 0.95; c.strokeStyle = '#f26a2c'; c.stroke(); c.lineWidth = W * 0.32; c.strokeStyle = '#fff3df'; c.setLineDash([W * 0.9, W * 1.5]); c.stroke(); c.setLineDash([]); }
  // close up the peaks and trees are drawn anew, so they stay sharp and in scale with the houses
  if (near) { const M = PX / 2, f = Math.pow(0.9 * dpr / (k / q), 0.62); for (const [a, b, t, z] of A) { const X = (a - M) / q, Y = (b - M) / q, S = z / q * (t ? 1 : f); if (Math.abs(X + o.x) < w / k / 2 + S && Math.abs(Y + o.z) < h / k / 2 + S * 2) (t ? peak : tree)(c, X, Y, S); } }
  const s = o.town ? 1.15 : 1.9, L = FOOT.map((f, i) => [f, i]).filter(([f]) => Math.max(f.w, f.d) > 4.5 && Math.abs(f.x - o.x) < w / k && Math.abs(f.z - o.z) < h / k).sort((a, b) => b[0].z - a[0].z); for (const [f, i] of L) house(c, f, i, s);
  const mark = (p, body) => { c.save(); c.translate(-p.x, -p.z); c.scale(dpr / k, dpr / k); body(); c.restore(); };
  if (o.parked) mark(o.parked, () => { c.rotate(-o.parked.yaw); c.fillStyle = '#15283a'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.rect(-5, -8.5, 10, 17); c.stroke(); c.fill(); });
  if (o.car) mark(o.car, () => { // corners round us, like a finder, and the arrow
    c.strokeStyle = '#f26a2c'; c.lineWidth = 3.5; c.lineCap = 'square'; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { c.beginPath(); c.moveTo(a * 19, b * 10); c.lineTo(a * 19, b * 19); c.lineTo(a * 10, b * 19); c.stroke(); }
    c.rotate(-o.car.yaw); c.scale(1.35, 1.35); c.beginPath(); c.moveTo(0, -9); c.lineTo(6.5, 7); c.lineTo(0, 4); c.lineTo(-6.5, 7); c.closePath(); c.fillStyle = '#15283a'; c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.stroke(); c.fill(); });
  c.restore();
}
