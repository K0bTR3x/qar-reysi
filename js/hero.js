// Ready-made characters: the player's body in models/player.glb and the people of npc.js (made lighter by blender/mina.py).
// Same face as makeRig in rig.js, so person.js can use either. Loads in the background.
import * as THREE from 'three';
import { ENV } from './env.js';
import { indoors } from './room.js';

// file name, seconds-true ground speed, where in the loop each foot lands (left, right)
const CLIPS = { idle: ['breathing_idle'], rest: ['look_around_idle'], walk: ['standard_walk', 1.34, [0.21, 0.71]], run: ['standard_run', 3.82, [0.27, 0.77]] };
export async function loadHero(file = 'models/player.glb', clips = CLIPS) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), m = await new GLTFLoader().loadAsync(file), g = new THREE.Group(), acts = {}, mix = new THREE.AnimationMixer(m.scene); let head = null, neck = null, now = null; const arm = {}, bone = {};
  m.scene.traverse(q => {
    if (q.isBone) bone[q.name.replace(/^mixamorig:?/, '')] = q; if (q.isBone && q.name.endsWith('Head')) head = q; if (q.isBone && q.name.endsWith('Neck')) neck = q; if (q.isBone) for (const n of ['LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand']) if (q.name.endsWith(n)) arm[n] = q; if (!q.isMesh) return; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; const w = q.material; w.side = THREE.FrontSide; for (const k of ['map', 'normalMap']) if (w[k]) w[k].anisotropy = 4;
    w.onBeforeCompile = h => { h.uniforms.uLum = ENV.uLum; h.fragmentShader = 'uniform float uLum;\n' + h.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(.02+.12*uLum);'); }; w.customProgramCacheKey = () => 'hero'; indoors(w); // same glow at night as the other bodies
  });
  for (const k in clips) { const a = m.animations.find(q => q.name === clips[k][0]); if (!a || !head || !neck) throw new Error(file + ': ' + k); acts[k] = mix.clipAction(a); }
  g.add(m.scene); const len = k => acts[k].getClip().duration, bare = new THREE.Quaternion(), bareN = new THREE.Quaternion(); let turned = false; const bent = [], bend = b => { if (!bent.some(q => q[0] === b)) bent.push([b, b.quaternion.clone(), b.position.clone()]); }; // joints we moved ourselves go back before the next step of the clip
  const R = {
    group: g, hero: true, get clip() { return now; }, get phase() { return acts[now].time / len(now) % 1; }, info: k => ({ v: clips[k][1], step: clips[k][2] || [] }), length: len, pace: k => clips[k][1],
    play(k, fade = 0.3) {
      if (k === now) return; const a = acts[k], b = now && acts[now], both = b && clips[k][1] && clips[now][1], ph = both ? (R.phase - clips[now][2][0] + clips[k][2][0] + 1) % 1 : 0; // feet stay in step from walk to run
      a.reset(); a.time = ph * len(k); a.play(); if (b) a.crossFadeFrom(b, fade); now = k;
    },
    step(dt, speed) { for (const [b, q, p] of bent) { b.quaternion.copy(q); b.position.copy(p); } bent.length = 0; const c = clips[now]; acts[now].timeScale = c[1] ? THREE.MathUtils.clamp(speed / c[1], 0.45, 1.6) : 1; if (turned) { head.quaternion.copy(bare); neck.quaternion.copy(bareN); } mix.update(dt); turned = false; },
    turn(look, share = 0, nod = 0) { bare.copy(head.quaternion); bareN.copy(neck.quaternion); turned = true; head.rotateY(look * (1 - share)); if (share) neck.rotateY(look * share); if (nod) head.rotateX(nod); }, // share: how much of it the neck does
  };
  // both hands on something: w 0 to 1, left and right are points in the world; the elbows hang down and a little out
  const S = new THREE.Vector3(), E = new THREE.Vector3(), H = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Quaternion(), W = new THREE.Quaternion();
  const swing = (b, from, to) => { Q.setFromUnitVectors(from.normalize(), to.normalize()); b.parent.getWorldQuaternion(W); b.quaternion.premultiply(W).premultiply(Q).premultiply(W.invert()); b.updateWorldMatrix(false, true); };
  R.headAt = v => { head.updateWorldMatrix(true, false); return v.setFromMatrixPosition(head.matrixWorld); };
  // sits down, w 0 to 1: the feet stay where they are, the hips go back by `far` onto a seat of height `top`, the knees bend
  const hipP = new THREE.Vector3(), foot = [new THREE.Vector3(), new THREE.Vector3()], footQ = [new THREE.Quaternion(), new THREE.Quaternion()], local = new THREE.Vector3();
  // the hips are in place: tilts the back and bends the knees until the feet reach their marks
  const settle = (out, ahead, lean, roll) => {
    Q.setFromAxisAngle(out, lean); if (roll) Q.premultiply(new THREE.Quaternion().setFromAxisAngle(ahead, roll)); bone.Spine.parent.getWorldQuaternion(W); bone.Spine.quaternion.premultiply(W).premultiply(Q).premultiply(W.invert()); bone.Spine.updateWorldMatrix(false, true); // bends forward on the way down, leans back a little at the end
    [['Left', 1], ['Right', -1]].forEach(([k, s], i) => {
      const A = bone[k + 'UpLeg'], F = bone[k + 'Leg'], M = bone[k + 'Foot']; S.setFromMatrixPosition(A.matrixWorld); E.setFromMatrixPosition(F.matrixWorld); H.setFromMatrixPosition(M.matrixWorld); const a = S.distanceTo(E), b = E.distanceTo(H); D.subVectors(foot[i], S); const d = Math.min(D.length(), (a + b) * 0.998); D.normalize(); P.copy(ahead).addScaledVector(out, s * 0.10); P.y += 0.35; P.addScaledVector(D, -P.dot(D)).normalize();
      const c = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), k1 = S.clone().addScaledVector(D, a * c).addScaledVector(P, a * Math.sqrt(1 - c * c)); swing(A, E.sub(S), k1.sub(S)); E.setFromMatrixPosition(F.matrixWorld); H.setFromMatrixPosition(M.matrixWorld); swing(F, H.sub(E), local.copy(S).addScaledVector(D, d).sub(E));
      F.getWorldQuaternion(W); M.quaternion.copy(W.invert().multiply(footQ[i])); M.updateWorldMatrix(false, true);
    });
  };
  R.sit = (w, top, far) => {
    const hip = bone.Hips; if (w < 0.001 || !hip || !bone.LeftFoot) return; g.updateWorldMatrix(true, true); for (const k of ['Hips', 'Spine', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']) bend(bone[k]); g.getWorldQuaternion(W); const out = new THREE.Vector3(1, 0, 0).applyQuaternion(W), ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(W);
    [['Left', 1], ['Right', -1]].forEach(([k, s], i) => { foot[i].setFromMatrixPosition(bone[k + 'Foot'].matrixWorld); g.worldToLocal(local.copy(foot[i])); local.x += (s * 0.105 - local.x) * w; local.z += (0.02 - local.z) * w; foot[i].copy(g.localToWorld(local)); bone[k + 'Foot'].getWorldQuaternion(footQ[i]); });
    g.worldToLocal(hipP.setFromMatrixPosition(hip.matrixWorld)); const y0 = hipP.y, lean = Math.sin(w * Math.PI) * 0.45 - 0.10 * w; hipP.lerp(local.set(0, top + 0.095, -far + 0.02), w); hipP.y = y0 + (top + 0.095 - y0) * w; g.localToWorld(hipP); hip.position.copy(hip.parent.worldToLocal(hipP)); hip.updateWorldMatrix(false, true);
    settle(out, ahead, lean, 0);
  };
  // any stance: the hips and both ankles go to points in the world; w: how far they leave the clip, lean: forward, roll: to the left
  R.hipY = () => { g.updateWorldMatrix(true, true); return hipP.setFromMatrixPosition(bone.Hips.matrixWorld).y - S.setFromMatrixPosition(g.matrixWorld).y; };
  R.stance = (w, hipAt, feetAt, lean, roll) => {
    const hip = bone.Hips; g.updateWorldMatrix(true, true); for (const k of ['Hips', 'Spine', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']) bend(bone[k]); g.getWorldQuaternion(W); const out = new THREE.Vector3(1, 0, 0).applyQuaternion(W), ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(W), y = S.setFromMatrixPosition(g.matrixWorld).y;
    ['Left', 'Right'].forEach((k, i) => { foot[i].setFromMatrixPosition(bone[k + 'Foot'].matrixWorld); local.copy(feetAt[i]); local.y += foot[i].y - y; foot[i].lerp(local, w); bone[k + 'Foot'].getWorldQuaternion(footQ[i]); });
    hipP.setFromMatrixPosition(hip.matrixWorld).lerp(hipAt, w); hip.position.copy(hip.parent.worldToLocal(hipP)); hip.updateWorldMatrix(false, true); settle(out, ahead, lean * w, roll * w);
  };
  // grip: the hand stands on its edge round a glass, the fingers close
  const FING = ['Index', 'Middle', 'Ring', 'Pinky'];
  R.hold = (w, left, right, grip = 0) => {
    if (w < 0.01 || !arm.LeftHand || !arm.RightHand) return; g.updateWorldMatrix(true, true); g.getWorldQuaternion(W); const out = new THREE.Vector3(1, 0, 0).applyQuaternion(W), back = new THREE.Vector3(0, 0, -1).applyQuaternion(W);
    for (const [k, s, to] of [['Left', 1, left], ['Right', -1, right]]) {
      if (!to) continue; const A = arm[k + 'Arm'], F = arm[k + 'ForeArm']; S.setFromMatrixPosition(A.matrixWorld); E.setFromMatrixPosition(F.matrixWorld); H.setFromMatrixPosition(arm[k + 'Hand'].matrixWorld); const a = S.distanceTo(E), b = E.distanceTo(H), T = H.clone().lerp(to, w);
      D.subVectors(T, S); const d = Math.min(D.length(), (a + b) * 0.995); D.normalize(); T.copy(S).addScaledVector(D, d); P.set(0, -0.7, 0).addScaledVector(out, s * (grip ? 0.75 : 0.55)).addScaledVector(back, grip ? 0 : 0.35); N.subVectors(E, S).normalize(); P.lerp(N, 1 - w).addScaledVector(D, -P.dot(D)).normalize();
      const c = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), to1 = S.clone().addScaledVector(D, a * c).addScaledVector(P, a * Math.sqrt(1 - c * c)); swing(A, E.sub(S), to1.sub(S)); E.setFromMatrixPosition(F.matrixWorld); H.setFromMatrixPosition(arm[k + 'Hand'].matrixWorld); swing(F, H.sub(E), T.sub(E));
      const M = arm[k + 'Hand'], tip = M.children.find(q => q.isBone && /Middle/.test(q.name)) || M.children.find(q => q.isBone); // the palm goes under, fingers forward and a little inwards
      if (tip) { H.setFromMatrixPosition(M.matrixWorld); T.setFromMatrixPosition(tip.matrixWorld).sub(H).normalize(); E.copy(back).multiplyScalar(-1).addScaledVector(out, -s * 0.45); E.y += 0.12; E.normalize(); swing(M, T, E.lerp(T.clone(), 1 - w)); }
      if (grip) for (const f of FING) for (const n of [1, 2, 3]) { const b = bone[k + 'Hand' + f + n]; if (b) { bend(b); b.rotateX(grip * w * [0.55, 0.8, 0.5][n - 1]); } }
    }
  };
  R.play('idle', 0); return R;
}
