// The dog on its feet: the same shepherd on a four-legged skeleton, with recorded motions (Mesh2Motion, CC0).
// Faces +z, origin on the ground under its middle.
import * as THREE from 'three';
import { WALK } from './dogwalkmesh.js';
import { makeFace, makeCollar } from './dog.js';
import { makeRig } from './rig.js';

export function makeWalker() {
  const r = makeRig(WALK, ['walk', 'trot', 'run'], { fast: 2 }), { group: g, B, at } = r;
  const [fy, fz] = WALK.face, name = { head: 'nose', jaw: 'mouth' }, { lids, glint, tongue } = makeFace((b, m) => { const n = name[b]; m.position.x -= at[n][0]; m.position.y += fy - at[n][1]; m.position.z += fz - at[n][2]; B[n].add(m); });
  const strap = makeCollar(); strap.position.set(0, 0.000, 0.020); strap.rotation.x = 1.0; strap.scale.multiplyScalar(0.90); B.spine_5.add(strap);
  let blink = 3, look = 0;
  return {
    group: g, get clip() { return r.clip; }, length: r.length, pace: r.pace, play: r.play, collar(v) { strap.visible = v; }, size(v) { r.size = v; g.scale.setScalar(v); B.nose.scale.setScalar(1 + THREE.MathUtils.clamp((0.86 - v) / 0.24, 0, 1) * 0.12); },
    // speed: real ground speed, look: head turn to the side
    update(dt, o = {}) {
      r.step(dt, o.speed); blink -= dt; if (blink < -0.12) blink = 2 + Math.random() * 4; look += ((o.look || 0) - look) * (1 - Math.exp(-dt * 4));
      B.head.rotateY(look * 0.6); B.spine_5.rotateY(look * 0.3); const pant = Math.sin(performance.now() * 0.015); B.mouth.rotateX(-0.03 + (r.clip === 'run' || r.clip === 'trot' ? 0.10 : 0.05) + 0.03 * pant); tongue.visible = true;
      const shut = blink < 0 ? 1 : 0.2; for (const l of lids) l.rotation.x = -1.05 + shut * 1.25; for (const e of glint) e.visible = shut < 0.6;
    },
  };
}
