// The lift home: at the hour she named Lalə comes out of the clinic, walks to the car, sits beside us, talks a little on the road and goes into her house.
// G.ride (made in sms.js): { day, at, ph }. ph: 'wait' she is at work, 'out' walks to the car, 'in' sits in it, 'walk' goes to her door, 'done', 'off' called off.
import * as THREE from 'three';
import * as T from './track.js';
import { ROOMS, toWorld, floorAt } from './room.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = () => new THREE.Vector3();
// the passenger seat in the frame of the car body (cabin.js): the floor, where the feet stand, the height of the seat above the floor, how far back the hips go
const SEAT = { x: -0.38, y: 0.575, z: 0.02, top: 0.27, far: 0.50 };
const OUT = [[-1.8, -1.55], [-2.7, 0.7], [-3.6, 2.9], [-3.6, 5.5]]; // from behind her counter to the road, in the frame of the clinic
const HOME = [[-2.7, 5.2], [-2.7, 2.5], [-2.1, 0.2], [-1.9, -1.75]]; // from the gate to her place by the stove
const S = 'Sən', L = 'Lalə';

// What is said on the way. lv: hearts it takes. Each of them comes once, the first that fits; when all are used up the road is quiet but for a word or two.
const TALKS = [
  { id: 'ilk', lv: 0, l: [[L, 'Bu baban maşınıdır. Qoxusu da odur: benzin, bir az da alma.'], [S, 'Almanı qutudan tapdım. Qurumuşdu.'], [L, 'Yeri dəyişməyib. O mənə də verirdi, hər dəfə.'], [L, 'Düz sür. Qəsəbədən çıxanda sağda təkcə bir ev görəcəksən, işığı yanmır. O mənimdir.']] },
  { id: 'peyvend', lv: 0, l: [[L, 'Bu gün bir qoyun məni tapdaladı. Sonra da mənə baxdı, guya mən günahkaram.'], [S, 'Üzr istədi?'], [L, 'İstəmədi. Sahibi istədi, əvəzinə pendir verdi.']] },
  { id: 'sakit', lv: 1, l: [[L, 'Bilirsən, gündə on nəfərlə danışıram. Doqquzu heyvandır.'], [S, 'Onuncusu kimdir?'], [L, 'Bu günlər sənsən. Yola bax.']] },
  { id: 'ev', lv: 1, l: [[S, 'Niyə qəsəbənin içində yaşamırsan?'], [L, 'Orada hər gecə kimsə qapını döyürdü. Pişik ağacdadır, it hürür.'], [L, 'İndi əvvəl zəng edirlər. Yarısı yolda fikrindən dönür.']] },
  { id: 'musiqi', lv: 2, l: [[L, 'Radionun səsini bir az azaldım? Yox, qalsın. Bu mahnını tanıyıram.'], [S, 'Oxuya bilirsən?'], [L, 'Bacarmıram. İnəklərə oxuyuram, onlar şikayət etmir.']] },
  { id: 'anam', lv: 2, l: [[L, 'Anam hər bazar zəng edir. Soruşur ki, orada adam var?'], [S, 'Nə deyirsən?'], [L, 'Əvvəl deyirdim, qar var. İndi deyirəm, var.']] },
  { id: 'el', lv: 3, l: [[L, 'Əlini sükandan çəkmə. Sadəcə deyirəm, üşümüsən.'], [S, 'Peç yanır.'], [L, 'Peç başqa, mən başqa. Evə çataq, çay qoyacağam.']] },
  { id: 'yavas', lv: 3, l: [[L, 'Bir az yavaş sür.'], [S, 'Qorxursan?'], [L, 'Yox. Yol qısadır.']] },
  { id: 'birlik', lv: 5, l: [[L, 'Bu yolu üç il tək gəlmişəm. Hər ağacını tanıyıram.'], [S, 'İndi?'], [L, 'İndi ağaclara baxmıram.']] },
];
const SMALL = { storm: ['Heç nə görmürəm. Sən görürsən? Yaxşı, danışmıram.', 'Yavaş. Heç yerə tələsmirik.'], night: ['Bax, ay qarın üstündədir. Fənəri söndürsən də yol görünər. Söndürmə.', 'Qaranlıqda ev daha uzaq görünür.'], day: ['Uf. Nəhayət, oturdum.', 'Bu gün danışmayım, olar? Sadəcə baxaq.', 'Ayaqlarımı hiss etmirəm. Yaxşı ki gəldin.'] };
const BYE = { new: ['Sağ ol. Keç içəri, isin. Pişik səni yoxlayacaq, sən də onu.'], warm: ['Çatdıq. Keç içəri, çay qoyuram.', 'Sağ ol, şəhərli. Vaxtın varsa, gəl içəri.', 'Peç yanmır, amma on dəqiqəyə isinər. Gəl.'], love: ['Çatdıq. Getmə hələ, çay içək.', 'Yol qısa oldu. Gəl içəri.', 'Açarı tapım... Gəl, qapıda durma.'] };

// o: J, people, car, cabin, scene, beside(l, f), say, door(), send(text), save(), foot, state(): 'drive' while we play, quiet(): nobody else is speaking, bond(), love()
export function makeRide(o) {
  const { J, people, cabin } = o, p = people.all.find(q => q.id === 'baytar'), A = V(), B = V(), M = new THREE.Matrix4(); let b = null, t = 0, i = 0, said = null, n = 0, gap = 0, long = 0, side = 1, held = false, warned = false, hop = null;
  const g = () => J.G.ride, ph = () => g()?.ph || '', T0 = () => ((J.G.told ||= {}).baytar ||= {}), room = id => ROOMS.find(r => r.id === id), stop = () => J.stop('laleev');
  const inCar = () => { const s = Math.sin(o.car.yaw), c = Math.cos(o.car.yaw), x = b.x - o.car.x, z = b.z - o.car.z; return [c * x - s * z, s * x + c * z]; };
  // one step towards a point; returns what is left. The feet follow the speed, she turns before she walks
  function go([x, z], dt, sp = 1.3) {
    const r = p.rig, dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), e = wrap(Math.atan2(dx, dz) - b.a); b.a += T.clamp(e, -4 * dt, 4 * dt); const want = Math.abs(e) < 0.9 ? Math.min(sp, d * 3 + 0.35) * (1 - Math.abs(e) * 0.6) : 0; b.v += (want - b.v) * (1 - Math.exp(-dt * 7));
    const m = Math.min(d, b.v * dt); if (d > 1e-3) { b.x += dx / d * m; b.z += dz / d * m; } r.play(b.v > 0.12 || Math.abs(e) > 0.3 ? 'walk' : 'idle', 0.25); r.step(dt, Math.max(b.v, Math.abs(e) > 0.3 ? 0.6 : 0)); put(dt); return d - m;
  }
  function put(dt) { const y = floorAt(b.x, b.z) ?? T.surface(b.x, b.z); b.y = b.y === null ? y : b.y + (y - b.y) * (1 - Math.exp(-dt * 14)); p.rig.group.position.set(b.x, b.y, b.z); p.rig.group.rotation.set(0, b.a, 0); }
  function stand(dt) { b.v = 0; const e = wrap(Math.atan2(o.car.x - b.x, o.car.z - b.z) - b.a); b.a += T.clamp(e, -3 * dt, 3 * dt); p.rig.play(Math.abs(e) > 0.3 ? 'walk' : 'idle', 0.3); p.rig.step(dt, Math.abs(e) > 0.3 ? 0.6 : 0); put(dt); }
  const near = (r, d = 2) => { if (r) { const [x, z] = toWorld(r, r.door.x, r.hd); r.force = !!b && Math.hypot(b.x - x, b.z - z) < d; } };
  // round the car, never through it: to = -1 the passenger side, 1 the side of the driver
  function round(to) { const [l, f] = inCar(); if (l * to > 1.15) return null; if (Math.abs(f) < 2.55) { const q = Math.max(1.55, Math.abs(l)) * -to; return o.beside(q, side * 2.95); } return o.beside(1.6 * to, side * 2.95); }
  const begin = () => { b = { x: p.x, z: p.z, y: null, a: p.yaw + p.body, v: 0 }; p.c.off = true; p.act = ''; p.job = null; t = i = 0; held = false; p.ride = tick1; };
  // through her own door, the same way as we do
  function climb(dir) { const c = o.car, s = Math.sin(c.yaw), k = Math.cos(c.yaw), x = b.x - c.x, z = b.z - c.z; hop = o.seat.start(p.rig, -1, dir, { wheel: false, from: dir > 0 ? [k * x - s * z, s * x + k * z, b.a - c.yaw] : null }); if (dir < 0) hop.step(0); }
  const climbing = dt => { const end = hop.step(dt); Object.assign(b, { x: hop.x, z: hop.z, a: hop.yaw, v: 0, y: end ? null : hop.y }); if (end) hop = null; return end; };
  function sit() { p.rig.play('idle', 0); cabin.group.add(p.rig.group); cabin.guest = true; b = null; said = null; n = 0; gap = 2.5; long = 0; g().ph = 'in'; T0().ev = 1; p.look = 0.4; J.save(); }
  function rise() { const [x, z] = o.beside(-1.32, 0.05); o.scene.add(p.rig.group); cabin.guest = false; b = { x, z, y: null, a: o.car.yaw, v: 0 }; t = i = 0; p.rig.play('idle', 0); climb(-1); }
  function end(k, now = false) { hop?.stop(); hop = null; for (const r of [room('baytar'), room('laleev')]) if (r) r.force = false; if (p.rig?.group?.parent && p.rig.group.parent !== o.scene) o.scene.add(p.rig.group); cabin.guest = false; b = null; p.ride = null; if (g()) g().ph = k; if (p.rig?.group) people.place(p, k === 'done' ? 1 : 0); p.met = true; J.save(); }
  function bye() { const T = T0(); T.yol = (T.yol || 0) + 1; if (T.yol <= 2) T.isti = (T.isti || 0) + 1; const K = T.yol === 1 ? BYE.new : o.love() ? BYE.love : BYE.warm; o.say(L, K[T.yol % K.length], 6); }
  function pick() { const T = T0(), N = T.yolda ||= {}, W = J.weather(), q = W === 'storm' && T.yol ? null : TALKS.find(k => !N[k.id] && k.lv <= o.bond()); if (q) { N[q.id] = 1; return q.l; } const K = W === 'storm' ? SMALL.storm : J.G.hour > 19.5 ? SMALL.night : SMALL.day; return [[L, K[(T.yol || 0) % K.length]]]; }

  function tick1(dt) {
    const k = ph(), r = p.rig, G = r.group; if (!['out', 'in', 'walk'].includes(k)) return end(k); G.visible = true; if (hop) { p.t += dt; if (climbing(dt) && k === 'out') sit(); return; } t += dt; p.t += dt;
    if (k === 'out') {
      const R = room('baytar'); near(R); if (i < OUT.length) { if (go(toWorld(R, ...OUT[i]), dt) < 0.18) i++; if (i === OUT.length) side = inCar()[1] < 0 ? -1 : 1; if (t > 26) i = OUT.length; return; }
      const d = Math.hypot(o.car.x - b.x, o.car.z - b.z); if (d > 70) { end('wait'); if (!warned) { warned = true; o.send('Getdin? Mən hələ klinikadayam.'); } return; }
      if (o.car.speed > 0.8 || d > 24) { stand(dt); if (!held && d > 6) { held = true; o.say(L, 'Məni də gözlə!', 2.5); } t = Math.min(t, 20); return; }
      const w = round(-1); if (w) { go(w, dt); if (t > 46) { o.door(); sit(); } return; } if (go(o.beside(-1.34, -0.75), dt) < 0.12 || t > 46) climb(1);
    } else if (k === 'in') {
      if (G.parent !== cabin.group) return sit(); G.position.set(SEAT.x, SEAT.y, SEAT.z); G.rotation.set(0, 0, 0); if (!cabin.group.visible) return; const talks = said && gap > 0 && said[n - 1]?.[0] === L;
      r.play('idle', 0); r.step(dt, 0); r.sit(1, SEAT.top, SEAT.far); const want = talks ? 0.85 : t % 17 > 13 ? -0.7 : 0.1; p.look += (want - p.look) * (1 - Math.exp(-dt * 2.4)); r.turn(p.look, 0.4, talks ? Math.sin(p.t * 5.1) * 0.022 + Math.sin(p.t * 2.3) * 0.03 : 0);
      G.updateWorldMatrix(true, false); r.hold(1, A.set(0.07, SEAT.top + 0.17, -0.12).applyMatrix4(G.matrixWorld), B.set(-0.07, SEAT.top + 0.17, -0.14).applyMatrix4(G.matrixWorld));
    } else if (k === 'walk') {
      const R = room('laleev'); near(R); if (t < 0.5) { stand(0); return; } const w = i === 0 && round(toGate()); if (w) { go(w, dt); if (t < 14) return; }
      if (i < HOME.length) { if (go(toWorld(R, ...HOME[i]), dt) < 0.2) i++; if (t > 45 || Math.hypot(o.foot.on ? o.foot.x - b.x : o.car.x - b.x, o.foot.on ? o.foot.z - b.z : o.car.z - b.z) > 90) i = 9; return; }
      const e = wrap(R.ry - b.a); if (Math.abs(e) > 0.05 && i < 9) { b.a += T.clamp(e, -3.5 * dt, 3.5 * dt); r.play('walk', 0.25); r.step(dt, 0.6); return put(dt); } r.play('idle', 0.35); end('done');
    }
  }
  // which side of the car her gate is on
  const toGate = () => { const R = room('laleev'), [x, z] = toWorld(R, ...HOME[0]), s = Math.sin(o.car.yaw), c = Math.cos(o.car.yaw); return c * (x - o.car.x) - s * (z - o.car.z) > 0 ? 1 : -1; };
  return {
    get on() { return ph() === 'in'; }, get busy() { return !!p.ride; }, get door() { return !!hop; }, p, // door: she is on the step, the car waits
    // where to drive now, for the strip and the map
    get goal() { const r = g(), h = J.G.hour; return !r ? '' : r.ph === 'in' ? 'laleev' : r.day === J.G.day && (r.ph === 'out' || r.ph === 'wait' && h > r.at - 0.6) ? 'baytar' : ''; },
    // after the game was loaded or we were brought to the garage
    reset(over) { const r = g(); for (const q of [room('baytar'), room('laleev')]) if (q) q.force = false; warned = false; if (p.ride || p.rig?.group && p.rig.group.parent !== o.scene) { const k = ph(); end(k || 'off'); if (r) r.ph = k; } if (!r) return; if (over && r.ph === 'in' || r.ph === 'walk') r.ph = 'done'; if (r.ph === 'out') r.ph = 'wait'; if (r.ph === 'done' && p.rig?.group && r.day === J.G.day) people.place(p, 1); },
    tick(dt) {
      const r = g(), G = J.G; p.stay = !!r && r.day === G.day && r.ph === 'wait'; p.away = !!r && r.day === G.day && r.ph === 'done'; const H = room('laleev'); if (H) H.lock = !(p.spot === 1 && p.here) && !p.ride && o.foot.room !== H; if (!r || o.state() !== 'drive') return;
      if (r.day !== G.day && r.ph !== 'done') { if (p.ride) end('done'); else r.ph = 'done'; return; }
      if (r.ph === 'wait') {
        if (G.hour < r.at) return; const s = J.stop('baytar'), here = Math.hypot(o.car.x - s.x, o.car.z - s.z) < 24;
        if (!r.told) { r.told = 1; if (!here) o.send(J.weather() === 'storm' ? 'Qurtardım. Tələsmə, içəridə gözləyirəm.' : 'Qurtardım. Paltomu geyinirəm.'); }
        if (G.hour > r.at + 1.5) { r.ph = 'off'; T0().gelmedi = (T0().gelmedi || 0) + 1; o.send(o.love() ? 'Gəlmədin, narahat oldum. Piyada getdim, evdəyəm. Yaz mənə.' : 'Deyəsən, işin çıxdı. Piyada getdim, narahat olma.'); r.ph = 'done'; if (p.rig?.group && o.foot.room !== p.room) people.place(p, 1); J.save(); return; }
        if (here && o.car.speed < 0.6 && p.rig?.group && p.here && p.spot === 0 && !p.job && !p.tea && !p.ride) { begin(); r.ph = 'out'; o.say(L, o.foot.room === p.room ? 'Paltomu götürdüm. Gedək.' : 'Gəlirəm!', 2.5); J.save(); }
      } else if (r.ph === 'in') {
        if (!p.rig?.group) { people.load(p); return; } if (p.ride !== tick1) { p.ride = tick1; p.c.off = true; t = 0; sit(); }
        const s = stop(), d = Math.hypot(o.car.x - s.x, o.car.z - s.z); if (d < 13 && o.car.speed < 0.6 && !o.foot.on) { r.ph = 'walk'; rise(); bye(); J.save(); return; }
        // the talk begins once we roll, line after line
        if (o.foot.on || !o.quiet() && !said) return; long += dt; if (long > 95 && !r.late && said === false) { r.late = 1; o.say(L, 'Yolu uzatdın? Desən ki azmısan, inanmaram.', 4.5); return; }
        if (said === null) { if (o.car.speed > 3 && (gap -= dt) < 0) { said = pick(); n = 0; gap = 0; } return; } if (said && (gap -= dt) <= 0) { if (n >= said.length) { said = false; return; } const [w, x] = said[n++]; gap = 2.4 + x.length * 0.055; o.say(w, x, gap); }
      }
    },
  };
}
