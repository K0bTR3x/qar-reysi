// The player on foot: the body from hero.js (blender/person.py's until it has loaded), walking, collisions and footprints in the snow.
// Faces +z, origin on the ground between the feet.
import * as THREE from 'three';
import * as T from './track.js';
import { PERSON } from './personmesh.js';
import { makeRig } from './rig.js';
import { loadHero } from './hero.js';
import { near } from './world.js';
import { FOOT } from './town.js';
import { solids, walled, floorAt, roomAt, toWorld } from './room.js';

const R0 = 0.32, CARW = 0.98, CARL = 2.32, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const Z = new THREE.Vector3(0, 0, 1), IN = new THREE.Quaternion().setFromAxisAngle(Z, -0.15), OUT = new THREE.Quaternion().setFromAxisAngle(Z, 0.15); // arms closer to the coat
export const WALKV = 1.55, RUNV = 4.2;
// how far a point lies inside a turned box: local x, local z and the way out
function outOf(p, x, z, ry, hw, hl, r) {
  const c = Math.cos(ry), s = Math.sin(ry), dx = p.x - x, dz = p.z - z, lx = c * dx - s * dz, lz = s * dx + c * dz, ox = hw + r - Math.abs(lx), oz = hl + r - Math.abs(lz); if (ox <= 0 || oz <= 0) return false;
  let mx = 0, mz = 0; if (ox < oz) mx = ox * (lx < 0 ? -1 : 1); else mz = oz * (lz < 0 ? -1 : 1); p.x += c * mx + s * mz; p.z += -s * mx + c * mz; return true;
}
// moves p out of trees, rocks, posts, houses and the car; true if something stood in the way
export function push(p, r, car) {
  let hit = false; for (let k = 0; k < 2; k++) {
    near(p.x, p.z, o => { if (o.car) return; const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), q = o.r + r; if (d < q && d > 1e-4) { p.x += dx / d * (q - d); p.z += dz / d * (q - d); hit = true; } });
    for (const f of FOOT) if (!f.hollow && Math.abs(f.x - p.x) < 30 && Math.abs(f.z - p.z) < 30 && outOf(p, f.x, f.z, f.ry, f.w / 2, f.d / 2, r)) hit = true;
    solids(p.x, p.z, (s, m) => { const [x, z] = toWorld(m, s.x, s.z); if (outOf(p, x, z, m.ry, s.w / 2, s.d / 2, r)) hit = true; });
    if (car && outOf(p, car.x, car.z, car.yaw, CARW, CARL, r)) hit = true;
    if (car?.open > 0.6) { const s = Math.sin(car.yaw), c = Math.cos(car.yaw), l = -0.95, f = -2.86; if (outOf(p, car.x + c * l + s * f, car.z - s * l + c * f, car.yaw, 0.26, 0.62, r)) hit = true; } // the open back door
  } return hit;
}
export const inHouse = (x, z, r = 0.3) => walled(x, z, r) || FOOT.some(f => !f.hollow && Math.abs(f.x - x) < 30 && Math.abs(f.z - z) < 30 && outOf({ x, z }, f.x, f.z, f.ry, f.w / 2, f.d / 2, r));

export function makePerson(scene) {
  let rig = makeRig(PERSON, ['walk', 'run'], { slow: 0.45, fast: 1.9 }); const g = new THREE.Group(); g.add(rig.group); g.visible = false; scene.add(g);
  loadHero().then(h => { const old = rig; h.play(old.clip, 0); g.remove(old.group); old.body.geometry.dispose(); g.add(h.group); rig = P.rig = h; }).catch(e => console.error('player.glb', e));
  // footprints: a ring of dents that fade as new ones come
  const N = 160, shape = new THREE.Shape([[-0.045, -0.13], [0.045, -0.13], [0.05, -0.04], [0.058, 0.06], [0.03, 0.15], [-0.03, 0.15], [-0.058, 0.06], [-0.05, -0.04]].map(p => new THREE.Vector2(...p)));
  const prints = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xa3b3c6, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), N), D = new THREE.Object3D(); prints.count = 0; prints.frustumCulled = false; prints.receiveShadow = true; scene.add(prints); let head = 0;
  const P = {
    rig, group: g, prints, on: false, x: 0, z: 0, y: 0, yaw: 0, speed: 0, off: 0, idx: 0, q: {}, still: 0, t: 9, onStep: null,
    enter(x, z, yaw) { Object.assign(P, { on: true, x, z, yaw, speed: 0, still: 0, t: 0 }); P.y = floorAt(x, z) ?? T.surface(x, z); P.room = roomAt(x, z); rig.play('idle', 0.01); g.visible = true; },
    leave() { P.on = false; P.t = 0; g.visible = false; }, clear() { prints.count = head = 0; },
    // mx, mz: where to go in the world, 0 to 1 long
    step(dt, mx, mz, fast, car) {
      P.t += dt; const m = Math.min(1, Math.hypot(mx, mz)), snowy = floorAt(P.x, P.z) !== null ? 0 : T.snowAt(P.x, P.z), deep = T.clamp((P.off - 4.5) / 2) * snowy; let want = m > 0.1 ? (fast ? RUNV : WALKV) * (1 - 0.22 * deep) : 0;
      if (want) { const d = wrap(Math.atan2(mx, mz) - P.yaw); P.yaw = wrap(P.yaw + T.clamp(d, -dt * (fast ? 7 : 8.5), dt * (fast ? 7 : 8.5))); want *= T.clamp(1.3 - Math.abs(d) * 0.75, 0.15, 1); }
      P.speed += T.clamp(want - P.speed, -dt * 9, dt * 6); if (P.speed < 0.05 && !want) P.speed = 0;
      const x0 = P.x, z0 = P.z; P.x += Math.sin(P.yaw) * P.speed * dt; P.z += Math.cos(P.yaw) * P.speed * dt; const lim = T.HALF - 60; P.x = T.clamp(P.x, -lim, lim); P.z = T.clamp(P.z, -lim, lim);
      if (push(P, R0, car) && dt > 0) { const real = Math.hypot(P.x - x0, P.z - z0) / dt; if (real < P.speed) P.speed = Math.max(real, P.speed - dt * 14); } // no walking on the spot against a wall
      const q = T.nearest(P.x, P.z, P.q); P.off = q.d; P.idx = q.i; P.room = roomAt(P.x, P.z); const gy = floorAt(P.x, P.z) ?? T.surface(P.x, P.z) - 0.05 * deep; P.y += (gy - P.y) * (1 - Math.exp(-dt * 16));
      P.still = P.speed > 0.1 ? 0 : P.still + dt; const was = rig.clip, ph = rig.phase; rig.play(P.speed > (was === 'run' ? 2.1 : 2.5) ? 'run' : P.speed > 0.12 ? 'walk' : P.still > 9 && P.still % 26 > 13 ? 'rest' : 'idle', P.speed > 0.12 ? 0.22 : 0.32); rig.step(dt, P.speed);
      if (P.speed > 0.3 && was === rig.clip) rig.info(was).step.forEach((s, k) => { const a = ph, b = rig.phase; if (a <= b ? s > a && s <= b : s > a || s <= b) P.plant(k ? -1 : 1, was === 'run', snowy); });
      const roll = Math.sin(P.t * 1.7) * 0.02; if (rig.hero) rig.turn(P.look || 0); else { rig.B.upperarm_l.quaternion.premultiply(IN); rig.B.upperarm_r.quaternion.premultiply(OUT); rig.B.head.rotateY(P.look || 0); rig.B.neck_01.rotateX(roll); } g.position.set(P.x, P.y, P.z); g.rotation.y = P.yaw;
    },
    plant(side, fast, snowy) { // side: 1 left, -1 right
      P.onStep?.(fast, snowy); if (snowy < 0.4 || P.off < 4.2 || T.lakeDist(P.x, P.z) < 1.05) return; const s = Math.sin(P.yaw), c = Math.cos(P.yaw), f = fast ? 0.25 : 0.32, x = P.x + c * side * 0.10 + s * f, z = P.z - s * side * 0.10 + c * f, e = 0.12;
      D.position.set(x, T.surface(x, z) + 0.012, z); D.rotation.set(0, 0, 0); D.up.set(0, 1, 0); const n = new THREE.Vector3(T.surface(x - e, z) - T.surface(x + e, z), 2 * e, T.surface(x, z - e) - T.surface(x, z + e)).normalize(), fw = new THREE.Vector3(s, 0, c).addScaledVector(n, -(s * n.x + c * n.z)).normalize(), l = new THREE.Vector3().crossVectors(n, fw);
      D.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(l.negate(), n, fw.negate())); D.updateMatrix(); prints.setMatrixAt(head, D.matrix); head = (head + 1) % N; prints.count = Math.max(prints.count, head || N); prints.instanceMatrix.needsUpdate = true;
    },
  };
  return P;
}
