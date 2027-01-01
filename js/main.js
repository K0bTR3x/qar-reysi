// Game loop, input, cameras, HUD and sound.
import * as THREE from 'three';
import * as T from './track.js';
import { makeSky, installSoftShadows, SUN } from './sky.js';
import { buildWorld, LOD, FX, TIME, Mirror } from './world.js';
import { LOOK, INSIDE, wearLook, Car, Tracks, Particles, autopilot } from './car.js';
import { Post } from './post.js';
import { bakeTextures, bakeTrees } from './bake.js';
import { ENV, WEATHER, applyEnv } from './env.js';
import * as J from './trip.js';
import { drawMap, pathOf, MAP } from './map.js';
import { FOOT, thick } from './town.js';
import { ROOMS, LIFT, toWorld, through, floorAt, roomAt, indoors, roomTick } from './room.js';
import { makeIntro } from './intro.js';
import { makeRadio, STATIONS } from './radio.js';
import { buildCabin } from './cabin.js';
import { makeDog } from './dog.js';
import { makeWalker } from './dogwalk.js';
import { makePerson, push, inHouse } from './person.js';
import { makePeople } from './npc.js';
import { makeTea } from './tea.js';
import { makeMeal } from './meal.js';
import { CAY, EVDE, GULNAR, NAHAR, KETE } from './words.js';
import { makeHerd } from './cow.js';
import { makeTalk } from './talk.js';
import { makePhone } from './phone.js';
import { makeSms } from './sms.js';
import { makeRide } from './ride.js';
import { makeSeat, SPOT } from './seat.js';
import { drawPaper } from './paper.js';
import { dress, dressSettings, makeBag, slotCard, BOARDS } from './board.js';
import * as EV from './needs.js';
import { makeVases, buyFlower } from './flowers.js';
import { makeCargo, makeCarMenu, HOLD } from './cargo.js';
import { makeLot, bars } from './lot.js';
import { CARS } from './mods.js';
import { makeModMenu } from './mods.js';
import { makeMotor, IDLE } from './motor.js';
import { cargoIcon, uiIcon, portrait, facets } from './art.js';

const $ = id => document.getElementById(id), { clamp, lerp } = T;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('qar-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('qar-' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const EFFECTS = [['ao', 'Künc kölgələri'], ['shadow', 'Yumşaq kölgələr'], ['refl', 'Buzda və suda əks'], ['part', 'Qar və palçıq hissəcikləri'], ['vol', 'Duman işığı'], ['tone', 'Rəng tonu'], ['rim', 'Danışa biləcəyiniz adamın konturu'], ['blur', 'Hərəkət bulanıqlığı']];
// Player settings, kept between visits
const DEF = { mouse: 35, invY: false, back: true, steer: 100, fov: 0, dist: 100, vol: 70, fps: true, map: true, sub: true, subSize: 'm', subBold: false, subName: true, subNS: 'b', subNC: true, subBg: 'half', radioVol: 55 };
const SET = { ...DEF, ...store.get('set', {}) };
const on = { ...Object.fromEntries(EFFECTS.map(([k]) => [k, k !== 'blur'])), ...store.get('fx', {}) };

for (const [k, v] of Object.entries({ case: facets(360, 680, 62, ['#3a4b5c', '#2c3b4a', '#223040'], 5), panel: facets(520, 900, 120, ['#20384c', '#1b3042', '#152636'], 9), title: facets(900, 260, 70, ['#ffffff', '#dff0fa', '#a9d3ea'], 4), tag: facets(520, 90, 60, ['#20384c', '#1a2f41'], 2) })) document.documentElement.style.setProperty('--f-' + k, v);
dress(); document.querySelectorAll('[data-ui]').forEach(e => { e.innerHTML = uiIcon(e.dataset.ui); });
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;

const voidCam = new THREE.PerspectiveCamera(1, 1, 0.1, 0.2), voidRT = new THREE.WebGLRenderTarget(4, 4); voidCam.position.y = 5000; voidCam.updateMatrixWorld();

const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.25, 1800);
const tick = (t, p) => { $('step').textContent = t; $('load').querySelector('i').style.setProperty('--p', p * 100 + '%'); return new Promise(r => setTimeout(r, 20)); };

// near models and their far pictures: broad old spruce, tall slim one, sparse one, young one
const SPRUCES = [
  { h: 13.5, from: 0.06, levels: 25, per: 6.4, width: 3.5, droop: 0.52, trunk: 0.24, seed: 3, shape: 0.80 }, { h: 17, from: 0.08, levels: 30, per: 5.6, width: 3.0, droop: 0.62, trunk: 0.25, seed: 9, shape: 0.72 },
  { h: 14.5, from: 0.16, levels: 21, per: 5.0, width: 2.9, droop: 0.50, trunk: 0.21, seed: 21, shape: 0.62 }, { h: 6.4, from: 0.03, levels: 17, per: 6.0, width: 2.1, droop: 0.36, trunk: 0.11, seed: 33, shape: 0.85 }];
let lot, pup, walker, foot, people, tea, meal, ride, seat, cabin, world, car, model, tracks, parts, post, mirror, sky;
// Integrated graphics get a lighter baseline; everything else starts at full quality
const GPU = (() => { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; })();
const WEAK = !/NVIDIA|GeForce|RTX|Radeon (RX|Pro)|Arc\(TM\) [AB]|Apple M/i.test(GPU);
const Q = { mode: store.get('q', 'auto'), scale: 1 };
const startScale = () => WEAK ? clamp(Math.sqrt(500000 / Math.min(1.3e6, innerWidth * innerHeight * Math.min(devicePixelRatio || 1, 2) ** 2)), 0.6, 1) : 0.8; // share of the output resolution rendered in 3D
Q.scale = startScale();

const SMX = WEAK ? 1280 : 3072, SMY = WEAK ? 768 : 2048;
const SX = WEAK ? 124 : 170, SY = WEAK ? 58 : 76, SD = 420;
installSoftShadows(SX, SY, SD, WEAK);
if (WEAK) LOD.shadow = 95;
async function boot() {
  try { await Promise.race([document.fonts.load('800 60px "Sofia Sans Extra Condensed"', 'Əəğş'), new Promise(r => setTimeout(r, 1500))]); } catch {}
  await tick('Səma və dağlar çəkilir', 0.08); sky = makeSky(renderer, scene, TIME, !WEAK);
  await tick('Qar, palçıq və ağaclar hazırlanır', 0.18); const tex = bakeTextures(renderer, WEAK ? 2 : 8), trees = bakeTrees(renderer, SPRUCES); world = await buildWorld(scene, tick, tex, trees);
  const sun = world.sun, sc = sun.shadow.camera; sc.left = -SX / 2; sc.right = SX / 2; sc.top = SY / 2; sc.bottom = -SY / 2; sc.near = 1; sc.far = SD; sun.shadow.mapSize.set(SMX, SMY); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  await tick('Maşın hazırlanır', 0.92);
  lot = makeLot(scene, J); model = lot.cars.niva; cabin = buildCabin(model.body); pup = makeDog(); pup.size(0.62); pup.collar(false); pup.group.visible = false; scene.add(pup.group); walker = makeWalker(); walker.group.visible = false; walker.group.traverse(q => { if (q.isMesh && q.material.isMeshStandardMaterial) indoors(q.material); }); scene.add(walker.group); foot = makePerson(scene); foot.onStep = stepSound; people = makePeople(scene, renderer); people.free = p => { const j = J.G.job; return (p.id === chat.quiet || chat.had.has(p.id)) && !(j && (!j.on && j.from === p.id || onTable() && j.to === p.id)); }; tea = makeTea(scene); meal = makeMeal(scene); seat = makeSeat({ get model() { return model; }, cabin, beside, yaw: () => car.yaw, ground: (x, z) => floorAt(x, z) ?? T.surface(x, z), sound: k => k === 'step' ? stepSound(false, 1) : k === 'open' ? (thud(0, 1300, 0.12), thud(0.07, 380, 0.16)) : (thud(0, 165, 0.75), thud(0.03, 1100, 0.12)) }); ride = makeRide({ J, people, seat, get car() { return car; }, cabin, scene, beside, say, foot, door, send: t => sms.push('baytar', t), state: () => state, quiet: () => subT <= 0, bond: () => hearts('baytar'), love: () => [J.G.told?.baytar?.hiss, J.G.told?.baytar?.gozle].includes('sevgi') }); herd = makeHerd(scene, ROOMS.find(r => r.id === 'tovle')); for (const r of ROOMS) { r.onOpen = () => { if (state === 'drive' && foot.on) creak(r, true); }; r.onShut = () => { if (state === 'drive' && foot.on) creak(r, false); }; } cargo = makeCargo(scene); goods = { erzaq: makeCargo(scene, ['erzaq']), odun: makeCargo(scene, ['odun']) }; hangList(); car = new Car(model); tracks = new Tracks(scene); parts = new Particles(scene, WEAK ? 3800 : 7000); post = new Post(renderer); mirror = new Mirror();
  J.load(); resize(); addEventListener('resize', resize); applyFx();
  await tick('Şeyderlər yığılır', 0.97);
  startAttract(); last = performance.now();
  // the first frame, still behind the loading screen, also draws the cabin, so its shaders are ready before anyone looks inside
  warm = true; const culled = []; cabin.group.traverse(o => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } }); frame(last); warm = false; parked = ''; worn = null; for (const o of culled) o.frustumCulled = true;
  requestAnimationFrame(loop);
  $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 650);
}

let pending = false; // resolution changes are applied at the start of a frame, never after it was drawn
function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  let pr = Math.min(devicePixelRatio || 1, 2); pr = Math.min(pr, Math.sqrt((WEAK && Q.mode !== 'high' ? 1.3e6 : 4.2e6) / (w * h)));
  const W = Math.round(w * pr), H = Math.round(h * pr); if (canvas.width !== W || canvas.height !== H) { renderer.setPixelRatio(1); renderer.setSize(W, H, false); post.output(W, H); }
  cam.view = null; cam.aspect = w / h; cam.updateProjectionMatrix(); internal();
}
function internal() {
  const light = Q.mode === 'low' || (Q.mode === 'auto' && WEAK), k = Q.mode === 'low' ? 0.5 : Q.mode === 'high' ? 0.85 : Q.scale, w = Math.round(post.ow * k), h = Math.round(post.oh * k);
  post.size(w, h, light ? 3 : 2); const m = light ? 0.45 : 0.6; mirror.rt.setSize(Math.round(w * m), Math.round(h * m));
  LOD.near = light ? 46 : 95; LOD.far = light ? 340 : 620; LOD.proxy = light ? 170 : 260;
}

// ---------- Effects ----------
const list = $('list');
list.innerHTML = EFFECTS.map(([k, n]) => `<li><label><input type="checkbox" id="fx-${k}">${n}</label></li>`).join('');
EFFECTS.forEach(([k]) => $('fx-' + k).addEventListener('change', e => { on[k] = e.target.checked; store.set('fx', on); applyFx(); }));
function applyFx() { EFFECTS.forEach(([k]) => { $('fx-' + k).checked = on[k]; FX[k].value = +on[k]; }); }
const QN = { auto: 'avto', high: 'yüksək', low: 'aşağı' };
const qText = () => { $('bQ').textContent = QN[Q.mode]; }; qText();
$('bQ').onclick = () => { Q.mode = { auto: 'high', high: 'low', low: 'auto' }[Q.mode]; Q.scale = startScale(); store.set('q', Q.mode); qText(); resize(); };

// ---------- Input ----------
const key = {}, K = { KeyW: 'gas', KeyS: 'brake', KeyA: 'left', KeyD: 'right', Space: 'hand', ShiftLeft: 'run', ShiftRight: 'run' };
// V walks through the views; the names appear for a moment
const CAMS = ['Yaxın arxa', 'Uzaq arxa', 'Kapot', 'Kino', 'Salon'], ORDER = [0, 1, 2, 4, 3]; let vHold = 0;
function nextCam(m = ORDER[(ORDER.indexOf(camMode) + 1) % ORDER.length]) { camMode = m; snap = true; cine.t = 99; store.set('cam', m); toast('Baxış: ' + CAMS[m], 1.4); }
// things within reach of the driver
let news0 = -9;
function cabinKey(c) {
  if (c === 'Digit1') { const n = radio.st + 1 < STATIONS.length ? radio.st + 1 : -1; radio.set(n); store.set('radio', n); toast(n < 0 ? 'Radio söndü' : `Radio: ${STATIONS[n].name}, ${STATIONS[n].freq}`, 1.6); }
  if (c === 'Digit2' || c === 'Digit3') { SET.radioVol = clamp(SET.radioVol + (c === 'Digit3' ? 10 : -10), 5, 100); store.set('set', SET); toast(`Radionun səsi: ${SET.radioVol}%`, 1.2); }
  if (c === 'Digit4') { J.G.heat = (J.G.heat + 1) % 4; toast('Maşının peçi: ' + ['söndü', 'zəif', 'orta', 'güclü'][J.G.heat], 1.4); }
  if (c === 'Digit5' || c === 'Digit6') {
    const d = c === 'Digit6'; if (d && !J.G.dog) return; if (d && ride.on) return toast('İt arxada oturub, Lalə yanınızdadır', 1.8); if (camMode !== 4) return toast(d ? 'İti sığallamaq üçün salona keçin: V' : 'Qəhvə içmək üçün salona keçin: V', 1.8);
    if (!d && !J.G.cup) return toast('Stəkan boşdur. Qəhvəni «Ocaq»da doldururlar', 2); if (d && car.speed > 14) return toast('Bu sürətdə əlinizi sükandan çəkməyin', 1.8);
    if (cabin.act(d ? 'dog' : 'cup') && !d) { J.sip(); J.save(); }
  }
}
// rain and wet snow: the wipers start by themselves, the drops drum on the roof
let rainG = null; const WXS = { Aydın: 'hava açılır', 'Qar yağır': 'qar başlayır', Yağış: 'yağış başlayır', 'Sulu qar': 'sulu qar başlayır', Duman: 'duman çökür', Çovğun: 'çovğun gəlir' };
function weatherTick(dt) {
  const r = ENV.W.rain || 0, sn = clamp((ENV.W.snow - 0.45) / 0.55), wet = Math.max(r, sn * 0.8), on = state === 'drive' && !paused; if (on) cabin.wipe(dt, wet, r > 0.02 ? sn * 0.6 : 1, ENV.uLum.value, camMode === 4, J.G.engine);
  if (!A || (!rainG && r < 0.02)) return; if (!rainG) { const c = A.c, b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0), s = c.createBufferSource(), f = c.createBiquadFilter(); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.25 + (Math.random() > 0.998 ? Math.random() - 0.5 : 0); s.buffer = b; s.loop = true; f.type = 'lowpass'; rainG = c.createGain(); rainG.gain.value = 0; rainG.f = f; s.connect(f).connect(rainG).connect(c.destination); s.start(); }
  const t = A.c.currentTime; rainG.f.frequency.setTargetAtTime(camMode === 4 ? 1100 : 3800, t, 0.2); rainG.gain.setTargetAtTime(on && !document.hidden ? r * SET.vol / 100 * (camMode === 4 ? 0.22 : 0.13) : 0, t, 0.3);
}
// The puppy waits by the road after the second delivery. It is there once and never comes back as a repeat.
let pupT = 0, pupSeen = false;
function pupTick(dt) {
  const G = J.G, g = pup.group, m = me(); if (run) return; if (G.dog || G.trips < 2) { g.visible = false; pupT = 0; return; }
  if (!g.visible) {
    pupT += dt; if (pupT < 6 || car.speed < 6 || car.off > 6) return; const i = car.idx, dir = Math.sin(car.yaw) * T.TX[i] + Math.cos(car.yaw) * T.TZ[i] < 0 ? -1 : 1, a = T.adv(i, dir * 75); // points stand 2 m apart
    if (T.TWN[a] > 0.05 || Math.abs(a - i) < 70 || T.lakeDist(T.RX[a], T.RZ[a]) < 1.6) return; const x = T.RX[a] - T.TZ[a] * 4.7 * dir, z = T.RZ[a] + T.TX[a] * 4.7 * dir; // the right-hand verge
    if (J.STOPS.some(s => Math.hypot(s.x - x, s.z - z) < 32)) return; g.position.set(x, T.surface(x, z) + 0.01, z); g.visible = true; pupSeen = false;
  }
  const dx = m.x - g.position.x, dz = m.z - g.position.z, d = Math.hypot(dx, dz); g.rotation.y = Math.atan2(dx, dz); pup.update(dt, { pet: 0, face: 0, stare: true, cold: true });
  if (!pupSeen && d < 75) { pupSeen = true; say('Sən', 'Yolun kənarında nəsə tərpənir...', 4); } if (d > 240) { g.visible = false; pupT = 0; } // missed: it turns up again further on
  if (d < (foot.on ? 3 : car.speed > 3 ? 40 : 11) && !near && prompt !== 'in' && prompt !== 'help' && prompt !== 'back') { prompt = foot.on || car.speed < 3 ? 'pup' : ''; const h = $('hint'); h.hidden = false; h.textContent = prompt ? (isTouch ? '' : 'F: ') + 'küçüyü götür' : 'Küçük: dayanın'; }
}
function pupIn() { J.G.dog = 1; run = 0; walker.group.visible = false; bark(); if (!J.G.job) J.G.way = 'baytar'; J.save(); say('Sən', J.G.job ? 'Donmusan ki... Gəl, maşın istidir. Yükü verim, sonra səni baytara aparım.' : 'Donmusan ki... Gəl, maşın istidir. Gedək baytara, sənə baxsın.', 6); if (camMode !== 4) nextCam(4); }
// It gets up and trots to the passenger door by itself.
let run = 0, spot = null, goal = null, doing = 0, legs = 0; const grown = () => Math.min(0.86, 0.62 + 0.008 * Math.max(0, J.G.trips - 2));
function takePup() { const p = pup.group; if (foot.on) { J.G.dog = 1; heel(p.position.x, p.position.z, p.rotation.y); p.visible = false; bark(); if (!J.G.job) J.G.way = 'baytar'; J.save(); $('hint').hidden = true; return say('Sən', J.G.job ? 'Donmusan ki... Gəl, maşın istidir. Yükü verim, sonra səni baytara aparım.' : 'Donmusan ki... Gəl, maşın istidir. Gedək baytara, sənə baxsın.', 6); } run = 0.001; walker.group.position.copy(p.position); walker.group.rotation.y = p.rotation.y; walker.size(0.62); walker.collar(false); walker.play('idle', 0.01); legs = 0; p.visible = false; walker.group.visible = true; $('hint').hidden = true; bark(); }
let pace0 = 0; // the speed it wants while it follows us
function dogGo(x, z, gait, dt, own = 0) { // walks towards a point, returns the distance left
  const g = walker.group, dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz); let a = Math.atan2(dx, dz) - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += clamp(a, -dt * 3.2, dt * 3.2);
  const v = (own || walker.pace(gait)) * clamp(1.15 - Math.abs(a), 0.3, 1); legs += (v - legs) * (1 - Math.exp(-dt * 5)); walker.play(gait, 0.25); g.position.x += Math.sin(g.rotation.y) * legs * dt; g.position.z += Math.cos(g.rotation.y) * legs * dt; return d;
}
const beside = (l, f) => { const s = Math.sin(car.yaw), c = Math.cos(car.yaw); return [car.x + c * l + s * f, car.z - s * l + c * f]; }; // metres to the left and ahead of the car
const YARD = [[1.95, 1.9], [1.45, 2.7], [1.95, 3.1], [0.65, 3.0], [1.45, 3.6]]; // the part of the yard that the stop screen leaves in view
// the dog keeps close to us while we walk: it catches up, slows down, sits when we stand about
let lazy = 0, gait0 = '', stop0 = 0, side0 = 1, skirt = 0; // skirt: seconds left of walking round something
function heel(x, z, yaw) { const g = walker.group; g.position.set(x, 0, z); g.rotation.y = yaw; walker.size(grown()); walker.play('idle', 0.01); legs = lazy = stop0 = skirt = 0; gait0 = ''; g.visible = true; }
function heelTick(dt) {
  const g = walker.group, a = foot.yaw, way = through(g.position, foot), x = way ? way[0] : foot.x + Math.sin(a) * 0.25 - Math.cos(a) * 1.0, z = way ? way[1] : foot.z + Math.cos(a) * 0.25 + Math.sin(a) * 1.0, far = Math.hypot(foot.x - g.position.x, foot.z - g.position.z), d = Math.hypot(x - g.position.x, z - g.position.z); walker.collar(J.G.dog > 1);
  if (far > 30 || foot.room && far > 4.5 && stop0 > 1.5) heel(x, z, a); // it was lost behind a house
  if (gait0 ? d > 0.35 && (foot.speed > 0.2 || far > 1.6) : foot.speed > 0.4 ? d > 0.8 : far > 2.6) {
    const want = Math.max(0.4, foot.speed + (d - 0.4) * 1.1), w = walker.pace('walk') * 1.5, q = walker.pace('trot') * 2; gait0 = want > q * (gait0 === 'run' ? 1 : 1.2) ? 'run' : want > w * (gait0 === 'trot' ? 0.8 : 1) ? 'trot' : 'walk'; pace0 = Math.min(want, walker.pace(gait0) * 2); lazy = 0;
    if (skirt > 0) { skirt -= dt; const b = Math.atan2(x - g.position.x, z - g.position.z) + side0 * 1.25; dogGo(g.position.x + Math.sin(b) * 3, g.position.z + Math.cos(b) * 3, gait0, dt, pace0); } else dogGo(x, z, gait0, dt, pace0);
  } else { gait0 = ''; legs *= Math.exp(-dt * 8); g.position.x += Math.sin(g.rotation.y) * legs * dt; g.position.z += Math.cos(g.rotation.y) * legs * dt; const was = lazy; lazy += dt; if (!was) walker.play('idle', 0.3); else if (was < 4 && lazy >= 4) walker.play('sit', 0.5); else if (was < 26 && lazy >= 26) { walker.play('shake', 0.4); } else if (lazy > 26 + walker.length('shake')) { walker.play('idle', 0.4); lazy = 0.1; } }
  const p = { x: g.position.x, z: g.position.z }, hit = push(p, 0.22, car); // against a wall or the car: go round it, the other way if that did not help
  if (gait0 && hit) { stop0 += dt; if (stop0 > 0.25 && skirt <= 0) { const b = Math.atan2(x - p.x, z - p.z), w = s => { const q = { x: p.x + Math.sin(b + s * 1.25) * 1.2, z: p.z + Math.cos(b + s * 1.25) * 1.2 }; return Math.hypot(q.x - x, q.z - z) + (push(q, 0.22, car) ? 3 : 0); }; side0 = stop0 > 2.5 ? -side0 : w(1) < w(-1) ? 1 : -1; if (stop0 > 2.5) stop0 = 0.3; skirt = 0.7; } } else if (skirt <= 0) stop0 = Math.max(0, stop0 - dt * 0.5); const px = p.x - foot.x, pz = p.z - foot.z, pd = Math.hypot(px, pz); if (pd < 0.5 && pd > 1e-3) { p.x += px / pd * (0.5 - pd); p.z += pz / pd * (0.5 - pd); } g.position.x = p.x; g.position.z = p.z;
  let t = Math.atan2(foot.x - p.x, foot.z - p.z) - g.rotation.y; t = Math.atan2(Math.sin(t), Math.cos(t)); g.position.y = (floorAt(p.x, p.z) ?? T.surface(p.x, p.z)) + 0.005; walker.update(dt, { speed: legs, look: gait0 ? 0 : clamp(t, -0.9, 0.9) });
}
function walkTick(dt) {
  const g = walker.group; if (foot.on) { if (J.G.dog && g.visible) heelTick(dt); return; }
  if (run) { run += dt; const [x, z] = beside(-1.35, 0.1), d = run > 0.5 ? dogGo(x, z, 'trot', dt) : 9; if (d < 0.35 || run > 9 || car.speed > 3 || state !== 'drive') return pupIn(); }
  else if (state === 'stop' && J.G.dog) { // out of the car while we are parked
    const free = YARD.map(p => beside(...p)).filter(p => !blocked(...p)); if (!free.length) { g.visible = false; return; }
    if (spot !== J.G.at) { spot = J.G.at; const p = free[0]; g.position.set(p[0], 0, p[1]); g.rotation.y = car.yaw + 0.6; walker.size(grown()); walker.play('idle', 0.01); doing = 2.5; goal = null; legs = 0; } walker.collar(J.G.dog > 1); g.visible = true;
    if (goal) { if (dogGo(goal[0], goal[1], goal[2], dt) < 0.3) { goal = null; legs = 0; const k = ['idle', 'alert', 'sit', 'sit', 'shake', 'scratch'][Math.random() * 6 | 0]; walker.play(k, 0.45); doing = k === 'shake' || k === 'scratch' ? walker.length(k) : 3 + Math.random() * 5; } }
    else if ((doing -= dt) < 0) { const far = free.filter(p => Math.hypot(p[0] - g.position.x, p[1] - g.position.z) > 0.8); if (walker.clip === 'shake' || walker.clip === 'scratch') { walker.play('idle', 0.4); doing = 1.5; } else if (far.length) goal = [...far[Math.random() * far.length | 0], Math.random() < 0.35 ? 'trot' : 'walk']; else doing = 3; }
  } else { spot = null; g.visible = false; return; }
  g.position.y = T.surface(g.position.x, g.position.z) + 0.005; walker.update(dt, { speed: legs, look: goal || run ? 0 : Math.sin(TIME.value * 0.5) * 0.5 });
}
function bark() { if (!A) return; const c = A.c, t0 = c.currentTime + 0.1; for (const w of [0, 0.24]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), t = t0 + w; o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t); o.frequency.linearRampToValueAtTime(620, t + 0.04); o.frequency.exponentialRampToValueAtTime(260, t + 0.13); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 1.2; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16 * SET.vol / 100, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.connect(f).connect(g).connect(c.destination); o.start(t); o.stop(t + 0.18); } }
// Aylin reads the weather from the station on the hill
function radioTick(dt) {
  radio.update(state === 'drive' && !paused && !document.hidden && J.G.engine ? SET.radioVol / 100 * SET.vol / 100 * 1.5 : 0, foot.on ? (J.G.win ? 0.55 : 0.30) * clamp(1 - Math.hypot(foot.x - car.x, foot.z - car.z) / 22) : camMode === 4 || camMode === 2 ? 1 : 0.45);
  if (state !== 'drive' || !radio.on || !J.G.engine || (foot.on && Math.hypot(foot.x - car.x, foot.z - car.z) > 15)) return; const h = J.G.day * 24 + J.G.hour; if (h - news0 < 3 || subT > 0 || near?.id === 'meteo') return; /* not while we stand at her door */ const first0 = news0 < 0; news0 = h; if (first0) { news0 = h - 2.6; return; }
  const f = J.forecast(), n = J.G.hour >= 18 || J.G.hour < 5, t = Math.round(ENV.temp), nx = f[1], hi = n ? 'Axşamınız xeyir' : J.G.hour < 11 ? 'Sabahınız xeyir' : 'Günortanız xeyir';
  const line = `${hi}, meteostansiyadan Aylindir. ${f[0].name}, ${t} dərəcə.` + (nx ? ` ${Math.max(1, Math.round(nx.in))} saata ${WXS[nx.name]}.` : '') + (J.weather() === 'storm' ? ' Yola çıxmayın.' : n ? ' Yoldasınızsa, tələsməyin.' : ''); const T0 = J.G.told?.meteo, hail = T0?.tanis && !T0.salam; if (hail) T0.salam = 1; say('Aylin', line + (hail ? ' Bir də yoldakı tək faraya salam.' : ''), hail ? 9 : 7, false); radio.talk(hail ? 9 : 7);
}
const canPhone = () => !carMenu.on && !$('load') && ((state === 'drive' && (!paused || held)) || state === 'stop');
addEventListener('keydown', e => {
  const c = e.code; if (state === 'work') { e.preventDefault(); if (work.kind === 'swap' || work.kind === 'ride') return; if (work.kind === 'look') return lookKey(e); if (work.kind === 'camp') { if (/^(KeyF|Space|Enter|Escape)$/.test(c) && !e.repeat && work.ph === 1) work.t = 9; return; } if (work.kind === 'mod') { if (c === 'KeyA' || c === 'ArrowLeft') work.vr = -1; else if (c === 'KeyD' || c === 'ArrowRight') work.vr = 1; else if (modMenu.on) modMenu.key(e); return; } if (/^(KeyF|Space|Enter|Escape)$/.test(c) && !e.repeat && work.ph === 1 && work.t > 1) work.t = Math.max(work.t, WORK - 0.6); return; } if (state === 'tea') { if (/^(KeyF|Space|Enter|Escape)$/.test(c) && !e.repeat) { e.preventDefault(); if (tea.s?.t > 0.6) tea.hurry(); } return; } if (state === 'meal') { if (/^(KeyF|Space|Enter|Escape)$/.test(c) && !e.repeat) { e.preventDefault(); if (meal.s?.p) meal.hurry(); else if (meal.leave()) $('black').classList.add('on'); } return; } if (state === 'talk') { if (talk.key(e)) e.preventDefault(); return; } if (!$('pause').hidden) return pauseKey(e); if (carMenu.on && carMenu.key(e)) { e.preventDefault(); return; } if (phone.app && phone.key(e)) { e.preventDefault(); return; } if (state === 'menu' && !phone.app && !$('load')) return menuKey(e);
  if (K[c] && state === 'drive' && !paused) { key[K[c]] = 1; e.preventDefault(); return; }
  if (e.repeat) return;
  if (c === 'ArrowUp' && canPhone()) { e.preventDefault(); return phone.open('home'); }
  const tab = { KeyJ: note.id ? 'chat:' + note.id : 'msgs', KeyM: 'map', KeyO: 'set', KeyK: 'camera', KeyI: 'bag' }[c]; if (tab && canPhone()) return phone.toggle(tab);
  if (state === 'drive' && !paused) { if (c === 'KeyF') pressF(); if (c === 'KeyG' && !hop && (foot.on ? byCar() : !pull)) openCar(); if (!foot.on) { if (c === 'KeyR') recover(); if (c === 'KeyH') engine(); cabinKey(c); } else if (c === 'KeyV' && !shooting()) { foot.far = !foot.far; toast(foot.far ? 'Baxış: uzaqdan' : 'Baxış: yaxından', 1.4); } } if (c === 'KeyV' && state === 'drive' && !shooting() && !foot.on) { clearTimeout(vHold); vHold = setTimeout(() => { vHold = 0; if (state === 'drive') nextCam(4); }, 380); } // a longer press goes straight to the seat
  if (!phone.app && (c === 'KeyP' || c === 'Escape')) pause();
});
addEventListener('keyup', e => { if (e.code === 'KeyF') freeF(); if (e.code === 'KeyV' && vHold) { clearTimeout(vHold); vHold = 0; if (state === 'drive') nextCam(); } if (K[e.code]) key[K[e.code]] = 0; }); addEventListener('blur', () => { for (const k in key) key[k] = 0; });
const isTouch = matchMedia('(pointer:coarse)').matches; if (isTouch) document.body.classList.add('touch');
$('touch').querySelectorAll('button').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { key[k] = 1; e.preventDefault(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { key[k] = 0; }); });
const inp = { steer: 0, gas: 0, brake: 0, hand: false };
function readInput(dt) {
  let s = (key.left ? 1 : 0) - (key.right ? 1 : 0), g = key.gas ? 1 : 0, b = key.brake ? 1 : 0, h = !!key.hand;
  const p = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (p) { if (Math.abs(p.axes[0]) > 0.12) s = -p.axes[0]; g = Math.max(g, p.buttons[7]?.value || 0); b = Math.max(b, p.buttons[6]?.value || 0); h ||= !!p.buttons[0]?.pressed; }
  const q = (s ? 5 : 8) * SET.steer / 100; inp.steer += clamp(s - inp.steer, -q * dt, q * dt); inp.gas = g; inp.brake = b; inp.hand = h; return inp;
}

// ---------- Trip state ----------
let state = 'menu', camMode = clamp(store.get('cam', 0) | 0, 0, 4), snap = true, warm = false, paused = false, msgT = 0, near = null, prompt = '', lastI = 0, stuckT = 0, news = null, saveT = 0;
const az = (n, d = 1) => n.toFixed(d).replace('.', ','), $m = n => Math.round(n) + ' ₼';
const ui = () => { const g = state === 'drive'; $('hud').hidden = !g; $('touch').hidden = !(g && isTouch); $('menu').hidden = state !== 'menu'; $('sheet').hidden = state !== 'stop'; $('tools').hidden = state === 'menu' || state === 'intro' || state === 'talk' || state === 'work' || state === 'tea' || state === 'meal'; if (!g) $('hint').hidden = true; if (state === 'menu') slots(); };
// title: first the name over the town, then the saved games
let sure = 0; const files = v => { $('press').hidden = v; $('files').hidden = !v; if (v) { slots(); $('slots').querySelector(`[data-n="${J.slotNow()}"]`)?.focus({ preventScroll: true }); } };
function slots() { $('slots').innerHTML = Array.from({ length: J.SLOTS }, (_, i) => slotCard(i + 1, J.peek(i + 1), sure === i + 1)).join(''); }
$('menu').addEventListener('click', e => { if (!$('press').hidden) { audioOn(); blip(660, 0.06); files(true); } });
$('slots').addEventListener('click', e => {
  e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; audioOn(); const d = +b.dataset.del; if (d) { if (sure !== d) sure = d; else { J.erase(d); sure = 0; } slots(); return $('slots').querySelector(sure ? `[data-del="${d}"]` : `[data-n="${d}"]`)?.focus(); }
  sure = 0; J.use(+b.dataset.n); ride.reset(); note.t = 0; badge(); if (J.begun()) openStop(J.stop(J.G.at)); else { J.restart(); playIntro(); }
});
function menuKey(e) {
  const c = e.code; if (/^(F\d+|Tab|Alt|Control|Meta|Shift)/.test(c)) return; if (!$('press').hidden) { if (!e.repeat) { e.preventDefault(); $('menu').click(); } return; } if (c === 'Escape') { sure = 0; return files(false); }
  const d = { ArrowUp: -1, ArrowLeft: -1, KeyW: -1, ArrowDown: 1, ArrowRight: 1, KeyS: 1 }[c]; if (!d) return; e.preventDefault(); const L = [...$('files').querySelectorAll('button')], i = L.indexOf(document.activeElement), side = c === 'ArrowLeft' || c === 'ArrowRight', M = side ? L : L.filter(b => !b.classList.contains('del')), at = side ? i : M.indexOf(L[i]?.classList.contains('del') ? L[i - 1] : L[i]); M[(at + d + M.length) % M.length].focus();
}
function startAttract() { getIn(true); shut(); foot.clear(); state = 'menu'; car.reset(8); Object.assign(car, { power: 1, load: 0, drift: 0, wind: 0 }); tracks.clear(); snap = true; $('msg').textContent = ''; ui(); }
function toMenu() { phone.close(); unlock(); paused = leave = false; $('pause').hidden = true; J.load(); ride.reset(); sure = 0; startAttract(); files(true); }
$('toMenu').onclick = toMenu; $('bMenu').onclick = () => { audioOn(); if (phone.app) phone.close(); if (!paused) pause(); };
// a new game begins in the office; grandmother's house comes after it
let intro = null;
function playIntro() {
  document.activeElement?.blur(); state = 'intro'; ui(); if (intro) return;
  intro = makeIntro({ vol: () => SET.vol / 100, say, done() { intro = null; first = true; J.G.begun = true; J.G.at = 'nene'; J.G.way = 'qaraj'; last = performance.now(); openStop(J.stop('nene')); $('sheetIn').querySelector('.go')?.focus({ preventScroll: true }); } });
}
let first = false; // the very first evening at grandmother's
// pause: a small board over the game; the bag, the map and the settings open from it and come back to it
let relock = false, leave = false, freed = 0;
function pauseCard(focus = 'on') {
  const G = J.G, j = G.job, s = near || (state === 'stop' && J.stop(G.at)), place = s ? s.name : T.townDist(me().x, me().z) < 1 ? J.TOWN_NAME : 'Yolda';
  $('pzInfo').innerHTML = `<b>${place}</b><span>Gün ${G.day}, ${J.clock()}</span><span>${$m(G.money)}</span>${j ? `<p>${J.CARGO[j.kind].name}: ${j.on ? `${J.stop(j.to).to} aparılır` : `${J.stop(j.from).from} götürüləcək`}</p>` : ''}`;
  $('pzNote').textContent = leave ? `Oyun son yaddaşdan, «${J.stop(J.peek(J.slotNow())?.at || G.at).name}» dayanacağından davam edəcək.` : ''; $('pause').querySelector('[data-p="menu"]').textContent = leave ? 'Bəli, çıx' : 'Əsas menyu';
  $('pause').hidden = false; $('pause').querySelector(`[data-p="${focus}"]`).focus({ preventScroll: true });
}
function pause() {
  carMenu.close(); if (phone.app || $('load') || (!paused && state !== 'drive' && state !== 'stop')) return; paused = !paused; leave = false; clearKeys();
  if (paused) { relock = document.pointerLockElement === canvas || performance.now() - freed < 100; unlock(); blip(520, 0.05); pauseCard(); }
  else { $('pause').hidden = true; last = performance.now(); if (relock && state === 'drive') try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} }
}
const pauseDo = p => { blip(660, 0.04); if (p === 'on') return pause(); if (p === 'menu') { if (state === 'stop' || leave) return toMenu(); leave = true; return pauseCard('menu'); } leave = false; $('pause').hidden = true; phone.open(p); };
$('pause').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) pauseDo(b.dataset.p); });
function pauseKey(e) {
  const c = e.code; if (/^(F\d+|Tab|Enter|NumpadEnter|Space|Alt|Control|Meta)/.test(c)) return; e.preventDefault(); if (e.repeat && !/^Arrow/.test(c)) return;
  if (c === 'Escape' || c === 'KeyP') { if (performance.now() - freed < 300) return; if (leave) { leave = false; return pauseCard('menu'); } return pause(); }
  const p = { KeyI: 'bag', KeyM: 'map', KeyO: 'set' }[c]; if (p) return pauseDo(p);
  const d = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[c]; if (!d) return; const L = [...$('pause').querySelectorAll('[data-p]')], i = L.indexOf(document.activeElement); L[i < 0 ? 0 : (i + d + L.length) % L.length].focus();
}
// with the mouse held by the game the browser keeps the first Esc to itself, so losing the mouse means pause
let ours = false; document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { ours = false; return; } if (!ours && state === 'drive' && !paused && !phone.app) { freed = performance.now(); pause(); } ours = false; });
// subtitles: story lines always show, remarks on the radio follow the setting
let subT = 0; const VOICE = { Nənə: '#f3bd84', Aylin: '#9fd4e8', Lalə: '#b9d79a', Kamal: '#e3b59a' };
const subHtml = (n, t) => `<span>${SET.subName && n ? `<b style="color:${SET.subNC && VOICE[n] || '#fff'}">${n}:</b> ` : ''}${t}</span>`;
function say(n, t, s = 0, story = true) { if (!story && !SET.sub) return; $('subs').innerHTML = t ? subHtml(n, t) : ''; subT = s; }
let toastT = 0; const toast = (t, s = 3.5) => { $('toast').textContent = t; $('toast').hidden = false; toastT = s; };
const clearKeys = () => { for (const k in key) key[k] = 0; document.activeElement?.blur(); };
// ---------- The winch, the spare wheel and the night in the roof tent ----------
let pull = null; const bogged = () => car.bog > 0.95;
const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 6), new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.7 })), stake = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0xc8641c, roughness: 0.7 })); cable.visible = stake.visible = false; scene.add(cable, stake);
function winch() { const a = car.anchor(); a.y = T.surface(a.x, a.z) + (a.tree ? 0.75 : 0.35); pull = { a, t: 0 }; stake.position.set(a.x, a.y, a.z); stake.visible = !a.tree; clank(true); }
const VA = new THREE.Vector3(), VB = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function winchTick(dt) {
  if (!pull) return; const w = pull, a = w.a; w.t += dt; const dx = a.x - car.x, dz = a.z - car.z, D = Math.hypot(dx, dz), q = T.nearest(car.x, car.z);
  if (w.t > 0.9) { if (!w.on) { w.on = 1; hum(1.6); w.next = w.t + 1.5; } else if (w.t > w.next) { hum(1.6); w.next = w.t + 1.5; } const v = Math.min(2.1, (w.t - 0.9) * 1.6); car.pull = [dx / D * v, dz / D * v]; let k = Math.atan2(dx, dz) - car.yaw; k = Math.atan2(Math.sin(k), Math.cos(k)); car.yaw += clamp(k, -1, 1) * dt * 0.9; }
  VA.set(0, 0.72, 2.33); model.f?.(VA); VA.applyMatrix4(model.body.matrixWorld); VB.set(a.x, a.y, a.z); const e = clamp(w.t / 0.8); VB.lerpVectors(VA, VB, e); cable.visible = true; const L = VA.distanceTo(VB) || 0.01; cable.scale.set(1, L, 1); cable.position.copy(VA).add(VB).multiplyScalar(0.5); cable.quaternion.setFromUnitVectors(UP, VB.sub(VA).divideScalar(L));
  const done = q.d < 2.6 || D < 2.9; if (done || w.t > 18) { pull = null; car.pull = null; car.bog = 0; cable.visible = stake.visible = false; clank(true); J.passTime(0.15); if (!done || q.d > 4.5) roadside(); toast('Bucurqad sizi yola çıxardı', 3); J.save(); }
}
function night(kind) { carMenu.close(); state = 'work'; work = { kind, t: 0, ph: 0, a: car.yaw + 2.5, fov: cam.fov }; $('black').classList.add('on'); clearKeys(); ui(); if (kind === 'swap') for (let i = 0; i < 6; i++) setTimeout(() => clank(i === 5), 500 + i * 260); }
function nightTick(w) {
  const end = () => { model.camp(false); work = null; state = 'drive'; snap = true; J.save(); $('black').classList.remove('on'); ui(); try { if (!isTouch) canvas.requestPointerLock()?.catch?.(() => {}); } catch {} };
  if (w.kind === 'swap') { if (w.t > 2.5) { J.swap(); end(); toast('Ehtiyat təkər taxıldı. Partlayanı Kamal yamaqlayar', 4); } return; }
  if (w.ph === 0 && w.t > 0.6) { w.ph = 1; const h = J.G.hour; if (h >= 18 && h < 22) J.passTime(22 - h); model.camp(true); snap = true; $('black').classList.remove('on'); }
  if (w.ph === 1 && w.t > 8) { w.ph = 2; w.t = 0; $('black').classList.add('on'); }
  if (w.ph === 2 && w.t > 0.9) { const first = J.camp(); end(); if (first) say('Siz', 'Baba da belə gecələyərdi yəqin. Qar hər səsi udur, adam öz fikrini eşidir.', 7); else toast('Səhər açıldı. Isınmısınız', 3); }
}
function recover() { if (pull) return; if (bogged()) { if (J.G.mods.front === 1) return winch(); roadside(); J.passTime(0.75); J.G.warm = Math.max(12, J.G.warm - 25); J.save(); return toast('Bir saat qar qazdınız. Bucurqad olsaydı, asan çıxardınız', 4); } roadside(); }
function roadside() { const s = Math.sin(car.yaw) * T.TX[lastI] + Math.cos(car.yaw) * T.TZ[lastI]; car.reset(lastI, s < 0 ? -1 : 1); J.passTime(0.25); snap = true; stuckT = 0; tracks.last = [null, null]; }
function engine() { if (!J.G.engine && J.G.fuel <= 0) return; J.G.engine = !J.G.engine; }
// "you are here": opens above the speedometer once per visit
let inArea = null, areaT = 0;
const homeKnown = () => !!J.G.told?.baytar?.ev;
const AREAS = J.STOPS.filter(s => T.townDist(s.x, s.z) > 1.1);
function arrive() {
  const h = inArea ? 1.35 : 1, m = me(), near = s => Math.hypot(m.x - s.x, m.z - s.z) < 62 * (inArea === s.id ? h : 1);
  const id = T.townDist(m.x, m.z) < 1.02 * (inArea === 'town' ? 1.12 : 1) ? 'town' : AREAS.find(s => near(s) && (!s.host || homeKnown()))?.id || null; if (id === inArea) return; inArea = id; if (!id) return;
  const s = id !== 'town' && J.stop(id), j = J.G.job; $('arr').firstElementChild.textContent = s ? s.name : J.TOWN_NAME;
  $('arr').lastElementChild.textContent = !s ? `${J.clock()}, ${WEATHER[J.weather()].name.toLowerCase()}` : j?.on && j.to === id ? 'Yükü burada gözləyirlər' : j && !j.on && j.from === id ? 'Yük içəridə hazırdır' : { fuel: 'Yanacaq', shelter: 'İsti sığınacaq', view: 'Mənzərə yeri' }[s.type] || '';
  $('arr').classList.remove('on'); void $('arr').offsetWidth; $('arr').classList.add('on');
}
function openStop(s, fresh = true) { carMenu.close(); phone.close(); unlock(); clearKeys(); J.G.at = s.id; J.G.engine = true; lastI = s.i; if (fresh) { getIn(true); shut(); foot.clear(); car.reset(s.i, s.dir); { const b = T.BAYS.find(b => b.id === s.id); if (b) car.park(b); } tracks.clear(); snap = true; } if (J.G.way === s.id) J.G.way = null; J.save(); state = 'stop'; sheet(); ui(); $('sheet').scrollTop = 0; }
function depart() { first = false; lastI = J.stop(J.G.at).i; news = null; J.save(); state = 'drive'; if (inArea === null) inArea = T.townDist(car.x, car.z) < 1.02 ? 'town' : J.G.at; clearKeys(); ui(); }
function callHelp() { ride.reset(true); const r = J.rescue(); news = { r }; J.save(); openStop(J.stop('qaraj')); }
function act() {
  if (prompt === 'put') return putDown(); if (prompt === 'lot') return lookAt(lot.near(foot)); if (prompt === 'mine') { const id = lot.near(foot); return lotGo(() => { J.takeCar(id); lotTick(); bayIn('nene', true); toast(`${CARS[id].name} ilə gedirsiniz`, 3); }); } if (prompt === 'talk' && EV.inHand() && foot.room?.id !== 'nene') return toast('Əvvəl əlinizdəkini yerinə qoyun', 2); if (prompt === 'sleep') return lieDown(); if (prompt === 'tea') return startTea(); if (prompt === 'date') return startDate(); if (prompt === 'talk') return startTalk(people.near(foot)); if (prompt === 'cow') return petCow(); if (prompt === 'in') return tryIn(); if (prompt === 'car') return openCar(); if (prompt === 'give') return give(); if (prompt === 'help') return callHelp(); if (prompt === 'back') return recover(); if (prompt === 'pup') return takePup(); if (prompt !== 'stop' || !near) return;
  if (near.type !== 'view') return openStop(near, false);
  phone.open('camera');
}
// A conversation: the game stands still, the view glides from our shoulder to the face of the person.
const talk = makeTalk($('talk'), { touch: isTouch }), chat = { had: new Set(), p: null, t: 0, x: 0, z: 0, from: new THREE.Vector3(), seen: new THREE.Vector3() };
function startTalk(p, line = '') {
  if (!p) return; if (!line && p.id === 'baytar' && dateOn()) line = 'Hələ buradasan? Masanı tut, mən ardınca gəlirəm.'; const G = J.G, a = p.yaw + clamp(Math.atan2(Math.sin(Math.atan2(foot.x - p.x, foot.z - p.z) - p.yaw), Math.cos(Math.atan2(foot.x - p.x, foot.z - p.z) - p.yaw)), -0.8, 0.8), T0 = (G.told ||= {})[p.id] ||= {}, j = G.job;
  phone.close(); chat.lock = !!document.pointerLockElement; unlock(); clearKeys(); say(); toastT = 0; $('toast').hidden = true; Object.assign(chat, { p, t: 0, a, x: p.x + Math.sin(a) * 1.75, z: p.z + Math.cos(a) * 1.75, fov: cam.fov }); chat.from.copy(cp); chat.seen.copy(look); state = 'talk'; ui();
  talk.open(p.far && p.spot === 1 ? EVDE : p.words, { G, T: T0, line, cars: p.id === 'mbazar' ? carDeals() : null, shop: J.shop, menu: J.MENU, buy(k) { if (J.eat(k)) { blip(520, 0.07); J.save(); } }, get need() { return EV.sold(p.id).map(k => ({ k, w: EV.where(k), price: EV.GOODS[k].price, credit: EV.credit(k), gift: p.id === 'tikinti' && !!T0.kreslo, far: !EV.GOODS[k].bag && Math.hypot(car.x - p.x, car.z - p.z) > 40 })); },
    wear(k) { const m = G.money; if (!J.wear(k)) return; T0.al = (T0.al || 0) + 1; chat.paid = (chat.paid || 0) + G.money - m; blip(520, 0.07); J.save(); }, flower(k, price) { const m = G.money; if (!buyFlower(k, price)) return; T0.al = (T0.al || 0) + 1; chat.paid = (chat.paid || 0) + G.money - m; blip(520, 0.07); }, gave() { blip(660, 0.05); },
    shopBuy(k) { const m = G.money; if (!EV.buy(k, p.id === 'tikinti' && !!T0.kreslo)) return; T0.al = (T0.al || 0) + 1; chat.paid = (chat.paid || 0) + G.money - m; if (EV.GOODS[k].bag) blip(520, 0.07); else thud(0.1, 190, 0.5); }, repay() { const m = G.money; if (EV.repay()) { chat.paid = (chat.paid || 0) + G.money - m; blip(880, 0.07); } }, treat(k, free) { const m = G.money, r = J.eat(k, free); if (r) { chat.paid = (chat.paid || 0) + G.money - m; blip(520, 0.07); } return r; },
    car: Math.hypot(car.x - p.x, car.z - p.z) < 30, storm: J.weather() === 'storm', fog: J.weather() === 'fog', get fuel() { return tank(); }, fill() { const m = G.money; J.refuel(); chat.paid = (chat.paid || 0) + G.money - m; thud(0.1, 150, 0.35); }, rest() { chat.nap = 2; }, litres(n) { G.fuel = Math.min(J.TANK, G.fuel + n); thud(0.1, 150, 0.35); }, sleep() { chat.nap = J.tillMorning(); }, spend(n) { G.money -= n; chat.paid = (chat.paid || 0) - n; blip(520, 0.07); }, temp: ENV.temp, hour: G.hour, job: p.far && p.spot === 1 ? '' : j && !j.on && j.from === p.id ? 'from' : onTable() && j.to === p.id ? 'here' : '', pay: J.payNow(), mult: J.multNow(), cond: j?.cond, busy: !!j, lunch: lunchOk(p), put: k => { if (EV.give(k)) blip(660, 0.05); }, kete: p.id === 'nene' && keteNow && !T0.kete && j?.where !== 'hand', hand: j?.where === 'hand', kind: j?.kind, cargo: j ? J.CARGO[j.kind].name : '', home: p.spot === 1, offers: j || G.trial || p.far && p.spot === 1 ? [] : J.board().filter(o => o.from === p.id).map(o => ({ kind: o.kind, place: J.stop(o.to).to, pay: o.base, who: J.PEOPLE[o.to].who })) },
    { see() { if (!p.room) chat.see = 1.9; }, pay() { const c = j.cond, d = settle(p.id); if (!d) return; p.owes = left; T0.yuk = (T0.yuk || 0) + 1; T0.zerer = c < 70 ? 1 : 0; chat.paid = d.pay; news = null; blip(880, 0.09); }, take(kind) { const o = J.board().find(q => q.kind === kind); if (!o || G.job) return; J.take(o); news = null; J.save(); people.fetch(p, HOLD[kind]); }, ready: () => !p.job, order(id) { if (J.order(id)) { T0.is = (T0.is || 0) + 1; blip(520, 0.07); J.save(); } }, serve: k => startWork(p, k), tea: () => startTea(), meal: (k, free) => startMeal(k, free),
      act: k => people.act(p, k), save: () => J.save(), work() { J.pick(); toast(`${J.CARGO[J.G.job.kind].name}: maşının arxasında baqaja qoyun`); this.end(); }, end() { chat.quiet = p.id; chat.had.add(p.id); if (left && p.owes === left) p.haul = { load: left, hold: HOLD[left.kind], t: 0.7 }; p.owes = null; chat.p = null; foot.from = cp.clone(); foot.seen = look.clone(); foot.t = 0; state = 'drive'; clearKeys(); J.save(); ui(); if (chat.paid) toast(`${chat.paid > 0 ? '+' : '-'}${$m(Math.abs(chat.paid))}. Cəmi ${$m(J.G.money)}`); chat.paid = 0; if (chat.nap) { const h = chat.nap; chat.nap = 0; state = 'tea'; nap = { t: 0, h, out: true }; $('black').classList.add('on'); ui(); } if (chat.lock) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} } });
}
// Kamal at work: the view goes dark, the Niva is on his lift, and when it is light again the job is done.
// Tea with Lalə, whenever we like: from the armchair or from the conversation. While she brings it the state is 'tea', then it is a talk like any other.
const lale = () => people.all.find(p => p.id === 'baytar'), teaTime = () => !!J.G.told?.baytar?.tanis && !hand() && tea.can(lale());
function startTea() { const p = lale(); if (!teaTime()) return; phone.close(); chat.lock ||= !!document.pointerLockElement; unlock(); clearKeys(); chat.p = null; state = 'tea'; ui(); tea.start(p, foot, cp, look, !!J.G.told.baytar.stekan); const L = CAY.call; say('Lalə', L[(J.G.told.baytar.dem || 0) % L.length], 4); }
function teaTick(dt) {
  tea.tick(dt, warm); const s = tea.s; if (!s) return; s.speaking = state === 'talk' && talk.speaking;
  if (state === 'tea' && tea.ready && !s.out) {
    const p = s.p, G = J.G, T0 = G.told.baytar; T0.dem = (T0.dem || 0) + 1; G.warm = 100; G.cozy = Math.max(G.cozy || 0, 1); J.save(); say(); chat.p = p; chat.a = p.yaw; state = 'talk'; ui(); s.wide = false; tea.fill();
    const c = { G, T: T0, storm: J.weather() === 'storm', temp: ENV.temp, hour: G.hour, job: '', offers: [], busy: true, view: w => { s.wide = w; }, fill: () => tea.fill() }; talk.open(CAY, c, { act: k => people.act(p, k), save: () => J.save(), ready: () => true, end() { s.out = 0.01; state = 'tea'; chat.p = null; s.wide = true; $('black').classList.add('on'); ui(); } });
  }
  if (s.out && (s.out += dt) > 0.6) { tea.stop(); foot.from = null; state = 'drive'; snap = true; ml.yaw = ml.pitch = 0; clearKeys(); $('black').classList.remove('on'); J.save(); ui(); if (chat.lock) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} chat.lock = false; }
}
// A meal at «Ocaq»: ordered at the bar, eaten at the table by the window. Half an hour goes by, the hunger and the cold too.
function startMeal(kind, free) { if (kind === 'kete') return startKete(); chat.p = null; chat.quiet = ''; state = 'meal'; clearKeys(); ui(); $('black').classList.add('on'); meal.start(foot, kind); meal.s.free = free; }
function mealTick(dt) {
  neneTick(dt);
  if (!warm && J.G.nahar?.ph === 'wait' && state === 'drive' && (J.G.nahar.day !== J.G.day || J.G.hour > 21)) { J.G.nahar.ph = 'off'; sms.push('baytar', 'Masa boş qaldı? Eybi yox, düşbərə sabah da olacaq.'); }
  meal.tick(dt, warm); const s = meal.s; if (!s) return; if (s.kind === 'kete') return keteTick(s); if (s.p) return dateTick(s);
  if (!s.sat && s.t > 0.55) { const T0 = J.G.told.restoran; T0.yedi = (T0.yedi || 0) + 1; T0.son = s.kind; J.eat(s.kind, s.free); J.save(); meal.sit(); snap = true; $('black').classList.remove('on'); say('Gülnar xala', GULNAR.serve(s.kind, T0.yedi), 4.5); toast('Qalxmaq üçün F', 4); }
  if (s.out > 0.6) { meal.stop(); foot.from = null; say(); state = 'drive'; snap = true; ml.yaw = ml.pitch = 0; clearKeys(); $('black').classList.remove('on'); ui(); if (chat.lock) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} chat.lock = false; }
}
// Lunch with Lalə, once: we agreed at the clinic (G.nahar), now we hold the table and she comes.
const dateOn = () => J.G.nahar?.ph === 'wait' && J.G.nahar.day === J.G.day, lunchOk = p => p.id === 'baytar' && p.spot === 0 && !dateOn() && J.G.hour >= 11 && J.G.hour < 19.5 && J.weather() !== 'storm' && !hand() && !['wait', 'out', 'in', 'walk'].includes(J.G.auto?.day === J.G.day ? J.G.auto.ph : '');
function startDate() { const p = lale(); if (!p.rig?.group) { people.load(p); return; } if (p.ride || p.tea) return; phone.close(); chat.lock ||= !!document.pointerLockElement; unlock(); clearKeys(); chat.p = null; state = 'meal'; ui(); $('black').classList.add('on'); meal.start(foot, 'dusbere', p); }
function dateTick(s) {
  const B = $('black').classList, G = J.G, p = s.p; s.speaking = state === 'talk' && talk.speaking;
  if (!s.sat) { if (s.t > 0.55) { meal.sit(); snap = true; B.remove('on'); } return; }
  if (s.ph === 'come') { if (s.here && !s.said) { s.said = true; say('Lalə', NAHAR.come({ G }), 3.2); s.pt = Math.max(0, s.pt - 50); s.t2 = s.pt; } if (s.said && s.pt - s.t2 > 2.6 || s.pt > 16) { B.add('on'); meal.next('dark'); } }
  else if (s.ph === 'dark') { if (s.pt > 0.55) { say(); J.passTime(0.3); G.warm = 100; G.cozy = Math.max(G.cozy || 0, 3); meal.serve(); snap = true; B.remove('on'); say('Gülnar xala', NAHAR.plates, 3); } }
  else if (s.ph === 'eat' && !s.talked && s.pt > 3.1) {
    s.talked = true; say(); G.nahar.ph = 'done'; chat.p = p; chat.a = p.yaw; state = 'talk'; ui(); s.close = true;
    const T0 = (G.told ||= {}).baytar ||= {}; talk.open(NAHAR, { G, T: T0, storm: false, temp: ENV.temp, hour: G.hour, job: '', offers: [], busy: true, wide: w => { s.close = !w; }, pay(n) { G.money -= n; blip(520, 0.07); } }, { act: k => people.act(p, k), save: () => J.save(), ready: () => true, end() { s.out = 0.01; state = 'meal'; chat.p = null; s.close = false; B.add('on'); ui(); } });
  }
  if (s.out > 0.6) { meal.stop(); people.place(p, p.spot); J.passTime(0.4); foot.from = null; say(); state = 'drive'; snap = true; ml.yaw = ml.pitch = 0; clearKeys(); B.remove('on'); J.save(); ui(); if (chat.lock) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} chat.lock = false; }
}
// Grandmother's house. The kətə: once, on an afternoon after the eighth delivery. Nothing is announced, the smoke over the house is thick.
const nene = () => people.all.find(p => p.id === 'nene'); let keteNow = false, nap = null;
function neneTick(dt) {
  const G = J.G, T0 = G.told?.nene; if (!warm && foot.room?.id !== 'nene' && !meal.s) { const k = !!T0?.tanis && !T0.kete && G.trips >= 8 && G.hour >= 15 && G.hour < 22.5; if (k !== keteNow) { keteNow = k; thick.set(k); } } // never changes before our eyes
  meal.baked = keteNow && !T0?.kete || T0?.ketegun === G.day; nene().stay = keteNow;
  { const R = ROOMS.find(r => r.id === 'nene'), home = foot.room?.id === 'nene'; if (R) { R.low = EV.low() ? 0.4 : 1; if (sheetOf) { sheetOf.mesh.visible = warm || !!R.near.visible; if (sheetOf.mesh.visible) sheetOf.draw(); } } if (!warm && state === 'drive' && (evT -= dt) < 0) { evT = 2; const w = EV.tick(home); if (w) sms.push('nene', w); } }
  (vases ||= makeVases(scene, ROOMS, indoors(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }))))(warm);
  if (!nap || (nap.t += dt) < 0.7) return;
  if (!nap.done) { nap.done = true; J.rest(nap.h); nap.cup = nap.h > 3 && !nap.out && EV.calm() && G.cup < J.CUP; if (nap.cup) G.cup = J.CUP; applyEnv(J.G.hour, J.weather(), SUN); post.has = false; J.save(); } if (nap.t > 1.7) { const cup = nap.cup; nap = null; state = 'drive'; $('black').classList.remove('on'); clearKeys(); ui(); toast(`Gün ${G.day}, ${J.clock()}${cup ? '. Yol stəkanını Nənə doldurub' : ''}`, cup ? 4.5 : 3); }
}
let evT = 3, vases = null;
// the things we carried in: down in their place, a word from her
function putDown() { const k = EV.inHand(); if (!EV.give(k)) return; prompt = ''; thud(0.45, k === 'odun' ? 260 : 190, 0.5); J.save(); if (nene().here !== false) say('Nənə', EV.thanks(k), 5); }
// her list on the refrigerator
function hangList() {
  const R = ROOMS.find(r => r.id === 'nene'), c = document.createElement('canvas'); c.width = 256; c.height = 324; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.38), indoors(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }))); g.matrixAutoUpdate = false; g.matrix.copy(R.m); m.position.set(0.74, R.floor + 1.27, -2.642); m.rotation.z = -0.03; m.receiveShadow = true; g.add(m); scene.add(g); sheetOf = { mesh: m, draw: EV.paper(c, t) }; sheetOf.draw();
}
const bedtime = () => J.G.hour >= 19 || J.G.hour < 6, byBed = () => { if (foot.room?.id !== 'nene') return false; const [x, z] = toWorld(foot.room, -2.8, -1.6); return Math.hypot(foot.x - x, foot.z - z) < 0.95; };
function lieDown() { phone.close(); clearKeys(); prompt = ''; state = 'tea'; nap = { t: 0, h: bedtime() ? J.tillMorning() : 2 }; $('black').classList.add('on'); ui(); }
function startKete() { const p = nene(); chat.p = null; chat.quiet = ''; state = 'meal'; clearKeys(); ui(); $('black').classList.add('on'); meal.start(foot, 'kete', p); }
function keteTick(s) {
  const B = $('black').classList, G = J.G, p = s.p, T0 = (G.told ||= {}).nene ||= {}; s.speaking = state === 'talk' && talk.speaking;
  if (!s.sat) { if (s.t > 0.55) { T0.kete = 1; T0.ketegun = G.day; G.kete = 3; J.passTime(0.3); G.warm = 100; G.cozy = Math.max(G.cozy || 0, 4); J.save(); meal.sit(); snap = true; B.remove('on'); } return; }
  if (!s.talked && s.pt > 2.8) {
    s.talked = true; chat.p = p; chat.a = p.yaw; state = 'talk'; ui(); s.close = false;
    talk.open(KETE, { G, T: T0, storm: J.weather() === 'storm', temp: ENV.temp, hour: G.hour, job: '', offers: [], busy: true, wide: w => { s.close = !w; } }, { act: k => people.act(p, k), save: () => J.save(), ready: () => true, end() { s.out = 0.01; state = 'meal'; chat.p = null; s.close = false; B.add('on'); ui(); } });
  }
  if (s.out > 0.6) { meal.stop(); people.place(p, p.spot); chat.quiet = 'nene'; J.passTime(0.4); foot.from = null; say(); state = 'drive'; snap = true; ml.yaw = ml.pitch = 0; clearKeys(); B.remove('on'); J.save(); ui(); toast('Çantada: nənənin kətəsi, 3 dənə', 4); if (chat.lock) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} chat.lock = false; }
}
let work = null, arms = null; const WORK = 6.4;
function startWork(p, kind) { const lost = 100 - J.G.cond; state = 'work'; work = { p, kind, lost, all: J.fixCost() >= Math.ceil(lost * J.FIX_PRICE), name: J.G.order && J.PARTS[J.G.order.id].name, t: 0, ph: 0, R: ROOMS.find(r => r.id === 'qaraj') }; $('black').classList.add('on'); clearKeys(); ui(); }
const liftAt = (R, x, z) => toWorld(R, LIFT.x + x, LIFT.z + z);
// the mod page: the car stands in the middle of the garage and turns in front of the camera
const MOD = { x: 2.9, z: -0.75 }, modMenu = makeModMenu($('mods'), {
  G: () => J.G, look(M) { if (work) work.look = M; }, view([a, d, h]) { if (!work) return; const k = work.a ?? a; work.want = k + Math.atan2(Math.sin(a - k), Math.cos(a - k)); work.d = d; work.h = h; if (work.a === undefined) { work.a = a; work.cd = d; work.ch = h; } },
  buy(set, cost) { if (!J.mod(set, cost)) return; work.n = (work.n || 0) + 1; if (Object.keys(set).length > 1 || set.side || set.front || set.tyre) work.wild = 1; if (set.color || set.roof || set.rim || 'rust' in set) hum(0.5); clank(false); setTimeout(() => clank(true), 160); J.save(); }, no() { blip(170, 0.07); }, end() { if (!work) return; work.ph = 2; work.t = 0; $('black').classList.add('on'); },
});
addEventListener('keyup', e => { if (work && /^(Key[AD]|Arrow(Left|Right))$/.test(e.code)) work.vr = 0; });
addEventListener('pointermove', e => { if (work?.kind === 'mod' && e.buttons & 1 && !e.target.closest?.('#mods')) { work.a += e.movementX * 0.008; work.want = null; } });
function modTick(dt, w, R, y) {
  if (w.ph === 0 && w.t > 0.5) { w.ph = 1; const [x, z] = toWorld(R, MOD.x, MOD.z); car.fix = { x, y, z, yaw: R.ry, up: 0 }; w.look = J.G.mods; modMenu.open(); $('black').classList.remove('on'); snap = true; }
  if (w.ph >= 1 && car.fix) { if (w.vr) { w.a += w.vr * dt * 1.7; w.want = null; } const f = 1 - Math.exp(-dt * 5); if (w.want != null) w.a += (w.want - w.a) * f; w.cd += (w.d - w.cd) * f; w.ch += (w.h - w.ch) * f; car.fix.yaw = R.ry + w.a; }
  if (w.ph === 2 && w.t > 0.5) { car.fix = null; const T0 = J.G.told[w.p.id]; if (w.n) { J.serve('mod'); T0.is = (T0.is || 0) + 1; T0.gor = 1; } J.save(); work = null; startTalk(w.p, w.p.words.done(w)); chat.t = 9; snap = true; $('black').classList.remove('on'); }
}
// ---------- our cars and the market, see lot.js
let parked = '';
function mount(id) { // the game goes on in another car: its body, its paint, the same cabin in other colours
  const old = model; if (old.id === id) return; old.look.uIn.value = 0; old.at = null; model = lot.cars[id]; model.at = null; model.root.visible = true; model.root.rotation.set(0, 0, 0); model.spot = lot.spot; model.body.add(lot.spot, lot.spot.target);
  car.m = model; wearLook(model.look); model.body.add(cabin.group); cabin.dress(id); cabin.fit(model.f); worn = null; car.sync(); car.sync(1); prevCar.copy(model.root.matrixWorld); snap = true; if (post) post.has = false;
}
function lotTick(dt = 0) {
  const G = J.G, k = G.auto + '|' + (G.trial?.id || '') + '|' + Object.keys(G.cars); if (k !== parked) { parked = k; mount(G.auto); lot.refresh(); } lot.see(cp, false);
  if (G.trial && state === 'drive' && !lot.go) { const b = T.BAYS.find(q => q.id === 'mbazar'), D = Math.hypot(car.x - b.x, car.z - b.z); if (car.speed > 1) G.trial.t = (G.trial.t || 0) + dt; if (D > 650 || G.trial.t > 240) { const far = D > 650; lotGo(() => { J.endTrial(); bayIn('mbazar'); toast(far ? 'Çox uzaqlaşdınız. Əjdər dayı maşını geri çağırdı' : 'Sınaq bitdi. Bəyəndinizsə, Əjdər dayı ilə danışın', 5); }); } }
  if (lot.go && state === 'drive') { const go = lot.go; lot.go = null; carMenu.close(); phone.close(); clearKeys(); state = 'work'; work = { kind: 'ride', t: 0, go, fov: cam.fov }; $('black').classList.add('on'); ui(); }
}
const lotGo = f => { lot.go = f; };
function bayIn(id, out = false) { const s = J.stop(id); if (!out) { getIn(true); shut(); foot.clear(); } car.reset(s.i, s.dir); const b = T.BAYS.find(b => b.id === id); car.park(b); tracks.clear(); lastI = s.i; snap = true; }
function rideTick(w) { if (w.t < 0.55) return; w.go(); work = null; state = 'drive'; lotTick(); J.save(); $('black').classList.remove('on'); ui(); }
// what Əjdər can do for us while we talk
const carDeals = () => ({
  get money() { return J.G.money; }, get trial() { return J.G.trial?.id || ''; }, price: lot.price, kind: id => CARS[id].kind, list: lot.forSale, extra: () => lot.mine().filter(id => id !== 'niva'), busy: J.G.job?.where === 'boot', hurt: () => J.G.cond < 78,
  buy(id, p) { const was = J.G.trial?.id === id; if (!J.buyCar(id, p)) return; blip(880, 0.09); lotTick(); if (!was) bayIn('mbazar', true); chat.paid = -p; J.save(); },
  sell(id, p) { const on = J.G.auto === id; if (!J.sellCar(id, p)) return; blip(880, 0.09); lotTick(); if (on) bayIn('mbazar', true); chat.paid = p; J.save(); },
  try(id) { lotGo(() => { J.startTrial(id); bayIn('mbazar'); toast(`${CARS[id].name}: sınaq sürüşü. Qayıdanda Əjdər dayı ilə danışın`, 5); }); },
  back() { J.endTrial(); lotTick(); bayIn('mbazar', true); J.save(); },
});
// walking round a car that is for sale
function lookAt(id) { phone.close(); clearKeys(); chat.lock = !!document.pointerLockElement; unlock(); state = 'work'; const m = lot.cars[id]; work = { kind: 'look', id, t: 0, a: m.at.yaw + 0.75, from: cp.clone(), seen: look.clone(), fov: cam.fov }; lotCard(id); ui(); }
function lotCard(id) {
  const c = CARS[id], p = lot.price(id), b = $('lot'), off = J.G.told?.mbazar?.end?.[id]; b.hidden = false; b.querySelector('header b').textContent = c.name; b.querySelector('header i').textContent = $m(off ? Math.round(p * (1 - off) / 5) * 5 : p); b.querySelector('p').textContent = c.d;
  b.querySelector('ul').replaceChildren(...bars(id).map(([t, v]) => { const l = document.createElement('li'), s = document.createElement('span'), u = document.createElement('u'); s.textContent = t; u.style.setProperty('--v', Math.round(v * 10) * 10 + '%'); l.append(s, u); return l; }));
}
function lookEnd(go) { $('lot').hidden = true; foot.from = cp.clone(); foot.seen = look.clone(); foot.t = 0; work = null; state = 'drive'; clearKeys(); ui(); if (go) lotGo(go); if (chat.lock) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} }
function tryIt() { const id = work?.id; if (J.G.trial) return lookEnd(); if (J.G.job?.where === 'boot') { toast('Əvvəl baqajdakı yükü çatdırın', 3); return lookEnd(); } lookEnd(); carDeals().try(id); }
function lookKey(e) {
  const c = e.code; if (c === 'KeyA') work.vr = -1; else if (c === 'KeyD') work.vr = 1; if (e.repeat) return;
  if (c === 'KeyF' || c === 'Escape' || c === 'Backspace') { if (work.t > 0.2) lookEnd(); } else if (c === 'KeyT' || c === 'Enter') tryIt(); else if (c === 'ArrowLeft' || c === 'ArrowRight') { const L = lot.forSale().filter(id => lot.cars[id].at), n = (L.indexOf(work.id) + (c === 'ArrowRight' ? 1 : L.length - 1)) % L.length; if (L[n] !== work.id) { const m = lot.cars[work.id = L[n]]; work.from.copy(cp); work.seen.copy(look); work.t = 0.21; work.a = m.at.yaw + 0.7; lotCard(work.id); } }
}
$('lotTry').onclick = tryIt; $('lotEnd').onclick = () => work?.kind === 'look' && lookEnd();
addEventListener('pointermove', e => { if (work?.kind === 'look' && e.buttons & 1) work.a -= e.movementX * 0.008; });
let worn = null, wornU = false;
function wear(dt) { // the car wears what is chosen, or what is being tried on
  if (warm) { for (const id in lot.cars) { lot.cars[id].all(); lot.cars[id].root.visible = true; } return; } // the first hidden frame builds the programs of every part
  const M = work?.look || J.G.mods, u = !work?.look && !!J.G.used; if (M !== worn || u !== wornU) { worn = M; wornU = u; model.mods(u ? { ...M, spare: 0 } : M, car); } car.out = foot.on; winchTick(dt);
  if (state === 'drive' && !foot.on) J.G.dirt = Math.min(1, (J.G.dirt ?? 1) + car.speed * dt / 6000); LOOK.uDirtK.value = work?.kind === 'mod' ? 0.2 : J.G.dirt ?? 1;
  const on = state === 'work' ? work.kind === 'mod' : J.G.engine && (ENV.dark + ENV.uCover.value > 0.12 || J.G.lamp === 1 || J.G.lamp === 2); { const ex = on && (state === 'work' || J.G.ext), far = lampsOn() && J.G.lamp === 2 ? 1.6 : 0; model.extra(ex ? 2.6 : 0.12, ex ? 3 : 0.12); ENV.uLampX.value.set(ex && M.light & 1 ? 1 : 0, Math.max(far, ex && M.light & 2 ? 1 : 0)); }
}
function workTick(dt) {
  if (!work) return; if (work.kind === 'ride') { work.t += dt; return rideTick(work); } if (work.kind === 'look') { work.t += dt; if (work.vr) work.a += work.vr * dt * 1.5; return; } if (work.kind === 'camp' || work.kind === 'swap') { work.t += dt; return nightTick(work); } if (work.kind === 'mod') { work.t += dt; return modTick(dt, work, work.R, work.R.y + work.R.floor); } const w = work, R = w.R, y = R.y + R.floor; w.t += dt;
  if (w.ph === 0 && w.t > 0.5) { w.ph = 1; const [x, z] = liftAt(R, 0, 0), [a, b] = liftAt(R, 1.36, 1.24); car.fix = { x, y, z, yaw: R.ry, up: 0 }; w.p.work = { x: a, y, z: b, yaw: R.ry - Math.PI / 2, h: 1.2 }; if (!arms) { // the four arms that go up with the car
      arms = new THREE.Group(); const m = indoors(new THREE.MeshStandardMaterial({ color: 0xd9a02c, roughness: 0.6 })), n = indoors(new THREE.MeshStandardMaterial({ color: 0x26282b, roughness: 0.8 }));
      for (const q of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.4), m); b.position.set(q * (LIFT.half - 0.04), 0.14, 0); arms.add(b); for (const e of [-1, 1]) { const dx = -q * 0.86, dz = e * 0.72, r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, Math.hypot(dx, dz)), m), d = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 10), n); r.position.set(q * (LIFT.half - 0.08) + dx / 2, 0.08, dz / 2); r.rotation.y = Math.atan2(dx, dz); d.position.set(q * (LIFT.half - 0.08) + dx, 0.14, dz); arms.add(r, d); } } scene.add(arms); }
    arms.rotation.y = R.ry; arms.visible = true; $('black').classList.remove('on'); snap = true; hum(1.9); w.next = 2.6; }
  if (w.ph >= 1 && car.fix) { car.fix.up = T.smooth(0.7, 2.6, w.t) * 1.12; car.fix.y = y + car.fix.up; w.p.work.h = 0.44 + car.fix.up; arms.position.set(car.fix.x, car.fix.y, car.fix.z); if (w.t > w.next && w.ph === 1) { w.next += [0.16, 0.16, 0.16, 0.62][w.k = ((w.k ?? -1) + 1) % 4]; clank(w.k === 3); } }
  if (w.ph === 1 && w.t > WORK - 0.6) { w.ph = 2; $('black').classList.add('on'); }
  if (w.ph === 2 && w.t > WORK) { car.fix = w.p.work = null; arms.visible = false; { const q = w.p; q.rig.group.position.set(q.x, q.y, q.z); q.body = q.look = 0; } J.serve(w.kind); const T0 = J.G.told[w.p.id]; T0.is = (T0.is || 0) + 1; J.save(); work = null; startTalk(w.p, w.p.words.done(w)); chat.t = 9; snap = true; $('black').classList.remove('on'); }
}
const bump = (dur, make, vol, f = 6000) => { if (!A) return; const c = A.c, b = c.createBuffer(1, dur * c.sampleRate | 0, c.sampleRate), d = b.getChannelData(0), s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); for (let i = 0; i < d.length; i++) d[i] = make(i / c.sampleRate); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = vol * SET.vol / 100; s.connect(q).connect(g).connect(c.destination); s.start(); };
const clank = big => { const k = 0.94 + Math.random() * 0.12; bump(big ? 0.5 : 0.09, t => big ? [[1240, 9], [2170, 13], [3390, 19]].reduce((a, [f, d]) => a + Math.sin(6.283 * f * k * t) * Math.exp(-t * d), 0) / 3 : (Math.random() * 2 - 1) * Math.exp(-t * 130) * 0.7 + Math.sin(6.283 * 2600 * k * t) * Math.exp(-t * 90) * 0.4, big ? 0.10 : 0.16); };
const hum = len => bump(len, t => { const e = Math.min(1, t * 8, (len - t) * 8); return e * (0.5 * Math.sin(6.283 * 98 * t) + 0.25 * Math.sin(6.283 * 197 * t) + 0.12 * Math.sin(6.283 * 588 * t) + (Math.random() - 0.5) * 0.12); }, 0.16, 1400);
// F: a tap does what the hint says; holding it by a stop gets you out instead
let fHold = 0; const me = () => foot.on ? foot : car, canExit = () => state === 'drive' && !paused && !hop && !foot.on && !run && car.speed < 1.2 && car.air < 0.1;
function pressF() {
  if (pull) return; if (hop) return void (hop.fast = true); if (foot.on) return act(); if (!prompt || prompt === 'out') return canExit() ? getOut() : car.speed >= 1.2 && !prompt && toast('Əvvəl maşını saxlayın', 1.4); clearTimeout(fHold); fHold = setTimeout(() => { fHold = 0; if (canExit()) getOut(); }, 380);
}
function freeF() { if (!fHold) return; clearTimeout(fHold); fHold = 0; if (state === 'drive' && !paused) act(); }
const doorAt = () => beside(1.32, 0.05);
// ---------- The parcel and the back door ----------
let goods = null, sheetOf = null; const GKEY = ['erzaq', 'odun'], GLAY = { erzaq: new THREE.Matrix4().makeRotationY(Math.PI + 0.05).setPosition(-0.575, 1.099, -1.80), odun: new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0.54, 1.099, -1.85) }, GPUT = { erzaq: [-1.72, -2.9, 0.15], odun: [4.08, -1.62, 0.06] }; // grandmother's things: in the boot, and where they stand at home
let cargo = null, lid = false, holdW = 0, stand = null, left = null; // lid: the back door is open; stand: where we step to at the car; left: the parcel that stays on the table
const jobHand = () => J.G.job?.where === 'hand', hand = () => jobHand() || !!EV.inHand(), homeWith = () => near?.id === 'nene' && EV.inBoot().length > 0, stowed = () => J.G.job?.where === 'boot';
const atCar = () => { const s = Math.sin(car.yaw), c = Math.cos(car.yaw), x = foot.x - car.x, z = foot.z - car.z; return [c * x - s * z, s * x + c * z]; }; // metres to the left and ahead
const byCar = () => { const [l, f] = atCar(); return !foot.room && Math.hypot(Math.max(Math.abs(l) - 0.86, 0), Math.max(Math.abs(f) - 2.0, 0)) < (lid ? 1.7 : 1.35); }, behind = () => atCar()[1] < -1.7;
const here = () => { const j = J.G.job; return near && j?.to === near.id; };
function shut() { unhop(); if (jobHand()) J.stow('boot'); EV.unhand(); lid = false; stand = null; if (car) car.open = 0; }
function tryIn() { if (hand()) return toast('Əvvəl bağlamanı baqaja qoyun', 2); if (lid) return toast('Əvvəl baqajı bağlayın', 2); carMenu.close(); getIn(); }
function setLid(v) { lid = v; stand = [0.05, -2.98]; lidSound(v); }
// ---------- What the driver can do at the wheel ----------
const heatText = () => { const G = J.G; return G.heat ? `Peç: ${['', 'zəif', 'orta', 'güclü'][G.heat]} ${Math.round(J.heatGoal())}°, salon ${Math.round(G.cabin)}°` : `Peç: sönülü, salon ${Math.round(G.cabin)}°`; };
const crank = () => { for (let i = 0; i < 7; i++) setTimeout(() => bump(0.07, t => (Math.random() * 2 - 1) * Math.exp(-t * 60) * 0.6 + Math.sin(6.283 * 210 * t) * Math.exp(-t * 40) * 0.4, 0.13, 1500), i * 150); };
const knob = () => bump(0.03, t => Math.sin(6.283 * 1500 * t) * Math.exp(-t * 190), 0.12, 5000);
const horn = () => bump(0.55, t => { const e = Math.min(1, t * 40, (0.55 - t) * 25); return e * (Math.sign(Math.sin(6.283 * 405 * t)) * 0.3 + Math.sign(Math.sin(6.283 * 498 * t)) * 0.24); }, 0.22, 2300);
const LAMPS = ['avtomatik', 'yaxın', 'uzaq', 'sönülü'], lampsOn = () => J.G.engine && J.G.lamp !== 3;
// how much the pump has to give, and what it costs
const tank = () => { const G = J.G, a = J.TANK - G.fuel, b = J.canMax() - G.can, need = a + b; return { now: G.fuel, need, cost: J.fuelCost(), short: G.money < Math.round(need * J.FUEL_PRICE), what: b < 1 ? 'Bakı' : a < 1 ? 'Bidonu' : 'Bakı və bidonu' }; };
const atPump = () => J.STOPS.some(s => s.type === 'fuel' && Math.hypot(car.x - s.x, car.z - s.z) < 9);
const pumpItem = () => { const f = tank(); return { t: f.need < 1 ? 'Bak doludur' : `${f.what} doldur, ${$m(f.cost)}`, off: f.need < 1 ? 'yer yoxdur' : hand() ? 'əliniz doludur' : car.speed > 1 && 'maşını saxlayın', main: f.need > 4, go() { const a = J.G.fuel + J.G.can; J.refuel(); thud(0.1, 150, 0.35); thud(0.7, 420, 0.2); J.save(); toast(`${Math.round(J.G.fuel + J.G.can - a)} litr dolduruldu. Cəmi ${$m(J.G.money)}`, 2.5); } }; };
function seatItems() {
  const G = J.G, no = !G.engine && 'mühərrik sönülüdür', it = (t, go, off) => ({ t, off, keep: true, go() { go(); J.save(); } }), S = STATIONS[radio.st];
  const L = [it(heatText(), () => { G.heat = (G.heat + 1) % 4; knob(); }, no), it(G.win ? 'Şüşələri bağla' : 'Şüşələri aç', () => { G.win = G.win ? 0 : 1; crank(); }), it(G.engine ? 'Mühərriki söndür' : 'Mühərriki işə sal', engine, !G.engine && G.fuel <= 0 && 'bak boşdur'),
    it('İşıqlar: ' + LAMPS[G.lamp], () => { G.lamp = (G.lamp + 1) % 4; knob(); }, no)];
  if (atPump()) L.unshift({ ...pumpItem(), keep: true }); if (G.mods.light) L.push(it('Əlavə işıqlar: ' + (G.ext ? 'yanır' : 'sönülü'), () => { G.ext = G.ext ? 0 : 1; knob(); }, no));
  L.push(it('Salon işığı: ' + (G.dome ? 'yanır' : 'sönülü'), () => { G.dome = G.dome ? 0 : 1; knob(); }, no), it('Radio: ' + (S ? S.name : 'sönülü'), () => cabinKey('Digit1')), it('Siqnal ver', horn));
  if (camMode === 4) { if (G.cup) L.push(it('Qəhvə iç', () => cabinKey('Digit5'))); if (G.dog && !ride.on) L.push(it('İti sığalla', () => cabinKey('Digit6'))); } return L;
}
let menuT = 0; function seatTick(dt) { // the glass winds, the words of the open menu follow the cabin
  const w = LOOK.uWin, to = J.G.win ? 1 : 0; w.value += clamp(to - w.value, -dt / 1.1, dt / 1.1); document.body.classList.toggle('seat', state === 'drive' && !foot.on);
  if (carMenu.on && (menuT -= dt) < 0) { menuT = 0.4; if (state !== 'drive') carMenu.close(); else carMenu.refresh(); }
}
const carMenu = makeCarMenu($('carMenu'), {
  touch: isTouch, live: () => !foot.on, done() { if (carMenu.lock && state === 'drive' && foot.on) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} },
  items() {
    if (!foot.on) return seatItems();
    const back = behind() ? '' : 'maşının arxasına keçin', n = J.G.job && ({ yem: 'Kisəni', sement: 'Sementi', suse: 'Şüşəni', erzaq: 'Yeşiyi', mektub: 'Bağlamaları' }[J.G.job.kind] || 'Qutunu'), L = [{ t: lid ? 'Baqajı bağla' : 'Baqajı aç', off: back, main: hand() || here() || homeWith() ? !lid : lid, go: () => setLid(!lid) }];
    if (atPump()) L.unshift(pumpItem()); if (jobHand()) L.push({ t: n + ' baqaja qoy', off: back || !lid && 'baqaj bağlıdır', main: lid, go() { J.stow('boot'); stand = [0.05, -2.48]; thud(0.32, 190, 0.5); J.save(); } });
    const gh = EV.inHand(); if (gh) L.push({ t: EV.GOODS[gh].go + ' baqaja qoy', off: back || !lid && 'baqaj bağlıdır', main: lid, go() { EV.move(gh, 'boot'); stand = [0.05, -2.48]; thud(0.32, 190, 0.5); J.save(); } });
    for (const k of EV.inBoot()) L.push({ t: EV.GOODS[k].go + ' götür', off: back || !lid && 'baqaj bağlıdır' || hand() && 'əliniz doludur', main: lid && homeWith(), go() { EV.move(k, 'hand'); stand = [0.05, -2.48]; J.save(); return false; } });
    if (stowed()) L.push({ t: n + ' götür', off: back || hand() && 'əliniz doludur' || !lid && 'baqaj bağlıdır', main: lid && here(), go() { J.stow('hand'); stand = [0.05, -2.48]; J.save(); return false; } });
    const G = J.G, M = G.mods; if (G.flat) L.push({ t: 'Təkəri dəyiş', off: hand() ? 'əliniz doludur' : !M.spare ? 'ehtiyat təkər yoxdur' : G.used && 'ehtiyat təkər işlənib, Kamal yamaqlayar', main: true, go() { night('swap'); return false; } });
    if (J.canMax() && G.fuel < J.TANK - 1) L.push({ t: `Bidondan yanacaq tök: ${Math.round(G.can)} l`, off: hand() ? 'əliniz doludur' : !G.can && 'bidon boşdur, YDM-də dolur', main: G.fuel < 3, go() { const l = J.pour(); thud(0.5, 150, 0.35); J.save(); toast(`Bakına ${Math.round(l)} litr töküldü`, 2.5); } });
    // the car's own heater from outside: it needs the engine, so lighting it starts the engine and putting it out stops it
    L.push(G.engine ? { t: heatText(), go() { if (G.heat === 1) { G.heat = 2; engine(); toast('Peç və mühərrik söndü', 2); } else { G.heat = [2, 0, 3, 1][G.heat]; toast('Maşının peçi: ' + ['', 'zəif', 'orta', 'güclü'][G.heat], 1.6); } J.save(); }, keep: true }
      : { t: 'Peçi yandır', off: G.fuel <= 0 ? 'bak boşdur' : G.cond <= 0 && 'mühərrik işləmir', go() { G.heat = G.heat || 2; engine(); toast(`Mühərrik işləyir, salon isinir: ${Math.round(G.cabin)}°`, 2.5); J.save(); }, keep: true });
    if (M.rack === 3) L.push({ t: 'Dam çadırında yat', off: hand() ? 'əliniz doludur' : lid ? 'baqaj açıqdır' : G.hour >= 8 && G.hour < 18 && 'hələ tezdir, 18:00-dan sonra', go() { night('camp'); return false; } });
    L.push({ t: 'Maşına min', off: hand() ? 'əliniz doludur' : lid && 'baqaj açıqdır', main: true, go() { tryIn(); return false; } }); return L.map(o => ({ ...o, main: o.main && !o.off }));
  },
});
function openCar() { $('carMenu').querySelector('b').textContent = foot.on ? 'Maşın' : 'Salon'; if (!foot.on) { carMenu.open(); return blip(660, 0.04); } carMenu.lock = !!document.pointerLockElement; unlock(); clearKeys(); $('hint').hidden = true; carMenu.open(); blip(660, 0.04); }
// The parcel is put on the table and its owner is told about it face to face. Where nobody is there, the money comes to the phone.
const TO_TABLE = () => near.inside ? foot.room ? `Yükü ${near.inside === true ? 'dəyirmi masa' : near.inside}ya qoyun` : `Yükü içəri, ${near.inside === true ? 'dəyirmi masa' : near.inside}ya aparın` : 'Yükü yolun kənarındakı masaya aparın';
const onTable = () => J.G.job?.where === 'table', LM = new THREE.Matrix4(), tableM = s => LM.makeRotationY(s.table[3]).setPosition(s.table[0], s.table[1], s.table[2]);
function give() { J.stow('table'); J.save(); prompt = ''; thud(0.45, 240, 0.4); }
function settle(id) { const j = J.G.job, s = J.stop(id); J.G.at = id; const d = J.deliver(), g = J.G.told?.[j?.from]; if (d && g && j.from !== 'baytar') g.al = (g.al || 0) + 1; /* work done for a shop counts there like a purchase */ if (d) { left = { kind: j.kind, m: tableM(s).clone() }; J.save(); } return d; }
// ---------- The cows ----------
let herd = null, petting = null, petW = 0, mooT = 9; const PL = new THREE.Vector3(), PR = new THREE.Vector3(), inBarn = () => foot.on && foot.room?.id === 'tovle';
function petCow() { const q = herd.near(foot); if (!q) return; herd.pet(q); petting = q; prompt = ''; moo(q, 0.5); }
function moo(q, k = 1) { // a low voice that opens and closes
  if (!A) return; const c = A.c, t = c.currentTime + 0.15, len = 1.1 + k * 0.7, f0 = (q.size > 1.1 ? 84 : 118) * (0.94 + (q.i % 5) * 0.03), g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), D = Math.hypot(q.x - foot.x, q.z - foot.z);
  for (const [n, d] of [[o, 1], [o2, 1.006]]) { n.type = 'sawtooth'; n.frequency.setValueAtTime(f0 * 0.86 * d, t); n.frequency.linearRampToValueAtTime(f0 * 1.12 * d, t + len * 0.35); n.frequency.linearRampToValueAtTime(f0 * 0.92 * d, t + len); n.connect(f); n.start(t); n.stop(t + len + 0.1); }
  f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(220, t); f.frequency.linearRampToValueAtTime(620, t + len * 0.4); f.frequency.linearRampToValueAtTime(260, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.075 * k * SET.vol / 100 * clamp(1.2 - D / 14, 0.2, 1), t + len * 0.25); g.gain.linearRampToValueAtTime(0.0001, t + len); f.connect(g).connect(c.destination);
}
function herdTick(dt) {
  if (!herd) return; const b = inBarn(); herd.update(dt, b ? foot : null); if (b && (mooT -= dt) < 0) { mooT = 14 + Math.random() * 20; moo(herd.cows[Math.random() * herd.cows.length | 0]); }
  if (petting && (!petting.pet || !b || foot.speed > 0.4)) petting = null; petW += ((petting ? 1 : 0) - petW) * (1 - Math.exp(-dt * 6)); if (petW < 0.01 || !foot.on || hand()) return;
  const q = petting || herdTick.q; herdTick.q = q; if (!q) return; if (petting) { let k = Math.atan2(PL.x + PR.x - 2 * foot.x, PL.z + PR.z - 2 * foot.z) - foot.yaw; k = Math.atan2(Math.sin(k), Math.cos(k)); if (PL.x) foot.yaw += k * (1 - Math.exp(-dt * 6)); foot.group.rotation.y = foot.yaw; }
  herd.cheeks(q, PL, PR); foot.group.updateMatrix(); foot.rig.hold(petW, PR, PL);
}
const HM = new THREE.Matrix4(), HG = new THREE.Matrix4(), HL = new THREE.Vector3(), HR = new THREE.Vector3(), LAY = new THREE.Matrix4().makeTranslation(0, 0.815, -1.58), SHELF = { vaksin: [-0.38, -0.78, 0.06], yem: [0.42, -0.74, Math.PI / 2], sovqat: [-0.38, -0.78, -0.12], erzaq: [-0.95, -1.9, 0.1, 1.01], derman: [-1.45, -0.9, 0.12, 1.02], sement: [2.75, -2.2, 0.08, 1.045], suse: [2.75, -2.2, 0.08, 1.045], mektub: [-0.55, -0.9, 0.1, 1.02] }; // on the counter of the shop it comes from
function cargoTick(dt) {
  car.open = clamp((car.open || 0) + (lid ? dt / 0.75 : -dt / 0.5)); const o = car.open, e = o * o * (3 - 2 * o); model.lift(e); model.trunk.visible = o > 0.004;
  const j = J.G.job, w = j ? j.where : 'left', live = state !== 'menu' && state !== 'intro'; if (j) left = null; else if (left && Math.hypot(left.m.elements[12] - me().x, left.m.elements[14] - me().z) > 140) left = null; people.chores.parcel = left;
  const kind = j?.kind || left?.kind, h = HOLD[kind], gh = EV.inHand(), up = live && foot.on && (w === 'hand' || !!gh); holdW += ((up ? 1 : 0) - holdW) * (1 - Math.exp(-dt * 11));
  if (foot.on) { foot.group.updateMatrix(); if (gh) cargo.hold = HOLD[gh]; else if (h && w === 'hand' || !cargo.hold) cargo.hold = h; const q = cargo.hold; if (q && foot.rig.hold && holdW > 0.01) { HL.set(q.hx, q.y + q.hy, q.z).applyMatrix4(foot.group.matrix); HR.set(-q.hx, q.y + q.hy, q.z).applyMatrix4(foot.group.matrix); foot.rig.hold(holdW, HL, HR); } }
  let m = null; if (!live || !h) m = null; else if (w === 'hand') m = foot.on && HM.makeTranslation(0, h.y, h.z).premultiply(foot.group.matrix); else if (w === 'boot' && !(model.deck && !(car.open > 0.02))) { model.root.updateMatrixWorld(true); m = HM.copy(LAY); m.elements[14] -= (model.deck ? 0.42 : 0) + (model.ra || 0); m.premultiply(model.body.matrixWorld); } else if (w === 'left') m = left.m; else if (w === 'table') m = tableM(J.stop(j.to));
  else if (people.carrier) { const q = people.carrier, k = q.job; m = k.k > 1 || k.k === 1 && k.t > 0.7 ? HM.makeTranslation(0, h.y - k.low, h.z).premultiply(q.rig.group.matrix) : null; } // on its way from the cabinet
  else { const r = ROOMS.find(r => r.id === j.from), p = SHELF[kind]; m = r && p && HM.makeRotationY(p[2]).setPosition(p[0], r.floor + (p[3] || 1.05), p[1]).premultiply(r.m); }
  for (const k of GKEY) {
    const c = goods[k], v = EV.where(k), H = HOLD[k], R = ROOMS.find(r => r.id === 'nene'); let g = null;
    if (!live) g = null; else if (v === 'hand') g = foot.on && HG.makeTranslation(0, H.y, H.z).premultiply(foot.group.matrix); else if (v === 'boot' && !(model.deck && !(car.open > 0.02))) { model.root.updateMatrixWorld(true); g = HG.copy(GLAY[k]); g.elements[14] -= (model.deck ? 0.17 : 0) + (model.ra || 0); g.premultiply(model.body.matrixWorld); } else if (EV.seen(k) && R) { const p = GPUT[k]; g = HG.makeRotationY(p[2]).setPosition(p[0], R.floor, p[1]).premultiply(R.m); }
    c.update(dt, g ? { kind: k, where: v || 'home', m: g } : null); if (v === 'hand' && !foot.group.visible || v === 'boot' && o < 0.004 || g && !v && Math.hypot(R.x - me().x, R.z - me().z) > 40) c.root.visible = false;
  }
  cargo.update(dt, m ? { kind, where: w === 'table' ? 'left' : w || (people.carrier ? 'npc-hand' : 'npc'), m } : null); if (w === 'hand' && !foot.group.visible || w === 'boot' && o < 0.004) cargo.root.visible = false;
}
function getOut() {
  const clear = (l, f, r = 0.3) => { const [x, z] = beside(l, f), p = { x, z }; return !push(p, r, null); }, room = s => foot.rig.hero && !(s < 0 && cabin.guest) && clear(s * SPOT[0], SPOT[1]) && clear(s * 1.5, 0.05), side = [1, -1].find(room), free = side ? [side * SPOT[0], SPOT[1], side] : [[1.32, 0.05, 1], [-1.32, 0.05, -1], [0, -2.6, 0], [0, 2.6, 0]].find(([l, f]) => clear(l, f)); if (!free) return toast('Burada qapı açılmır, maşını bir az çəkin', 2);
  carMenu.close(); const [x, z] = beside(free[0], free[1]); car.vx = car.vz = car.r = 0; clearKeys(); const inside = camMode === 4 || camMode === 2; foot.enter(x, z, car.yaw + free[2] * 1.2); foot.from = inside ? null : cp.clone(); foot.seen = inside ? null : look.clone(); if (inside) snap = true;
  ml.yaw = Math.atan2(Math.sin(car.yaw - cYaw + (inside ? 0 : ml.yaw)), Math.cos(car.yaw - cYaw + (inside ? 0 : ml.yaw))); ml.pitch = 0; $('hint').hidden = true; if (side) { hop = { side, dir: -1, t: 0, w: inside ? 1 : 0, a: seat.start(foot.rig, side, -1, { root: foot.group }) }; hop.eye = shotAt(side); hop.a.step(0); } else door();
  if (J.G.dog && !run && !hop) letDog(x, z);
}
function letDog(x = foot.x, z = foot.z) {
  if (J.G.dog && !run) { const [a, b] = [[-1.5, 0.1], [1.6, -1.2], [1.6, 1.4]].map(p => beside(...p)).find(([x, z]) => !push({ x, z }, 0.22, null)) || [x, z]; heel(a, b, car.yaw - 1.2); }
}
// ---------- The door and the way through it ----------
// hop: the seconds between the ground and the seat. dir 1 in, -1 out; w: how far the camera has gone to its place behind the door
let hop = null, hopW = 0, hopEye = null; const HV = new THREE.Vector3();
const shotAt = s => { for (const [l, f] of [[3.0, -2.9], [2.0, -3.4], [3.6, -1.2]]) { const [x, z] = beside(s * l, f); if (!push({ x, z }, 0.35, null)) return [l, f]; } return null; }; // a clear place to look from, or the usual view
function unhop() { if (!hop && !hopW) return; hop = null; hopW = 0; seat.reset(); foot.group.rotation.set(0, foot.yaw, 0); }
function hopIn() {
  const s = Math.sin(car.yaw), c = Math.cos(car.yaw), l = c * (foot.x - car.x) - s * (foot.z - car.z), side = l < 0 ? -1 : 1, [x, z] = beside(side * SPOT[0], SPOT[1]);
  if (!foot.rig.hero || (foot.room || null) !== (roomAt(x, z) || null) || side < 0 && cabin.guest || push({ x, z }, 0.25, null)) return false; clearKeys(); stand = null; $('hint').hidden = true; hop = { side, dir: 1, t: 0, a: null, eye: shotAt(side) }; return true;
}
// moves the body; the walk to the handle first
function hopTick(dt) {
  const h = hop; dt *= h.fast ? 2.2 : 1; h.t += dt; foot.t += dt; foot.still = 0;
  if (!h.a) {
    const [x, z] = beside(h.side * SPOT[0], SPOT[1]), dx = x - foot.x, dz = z - foot.z, d = Math.hypot(dx, dz); if (d > 0.12 && h.t < 3) return foot.step(dt, dx / d * clamp(d * 2.2, 0.35, 1), dz / d * clamp(d * 2.2, 0.35, 1), false, car);
    let y = car.yaw - h.side * 0.92 - foot.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); if (Math.abs(y) > 0.5 && h.t < 3.6) { foot.yaw += clamp(y, -dt * 6, dt * 6); return foot.step(dt, 0, 0, false, car); }
    const s = Math.sin(car.yaw), c = Math.cos(car.yaw), u = foot.x - car.x, v = foot.z - car.z; foot.speed = 0; h.a = seat.start(foot.rig, h.side, 1, { root: foot.group, from: [c * u - s * v, s * u + c * v, foot.yaw - car.yaw] });
  }
  const a = h.a, end = a.step(dt); Object.assign(foot, { x: a.x, z: a.z, y: a.y, yaw: Math.atan2(Math.sin(a.yaw), Math.cos(a.yaw)) });
  if (J.G.dog && !run && h.dir > 0 && a.t > 2.1) walker.group.visible = false; cabin.dog.group.visible = !!J.G.dog && !run && !walker.group.visible; if (J.G.dog && !run && h.dir < 0 && a.t > 1.9 && !walker.group.visible) letDog(...beside(h.side * SPOT[0], SPOT[1]));
  if (!end) return; hop = null; if (h.dir > 0) { const w = hopW; getIn(true); hopW = w; snap = camMode === 4 || camMode === 2 || !h.eye; if (snap) hopW = 0; } else { const y = floorAt(foot.x, foot.z) ?? T.surface(foot.x, foot.z); foot.y = y; foot.group.position.y = y; foot.speed = 0; }
}
function getIn(quiet = false) { if (!foot.on || !quiet && hopIn()) return; unhop(); foot.leave(); walker.group.visible = false; ml.yaw = ml.pitch = 0; clearKeys(); snap = true; if (!quiet) door(); }
// an old wooden door: the wood sticks and slips on dry hinges, then the latch
const creaks = {};
function creak(r, open) {
  if (!A) return; const c = A.c, R = c.sampleRate, k = open ? 'o' : 's'; if (!creaks[k]) {
    const len = open ? 1.25 : 0.95, b = creaks[k] = c.createBuffer(1, len * R | 0, R), d = b.getChannelData(0), modes = [[310, 26, 0.9], [545, 34, 0.7], [890, 46, 0.42], [1420, 70, 0.16]]; let t = open ? 0.10 : 0.02; const end = open ? 1.02 : 0.62, S = modes.map(() => [0, 0]), hit = new Float32Array(d.length);
    while (t < end) { const u = (t - 0.02) / (end - 0.02), rate = open ? 34 + 62 * Math.sin(u * 2.5) ** 2 + 16 * Math.sin(u * 21) : 78 - 44 * u + 10 * Math.sin(u * 17); hit[t * R | 0] = (0.35 + 0.65 * Math.random()) * Math.sin(Math.min(1, u * 1.04) * Math.PI) ** 0.7; t += (1 + (Math.random() - 0.5) * 0.35) / rate; }
    modes.forEach(([f, q, g], i) => { const a = Math.exp(-q * 3.14 / R), w = 6.2832 * f / R, c1 = 2 * a * Math.cos(w), c2 = -a * a, s = S[i]; for (let n = 0; n < d.length; n++) { const y = hit[n] * Math.sin(w) + c1 * s[0] + c2 * s[1]; s[1] = s[0]; s[0] = y; d[n] += y * g; } });
    const knock = (at, f, v, q) => { for (let n = at * R | 0, i = 0; n < d.length && i < R * 0.16; n++, i++) d[n] += v * Math.exp(-i / R * q) * (Math.sin(6.2832 * f * i / R) + (Math.random() - 0.5) * 0.5); }; // latch, and the boards against the frame
    if (open) { knock(0, 1150, 0.35, 160); knock(0.05, 420, 0.4, 90); } else { knock(0.66, 105, 1.3, 30); knock(0.69, 980, 0.3, 150); }
    let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); for (let n = 0; n < d.length; n++) d[n] /= top;
  }
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), [x, z] = [r.x, r.z], D = Math.hypot(foot.x - x, foot.z - z); s.buffer = creaks[k]; s.playbackRate.value = 0.92 + Math.random() * 0.14; f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = (open ? 0.20 : 0.17) * SET.vol / 100 * clamp(1.3 - D / 16, 0.15, 1); s.connect(f).connect(g).connect(c.destination); s.start();
}
// something heavy put down on boards
function thud(wait, f, v) { if (!A) return; const c = A.c, t = c.currentTime + wait, n = c.sampleRate * 0.2 | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 8); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v * SET.vol / 100; s.connect(q).connect(g).connect(c.destination); s.start(t); }
function lidSound(open) { if (open) { thud(0, 1400, 0.10); thud(0.05, 420, 0.22); } else { thud(0.44, 160, 0.95); thud(0.47, 1200, 0.14); } }
function door() { if (!A) return; const c = A.c, t = c.currentTime; for (const [w, f, v] of [[0, 900, 0.10], [0.42, 150, 0.34]]) { const s = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * 0.16, c.sampleRate), d = b.getChannelData(0), q = c.createBiquadFilter(), g = c.createGain(); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 7); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v * SET.vol / 100 * 2; s.connect(q).connect(g).connect(c.destination); s.start(t + w); } }
function stepSound(fast, snowy) { if (!A || state !== 'drive') return; const c = A.c, n = c.sampleRate * (fast ? 0.13 : 0.17) | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); for (let i = 0; i < n; i++) { const k = i / n; d[i] = (Math.random() * 2 - 1) * Math.sin(k * 3.14) * (1 - k * 0.6) * (Math.random() < 0.55 ? 1 : 0.25); } s.buffer = b; q.type = 'bandpass'; q.Q.value = 0.8; q.frequency.value = (snowy > 0.4 ? 1500 : 520) * (0.9 + Math.random() * 0.2); g.gain.value = (fast ? 0.17 : 0.11) * SET.vol / 100; s.connect(q).connect(g).connect(c.destination); s.start(); }
$('hint').onpointerdown = e => { e.preventDefault(); if (prompt) pressF(); else if (!J.G.engine && !foot.on) engine(); }; for (const n of ['pointerup', 'pointerleave', 'pointercancel']) $('hint').addEventListener(n, freeF);
// where the keys send us, seen from the camera
function footTick(dt) {
  document.body.classList.toggle('walk', foot.on && state === 'drive'); if (!foot.on) return; if (tea.on) return tea.foot(dt); if (meal.on) return meal.foot(dt); if (hop) return hopTick(dt); const a = cYaw + ml.yaw, go = state === 'drive' && !shooting() && !carMenu.on && !(stand && !(key.gas || key.brake || key.left || key.right)), f = go ? (key.gas ? 1 : 0) - (key.brake ? 1 : 0) : 0, l = go ? (key.left ? 1 : 0) - (key.right ? 1 : 0) : 0, n = Math.hypot(f, l) || 1, s = Math.sin(a), c = Math.cos(a);
  let k = a - foot.yaw; k = Math.atan2(Math.sin(k), Math.cos(k)); foot.look = (foot.look || 0) + ((Math.abs(k) < 1.9 ? clamp(k, -0.9, 0.9) * 0.7 : 0) - (foot.look || 0)) * (1 - Math.exp(-dt * 5)); // the head follows the eyes
  if (stand && !go) { // the step or two to the place where the boot is within reach
    const [x, z] = beside(...stand), dx = x - foot.x, dz = z - foot.z, d = Math.hypot(dx, dz); stand.t = (stand.t || 0) + dt; if (d > 0.1 && stand.t < 1.6) foot.step(dt, dx / d * clamp(d * 2.5, 0.3, 1), dz / d * clamp(d * 2.5, 0.3, 1), false, car);
    else { let y = car.yaw - foot.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); foot.yaw += y * (1 - Math.exp(-dt * 9)); foot.step(dt, 0, 0, false, car); if (stand.t > 2.4 || Math.abs(y) < 0.04) stand = null; }
  } else { stand = null; foot.step(dt, (s * f + c * l) / n, (c * f - s * l) / n, !!key.run && !hand(), car); }
}
const kmOf = (a, b) => az(J.roadKm(a, b)) + ' km';
const btn = (a, t, c = '', dis = false) => `<button data-a="${a}" class="${c}" ${dis ? 'disabled' : ''}>${t}</button>`;
// the keeper of the place greets you; everything said comes from the state of the trip
function speech(s) {
  const G = J.G, j = G.job, C = J.CARGO, d = news?.d, t = [];
  if (news?.r) t.push(`Sizi yolda tapıb gətirdik. Haqqı ${$m(news.r.fee)}.${news.r.lost ? ` ${news.r.lost} yolda qaldı.` : ''} Artıq səhərdir.`);
  if (d) t.push(`${d.name} gəlib çatdı, sağ olun! Haqqınız ${$m(d.pay)}.`);
  if (first && s.id === 'nene') t.push('Gəldin, şükür. Keç, isin, çay dəmdədir. Babanın maşını həyətdədir, açarı da sənə qoyub. Kamal qarajda səni soruşurdu.');
  if (!t.length && EV.sold(s.id).length) { const w = EV.where(EV.sold(s.id)[0]); t.push({ bazar: w ? 'Qutunu baqaja qoydurdum. Nənənə salam de, unu ələyib yoğursun.' : 'Nənən üçün gəlmisən? Un da var, çay da. Yağı özüm seçərəm.', tikinti: w ? 'Bağladım, baqajdadır. Yaş yerə qoyma.' : 'Nənənin odunudur? Qurusunu ayırmışam, palıddır.', aptek: w ? G.ev.debt ? 'Apar, içsin. Pul qaçmır, olanda verərsən.' : 'Səhərlər, yeməkdən sonra. O bilir, amma sən yenə de.' : 'Nənənin dərmanı rəfdədir, adını yazmışam.' }[s.id]); }
  if (!t.length) t.push(J.PEOPLE[s.id] ? phone.talk(s.id, true) : s.host ? 'Qəsəbənin çıxışında tək ev. Pəncərədən işıq gəlirsə, Lalə evdədir.' : 'Boş daxmadır. Sobanı yandırıb isinmək olar.'); return t.join(' ');
}
function sheet() {
  const G = J.G, s = J.stop(G.at), p = J.PEOPLE[s.id], fc = J.forecast(), h = [], job = G.job, b = btn, fuel = s.type === 'fuel', home = s.type === 'home';
  h.push(`<header>${p ? `<div class="face">${portrait(p.look)}</div>` : ''}<div><h2>${s.name}</h2>${p ? `${p.who}, ${/^YDM/.test(p.role) ? p.role : p.role[0].toLocaleLowerCase('az') + p.role.slice(1)}` : s.host ? 'Lalə burada yaşayır' : 'Sığınacaq'}</div></header><blockquote>${speech(s)}</blockquote>`);
  if (news?.d) { const d = news.d; h.push(`<p class="sum">${d.base} ₼ × ${az(d.mult)} hava × ${d.cond}% yük = <b>${$m(d.pay)}</b></p>`); }
  if (job) h.push(`<div class="rw flat">${cargoIcon(job.kind)}<span><b>${J.CARGO[job.kind].name}</b>${job.on ? `${J.stop(job.to).to} aparılır, ${Math.round(job.cond)}% salamatdır` : `${J.stop(job.from).from} götürülməlidir`}</span></div>`);
  for (const k of EV.sold(s.id)) { const g = EV.GOODS[k], w = EV.where(k), cr = EV.credit(k); h.push(`<div class="rw flat">${k === 'odun' ? uiIcon('odun') : cargoIcon(k)}<span><b>${g.name}</b>${w ? w === 'bag' ? 'Çantanızdadır' : 'Baqajınızdadır' : `Nənənin siyahısından, ${EV.when(k)}`}</span></div>`); if (!w) h.push(`<div class="row">${b('buy-' + k, cr ? `Nisyə götür, ${$m(g.price)}` : `Al, ${$m(g.price)}`, '', G.money < g.price && !cr)}</div>`); }
  if (s.id === 'aptek' && G.ev?.debt) h.push(`<div class="row">${b('repay', `Dərmanın borcunu ver, ${$m(G.ev.debt)}`, '', G.money < G.ev.debt)}</div>`);
  const q = [];
  if (fuel) q.push(b('fuel', J.TANK - G.fuel + J.canMax() - G.can < 1 ? 'Bak doludur' : `${J.canMax() - G.can < 1 ? 'Bakı' : J.TANK - G.fuel < 1 ? 'Bidonu' : 'Bakı və bidonu'} doldur, ${$m(J.fuelCost())}`, 'fuel', J.TANK - G.fuel + J.canMax() - G.can < 1));
  if (home || s.rest || fuel) q.push(b('rest2', '2 saat gözlə')); if (home || s.rest) q.push(b('restm', 'Səhərə qədər yat'));
  if (q.length) h.push(`<div class="row">${q.join('')}</div>`);
  h.push(`<div class="row end">${b('go', foot.on ? 'Çölə çıx' : 'Yola çıx', 'go')}${b('phone', 'Telefon')}</div><footer><span>${uiIcon('cash')}${$m(G.money)}</span><span>${uiIcon('fuel')}${Math.round(G.fuel)}/${J.TANK} l</span><span>${uiIcon('cond')}${Math.round(G.cond)}%</span></footer>`);
  h.push(`<p class="wx">Gün ${G.day}, ${J.clock()}. ${fc[0].name}, ${Math.round(ENV.temp)}°. ${fc.slice(1).map(f => `${Math.max(1, Math.round(f.in))} saata ${f.name.toLowerCase()}`).join(', ')}.</p>`);
  $('sheetIn').innerHTML = h.join('');
}
$('sheetIn').addEventListener('click', e => {
  const a = e.target.closest('button')?.dataset.a; if (!a) return; audioOn();
  if (a === 'go') return depart(); if (a === 'phone') return phone.open('home');
  if (a === 'fuel') J.refuel(); if (a === 'repay' && EV.repay()) blip(880, 0.07); if (a.startsWith('buy-') && EV.buy(a.slice(4))) { if (a === 'buy-derman') blip(520, 0.07); else thud(0.1, 190, 0.5); }
  if (a === 'rest2') J.rest(2); if (a === 'restm') J.rest(J.tillMorning()); if (a.startsWith('rest')) { applyEnv(J.G.hour, J.weather(), SUN); post.has = false; }
  news = null; J.save(); sheet(); $('sheetIn').querySelector(`[data-a="${a}"]`)?.focus();
});

// ---------- Phone ----------
let mapView = 'all', held = false, mv = null; // mv: centre and zoom of the big map
// Messages: a small note slides in, J opens it. The one who writes is not disturbed by our driving.
const note = { id: '', t: 0 }, who = id => people?.all.find(p => p.id === id), hearts = id => who(id)?.words?.bond?.({ G: J.G, T: J.G.told?.[id] || {} })?.n || 0;
const sms = makeSms(J, {
  bond: hearts, near: () => foot?.on && foot.room?.id || '', take(kind) { const q = J.board().find(o => o.kind === kind); if (!q || J.G.job) return; J.take(q); news = null; J.save(); blip(880, 0.09); },
  need: EV.answer, onNew(id, text) { if (state !== 'drive' && state !== 'stop' && state !== 'talk') return; if (phone.app !== 'chat:' + id) { note.id = id; note.t = 7; $('note').innerHTML = `<i class="face">${portrait(J.PEOPLE[id].look)}</i><span><b>${J.PEOPLE[id].who}</b><em>${text}</em></span>${isTouch ? '' : '<kbd>J</kbd>'}`; } blip(740, 0.05); blip(990, 0.07, 0.09); },
  changed() { badge(); if (/^(chat|msgs|home)/.test(phone.app)) phone.draw(); },
});
const badge = () => { const n = sms.unread, b = $('bPhone').querySelector('u'); b.textContent = n || ''; b.hidden = !n; };
$('note').onclick = () => { audioOn(); if (note.id) phone.open('chat:' + note.id); };
function noteTick(dt) { if (note.t > 0) note.t -= dt; const on = note.t > 0 && (state === 'drive' || state === 'stop') && !paused && phone.app !== 'chat:' + note.id; if (!on && note.t <= 0) note.id = ''; if ($('note').hidden === on) $('note').hidden = !on; }
const phone = makePhone({
  store, from: () => lastI, state: () => state, temp: () => Math.round(ENV.temp), sms, help: callHelp, shoot: () => { shot = true; },
  route: id => { J.G.way = J.G.way === id ? null : id; J.save(); }, dropped: () => { news = null; if (state === 'stop') sheet(); },
  // the map and the settings stop the clock; with the other apps you can keep driving
  change(a, was) {
    if (a.startsWith('chat:')) { note.t = 0; note.id = ''; } if (!was) { unlock(); if (a) blip(660, 0.05); } const stop = BOARDS.includes(a); if (stop && state === 'drive' && !paused) { paused = held = true; clearKeys(); } else if (!stop && held) { paused = held = false; last = performance.now(); }
    if (a === 'map') { mv = null; mapTab(); } if (a === 'set') { setTab(); $('setTabs').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); } if (a === 'map') $('vAll').focus({ preventScroll: true }); if (a === 'bag') bag.draw(true);
    if (a === 'camera') { zoom = 1; $('camZoom').textContent = '1,0×'; ml.yaw = state === 'stop' ? 2.6 : ml.yaw; ml.pitch = 0; snap = true; } else if (was === 'camera') { ml.yaw = ml.pitch = 0; snap = true; unlock(); }
    if (!a) { J.save(); if (state === 'stop') sheet(); if (paused && !held) pauseCard(was); }
  },
});
const bag = makeBag({
  near: () => state === 'stop' || !foot.on || Math.hypot(foot.x - car.x, foot.z - car.z) < 4,
  use(k) { if (k === 'phone') return phone.open('home'); if (k === 'cup' && J.sip()) { J.save(); blip(420, 0.05); } if (k === 'kete' && J.bite()) { J.save(); blip(360, 0.05); } },
}); dressSettings();
let shot = false, zoom = 1; const shooting = () => phone.app === 'camera';
// the picture is cut out of the frame that has just been drawn, exactly what the finder shows
function snapPhoto() {
  shot = false; const b = $('finder').getBoundingClientRect(), k = canvas.width / innerWidth, c = document.createElement('canvas'), w = Math.min(640, Math.round(b.width * k)); c.width = w; c.height = Math.round(w * b.height / b.width);
  c.getContext('2d').drawImage(canvas, b.left * k, b.top * k, b.width * k, b.height * k, 0, 0, c.width, c.height);
  let s = null, bd = 45; for (const o of J.STOPS) { const d = Math.hypot(me().x - o.x, me().z - o.z); if (d < (o.type === 'view' ? 45 : 32) && d < bd) { bd = d; s = o; } }
  const place = s ? s.name : T.townDist(me().x, me().z) < 1 ? J.TOWN_NAME : 'Yolda', ok = phone.add(c.toDataURL('image/jpeg', 0.82), place), p = s?.type === 'view' ? J.photo(s.id) : 0;
  $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); blip(1500, 0.03); blip(700, 0.05, 0.05); J.save();
  toast(p ? `${place}: mənzərə şəkli satıldı, +${$m(p)}` : ok ? 'Şəkil qalereyadadır' : 'Yaddaş doludur: köhnə şəkilləri silin');
}
// where the route leads: a place picked on the map wins over the job
const goalId = () => J.G.way || ride?.goal || (dateOn() ? 'restoran' : '') || J.target();
function mapTab() {
  const box = $('mapBox'), c = $('bigMap'), W = box.clientWidth, H = box.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), town = mapView === 'town', fit = town ? Math.min(W / 330, H / 230) : Math.min(W, H) / 2660, k0 = Math.max(fit, town ? 1.5 : 0.19), big = k0 > fit * 1.02;
  if (!mv) mv = { x: town ? MAP.town.x : big ? me().x : 0, z: town ? MAP.town.z : big ? me().z : 20, m: 1 };
  const v = mv; v.x = clamp(v.x, -1300, 1300); v.z = clamp(v.z, -1300, 1300); v.k = k0 * v.m; v.min = fit / k0;
  c.width = W * dpr; c.height = H * dpr; const g = goalId(), t = g && J.stop(g);
  drawPaper(c.getContext('2d'), { w: c.width, h: c.height, x: v.x, z: v.z, k: v.k * dpr, dpr, route: t ? pathOf(lastI, t.i) : null, car: me(), parked: foot.on && car, town });
  const pos = (x, z) => [W / 2 - (x - v.x) * v.k, H / 2 - (z - v.z) * v.k], lab = [], near = s => T.townDist(s.x, s.z) < 1;
  if (!town) { const [x, y] = pos(MAP.town.x, MAP.town.z); lab.push(`<button class="pin town" data-v="town" style="left:${x}px;top:${y - (g && near(J.stop(g)) ? 46 : 30)}px">${J.TOWN_NAME}</button>`); }
  for (const s of J.STOPS) { if (s.host && !homeKnown() && s.id !== g || town !== near(s) && !(s.id === g && !town)) continue; const [x, y] = pos(s.x, s.z); if (x < 0 || y < 0 || x > W || y > H) continue; lab.push(`<button class="pin ${s.type} ${s.id === g ? 'goal' : ''} ${x > W - 175 || s.id === 'baliqci' || s.id === 'koma' || s.id === 'ydm3' || (!town && near(s)) ? 'l' : ''} ${town ? { bazar: 'up', baytar: 'up', aptek: 'dn', restoran: 'dn' }[s.id] || 'tn' : ''}" data-s="${s.id}" style="left:${x}px;top:${y}px"><i></i><span>${s.name}</span></button>`); }
  $('pins').innerHTML = lab.join(''); $('vAll').setAttribute('aria-pressed', !town); $('vTown').setAttribute('aria-pressed', town);
  $('mapInfo').textContent = t ? `${J.G.way ? 'Seçdiyiniz yer' : ride.goal || dateOn() ? 'Lalə ilə' : J.G.job.on ? 'Yükü çatdırın' : 'Yükü götürün'}: ${t.name}, ${kmOf(lastI, t.i)}` : 'Marşrut çəkmək üçün xəritədə yer seçin.'; $('wayOff').hidden = !J.G.way;
}
$('pins').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (dragged) return; if (b.dataset.v) { mapView = 'town'; mv = null; } else J.G.way = b.dataset.s === J.G.way || b.dataset.s === J.target() ? null : b.dataset.s; mapTab(); });
$('vAll').onclick = () => { mapView = 'all'; mv = null; mapTab(); }; $('vTown').onclick = () => { mapView = 'town'; mv = null; mapTab(); }; $('wayOff').onclick = () => { J.G.way = null; mapTab(); };
$('nearFuel').onclick = () => { const f = J.STOPS.filter(s => s.type === 'fuel').sort((a, b) => J.roadKm(lastI, a.i) - J.roadKm(lastI, b.i))[0]; J.G.way = f.id; mapView = 'all'; mv = null; mapTab(); };
// drag to move, wheel or two fingers to zoom
const pts = new Map(); let dragged = false, raf = 0; const redraw = () => { raf ||= requestAnimationFrame(() => { raf = 0; if (phone.app === 'map') mapTab(); }); };
const zoomMap = q => { mv.m = clamp(mv.m * q, Math.min(1, mv.min), 6); redraw(); };
$('mapBox').addEventListener('pointerdown', e => { if (!pts.size) dragged = false; pts.set(e.pointerId, [e.clientX, e.clientY]); });
addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p || !mv) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (!dragged && Math.hypot(dx, dy) < 6) return; dragged = true;
  if (pts.size === 2) { const o = [...pts].find(a => a[0] !== e.pointerId)[1]; zoomMap(Math.hypot(e.clientX - o[0], e.clientY - o[1]) / Math.max(20, Math.hypot(p[0] - o[0], p[1] - o[1]))); }
  else { mv.x += dx / mv.k; mv.z += dy / mv.k; redraw(); } p[0] = e.clientX; p[1] = e.clientY;
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => pts.delete(e.pointerId));
$('mapBox').addEventListener('wheel', e => { e.preventDefault(); if (mv) zoomMap(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
addEventListener('resize', () => { if (phone.app === 'map') mapTab(); });
const SUBC = ['sub', 'subBold', 'subName', 'subNC'], SUBS = ['subSize', 'subNS', 'subBg'];
const subLook = () => { const c = `z-${SET.subSize} bg-${SET.subBg} n-${SET.subNS}${SET.subBold ? ' bold' : ''}`; $('subs').className = c; $('talk').className = c; $('subDemo').className = c; $('subDemo').innerHTML = subHtml('Lalə', 'Hələ ordasan?'); };
const SL = { radioVol: '%', mouse: '%', steer: '%', fov: '°', dist: '%', vol: '%' };
function setTab() { for (const k in SL) { $('s-' + k).value = SET[k]; $('o-' + k).textContent = (k === 'fov' && SET[k] > 0 ? '+' : '') + SET[k] + SL[k]; const e = $('s-' + k); e.style.setProperty('--p', (SET[k] - e.min) / (e.max - e.min) * 100 + '%'); } for (const k of ['invY', 'back', 'fps', 'map', ...SUBC]) $('s-' + k).checked = SET[k]; for (const k of SUBS) { $('s-' + k).value = SET[k]; $('s-' + k).put?.(); } subLook(); }
const applySet = () => { store.set('set', SET); $('fps').hidden = $('fpsDot').hidden = !SET.fps; $('map').hidden = !SET.map; subLook(); };
for (const k in SL) $('s-' + k).addEventListener('input', e => { SET[k] = +e.target.value; applySet(); setTab(); });
for (const k of ['invY', 'back', 'fps', 'map', ...SUBC]) $('s-' + k).addEventListener('change', e => { SET[k] = e.target.checked; applySet(); });
for (const k of SUBS) $('s-' + k).addEventListener('change', e => { SET[k] = e.target.value; applySet(); });
$('setDef').onclick = () => { Object.assign(SET, DEF); applySet(); setTab(); }; applySet();
const stopText = near => { const G = J.G; return near.type === 'view' ? 'F: telefonla şəkil çək' : near.type === 'fuel' ? 'F: yanacaq doldur' : near.type === 'shelter' ? 'F: isin və dincəl' : near.type === 'house' ? 'F: evə gir' : near.type === 'food' ? 'F: içəri keç' : `F: ${near.name}`; };
let idleT = 0, flapT = 0;
function driveLogic(dt) {
  if (J.tick(dt, car, inp, foot.on ? foot : null) === 'frozen') return callHelp(); const m = me(), walk = foot.on;
  if (m.q.d < 30) lastI = m.idx; near = null; prompt = '';
  let nd = walk ? 17 : 12; for (const s of J.STOPS) { const d = Math.hypot(m.x - s.x, m.z - s.z); if (d < nd || walk && !near && d < s.yard) { nd = d; near = s; } }
  arrive(); const G = J.G; if (G.order && !G.order.told && subT <= 0 && J.orderReady()) { G.order.told = 1; sms.push('qaraj', `Hissə gəldi: ${J.PARTS[G.order.id].name}. Yolun düşəndə maşını gətir, taxım.`); } if (near && G.way === near.id) G.way = null; const far = car.off > 170 || Math.max(Math.abs(car.x), Math.abs(car.z)) > T.HALF - 90; let t = '';
  if (G.bang) { G.bang = 0; bump(0.35, t => (Math.random() * 2 - 1) * Math.exp(-t * 16) + Math.sin(6.283 * 62 * t) * Math.exp(-t * 9), 0.5, 2600); toast(G.mods.spare && !G.used ? 'Təkər partladı. Dayanın, düşün və G ilə təkəri dəyişin' : 'Təkər partladı. Ehtiyat yoxdur, yavaş-yavaş Kamala sürün', 6); J.save(); }
  if (G.flat && !walk && car.speed > 1.5 && (flapT -= dt * car.speed) < 0) { flapT = 2.4; bump(0.09, t => Math.sin(6.283 * 70 * t) * Math.exp(-t * 34), 0.16, 900); }
  stuckT = inp.gas > 0.5 && G.engine && car.speed < 0.7 ? stuckT + dt : car.speed > 2 ? 0 : stuckT;
  if (walk) {
    const [dx, dz] = doorAt(), dd = Math.min(Math.hypot(foot.x - dx, foot.z - dz), Math.hypot(foot.x - beside(-1.32, 0.05)[0], foot.z - beside(-1.32, 0.05)[1])), away = near ? Math.hypot(car.x - near.x, car.z - near.z) : 0;
    const j = G.job, tb = here() && jobHand() && near.table, gh = EV.inHand(), room = foot.room, keeper = near && people.all.find(p => p.id === (near.host || near.id)); { const q = chat.quiet && people.all.find(p => p.id === chat.quiet); if (q && (q.room ? !room : Math.hypot(foot.x - q.x, foot.z - q.z) > 25)) { chat.quiet = ''; chat.had.clear(); } }
    if (onTable() && here() && (!keeper || keeper.rig === 'failed' || keeper.set && !keeper.here)) { const who = J.PEOPLE[near.id].who, d = settle(near.id); if (d) { news = keeper ? null : { d }; toast(keeper ? `${who} indi burada deyil, pulu telefona göndərdi: +${$m(d.pay)}` : `${d.name} təhvil verildi, +${$m(d.pay)}`, 3.5); } } // after a goodbye the talk starts again only when we come back
    if (carMenu.on || hop) t = ''; else if (tb && Math.hypot(foot.x - tb[0], foot.z - tb[2]) < 1.7) { prompt = 'give'; t = 'F: yükü masaya qoy'; }
    else if (gh && room?.id === 'nene') { const p = GPUT[gh], [x, z] = toWorld(room, p[0], p[1]); if (Math.hypot(foot.x - x, foot.z - z) < 1.75) { prompt = 'put'; t = gh === 'odun' ? 'F: odunu sobanın yanına qoy' : 'F: ərzağı mətbəxə qoy'; } else t = gh === 'odun' ? 'Odunu sobanın yanına aparın' : 'Ərzağı mətbəxə aparın'; }
    else if (dd < 1.5 && !hand() && !lid) { prompt = 'in'; t = isTouch ? 'F: maşına min' : 'F: maşına min. G: maşın menyusu'; } else if (byCar() && !people.near(foot)) { prompt = 'car'; t = tb ? TO_TABLE() : hand() ? 'G: yükü baqaja qoy' : lid ? 'G: baqajı bağla' : stowed() && here() || homeWith() ? 'G: yükü götür' : 'G: maşın menyusu'; }
    else if (!room && !hand() && !people.near(foot) && lot.near(foot) && (lot.own(lot.near(foot)) ? !G.trial : 1)) { const id = lot.near(foot), c = CARS[id]; if (!lot.own(id)) { prompt = 'lot'; t = `F: ${c.name}, bax`; } else if (Math.hypot(car.x - foot.x, car.z - foot.z) < 60) { prompt = 'mine'; t = `F: ${c.name} ilə get`; } else t = 'Sürdüyünüz maşını evə gətirin, sonra dəyişin'; }
    else if (inBarn() && !hand() && herd?.near(foot)) { const q = herd.near(foot); if (petting) t = ''; else { prompt = 'cow'; t = `F: ${q.name} sığalla`; } }
    else if (ride.busy && keeper?.id === 'baytar') t = '';
    else if (tb) t = TO_TABLE(); else if (hand()) t = room ? '' : gh && near?.id === 'nene' ? EV.GOODS[gh].go + ' evə aparın' : 'Yükü maşının arxasına aparın'; else if (stowed() && here() && away < 60) t = 'Yükü baqajdan götürün';
    else if (byBed() && !hand()) { prompt = 'sleep'; t = bedtime() ? 'F: səhərə qədər yat' : 'F: iki saat uzan'; }
    else if (dateOn() && meal.near(foot) && !lale().ride) { prompt = 'date'; t = 'F: otur, Laləni gözlə'; }
    else if (tea.near(foot) && teaTime()) { prompt = 'tea'; t = 'F: otur, Lalə ilə çay iç'; }
    else if (people.near(foot) && (people.near(foot).id !== chat.quiet && !chat.had.has(people.near(foot).id) || j && (!j.on && j.from === people.near(foot).id || onTable() && j.to === people.near(foot).id))) { prompt = 'talk'; const w = people.near(foot).words; t = onTable() && here() ? `F: ${w.to} xəbər ver` : `F: ${w.who} ilə danış`; } else if (onTable() && here() && keeper) t = keeper.room && !room ? `${keeper.words.who} ${keeper.spots ? 'evdədir' : 'içəridədir'}, deyin ki, yük masadadır` : `${keeper.words.to} deyin ki, yük masadadır`; else if (foot.room && people.all.some(p => p.room === foot.room && p.here)) t = ''; else if (keeper?.far && near.host) t = !keeper.here ? 'Pəncərə qaranlıqdır, qapı bağlıdır' : keeper.spot === 1 ? '' : 'Qapı bağlıdır, Lalə işdədir'; else if (keeper?.far && keeper.spot === 1) t = `${keeper.words.who} evə gedib, səhər saat ${keeper.hours[0]}-də gəlir`; else if (room && keeper && keeper.room !== room) t = ''; else if (keeper) t = !keeper.here ? `${keeper.words.who} səhər saat ${keeper.hours[0]}-də gəlir${near.type === 'fuel' ? '. Nasos işləyir: maşının yanında G' : ''}` : !room && j && !j.on && j.from === near.id ? `${keeper.words.who} içəridə gözləyir` : ''; else if (near && away < 60) { prompt = 'stop'; t = stopText(near); } else if (near) t = `${near.name}: maşını yaxına gətirin`; else if (G.warm < 30) t = 'Donursunuz: maşına qayıdın';
  } else if (far || (stuckT > 2.5 && !near) || bogged() && !pull) { prompt = 'back'; t = !bogged() ? 'R: yola qayıt' : G.mods.front === 1 ? 'R: bucurqadla çıx' : 'R: qarı qaz, 1 saat'; if (Math.max(Math.abs(car.x), Math.abs(car.z)) > T.HALF - 45) recover(); }
  else if ((G.fuel <= 0 && !G.can || G.cond <= 0) && car.speed < 1) { prompt = 'help'; t = `F: kömək çağır, ${$m(Math.min(G.money, J.RESCUE))}${G.job?.on ? ', yük itir' : ''}`; }
  else if (near && (here() && G.job.on && near.table || (near.host || people.all.some(p => p.id === near.id)))) { // a place where one has to get out and walk
    const j = G.job; if (car.speed < 1.2) { prompt = 'out'; t = near.type === 'fuel' && !(j && !j.on && j.from === near.id) ? 'F: maşından düş. G: yanacaq doldur' : 'F: maşından düş' + (onTable() && here() ? '' : j?.on && here() ? near.inside ? ', yükü içəri apar' : ', yükü masaya apar' : j && !j.on && j.from === near.id ? ', yük içəridədir' : ''); } else t = near.bay ? `${near.name}: park yerində saxlayın` : `${near.name}: dayanın`;
  }
  else if (near) { prompt = car.speed < 3 ? 'stop' : ''; t = prompt ? stopText(near) + (!isTouch && car.speed < 1.2 ? '. Basılı saxla: düş' : '') : `${near.name}: dayanın`; }
  else if (!G.engine) t = G.fuel > 0 ? 'H: mühərriki işə sal' : G.can ? 'Bak boşdur. F ilə düşün, G: bidondan yanacaq tök' : ''; else if (G.warm < 30) t = 'Donursunuz: sığınacaq tapın';
  if (!t && walk && !hand() && dateOn() && foot.room?.id === 'restoran') t = 'Pəncərənin yanındakı masaya keçin';
  idleT = !walk && canExit() && !inp.gas ? idleT + dt : 0; if (!t && !prompt && idleT > 1 && !carMenu.on) { prompt = 'out'; t = isTouch ? 'F: maşından düş' : 'F: maşından düş. G: salon'; }
  $('hint').hidden = !t || !!phone.app; const tt = isTouch ? t.replace(/^[FRHG]: /, '') : t; if ($('hint').textContent !== tt) $('hint').textContent = tt; pupTick(dt);
}

// ---------- HUD ----------
let hudN = 0, route = null;
// "120 m sonra sola": looks along the route for the next junction where the road really turns
function turnHint(P) {
  if (!P || P.length < 4) return 'çatmısınız';
  const a = Math.atan2(T.RX[P[3]] - T.RX[P[0]], T.RZ[P[3]] - T.RZ[P[0]]), y = foot.on ? cYaw + ml.yaw : car.yaw, w = Math.atan2(Math.sin(a - y), Math.cos(a - y)); if (Math.abs(w) > 2) return 'geri dönün';
  for (let k = 1; k < Math.min(P.length - 8, 260); k++) if (T.RID[P[k]] !== T.RID[P[k - 1]]) {
    const b = Math.max(0, k - 7), c = k + 7, h = (p, q) => Math.atan2(T.RX[q] - T.RX[p], T.RZ[q] - T.RZ[p]); let d = h(P[k], P[c]) - h(P[b], P[k - 1] === P[b] ? P[k] : P[k - 1]); d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(d) < 0.45) continue; const m = Math.round(k * T.STEP / 10) * 10; return (m < 15 ? 'indi ' : m + ' m sonra ') + (d > 0 ? 'sola' : 'sağa');
  }
  return 'düz gedin';
}
const bar = (id, v, low) => { const e = $(id); e.style.setProperty('--v', Math.ceil(clamp(v) * 10 - 0.02) * 10 + '%'); e.classList.toggle('low', v < low); };
function hud() {
  const G = J.G, m = me(), v = Math.round(m.speed * 3.6); $('time').textContent = J.clock(); $('wx').textContent = `Gün ${G.day}. ${WEATHER[J.weather()].name}, ${Math.round(ENV.temp)}°`; $('spd').textContent = v; $('gear').textContent = foot.on ? 'piyada' : !G.engine ? 'mühərrik sönülüdür' : car.vf < -0.5 ? 'arxa' : 'ötürmə ' + gearOf(car.speed)[0];
  bar('bFuel', G.fuel / J.TANK, 0.2); bar('bWarm', G.warm / 100, 0.35); bar('bCond', G.cond / 100, 0.35); $('vCab').textContent = `salon ${Math.round(G.cabin)}°`; $('vCash').textContent = $m(G.money);
  const j = G.job, g = goalId(), t = g && J.stop(g); $('goal').hidden = !t;
  if (hudN++ % 8 === 0) { route = t ? pathOf(lastI, t.i) : null; if (t) { const rg = !G.way && (ride.goal || dateOn() && 'restoran'); $('gName').textContent = G.way ? t.name : rg ? rg === 'restoran' ? 'Lalə ilə nahar: «Ocaq»' : rg === 'baytar' ? `Lalə, saat ${J.clock(G.auto.at)}` : 'Lalənin evi' : (j.on ? 'Çatdır: ' : 'Götür: ') + t.name; if ($('gIcon').dataset.k !== (rg ? 'lale' : j?.kind || '')) { $('gIcon').dataset.k = rg ? 'lale' : j?.kind || ''; $('gIcon').innerHTML = rg ? portrait(J.PEOPLE.baytar.look) : j ? cargoIcon(j.kind) : ''; } $('gInfo').textContent = j?.where === 'hand' && !here() && !G.way && !rg ? 'əvvəl baqaja qoyun' : `${kmOf(lastI, t.i)}, ${turnHint(route)}`; $('gPay').textContent = G.way || rg ? '' : $m(J.payNow()); $('gPay').hidden = !!(G.way || rg); } }
  if (SET.map && hudN % 2) { const c = $('map'), k = 0.95 - clamp(v / 100) * 0.3; drawMap(c.getContext('2d'), { w: 300, h: 300, x: m.x, z: m.z, k: foot.on ? 1.5 : k, dpr: 2, route, car: m, parked: foot.on && car, rot: foot.on ? cYaw + ml.yaw : car.yaw, round: true, stops: J.STOPS, goal: g, feet: true }); }
  if (hudN % 40 === 0) phone.draw();
}
const gearOf = v => { const g = [0, 7, 13, 20, 28, 36, 60]; let i = 1; while (i < 6 && v > g[i]) i++; return [i, clamp((v - g[i - 1]) / (g[i] - g[i - 1]))]; };

const revsOf = v => { const g = [0, 7, 13, 20, 28, 36, 60]; return Math.max(inp.gas && v < 4 ? 1500 + inp.gas * 500 : IDLE, 4300 * v / g[gearOf(v)[0]]); }; // each gear starts where the last one leaves it

// ---------- Sound ----------
let A = null; const radio = makeRadio(() => A?.c); radio.set(clamp(store.get('radio', 0) | 0, -1, STATIONS.length - 1));
function audioOn() {
  if (A) { A.c.resume?.(); return; }
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)(), m = c.createGain(); m.gain.value = 0; m.connect(c.destination);
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const mk = (f, q) => { const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; g.gain.value = 0; s.connect(bp).connect(g).connect(m); s.start(); return { bp, g }; };
    A = { c, m, motor: makeMotor(c, m), road: mk(420, 0.6), wind: mk(900, 0.4) };
  } catch {}
}
function audio(dt) {
  if (!A) return; const t = A.c.currentTime, v = car.speed, quiet = state === 'menu', mute = state === 'intro', walk = foot.on ? clamp(1 - Math.hypot(foot.x - car.x, foot.z - car.z) / 40) ** 2 * 0.45 : 1;
  A.motor.update(dt, { on: state !== 'work' && (J.G.engine || state !== 'drive'), live: state === 'drive' && !paused, revs: revsOf(v), gas: state === 'drive' && !foot.on ? inp.gas : 0, v, cold: !J.G.up.aku && ENV.temp < -4 && J.G.cabin < 12, near: walk, inside: !foot.on && (camMode === 4 || camMode === 2) });
  A.road.g.gain.setTargetAtTime(car.air < 0.1 ? clamp(v / 45) * 0.25 + clamp(car.slip / 14) * 0.38 : 0, t, 0.05); A.road.bp.frequency.setTargetAtTime(280 + v * 12 + car.slip * 40, t, 0.05); A.wind.g.gain.setTargetAtTime(clamp(v / 45) ** 2 * 0.12 + (foot.on ? 0 : LOOK.uWin.value * (0.012 + clamp(v / 28) * 0.11)) + ENV.wind * 0.022 * (foot.room ? 0.25 : 1) * (0.7 + 0.3 * Math.sin(TIME.value * 0.9)), t, 0.1);
  A.m.gain.setTargetAtTime(paused || mute || document.hidden ? 0 : (quiet || state === 'stop' ? 0.17 : 0.8) * SET.vol / 100, t, 0.08);
}
function blip(f, len, wait = 0) { if (!A) return; const t = A.c.currentTime + wait, q = A.c.createOscillator(), g = A.c.createGain(); q.type = 'square'; q.frequency.value = f; g.gain.setValueAtTime(0.05 * SET.vol / 100, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); q.connect(g).connect(A.c.destination); q.start(t); q.stop(t + len); }
$('bCar').onclick = () => { audioOn(); if (carMenu.on) carMenu.close(); else if (state === 'drive' && !paused && !foot.on && !pull) openCar(); }; $('bBag').onclick = () => { audioOn(); phone.toggle('bag'); }; $('bPhone').onclick = () => { audioOn(); phone.toggle('home'); }; $('mSet').onclick = e => { e.stopPropagation(); audioOn(); phone.open('set'); };

// ---------- Camera ----------
const TITLE = { hour: 18.6, a: -0.5, R: 135, h: 50, up: 14, dx: 0, dz: 0 };
const cp = new THREE.Vector3(), look = new THREE.Vector3(), tv = new THREE.Vector3(), tl = new THREE.Vector3(); let cYaw = 0, shake = 0, attractT = 0;
// Mouse look: click captures the pointer, dragging works everywhere, the wheel zooms
const ml = { yaw: 0, pitch: 0, idle: 9, drag: null };
const driving = () => state === 'drive' || shooting();
const turn = (dx, dy, k) => { ml.yaw -= dx * k; ml.yaw = Math.atan2(Math.sin(ml.yaw), Math.cos(ml.yaw)); ml.pitch = clamp(ml.pitch + dy * k * 0.8 * (SET.invY ? -1 : 1), -0.75, 1.1); ml.idle = 0; };
canvas.addEventListener('pointerdown', e => { if (!driving()) return; if (shooting() && document.pointerLockElement === canvas) { shot = true; return; } ml.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (e.pointerType === 'mouse' && document.pointerLockElement !== canvas) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} });
addEventListener('pointermove', e => { if (!driving() || paused) return; const q = SET.mouse / 100 / (shooting() ? zoom : 1); if (document.pointerLockElement === canvas) { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) turn(e.movementX, e.movementY, 0.0026 * q); } else if (ml.drag?.id === e.pointerId) { turn(e.clientX - ml.drag.x, e.clientY - ml.drag.y, 0.005 * (e.pointerType === 'mouse' ? q : 0.4 + q)); ml.drag.x = e.clientX; ml.drag.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { ml.drag = null; });
const unlock = () => { if (document.pointerLockElement) { ours = true; document.exitPointerLock(); } };
canvas.addEventListener('wheel', e => { if (!driving()) return; e.preventDefault(); if (shooting()) { zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0012), 1, 4); $('camZoom').textContent = az(zoom) + '×'; return; } SET.dist = Math.round(clamp(SET.dist * Math.exp(e.deltaY * 0.0009), 65, 220)); store.set('set', SET); }, { passive: false });
const cine = { t: 99, p: new THREE.Vector3(), low: 0, hit: 0 };
// roadside camera: stands ahead of the car, watches it pass, then moves on
function cinePick() {
  const i = car.q.d < 60 ? car.idx : lastI, dir = Math.sin(car.yaw) * T.TX[i] + Math.cos(car.yaw) * T.TZ[i] < 0 ? -1 : 1, go = Math.round(clamp(10 + car.speed * 1.15, 12, 34)), a = T.adv(i, dir * go), sd = (cine.n = (cine.n || 0) + 1) % 2 ? 1 : -1;
  for (const u of T.TWN[a] > 0.3 ? [5.2] : [8.5, 7.2, 6.2]) for (const q of [sd, -sd]) { const x = T.RX[a] + T.TZ[a] * u * q, z = T.RZ[a] - T.TX[a] * u * q, y = T.surface(x, z) + [1.1, 2.6, 4.6][cine.n % 3]; if (blocked(x, z) && u > 6.3) continue; cine.p.set(x, y, z); cine.t = 0; return; }
}
const blocked = (x, z) => FOOT.some(f => Math.hypot(f.x - x, f.z - z) < Math.max(f.w, f.d) / 2 + 1.5);
function camera(dt) {
  const v = car.speed, tall = clamp(1.25 - cam.aspect, 0, 0.7); let vy = car.yaw; if (v > 3 && car.vf > 0) vy = Math.atan2(car.vx, car.vz);
  let d = vy - cYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); let half = car.yaw - cYaw; half = Math.atan2(Math.sin(half), Math.cos(half));
  cYaw += (snap ? half : (d * 0.55 + half * 0.45) * (1 - Math.exp(-dt * 5.2)));
  const s = Math.sin(cYaw), c = Math.cos(cYaw); let fov = 56 + (state === 'drive' ? SET.fov : 0) + tall * 14 + Math.min(16, v * 0.36), k = 12;
  attractT += dt; ml.idle += dt; if (!driving() && !foot.on) ml.yaw = ml.pitch = 0; else if (SET.back && !foot.on && !shooting() && ml.idle > 2.5 && v > 3) { const f = Math.exp(-dt * 2.2); ml.yaw *= f; ml.pitch *= f; }
  const inside = camMode === 4 && state === 'drive' && !shooting() && !foot.on; cabin.group.visible = inside || warm || seat.on; cabin.bare(!inside && !warm, model.paint.color); INSIDE.value = LOOK.uIn.value = +inside; const nr = inside ? 0.06 : 0.25; if (cam.near !== nr) { cam.near = nr; post.has = false; }
  if (inside && cabin.petting >= 0 && !ml.drag) { const b = cabin.petting < 3.5, f = 1 - Math.exp(-dt * 4); ml.yaw += ((b ? -1.36 : 0) - ml.yaw) * f; ml.pitch += ((b ? 0.12 : 0) - ml.pitch) * f; ml.idle = 0; } // a glance at the dog
  if (inside) cabin.update({ win: LOOK.uWin.value, dome: J.G.dome, steer: car.steer, kmh: v * 3.6, fuel: J.G.fuel / J.TANK, rpm: J.G.engine && !A?.motor.cranking ? A ? A.motor.revs : revsOf(v) : 0, bat: A?.motor.cranking ? 0.3 : 1, on: J.G.engine, heat: J.G.heat, radio: radio.st, vol: SET.radioVol / 100, dark: ENV.dark, cabin: J.G.cabin, clock: J.clock(), dt, dog: J.G.dog, grown: grown(), cup: J.G.cup, ax: clamp(car.roll * 60, -4, 4), az: clamp(-car.pitch * 40, -4, 4), bump: clamp(Math.abs(car.pitchV) * 1.5) });
  const cs = shooting(), shot = -1;
  foot.group.visible = foot.on && !cs && (state !== 'talk' || tea.on || meal.on) && state !== 'work'; if (tea.on) { fov = tea.view(tv, tl, tall); k = 60; } else if (meal.on) { fov = meal.view(tv, tl, tall); k = 60; } else if (state === 'work') {
    if (work.kind === 'ride') { tv.copy(cp); tl.copy(look); fov = work.fov; } else if (work.kind === 'look') { const p = lot.cars[work.id].at, D = 5.6 + tall * 2, e = clamp(work.t / 0.7), s = e * e * (3 - 2 * e), x = p.x + Math.sin(work.a) * D, z = p.z + Math.cos(work.a) * D, rx = Math.cos(work.a), rz = -Math.sin(work.a); tv.set(x, p.y + 1.75, z); tl.set(p.x + rx * 1.05, p.y + 0.75, p.z + rz * 1.05); tv.lerpVectors(work.from, tv, s); tl.lerpVectors(work.seen, tl, s); fov = 46 + tall * 14; k = 60; } else if (work.ph === 0) { tv.copy(cp); tl.copy(look); fov = work.kind === 'camp' || work.kind === 'swap' ? work.fov : chat.fov; } else if (work.kind === 'camp') { const a = work.a + work.t * 0.05, D = 7.2 + tall * 2.5, x = car.x + Math.sin(a) * D, z = car.z + Math.cos(a) * D; tv.set(x, Math.max(car.y + 1.5, T.surface(x, z) + 1.0), z); tl.set(car.x, car.y + 2.0, car.z); fov = 50 + tall * 14; } else if (work.kind === 'mod') { const R = work.R, y = R.y + R.floor, off = tall > 0.05 ? 0 : 0.85, [x, z] = toWorld(R, MOD.x + 1.25, MOD.z + work.cd + tall * 0.3), [u, v2] = toWorld(R, MOD.x - off * work.cd / 4, MOD.z); tv.set(x, y + work.ch * 0.55 + 0.95, z); tl.set(u, y + work.ch - 0.12 - tall * 0.5, v2); fov = 52 + tall * 24; } else { const R = work.R, a = work.t * 0.035, y = R.y + R.floor, [x, z] = toWorld(R, 1.35 - a, 3.75 + tall * 0.6), [u, v2] = toWorld(R, -2.5, 0.25); tv.set(x, y + 1.62, z); tl.set(u, y + 1.32, v2); fov = 50 + tall * 16; } k = 60;
  } else if (state === 'talk') { // the face stands in the upper half, the words are under it
    const p = chat.p, q = clamp((chat.t += dt) / 0.8), w = q * q * (3 - 2 * q), R = 1.75 + tall * 0.5; tv.set(p.x + Math.sin(chat.a) * R, p.y + 1.5, p.z + Math.cos(chat.a) * R); tl.set(p.x, p.y + 1.27, p.z); tv.lerpVectors(chat.from, tv, w); tl.lerpVectors(chat.seen, tl, w); fov = 40; k = 60;
  } else if (foot.on) {
    const a = cYaw + ml.yaw, y = foot.y + (foot.cy = (foot.cy || 0) + ((foot.rig.clip === 'run' ? 1.40 : 1.48) - (foot.cy || 0)) * (1 - Math.exp(-dt * 6)));
    if (cs) { const e = clamp(-ml.pitch, -1, 1); tv.set(foot.x + Math.sin(a) * 0.15, foot.y + 1.68, foot.z + Math.cos(a) * 0.15); tl.set(tv.x + Math.sin(a) * Math.cos(e) * 10, tv.y + Math.sin(e) * 10, tv.z + Math.cos(a) * Math.cos(e) * 10); k = 60; }
    else {
      const e = clamp(0.17 + ml.pitch, -0.35, 1.35), len = (foot.far ? 5.4 : 3.3) * SET.dist / 100 + tall, si = Math.sin(a), co = Math.cos(a), of = foot.of = (foot.of ?? 0.34) + ((foot.room ? 0.62 : 0.34) - (foot.of ?? 0.34)) * (1 - Math.exp(-dt * 3)), sx = foot.x - co * of, sz = foot.z + si * of; let free = len; // over the right shoulder
      for (let q = 0.5; q <= len; q += 0.25) if (inHouse(sx - si * Math.cos(e) * q, sz - co * Math.cos(e) * q, 0.3)) { free = Math.max(0.7, q - 0.25); break; } foot.len = foot.len && free > foot.len ? foot.len + (free - foot.len) * (1 - Math.exp(-dt * 4)) : free;
      tv.set(sx - si * Math.cos(e) * foot.len, y + Math.sin(e) * foot.len, sz - co * Math.cos(e) * foot.len); tl.set(sx + si * 2, y, sz + co * 2); k = 14;
      if (foot.from && foot.t < 0.8) { const q = clamp(foot.t / 0.8), w = q * q * (3 - 2 * q); tv.lerpVectors(foot.from, tv, w); tl.lerpVectors(foot.seen, tl, w); k = 60; }
    } fov = 58 + SET.fov + tall * 14;
  } else if (state === 'menu') { // the town from above, like a model on a table
    const a = TITLE.a + Math.sin(attractT * 0.045) * 0.3, R = TITLE.R * (1 + tall * 0.5), y0 = T.surface(T.TOWN.x, T.TOWN.z); tv.set(T.TOWN.x + TITLE.dx + Math.sin(a) * R, y0 + TITLE.h * (1 + tall * 0.5), T.TOWN.z + TITLE.dz + Math.cos(a) * R); tl.set(T.TOWN.x + TITLE.dx, y0 + TITLE.up, T.TOWN.z + TITLE.dz); fov = 34 + tall * 12; k = 60;
  } else if (!cs && (state === 'stop' || shot > 0)) {
    const a = cYaw + (state === 'stop' ? 0.48 + Math.sin(attractT * 0.1) * 0.12 : (shot === 1 ? 2.35 : 0.9) + Math.sin(attractT * 0.12) * 0.5), R = 7.2 + tall * 3; tv.set(car.x + Math.sin(a) * R, car.y + 1.5, car.z + Math.cos(a) * R); tl.set(car.x, car.y + 1.0, car.z); fov = 46 + tall * 14; k = 30;
  } else if (camMode === 2 && state !== 'menu') {
    model.body.updateMatrixWorld(true); tv.set(0, 1.62, 0.95); if (model.f) tv.z += 0.1; tv.applyMatrix4(model.body.matrixWorld); { const cy = clamp(ml.yaw, -2.4, 2.4), cp2 = -0.03 - ml.pitch; tl.set(Math.sin(cy) * Math.cos(cp2) * 12, 1.62 + Math.sin(cp2) * 12, 0.95 + Math.cos(cy) * Math.cos(cp2) * 12).applyMatrix4(model.body.matrixWorld); } fov += 8; k = 60;
  } else if (inside) {
    model.body.updateMatrixWorld(true); const a = clamp(ml.yaw, -2.5, 2.5) + clamp(-inp.steer * -0.10, -0.1, 0.1), e = clamp(-0.235 - ml.pitch, -1, 0.7), lean = Math.sin(a) * 0.07; tv.set(0.36 + lean, 1.585, -0.36); model.f?.(tv); tv.applyMatrix4(model.body.matrixWorld); tl.set(0.36 + lean + Math.sin(a) * Math.cos(e) * 10, 1.585 + Math.sin(e) * 10, -0.36 + Math.cos(a) * Math.cos(e) * 10).applyMatrix4(model.body.matrixWorld); fov = 66 + SET.fov + tall * 14; k = 60;
  } else if (camMode === 3 && state === 'drive' && !cs) {
    cine.t += dt; const D = Math.hypot(car.x - cine.p.x, car.z - cine.p.z), away = (cine.p.x - car.x) * Math.sin(car.yaw) + (cine.p.z - car.z) * Math.cos(car.yaw) < -26;
    if (cine.t > 50 || D > 95 || away || (cine.t > 14 && v > 3)) { cinePick(); snap = true; }
    if (car.hit > 0.35) { camMode = 0; snap = true; }
    tv.copy(cine.p); tl.set(car.x, car.y + 0.9, car.z); fov = clamp(2 * Math.atan(4.6 / Math.max(6, D)) * 57.3, 16, 58) + tall * 10; k = 60;
  } else { const R = (camMode === 1 ? 9.2 : 6.7) + v * 0.02 + tall * 1.4, h = camMode === 1 ? 3.9 : 2.75; const up = h + tall * 0.4 - 1.25, len = Math.hypot(R, up) * SET.dist / 100, e = clamp(Math.atan2(up, R) + ml.pitch, -0.12, 1.35), a = cYaw + ml.yaw, ce = Math.cos(e) * len, k2 = 5 * Math.max(0, Math.cos(Math.min(1.571, Math.abs(ml.yaw) * 1.2))) * Math.max(0, 1 - Math.abs(ml.pitch) * 1.4);
    tv.set(car.x - Math.sin(a) * ce, car.y + 1.25 + Math.sin(e) * len, car.z - Math.cos(a) * ce); tl.set(car.x + Math.sin(a) * k2, car.y + 1.25, car.z + Math.cos(a) * k2); if (ml.idle < 0.5) k = 40; }
  if ((camMode !== 2 && !inside) || shot > 0 || state !== 'drive') tv.y = Math.max(tv.y, (floorAt(tv.x, tv.z) ?? T.surface(tv.x, tv.z)) + (foot.on ? 0.3 : 0.75));
  if (foot.on && foot.room && state !== 'talk' && !tea.on && !meal.on) tv.y = Math.min(tv.y, foot.room.y + foot.room.ceil - 0.28);
  { const want = hop?.eye ? 1 : 0; if (hop?.eye) { hopEye = [hop.side, ...hop.eye]; if (hop.w === 1) { hopW = 1; hop.w = 0; } } hopW = cs || state !== 'drive' ? 0 : clamp(hopW + (want ? dt / 0.9 : -dt / 0.8)); // the look at the open door
    if (hopW > 0 && hopEye) { const [s, l, f] = hopEye, w = hopW * hopW * (3 - 2 * hopW), [x, z] = beside(s * l, f), [u, v2] = beside(s * 0.80, -0.15), y = Math.max(car.y, T.surface(x, z)); tv.lerp(HV.set(x, y + 1.62, z), w); tl.lerp(HV.set(u, car.y + 0.92, v2), w); fov += (50 - fov) * w; k = 60; } }
  if (cs) fov = 54 / zoom; const sid = state + shot + cs, cut = sid !== camera.shot; camera.shot = sid;
  if (snap || cut && !(foot.on && !cs) || (camMode === 2 || inside) && !foot.on) { cp.copy(tv); look.copy(tl); snap = false; post.has = false; } else { cp.x = tv.x; cp.z = tv.z; cp.y += (tv.y - cp.y) * (1 - Math.exp(-dt * k)); look.x = tl.x; look.z = tl.z; look.y += (tl.y - look.y) * (1 - Math.exp(-dt * k)); }
  shake = calm || foot.on ? 0 : Math.max(car.hit * 0.25, shake - dt * 0.6, (car.air < 0.1 ? v * 0.0004 : 0) + car.deep * v * 0.001);
  const t = TIME.value * 34; cam.position.set(cp.x + Math.sin(t * 1.1) * shake * 0.4, cp.y + Math.sin(t * 1.7 + 1) * shake, cp.z + Math.cos(t * 1.3) * shake * 0.4);
  cam.up.set(0, 1, 0); cam.lookAt(look); cam.fov += (fov - cam.fov) * Math.min(1, dt * 5); if (state === 'stop' && !cs && cam.aspect > 1.05) { const w = innerWidth, h = innerHeight; cam.setViewOffset(w, h, -Math.min(260, w * 0.25), h * 0.04, w, h); } else if (state === 'talk' && innerHeight <= 540 && cam.aspect > 1 && !tea.on && !meal.on) cam.setViewOffset(innerWidth, innerHeight, innerWidth * 0.29, innerHeight * -0.06, innerWidth, innerHeight); else if (cam.view) cam.clearViewOffset(); // on a low screen the words stand beside the face
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}

// ---------- Frame ----------
let skyN = -99, fpsN = 0, fpsT = 0; const H = 1 / 120; let acc = 0, last = 0, n = 0, cap = 1.1, cool = 0, before = null; const hist = [];
const lampPos = new THREE.Vector3(), lampDir = new THREE.Vector3(), delta = new THREE.Matrix4(), prevCar = new THREE.Matrix4(), sR = new THREE.Vector3(), sU = new THREE.Vector3();
let hold = 0;
export function frame(now, fixed) {
  const raw = (now - last) / 1000; last = now; const dt = fixed || clamp(raw, 0.001, 0.05); renderer.info.reset(); if (state === 'intro') { intro?.frame(dt); audio(dt); return; } if (pending) { pending = false; internal(); }
  if (!paused) {
    TIME.value += dt; acc += dt;
    if (state === 'menu') applyEnv(TITLE.hour, 'clear', SUN); else applyEnv(J.G.hour, J.weather(), SUN, state === 'drive' ? dt : 0);
    const I = foot.on || ride?.door ? Object.assign(inp, { steer: inp.steer * 0.9, gas: 0, brake: 0, hand: true }) : state === 'drive' ? (game.auto ? Object.assign(inp, game.auto === 'job' ? autopilot(car, 0.85, 1, J.stop(goalId()).i) : autopilot(car, 0.8, game.auto)) : readInput(dt)) : state !== 'menu' ? Object.assign(inp, { steer: 0, gas: 0, brake: 1, hand: false }) : Object.assign(inp, autopilot(car, 0.85));
    if (state !== 'menu' && state !== 'drive' && car.vf < 1) inp.brake = 0;
    while (acc >= H) { car.step(H, I); acc -= H; }
    car.wet = ENV.uWetR.value * (ENV.temp < 0 ? 0.26 : 0.13); if (state === 'drive') driveLogic(dt); else if (state === 'menu' && (car.off > 14 || (car.speed < 0.5 && attractT % 9 > 8.9))) { car.reset(car.idx); snap = true; }
    if (subT > 0 && (subT -= dt) <= 0) say();
    if (msgT > 0 && (msgT -= dt) <= 0) $('msg').textContent = '';
    lotTick(dt); workTick(dt); wear(dt); seatTick(dt); car.sync(); tracks.update(car); seat.tick(dt); footTick(dt); walkTick(dt); cargoTick(dt); herdTick(dt); people.update(dt, me(), state === 'menu' ? 10 : J.G.hour, foot.on, state === 'talk' && !tea.on && !meal.on ? { p: chat.p, x: chat.see > 0 && chat.p ? J.stop(chat.p.id).table[0] : chat.x, z: (chat.see -= dt) > 0 && chat.p ? J.stop(chat.p.id).table[2] : chat.z, speaking: talk.speaking } : null); talk.update(dt); teaTick(dt); mealTick(dt); if (!warm && state !== 'menu') { ride.tick(dt); sms.tick(dt, state === 'drive' && subT <= 0); } noteTick(dt); camera(dt); { const p = foot.room && people.all.find(q => q.room === foot.room && q.rig?.group?.visible); roomTick(dt, cp, [state === 'work' ? car.fix && { x: car.fix.x + Math.sin(car.fix.yaw) * 0.9, z: car.fix.z + Math.cos(car.fix.yaw) * 0.9, k: 1.4 } : foot.on && foot, p && { x: p.x, z: p.z, npc: true }, state === 'work' ? car.fix && { x: car.fix.x - Math.sin(car.fix.yaw) * 0.9, z: car.fix.z - Math.cos(car.fix.yaw) * 0.9, k: 1.4 } : foot.on && walker.group.visible && { x: walker.group.position.x, z: walker.group.position.z, k: 0.8 }]); } parts.update(dt, car, cam, post.h, FX.part.value);
  }
  fpsN++; fpsT += raw;  if (fpsT > 0.5) { $('fps').textContent = Math.round(fpsN / fpsT) + ' fps'; fpsN = fpsT = 0; }
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').hidden = true; if (state === 'drive') hud();
  audio(dt); radioTick(dt); if (state !== 'drive') pup.group.visible = false; weatherTick(dt); if (subT > 0 && state !== 'drive' && state !== 'intro' && state !== 'tea' && state !== 'meal') say();

  // light rig follows the view, snapped to shadow texels
  const sun = world.sun; sun.shadow.radius = on.shadow ? 1 : 0; scene.environment = sky.hdr; scene.environmentIntensity = 0.95;
  sun.intensity = 3.9 * ENV.light; sun.color.copy(ENV.sunColor);
  if (n - skyN > 45 || !post.has) { skyN = n; sky.refresh(); }
  cam.getWorldDirection(tv); tl.copy(cam.position).addScaledVector(tv.setY(0).normalize(), WEAK ? 36 : 48); sR.crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(); sU.crossVectors(SUN, sR);
  const a = tl.dot(sR), b = tl.dot(sU), tx = SX / SMX, ty = SY / SMY; tl.addScaledVector(sR, Math.round(a / tx) * tx - a).addScaledVector(sU, Math.round(b / ty) * ty - b);
  sun.target.position.copy(tl); sun.position.copy(tl).addScaledVector(SUN, 230); sun.target.updateMatrixWorld();
  sky.follow(cam.position); world.forest.update(cam.position, true);
  model.spot.intensity = state === 'work' || state === 'drive' && !lampsOn() ? 0 : J.G.lamp === 2 && state === 'drive' ? 220 + 420 * ENV.dark : J.G.lamp === 1 && state === 'drive' ? 150 + 230 * ENV.dark : 80 + 300 * ENV.dark; model.bulb(!model.spot.intensity ? 0.05 : J.G.lamp === 2 ? 4.5 : 3);
  model.spot.getWorldPosition(lampPos); model.spot.target.getWorldPosition(lampDir); lampDir.sub(lampPos).normalize();
  ENV.uLampP.value.copy(lampPos); ENV.uLampD.value.copy(lampDir); ENV.uLampI.value = model.spot.intensity ? (state === 'drive' && (J.G.lamp === 1 || J.G.lamp === 2) ? Math.max(0.12, ENV.dark) : ENV.dark) * (state === 'drive' && J.G.lamp === 2 ? 3.6 : 2.6) : 0;
  ENV.uLampV.value = model.spot.intensity ? ENV.lampV : 0; // the beam in the haze goes out with the lamps
  delta.copy(model.root.matrixWorld).invert().premultiply(prevCar); prevCar.copy(model.root.matrixWorld);

  renderer.shadowMap.needsUpdate = true;
  // the mirror plane is either the lake or the puddles near the start
  const dl = Math.hypot(cam.position.x - T.LAKE.x, cam.position.z - T.LAKE.z), pud = Math.hypot(cam.position.x - T.MUD.x, cam.position.z - T.MUD.z);
  if (on.refl && !foot.room && (!WEAK || n % 2 === 0)) { const e = foot.on ? 0 : T.TX[car.idx] * Math.sin(car.yaw) + T.TZ[car.idx] * Math.cos(car.yaw) < 0 ? -4 : 4, y = pud >= 620 && dl < 420 ? 0 : T.RY[T.adv(car.idx, e)]; // wet ruts everywhere, ice near the lake
    mirror.render(renderer, scene, cam, y, [parts.snow, parts.rain, parts.spray, world.lake, tracks.mesh]); }
  else { renderer.setRenderTarget(voidRT); renderer.render(scene, voidCam); } // shadow map only
  world.forest.update(cam.position, false);
  post.jitter(cam); renderer.setRenderTarget(post.hdr); renderer.clear(); renderer.render(scene, cam);
  post.home = +!!foot.room; post.finish.target = state !== 'drive' || paused ? null : prompt === 'talk' ? people.near(foot)?.rig.group : prompt === 'pup' ? pup.group : null;
  post.render(cam, sun, { pos: lampPos, dir: lampDir }, delta, dt); n++; if (shot) snapPhoto();

  // adaptive resolution: hold 60 fps
  if (Q.mode === 'auto' && !fixed && n > 50 && !document.hidden && raw < 0.1) {
    hist.push(raw); cool -= raw; hold -= raw;
    if (hist.length >= 40) {
      const m = hist.sort((a, b) => a - b)[26], o = Q.scale; hist.length = 0;
      // a lower resolution that brings no speed means the screen or the processor sets the pace: give the sharpness back
      if (before && m > before.m * 0.93) { Q.scale = before.s; before = null; cap = Q.scale; cool = 60; hold = 60; }
      else if (m > 0.0182 && hold <= 0) { before = { m, s: o }; cap = o * 0.97; cool = 25; Q.scale = Math.max(0.55, o * clamp(Math.sqrt(0.0155 / m), 0.72, 0.95)); }
      else if (before = null, m < 0.0172 && o < 1 && (o * 1.06 < cap || cool < 0)) { if (cool < 0) cap = 1; Q.scale = Math.min(1, o * 1.06); }
      if (Math.abs(Q.scale - o) > 0.004) pending = true;
    }
  }
}
function loop(t) { requestAnimationFrame(loop); frame(t); }
window.game = { get lot() { return lot; }, get work() { return work; }, get model() { return model; }, talk, get meal() { return meal; },  get seat() { return seat; }, get hop() { return hop; }, TITLE, get foot() { return foot; }, get people() { return people; }, getOut, getIn, beside, get prompt() { return prompt; }, get pup() { return pup; }, get walker() { return walker; }, get cabin() { return cabin; }, radio, say, playIntro, get intro() { return intro; }, ml, J, SET, phone, sms, get ride() { return ride; }, ROOMS, get tea() { return tea; }, shoot: () => { shot = true; }, get held() { return paused; }, get mv() { return mv; }, stuck: () => stuckT, ENV, auto: 0, depart, openStop, act, teleport(i, sp = 14, dir = 1) { car.reset(i, dir); car.vx = Math.sin(car.yaw) * sp; car.vz = Math.cos(car.yaw) * sp; tracks.clear(); snap = true; }, get car() { return car; }, get state() { return state; }, on, applyFx, frame, key, renderer, Q, cam, autopilot, get post() { return post; }, setCam: m => { camMode = m; snap = true; } };
boot().catch(e => { console.error(e); $('step').textContent = 'Oyun yüklənmədi: ' + e.message; });
