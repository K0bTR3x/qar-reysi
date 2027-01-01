// A meal at «Ocaq»: we sit at the table by the window, eat, watch the street, and get up when we like.
// Places are in the frame of the room (room.js), y from the floor. The chair opposite (GUEST) is free, or Lalə sits there: once, on the day of the lunch (NAHAR in words.js).
import * as THREE from 'three';
import * as T from './track.js';
import { ROOMS, toWorld, floorAt, indoors } from './room.js';

export const TABLE = { x: -4.6, z: 2.5, top: 0.775 }, ME = { x: -5.42, z: 2.5, ry: Math.PI / 2 }, GUEST = { x: -3.78, z: 2.5, ry: -Math.PI / 2 };
export const HOME = { x: -2.0, z: 1.0 }; // grandmother's table, the same chairs
const SEAT = 0.42, FEET = 0.5, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = q => { q = T.clamp(q); return q * q * (3 - 2 * q); };

function dishes(scene) {
  const m = (c, r = 0.5) => indoors(new THREE.MeshStandardMaterial({ color: c, roughness: r })), all = {}, white = m(0xeee8da, 0.35), broth = m(0xc98a3a, 0.25), lentil = m(0xc9772e, 0.4), dough = m(0xf0dfb8, 0.6), green = m(0x5a8a45, 0.8), crust = m(0xb5793c, 0.85), tea = m(0x9a3a10, 0.3), steel = m(0xb9c1c5, 0.35);
  const L = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 14), add = (g, geo, mat, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
  const bowl = (g, soup) => { add(g, L([[0, 0], [0.12, 0.004], [0.135, 0.014], [0.12, 0.012]]), white); add(g, L([[0, 0.012], [0.05, 0.014], [0.095, 0.045], [0.108, 0.075], [0.1, 0.076], [0.09, 0.06]]), white); add(g, new THREE.CylinderGeometry(0.092, 0.088, 0.006, 14), soup, 0, 0.06, 0); };
  const bread = g => { for (let i = 0; i < 3; i++) { const q = add(g, new THREE.BoxGeometry(0.1, 0.03, 0.075), crust, 0.2, 0.018 + i * 0.022, -0.22 + i * 0.012); q.rotation.y = i * 0.35; } };
  const D = all.dusbere = new THREE.Group(); bowl(D, broth); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.022 + (i % 3) * 0.024, q = add(D, new THREE.IcosahedronGeometry(0.016, 0), dough, Math.cos(a) * r, 0.066, Math.sin(a) * r); q.rotation.set(a, i, 0); q.scale.y = 0.7; } for (let i = 0; i < 6; i++) add(D, new THREE.BoxGeometry(0.009, 0.003, 0.007), green, Math.cos(i * 1.9) * 0.05, 0.072, Math.sin(i * 1.9) * 0.05); bread(D);
  const S = all.sorba = new THREE.Group(); bowl(S, lentil); for (let i = 0; i < 7; i++) add(S, new THREE.BoxGeometry(0.01, 0.003, 0.008), green, Math.cos(i * 1.7) * 0.04, 0.065, Math.sin(i * 1.7) * 0.04); bread(S);
  const C = all.cay = new THREE.Group(); add(C, L([[0, 0], [0.05, 0.003], [0.058, 0.012], [0.05, 0.009]]), white); add(C, L([[0, 0], [0.03, 0.002], [0.034, 0.01], [0, 0.01]]), white, 0.02, 0.0, -0.2); for (let i = 0; i < 4; i++) add(C, new THREE.BoxGeometry(0.014, 0.014, 0.014), white, 0.02 + (i % 2) * 0.017 - 0.008, 0.018, -0.2 + (i >> 1) * 0.018);
  const cup = new THREE.Group(); add(cup, L([[0, 0.004], [0.022, 0.004], [0.028, 0.018], [0.027, 0.032], [0.0205, 0.05], [0.023, 0.066], [0.026, 0.075], [0, 0.075]]), tea); add(cup, L([[0.0255, 0.074], [0.03, 0.092], [0.031, 0.094], [0.0262, 0.074]]), white);
  const spoon = new THREE.Group(); { const q = add(spoon, new THREE.SphereGeometry(0.017, 8, 5), steel, 0, 0, 0.055); q.scale.set(1, 0.35, 1.35); add(spoon, new THREE.BoxGeometry(0.007, 0.004, 0.11), steel, 0, 0.004, -0.02); }
  // kətə: a flat round loaf, golden on top, cut like a cake; filling of butter, flour and sugar
  const gold = m(0xd99a45, 0.6), brown = m(0xa8642a, 0.7), fill = m(0xf0d9a0, 0.8), R0 = 0.135;
  const wedge = (g, i, n, y = 0.02, q = R0) => { const a = i / n * Math.PI * 2 + 0.03, w = Math.PI * 2 / n - 0.06; add(g, new THREE.CylinderGeometry(q * 0.93, q, 0.012, 6, 1, false, a, w), gold, 0, y + 0.024, 0); add(g, new THREE.CylinderGeometry(q, q * 0.97, 0.018, 6, 1, false, a, w), fill, 0, y + 0.009, 0); for (const k of [0.45, 0.72]) { const c = add(g, new THREE.BoxGeometry(q * k * 0.62, 0.004, 0.008), brown, Math.sin(a + w / 2) * q * k, y + 0.031, Math.cos(a + w / 2) * q * k); c.rotation.y = a + w / 2; } };
  const tray = new THREE.Group(); add(tray, L([[0, 0], [0.15, 0.002], [0.17, 0.014], [0.155, 0.012], [0, 0.01]]), white); for (let i = 0; i < 6; i++) if (i !== 1) wedge(tray, i, 6);
  const K = all.kete = new THREE.Group(); add(K, L([[0, 0], [0.085, 0.003], [0.1, 0.012], [0.085, 0.009]]), white); { const p = new THREE.Group(); wedge(p, 0, 6, 0, 0.12); p.position.set(-0.03, 0.01, -0.06); K.add(p); } { const q = new THREE.Group(); add(q, L([[0, 0.004], [0.022, 0.004], [0.028, 0.018], [0.027, 0.032], [0.0205, 0.05], [0.023, 0.066], [0.026, 0.075], [0, 0.075]]), tea); add(q, L([[0, 0], [0.045, 0.003], [0.05, 0.009], [0.042, 0.006]]), white); q.position.set(0.17, 0, 0.1); K.add(q); }
  const slice = new THREE.Group(); { const p = new THREE.Group(); wedge(p, 0, 7, 0, 0.1); p.position.set(-0.03, -0.01, -0.05); slice.add(p); }
  for (const g of [...Object.values(all), cup, spoon, slice, tray]) { g.visible = false; scene.add(g); } return { all, cup, spoon, slice, tray };
}

export function makeMeal(scene) {
  const { all, cup, spoon, slice, tray } = dishes(scene), bowl2 = all.dusbere.clone(), spoon2 = spoon.clone(), plate2 = all.kete.clone(), slice2 = slice.clone(), oven = tray.clone(), ROOM = ROOMS.find(q => q.id === 'nene'); scene.add(bowl2, spoon2, plate2, slice2, oven);
  { const [x, z] = toWorld(ROOM, 2.65, -1.4); oven.position.set(x, ROOM.y + ROOM.floor + 0.81, z); oven.rotation.y = ROOM.ry + 0.4; }
  const P = V(), Q = V(), M = V(), N = V(), parts = [...Object.values(all), cup, spoon, bowl2, spoon2, slice, tray, plate2, slice2]; let s = null, C = TABLE, me = ME, gu = GUEST, sp = spoon, sp2 = spoon2;
  // how she comes: from the street through the door to her chair
  const WAY = [[0, 5.4], [0, 2.7], [-2.3, 1.45], [-3.5, 1.6]];
  const at = (r, x, y, z, v) => { const [a, b] = toWorld(r, x, z); return v.set(a, r.y + r.floor + y, b); };
  const of = (b, x, y, z, v) => { const c = Math.cos(b.yaw), n = Math.sin(b.yaw); return v.set(b.x + c * x + n * z, b.y + y, b.z - n * x + c * z); };
  const body = (c, r, u) => { const [x, z] = toWorld(r, c.x + Math.sin(c.ry) * FEET, c.z + Math.cos(c.ry) * FEET); return { x, z, y: r.y + r.floor, yaw: c.ry + r.ry, u, k: 0 }; };
  const lay = (g, q, c) => { at(s.r, C.x + q, TABLE.top, C.z, g.position); g.rotation.y = s.r.ry + c.ry; g.visible = true; };
  const headTo = (b, rig) => { const h = rig.headAt(Q); return T.clamp(wrap(Math.atan2(h.x - b.x, h.z - b.z) - b.yaw), -0.9, 0.9); };
  // one spoon after another; nobody lifts it while speaking
  function bite(b, rig, sp, dt, busy, look) {
    const L = 3.6; if (!(busy && b.u < 0.5)) b.u = (b.u + dt) % L; const u = b.u, k = b.k = ease((u - 0.5) / 0.8) * (1 - ease((u - 1.75) / 0.8)); rig.turn(look * (1 - k * 0.8), 0.4, 0.1 - 0.05 * k + (busy ? Math.sin(s.t * 5.1) * 0.022 : 0));
    const h = rig.headAt(Q); of(b, -0.01, 0, 0.17, M).sub(V(b.x, b.y, b.z)).add(h); M.y -= 0.02; of(b, -0.02 + (busy ? 0 : (1 - k) * Math.sin(s.t * 4) * 0.012), TABLE.top + 0.085, 0.13, P).lerp(M, k); P.y += Math.sin(k * Math.PI) * 0.03;
    sp.position.copy(P); sp.rotation.set(0, b.yaw + 0.5, 0); of(b, -0.05, 0.03, -0.12, N).sub(V(b.x, b.y, b.z)).add(P); rig.hold(1, null, N, 1); rig.hold(0.95, of(b, 0.2, TABLE.top + 0.06, 0.02, M), null);
  }
  const seated = (b, rig, dt, g = rig.group) => { rig.step(dt, 0); g.position.set(b.x, b.y, b.z); g.rotation.set(0, b.yaw, 0); rig.sit(1, SEAT, FEET); };
  // she: on the way in, then opposite us
  function guest(dt) {
    const p = s.p, r = p.rig, g = r.group; g.visible = true; p.t += dt;
    if (!s.g) { // until the plates are there
      const w = s.w; if (w.i < WAY.length) { const [x, z] = toWorld(s.r, ...WAY[w.i]), dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz), e = wrap(Math.atan2(dx, dz) - w.a), last = w.i === WAY.length - 1; w.a += T.clamp(e, -3.6 * dt, 3.6 * dt); const want = Math.abs(e) < 0.9 ? last ? Math.min(1.3, d * 2.5 + 0.3) : 1.3 : 0; w.v += (want - w.v) * (1 - Math.exp(-dt * 7)); const m = Math.min(d, w.v * dt); if (d > 1e-3) { w.x += dx / d * m; w.z += dz / d * m; } if (d < (last ? 0.08 : 0.3)) w.i++; }
      else { const e = wrap(Math.atan2(s.b.x - w.x, s.b.z - w.z) - w.a); w.a += T.clamp(e, -3 * dt, 3 * dt); w.v = Math.abs(e) > 0.2 ? 0.5 : 0; s.here = true; }
      r.play(w.v > 0.12 ? 'walk' : 'idle', 0.25); r.step(dt, w.v); r.turn(0, 0.4); const y = floorAt(w.x, w.z) ?? s.r.y + s.r.floor; w.y += (y - w.y) * (1 - Math.exp(-dt * 14)); g.position.set(w.x, w.y, w.z); g.rotation.set(0, w.a, 0); s.r.force = w.i < 2; return;
    }
    const b = s.g; if (p.act && p.t > Math.min(3, r.length(p.act) - 0.4)) p.act = ''; r.play(p.act || 'idle', 0.35); seated(b, r, dt);
    const a = headTo(b, s.foot.rig); p.look += ((s.speaking || b.k < 0.2 && b.u < 2.9 ? a : a * 0.3) - p.look) * (1 - Math.exp(-dt * 3)); bite(b, r, sp2, dt, s.speaking || !!p.act, p.look);
  }
  return {
    get on() { return !!s?.sat; }, get s() { return s; },
    near(f) { if (f.room?.id !== 'restoran') return false; const [x, z] = toWorld(f.room, TABLE.x, TABLE.z); return Math.hypot(f.x - x, f.z - z) < 1.75; },
    // the view goes dark first, we sit when it is black. p: who comes to eat with us
    start(foot, kind, p = null) { const home = kind === 'kete'; C = home ? HOME : TABLE; me = { ...ME, x: C.x + ME.x - TABLE.x, z: C.z }; gu = { ...GUEST, x: C.x + GUEST.x - TABLE.x, z: C.z }; sp = home ? slice : spoon; sp2 = home ? slice2 : spoon2; s = { foot, kind, p, r: home ? ROOM : ROOMS.find(q => q.id === 'restoran'), t: 0, k: 0, out: 0, sat: false, ph: '', pt: 0, m: 0 }; },
    sit() {
      const { r, foot, kind, p } = s; s.sat = true; s.t = 0; s.b = body(me, r, 1.6); foot.x = s.b.x; foot.z = s.b.z; foot.yaw = s.b.yaw; foot.speed = 0; foot.look = 0;
      if (!p) { lay(all[kind], -0.2, me); (kind === 'cay' ? cup : spoon).visible = true; return; }
      if (kind === 'kete') { p.c.off = true; p.act = ''; p.job = null; p.tea = guest; this.serve(); at(r, C.x + 0.02, TABLE.top, C.z - 0.24, tray.position); tray.rotation.y = r.ry + 0.3; tray.visible = true; return; } // she is at home, nobody has to come in
      const [x, z] = toWorld(r, 0, 6.6); s.ph = 'come'; s.pt = 0; s.w = { x, z, y: floorAt(x, z) ?? T.surface(x, z), a: r.ry + Math.PI, v: 1, i: 0 }; p.c.off = true; p.act = ''; p.job = null; p.look = 0; p.tea = guest;
    },
    // both plates are on the table and she sits
    serve() { s.ph = 'eat'; s.pt = 0; s.r.force = false; s.g = body(gu, s.r, 0); if (s.kind === 'kete') { lay(all.kete, -0.27, me); lay(plate2, 0.27, gu); } else { lay(all.dusbere, -0.2, me); lay(bowl2, 0.2, gu); } sp.visible = sp2.visible = true; s.p.rig.play('idle', 0); s.p.look = 0; },
    next(ph) { s.ph = ph; s.pt = 0; },
    hurry() { if (s?.ph === 'come' && s.pt > 0.8) { s.here = true; s.pt = 99; } },
    leave() { if (s?.sat && s.t > 0.8 && !s.out) s.out = 0.01; return !!s?.out; },
    stop() { const { r, foot, p } = s, [x, z] = toWorld(r, C.x + 0.1, C.z - 1.05); for (const g of parts) g.visible = false; r.force = false; if (p) { p.tea = null; p.act = ''; p.rig.play('idle', 0); } s = null; foot.enter(x, z, r.ry + Math.PI * 0.8); foot.look = 0; },
    foot(dt) {
      const f = s.foot, b = s.b, tea = s.kind === 'cay'; s.t += dt; f.rig.play('idle', 0);
      if (s.p) { // in company: first we wait and watch the door, then eat and look at her
        seated(b, f.rig, dt, f.group); const a = s.ph === 'come' ? T.clamp(wrap(Math.atan2(s.w.x - b.x, s.w.z - b.z) - b.yaw), -0.9, 0.9) : headTo(b, s.p.rig); f.look = (f.look || 0) + (a - (f.look || 0)) * (1 - Math.exp(-dt * 3));
        if (s.ph !== 'eat') { f.rig.turn(f.look, 0.4, 0); f.rig.hold(0.95, of(b, 0.16, TABLE.top + 0.06, 0.0, M), of(b, -0.14, TABLE.top + 0.06, 0.02, N)); } else bite(b, f.rig, sp, dt, false, f.look); s.k = b.k; return;
      }
      const side = Math.sin(s.t * 0.21) > 0.35 ? 0.7 : 0; f.look = (f.look || 0) + (side * (1 - s.k) - (f.look || 0)) * (1 - Math.exp(-dt * 2.2)); seated(b, f.rig, dt, f.group); // now and then a look out of the window
      if (!tea) { bite(b, f.rig, spoon, dt, false, f.look); s.k = b.k; return; }
      const u = (s.t + 2.9) % 6.5, k = s.k = ease(u / 0.9) * (1 - ease((u - 1.9) / 1)); f.rig.turn(f.look, 0.4, -0.1 * k);
      const h = f.rig.headAt(Q); of(b, -0.01, 0, 0.17, M).sub(V(b.x, b.y, b.z)).add(h); of(b, -0.12, TABLE.top + 0.012, 0.12, P).lerp(M, k); P.y += Math.sin(k * Math.PI) * 0.03; // the glass stands on the table between the sips, the hand rests beside it
      cup.position.copy(P); cup.rotation.set(0, b.yaw, 0); cup.rotateX(-0.75 * ease((k - 0.55) / 0.45)); of(b, -0.055 - 0.035 * k, 0.03 - 0.05 * k, -0.075 + 0.02 * k, N).sub(V(b.x, b.y, b.z)).add(P);
      f.rig.hold(0.75 + 0.25 * ease((k - 0.02) / 0.1), null, N, 1); f.rig.hold(0.95, of(b, 0.2, TABLE.top + 0.06, 0.02, M), null);
    },
    baked: false, // the kətə waits at the mouth of grandmother's oven
    tick(dt, warm) { oven.visible = this.baked; if (warm) for (const g of parts) { g.visible = true; g.position.set(0, -50, 0); g.traverse(o => { o.frustumCulled = false; }); } else if (!s) for (const g of parts) g.visible = false; if (!s) return; s.pt += dt; s.m += ((s.close ? 1 : 0) - s.m) * (1 - Math.exp(-dt * 1.4)); if (!s.sat) s.t += dt; else if (s.out) s.out += dt; },
    // alone: over the table to the window. In company: the door, then both of them at the window, then over our shoulder at her
    view(eye, look, tall) {
      if (!s.p) { const a = Math.sin(s.t * 0.12) * 0.12; at(s.r, -3.05 + a, 1.5, 0.35 - tall * 0.6, eye); at(s.r, -4.72, 0.95, 2.6, look); return 38 + tall * 22; }
      const set = (x, y, z, v) => at(s.r, x + C.x - TABLE.x, y, z + C.z - TABLE.z, v);
      if (s.ph !== 'eat') { set(-5.75, 1.5, 1.55, eye); set(-2.2, 1.0, 2.55, look); return 50 + tall * 20; }
      const q = ease(s.m), a = Math.sin(s.t * 0.1) * 0.1; set(-4.6 + a, 1.42, -0.1 - tall, eye).lerp(set(-5.72, 1.36, 1.92, M), q); set(-4.6, 0.93, 2.5, look).lerp(set(-3.86, 0.98, 2.46, Q), q); return 46 - 8 * q + tall * 20;
    },
  };
}
