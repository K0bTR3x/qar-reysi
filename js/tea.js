// Tea with Lalə: we sit down in one armchair, she brings two glasses from the stove, hands us one and sits down opposite.
// Places are in the frame of the room (room.js), y from the floor. The talk itself is CAY in words.js.
import * as THREE from 'three';
import * as T from './track.js';
import { ROOMS, toWorld, indoors } from './room.js';

// two places for it: the clinic and her home; dx, dz: how far the armchairs of her home are from those of the clinic
export const SEAT = 0.39;
const chairs = (x, z) => ({ me: { x, z, ry: Math.PI - 0.2 }, her: { x, z: z - 2.1, ry: 0.2 } });
const MOUTH = [[0.0, 0.2], [-0.01, 0.17]]; // how far the lips are from the head bone, up and ahead: us, her
const FEET = 0.58, FRONT = 0.86, V = (x, y, z) => new THREE.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = q => { q = T.clamp(q); return q * q * (3 - 2 * q); };
const ahead = (c, d) => [c.x + Math.sin(c.ry) * d, c.z + Math.cos(c.ry) * d];
// way: she goes round the counter, stops at the stove for the tea (the second point), then comes to us
const KIT = {
  baytar: { C: chairs(-4.65, 0.8), way: [[-1.8, -1.6], [-3.72, -1.95], [-3.62, -0.72]], stove: [-4.95, -2.95], mine: l => [...(l[0] > -1.7 && l[1] < -0.2 ? [[-1.95, Math.min(l[1], -1.2)]] : []), ...(l[1] > 0.7 || l[0] > -2.6 ? [[-3.35, 0.05]] : [])] },
  laleev: { C: chairs(-0.9, 0.55), way: [[-2.05, -1.72], [-2.3, -1.6], [-1.95, -0.7]], stove: [-3.3, -2.05], mine: l => [...(l[0] > 0 ? [[0.5, 1.75], [-2.0, 1.6]] : []), ...(l[1] > 0.1 || l[0] > -0.6 ? [[-2.05, 0.1]] : [])] },
};
for (const k in KIT) KIT[k].way.push(ahead(KIT[k].C.her, FRONT));

function glass(scene) { // armudu: narrow in the waist, on a small saucer
  const g = new THREE.Group(), m = (c, r = 0.35) => indoors(new THREE.MeshStandardMaterial({ color: c, roughness: r })), L = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 12);
  const tea = new THREE.Mesh(L([[0, 0.004], [0.022, 0.004], [0.028, 0.018], [0.027, 0.032], [0.0205, 0.05], [0.023, 0.066], [0.026, 0.075], [0, 0.075]]), m(0x9a3a10)), rim = new THREE.Mesh(L([[0.0262, 0.074], [0.031, 0.094], [0.029, 0.094], [0.0245, 0.075]]), m(0xe9eef0)); rim.material.side = THREE.DoubleSide; rim.material.userData.c = rim.material.color.clone();
  g.add(tea, rim); g.traverse(q => { q.castShadow = q.receiveShadow = true; }); g.visible = false; g.rim = rim; scene.add(g); return g;
}

export function makeTea(scene) {
  const cups = [glass(scene), glass(scene)], P = [V(), V(), V(), V()], Q = V(), M = V();
  let s = null, K = KIT.baytar;
  const at = (r, x, y, z, v = V()) => { const [a, b] = toWorld(r, x, z); return v.set(a, r.y + r.floor + y, b); };
  // a point in the frame of a body standing at x, y, z and turned by yaw
  const of = (b, x, y, z, v) => { const c = Math.cos(b.yaw), n = Math.sin(b.yaw); return v.set(b.x + c * x + n * z, b.y + y, b.z - n * x + c * z); };
  // sipping: goes to the mouth and back, now and then
  function sip(b, dt, may) { b.st -= dt; if (b.st < 0 && b.sip < 0) { if (may) b.sip = 0; else b.st = 0.6; } if (b.sip >= 0 && (b.sip += dt) > 2.9) { b.sip = -1; b.st = b.gap * (0.75 + Math.random() * 0.6); } b.k = b.sip < 0 ? 0 : ease(b.sip / 0.9) * (1 - ease((b.sip - 1.9) / 0.95)); }
  // the glass in the right hand, the left one lies on the thigh
  function pose(b, rig, i, w, dt) {
    const cup = cups[i], h = rig.headAt(Q); of(b, -0.16, SEAT + 0.38, -0.17, P[0]); of(b, -0.01, 0, MOUTH[i][1], M).sub(V(b.x, b.y, b.z)).add(h); M.y += MOUTH[i][0]; P[0].lerp(M, b.k); P[0].y += Math.sin(b.k * Math.PI) * 0.02;
    if (b.got < 1) P[0].lerp(b.give, ease(b.reach)); of(b, 0.14, SEAT + 0.14, -0.24, P[1]);
    rig.hold(b.got > 0 || b.reach > 0 ? Math.max(b.got, b.reach) : 0, null, of(b, -0.055 - 0.035 * b.k, 0.03 - 0.05 * b.k, -0.075 + 0.02 * b.k, P[2]).sub(V(b.x, b.y, b.z)).add(P[0]), 1); rig.hold(w * 0.95, P[1], null);
    if (b.got > 0) { cup.position.copy(P[0]).y -= 0.0; cup.rotation.set(0, b.yaw, 0); cup.rotateX(-0.75 * ease((b.k - 0.55) / 0.45)); }
  }
  const body = (c, r) => { const [fx, fz] = ahead(c, FEET), [x, z] = toWorld(r, fx, fz); const yaw = wrap(c.ry + r.ry); return { x, z, y: r.y + r.floor, yaw, X: x, Z: z, A: yaw, w: 0, k: 0, sip: -1, st: 3, gap: 8, got: 0, reach: 0, give: V() }; };
  const T0 = {
    get on() { return !!s; }, get s() { return s; }, get cups() { return cups; }, can: p => !!p && p.id === 'baytar' && p.here && p.rig?.group && !p.job && !p.tea && !p.ride && p.room?.id in KIT,
    // near our armchair?
    near(f) { const r = f.room, k = r && KIT[r.id]; if (!k) return false; const [x, z] = toWorld(r, ...ahead(k.C.me, 0.45)); return Math.hypot(f.x - x, f.z - z) < 1.15; },
    start(p, foot, eye, look, blue) {
      K = KIT[p.room.id]; const r = p.room, me = body(K.C.me, r), her = body(K.C.her, r), c = Math.cos(r.ry), n = Math.sin(r.ry), l = [c * (foot.x - r.x) - n * (foot.z - r.z), n * (foot.x - r.x) + c * (foot.z - r.z)];
      const way = [...K.mine(l), ahead(K.C.me, FRONT)];
      s = { p, r, me, her, foot, way: way.map(q => toWorld(r, ...q)), i: 0, t: 0, late: 0, eye: eye.clone(), look: look.clone(), m: 0, wide: true, ph: 'come', hw: K.way.map(q => toWorld(r, ...q)), hi: 0, ht: 0, hx: p.x, hz: p.z, ha: p.yaw + p.body, hold: 0, speaking: false };
      her.st = 5; her.gap = 11; cups[0].rim.material.color.setHex(blue ? 0x3f86c8 : 0xe9eef0); p.act = ''; p.met = true; p.tea = dt => herTick(dt);
    },
    get ready() { return s?.ph === 'sit'; },
    hurry() { if (s && s.ph === 'come') s.fast = true; },
    // puts everything back; we stand up in front of the armchair
    stop() {
      if (!s) return; const { p, foot, r } = s, [x, z] = toWorld(r, ...ahead(K.C.me, FRONT + 0.05)); for (const q of cups) q.visible = false; p.tea = null; p.body = p.look = 0; p.act = ''; p.rig.play('idle', 0); p.rig.group.position.set(p.x, p.y, p.z); p.rig.group.rotation.y = p.yaw;
      foot.enter(x, z, wrap(K.C.me.ry + r.ry)); foot.look = 0; s = null;
    },
    // our own body, called instead of walking
    foot(dt, car) {
      const f = s.foot, b = s.me, g = f.group; s.t += dt; s.late += dt; if (s.fast) { s.i = s.way.length; f.x = b.X; f.z = b.Z; f.yaw = b.A; b.w = 1; }
      if (s.i < s.way.length) {
        const [x, z] = s.way[s.i], last = s.i === s.way.length - 1, dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz); if (d < (last ? 0.12 : 0.35) || s.late > 5) { if (s.late > 5) { f.x = x; f.z = z; } s.i++; s.late = 0; if (last) { s.from = [f.x, f.z]; } } else { const q = last ? T.clamp(d * 2.2, 0.35, 1) : 1; f.step(dt, dx / d * q, dz / d * q, false, null); } return;
      }
      const e = wrap(b.A - f.yaw); f.speed = 0; f.yaw += T.clamp(e, -4.2 * dt, 4.2 * dt); const turning = Math.abs(e) > 0.25; if (!turning) b.w = Math.min(1, b.w + dt / 1.15); const w = ease(b.w), a = s.from || [b.X, b.Z]; f.x = a[0] + (b.X - a[0]) * w; f.z = a[1] + (b.Z - a[1]) * w;
      f.rig.play(turning ? 'walk' : 'idle', 0.25); f.rig.step(dt, turning ? 0.8 : 0); g.position.set(f.x, f.y, f.z); g.rotation.y = f.yaw; const y = { x: f.x, y: f.y, z: f.z, yaw: f.yaw };
      if (f.rig.sit) { f.rig.sit(w, SEAT, FEET); const h = s.p.rig.headAt(Q); f.look = (f.look || 0) + (T.clamp(wrap(Math.atan2(h.x - f.x, h.z - f.z) - f.yaw), -0.9, 0.9) * (1 - b.k * 0.7) - (f.look || 0)) * (1 - Math.exp(-dt * 4)); f.rig.turn(f.look, 0.4, b.k * -0.1); sip(b, dt, b.got >= 1); Object.assign(b, y); pose(b, f.rig, 0, w, dt); }
    },
    // the talk has begun or a glass is filled again
    fill() { s.me.st = 1.2; s.her.st = 3; },
    tick(dt, warm) { if (warm) { for (const q of cups) { q.visible = true; q.position.set(0, -50, 0); q.traverse(o => { o.frustumCulled = false; }); } return; } if (!s) { cups[0].visible = cups[1].visible = false; return; } s.m += ((s.wide ? 0 : 1) - s.m) * (1 - Math.exp(-dt * 1.5)); },
    // where the camera stands: a wide view of both, or over our shoulder at her
    view(eye, look, tall) {
      const r = s.r, q = ease(s.m), g = ease(s.t / 1.3); const { me, her } = K.C; at(r, me.x + 3.1 + tall * 1.7, 1.62 + tall * 0.3, me.z - 0.25 - tall * 0.5, eye).lerp(at(r, me.x + 0.62, 1.42, me.z + 0.42, M), q); at(r, me.x + 0.05, 0.62 - tall * 0.5, me.z - 1.15 + tall * 0.2, look).lerp(at(r, her.x + 0.1, 0.84, her.z + 0.1, Q), q);
      if (g < 1) { eye.lerpVectors(s.eye, eye, g); look.lerpVectors(s.look, look, g); } return 50 - 10 * q + tall * (22 + 16 * (1 - q));
    },
  };
  function herTick(dt) {
    const p = s.p, r = p.rig, g = r.group, b = s.her, me = s.me; g.visible = true; p.t += dt; s.ht += dt; let v = 0, clip = 'idle', e = 0;
    if (s.fast && s.ph === 'come') { s.hi = 9; [s.hx, s.hz] = [b.X, b.Z]; s.ha = b.A; b.w = 1; b.got = me.got = 1; me.reach = 0; s.hold = 0; s.ph = 'sit'; }
    if (s.ph === 'come' && s.hi < s.hw.length) { // 1: at the stove with her back to us, filling the glasses
      const [x, z] = s.hw[s.hi], d = Math.hypot(x - s.hx, z - s.hz), st = toWorld(s.r, ...K.stove);
      if (d > 0.04) { e = wrap(Math.atan2(x - s.hx, z - s.hz) - s.ha); if (Math.abs(e) < 0.8) { v = Math.min(1.2, d * 3 + 0.3); const m = Math.min(d, v * dt); s.hx += (x - s.hx) / d * m; s.hz += (z - s.hz) / d * m; } s.ht = 0; }
      else if (s.hi === 1 && s.ht < 2.1) { e = wrap(Math.atan2(st[0] - s.hx, st[1] - s.hz) - s.ha); if (s.ht > 0.7) s.hold = Math.min(1, s.hold + dt * 2.2); } else if (s.hi === 3) { e = wrap(b.A - s.ha); if (Math.abs(e) < 0.04 && me.w >= 1) { s.hi = 4; s.ht = 0; } } else { s.hi++; s.ht = 0; }
    } else if (s.ph === 'come') { // gives us ours, then sits down
      const q = s.ht; me.reach = ease(q / 0.7) * (me.got < 1 ? 1 : 0); if (q > 1.0) { me.got = Math.min(1, me.got + dt / 0.55); if (me.got >= 1) me.reach = 0; } if (q > 1.5) { b.w = Math.min(1, b.w + dt / 1.2); b.got = 1; } if (b.w >= 1) s.ph = 'sit';
    }
    s.ha += T.clamp(e, -3.8 * dt, 3.8 * dt); const w = ease(b.w), here = s.hi >= 4, turning = Math.abs(e) > 0.2; if (here && s.hi < 9 && !s.hf) s.hf = [s.hx, s.hz]; const F = s.hf || [b.X, b.Z], x = here ? F[0] + (b.X - F[0]) * w : s.hx, z = here ? F[1] + (b.Z - F[1]) * w : s.hz;
    if (v || turning) clip = 'walk'; else if (p.act) { if (p.t < Math.min(3, r.length(p.act) - 0.4)) clip = p.act; else p.act = ''; } r.play(clip, 0.35); r.step(dt, Math.max(v, turning ? 0.7 : 0)); g.position.set(x, p.y, z); g.rotation.y = s.ha; const y = { x, y: p.y, z, yaw: s.ha };
    if (w > 0) r.sit(w, SEAT, FEET); const h = s.foot.rig.headAt ? s.foot.rig.headAt(Q) : Q.set(s.foot.x, 0, s.foot.z), look = v ? 0 : T.clamp(wrap(Math.atan2(h.x - x, h.z - z) - s.ha), -0.9, 0.9); p.look += (look * (s.wide && s.ph === 'sit' ? 0.4 : 1) - p.look) * (1 - Math.exp(-dt * 3.5)); p.nod += ((s.speaking ? Math.sin(p.t * 5.1) * 0.022 + Math.sin(p.t * 2.3) * 0.03 : 0) - p.nod) * (1 - Math.exp(-dt * 4)); r.turn(p.look, 0.4, p.nod);
    sip(b, dt, s.ph === 'sit' && !s.speaking && !p.act); Object.assign(b, y);
    // on the way a glass in each hand: left for us, right for herself
    const c = s.hold * (1 - w); me.give.copy(of(b, 0.11, 0.98, 0.52, M)); of(b, 0.13, 1.05, 0.34, P[3]); if (s.hi >= 4) P[3].lerp(me.give, ease(s.ht / 0.7) * (1 - ease((s.ht - 1.6) / 0.5))); const mine = V().copy(P[3]);
    if (c > 0.01 && me.got < 1) { cups[0].position.copy(mine); cups[0].rotation.set(0, s.ha, 0); }
    if (b.got < 1) { const o = of(b, -0.13, 1.05, 0.34, V()); r.hold(s.hold, of(b, 0.055, 0.03, -0.075, V()).sub(V(b.x, b.y, b.z)).add(mine), of(b, -0.055, 0.03, -0.075, V()).sub(V(b.x, b.y, b.z)).add(o), 1); cups[1].position.copy(o); cups[1].rotation.set(0, s.ha, 0); b.hand = o; }
    else { if (b.w < 1 && b.hand) { b.give.copy(b.hand); } pose(b, r, 1, w, dt); if (b.w < 1 && b.hand) { of(b, -0.13, 1.05, 0.34, M); cups[1].position.lerp(M, 1 - w); r.hold(1 - w, null, of(b, -0.055, 0.03, -0.075, V()).sub(V(b.x, b.y, b.z)).add(cups[1].position), 1); } }
    cups[0].visible = cups[1].visible = s.hold > 0.55 || s.ph === 'sit';
  }
  return T0;
}
