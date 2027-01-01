// Track layout, procedural terrain height and road queries. Pure maths, no rendering.

// ---------- CPU gradient noise ----------
const perm = new Uint8Array(512);
{
  let s = 90210;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}
const GX = [], GY = [];
for (let i = 0; i < 16; i++) { GX.push(Math.cos(i * Math.PI / 8)); GY.push(Math.sin(i * Math.PI / 8)); }

export function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const X = ix & 255, Y = iy & 255;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const g = (a, b, dx, dy) => { const h = perm[perm[a] + b] & 15; return GX[h] * dx + GY[h] * dy; };
  const X1 = (X + 1) & 255, Y1 = (Y + 1) & 255;
  const a = g(X, Y, fx, fy), b = g(X1, Y, fx - 1, fy), c = g(X, Y1, fx, fy - 1), d = g(X1, Y1, fx - 1, fy - 1);
  return (a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v) * 1.5;
}
export function fbm(x, y, oct = 4) {
  let a = 0.5, s = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= 0.5; }
  return s;
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

// ---------- World constants ----------
const S = 2.6, C0 = [63, 62]; // the layout is drawn in map units of 2.6 m; the town keeps 1.3 m per unit round its centre
const inTown = (x, z) => [S * C0[0] + 1.3 * (x - C0[0]), S * C0[1] + 1.3 * (z - C0[1])];
export const HALF = 1350;
export const LAKE = { x: 338, z: -429, r: 205, y: 0 };
export const ROAD_HALF = 4.6;
export const TOWN = { x: 63 * S, z: 62 * S, rx: 140, rz: 83 };

// 0 = muddy forest in one corner, 1 = deep snow. Mirrored in GLSL (snowZone).
export const MUD = { x: -650, z: -819, a: 330, b: 620 };
export const snowAt = (x, z) => smooth(MUD.a, MUD.b, Math.hypot(x - MUD.x, z - MUD.z));
export const townDist = (x, z) => Math.hypot((x - TOWN.x) / TOWN.rx, (z - TOWN.z) / TOWN.rz);

export const lakeDist = (x, z) => {
  const dx = x - LAKE.x, dz = z - LAKE.z;
  return Math.hypot(dx, dz) / LAKE.r + 0.16 * noise(x / 45, z / 45);
};

const hills = (x, z) => 11 + 13 * fbm(x / 250, z / 250, 3) + 4 * fbm(x / 60 + 40, z / 60, 3);
const TOWN_Y = (() => { let s = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) s += hills(TOWN.x + i * 50, TOWN.z + j * 28); return Math.max(5, s / 25); })();
export function natural(x, z) {
  let h = hills(x, z);
  const r = Math.max(Math.abs(x), Math.abs(z)) + 40 * noise(x / 120, z / 120);
  const rim = smooth(1130, 1400, r);
  h += rim * (62 + 55 * (1 - Math.abs(noise(x / 130, z / 130)) * 1.6));
  h = Math.max(h, 2.2 + 0.25 * h);
  h = lerp(TOWN_Y + 0.25 * noise(x / 14, z / 14), h, smooth(0.95, 1.75, townDist(x, z)));
  return lerp(-2.5, h, smooth(0.85, 1.75, lakeDist(x, z)));
}

// ---------- Road network ----------
// Road 0 is the ring; the others leave from (and may return to) an earlier road.
const LAYOUT = [
  { loop: true, pts: [
    [-330, -318], [-200, -338], [-70, -300], [20, -222], [130, -168], [240, -150], [330, -205], [415, -170], [405, -55],
    [305, 5], [325, 105], [415, 185], [375, 305], [262, 338], [188, 255], [105, 185], [15, 235], [-25, 345], [-140, 392],
    [-235, 312], [-185, 200], [-92, 110], [-128, 8], [-240, 22], [-325, 108], [-420, 58], [-402, -62], [-300, -112],
    [-312, -200], [-405, -232], [-420, -300]] },
  // points with a third value belong to the town plan
  { from: 0, to: 0, pts: [[-125, 14], [-92, 22], [-50, 36], [-62, 33, 1], [0, 35, 1], [60, 35, 1], [126, 35, 1], [186, 32, 1], [172, 34], [230, 16], [303, 6]] }, // main street
  { from: 1, to: 1, pts: [[0, 35, 1], [2, 62, 1], [22, 91, 1], [62, 97, 1], [102, 91, 1], [124, 62, 1], [126, 35, 1]] },                       // back street
  { from: 2, to: 0, pts: [[62, 97, 1], [66, 125, 1], [84, 130], [92, 158], [106, 184]] },
  { from: 1, to: 0, pts: [[60, 35, 1], [57, 0, 1], [50, 0], [34, -45], [2, -95], [-28, -150], [-50, -205], [-32, -260]] },
  { from: 0, pts: [[405, -55], [365, -82], [330, -103], [300, -98]] },       // farm
  { from: 0, pts: [[188, 255], [222, 232], [262, 230], [300, 220]] },        // weather station
  { from: 0, pts: [[-235, 312], [-285, 308], [-335, 265], [-352, 205]] },    // quarry
  { from: 0, pts: [[-70, -300], [20, -292], [90, -318], [170, -322], [245, -290], [330, -298], [395, -290], [432, -262]] }, // army post
];

function catmull(points, per, loop) {
  const n = points.length, out = [], P = i => loop ? points[(i + n) % n] : i < 0 ? [2 * points[0][0] - points[1][0], 2 * points[0][1] - points[1][1]] : i >= n ? [2 * points[n - 1][0] - points[n - 2][0], 2 * points[n - 1][1] - points[n - 2][1]] : points[i];
  for (let i = 0; i < (loop ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map(k => P(i + k));
    const d = (a, b) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]));
    const t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    for (let k = 0; k < per; k++) {
      const t = t1 + (t2 - t1) * k / per, q = [0, 0];
      for (const c of [0, 1]) {
        const a1 = (t1 - t) / t1 * p0[c] + t / t1 * p1[c];
        const a2 = (t2 - t) / (t2 - t1) * p1[c] + (t - t1) / (t2 - t1) * p2[c];
        const a3 = (t3 - t) / (t3 - t2) * p2[c] + (t - t2) / (t3 - t2) * p3[c];
        const b1 = (t2 - t) / t2 * a1 + t / t2 * a2;
        const b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3;
        q[c] = (t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2;
      }
      out.push(q);
    }
  }
  if (!loop) out.push([...points[n - 1]]);
  return out;
}

// Samples of all roads sit one after another in flat arrays, about 2 m apart
const A = { x: [], z: [], y: [], tx: [], tz: [], c: [], id: [], s: [] };
export const ROADS = [], LINKS = new Map(), JOINTS = [];
const link = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) (LINKS.get(p) || LINKS.set(p, []).get(p)).push(q); };
const closest = (x, z, r) => { let b = 1e12, k = r.a; for (let i = r.a; i < r.b; i++) { const d = (A.x[i] - x) ** 2 + (A.z[i] - z) ** 2; if (d < b) { b = d; k = i; } } return k; };
// index k steps along the same road: wraps on the ring, stops at the ends elsewhere
const roadOf = i => ROADS[A.id[i]];
export function adv(i, k) { const r = roadOf(i), n = r.b - r.a; return r.loop ? r.a + (((i - r.a + k) % n) + n) % n : clamp(i + k, r.a, r.b - 1); }
const blur = (arr, r, passes, R, pin) => {
  for (let p = 0; p < passes; p++) {
    const src = arr.slice();
    for (let i = R.a; i < R.b; i++) { const m = R.loop ? r : Math.min(r, pin ? Math.min(i - R.a, R.b - 1 - i) : r); let s = 0; for (let k = -m; k <= m; k++) s += src[adv(i, k)]; arr[i] = s / (2 * m + 1); }
  }
};
// gentle sideways wander so long legs are never dead straight
function wander(P, id, loop) {
  const n = P.length, o = []; let s = 0, len = 0; for (let i = 1; i < n; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  for (let i = 0; i < n; i++) {
    const a = P[loop ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[loop ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    const k = 26 * noise(s / 105 + 3.3, id * 7.31 + 0.4) * smooth(20, 130, Math.min(s, len - s)) * smooth(1.05, 1.7, townDist(...P[i]));
    o.push([P[i][0] + (b[1] - a[1]) / l * k, P[i][1] - (b[0] - a[0]) / l * k]);
  }
  return o;
}
LAYOUT.forEach((L, id) => {
  const pts = L.pts.map(p => p[2] ? inTown(...p) : [p[0] * S, p[1] * S]); let ja = -1, jb = -1;
  if (L.from !== undefined) { ja = closest(...pts[0], ROADS[L.from]); pts[0] = [A.x[ja], A.z[ja]]; }
  if (L.to !== undefined) { jb = closest(...pts[pts.length - 1], ROADS[L.to]); pts[pts.length - 1] = [A.x[jb], A.z[jb]]; }
  const fine = wander(catmull(pts, 60, L.loop), id, L.loop), cum = [0], M = fine.length, segs = L.loop ? M : M - 1;
  for (let i = 1; i <= segs; i++) { const a = fine[i - 1], b = fine[i % M]; cum.push(cum[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
  const len = cum[segs], n = Math.round(len / 2) + (L.loop ? 0 : 1), step = len / (L.loop ? n : n - 1), a0 = A.x.length;
  const R = { id, a: a0, b: a0 + n, loop: !!L.loop, step, len, open: L.to === undefined && !L.loop }; ROADS.push(R);
  for (let i = 0, j = 0; i < n; i++) {
    const s = Math.min(i * step, len - 1e-6); while (cum[j + 1] < s) j++;
    const t = (s - cum[j]) / (cum[j + 1] - cum[j]), a = fine[j], b = fine[(j + 1) % M];
    A.x.push(lerp(a[0], b[0], t)); A.z.push(lerp(a[1], b[1], t)); A.id.push(id); A.s.push(i * step);
  }
  blur(A.x, 3, 2, R, true); blur(A.z, 3, 2, R, true);
  for (let i = R.a; i < R.b; i++) { const p = adv(i, 1), q = adv(i, -1), dx = A.x[p] - A.x[q], dz = A.z[p] - A.z[q], l = Math.hypot(dx, dz); A.tx.push(dx / l); A.tz.push(dz / l); }
  for (let i = R.a; i < R.b; i++) { const a = adv(i, -2), b = adv(i, 2); A.c.push((A.tx[b] * A.tz[a] - A.tz[b] * A.tx[a]) / (4 * step)); } // positive turns left
  blur(A.c, 3, 1, R);
  for (let i = R.a; i < R.b; i++) A.y.push(natural(A.x[i], A.z[i]));
  blur(A.y, 14, 3, R);
  if (ja >= 0) { link(R.a, ja); JOINTS.push(ja); } if (jb >= 0) { link(R.b - 1, jb); JOINTS.push(jb); }
  R.ja = ja; R.jb = jb;
});
export const N = A.x.length, RING = ROADS[0].b, STEP = 2;
const F = a => Float32Array.from(a);
export const RX = F(A.x), RZ = F(A.z), RY = F(A.y), TX = F(A.tx), TZ = F(A.tz), CURV = F(A.c), SS = F(A.s), RID = Uint8Array.from(A.id);
export const LAND = new Float32Array(N); // 1 on land, 0 on the frozen lake
export const BANK = new Float32Array(N); // height of the ploughed snow banks; 0 in town, at junctions and at stops
export const TWN = new Float32Array(N);  // 1 on town streets
// Keep the muddy section nearly level so its puddles share one mirror plane
export const PUDDLE_Y = (() => {
  let sum = 0, w = 0;
  for (let i = 0; i < RING; i++) { const m = 1 - snowAt(RX[i], RZ[i]); sum += RY[i] * m; w += m; }
  const y = sum / w;
  for (let i = 0; i < RING; i++) RY[i] = lerp(RY[i], y, 0.96 * (1 - smooth(0.0, 0.75, snowAt(RX[i], RZ[i]))));
  return y;
})();
blur(RY, 10, 2, ROADS[0]);
// Crests on straight stretches
for (const f of [0.40, 0.65]) { const c = Math.round(f * RING); for (let k = -22; k <= 22; k++) RY[adv(c, k)] += 0.6 * Math.exp(-(k * k) / 17); }
for (let i = 0; i < N; i++) {
  const t = smooth(1.02, 1.45, lakeDist(RX[i], RZ[i]));
  LAND[i] = t; RY[i] = lerp(-0.45, Math.max(RY[i], 1), t); TWN[i] = 1 - smooth(0.93, 1.08, townDist(RX[i], RZ[i]));
}
// A side road takes the height of the road it joins, then eases into its own
for (const R of ROADS) for (const [j, end, sg] of [[R.ja, R.a, 1], [R.jb, R.b - 1, -1]]) {
  if (!(j >= 0)) continue; const P = ROADS[RID[j]];
  for (let k = 0; k < 40; k++) { const i = end + sg * k; if (i < R.a || i >= R.b) break; const c = closest(RX[i], RZ[i], P); RY[i] = lerp(RY[c], RY[i], smooth(5, 34, k)); }
}
for (let i = 0; i < N; i++) {
  let b = 1 - TWN[i]; for (const j of JOINTS) b = Math.min(b, smooth(13, 28, Math.hypot(RX[i] - RX[j], RZ[i] - RZ[j])));
  const R = ROADS[RID[i]]; if (R.open) b = Math.min(b, smooth(16, 24, R.b - 1 - i)); BANK[i] = b;
}
// open the banks beside a stop so there is room to pull over
export function clearing(i, r = 16) { const c = [RX[i], RZ[i]]; for (let k = -20; k <= 20; k++) { const j = adv(i, k); BANK[j] = Math.min(BANK[j], smooth(r, r + 12, Math.hypot(RX[j] - c[0], RZ[j] - c[1]))); } }
export const sampleAt = (x, z, road, town) => closest(...(town ? inTown(x, z) : [x * S, z * S]), ROADS[road]);

// ---------- Routes ----------
const FIELDS = new Map();
// steps to the target from every sample
export function field(t) {
  if (FIELDS.has(t)) return FIELDS.get(t);
  const f = new Int32Array(N).fill(1e8), q = [t]; f[t] = 0;
  for (let h = 0; h < q.length; h++) { const i = q[h], d = f[i] + 1; for (const j of [adv(i, 1), adv(i, -1), ...(LINKS.get(i) || [])]) if (f[j] > d) { f[j] = d; q.push(j); } }
  if (FIELDS.size > 40) FIELDS.clear(); FIELDS.set(t, f); return f;
}
export function path(i, f, max = 1e9) {
  const o = [i]; while (f[i] > 0 && o.length < max) { let b = i; for (const j of [adv(i, 1), adv(i, -1), ...(LINKS.get(i) || [])]) if (f[j] < f[b]) b = j; if (b === i) break; o.push(i = b); }
  return o;
}
export const roadKm = (a, b) => field(b)[a] * STEP / 1000;

// ---------- Nearest road point ----------
const CELL = 50, GN = Math.ceil(2 * HALF / CELL) + 2;
const grid = Array.from({ length: GN * GN }, () => []);
const gc = v => clamp(Math.floor((v + HALF) / CELL) + 1, 0, GN - 1);
for (let i = 0; i < N; i++) grid[gc(RZ[i]) * GN + gc(RX[i])].push(i);

const Q = { d: 1e9, u: 0, i: 0, t: 0, y: 0, land: 1, r: 0 }, bd = new Float64Array(ROADS.length), bk = new Int32Array(ROADS.length);
export function nearest(x, z, out = Q) {
  const cx = gc(x), cz = gc(z); bd.fill(1e12);
  for (let a = Math.max(0, cz - 1); a <= Math.min(GN - 1, cz + 1); a++)
    for (let b = Math.max(0, cx - 1); b <= Math.min(GN - 1, cx + 1); b++) {
      const g = grid[a * GN + b];
      for (let k = 0; k < g.length; k++) { const i = g[k], dx = x - RX[i], dz = z - RZ[i], d = dx * dx + dz * dz, r = RID[i]; if (d < bd[r]) { bd[r] = d; bk[r] = i; } }
    }
  out.d = 1e9; out.u = 1e9; out.i = 0; out.t = 0; out.y = 0; out.land = 1; out.r = 0;
  let sw = 0, sy = 0;
  for (let r = 0; r < ROADS.length; r++) {
    if (bd[r] > 1e11 || (bd[r] > 3600 && out.d < 48)) continue;
    let bi = bk[r], along = (x - RX[bi]) * TX[bi] + (z - RZ[bi]) * TZ[bi];
    if (along < 0) { bi = adv(bi, -1); along = (x - RX[bi]) * TX[bi] + (z - RZ[bi]) * TZ[bi]; }
    const j = adv(bi, 1), t = j === bi ? 0 : clamp(along / ROADS[r].step);
    const px = lerp(RX[bi], RX[j], t), pz = lerp(RZ[bi], RZ[j], t), d = Math.hypot(x - px, z - pz), y = lerp(RY[bi], RY[j], t);
    if (d < 48) { const w = (1 - smooth(6, 48, d)) ** 2 / (d * d + 1); sw += w; sy += w * y; }
    if (d < out.d - 1e-4) { out.d = d; out.i = bi; out.t = t; out.y = y; out.r = r; out.u = (x - px) * lerp(TZ[bi], TZ[j], t) - (z - pz) * lerp(TX[bi], TX[j], t); out.land = lerp(LAND[bi], LAND[j], t); }
  }
  if (sw > 0) out.y = sy / sw; // roads that meet share one height
  return out;
}

// Terrain blended into the road corridor (without banks and ruts)
export function baseHeight(x, z, q = nearest(x, z)) {
  const n = natural(x, z);
  return q.d > 48 ? n : lerp(q.y, n, smooth(9, 48, q.d));
}
// Cleared parking bays beside the road: centre, direction along the road, half length and half width
export const BAYS = [];
export const bayAt = (x, z, q = 0) => BAYS.find(b => { const dx = x - b.x, dz = z - b.z; return Math.abs(dx * b.tx + dz * b.tz) < b.hl + q && Math.abs(dx * b.tz - dz * b.tx) < b.hw + q; });
// Snow bank and wheel ruts across the road
export function profile(u, i, t, land) {
  const a = Math.abs(u);
  if (a > 11) return 0;
  const s = SS[i] + t * STEP + RID[i] * 311, B = lerp(BANK[i], BANK[adv(i, 1)], clamp(t)), rut = -0.06 * Math.exp(-((a - 0.95) ** 2) / 0.09) * (0.3 + 0.7 * B);
  if (B < 0.01) return land * rut;
  const side = u > 0 ? 0 : 50;
  const m = 0.75 + 0.6 * noise(s / 9, side) + 0.25 * noise(s / 2.3, side + 9);
  const bank = smooth(4.7, 6.7, a) * (1 - smooth(7, 10.6, a));
  return land * (rut + bank * 0.95 * m * B);
}
// Drivable surface: road, banks, terrain and the ice sheet
export function surface(x, z, q = nearest(x, z)) {
  let h = baseHeight(x, z, q);
  if (q.d < 11) h += profile(q.u, q.i, q.t, q.land);
  if (h < LAKE.y && lakeDist(x, z) < 1.6) h = LAKE.y;
  return h;
}

// ---------- Corners ----------
export const NOTES = [];
for (const R of ROADS) {
  let i = R.a;
  while (i < R.b) {
    const sg = Math.sign(CURV[i]);
    if (Math.abs(CURV[i]) < 1 / 110) { i++; continue; }
    const a = i; let mx = 0;
    while (i < R.b && Math.sign(CURV[i]) === sg && Math.abs(CURV[i]) >= 1 / 110) { mx = Math.max(mx, Math.abs(CURV[i])); i++; }
    if (i - a < 6) continue;
    const r = 1 / mx;
    NOTES.push({ a, b: i, left: sg > 0, grade: r < 24 ? 1 : r < 32 ? 2 : r < 42 ? 3 : r < 56 ? 4 : r < 78 ? 5 : 6, r });
  }
}
