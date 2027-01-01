// Grandfather's car: a small white three-door 4x4, rusty where the salt gets at it. Same axes and units as the body in
// car.js (+x left, +z ahead); the whole car is scaled by SIZE there.
import * as THREE from 'three';
import { LOOK, carMat, crease, rbox, side, poly, label, bootInside, finish, AXES, LR, LB, LT } from './car.js';
import { mergeStatic } from './world.js';
import { COLORS, ROOFS, RIMS, RUST } from './mods.js';

// a polygon with its corners cut, so that windows and panels look pressed and not sawn
export const soft = (P, r = 0.05) => P.flatMap((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], to = (q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(0.45, r * k / d); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }, A = to(a, 1), B = to(b, 1); return [A, [(A[0] + B[0]) / 4 + p[0] / 2, (A[1] + B[1]) / 4 + p[1] / 2], B]; });

export function buildNiva() {
  const root = new THREE.Group(), body = new THREE.Group(), tail = new THREE.Group(), trunk = new THREE.Group(); root.add(body); body.add(tail, trunk); trunk.visible = false;
  const paint = carMat({ color: 0xd8d5ca, roughness: 0.50, metalness: 0 }, 'niva', { dirt: 0.80, mirror: 0.02, rust: 1 }), steel = carMat({ color: 0xb9b8b2, roughness: 0.55, metalness: 0.1 }, 'nrim', { dirt: 0.8, snow: 0.6, rust: 0.6 });
  const black = carMat({ color: 0x141518, roughness: 0.70 }, 'black', { dirt: 0.75 }), gloss = carMat({ color: 0x0e0f11, roughness: 0.42 }, 'gloss', { dirt: 0.6 }), metal = carMat({ color: 0xa3a7aa, roughness: 0.38, metalness: 0.85 }, 'metal', { dirt: 0.6 });
  const glass = carMat({ color: 0x05070a, roughness: 0.05, metalness: 0 }, 'glass', { dirt: 0.24, snow: 0.25, mirror: 0.20 }), pane = carMat({ color: 0x05070a, roughness: 0.05, metalness: 0 }, 'dglass', { dirt: 0.24, snow: 0.25, mirror: 0.20 }), rubber = carMat({ color: 0x131313, roughness: 0.94 }, 'rubber', { dirt: 0.85, snow: 0.7 });
  const plain = (c, e, i, r = 0.22) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, roughness: r });
  const red = plain(0x6a0403, 0xff1804, 0.6), amber = plain(0xb85605, 0xff7a10, 0.22), lamp = plain(0xffffff, 0xfff0d8, 3.0), lens = plain(0xa9b2b8, 0xffffff, 0.06, 0.08);
  const add = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, p = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const cyl = (r, h, n = 18, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n), zc = (r, h, n, r2) => cyl(r, h, n, r2).rotateX(Math.PI / 2), xc = (r, h, n, r2) => cyl(r, h, n, r2).rotateZ(Math.PI / 2);
  const tube = (pts, r, m, n = 20) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.12), n, r, 7), m);
  const WF = LB / 2, WR = -LB / 2, AR = 0.535, AY = 0.45, arc = (z, y) => { const a = Math.atan2(y - AY, Math.sqrt(AR * AR - (y - AY) ** 2)); return [z, AY, AR, Math.PI - a, a, true]; };
  // the hatch hangs from the back edge of the roof and swings up
  const HY = 1.955, HZ = -1.875, LEAN = 0.262; tail.position.set(0, HY, HZ); const onTail = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => add(g, m, x, y - HY, z - HZ, rx, ry, rz, tail);

  // dark shell inside, chassis below
  for (const s of [-1, 1]) add(side(poly([[-2.04, 0.60], arc(WR, 0.60), arc(WF, 0.60), [2.0, 0.60], [2.0, 1.08], [0.7, 1.15], [-1.15, 1.165], [-1.15, 1.08], [-2.04, 1.08]]), 0.485, 0.01, 1), black, s * 0.5875);
  add(side(poly([[-2.04, 0.60], [2.0, 0.60], [2.0, 1.08], [0.7, 1.15], [-1.15, 1.165], [-1.15, 0.79], [-2.04, 0.79]]), 0.70, 0.004, 1), black); add(rbox(1.0, 0.30, 3.8, 0.05), black, 0, 0.58, 0);

  // sides: wing, one long door, rear quarter. Below the crease they stand upright, above it they lean in
  // the doors hang on their front edge
  const doors = {}; for (const s of [-1, 1]) { const d = doors[s] = new THREE.Group(); d.position.set(s * 0.87, 0, 0.72); body.add(d); } const onDoor = (s, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => add(g, m, x - s * 0.87, y, z - 0.72, rx, ry, rz, doors[s]);
  const G = 0.007, sill = 0.50, C = 0.985, belt = 1.20, D0 = 0.72, D1 = -0.62;
  const low = [
    [[D0 + G, sill], arc(WF, sill), [2.05, sill + 0.10], [2.06, C], [D0 + G, C]], [[D1 + G, sill], [D0 - G, sill], [D0 - G, C], [D1 + G, C]],
    [[-2.07, sill + 0.10], arc(WR, sill + 0.10).slice(0, 4).concat([Math.asin((sill - AY) / AR), true]), [D1 - G, sill], [D1 - G, C], [-2.07, C]] ];
  const high = [[[D0 + G, C - 0.012], [2.055, C - 0.012], [2.055, 1.115], [D0 + G, 1.165]], [[D1 + G, C - 0.012], [D0 - G, C - 0.012], [D0 - G, belt], [D1 + G, belt]], [[-2.065, C - 0.012], [D1 - G, C - 0.012], [D1 - G, belt], [-2.055, belt]]];
  const sheared = (P, s) => { const g = side(poly(P), 0.07, 0.013, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - s * (p.getY(i) - C) * 0.20); return crease(g); };
  for (const s of [-1, 1]) {
    const part = i => i === 1 ? (...q) => onDoor(s, ...q) : add; low.forEach((p, i) => part(i)(side(poly(p), 0.07, 0.015, 2), paint, s * 0.868)); high.forEach((p, i) => part(i)(sheared(p, s), paint, s * 0.862));
    for (const z of [WF, WR]) { // rolled lip, inner arch, mud flap
      add(side(poly([[z - AR - 0.045, AY + 0.055], [z, AY, AR + 0.045, Math.PI - 0.10, 0.10, true], [z + AR - 0.005, AY + 0.055], [z, AY, AR - 0.005, 0.10, Math.PI - 0.10, false]]), 0.055, 0.016, 2), paint, s * 0.892);
      add(side(poly([[z - AR, AY + 0.1], [z, AY, AR, Math.PI - 0.17, 0.17, true], [z + AR - 0.03, AY + 0.1], [z, AY, AR - 0.03, 0.17, Math.PI - 0.17, false]]), 0.50, 0.004, 1), black, s * 0.62);
      add(new THREE.BoxGeometry(0.24, 0.26, 0.014), black, s * 0.79, 0.40, z - 0.57, 0.06);
    }
    add(rbox(0.08, 0.09, 1.55, 0.02), paint, s * 0.845, 0.475, -0.02); // sill
    onDoor(s, rbox(0.012, 0.050, 0.19, 0.006), black, s * 0.888, 1.075, -0.47); onDoor(s, rbox(0.026, 0.024, 0.15, 0.010), metal, s * 0.900, 1.082, -0.47); onDoor(s, zc(0.012, 0.02, 10).rotateY(Math.PI / 2), metal, s * 0.905, 1.02, -0.52);
    for (const y of [0.72, 1.06]) add(rbox(0.02, 0.05, 0.05, 0.008), paint, s * 0.898, y, D0 + 0.005);
    add(rbox(0.018, 0.035, 0.09, 0.008), amber, s * 0.905, 1.045, 1.98); // side repeater
    { const m = tube([[s * 0.80, 1.24, 0.54], [s * 0.90, 1.27, 0.55], [s * 0.96, 1.32, 0.56]], 0.012, metal, 8); m.position.set(-s * 0.87, 0, -0.72); doors[s].add(m); } onDoor(s, rbox(0.155, 0.125, 0.06, 0.03), gloss, s * 1.00, 1.365, 0.56); onDoor(s, rbox(0.125, 0.095, 0.01, 0.004), glass, s * 1.00, 1.365, 0.527);
  }
  add(xc(0.075, 0.014, 20), paint, -0.899, 1.075, -1.72); // fuel flap

  // clamshell bonnet: its edge folds over the wings
  add(side(poly(soft([[0.735, 1.150], [0.735, 1.245], [1.25, 1.243], [1.80, 1.212], [2.05, 1.165], [2.085, 1.115], [2.07, 1.10]], 0.02)), 1.735, 0.030, 3), paint);
  add(side(poly([[0.90, 1.20], [0.96, 1.262], [1.40, 1.258], [1.84, 1.226], [1.98, 1.18]]), 0.92, 0.022, 2), paint); for (const s of [-1, 1]) { add(rbox(0.045, 0.016, 0.86, 0.007), paint, s * 0.30, 1.250, 1.38, 0.034); }
  add(rbox(1.44, 0.04, 0.15, 0.015), black, 0, 1.225, 0.745); for (let k = -5; k <= 5; k++) add(rbox(0.085, 0.012, 0.09, 0.004), gloss, k * 0.115, 1.249, 0.752);

  // face: round lamps in a black grille, the turn lights ABOVE them
  add(rbox(1.735, 0.56, 0.07, 0.03), paint, 0, 0.80, 2.035); add(rbox(1.735, 0.10, 0.075, 0.022), paint, 0, 1.075, 2.040);
  add(rbox(1.63, 0.335, 0.05, 0.03), black, 0, 0.862, 2.072); for (let k = 0; k < 6; k++) add(rbox(0.80, 0.014, 0.035, 0.005), gloss, 0, 0.742 + k * 0.048, 2.100); for (const x of [-0.27, 0, 0.27]) add(rbox(0.016, 0.28, 0.038, 0.005), gloss, x, 0.862, 2.098);
  for (const s of [-1, 1]) {
    add(zc(0.166, 0.05, 28), gloss, s * 0.605, 0.862, 2.090); add(new THREE.TorusGeometry(0.146, 0.014, 8, 30), metal, s * 0.605, 0.862, 2.118); { const g = new THREE.SphereGeometry(0.30, 22, 6, 0, 6.2832, 0, 0.49).rotateX(Math.PI / 2).translate(0, 0, -0.265); add(g, lens, s * 0.605, 0.862, 2.112); } add(new THREE.RingGeometry(0.0, 0.088, 22), lamp, s * 0.605, 0.862, 2.1505);
    add(rbox(0.275, 0.082, 0.03, 0.012), gloss, s * 0.655, 1.072, 2.078); add(rbox(0.125, 0.060, 0.03, 0.010), amber, s * 0.722, 1.072, 2.092); add(rbox(0.110, 0.060, 0.03, 0.010), lens, s * 0.592, 1.072, 2.092);
  }

  // aluminium bumpers with rubber ends
  for (const [z, d, y] of [[2.165, 1, 0.575], [-2.185, -1, 0.575]]) {
    add(rbox(1.70, 0.125, 0.065, 0.022), metal, 0, y, z); add(rbox(1.70, 0.030, 0.02, 0.008), black, 0, y, z + d * 0.034);
    for (const s of [-1, 1]) { add(rbox(0.09, 0.145, 0.20, 0.030), black, s * 0.865, y, z - d * 0.060); add(rbox(0.055, 0.175, 0.05, 0.018), black, s * 0.40, y, z + d * 0.040); add(rbox(0.05, 0.07, 0.16, 0.01), black, s * 0.42, y - 0.01, z - d * 0.10); }
  }
  add(rbox(1.60, 0.14, 0.05, 0.02), black, 0, 0.475, 2.02, -0.35); for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.038, 0.012, 7, 14), metal, s * 0.52, 0.455, 2.12, 0, Math.PI / 2);
  const plate = new THREE.MeshStandardMaterial({ roughness: 0.55, map: label(512, 112, (c, w, h) => { c.fillStyle = '#dcdcd2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#24262a'; c.lineWidth = 7; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#24262a'; c.font = '700 84px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('10 – QR – 044', w / 2, h / 2 + 5); }) });
  add(new THREE.PlaneGeometry(0.50, 0.11), plate, 0, 0.485, 2.205); add(new THREE.PlaneGeometry(0.50, 0.11), plate, 0, 0.725, -2.121, 0, Math.PI);

  // cabin: dark glass behind painted frames
  const lean = y => 0.8775 - 0.045 * y;
  { const g = side(poly([[-1.16, 1.17], [-1.16, 1.94], [0.16, 1.95], [0.62, 1.18]]), 1.50, 0.004, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) / 0.75 * (lean(p.getY(i)) - 0.032)); g.computeVertexNormals(); add(g, glass); }
  const W1 = soft([[-1.74, 1.285], [-0.715, 1.285], [-0.715, 1.855], [-1.60, 1.855]], 0.07), W2 = soft([[-0.565, 1.285], [0.50, 1.285], [0.165, 1.855], [-0.565, 1.855]], 0.06), grow = (P, k) => { const x = P.reduce((a, p) => a + p[0], 0) / P.length, y = P.reduce((a, p) => a + p[1], 0) / P.length; return P.map(p => [p[0] + Math.sign(p[0] - x) * k, p[1] + Math.sign(p[1] - y) * k]); };
  const frame = poly([[-2.055, 1.19], [-1.90, 1.90], [-1.84, 1.965], [0.13, 1.985], [0.235, 1.94], [0.70, 1.19], [0.600, 1.19], [0.195, 1.905], [-0.632, 1.905], [-0.632, 1.19]], [[...W1].reverse()]), dframe = poly([[-0.622, 1.192], [0.590, 1.192], [0.189, 1.896], [-0.622, 1.896]], [[...W2].reverse()]);
  for (const s of [-1, 1]) {
    add(side(frame, 0.085, 0.018, 3), paint, s * 0.835, 0, 0, 0, 0, s * 0.045); onDoor(s, side(dframe, 0.080, 0.012, 2), paint, s * 0.835, 0, 0, 0, 0, s * 0.045); onDoor(s, side(poly(grow(W2, 0.012)), 0.02, 0.002, 1), pane, s * 0.825, 0, 0, 0, 0, s * 0.045); add(side(poly([[-1.97, 1.18], [-1.84, 1.92], [-1.14, 1.93], [-1.14, 1.18]]), 0.02, 0.002, 1), glass, s * 0.8355, 0, 0, 0, 0, s * 0.045);
    for (const P of [W1, W2]) (P === W2 ? (...q) => onDoor(s, ...q) : add)(side(poly(grow(P, 0.012), [grow(P, -0.016).reverse()]), 0.02, 0.004, 1), black, s * 0.872, 0, 0, 0, 0, s * 0.045); // rubber seals
    onDoor(s, rbox(0.020, 0.56, 0.026, 0.006), black, s * lean(1.565) + s * -0.004, 1.565, 0.115, 0, 0, s * 0.045); // the little vent window
    add(rbox(0.010, 0.66, 0.012, 0.003), black, s * (lean(1.57) + 0.002), 1.565, -0.640, 0, 0, s * 0.045); // where the door ends
    for (let k = 0; k < 5; k++) add(rbox(0.016, 0.022, 0.105 - k * 0.004, 0.005), black, s * (lean(1.52 + k * 0.048) + 0.003), 1.52 + k * 0.048, -1.795 + k * 0.011, 0, 0, s * 0.045); // air slots on the rear pillar
    tube([[s * 0.812, 1.93, -1.84], [s * 0.806, 1.968, -1.76], [s * 0.804, 1.982, 0.02], [s * 0.804, 1.955, 0.20], [s * 0.838, 1.24, 0.655]], 0.013, paint, 24); // rain gutter
  }
  const screen = (w, h, m, top = 0.05) => { const q = new THREE.Shape(), e = new THREE.Path(), P = soft([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2 - top, h / 2], [-w / 2 + top, h / 2]], 0.03), I = soft([[-w / 2 + m, -h / 2 + m], [-w / 2 + m + top * 0.8, h / 2 - m], [w / 2 - m - top * 0.8, h / 2 - m], [w / 2 - m, -h / 2 + m]], 0.06); P.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); I.forEach((p, i) => i ? e.lineTo(...p) : e.moveTo(...p)); q.closePath(); e.closePath(); q.holes = [e]; return crease(new THREE.ExtrudeGeometry(q, { depth: 0.03, bevelThickness: 0.012, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 2 }).translate(0, 0, -0.015)); };
  add(screen(1.60, 0.90, 0.085), paint, 0, 1.585, 0.445, -0.555); add(screen(1.45, 0.755, 0.03), black, 0, 1.585, 0.452, -0.555);
  // roof with two pressed ribs
  add(side(poly([[-1.885, 1.93], [-1.86, 1.975], [-1.72, 2.008], [-0.10, 2.012], [0.12, 1.985], [0.20, 1.94]]), 1.56, 0.035, 3), paint); for (const x of [-0.44, 0, 0.44]) add(rbox(0.09, 0.014, 1.50, 0.006), paint, x, 2.012, -0.92);

  // the hatch: upright below, leaning with its window above
  const at = y => HZ - (HY - y) * Math.tan(LEAN) - 0.012, midY = 1.575;
  onTail(screen(1.49, 0.80, 0.105, 0.04).rotateY(Math.PI), paint, 0, midY, at(midY), LEAN); onTail(screen(1.32, 0.63, 0.032, 0.035).rotateY(Math.PI), black, 0, midY, at(midY) - 0.010, LEAN); for (const d of [-0.004, 0.012]) onTail(rbox(1.27, 0.58, 0.008, 0.003), glass, 0, midY, at(midY) + d, LEAN);
  onTail(rbox(1.235, 0.40, 0.045, 0.018), paint, 0, 1.005, -2.078); onTail(rbox(1.12, 0.34, 0.02, 0.008), black, 0, 1.00, -2.048); onTail(rbox(1.49, 0.05, 0.045, 0.015), paint, 0, 1.195, -2.070);
  onTail(rbox(0.17, 0.045, 0.03, 0.012), black, 0, 0.90, -2.108); onTail(rbox(0.105, 0.022, 0.03, 0.008), metal, 0, 0.90, -2.120);
  const script = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.5, transparent: true, map: label(256, 96, (c, w, h) => { c.fillStyle = '#4b4f54'; c.font = 'italic 800 84px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('4×4', w / 2, h / 2 + 4); }) }); onTail(new THREE.PlaneGeometry(0.20, 0.075), script, -0.46, 1.09, -2.1025, 0, Math.PI);
  add(rbox(1.72, 0.29, 0.05, 0.02), paint, 0, 0.655, -2.070);
  for (const s of [-1, 1]) {
    add(rbox(0.225, 0.42, 0.05, 0.02), paint, s * 0.742, 1.00, -2.068);
    add(rbox(0.200, 0.215, 0.05, 0.018), gloss, s * 0.752, 0.945, -2.098); add(rbox(0.178, 0.082, 0.03, 0.010), red, s * 0.752, 0.995, -2.116); add(rbox(0.086, 0.082, 0.03, 0.010), amber, s * 0.798, 0.899, -2.116); add(rbox(0.080, 0.082, 0.03, 0.010), lens, s * 0.703, 0.899, -2.116);
    add(rbox(0.05, 0.03, 0.05, 0.01), black, s * 0.50, 1.965, -1.90);
  }
  add(rbox(0.10, 0.035, 0.03, 0.01), lens, 0, 0.805, -2.115); tube([[-0.50, 0.38, -1.6], [-0.53, 0.38, -2.0], [-0.56, 0.37, -2.24]], 0.028, metal, 8); add(rbox(0.7, 0.20, 0.45, 0.05), black, 0, 0.44, -1.75);
  tube([[0.74, 1.22, 1.0], [0.75, 1.6, 0.90], [0.76, 2.15, 0.72]], 0.004, metal, 8); add(cyl(0.015, 0.05, 8), black, 0.74, 1.24, 1.0);
  for (const z of [WF, WR]) { add(xc(0.05, 1.42, 10), black, 0, LR, z, 0, 0, 0, root); add(new THREE.SphereGeometry(0.13, 12, 8), black, 0.08, LR, z, 0, 0, 0, root); }

  const makeWheel = wheelSet({ add, xc, steel, black, gloss, metal, rubber });
  const wheels = AXES.map(([sx, fz]) => { const steer = new THREE.Group(), spin = makeWheel(); steer.add(spin); steer.position.set(sx * LT, LR, fz * LB / 2); root.add(steer); return { steer, spin, y: 0 }; });
  bootInside((g, m, ...r) => { const [x = 0, y = 0, z = 0, a = 0, b = 0, c = 0] = r; return add(g, m, x, y, z, a, b, c, trunk); }, plain); mergeStatic(trunk); mergeStatic(tail); mergeStatic(doors[1]); mergeStatic(doors[-1]);

  const K = fitKits({ root, body, tail, add, tube, cyl, zc, xc, plain, makeWheel, paint, black, gloss, metal, amber, HY, HZ });
  const spot = finish({ root, body, wheels, spare: K.spare, still: [metal, lens, lamp, amber, red, plate, script, ...K.still] });
  const mods = dresser({ root, body, wheels, paint, steel, look: LOOK, ...K });
  return { paint, root, body, wheels, red, spot, tail, trunk, doors, mods, bulb: v => { lamp.emissiveIntensity = v; }, ...K.show, lift: e => { tail.rotation.x = e * 1.78; } };
}

// ---------- shared with the cars of the market (cars.js): the same floor, doors and wheel arches, so everything fits them too
export function wheelSet({ add, xc, steel, black, gloss, metal, rubber }, spokes = 0) {
  // narrow winter tyres on pressed steel wheels
  const V = P => P.map(p => new THREE.Vector2(...p)), tyreG = crease(new THREE.LatheGeometry(V([[0.258, -0.095], [0.275, -0.112], [0.33, -0.122], [0.385, -0.115], [0.412, -0.092], [0.418, 0], [0.412, 0.092], [0.385, 0.115], [0.33, 0.122], [0.275, 0.112], [0.258, 0.095]]), 40).rotateZ(Math.PI / 2), 50), blocks = [];
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0.5 : 0)) / 26 * 6.28318, m = new THREE.Matrix4().makeRotationX(a); blocks.push(new THREE.BoxGeometry(0.052, 0.026, 0.058).rotateY(s * 0.4).translate(s * 0.032, 0.420, 0).applyMatrix4(m), new THREE.BoxGeometry(0.052, 0.034, 0.052).rotateZ(-s * 0.35).translate(s * 0.090, 0.408, 0.02).applyMatrix4(m)); }
  const face = s => { const g = new THREE.LatheGeometry(V([[0.001, 0.030], [0.075, 0.032], [0.095, 0.052], [0.150, 0.046], [0.190, 0.016], [0.222, 0.012], [0.238, 0.050], [0.252, 0.088], [0.264, 0.092], [0.262, 0.074]].reverse()), 36).rotateZ(-Math.PI / 2); if (s < 0) g.rotateY(Math.PI); return crease(g, 30); };
  return () => {
    const g = new THREE.Group(), A = (q, m, ...r) => add(q, m, ...[...r, 0, 0, 0, 0, 0, 0].slice(0, 6), g); A(tyreG, rubber); for (const b of blocks) A(b, rubber); A(new THREE.CylinderGeometry(0.255, 0.255, 0.17, 32, 1, true).rotateZ(Math.PI / 2), steel); A(xc(0.250, 0.02, 28), black);
    for (const s of [-1, 1]) { const f = add(face(s), steel, 0, 0, 0, 0, 0, 0, g); f.material = steel; A(xc(0.050, 0.035, 18, 0.050), gloss, s * 0.044); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28318; A(xc(0.012, 0.022, 6), metal, s * 0.060, Math.cos(a) * 0.100, Math.sin(a) * 0.100); } if (spokes) { for (let i = 0; i < spokes; i++) { const a = (i + 0.5) / spokes * 6.28318; A(rbox(0.020, 0.15, 0.062, 0.012), steel, s * 0.050, Math.cos(a) * 0.168, Math.sin(a) * 0.168, a); } } else for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28318; A(rbox(0.012, 0.030, 0.042, 0.010), black, s * 0.031, Math.cos(a) * 0.171, Math.sin(a) * 0.171, a, 0, s * 0.62); } }
    return mergeStatic(g);
  };
}

// zf, zr: how much longer the nose and the tail are than those of the Niva, dy: how much higher the roof is
export function fitKits({ body, tail, add, tube, cyl, zc, xc, plain, makeWheel, paint, black, gloss, metal, amber, HY, HZ, zf = 0, zr = 0, dy = 0, hide = '' }) {
  const WF = LB / 2, WR = -LB / 2, AR = 0.535, AY = 0.45;
  // ---- what Kamal can fit; every part is a group that is shown or hidden
  const hookM = plain(0x9c2a18, 0, 0, 0.5), fogM = plain(0xffe9a8, 0xffc04a, 2.6), barM = plain(0xffffff, 0xfff4dc, 3.0), tent = carMat({ color: 0x7d7552, roughness: 0.95 }, 'tent', { dirt: 0.2 }), jerry = carMat({ color: 0xa03a22, roughness: 0.6 }, 'jerry', { dirt: 0.3 }), X = {};
  const kit = (k, f, p = body) => { const g = X[k] = new THREE.Group(); p.add(g); g.position.set(0, /^(rack|camp|bar)/.test(k) ? dy : 0, /^(front|fog)/.test(k) ? zf : k === 'spareB' || k === 'wing' ? zr : 0); f((q, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => add(q, m, x, y, z, rx, ry, rz, g), (pts, r, m, n = 20) => { const t = tube(pts, r, m, n); body.remove(t); g.add(t); }); mergeStatic(g); g.visible = false; };
  const round = (A, m, x, y, z, r) => { A(zc(r, 0.075, 20, r * 0.72), gloss, x, y, z); A(new THREE.TorusGeometry(r * 0.95, 0.010, 7, 24), metal, x, y, z + 0.036); A(new THREE.CircleGeometry(r * 0.86, 22), m, x, y, z + 0.040); A(rbox(0.03, 0.07, 0.03, 0.005), black, x, y - r - 0.02, z - 0.01); };
  const flare = (z, o, i, w, m, A, s, x) => A(side(poly([[z - o, AY - 0.10], [z, AY, o, Math.PI - 0.05, 0.05, true], [z + o, AY - 0.10], [z + i, AY - 0.10], [z, AY, i, 0.05, Math.PI - 0.05, false], [z - i, AY - 0.10]]), w, 0.022, 3), m, s * x);
  kit('rack1', (A, B) => { for (const s of [-1, 1]) { B([[s * 0.68, 2.02, -1.66], [s * 0.68, 2.095, -1.56], [s * 0.68, 2.10, -0.85], [s * 0.68, 2.095, -0.16], [s * 0.68, 2.02, -0.06]], 0.018, metal); A(rbox(0.05, 0.09, 0.07, 0.012), black, s * 0.68, 2.05, -0.86); } for (const z of [-1.3, -0.45]) A(rbox(1.36, 0.022, 0.05, 0.008), black, 0, 2.115, z); });
  kit('rack2', (A, B) => {
    for (const y of [2.10, 2.25]) B([[-0.70, y, -1.70], [0.70, y, -1.70], [0.70, y, -0.06], [-0.70, y, -0.06], [-0.70, y, -1.70]], 0.017, black, 60); for (const s of [-1, 1]) { for (const z of [-1.68, -1.14, -0.60, -0.08]) A(cyl(0.012, 0.15, 7), black, s * 0.70, 2.175, z); for (const z of [-1.45, -0.32]) A(rbox(0.05, 0.10, 0.08, 0.012), black, s * 0.74, 2.05, z); } for (const x of [-0.35, 0, 0.35]) for (const z of [-1.70, -0.06]) A(cyl(0.012, 0.15, 7), black, x, 2.175, z);
    for (let i = 0; i < 10; i++) A(rbox(1.38, 0.016, 0.055, 0.005), black, 0, 2.10, -1.61 + i * 0.163); for (const x of [-0.53, -0.33]) { A(rbox(0.165, 0.38, 0.30, 0.035), jerry, x, 2.31, -1.42); A(rbox(0.03, 0.03, 0.18, 0.01), jerry, x, 2.52, -1.42); A(cyl(0.028, 0.05, 10), black, x, 2.51, -1.31); }
    A(rbox(0.62, 0.20, 0.34, 0.03), tent, 0.28, 2.22, -1.40); for (const x of [0.10, 0.46]) A(rbox(0.035, 0.21, 0.35, 0.01), black, x, 2.222, -1.40); A(new THREE.TorusGeometry(0.15, 0.035, 8, 22), amber, 0.35, 2.145, -0.62, Math.PI / 2); A(new THREE.TorusGeometry(0.15, 0.033, 8, 22), amber, 0.36, 2.195, -0.61, Math.PI / 2);
  });
  kit('rack3', (A, B) => {
    for (const z of [-1.45, -0.38]) A(rbox(1.46, 0.05, 0.07, 0.01), black, 0, 2.07, z); A(rbox(1.40, 0.05, 1.86, 0.02), black, 0, 2.12, -0.88); A(rbox(1.38, 0.22, 1.84, 0.075), tent, 0, 2.25, -0.88); for (const z of [-1.45, -0.32]) A(rbox(1.395, 0.232, 0.045, 0.02), black, 0, 2.25, z);
    A(zc(0.062, 1.95, 16), gloss, 0.80, 2.13, -0.86); for (const z of [-1.4, -0.35]) A(rbox(0.06, 0.05, 0.05, 0.01), metal, 0.755, 2.09, z); for (const s of [-1, 1]) A(rbox(0.028, 0.028, 1.35, 0.006), metal, s * 0.17 - 0.2, 2.385, -0.88); for (let i = 0; i < 6; i++) A(cyl(0.011, 0.34, 7).rotateZ(Math.PI / 2), metal, -0.2, 2.385, -1.45 + i * 0.228);
  });
  kit('front1', (A, B) => {
    B([[-0.47, 0.50, 2.25], [-0.47, 0.78, 2.35], [-0.44, 1.10, 2.32], [-0.34, 1.17, 2.31], [0.34, 1.17, 2.31], [0.44, 1.10, 2.32], [0.47, 0.78, 2.35], [0.47, 0.50, 2.25]], 0.030, black, 60); A(rbox(1.80, 0.20, 0.13, 0.03), black, 0, 0.56, 2.235); for (const s of [-1, 1]) { A(rbox(0.26, 0.18, 0.16, 0.03), black, s * 0.90, 0.575, 2.14, 0, s * 0.55); A(new THREE.TorusGeometry(0.045, 0.014, 7, 14), hookM, s * 0.66, 0.50, 2.32, 0, Math.PI / 2); }
    A(xc(0.062, 0.30, 16), metal, 0, 0.72, 2.30); for (const s of [-1, 1]) A(rbox(0.09, 0.16, 0.17, 0.02), gloss, s * 0.19, 0.72, 2.29); A(rbox(0.22, 0.06, 0.03, 0.01), metal, 0, 0.60, 2.312); A(new THREE.TorusGeometry(0.032, 0.012, 7, 14), hookM, 0, 0.555, 2.335);
  });
  kit('front2', (A, B) => { A(side(poly([[2.02, 0.36], [2.27, 0.36], [2.30, 0.44], [2.27, 0.64], [2.20, 0.68], [2.02, 0.68]]), 1.94, 0.03, 3), paint); A(rbox(1.02, 0.13, 0.03, 0.02), black, 0, 0.49, 2.292); for (let i = -3; i <= 3; i++) A(rbox(0.012, 0.12, 0.02, 0.003), metal, i * 0.14, 0.49, 2.304); for (const s of [-1, 1]) A(rbox(0.22, 0.12, 0.03, 0.02), black, s * 0.75, 0.49, 2.290); A(rbox(1.98, 0.028, 0.36, 0.01), black, 0, 0.345, 2.17); });
  kit('wing', (A) => { A(rbox(1.36, 0.035, 0.26, 0.014), paint, 0, 0.045, -0.10, 0.12); for (const s of [-1, 1]) A(rbox(0.03, 0.09, 0.24, 0.01), black, s * 0.67, 0.03, -0.10); }, tail);
  kit('side1', (A, B) => {
    for (const s of [-1, 1]) { for (const z of [WF, WR]) { flare(z, AR + 0.075, AR - 0.02, 0.12, black, A, s, 0.935); for (let i = 0; i < 7; i++) { const a = 0.35 + i * 0.407; A(xc(0.011, 0.012, 6), metal, s * 0.997, AY + Math.sin(a) * (AR + 0.03), z + Math.cos(a) * (AR + 0.03)); } } B([[s * 0.80, 0.44, 0.70], [s * 0.95, 0.41, 0.62], [s * 0.97, 0.41, 0], [s * 0.95, 0.41, -0.62], [s * 0.80, 0.44, -0.70]], 0.034, black); }
    B([[-0.90, 1.02, 0.98], [-0.945, 1.10, 0.93], [-0.945, 1.27, 0.76], [-0.905, 1.62, 0.50], [-0.880, 1.95, 0.27], [-0.880, 2.12, 0.21]], 0.034, gloss, 40); A(rbox(0.10, 0.13, 0.12, 0.025), gloss, -0.880, 2.17, 0.22); for (let i = 0; i < 4; i++) A(rbox(0.085, 0.010, 0.01, 0.003), black, -0.880, 2.135 + i * 0.024, 0.283); A(rbox(0.03, 0.12, 0.16, 0.012), gloss, -0.905, 1.03, 1.00);
  });
  kit('side2', (A) => { for (const s of [-1, 1]) { for (const z of [WF, WR]) { flare(z, AR + 0.115, AR - 0.015, 0.21, paint, A, s, 0.945); for (let i = 0; i < 9; i++) { const a = 0.22 + i * 0.337; A(xc(0.012, 0.014, 6), metal, s * 1.052, AY + Math.sin(a) * (AR + 0.075), z + Math.cos(a) * (AR + 0.075)); } } A(rbox(0.17, 0.15, 1.46, 0.035), paint, s * 0.925, 0.435, 0); A(rbox(0.22, 0.026, 1.44, 0.008), black, s * 0.945, 0.355, 0); } });
  // the ladder hooks over the gutter on the left, the can hangs in a cage on the right
  kit('ladder', (A, B) => {
    for (const z of [-1.52, -1.20]) { B([[0.915, 1.10, z], [0.905, 1.40, z], [0.880, 1.93, z], [0.850, 2.055, z], [0.760, 2.075, z], [0.715, 2.03, z]], 0.017, black, 30); A(rbox(0.09, 0.03, 0.04, 0.008), black, 0.875, 1.14, z); }
    for (let i = 0; i < 5; i++) { const y = 1.17 + i * 0.185; A(zc(0.014, 0.32, 8), black, 0.918 - (y - 1.10) * 0.043, y, -1.36); }
  });
  kit('can', (A) => {
    const y = 1.52, z = -1.23, x = -0.895; A(rbox(0.03, 0.52, 0.44, 0.012), black, x + 0.085, y, z, 0, 0, 0.045); A(rbox(0.145, 0.40, 0.31, 0.035), jerry, x, y, z); for (const s of [-1, 1]) A(rbox(0.01, 0.34, 0.03, 0.004), jerry, x - 0.074, y, z, s * 0.62);
    for (const e of [-0.08, 0, 0.08]) A(rbox(0.022, 0.03, 0.17, 0.008), jerry, x + e * 0.55, y + 0.222, z - 0.03); A(xc(0.026, 0.05, 10).rotateZ(Math.PI / 2), black, x, y + 0.215, z + 0.115);
    for (const e of [-0.13, 0.07]) A(rbox(0.165, 0.028, 0.335, 0.008), black, x - 0.004, y + e, z); A(rbox(0.17, 0.03, 0.34, 0.008), black, x, y - 0.21, z); A(rbox(0.02, 0.05, 0.05, 0.008), metal, x - 0.090, y + 0.07, z);
  });
  // the roof tent when it stands open for the night
  const glow = plain(0xffd9a0, 0xff9a3c, 1.5, 0.9); glow.side = THREE.DoubleSide;
  kit('camp', (A) => {
    const y0 = 2.36, y1 = 3.28, zf = 0.02, zb = -1.78; A(rbox(1.42, 0.07, 1.88, 0.03), tent, 0, y1 + 0.02, -0.88); for (const s of [-1, 1]) { A(rbox(0.03, y1 - y0, zf - zb, 0.01), tent, s * 0.66, (y0 + y1) / 2, -0.88); A(rbox(0.012, 0.42, 0.86, 0.004), glow, s * 0.678, 2.86, -0.88); for (const z of [-1.32, -0.44]) A(rbox(0.03, 0.46, 0.03, 0.006), black, s * 0.682, 2.86, z); A(rbox(0.03, 0.03, 0.90, 0.006), black, s * 0.682, 2.86, -0.88); }
    for (const [z, d] of [[zf, 1], [zb, -1]]) { A(rbox(1.32, y1 - y0, 0.03, 0.01), tent, 0, (y0 + y1) / 2, z); A(rbox(0.62, 0.66, 0.012, 0.004), glow, 0, 2.76, z + d * 0.018); A(rbox(0.022, 0.68, 0.02, 0.004), black, 0, 2.76, z + d * 0.026); }
    for (const s of [-0.17, 0.17]) A(cyl(0.018, 2.75, 8), metal, s, 1.20, -2.56, 0.16); for (let i = 0; i < 8; i++) A(cyl(0.014, 0.34, 8).rotateZ(Math.PI / 2), metal, 0, 0.18 + i * 0.30, -2.56 - (1.20 - 0.18 - i * 0.30) * 0.16);
  });
  kit('fog', (A) => { for (const s of [-1, 1]) round(A, fogM, s * 0.275, 0.86, 2.225, 0.092); });
  kit('bar', (A) => { A(rbox(1.16, 0.045, 0.05, 0.012), black, 0, 2.035, 0.075); for (const s of [-1, 1]) A(rbox(0.05, 0.10, 0.06, 0.01), black, s * 0.56, 2.0, 0.07); for (const x of [-0.42, -0.14, 0.14, 0.42]) round(A, barM, x, 2.155, 0.095, 0.098); });
  // the spare hangs on the hatch and swings up with it
  const spare = new THREE.Group(), SY = 1.25; { const w = makeWheel(); w.rotation.y = Math.PI / 2; spare.add(w); tail.add(spare); X.spareW = spare; }
  kit('spareB', A => { A(rbox(0.34, 0.30, 0.05, 0.02), black, 0, 1.13 - HY, -2.115 - HZ); for (const s of [-1, 1]) A(rbox(0.045, 0.62, 0.05, 0.012), black, s * 0.14, 1.20 - HY, -2.13 - HZ); }, tail);
  kit('spare2', A => { A(zc(0.445, 0.262, 40), tent, 0, 0, -0.008); A(new THREE.TorusGeometry(0.432, 0.022, 8, 40), black, 0, 0, -0.130); A(new THREE.TorusGeometry(0.20, 0.007, 6, 30), black, 0, 0, -0.140); }, spare);
  const show = { camp: v => { X.camp.visible = v; }, all: () => { for (const q in X) X[q].visible = true; }, extra: (f, b) => { fogM.emissiveIntensity = f; barM.emissiveIntensity = b; } };
  return { X, spare, SY, HY, HZ, zr, hide, show, still: [fogM, barM, hookM, glow] };
}

export function dresser({ root, body, wheels, paint, steel, look, X, spare, SY, HY, HZ, zr, hide, base = 0, wd = null, wk = 1 }) {
  let low2 = null;
  // M: the choices; car: how the wheels change the ride
  return function mods(M, car) {
    let [k, kx, lift, out] = [[1, 1, 0, 0], [1.08, 1.12, 0.055, 0.015], [1.17, 1.28, 0.12, 0.035], [1.03, 1.62, -0.045, 0.06]][M.tyre]; k *= wk; kx *= wk; body.position.y = lift + base; low2 ||= root.children.filter(o => o.isMesh); for (const o of low2) o.position.y = LR * (k - 1);
    wheels.forEach((w, i) => { w.spin.scale.set(kx, k, k); if (!car) w.steer.position.y = LR * k; w.steer.position.x = AXES[i][0] * (LT * (wd ? wd[i] : 1) + out); }); spare.scale.set(k, k, kx); spare.position.set(0, SY - HY, -2.15 - 0.125 * kx - HZ + zr); if (car) { car.k = k; car.kx = kx; car.big = [0, 1, 2, -1][M.tyre]; }
    paint.color.setHex(COLORS[M.color]); steel.color.setHex(RIMS[M.rim]); look.uRustK.value = RUST[M.rust]; look.uRoofK.value = M.roof === 'yox' ? 0 : 1; if (ROOFS[M.roof]) look.uRoof.value.setHex(ROOFS[M.roof]);
    for (const q in X) X[q].visible = q === 'rack' + M.rack || q === 'front' + M.front || q === 'side' + M.side || q === 'spare' + M.spare || (q === 'spareW' || q === 'spareB') && M.spare > 0 || q === 'wing' && M.side === 2 || q === 'ladder' && !!(M.gear & 1) || q === 'can' && !!(M.gear & 2) || q === 'fog' && !!(M.light & 1) || q === 'bar' && !!(M.light & 2); if (hide) for (const q in X) if (hide.includes(q)) X[q].visible = false;
  };
}
