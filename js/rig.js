// A skinned body that plays recorded motions: the dog and the people share it.
// Bones rest unturned; clips hold every joint's turn against the rest pose. Changes between clips are cross-faded, gaits keep their phase.
import * as THREE from 'three';
import { geometry, coat, dec } from './dog.js';

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), hv = new THREE.Vector3(), DONE = new Map();
const clipsOf = D => { if (!DONE.has(D)) { const C = {}; for (const k in D.clips) { const c = D.clips[k]; C[k] = { ...c, rot: dec(c.rot, Int16Array), hip: dec(c.hip, Int16Array) }; } DONE.set(D, C); } return DONE.get(D); };

export function makeRig(D, gaits, { start = 'idle', slow = 0.5, fast = 1.6 } = {}) {
  const C = clipsOf(D), g = new THREE.Group(), B = {}, list = [], at = {}, root = D.bones[0][0], NB = D.bones.length;
  for (const [n, p, q] of D.bones) { const b = B[n] = new THREE.Bone(); at[n] = q; b.position.set(q[0] - (p ? at[p][0] : 0), q[1] - (p ? at[p][1] : 0), q[2] - (p ? at[p][2] : 0)); if (p) B[p].add(b); list.push(b); }
  g.add(B[root]); g.updateMatrixWorld(true); const body = new THREE.SkinnedMesh(geometry(D), coat()); body.bind(new THREE.Skeleton(list), new THREE.Matrix4()); body.frustumCulled = false; body.castShadow = body.receiveShadow = true; g.add(body);
  const hip = new THREE.Vector3(...at[root]), cur = list.map(() => new THREE.Quaternion()), from = list.map(() => new THREE.Quaternion()), hc = new THREE.Vector3(), hf = new THREE.Vector3();
  let now = start, t = 0, mix = 1, fade = 0.3;
  const R = {
    group: g, B, at, body, size: 1, get clip() { return now; }, get phase() { return t / R.length(now) % 1; }, info: k => C[k],
    length: k => C[k].p / C[k].fps, pace: k => C[k].v * R.size, // metres a second at which the feet do not slide
    play(k, f = 0.3) { if (k === now) return; const keep = gaits.includes(k) && gaits.includes(now) ? R.phase : 0; for (let i = 0; i < NB; i++) from[i].copy(cur[i]); hf.copy(hc); now = k; t = keep * R.length(k); mix = 0; fade = f; },
    step(dt, speed) {
      const c = C[now], rate = gaits.includes(now) && speed !== undefined ? THREE.MathUtils.clamp(speed / (c.v * R.size), slow, fast) : 1; t += dt * rate; mix = Math.min(1, mix + dt / fade);
      const x = t * c.fps % c.p, a = Math.floor(x), b = (a + 1) % c.p, f = x - a, m = mix * mix * (3 - 2 * mix), Q = c.rot, S = 1 / 32767;
      for (let i = 0; i < NB; i++) { const p = (a * NB + i) * 4, q = (b * NB + i) * 4; qa.set(Q[p] * S, Q[p + 1] * S, Q[p + 2] * S, Q[p + 3] * S).normalize(); qb.set(Q[q] * S, Q[q + 1] * S, Q[q + 2] * S, Q[q + 3] * S).normalize(); qa.slerp(qb, f); if (m < 1) { qb.copy(qa); qa.slerpQuaternions(from[i], qb, m); } cur[i].copy(qa); list[i].quaternion.copy(qa); }
      const H = c.hip, p = a * 3, q = b * 3; hc.set(H[p] + (H[q] - H[p]) * f, H[p + 1] + (H[q + 1] - H[p + 1]) * f, H[p + 2] + (H[q + 2] - H[p + 2]) * f).divideScalar(30000); if (m < 1) hc.lerpVectors(hf, hv.copy(hc), m); B[root].position.copy(hip).add(hc);
    },
  };
  return R;
}
