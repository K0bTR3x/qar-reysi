// The cars of the market. They share the floor, the doors and the wheel arches of the Niva (niva.js), so the seat, the
// boot and Kamal's parts fit every one of them; the nose, the tail and the roof are their own. Same axes: +x left, +z ahead.
import * as THREE from 'three';
import { LOOK, newLook, paintFor, buildCar, carMat, crease, rbox, side, poly, label, bootInside, finish, AXES, LR, LB, LT } from './car.js';
import { buildNiva, soft, wheelSet, fitKits, dresser } from './niva.js';
import { mergeStatic } from './world.js';
import { makeBend, bendTree, BELT, ROOF } from './bend.js';

// S: ZF, ZR ends of the body; HZ, LEAN the hatch; paint, steel, trim colours; spokes; face, back: what is special
function build(S) {
  const root = new THREE.Group(), body = new THREE.Group(), tail = new THREE.Group(), trunk = new THREE.Group(); root.add(body); body.add(tail, trunk); trunk.visible = false;
  const { ZF, ZR, HZ, LEAN } = S, HY = S.HY || 1.955;
  const paint = carMat({ color: S.paint, roughness: 0.46, metalness: 0 }, 'niva', { dirt: 0.80, mirror: 0.02, rust: 1 }), steel = carMat({ color: 0xb9b8b2, roughness: 0.5, metalness: 0.15 }, 'nrim', { dirt: 0.8, snow: 0.6, rust: 0.6 });
  const black = carMat({ color: 0x141518, roughness: 0.70 }, 'black', { dirt: 0.75 }), gloss = carMat({ color: 0x0e0f11, roughness: 0.42 }, 'gloss', { dirt: 0.6 }), metal = carMat({ color: 0xa3a7aa, roughness: 0.38, metalness: 0.85 }, 'metal', { dirt: 0.6 });
  const trim = carMat({ color: S.trim, roughness: 0.74 }, 'black', { dirt: 0.75 });
  const glass = carMat({ color: 0x05070a, roughness: 0.05, metalness: 0 }, 'glass', { dirt: 0.24, snow: 0.25, mirror: 0.20 }), pane = carMat({ color: 0x05070a, roughness: 0.05, metalness: 0 }, 'dglass', { dirt: 0.24, snow: 0.25, mirror: 0.20 }), rubber = carMat({ color: 0x131313, roughness: 0.94 }, 'rubber', { dirt: 0.85, snow: 0.7 });
  const plain = (c, e, i, r = 0.22) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, roughness: r });
  const red = plain(0x6a0403, 0xff1804, 0.6), amber = plain(0xb85605, 0xff7a10, 0.22), lamp = plain(0xffffff, 0xfff0d8, 3.0), lens = plain(0xa9b2b8, 0xffffff, 0.06, 0.08);
  const add = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, p = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const cyl = (r, h, n = 18, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n), zc = (r, h, n, r2) => cyl(r, h, n, r2).rotateX(Math.PI / 2), xc = (r, h, n, r2) => cyl(r, h, n, r2).rotateZ(Math.PI / 2);
  const tube = (pts, r, m, n = 20) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.12), n, r, 7), m);
  const WF = LB / 2, WR = -LB / 2, AR = S.AR || 0.535, AY = 0.45, arc = (z, y) => { const a = Math.atan2(y - AY, Math.sqrt(AR * AR - (y - AY) ** 2)); return [z, AY, AR, Math.PI - a, a, true]; };
  tail.position.set(0, HY, HZ); const onTail = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => add(g, m, x, y - HY, z - HZ, rx, ry, rz, tail);
  const B = ZR + 0.03, F = ZF - 0.05;
  for (const s of [-1, 1]) add(side(poly([[B, 0.60], arc(WR, 0.60), arc(WF, 0.60), [F, 0.60], [F, 1.08], [0.7, 1.15], [-1.15, 1.165], [-1.15, 1.08], [B, 1.08]]), 0.485, 0.01, 1), black, s * 0.5875);
  add(side(poly([[B, 0.60], [F, 0.60], [F, 1.08], [0.7, 1.15], [-1.15, 1.165], [-1.15, 0.79], [B, 0.79]]), 0.70, 0.004, 1), black); add(rbox(1.0, 0.30, F - B - 0.2, 0.05), black, 0, 0.58, (F + B) / 2);
  const doors = {}; for (const s of [-1, 1]) { const d = doors[s] = new THREE.Group(); d.position.set(s * 0.87, 0, 0.72); body.add(d); } const onDoor = (s, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => add(g, m, x - s * 0.87, y, z - 0.72, rx, ry, rz, doors[s]);
  // sides: the lower edge in the colour of the trim, a soft shoulder along the whole car
  const G = 0.007, sill = 0.50, C = 1.02, belt = 1.20, D0 = 0.72, D1 = -0.62, T = S.clad, low = [
    [[D0 + G, sill], arc(WF, sill), [ZF - 0.01, sill + 0.10], [ZF, C], [D0 + G, C]], [[D1 + G, sill], [D0 - G, sill], [D0 - G, C], [D1 + G, C]],
    [[ZR, sill + 0.10], arc(WR, sill + 0.10).slice(0, 4).concat([Math.asin((sill - AY) / AR), true]), [D1 - G, sill], [D1 - G, C], [ZR, C]] ];
  const high = [[[D0 + G, C - 0.012], [ZF - 0.005, C - 0.012], [ZF - 0.02, 1.105], [D0 + G, 1.165]], [[D1 + G, C - 0.012], [D0 - G, C - 0.012], [D0 - G, belt], [D1 + G, belt]], [[ZR + 0.005, C - 0.012], [D1 - G, C - 0.012], [D1 - G, belt], [ZR + 0.015, belt]]];
  const sheared = (P, s) => { const g = side(poly(P), 0.07, 0.013, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - s * (p.getY(i) - C) * 0.20); return crease(g); };
  const lean = y => 0.8775 - 0.045 * y;
  for (const s of [-1, 1]) {
    const part = i => i === 1 ? (...q) => onDoor(s, ...q) : add; low.forEach((p, i) => part(i)(side(poly(p), 0.07, 0.022, 3), paint, s * 0.868)); high.forEach((p, i) => part(i)(sheared(p, s), paint, s * 0.862));
    for (const z of [WF, WR]) {
      if (S.lip === 'square') add(side(poly([[z - 0.70, AY + 0.03], [z - 0.66, 0.74], [z - 0.47, 1.065], [z + 0.47, 1.065], [z + 0.66, 0.74], [z + 0.70, AY + 0.03], [z + AR - 0.005, AY + 0.03], [z, AY, AR - 0.005, 0.06, Math.PI - 0.06, false]]), 0.085, 0.016, 2), T || S.flare ? trim : paint, s * 0.898);
      else if (S.lip === 'wide') add(side(poly([[z - AR - 0.12, AY + 0.03], [z, AY, AR + 0.12, Math.PI - 0.06, 0.06, true], [z + AR - 0.005, AY + 0.03], [z, AY, AR - 0.005, 0.06, Math.PI - 0.06, false]]), 0.10, 0.026, 3), T || S.flare ? trim : paint, s * 0.905);
      else if (S.lip !== 'none') add(side(poly([[z - AR - 0.06, AY + 0.03], [z, AY, AR + 0.06, Math.PI - 0.06, 0.06, true], [z + AR - 0.005, AY + 0.03], [z, AY, AR - 0.005, 0.06, Math.PI - 0.06, false]]), 0.060, 0.020, 2), T ? trim : paint, s * 0.892);
      add(side(poly([[z - AR, AY + 0.1], [z, AY, AR, Math.PI - 0.17, 0.17, true], [z + AR - 0.03, AY + 0.1], [z, AY, AR - 0.03, 0.17, Math.PI - 0.17, false]]), 0.50, 0.004, 1), black, s * 0.62);
      add(new THREE.BoxGeometry(0.24, 0.24, 0.014), black, s * 0.79, 0.39, z - 0.57, 0.06);
    }
    add(rbox(0.08, 0.09, 1.55, 0.02), T ? trim : paint, s * 0.845, 0.475, -0.02);
    if (T) { // plastic along the lower half, and a strip where doors get knocked
      const h = T - sill + 0.012, y = (T + sill) / 2; onDoor(s, rbox(0.030, h, D0 - D1 - 0.03, 0.010), trim, s * 0.905, y, (D0 + D1) / 2);
      { const P = [[ZR + 0.01, sill + 0.10], [WR - AR - 0.05, sill + 0.10], [WR - AR - 0.05, T], [ZR + 0.01, T]]; add(side(poly(P), 0.03, 0.008, 1), trim, s * 0.905); const Q = [[WF + AR + 0.05, sill + 0.10], [ZF - 0.02, sill + 0.10], [ZF - 0.02, T], [WF + AR + 0.05, T]]; add(side(poly(Q), 0.03, 0.008, 1), trim, s * 0.905); }
    }
    onDoor(s, rbox(0.012, 0.050, 0.19, 0.006), black, s * 0.886, 1.085, -0.47); onDoor(s, rbox(0.026, 0.026, 0.16, 0.010), S.chrome ? metal : black, s * 0.898, 1.092, -0.47);
    add(rbox(0.018, 0.035, 0.09, 0.008), amber, s * 0.903, 0.97, ZF - 0.16);
    { const m = tube([[s * 0.80, 1.24, 0.54], [s * 0.90, 1.27, 0.55], [s * 0.96, 1.31, 0.56]], 0.018, black, 8); m.position.set(-s * 0.87, 0, -0.72); doors[s].add(m); } onDoor(s, rbox(0.19, 0.135, 0.09, 0.04), S.trimMirror ? trim : gloss, s * 1.01, 1.36, 0.57); onDoor(s, rbox(0.155, 0.105, 0.01, 0.004), glass, s * 1.01, 1.36, 0.523);
  }
  // bonnet
  add(side(poly(soft([[0.735, 1.150], [0.735, 1.240], [1.25, 1.238], [ZF - 0.28, 1.205], [ZF - 0.02, 1.150], [ZF + 0.02, 1.105], [ZF, 1.09]], 0.03)), 1.735, 0.035, 3), paint);
  add(rbox(1.44, 0.04, 0.15, 0.015), black, 0, 1.222, 0.745); for (const s of [-1, 1]) { const b = add(rbox(0.018, 0.018, 0.60, 0.006), black, s * 0.33 - 0.06, 1.262, 0.74); b.rotation.set(0, 1.35, 0.10); }
  // greenhouse
  { const g = side(poly([[-1.16, 1.17], [-1.16, 1.94], [0.16, 1.95], [0.62, 1.18]]), 1.50, 0.004, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) / 0.75 * (lean(p.getY(i)) - 0.032)); g.computeVertexNormals(); add(g, glass); }
  const W2 = soft([[-0.565, 1.285], [0.50, 1.285], [0.165, 1.855], [-0.565, 1.855]], 0.06), grow = (P, k) => { const x = P.reduce((a, p) => a + p[0], 0) / P.length, y = P.reduce((a, p) => a + p[1], 0) / P.length; return P.map(p => [p[0] + Math.sign(p[0] - x) * k, p[1] + Math.sign(p[1] - y) * k]); };
  const dframe = poly([[-0.622, 1.192], [0.590, 1.192], [0.189, 1.896], [-0.622, 1.896]], [[...W2].reverse()]);
  for (const s of [-1, 1]) {
    onDoor(s, side(dframe, 0.080, 0.012, 2), S.blackFrame ? gloss : paint, s * 0.835, 0, 0, 0, 0, s * 0.045); onDoor(s, side(poly(grow(W2, 0.012)), 0.02, 0.002, 1), pane, s * 0.825, 0, 0, 0, 0, s * 0.045); onDoor(s, side(poly(grow(W2, 0.012), [grow(W2, -0.016).reverse()]), 0.02, 0.004, 1), black, s * 0.872, 0, 0, 0, 0, s * 0.045);
    tube([[s * 0.806, 1.968, S.top0 + 0.1], [s * 0.804, 1.982, 0.02], [s * 0.804, 1.955, 0.20], [s * 0.838, 1.24, 0.655]], 0.012, black, 24);
  }
  const screen = (w, h, m, top = 0.05) => { const q = new THREE.Shape(), e = new THREE.Path(), P = soft([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2 - top, h / 2], [-w / 2 + top, h / 2]], 0.03), I = soft([[-w / 2 + m, -h / 2 + m], [-w / 2 + m + top * 0.8, h / 2 - m], [w / 2 - m - top * 0.8, h / 2 - m], [w / 2 - m, -h / 2 + m]], 0.06); P.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); I.forEach((p, i) => i ? e.lineTo(...p) : e.moveTo(...p)); q.closePath(); e.closePath(); q.holes = [e]; return crease(new THREE.ExtrudeGeometry(q, { depth: 0.03, bevelThickness: 0.012, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 2 }).translate(0, 0, -0.015)); };
  add(screen(1.60, 0.90, 0.085), paint, 0, 1.585, 0.445, -0.555); add(screen(1.45, 0.755, 0.03), black, 0, 1.585, 0.452, -0.555);
  add(side(poly([[S.top0, 1.93], [S.top0 + 0.02, 1.975], [S.top0 + 0.16, 2.008], [-0.10, 2.012], [0.12, 1.985], [0.20, 1.94]]), 1.56, 0.045, 3), paint);
  // number plates
  const plate = new THREE.MeshStandardMaterial({ roughness: 0.55, map: label(512, 112, (c, w, h) => { c.fillStyle = '#dcdcd2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#24262a'; c.lineWidth = 7; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#24262a'; c.font = '700 84px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(S.plate, w / 2, h / 2 + 5); }) });
  const c = { root, body, tail, trunk, add, onTail, cyl, zc, xc, tube, screen, grow, lean, paint, steel, black, gloss, metal, trim, glass, pane, red, amber, lamp, lens, plate, HY, HZ, LEAN, ZF, ZR, WF, WR, AR, AY, arc }; S.face(c); S.back(c);
  add(rbox(1.60, 0.14, 0.05, 0.02), black, 0, 0.475, ZF - 0.03, -0.35); tube([[-0.50, 0.38, -1.6], [-0.53, 0.38, ZR + 0.06], [-0.56, 0.37, ZR - 0.14]], 0.028, metal, 8);
  for (const z of [WF, WR]) { add(xc(0.05, 1.42, 10), black, 0, LR, z, 0, 0, 0, root); add(new THREE.SphereGeometry(0.13, 12, 8), black, 0.08, LR, z, 0, 0, 0, root); }
  const makeWheel = wheelSet({ add, xc, steel, black, gloss, metal, rubber }, S.spokes);
  const wheels = AXES.map(([sx, fz]) => { const steer = new THREE.Group(), spin = makeWheel(); steer.add(spin); steer.position.set(sx * LT, LR, fz * LB / 2); root.add(steer); return { steer, spin, y: 0 }; });
  S.inside ? S.inside(c, plain) : bootInside((g, m, x = 0, y = 0, z = 0, a = 0, b = 0, d = 0) => add(g, m, x, y, z, a, b, d, trunk), plain); mergeStatic(trunk); mergeStatic(tail); mergeStatic(doors[1]); mergeStatic(doors[-1]); if (c.gate) mergeStatic(c.gate);
  const K = fitKits({ root, body, tail, add, tube, cyl, zc, xc, plain, makeWheel, paint, black, gloss, metal, amber, HY, HZ, zf: ZF - 2.055, zr: ZR + 2.07, dy: S.dy || 0, hide: S.hide });
  const spot = finish({ root, body, wheels, spare: K.spare, still: [metal, lens, lamp, amber, red, plate, ...K.still] }); const f = makeBend(S.bend), V = new THREE.Vector3(); let HYn = HY; if (S.bend) { const stiff = new Set([K.spare, ...wheels.map(w => w.steer)]); body.position.set(0, 0, 0); bendTree(root, f, stiff); HYn = f(V.set(0, HY, HZ)).y; }
  for (const w of wheels) { f(V.copy(w.steer.position).setY(0.4)); w.wd = Math.abs(V.x / w.steer.position.x); w.steer.position.z = V.z; }
  const sq = S.sq || 1, mods = dresser({ root, body, wheels, paint, steel, look: S.look, base: LR * ((S.wk || 1) - (S.sq || 1)) + (S.drop || 0), wk: S.wk || 1, ...K, HY: HYn, wd: wheels.map(w => w.wd) }); body.scale.y = S.sq || 1;
  return { f, low: Math.max(0, 2.01 / (sq * (BELT + (ROOF - BELT - 0.01) * (S.bend?.h || 1))) - 1), ra: S.bend?.ra || 0, deck: !!S.HY, paint, root, body, wheels, red, spot, tail, trunk, doors, mods, bulb: v => { lamp.emissiveIntensity = v; }, ...K.show, lift: S.lift ? e => S.lift(c, e) : e => { tail.rotation.x = e * 1.78; } };
}

const hatch = (o = {}) => ({ add, onTail, tube, screen, grow, lean, paint, black, gloss, metal, trim, glass, red, amber, lens, plate, HY, HZ, LEAN, ZR }) => {
    const W1 = soft([[-1.10, 1.285], [-0.715, 1.285], [-0.715, 1.855], [-1.10, 1.855]], 0.05), E0 = o.solo ? -0.715 : -1.24, B0 = o.pillar || 0, W0 = soft([[ZR + 0.22 + B0, 1.285 + (o.kick || 0)], [E0, 1.285], [E0, 1.855], [HZ + 0.12 + B0, 1.855]], 0.06), WW = o.solo ? [W0] : [W1, W0], frame = poly([[ZR + 0.02, 1.19], [HZ - 0.05, 1.90], [HZ + 0.01, 1.965], [0.13, 1.985], [0.235, 1.94], [0.70, 1.19], [0.600, 1.19], [0.195, 1.905], [-0.632, 1.905], [-0.632, 1.19]], WW.map(w => [...w].reverse()));
    for (const s of [-1, 1]) {
      add(side(frame, 0.085, 0.018, 3), paint, s * 0.835, 0, 0, 0, 0, s * 0.045); add(side(poly([[ZR + 0.10, 1.18], [HZ + 0.02, 1.92], [-1.14, 1.93], [-1.14, 1.18]]), 0.02, 0.002, 1), glass, s * 0.8355, 0, 0, 0, 0, s * 0.045); if (o.chrome) add(rbox(0.016, 0.022, 2.5, 0.006), metal, s * 0.893, 1.222, -0.72); for (const P of WW) add(side(poly(grow(P, 0.012), [grow(P, -0.016).reverse()]), 0.02, 0.004, 1), black, s * 0.872, 0, 0, 0, 0, s * 0.045);
      for (const z of o.solo ? [-0.655] : [-0.655, -1.17]) add(rbox(0.022, 0.64, z < -1 ? 0.10 : 0.07, 0.006), gloss, s * (lean(1.57) + 0.001), 1.57, z, 0, 0, s * 0.045);
      // the back door: a seam that bends round the arch, a handle
      if (!o.solo) { add(rbox(0.008, 0.20, 0.010, 0.002), black, s * 0.898, 1.09, -1.19); add(rbox(0.008, 0.16, 0.010, 0.002), black, s * 0.904, 0.965, -1.115, -0.9); add(rbox(0.012, 0.050, 0.16, 0.006), black, s * 0.886, 1.085, -1.06); add(rbox(0.026, 0.026, 0.13, 0.010), black, s * 0.898, 1.092, -1.06); }
      if (o.clad) add(rbox(0.030, 0.19, 0.20, 0.010), trim, s * 0.905, 0.606, -0.735); // plastic ahead of the back wheel
      if (o.rails) for (const z of [HZ + 0.22, -0.95, -0.12]) add(rbox(0.05, 0.055, 0.10, 0.015), black, s * 0.70, 2.030, z); if (o.rails) tube([[s * 0.70, 2.02, HZ + 0.10], [s * 0.70, 2.062, HZ + 0.24], [s * 0.70, 2.065, -0.95], [s * 0.70, 2.062, -0.14], [s * 0.70, 2.02, 0.0]], 0.018, black, 24);
      add(rbox(0.19, 0.48, 0.05, 0.02), paint, s * 0.765, 1.00, ZR + 0.006); if (o.tail === 'tower') { add(rbox(0.13, 0.62, 0.05, 0.025), gloss, s * 0.752, 1.56, ZR + 0.02 + 0.36 * Math.tan(LEAN), LEAN); add(rbox(0.105, 0.40, 0.03, 0.02), red, s * 0.752, 1.62, ZR - 0.012 + 0.42 * Math.tan(LEAN), LEAN); add(rbox(0.105, 0.10, 0.03, 0.015), amber, s * 0.752, 1.34, ZR - 0.012 + 0.14 * Math.tan(LEAN), LEAN); add(rbox(0.16, 0.20, 0.03, 0.02), red, s * 0.775, 1.09, ZR - 0.024); }
      else if (o.tail === 'wide') { add(rbox(0.40, 0.21, 0.05, 0.05), gloss, s * 0.665, 1.06, ZR - 0.020); add(rbox(0.36, 0.085, 0.03, 0.03), red, s * 0.665, 1.105, ZR - 0.038); add(rbox(0.20, 0.06, 0.03, 0.02), amber, s * 0.745, 1.010, ZR - 0.038); add(rbox(0.13, 0.06, 0.03, 0.02), lens, s * 0.565, 1.010, ZR - 0.038); }
      else if (o.tail === 'low') { add(rbox(0.30, 0.115, 0.04, 0.02), red, s * 0.70, 0.69, ZR - 0.108); add(rbox(0.10, 0.095, 0.03, 0.015), amber, s * 0.80, 0.69, ZR - 0.122); }
      else if (o.tail === 'flat') { add(rbox(0.25, 0.17, 0.05, 0.02), metal, s * 0.735, 0.90, ZR - 0.016); add(rbox(0.125, 0.13, 0.03, 0.012), red, s * 0.675, 0.90, ZR - 0.036); add(rbox(0.085, 0.13, 0.03, 0.012), amber, s * 0.795, 0.90, ZR - 0.036); }
      else if (o.dots) for (const [m, y] of [[amber, 1.16], [red, 1.03], [lens, 0.90]]) { add(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 20).rotateX(Math.PI / 2), black, s * 0.775, y, ZR - 0.024); add(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 20).rotateX(Math.PI / 2), m, s * 0.775, y, ZR - 0.034); } else { add(rbox(0.165, 0.42, 0.05, 0.03), gloss, s * 0.772, 1.02, ZR - 0.018); add(rbox(0.140, 0.20, 0.03, 0.02), red, s * 0.772, 1.11, ZR - 0.036); add(rbox(0.140, 0.085, 0.03, 0.015), amber, s * 0.772, 0.955, ZR - 0.036); add(rbox(0.140, 0.065, 0.03, 0.012), lens, s * 0.772, 0.870, ZR - 0.036); }
    }
    const at = y => HZ - (HY - y) * Math.tan(LEAN) - 0.012, m = 1.575, q = 1 / Math.cos(LEAN); onTail(screen(1.53, 0.80 * q, 0.10, 0.04).rotateY(Math.PI), paint, 0, m, at(m), LEAN); onTail(screen(1.37, 0.63 * q, 0.032, 0.035).rotateY(Math.PI), black, 0, m, at(m) - 0.010, LEAN); for (const d of [-0.004, 0.012]) onTail(rbox(1.32, 0.58 * q, 0.008, 0.003), glass, 0, m, at(m) + d, LEAN);
    onTail(rbox(1.44, 0.05, 0.22, 0.02), paint, 0, 1.975, HZ - 0.08, 0.10); onTail(rbox(0.30, 0.018, 0.02, 0.006), red, 0, 1.955, HZ - 0.185); onTail(rbox(0.50, 0.016, 0.016, 0.005), black, 0.10, 1.345, at(1.345) - 0.035, 0, 0, 0.10); onTail(rbox(0.06, 0.06, 0.05, 0.02), black, -0.15, 1.30, at(1.30) - 0.02);
    onTail(rbox(1.33, 0.44, 0.045, 0.03), paint, 0, 1.00, ZR - 0.004); onTail(rbox(1.20, 0.38, 0.02, 0.008), black, 0, 1.00, ZR + 0.028); onTail(rbox(1.49, 0.05, 0.05, 0.015), paint, 0, 1.205, ZR + 0.014); onTail(rbox(0.62, 0.16, 0.02, 0.02), black, 0, 0.965, ZR - 0.022); onTail(new THREE.PlaneGeometry(0.50, 0.11), plate, 0, 0.945, ZR - 0.034, 0, Math.PI); onTail(rbox(0.62, 0.028, 0.035, 0.010), metal, 0, 1.055, ZR - 0.034);
    add(rbox(1.80, o.bh || 0.27, 0.17, 0.05), { metal, paint, black, trim }[o.bump || 'trim'], 0, 0.66, ZR - 0.03); add(rbox(1.30, 0.02, 0.12, 0.006), black, 0, 0.66 + (o.bh || 0.27) / 2 + 0.003, ZR - 0.04); if (o.tail !== 'low') for (const s of [-1, 1]) add(rbox(0.16, 0.05, 0.02, 0.01), red, s * 0.72, 0.68, ZR - 0.116);
    if (o.more) o.more(add, paint, black, metal);
};

// the boot of a saloon: a fixed rear window, a lid that lifts behind it
const saloon = ({ add, onTail, screen, grow, lean, paint, black, gloss, metal, trim, glass, red, amber, lens, plate, ZR }) => {
  const W1 = soft([[-1.43, 1.285], [-0.715, 1.285], [-0.715, 1.855], [-1.12, 1.855]], 0.05), frame = poly([[-1.70, 1.19], [-1.24, 1.90], [-1.16, 1.965], [0.13, 1.985], [0.235, 1.94], [0.70, 1.19], [0.600, 1.19], [0.195, 1.905], [-0.632, 1.905], [-0.632, 1.19]], [[...W1].reverse()]);
  for (const s of [-1, 1]) {
    add(side(frame, 0.085, 0.018, 3), paint, s * 0.835, 0, 0, 0, 0, s * 0.045); add(side(poly([[-1.64, 1.18], [-1.20, 1.92], [-1.14, 1.93], [-1.14, 1.18]]), 0.02, 0.002, 1), glass, s * 0.8355, 0, 0, 0, 0, s * 0.045); add(side(poly(grow(W1, 0.012), [grow(W1, -0.016).reverse()]), 0.02, 0.004, 1), metal, s * 0.872, 0, 0, 0, 0, s * 0.045);
    add(rbox(0.022, 0.64, 0.07, 0.006), gloss, s * (lean(1.57) + 0.001), 1.57, -0.655, 0, 0, s * 0.045); add(rbox(0.008, 0.20, 0.010, 0.002), black, s * 0.898, 1.09, -1.19); add(rbox(0.008, 0.16, 0.010, 0.002), black, s * 0.904, 0.965, -1.115, -0.9); add(rbox(0.026, 0.026, 0.15, 0.010), metal, s * 0.898, 1.092, -1.06); add(rbox(0.02, 0.02, 3.9, 0.006), metal, s * 0.900, 0.80, 0.02);
    add(rbox(0.10, 0.05, 0.62, 0.02), paint, s * 0.79, 1.205, ZR + 0.32); add(rbox(0.44, 0.19, 0.05, 0.02), gloss, s * 0.62, 1.00, ZR - 0.012); add(rbox(0.13, 0.15, 0.03, 0.012), amber, s * 0.765, 1.00, ZR - 0.034); add(rbox(0.13, 0.15, 0.03, 0.012), red, s * 0.62, 1.00, ZR - 0.034); add(rbox(0.12, 0.15, 0.03, 0.012), lens, s * 0.48, 1.00, ZR - 0.034);
  }
  add(screen(1.53, 0.87, 0.095, 0.05).rotateY(Math.PI), paint, 0, 1.565, -1.465, 0.56); add(screen(1.37, 0.70, 0.03, 0.04).rotateY(Math.PI), black, 0, 1.560, -1.478, 0.56); add(rbox(1.34, 0.66, 0.012, 0.003), glass, 0, 1.565, -1.462, 0.56);
  add(rbox(1.60, 0.06, 0.10, 0.02), paint, 0, 1.195, -1.68); onTail(rbox(1.49, 0.05, 0.60, 0.02), paint, 0, 1.212, ZR + 0.31); onTail(rbox(1.49, 0.13, 0.05, 0.02), paint, 0, 1.15, ZR + 0.004); onTail(rbox(0.80, 0.26, 0.045, 0.02), paint, 0, 1.00, ZR - 0.002); onTail(new THREE.PlaneGeometry(0.50, 0.11), plate, 0, 0.985, ZR - 0.028, 0, Math.PI); onTail(rbox(0.56, 0.02, 0.03, 0.008), metal, 0, 1.065, ZR - 0.03);
  add(rbox(1.60, 0.13, 0.05, 0.02), paint, 0, 0.83, ZR + 0.0); add(rbox(1.76, 0.15, 0.13, 0.04), metal, 0, 0.66, ZR - 0.05); add(rbox(1.70, 0.05, 0.14, 0.02), black, 0, 0.66, ZR - 0.062);
};
const saloonBoot = ({ add, trunk }) => { const m = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, emissive: c, emissiveIntensity: 0.28 }), a = m(0x4a4038), b = m(0x3a332d), t = (g, q, x, y, z) => add(g, q, x, y, z, 0, 0, 0, trunk); t(rbox(0.70, 0.014, 0.62, 0.005), a, 0, 0.80, -1.99); for (const s of [-1, 1]) { t(rbox(0.44, 0.014, 0.62, 0.005), b, s * 0.57, 1.09, -1.99); t(rbox(0.012, 0.28, 0.62, 0.004), a, s * 0.348, 0.94, -1.99); } t(rbox(1.56, 0.38, 0.014, 0.005), b, 0, 1.0, -1.69); };
// the nose. lamps: box | four (round ones) | duo (two round ones a side, upright grille) | slim; bars: number, tall: upright bars; bump: metal | trim | paint
const nose = o => ({ add, zc, paint, black, gloss, metal, trim, lens, lamp, amber, plate, ZF }) => {
  const M = { metal, trim, paint, black }, gw = o.gw || 0.8, gh = o.gh || 0.2, gy = o.gy || 0.97; add(rbox(1.735, 0.36, 0.09, 0.04), paint, 0, 0.93, ZF - 0.02);
  if (o.rim) add(rbox(gw + 0.06, gh + 0.06, 0.06, 0.025), metal, 0, gy, ZF + 0.008); add(rbox(gw, gh, 0.06, 0.02), gloss, 0, gy, ZF + 0.016);
  for (let i = 0; i < o.bars; i++) { const k = (i + 0.5) / o.bars - 0.5; o.tall ? add(rbox(0.022, gh * 0.9, 0.03, 0.006), M[o.bar || 'metal'], k * gw, gy, ZF + 0.040) : add(rbox(gw * 0.96, 0.020, 0.03, 0.006), M[o.bar || 'metal'], 0, gy + k * gh, ZF + 0.040); }
  for (const s of [-1, 1]) {
    if (o.lamps === 'box' || o.lamps === 'slim') { const h = o.lamps === 'box' ? 0.20 : 0.13, w = o.lamps === 'box' ? 0.27 : 0.33, x = 0.60; add(rbox(w + 0.05, h + 0.045, 0.06, 0.02), o.rim ? metal : gloss, s * x, gy, ZF + 0.006); add(rbox(w, h, 0.03, 0.018), lens, s * x, gy, ZF + 0.034); add(zc(h * 0.36, 0.012, 20), lamp, s * (x - 0.03), gy, ZF + 0.048); add(rbox(0.11, h, 0.06, 0.016), amber, s * 0.80, gy, ZF + 0.002, 0, s * 0.25); }
    else if (o.lamps === 'round') { const x = o.lx || 0.60, r = 0.118; add(zc(r + 0.022, 0.07, 28), M[o.ring || 'metal'], s * x, gy, ZF + 0.030); add(zc(r, 0.03, 28), lens, s * x, gy, ZF + 0.058); add(zc(r * 0.5, 0.012, 18), lamp, s * x, gy, ZF + 0.076); if (!o.top) add(zc(0.040, 0.05, 16), amber, s * 0.805, gy - 0.02, ZF + 0.022); else { add(rbox(0.13, 0.055, 0.20, 0.02), black, s * 0.70, 1.185, ZF - 0.17); add(rbox(0.11, 0.045, 0.03, 0.012), amber, s * 0.70, 1.187, ZF - 0.07); } }
    else { const big = o.lamps === 'duo' ? 0.118 : 0.088; for (const [x, r, y] of [[o.lamps === 'duo' ? 0.68 : 0.70, big, gy], [o.lamps === 'duo' ? 0.445 : 0.50, o.lamps === 'duo' ? 0.092 : 0.088, gy - (o.lamps === 'duo' ? 0.012 : 0)]]) { add(zc(r + 0.020, 0.07, 26), o.lamps === 'duo' ? paint : metal, s * x, y, ZF + 0.012); add(zc(r, 0.03, 26), lens, s * x, y, ZF + 0.040); add(zc(r * 0.5, 0.012, 18), lamp, s * x, y, ZF + 0.056); } if (o.lamps === 'four') add(rbox(0.11, 0.07, 0.03, 0.012), amber, s * 0.70, 0.80, ZF + 0.03); }
    if (o.fog) { add(zc(0.070, 0.03, 20), gloss, s * 0.64, 0.64, ZF + 0.112); add(zc(0.056, 0.02, 20), lens, s * 0.64, 0.64, ZF + 0.126); }
  }
  add(rbox(1.80, o.bh || 0.24, 0.17, 0.05), M[o.bump], 0, 0.66, ZF + 0.03); add(rbox(0.90, 0.07, 0.03, 0.02), black, 0, 0.60, ZF + 0.112); add(new THREE.PlaneGeometry(0.50, 0.11), plate, 0, 0.725, ZF + 0.119);
  if (o.line) for (const y of [-1, 1]) add(rbox(gw + 0.02, 0.014, 0.03, 0.004), plain(0x9a1710), 0, gy + y * gh / 2, ZF + 0.040);
  if (o.scoop) { add(rbox(0.52, 0.07, 0.30, 0.03), paint, 0, 1.262, 1.30, 0.05); add(rbox(0.44, 0.040, 0.02, 0.008), black, 0, 1.262, 1.456); } if (o.star) { add(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 6), metal, 0, 1.19, ZF - 0.02); add(new THREE.TorusGeometry(0.028, 0.005, 6, 16), metal, 0, 1.245, ZF - 0.02); }
  if (o.flank) for (const s of [-1, 1]) add(rbox(0.022, 0.07, 3.9, 0.008), M[o.flank], s * 0.902, 0.80, 0.02);
};
const back = (ZR, LEAN) => ({ ZR, LEAN, HZ: ZR + 0.03 + 0.77 * Math.tan(LEAN), top0: ZR + 0.02 + 0.77 * Math.tan(LEAN) });
const steps = (add, paint, black) => { for (const s of [-1, 1]) { add(rbox(0.16, 0.035, 1.50, 0.014), black, s * 0.95, 0.43, -0.02); } };
const plain = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 });
const hinges = (add, paint, black) => { steps(add, paint, black); for (const s of [-1, 1]) for (const z of [0.74, -0.60]) for (const y of [0.86, 1.10]) add(rbox(0.03, 0.055, 0.075, 0.01), black, s * 0.905, y, z); };
const MORE = {
  // the small one: three doors, hardly longer than its wheels
  dovsan: l => build({ look: l, lip: 'square', bend: { fa: -0.06, ra: -0.15, h: 1.08, r: 0.30, tb: -0.045, wd: 0.91, hs: -0.03 }, ZF: 2.00, ...back(-1.99, 0.04), paint: 0xc7962c, trim: 0x1f2124, clad: 0.66, spokes: 5, blackFrame: true, plate: '99 – JM – 660', face: nose({ lamps: 'round', lx: 0.56, ring: 'black', gw: 1.42, gh: 0.27, bars: 0, bump: 'trim', bh: 0.28, fog: 1 }), back: hatch({ tail: 'low', solo: 1, clad: 1, more: (add, paint, black) => { for (let k = 0; k < 5; k++) add(rbox(0.075, 0.19, 0.03, 0.02), paint, (k - 2) * 0.125, 0.97, 2.046); } }) }),
  // a box with lamps: flat glass, hinges outside, indicators on the wings
  general: l => build({ look: l, wk: 1.06, drop: 0.02, lip: 'square', flare: 1, bend: { fa: 0, ra: 0.12, h: 1.13, r: 0.42, tb: -0.045, wd: 0.98, hs: -0.05 }, ZF: 2.12, ...back(-2.22, 0.02), paint: 0x33373b, trim: 0x24272b, clad: 0, spokes: 5, chrome: true, plate: '10 – GN – 463', face: nose({ lamps: 'round', lx: 0.63, ring: 'paint', top: 1, gw: 0.90, gh: 0.22, bars: 3, rim: 1, bump: 'metal', bh: 0.22, fog: 1, flank: 'black' }), back: hatch({ tail: 'flat', bump: 'metal', bh: 0.20, more: hinges }) }),
  // the shepherd: long, upright, a white roof with windows along its edge
  coban: l => build({ look: l, wk: 1.08, drop: 0.05, lip: 'wide', flare: 1, bend: { fa: -0.04, ra: 0.34, h: 1.15, r: 0.30, tb: -0.03, wd: 0.97, hs: -0.03 }, ZF: 2.10, ...back(-2.34, 0.02), paint: 0x4b9490, trim: 0x1f2124, clad: 0, spokes: 0, plate: '55 – CB – 110', face: nose({ lamps: 'round', lx: 0.60, ring: 'black', gw: 0.80, gh: 0.28, gy: 0.955, bars: 5, bar: 'black', bump: 'black', bh: 0.17 }), back: hatch({ dots: 1, bump: 'black', bh: 0.13, more: (add, paint, black) => { hinges(add, paint, black); add(rbox(0.86, 0.035, 0.95, 0.03), paint, 0, 1.246, 1.34, 0.028); for (const s of [-1, 1]) { for (const z of [-1.62, -0.98]) add(rbox(0.16, 0.012, 0.46, 0.006), black, s * 0.70, 1.996, z, 0, 0, -s * 0.42); add(rbox(0.014, 0.10, 0.16, 0.006), black, s * 0.902, 1.02, 0.93); } } }) }),
  // a hot little hatch: three doors, thick rear pillar, a red line round the grille
  qirgi: l => build({ look: l, sq: 0.87, wk: 0.88, AR: 0.485, drop: -0.03, lip: 'wide', flare: 1, bend: { fa: -0.03, ra: -0.13, h: 0.92, r: -0.06, tb: 0.06, wd: 0.96, nt: 0.05, tt: 0.03, hs: 0.05 }, ZF: 2.05, ...back(-2.00, 0.34), paint: 0x7c1f22, trim: 0x17181a, clad: 0, spokes: 7, blackFrame: true, plate: '77 – QR – 016', face: nose({ lamps: 'round', lx: 0.62, ring: 'black', gw: 1.56, gh: 0.25, bars: 4, bar: 'black', line: 1, bump: 'trim', bh: 0.28, fog: 1, flank: 'black' }), back: hatch({ solo: 1, pillar: 0.20, tail: 'wide' }) }),
  // heavy off-roaders: tall, upright
  patrul: l => build({ look: l, wk: 1.07, drop: 0.03, lip: 'wide', bend: { fa: 0.10, ra: 0.16, h: 1.06, r: 0.20, tb: -0.02, wd: 1.03, hs: -0.02 }, ZF: 2.16, ...back(-2.24, 0.06), paint: 0xd8d5ca, trim: 0x4e5256, clad: 0.66, spokes: 6, chrome: true, plate: '99 – PT – 061', face: nose({ lamps: 'box', gw: 0.78, gh: 0.22, bars: 7, tall: 1, rim: 1, bump: 'metal', fog: 1 }), back: hatch({ tail: 'low', bump: 'metal', rails: 1, clad: 1, more: steps }) }),
  seksen: l => build({ look: l, wk: 1.02, lip: 'square', bend: { fa: 0.05, ra: 0.20, h: 0.95, r: -0.08, tb: 0.06, wd: 1.03, nt: 0.05, tt: 0.04, hs: 0.02 }, ZF: 2.18, ...back(-2.26, 0.15), paint: 0x9a8a68, trim: 0x6d665a, clad: 0.74, spokes: 5, chrome: true, trimMirror: true, plate: '10 – LC – 080', face: nose({ lamps: 'box', gw: 0.84, gh: 0.20, bars: 3, rim: 1, bump: 'trim', bh: 0.28, fog: 1 }), back: hatch({ tail: 'flat', chrome: 1, rails: 1, clad: 1, more: steps }) }),
  pasa: l => build({ look: l, bend: { ra: -0.06, h: 1.10, r: 0.05, tb: 0.03, nt: 0.07, hs: 0.055 }, dy: 0.06, ZF: 2.10, ...back(-2.18, 0.10), paint: 0x1f3350, trim: 0xa39d90, clad: 0.80, spokes: 6, blackFrame: true, plate: '50 – PJ – 412', face: nose({ lamps: 'box', gw: 0.78, gh: 0.18, bars: 4, bar: 'black', bump: 'trim', bh: 0.30, fog: 1, scoop: 1 }), back: hatch({ kick: 0.05, clad: 1, more: (add, paint, black) => { steps(add, paint, black); add(side(poly([[-2.04, 1.99], [-2.00, 2.065], [-0.62, 2.075], [-0.38, 2.0]]), 1.48, 0.03, 3), paint); } }) }),
  // long estates, lower than the rest
  dordgoz: l => build({ look: l, sq: 0.84, wk: 0.89, AR: 0.49, drop: -0.03, lip: 'none', bend: { fa: 0.20, ra: 0.18, h: 0.86, r: -0.24, tb: 0.12, nt: 0.13, tt: 0.08, hs: 0.10 }, ZF: 2.20, ...back(-2.30, 0.30), paint: 0xa9adb0, trim: 0x24272b, clad: 0, spokes: 7, chrome: true, plate: '10 – WE – 210', face: nose({ lamps: 'duo', gw: 0.50, gh: 0.22, bars: 5, rim: 1, bump: 'paint', fog: 1, star: 1, flank: 'black' }), back: hatch({ tail: 'wide', bump: 'paint', chrome: 1, rails: 1 }) }),
  colluk: l => build({ look: l, sq: 0.91, wk: 0.96, lip: 'wide', bend: { fa: 0.06, ra: 0.12, h: 0.84, r: -0.20, tb: 0.09, nt: 0.10, tt: 0.05, hs: 0.065 }, ZF: 2.17, ...back(-2.28, 0.34), paint: 0x56613a, trim: 0x8c8266, clad: 0.72, spokes: 5, blackFrame: true, plate: '77 – OB – 250', face: nose({ lamps: 'slim', gw: 0.66, gh: 0.13, bars: 2, rim: 0, bump: 'trim', bh: 0.28, fog: 1, scoop: 1 }), back: hatch({ tail: 'tower', kick: 0.07, rails: 1, clad: 1 }) }),
  // small town cars
  yeddi: l => build({ look: l, sq: 0.85, wk: 0.86, AR: 0.475, drop: -0.02, lip: 'none', bend: { fa: 0.02, ra: -0.04, h: 0.92, r: -0.02, tb: 0.05, wd: 0.95, hs: 0 }, HY: 1.212, ZF: 2.13, ZR: -2.30, HZ: -1.70, LEAN: 0, top0: -1.17, paint: 0xb79f78, trim: 0x24272b, clad: 0, spokes: 0, chrome: true, hide: ['spareW', 'spareB', 'spare2', 'wing', 'ladder'], plate: '90 – YD – 007', face: nose({ lamps: 'four', gw: 0.66, gh: 0.25, gy: 0.975, bars: 15, tall: 1, rim: 1, bump: 'metal', bh: 0.15 }), back: saloon, inside: saloonBoot, lift: (c, e) => { c.tail.rotation.x = e * 1.15; } }),
  ceyirtke: l => build({ look: l, sq: 0.86, wk: 0.88, AR: 0.485, drop: -0.03, bend: { fa: -0.05, ra: -0.10, h: 0.87, r: -0.26, tb: 0.08, wd: 0.95, nt: 0.12, tt: 0.04, hs: 0.14 }, ZF: 2.07, ...back(-2.03, 0.46), paint: 0x8fa03a, trim: 0x1c1e20, clad: 0, spokes: 5, blackFrame: true, plate: '05 – HB – 515', face: nose({ lamps: 'four', gw: 0.74, gh: 0.13, bars: 2, bar: 'black', bump: 'trim', bh: 0.28, fog: 1, flank: 'black' }), back: hatch({ tail: 'tower', kick: 0.11, bump: 'trim' }) }),
};

// A long green estate car: five doors, low nose, silver plastic below, rails on the roof
const wagon = look => build({
  look, ZF: 2.15, ZR: -2.20, HZ: -2.02, LEAN: 0.20, top0: -2.03, paint: 0x2f4a3a, trim: 0x77766c, clad: 0.70, sq: 0.95, wk: 0.96, bend: { h: 0.90, r: -0.14, tb: 0.05, nt: 0.09, tt: 0.05, hs: 0.05, ra: 0.06, fa: 0.02 }, spokes: 6, blackFrame: true, trimMirror: false, plate: '77 – UN – 318',
  face({ add, zc, paint, black, gloss, metal, trim, lens, lamp, amber, plate, ZF }) {
    add(rbox(1.735, 0.36, 0.09, 0.04), paint, 0, 0.93, ZF - 0.02); add(rbox(0.86, 0.15, 0.06, 0.03), gloss, 0, 0.985, ZF + 0.012); for (let k = 0; k < 3; k++) add(rbox(0.80, 0.012, 0.03, 0.005), metal, 0, 0.945 + k * 0.040, ZF + 0.038); add(zc(0.036, 0.02, 16), metal, 0, 0.985, ZF + 0.05);
    for (const s of [-1, 1]) { add(rbox(0.36, 0.165, 0.07, 0.035), gloss, s * 0.635, 0.985, ZF + 0.004, 0, s * 0.10); add(rbox(0.31, 0.125, 0.03, 0.025), lens, s * 0.630, 0.985, ZF + 0.036, 0, s * 0.10); add(zc(0.048, 0.012, 18), lamp, s * 0.575, 0.985, ZF + 0.050); add(zc(0.040, 0.012, 18), lamp, s * 0.690, 0.985, ZF + 0.040); add(rbox(0.07, 0.125, 0.05, 0.015), amber, s * 0.835, 0.985, ZF - 0.01, 0, s * 0.35); }
    add(rbox(1.80, 0.28, 0.17, 0.06), trim, 0, 0.66, ZF + 0.03); add(rbox(0.95, 0.09, 0.03, 0.02), black, 0, 0.62, ZF + 0.112); for (const s of [-1, 1]) { add(zc(0.075, 0.03, 20), gloss, s * 0.66, 0.64, ZF + 0.110); add(zc(0.060, 0.02, 20), lens, s * 0.66, 0.64, ZF + 0.124); } add(new THREE.PlaneGeometry(0.50, 0.11), plate, 0, 0.735, ZF + 0.119);
  },
  back: hatch({ rails: 1, clad: 1 }),
});

// A blue pickup with a canvas over the bed: the gate drops, the flap rolls up
const pickup = look => build({
  look, lip: 'wide', bend: { fa: 0.04, h: 0.97, r: 0.02, nt: 0.03 }, ZF: 2.12, ZR: -2.34, HZ: -2.24, LEAN: 0.06, top0: -1.02, paint: 0x3d6384, trim: 0x8b8a84, clad: 0, spokes: 0, chrome: true, dy: 0.05, hide: ['spareW', 'spareB', 'spare2', 'wing'], plate: '10 – PK – 507',
  face({ add, zc, paint, black, gloss, metal, lens, lamp, amber, plate, ZF }) {
    add(rbox(1.735, 0.50, 0.09, 0.03), paint, 0, 0.86, ZF - 0.02); add(rbox(1.66, 0.25, 0.05, 0.025), metal, 0, 0.955, ZF + 0.010); add(rbox(0.84, 0.205, 0.05, 0.015), gloss, 0, 0.955, ZF + 0.022); for (let k = 0; k < 4; k++) add(rbox(0.82, 0.016, 0.03, 0.005), metal, 0, 0.885 + k * 0.047, ZF + 0.044); add(rbox(0.05, 0.20, 0.03, 0.01), metal, 0, 0.955, ZF + 0.046);
    for (const s of [-1, 1]) { add(rbox(0.31, 0.205, 0.05, 0.02), gloss, s * 0.595, 0.955, ZF + 0.020); add(rbox(0.275, 0.165, 0.03, 0.02), lens, s * 0.595, 0.955, ZF + 0.042); add(rbox(0.16, 0.10, 0.012, 0.01), lamp, s * 0.595, 0.955, ZF + 0.058); add(rbox(0.075, 0.205, 0.05, 0.015), amber, s * 0.795, 0.955, ZF + 0.018); add(rbox(0.20, 0.055, 0.03, 0.012), amber, s * 0.66, 0.76, ZF + 0.030); }
    add(rbox(1.84, 0.17, 0.13, 0.035), metal, 0, 0.60, ZF + 0.07); add(rbox(1.80, 0.035, 0.03, 0.01), black, 0, 0.60, ZF + 0.136); for (const s of [-1, 1]) { add(rbox(0.07, 0.19, 0.06, 0.02), black, s * 0.42, 0.605, ZF + 0.125); add(rbox(0.05, 0.08, 0.16, 0.01), black, s * 0.42, 0.56, ZF - 0.04); } add(new THREE.PlaneGeometry(0.50, 0.11), plate, 0, 0.60, ZF + 0.153);
  },
  back(c) {
    const { body, add, onTail, tube, lean, paint, black, gloss, metal, glass, red, amber, lens, plate, ZR, xc } = c, cloth = carMat({ color: 0x77704f, roughness: 0.95 }, 'tent', { dirt: 0.2 }), frame = poly([[-1.00, 1.19], [-1.00, 1.965], [0.13, 1.985], [0.235, 1.94], [0.70, 1.19], [0.600, 1.19], [0.195, 1.905], [-0.632, 1.905], [-0.632, 1.19]]);
    for (const s of [-1, 1]) {
      add(side(frame, 0.085, 0.018, 3), paint, s * 0.835, 0, 0, 0, 0, s * 0.045); add(rbox(0.012, 0.36, 0.16, 0.02), black, s * (lean(1.60) + 0.002), 1.60, -0.815, 0, 0, s * 0.045); for (let k = 0; k < 5; k++) add(rbox(0.016, 0.018, 0.13, 0.005), gloss, s * (lean(1.48 + k * 0.06) + 0.007), 1.48 + k * 0.06, -0.815, 0, 0, s * 0.045);
      // the bed is a box of its own behind the cab; hooks and a cord hold the canvas
      add(rbox(0.02, 0.60, 0.022, 0.004), black, s * 0.900, 0.90, -1.035); add(rbox(0.07, 0.05, 1.28, 0.02), paint, s * 0.835, 1.205, -1.69); add(rbox(0.016, 0.045, 1.20, 0.008), paint, s * 0.902, 0.86, -1.69);
      add(rbox(0.05, 0.74, 1.27, 0.02), cloth, s * 0.800, 1.595, -1.675, 0, 0, s * 0.055); for (const z of [-1.07, -1.47, -1.87, -2.28]) add(rbox(0.05, 0.74, 0.035, 0.014), cloth, s * 0.812, 1.595, z, 0, 0, s * 0.055); for (let k = 0; k < 8; k++) add(rbox(0.02, 0.035, 0.03, 0.006), metal, s * 0.868, 1.235, -1.10 - k * 0.165); tube(Array.from({ length: 17 }, (_, k) => [s * 0.864, k % 2 ? 1.235 : 1.285, -1.06 - k * 0.0765]), 0.006, gloss, 64);
      add(rbox(0.155, 0.34, 0.05, 0.02), gloss, s * 0.790, 0.985, ZR - 0.012); add(rbox(0.125, 0.13, 0.03, 0.010), red, s * 0.790, 1.075, ZR - 0.032); add(rbox(0.125, 0.07, 0.03, 0.010), amber, s * 0.790, 0.965, ZR - 0.032); add(rbox(0.125, 0.06, 0.03, 0.010), lens, s * 0.790, 0.890, ZR - 0.032); add(rbox(0.19, 0.60, 0.05, 0.02), paint, s * 0.775, 0.91, ZR + 0.014);
    }
    add(side(poly(soft([[-2.32, 1.94], [-2.31, 2.00], [-1.67, 2.03], [-1.06, 2.00], [-1.05, 1.94]], 0.05)), 1.56, 0.06, 3), cloth); for (const z of [-1.47, -1.87]) add(rbox(1.50, 0.02, 0.04, 0.008), cloth, 0, 2.035, z); add(rbox(1.50, 0.70, 0.03, 0.01), paint, 0, 1.56, -1.01); add(rbox(1.10, 0.36, 0.02, 0.01), glass, 0, 1.62, -1.03); add(rbox(1.68, 0.05, 0.05, 0.015), black, 0, 1.19, -1.05);
    onTail(rbox(1.50, 0.74, 0.03, 0.012), cloth, 0, 1.585, ZR + 0.045, 0.03); for (const x of [-0.5, 0.5]) { onTail(rbox(0.045, 0.72, 0.012, 0.004), black, x, 1.585, ZR + 0.025, 0.03); onTail(rbox(0.06, 0.05, 0.02, 0.006), metal, x, 1.30, ZR + 0.010); } onTail(rbox(0.62, 0.26, 0.012, 0.01), glass, 0, 1.66, ZR + 0.026, 0.03);
    // the gate hangs on its lower edge
    const g = c.gate = new THREE.Group(); g.position.set(0, 0.81, ZR); body.add(g); const on = (q, m, x, y, z, rx = 0, ry = 0) => add(q, m, x, y - 0.81, z - ZR, rx, ry, 0, g); on(rbox(1.33, 0.42, 0.05, 0.018), paint, 0, 1.015, ZR - 0.004); on(rbox(1.10, 0.24, 0.02, 0.02), paint, 0, 1.015, ZR - 0.030); on(rbox(0.22, 0.05, 0.03, 0.012), black, 0, 1.165, ZR - 0.034); on(rbox(0.16, 0.022, 0.03, 0.008), metal, 0, 1.165, ZR - 0.046);
    add(rbox(1.70, 0.13, 0.14, 0.03), metal, 0, 0.60, ZR - 0.05); add(rbox(1.20, 0.014, 0.12, 0.004), black, 0, 0.67, ZR - 0.05); add(new THREE.PlaneGeometry(0.50, 0.11), plate, 0, 0.60, ZR - 0.1225, 0, Math.PI); add(rbox(1.50, 0.12, 0.05, 0.02), paint, 0, 0.735, ZR + 0.014); void xc;
  },
  inside({ add, trunk, paint }, plain) { // a bare bed: planks, painted walls, a lamp on a wire
    const cloth = (c, e = 0.10) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, emissive: c, emissiveIntensity: e }), wood = cloth(0x8a6440), dark = cloth(0x5e432b), tin = cloth(0x4a6b86), tent = cloth(0x8c8460, 0.14), t = (g, m, x, y, z) => add(g, m, x, y, z, 0, 0, 0, trunk); void paint;
    for (let k = 0; k < 5; k++) t(rbox(0.132, 0.016, 1.22, 0.005), k % 2 ? wood : dark, -0.272 + k * 0.136, 0.80, -1.72); for (const s of [-1, 1]) { t(rbox(0.46, 0.014, 1.22, 0.005), tin, s * 0.578, 1.09, -1.72); t(rbox(0.012, 0.28, 1.22, 0.004), tin, s * 0.342, 0.94, -1.72); t(rbox(0.010, 0.74, 1.22, 0.004), tent, s * 0.768, 1.55, -1.70); } t(rbox(1.50, 1.10, 0.014, 0.005), tin, 0, 1.36, -1.10); t(rbox(1.50, 0.012, 1.22, 0.004), tent, 0, 1.935, -1.70);
    t(rbox(0.10, 0.06, 0.10, 0.03), plain(0xfff0d0, 0xffdf9e, 1.6), 0, 1.89, -1.55);
  },
  lift(c, e) { c.tail.rotation.x = e * 1.9; c.gate.rotation.x = -e * 1.56; },
});

// makes a car with paint of its own; l: the look it is drawn with
export function makeCar(id) {
  const look = id === 'niva' ? LOOK : newLook(); paintFor(look); const m = id === 'niva' ? buildNiva() : id === 'vaqon' ? wagon(look) : id === 'pikap' ? pickup(look) : MORE[id] ? MORE[id](look) : buildCar(); paintFor(LOOK);
  m.id = id; m.look = look; return m;
}
// stands still somewhere: p: { x, y, z, yaw }
export function place(m, p, tilt = 0) { m.root.position.set(p.x, p.y, p.z); m.root.rotation.set(0, p.yaw, tilt, 'YXZ'); m.root.updateMatrixWorld(true); m.look.uCarInv.value.copy(m.root.matrixWorld).invert(); m.look.uOpen.value = m.look.uWin.value = m.look.uIn.value = 0; }

