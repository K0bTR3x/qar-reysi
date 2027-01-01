// Getting into the car and out of it: the door swings, one foot goes in, the hips follow, the other foot, the door shuts.
// Getting out has keys of its own: we turn on the seat and step out facing away from the car. The left side is written down, the right one is its mirror.
import * as THREE from 'three';
import { SIZE, LOOK } from './car.js';

const V = () => new THREE.Vector3(), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// the value of a list of [second, a, b, ...] at t, soft at every key
const at = (K, t) => { let i = 0; while (i < K.length - 1 && t > K[i + 1][0]) i++; const p = K[i], q = K[i + 1]; if (!q || t <= p[0]) return p.slice(1); const w = ease(p[0], q[0], t); return p.slice(1).map((v, k) => v + (q[k + 1] - v) * w); };
export const SPOT = [1.34, -0.75], LONG = 2.7, AWAY = 2.8; // where we stand at the handle, metres to the side and ahead; seconds
// metres in the frame of the car. in: 0 measured from the ground, 1 from the car body
const HIP = [[0, 1.34, -0.75, 0], [0.42, 1.34, -0.75, 0], [0.80, 1.24, -0.50, 0], [1.18, 1.03, -0.22, 0], [1.46, 0.84, -0.20, 0.15], [2.02, 0.342, -0.42, 1]];
const YAW = [[0, -0.92], [0.42, -0.92], [1.18, -0.42], [1.6, -0.30], [2.05, -0.05], [2.3, 0]];
const OUTER = [[0, 1.40, 0, -0.67, 0], [0.44, 1.40, 0, -0.67, 0], [0.61, 1.33, 0.10, -0.48, 0], [0.78, 1.22, 0, -0.30, 0], [1.70, 1.22, 0, -0.30, 0], [1.96, 0.86, 0.66, 0.00, 1], [2.24, 0.44, 0.52, 0.10, 1]];
const INNER = [[0, 1.28, 0, -0.83, 0], [0.76, 1.28, 0, -0.83, 0], [0.93, 1.14, 0.10, -0.48, 0], [1.10, 1.00, 0, -0.14, 0], [1.22, 1.00, 0, -0.14, 0], [1.46, 0.72, 0.68, 0.06, 1], [1.72, 0.25, 0.52, 0.12, 1]];
const LEAN = [[0, 0, 0], [0.3, 0.12, 0], [0.7, 0.04, 0], [1.2, 0.12, 0.02], [1.62, 0.46, 0.20], [2.05, 0.10, -0.02], [2.22, 0.04, -0.20], [2.5, -0.08, 0]]; // forward, and in under the roof
const DOOR = t => 1.12 * (t < 1.6 ? ease(0.36, 1.06, t) : 1 - cl((t - 2.12) / 0.38) ** 1.7);

// the way out: the near foot, the turn on the seat, up with the face to the open, a step aside, and the door is pushed shut
const OUT = {
  hip: [[0, 0.342, -0.42, 1], [0.60, 0.342, -0.42, 1], [1.00, 0.62, -0.34, 0.8], [1.42, 1.04, -0.20, 0], [1.72, 1.14, -0.30, 0], [2.25, SPOT[0], SPOT[1], 0]],
  yaw: [[0, 0], [0.42, 0.12], [0.98, 1.0], [1.42, 1.25], [1.72, 1.05], [2.20, 0.15], [2.6, 0]],
  outer: [[0, 0.44, 0.52, 0.10, 1], [0.46, 0.44, 0.52, 0.10, 1], [0.72, 0.84, 0.66, -0.04, 1], [0.98, 1.16, 0, -0.32, 0], [1.60, 1.16, 0, -0.32, 0], [1.78, 1.32, 0.10, -0.56, 0], [1.95, 1.44, 0, -0.76, 0]],
  inner: [[0, 0.25, 0.52, 0.12, 1], [0.92, 0.25, 0.52, 0.12, 1], [1.18, 0.74, 0.68, 0.04, 1], [1.42, 1.12, 0, -0.06, 0], [1.90, 1.12, 0, -0.06, 0], [2.08, 1.20, 0.10, -0.40, 0], [2.26, 1.24, 0, -0.74, 0]],
  lean: [[0, -0.08, 0], [0.5, 0, 0], [1.0, 0.46, 0], [1.45, 0.08, 0], [2.1, 0.08, 0], [2.6, 0, 0]],
  door: t => 1.12 * ease(0.20, 0.72, t) * (1 - cl((t - 2.02) / 0.54) ** 1.6),
};
const IN = { hip: HIP, yaw: YAW, outer: OUTER, inner: INNER, lean: LEAN, door: DOOR };

// o: model, cabin, beside(l, f), ground(x, z), sound(k)
export function makeSeat(o) {
  const { cabin } = o, open = { 1: 0, [-1]: 0 }, busy = new Set(), A = V(), B = V(), hip = V(), feet = [V(), V()], hand = [V(), V()]; let see = 0;
  const inCar = (v, l, y, f) => v.set(l / SIZE, y / SIZE, f / SIZE).applyMatrix4(o.model.body.matrixWorld);
  const point = (v, l, y, f, k) => { const [x, z] = o.beside(l, f); v.set(x, o.ground(x, z) + y, z); return k > 0 ? v.lerp(inCar(B, l, y, f), k) : v; };
  function pose(a, dt) {
    const { rig, side } = a, t = a.t, G = a.root, Q = a.dir > 0 ? IN : OUT, off = a.dir > 0 ? 1 - ease(0, 0.4, t) : 0, w = a.dir > 0 ? 1 - off : 1 - ease(2.35, AWAY, t), [hl, hf, hk] = at(Q.hip, t), yaw = at(Q.yaw, t)[0], [lean0, roll] = at(Q.lean, t), low = o.model.low || 0, duck = a.dir > 0 ? ease(0.9, 1.5, t) * (1 - ease(1.9, 2.3, t)) : ease(0.4, 0.9, t) * (1 - ease(1.2, 1.7, t)), lean = lean0 + duck * low * 2.2, out = side > 0 ? 0 : 1; rig.play('idle', 0.25); rig.step(dt, 0); rig.turn(0, 0, 0);
    const [x, z] = o.beside(side * hl + a.dl * off, hf + a.df * off), g0 = o.ground(x, z), H = rig.hipY(); hip.set(x, g0 + H * (1 - (a.dir > 0 ? 0.035 * ease(0.4, 0.8, t) : 0.06 * (1 - ease(1.1, 1.6, t)) + 0.012 * (1 - ease(1.9, 2.3, t)))), z); if (hk > 0) hip.lerp(inCar(B, side * hl, 0.855 - low * 1.1, hf), hk); hip.y -= duck * low * 0.75 * (1 - hk);
    a.x = x; a.z = z; a.y = hip.y - H; a.yaw = o.yaw() + side * yaw + a.dy * off; G.position.set(x, a.y, z); G.rotation.set(0, a.yaw, 0);
    for (const [K, i] of [[Q.outer, out], [Q.inner, 1 - out]]) { const [l, y, f, k] = at(K, t); point(feet[i], side * l, y, f, k); }
    rig.stance(w, hip, feet, lean, -side * roll);
    const D = o.model.doors[side], W = [0, 0], knob = (i, inside) => hand[i].set(side * (inside ? 0.75 : 0.93) - D.position.x, 1.07, (inside ? -0.34 : -0.47) - D.position.z).applyMatrix4(D.matrixWorld);
    if (a.dir > 0) { const h1 = ease(0.05, 0.34, t) * (1 - ease(0.72, 0.98, t)), h2 = ease(1.98, 2.16, t) * (1 - ease(2.46, 2.62, t)); // the handle outside, then the one inside
    W[out] = Math.max(h1, h2); knob(out, h2 > h1); if (a.wheel) { W[1 - out] = ease(1.34, 1.62, t); inCar(hand[1 - out], side * 0.25, 1.0, 0); } }
    else { W[out] = ease(0.04, 0.20, t) * (1 - ease(0.60, 0.86, t)); knob(out, true); if (t < 1.4) { W[1 - out] = a.wheel ? 1 - ease(0.30, 0.62, t) : 0; inCar(hand[1 - out], side * 0.25, 1.0, 0); } else { W[1 - out] = ease(1.92, 2.12, t) * (1 - ease(2.54, 2.74, t)); knob(1 - out, false); } }
    if (W[0] > 0) rig.hold(W[0], hand[0], null); if (W[1] > 0) rig.hold(W[1], null, hand[1]);
  }
  return {
    get on() { return see > 0; }, open,
    // root: the group that carries the body through the world. dir 1 gets in, -1 gets out; from: where the body stands now [l, f, yaw against the car]
    start(rig, side, dir, { wheel = true, from = null, root = rig.group } = {}) {
      const a = { rig, root, side, dir, wheel, t: 0, end: dir > 0 ? LONG : AWAY, rate: 1.2, dl: 0, df: 0, dy: 0, done: false }; if (from) { a.dl = from[0] - side * SPOT[0]; a.df = from[1] - SPOT[1]; const e = from[2] - side * YAW[0][1]; a.dy = Math.atan2(Math.sin(e), Math.cos(e)); }
      a.step = dt => {
        const was = a.t; a.t = cl(a.t + dt * a.rate, 0, a.end); const pass = q => was < q && a.t >= q; if (pass(dir > 0 ? 0.36 : 0.20)) o.sound('open'); if (pass(dir > 0 ? 2.46 : 2.54)) o.sound('shut'); for (const q of dir > 0 ? [0.78, 1.10] : [0.98, 1.42, 1.95, 2.26]) if (pass(q)) o.sound('step');
        open[side] = (dir > 0 ? IN : OUT).door(a.t); const k = -side * open[side]; o.model.doors[side].rotation.y = cabin.doors[side].rotation.y = k; o.model.root.updateMatrixWorld(true); pose(a, dt); if (a.t >= a.end) { a.done = true; open[side] = 0; busy.delete(a); } return a.done;
      };
      a.stop = () => { open[side] = 0; busy.delete(a); a.done = true; }; busy.add(a); return a;
    },
    tick(dt) {
      let want = 0; for (const a of busy) if (a.dir > 0 ? a.t > 0.12 && a.t < 2.52 : a.t < 2.58) want = 1; see = cl(see + (want ? dt / 0.18 : -dt / 0.16)); if (!busy.size && !see) see = 0; LOOK.uOpen.value = see;
      for (const s of [1, -1]) { o.model.doors[s].rotation.y = cabin.doors[s].rotation.y = -s * open[s]; }
    },
    reset() { for (const a of [...busy]) a.stop(); see = 0; this.tick(0); },
  };
}
