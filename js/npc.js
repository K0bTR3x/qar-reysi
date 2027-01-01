// People who stand at their places: loaded when the player comes near, they breathe, look round, turn the head to the player and wave once.
// To add one: make the file with blender/mina.py and add a line to WHO.
import * as THREE from 'three';
import * as T from './track.js';
import { loadHero } from './hero.js';
import { stop } from './trip.js';
import { makeChores } from './chore.js';
import { addCollider } from './world.js';
import { floorAt, roomAt, indoors, toWorld, ROOMS } from './room.js';
import { LALE, HESEN, AYLIN, KAMAL, GULNAR, NENE, EJDER, SEMAYE, NIGAR, ROVSEN, SOLMAZ, MUBARIZ, CAVAD, GULNISE, YUNUS, FIDAN, SAHIN, NERGIZ, FERIDE, ELCIN, TURANE, NADIR, VEFA, KENAN, ZAHID, ULDUZ, ORXAN, SEFER, TAHIR } from './words.js';

// at: where they stand in the frame of their building (x along the wall, z towards the road), u: how far the building is from the road, turn: added to facing the road
const WHO = [
  { id: 'baytar', words: LALE, file: 'models/lale.glb', u: 13.5, at: [0.3, -1.5], turn: 0, hours: [8, 23], store: [-0.15, -2.85], home: { room: 'laleev', at: [-1.9, -1.75], turn: 0, from: 21 }, far: true }, // store: where the parcels are taken from; far: the home is another place on the map
  { id: 'ferma', words: HESEN, file: 'models/hesen.glb', u: 19, at: [1.5, 7.15], turn: -0.35, hours: [7, 22], home: { room: 'hesen', at: [-1.75, -0.75], turn: -0.1, from: 18 }, matte: true }, // in the yard, next to the table; matte: the picture calls his cloth metal, which turns black in the shade
  { id: 'meteo', words: AYLIN, file: 'models/aylin.glb', u: 17, at: [1.1, -1.3], turn: -0.12, hours: [0, 24], matte: true }, // lives at the station, awake at night
  { id: 'qaraj', words: KAMAL, file: 'models/kamal.glb', u: 15, at: [0.75, -0.7], turn: 0.38, hours: [8, 21], matte: true },
  { id: 'restoran', words: GULNAR, file: 'models/gulnar.glb', u: 14.5, at: [2.35, -2.6], turn: -0.1, hours: [8, 23], matte: true }, // behind the bar
  { id: 'nene', words: NENE, file: 'models/nene.glb', u: 14, at: [1.05, -1.55], turn: 0.1, hours: [0, 24], home: { room: 'nene', at: [2.8, 0.38], turn: -Math.PI / 2 - 0.3, from: 17, till: 7, seat: true }, matte: true }, // by the oven; in the evening she knits in the armchair
  { id: 'mbazar', words: EJDER, file: 'models/ejder.glb', u: 25, at: [1.35, -1.05], turn: -0.12, hours: [8, 21], matte: true }, // in his office behind the cars
  { id: 'gul', words: SOLMAZ, file: 'models/solmaz.glb', u: 13.5, at: [0.85, -1.95], turn: 0.1, hours: [9, 19], matte: true },
  { id: 'bazar', words: SEMAYE, file: 'models/semaye.glb', u: 15, at: [0.95, -2.7], turn: -0.1, store: [-0.3, -3.15], hours: [8, 20], matte: true },
  { id: 'aptek', words: NIGAR, file: 'models/nigar.glb', u: 13.5, at: [-1.0, -1.75], turn: 0.25, store: [-1.9, -2.8], hours: [8, 22], matte: true },
  { id: 'taxta', words: MUBARIZ, file: 'models/mubariz.glb', u: 19, at: [1.55, 8.75], turn: -0.35, hours: [8, 19], matte: true }, // these two wait beside the table, as Həsən does
  { id: 'karxana', words: CAVAD, file: 'models/cavad.glb', u: 21, at: [1.55, 11.65], turn: -0.35, hours: [8, 20], matte: true },
  { id: 'kend', words: GULNISE, file: 'models/gulnise.glb', u: 15, at: [1.5, 6.65], turn: -0.35, hours: [8, 20], matte: true },
  { id: 'koma', words: YUNUS, file: 'models/yunus.glb', u: 15, at: [1.5, 6.45], turn: -0.35, hours: [7, 21], matte: true },
  { id: 'dusherge', words: FIDAN, file: 'models/fidan.glb', u: 13, at: [1.5, 4.45], turn: -0.35, hours: [8, 21], matte: true },
  { id: 'baliqci', words: SAHIN, file: 'models/sahin.glb', u: 15.5, at: [1.5, 6.55], turn: -0.35, hours: [6, 18], matte: true },
  { id: 'xestexana', words: NERGIZ, file: 'models/nergiz.glb', u: 14.5, at: [0.1, -2.05], turn: 0.1, hours: [0, 24], matte: true }, // the only doctor: always there
  { id: 'polis', words: FERIDE, file: 'models/feride.glb', u: 13.5, at: [-1.5, -2.15], turn: 0.2, hours: [8, 21], matte: true },
  { id: 'ydm1', words: ELCIN, file: 'models/elcin.glb', u: 19, at: [-1.55, -1.75], turn: 0.15, hours: [7, 22], matte: true },
  { id: 'ydm2', words: TURANE, file: 'models/turane.glb', u: 19, at: [-1.55, -1.75], turn: 0.15, hours: [6, 23], matte: true },
  { id: 'ydm3', words: NADIR, file: 'models/nadir.glb', u: 19, at: [-1.55, -1.75], turn: 0.15, hours: [0, 24], matte: true }, // lives at his station
  { id: 'poct', words: VEFA, file: 'models/vefa.glb', u: 13.5, at: [-1.7, -1.75], turn: 0.15, store: [-2.6, -2.75], hours: [8, 19], matte: true },
  { id: 'geyim', words: KENAN, file: 'models/kenan.glb', u: 13, at: [-0.9, -1.85], turn: 0.15, hours: [9, 20], matte: true },
  { id: 'universitet', words: ZAHID, file: 'models/zahid.glb', u: 19, at: [-3.7, -3.15], turn: 0.1, hours: [9, 20], matte: true }, // stop: whose house it is, when several people share one
  { id: 'ulduz', stop: 'universitet', words: ULDUZ, file: 'models/ulduz.glb', u: 19, at: [3.7, -3.2], turn: -0.1, hours: [11, 24], matte: true },
  { id: 'orxan', stop: 'universitet', words: ORXAN, file: 'models/orxan.glb', u: 19, at: [-5.65, 1.7], turn: Math.PI / 2, hours: [10, 22], matte: true },
  { id: 'yataqxana', words: SEFER, file: 'models/sefer.glb', u: 14, at: [-2.7, -1.95], turn: 0.1, hours: [0, 24], matte: true }, // the captain sleeps with one eye open
  { id: 'herbi', words: TAHIR, file: 'models/tahir.glb', u: 17, at: [-2.5, -1.95], turn: 0.1, hours: [6, 23], matte: true },
  { id: 'tikinti', words: ROVSEN, file: 'models/rovsen.glb', u: 15.5, at: [2.35, -3.05], turn: -0.25, store: [1.3, -3.65], hours: [8, 19], matte: true },
];
const CLIPS = { idle: ['breathing_idle'], rest: ['look_around_idle'], wave: ['waving'], yes: ['head_nod_yes'], laugh: ['laughing'], shrug: ['shrugging'], thanks: ['thankful'], walk: ['standard_walk', 1.34, [0.21, 0.71]] };
const SEAT = 0.4, FEET = 0.56, LOAD = 170, SHOW = 130, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function makePeople(scene, renderer) {
  const chores = makeChores(scene);
  const all = WHO.map(w => {
    const s = stop(w.stop || w.id), side = s.side || 1, u = w.u * side, bx = T.RX[s.i] + T.TZ[s.i] * u, bz = T.RZ[s.i] - T.TX[s.i] * u, ry = Math.atan2(-T.TZ[s.i] * side, T.TX[s.i] * side), c = Math.cos(ry), n = Math.sin(ry), [ax, az] = w.at;
    const p = { ...w, x: bx + c * ax + n * az, z: bz - n * ax + c * az, yaw: ry + w.turn, rig: null, look: 0, body: 0, nod: 0, here: false, met: false, wait: 0, rest: 1 + Math.random() * 4, base: { x: bx, z: bz, ry }, t: 0, left: 0, tex: [] }; p.room = roomAt(p.x, p.z); p.y = floorAt(p.x, p.z) ?? T.surface(p.x, p.z); p.c = addCollider(p.x, p.z, 0.3);
    if (w.home) { const R = ROOMS.find(r => r.id === w.home.room), [x, z] = toWorld(R, ...w.home.at), pick = ({ x, z, yaw, y, room, c }) => ({ x, z, yaw, y, room, c, sits: false }); p.spots = [pick(p), { x, z, yaw: R.ry + w.home.turn, y: R.y + R.floor, room: R, c: addCollider(x, z, 0.3), sits: !!w.home.seat }]; p.spots[1].c.off = true; p.spot = 0; } return p;
  });
  function load(p) {
    p.rig = 'loading'; loadHero(p.file, CLIPS).then(r => {
      const g = r.group; g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; g.visible = false; scene.add(g); g.updateMatrixWorld(true);
      g.traverse(q => { if (!q.isMesh) return; indoors(q.material); if (p.matte) { q.material.metalness = 0; q.material.aoMapIntensity = 0.5; } q.computeBoundingSphere(); q.boundingSphere.radius *= 1.35; q.frustumCulled = true; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (q.material[k] && !p.tex.includes(q.material[k])) p.tex.push(q.material[k]); }); p.rig = r;
    }).catch(e => { p.rig = 'failed'; console.error(p.file, e); });
  }
  // 0 to the cabinet, 1 takes the parcel out, 2 back with it, 3 turns to us
  const HL = new THREE.Vector3(), HR = new THREE.Vector3();
  function errand(p, dt) {
    const j = p.job, r = p.rig, g = r.group, go = j.k === 0 ? j.to : j.k === 2 ? [p.x, p.z] : null, want = go ? Math.atan2(go[0] - j.x, go[1] - j.z) : j.k === 1 ? Math.atan2(j.to[0] - p.x, j.to[1] - p.z) : p.yaw; let v = 0; j.t += dt;
    const e = wrap(want - j.a); j.a += T.clamp(e, -3.6 * dt, 3.6 * dt);
    if (go) { const d = Math.hypot(go[0] - j.x, go[1] - j.z); if (Math.abs(e) < 0.7) { v = Math.min(1.15, d * 3 + 0.25); const m = Math.min(d, v * dt); j.x += (go[0] - j.x) / (d || 1) * m; j.z += (go[1] - j.z) / (d || 1) * m; } if (d < 0.03) { j.k++; j.t = 0; } }
    else if (j.k === 1) { if (j.t > 1.5) { j.k = 2; j.t = 0; } } else if (Math.abs(e) < 0.04) { p.body = 0; p.look = 0; p.act = ''; r.play('idle', 0.3); p.job = null; }
    const turning = Math.abs(e) > 0.15; if (p.job) r.play(go || turning ? 'walk' : 'idle', 0.25); r.step(dt, Math.max(v, turning ? 0.7 : 0)); r.turn(0); g.position.set(j.x, p.y, j.z); g.rotation.y = j.a; if (!p.job) g.position.set(p.x, p.y, p.z);
    j.w += ((j.k === 1 && j.t > 0.3 || j.k > 1 ? 1 : 0) - j.w) * (1 - Math.exp(-dt * 8)); const h = j.hold, low = j.k === 1 ? 0.22 * (1 - T.smooth(0.8, 1.4, j.t)) : 0; j.low = low;
    if (r.hold && j.w > 0.01) { g.updateMatrix(); HL.set(h.hx, h.y + h.hy - low, h.z).applyMatrix4(g.matrix); HR.set(-h.hx, h.y + h.hy - low, h.z).applyMatrix4(g.matrix); r.hold(j.w, HL, HR); }
  }
  // in the armchair: the needles go while nobody is listening to her
  let yarn = null; const KA = new THREE.Vector3(), KB = new THREE.Vector3();
  function knit(p, dt, busy) {
    const r = p.rig, g = r.group, t = p.kn = (p.kn || 0) + (busy ? dt * 0.15 : dt), a = Math.sin(t * 7) * 0.014, b = Math.cos(t * 7) * 0.012; r.sit(1, SEAT, FEET); g.updateMatrixWorld(true);
    if (!yarn) { const m = c => indoors(new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })), add = (q, c, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(q, m(c)); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; yarn.add(o); }; yarn = new THREE.Group(); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.008, 0.005, 0.34, 6), 0xe6d3a8, s * 0.05, 0.05, 0.0, 0.35, s * 0.95); add(new THREE.BoxGeometry(0.15, 0.2, 0.03), 0xb5432e, 0, -0.06, 0.05, 0.3); add(new THREE.BoxGeometry(0.152, 0.03, 0.034), 0xeadfc8, 0, -0.02, 0.063, 0.3); scene.add(yarn); }
    yarn.position.set(0, SEAT + 0.34, -0.06).applyMatrix4(g.matrixWorld); yarn.rotation.y = g.rotation.y; r.hold(1, KA.set(0.11 + a, SEAT + 0.29 + b, -0.19).applyMatrix4(g.matrixWorld), KB.set(-0.11 + a, SEAT + 0.29 - b, -0.19).applyMatrix4(g.matrixWorld)); yarn.visible = true;
  }
  return {
    all, load, chores, free: null, // free(p): we have nothing to settle with them now
    // moves somebody between work (0) and home (1) at once
    place(p, k) { chores.stop(p); const o = p.spots[k]; p.spots[1 - k].c.off = true; Object.assign(p, o); o.c.off = false; p.spot = k; p.body = p.look = 0; p.rig.group.position.set(p.x, p.y, p.z); p.rig.group.rotation.set(0, p.yaw, 0); },
    // who can be spoken to from here
    near(w) { return all.find(p => p.words && !p.ride && !p.ch && p.rig?.group?.visible && (!p.room || w.room === p.room) && Math.hypot(w.x - p.x, w.z - p.z) < 2.3 && Math.abs(wrap(Math.atan2(w.x - p.x, w.z - p.z) - p.yaw)) < 1.6); },
    // goes to the cabinet and comes back with the parcel; carry() says where it is meanwhile
    fetch(p, hold) { if (!p.store || !p.rig?.group) return; const c = Math.cos(p.yaw - p.turn), n = Math.sin(p.yaw - p.turn), dx = p.store[0] - p.at[0], dz = p.store[1] - p.at[1]; p.job = { k: 0, t: 0, hold, w: 0, x: p.x, z: p.z, a: p.yaw + p.body, to: [p.x + c * dx + n * dz, p.z - n * dx + c * dz] }; },
    get carrier() { return all.find(p => p.job); },
    act(p, k) { if (k) { p.t = 0; p.act = k; p.rig.play(k, 0.3); } },
    // who: the player on foot or the car, hour: time of day
    update(dt, who, hour, walking, talk = null) { if (yarn) yarn.visible = false; // talk: { p, x, z, speaking } while we are in a conversation, x and z are our eyes
      for (const p of all) {
        const dx = who.x - p.x, dz = who.z - p.z, d = Math.hypot(dx, dz); if (!p.rig && (d < LOAD || p.far && p.spots.some(s => Math.hypot(who.x - s.x, who.z - s.z) < LOAD))) load(p); if (!p.rig?.group) continue;
        if (p.tex.length) { renderer.initTexture(p.tex.pop()); continue; } // pictures go to the graphics card one per frame, so nothing stutters
        if (p.ch && (p.ride || p.tea || p.work || p.job || talk?.p === p)) chores.stop(p);
        if (p.ride) { p.ride(dt); continue; } // on the way home with us, see ride.js
        if (p.tea) { p.tea(dt); continue; } // sits with us, see tea.js
        if (p.work) { // busy under the lifted car: both hands on the wheel, now and then a pull
          const w = p.work, r = p.rig, g = r.group; w.t = (w.t || 0) + dt; g.visible = true; g.position.set(w.x, w.y, w.z); g.rotation.y = w.yaw; r.play('idle', 0); r.step(dt, 0); const k = Math.sin(w.t * 5.2) * (w.t % 2.6 < 1.7 ? 1 : 0.1), S = Math.sin(w.yaw), C = Math.cos(w.yaw), P = (v, x, y) => v.set(w.x + S * 0.52 + C * x, w.y + w.h + y, w.z + C * 0.52 - S * x); g.updateMatrixWorld(true);
          r.turn(0, 0.3, -0.16 + k * 0.03); r.hold(1, P(HL, 0.17, k * 0.06), P(HR, -0.17, -k * 0.06)); continue;
        }
        const open = hour >= p.hours[0] && hour < p.hours[1]; if (!p.set || d > 45 || (open && p.room && who.room !== p.room)) { p.here = open; p.set = true; } // nobody appears or vanishes before your eyes, but one who waits at the door in the morning finds the shop open
        if (p.spots) { const k = p.stay ? 0 : p.away ? 1 : +(hour >= p.home.from || hour < (p.home.till || 0)), o = p.spots[k]; if (k !== p.spot && talk?.p !== p && who.room !== o.room && (d > 25 || (who.room || null) !== p.room)) { chores.stop(p); p.spots[p.spot].c.off = true; Object.assign(p, o); o.c.off = false; p.spot = k; p.body = p.look = 0; p.rig.group.position.set(p.x, p.y, p.z); } } // nobody sees him walk home
        const r = p.rig, on = p.here && d < (p.room ? 45 : SHOW); r.group.visible = on; if (!on) { chores.stop(p); continue; }
        const a = wrap(Math.atan2(dx, dz) - p.yaw), close = d < (walking ? 12 : 20) && (!p.room || who.room === p.room) && Math.abs(a) < 2, want = close ? T.clamp(a, -1.15, 1.15) : 0; p.look += (want - p.look) * (1 - Math.exp(-dt * 3.5)); p.t += dt;
        if (p.job) { errand(p, dt); continue; }
        if (talk?.p !== p && !p.sits) { // their own work, until we step up to them
          const inside = !p.room || who.room === p.room, mine = inside && !(this.free?.(p)) && (walking ? d < (p.room ? 2.7 : 4.2) : d < 9 && who.speed < 4), wave = r.clip === 'wave' || p.act;
          if (p.ch?.load) { p.c.off = Math.hypot(p.ch.x - p.x, p.ch.z - p.z) > 0.5; chores.haulTick(p, dt, who, inside && d < 9); if (!p.ch) p.c.off = false; continue; }
          if (p.haul) { const L = p.haul; if (chores.parcel !== L.load) p.haul = null; else if ((L.t -= dt) < 0) { p.haul = null; chores.haul(p, L.load, L.hold); if (p.ch) continue; } }
          if (p.ch) { const greet = !p.met && inside && d < 8 && p.ch.k === 'do'; if (greet) p.met = true; p.c.off = Math.hypot(p.ch.x - p.x, p.ch.z - p.z) > 0.5; if (chores.tick(p, dt, who, mine, inside && d < 9)) continue; p.c.off = false; continue; }
          if (!mine && !wave && !p.haul && (p.rest -= dt) < 0) { chores.start(p); if (p.ch) continue; }
        }
        const w = talk?.p === p ? wrap(Math.atan2(talk.x - p.x, talk.z - p.z) - p.yaw) : 0, ease = 1 - Math.exp(-dt * 4); p.body += ((p.sits ? 0 : w * 0.7) - p.body) * ease; r.group.rotation.y = p.yaw + p.body; // turns to us, the head does the rest
        if (talk?.p === p) {
          p.met = true; p.look = p.look + (w - p.body - p.look) * ease; p.nod += ((talk.speaking ? Math.sin(p.t * 5.1) * 0.022 + Math.sin(p.t * 2.3) * 0.03 : 0) - p.nod) * ease;
          if (r.clip !== 'idle' && (r.clip !== p.act || p.t > Math.min(3, r.length(r.clip) - 0.4))) { p.act = ''; r.play('idle', 0.4); }
          r.step(dt, 0); if (p.sits) knit(p, dt, talk.speaking || !!p.act); r.turn(p.look, 0.4, p.nod); continue;
        }
        if (d > 35) { p.left += dt; if (p.left > 20) p.met = false; } else p.left = 0;
        if (!p.met && close && d < (walking ? 8 : 16) && who.speed < 6 && (p.wait += dt) > 0.45) { p.met = true; p.wait = 0; p.t = 0; r.play('wave', 0.35); }
        if (r.clip === 'wave') { if (p.t > r.length('wave') * 2 - 0.45) { r.play('idle', 0.45); p.t = 0; } } else r.play(!close && p.t % 34 > 22 ? 'rest' : 'idle', 0.6);
        r.step(dt, 0); if (p.sits) { p.met = true; knit(p, dt, false); } r.turn(p.look, 0.4, p.sits && !close ? 0.22 : 0);
      }
    },
  };
}
