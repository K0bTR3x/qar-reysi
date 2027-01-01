// The trip: stops, cargo jobs, fuel, warmth, wear, money and the clock. No rendering in here.
import * as T from './track.js';
import { WEATHER, ENV, isNight } from './env.js';
const { clamp, rng } = T;

const ring = f => Math.round(f * T.RING), at = (x, z, r = 0) => T.sampleAt(x, z, r, r > 0), end = (r, k = 9) => T.ROADS[r].b - 1 - k;
// type: shop (cargo source in town), site (delivery place), fuel, home, shelter, view
// side: which side of the road the buildings stand on (+1 is up on the map for the town streets), pu: how far off the centre line you stop
export const STOPS = [
  { id: 'qaraj', type: 'home', name: 'Qaraj', to: 'Qaraja', from: 'Qarajdan', sign: 'QARAJ', i: at(96, 92, 2), side: -1, bay: [3.2, 6.05] },
  { id: 'bazar', type: 'shop', name: 'Bazar', to: 'Bazara', from: 'Bazardan', sign: 'BAZAR', i: at(42, 35, 1), side: 1, bay: [1.2, 6.05] },
  { id: 'aptek', type: 'shop', name: 'Aptek', to: 'Aptekə', from: 'Aptekdən', sign: 'APTEK', i: at(80, 35, 1), side: -1, bay: [1.8, 6.05] },
  { id: 'baytar', type: 'shop', name: 'Baytar', to: 'Baytara', from: 'Baytardan', sign: 'BAYTAR', i: at(104, 35, 1), side: 1, bay: [1.6, 6.05] },
  { id: 'gul', type: 'shop', name: 'Gül dükanı', to: 'Gül dükanına', from: 'Gül dükanından', sign: 'GÜLLƏR', i: at(10.1, 35, 1), side: 1, bay: [1.8, 6.05] },
  { id: 'poct', type: 'shop', name: 'Poçt', to: 'Poçta', from: 'Poçtdan', sign: 'POÇT', i: at(19, 35, 1), side: -1, bay: [1.8, 6.05] },
  { id: 'tikinti', type: 'shop', name: 'Tikinti mağazası', to: 'Tikinti mağazasına', from: 'Tikinti mağazasından', sign: 'TİKİNTİ MATERİALLARI', i: at(30, 94, 2), side: -1, bay: [1.2, 6.05] },
  { id: 'geyim', type: 'shop', name: 'Geyim mağazası', to: 'Geyim mağazasına', from: 'Geyim mağazasından', sign: 'GEYİM', i: at(52.4, 35, 1), side: -1, bay: [1.8, 6.05] },
  { id: 'universitet', type: 'shop', name: 'Dağ Universiteti', to: 'Dağ Universitetinə', from: 'Dağ Universitetindən', sign: 'DAĞ UNİVERSİTETİ', i: at(62, 97, 2), side: 1, bay: [5.4, 6.05] },
  { id: 'yataqxana', type: 'shop', name: 'Yataqxana', to: 'Yataqxanaya', from: 'Yataqxanadan', sign: 'YATAQXANA', i: at(83, 96, 2), side: 1, bay: [1.8, 6.05] },
  { id: 'restoran', type: 'food', name: 'Ocaq restoranı', to: 'Ocağa', from: 'Ocaqdan', sign: 'OCAQ', i: at(30.8, 35, 1), side: -1, bay: [2.6, 6.05] },
  { id: 'nene', type: 'house', rest: true, name: 'Nənənin evi', to: 'Nənənin evinə', from: 'Nənənin evindən', sign: '', i: at(121, 66, 2), side: -1, bay: [3.4, 6.05] },
  { id: 'xestexana', type: 'shop', name: 'Xəstəxana', to: 'Xəstəxanaya', from: 'Xəstəxanadan', sign: 'XƏSTƏXANA', i: at(90.8, 35, 1), side: 1, bay: [5.6, 6.05] },
  { id: 'polis', type: 'shop', name: 'Polis', to: 'Polisə', from: 'Polisdən', sign: 'POLİS', i: at(114.7, 35, 1), side: -1, bay: [-4.6, 6.05] },
  { id: 'mbazar', type: 'shop', name: 'Maşın Bazarı', to: 'Maşın Bazarına', from: 'Maşın Bazarından', sign: 'MAŞIN BAZARI', i: at(145, 35, 1), side: 1, bay: [8.6, 6.05], yard: 39 },
  { id: 'ydm1', type: 'fuel', name: 'YDM Qarlıdağ', sign: 'YDM', i: at(-78, 33, 1), side: 1, pu: 7 },
  { id: 'ydm2', type: 'fuel', name: 'YDM Şərq', sign: 'YDM', i: at(-240, 22), side: 1, pu: 7 },
  { id: 'ydm3', type: 'fuel', name: 'YDM Qərb', sign: 'YDM', i: at(325, 100), side: -1, pu: 7 },
  { id: 'kend', type: 'site', name: 'Buzlaq kəndi', to: 'Buzlaq kəndinə', from: 'Buzlaq kəndindən', sign: 'BUZLAQ KƏNDİ', i: ring(0.588), side: 1 },
  { id: 'ferma', type: 'site', name: 'Ağbulaq ferması', to: 'Ağbulaq fermasına', from: 'Ağbulaq fermasından', sign: 'AĞBULAQ FERMASI', i: end(5), side: 1, dir: -1, yard: 34 },
  { id: 'meteo', type: 'site', name: 'Meteostansiya', to: 'Meteostansiyaya', from: 'Meteostansiyadan', sign: 'METEOSTANSİYA', i: end(6), side: 1, dir: -1, inside: true },
  { id: 'karxana', type: 'site', name: 'Daş karxanası', to: 'Daş karxanasına', from: 'Daş karxanasından', sign: 'DAŞ KARXANASI', i: end(7), side: 1, dir: -1 },
  { id: 'herbi', type: 'site', name: 'Hərbi hissə', to: 'Hərbi hissəyə', from: 'Hərbi hissədən', sign: 'HƏRBİ HİSSƏ', i: end(8), side: 1, dir: -1, inside: 'uzun masa' },
  { id: 'baliqci', type: 'site', name: 'Balıqçı komaları', to: 'Balıqçı komalarına', from: 'Balıqçı komalarından', sign: 'BALIQÇI KOMALARI', i: at(262, -158), side: 1 },
  { id: 'taxta', type: 'site', name: 'Mişarxana', to: 'Mişarxanaya', from: 'Mişarxanadan', sign: 'MİŞARXANA', i: at(-330, 107), side: 1 },
  { id: 'dusherge', type: 'site', name: 'Meşə düşərgəsi', to: 'Meşə düşərgəsinə', from: 'Meşə düşərgəsindən', sign: 'MEŞƏ DÜŞƏRGƏSİ', i: at(-300, -324), side: 1 },
  { id: 'koma', type: 'site', rest: true, name: 'Meşəbəyi koması', to: 'Meşəbəyi komasına', from: 'Meşəbəyi komasından', sign: 'MEŞƏBƏYİ KOMASI', i: at(340, -203), side: -1 },
  { id: 'daxma', type: 'shelter', rest: true, name: 'Aşırım daxması', sign: 'AŞIRIM DAXMASI', i: at(-416, 0), side: 1 },
  { id: 'gol', type: 'view', name: 'Donmuş göl', sign: 'DONMUŞ GÖL', i: at(110, -178) },
  { id: 'laleev', type: 'house', host: 'baytar', name: 'Lalənin evi', to: 'Lalənin evinə', from: 'Lalənin evindən', sign: '', i: at(-199, 68, 1), side: 1, bay: [1.4, 6.05] }, // host: whose home it is, see WHO in npc.js
  { id: 'zirve', type: 'view', name: 'Zirvə', sign: 'ZİRVƏ', i: ring(0.352) },
  { id: 'kenar', type: 'view', name: 'Meşə kənarı', sign: 'MEŞƏ KƏNARI', i: ring(0.872) },
];
for (const s of STOPS) { const u = (s.pu || 0) * (s.side || 1); s.x = T.RX[s.i] + T.TZ[s.i] * u; s.z = T.RZ[s.i] - T.TX[s.i] * u; T.clearing(s.i, s.pu ? 24 : 15); }
// a place to park in front of the door: metres along the road from the middle of the house and from the centre line
for (const s of STOPS) if (s.bay) { const [a, u0] = s.bay, tx = T.TX[s.i], tz = T.TZ[s.i], u = u0 * (s.side || 1); s.x = T.RX[s.i] + tz * u + tx * a; s.z = T.RZ[s.i] - tx * u + tz * a; T.BAYS.push({ id: s.id, x: s.x, z: s.z, tx, tz, hl: 3.5, hw: 1.4 }); }
// where a parcel is put down for the one who waits: a table beside the road, [metres from the centre line]
export const DROPS = { ferma: 12.2, kend: 8.6, koma: 8.8, karxana: 9.6, taxta: 10.5, dusherge: 8.8, baliqci: 9.2 };
// where the owner carries it afterwards: how far the frame of the building is from the road, then a low bench in that frame (x, z)
export const BENCH = { ferma: [19, 2.9, 5.42], kend: [15, 2.1, 5.0], karxana: [21, 1.0, 9.2], taxta: [19, 2.7, 6.6], baliqci: [15.5, 2.4, 5.0], dusherge: [13, 2.3, 3.0], koma: [15, 2.3, 3.95] };
for (const id in DROPS) { const s = STOPS.find(q => q.id === id), u = DROPS[id] * (s.side || 1); s.drop = [T.RX[s.i] + T.TZ[s.i] * u, T.RZ[s.i] - T.TX[s.i] * u]; }
export const TOWN_NAME = 'Qarlıdağ qəsəbəsi';
export const stop = id => STOPS.find(s => s.id === id);
// Every cargo is loaded where it is really sold or made, and goes only where it is needed
export const CARGO = {
  erzaq: { name: 'Ərzaq', w: 0.12, rate: 21, frag: 0.6, note: 'asan yükdür', from: ['bazar'], to: ['kend', 'meteo', 'karxana', 'taxta', 'baliqci', 'dusherge', 'koma', 'herbi'] },
  derman: { name: 'Dərman', w: 0.05, rate: 40, frag: 0.9, cold: true, note: 'donmamalıdır, salon isti qalsın', from: ['aptek'], to: ['kend', 'karxana', 'taxta', 'dusherge', 'meteo', 'herbi'] },
  vaksin: { name: 'Heyvan vaksini', w: 0.05, rate: 38, frag: 1.2, cold: true, note: 'donmamalıdır, salon isti qalsın', from: ['baytar'], to: ['ferma', 'kend'] },
  yem: { name: 'Mal-qara yemi', w: 0.34, rate: 27, frag: 0.2, note: 'ağırdır, zərbədən qorxmur', from: ['baytar'], to: ['ferma', 'koma'] },
  sovqat: { name: 'Çay və məlhəm', w: 0.04, rate: 30, frag: 0.8, note: 'yüngüldür, içində şüşə qab var', from: ['baytar'], to: ['meteo'] },
  mektub: { name: 'Məktub və bağlama', w: 0.04, rate: 17, frag: 0.5, note: 'yüngüldür', from: ['poct'], to: ['kend', 'ferma', 'meteo', 'taxta', 'koma', 'dusherge', 'baliqci', 'herbi'] },
  suse: { name: 'Pəncərə şüşəsi', w: 0.2, rate: 38, frag: 2.2, note: 'zərbədən sınır', from: ['tikinti'], to: ['kend', 'meteo', 'ferma'] },
  sement: { name: 'Sement', w: 0.5, rate: 34, frag: 0.2, note: 'çox ağırdır, yanacaq çox gedir', from: ['tikinti'], to: ['karxana', 'kend', 'taxta'] },
  sud: { name: 'Süd və pendir', w: 0.18, rate: 30, frag: 1.1, cold: true, note: 'donmamalıdır, salon isti qalsın', from: ['ferma'], to: ['bazar'] },
  baliq: { name: 'Təzə balıq', w: 0.16, rate: 27, frag: 0.4, note: 'soyuq ona zərər vermir', from: ['baliqci'], to: ['bazar'] },
  taxta: { name: 'Taxta', w: 0.44, rate: 30, frag: 0.25, note: 'ağırdır, yanacaq çox gedir', from: ['taxta'], to: ['tikinti'] },
};
// work that can be had for now; the rest of CARGO waits here until its people stand in their places
export const OPEN = ['vaksin', 'yem', 'sovqat', 'erzaq', 'derman', 'sement', 'suse', 'mektub'];
// Lalə sends things to her friend only with somebody she has come to know a little
// the shops give work to somebody they have met; glass goes only with a driver who has shown that nothing breaks on the way
const known = kind => { const from = CARGO[kind].from[0]; return from === 'baytar' ? kind !== 'sovqat' || !!G.told?.baytar?.tanis && G.trips >= 3 : !!G.told?.[from]?.tanis && G.trips >= (kind === 'suse' ? 6 : 1); };
import { STOCK, CARS, fit } from './mods.js';
export let TANK = 40; export const FUEL_PRICE = 2, FIX_PRICE = 1.5, RESCUE = 60, MIN_PER_SEC = 1.2;
export const roadKm = T.roadKm;

const FIRST = [['clear', 1.6], ['snow', 3], ['clear', 2.4], ['fog', 2.2], ['storm', 4], ['clear', 5]];
const fresh = () => ({ v: 2, money: 60, day: 1, hour: 9, heat: 2, fuel: 20, warm: 100, cozy: 0, cabin: 18, cond: 100, engine: true, at: 'qaraj', job: null, way: null, dog: 0, cup: 3, told: {}, up: {}, order: null, auto: 'niva', cars: {}, trial: null, mods: STOCK, dirt: 1, can: 0, flat: 0, used: 0, tw: 18, camped: 0, win: 0, lamp: 0, ext: 1, dome: 1, trips: 0, earned: 0, seen: {}, wx: FIRST.map(a => [...a]), seed: 7 });
export let G = fresh();
// three saved games; the first keeps the name it always had
export const SLOTS = 3; let slot = 1; try { slot = clamp(+localStorage.getItem('qar-slot') || 1, 1, SLOTS); } catch {}
const file = n => n === 1 ? 'qar-trip' : 'qar-trip-' + n;
const store = { get(n = slot) { try { return JSON.parse(localStorage.getItem(file(n))); } catch { return null; } }, set(v) { try { localStorage.setItem(file(slot), JSON.stringify(v)); } catch {} } };
export const slotNow = () => slot;
export function use(n) { slot = n; try { localStorage.setItem('qar-slot', n); } catch {} return load(); }
export const begun = (g = G) => !!g && !!(g.begun || g.trips > 0 || g.job || g.day > 1 || g.money !== 60);
export function peek(n) { const g = read(n); return g && begun(g) ? g : null; }
export function erase(n) { try { localStorage.removeItem(file(n)); } catch {} if (n === slot) { G = fresh(); fitted(); } }
export const weatherOf = g => g.wx[0][0];
export const save = () => store.set(G);
function read(n) { const s = store.get(n), g = s?.v === 2 ? { ...fresh(), ...s } : s?.v === 1 ? { ...fresh(), money: s.money, day: s.day, hour: s.hour, trips: s.trips, earned: s.earned } : null; if (g && !stop(g.at)) g.at = 'qaraj'; if (g) g.mods = { ...STOCK, ...g.mods }; if (g?.job) { if (!OPEN.includes(g.job.kind)) g.job = null; else if (g.job.on && !g.job.where) g.job.where = 'boot'; } return g; }
// what Kamal can put on the car. The order is the order in which he offers them; each one changes how it drives.
export const PARTS = { aku: { name: 'akkumulyator', price: 60 }, soba: { name: 'soba radiatoru', price: 110 }, teker: { name: 'qış təkərləri', price: 180 }, asqi: { name: 'amortizatorlar', price: 160 }, bak: { name: 'böyük bak', price: 140 }, motor: { name: 'karbürator və porşenlər', price: 280 } };
const fitted = () => { TANK = CARS[G.auto].tank + (G.up.bak ? 15 : 0); G.can = Math.min(G.can || 0, canMax()); G.fuel = Math.min(G.fuel, TANK); };
export function load() { const g = read(slot); G = g || fresh(); if (!CARS[G.auto]) G.auto = 'niva'; if (G.trial) endTrial(); fitted(); return !!g; }
// ---------- our cars. G holds the one we drive, G.cars the state of those that stand
const KEEP = ['mods', 'cond', 'fuel', 'dirt', 'flat', 'used', 'tw', 'up', 'can'];
const asSold = id => ({ mods: { ...CARS[id].mods }, cond: 88, fuel: CARS[id].tank * 0.5, dirt: 0.25, flat: 0, used: 0, tw: 45, up: {}, can: 0 });
export function takeCar(id) { if (id === G.auto) return; G.cars[G.auto] = Object.fromEntries(KEEP.map(k => [k, G[k]])); Object.assign(G, G.cars[id] || asSold(id)); delete G.cars[id]; G.auto = id; fitted(); }
export function startTrial(id) { const own = G.auto; takeCar(id); G.trial = { id, own }; }
export function endTrial() { const t = G.trial; G.trial = null; if (!t) return; takeCar(t.own); delete G.cars[t.id]; }
export function buyCar(id, cost) { if (G.money < cost) return false; G.money -= cost; if (G.trial?.id === id) G.trial = null; else { if (G.trial) endTrial(); takeCar(id); } return true; }
export function sellCar(id, pay) { if (id === 'niva') return false; if (id === G.auto) takeCar('niva'); if (!G.cars[id]) return false; delete G.cars[id]; G.money += pay; if (G.order?.car === id) G.order = null; return true; }
export function restart() { G = fresh(); fitted(); save(); }

export const weather = () => G.wx[0][0];
function moreWeather() {
  while (G.wx.length < 4) { const r = rng(G.seed = (G.seed * 48271 + 11) % 2147483647); r(); const last = G.wx[G.wx.length - 1][0], o = ['clear', 'clear', 'snow', 'snow', 'fog', 'storm', 'rain', 'sleet'].filter(k => k !== last); G.wx.push([o[Math.floor(r() * o.length)], 2 + r() * 3.5]); }
}
export function passTime(h) {
  G.hour += h; while (G.hour >= 24) { G.hour -= 24; G.day++; }
  while (h > 0) { const w = G.wx[0]; if (w[1] > h) { w[1] -= h; break; } h -= w[1]; G.wx.shift(); moreWeather(); }
}
export const clock = (h = G.hour) => { const m = Math.floor(h * 60 + 1e-6) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
export function forecast() { let t = 0; return G.wx.slice(0, 3).map(([k, h]) => { const o = { name: WEATHER[k].name, mult: WEATHER[k].mult, in: t }; t += h; return o; }); }

// the job board: one offer per kind of cargo, renewed every day and after every delivery
export function board() {
  const r = rng(G.day * 7919 + G.trips * 613 + 5); r(); const pick = a => a[Math.floor(r() * a.length)];
  return OPEN.map(kind => { const c = CARGO[kind], from = pick(c.from), to = pick(G.trips < 6 ? c.to.filter(q => q !== 'herbi') : c.to), km = roadKm(stop(from).i, stop(to).i); return { kind, from, to, km, base: Math.round((14 + km * c.rate) * (0.92 + r() * 0.2)) }; }).filter(o => known(o.kind));
}
export const DROP_FEE = 20;
export const take = j => { G.job = { ...j, on: false, where: '', cond: 100, sum: 0, dist: 0 }; G.way = null; };
// where: '' it waits for us, 'hand', 'boot', 'table' it is there and the owner has not been told yet
export function pick() { const j = G.job; if (!j || j.on) return false; j.on = true; j.where = 'hand'; G.at = j.from; passTime(0.05); return true; }
export function stow(where) { if (G.job?.on) G.job.where = where; }
export function drop() { if (G.job?.on) G.money = Math.max(0, G.money - DROP_FEE); G.job = null; }
export const target = () => G.job ? (G.job.on ? G.job.to : G.job.from) : null;
export const multNow = () => G.job?.on && G.job.dist > 60 ? G.job.sum / G.job.dist : WEATHER[weather()].mult;
export const payNow = () => G.job ? Math.round(G.job.base * multNow() * G.job.cond / 100) : 0;
export function deliver() {
  if (G.job?.where !== 'table' || G.job.to !== G.at) return null;
  const j = G.job, r = { name: CARGO[j.kind].name, base: j.base, mult: multNow(), cond: Math.round(j.cond), pay: payNow() };
  G.money += r.pay; G.earned += r.pay; G.trips++; G.job = null; passTime(0.15); return r;
}
// the cans: ten litres on the roof rack, ten on the side; poured by hand, filled at the pump
export const canMax = () => (G.mods.rack === 2 ? 10 : 0) + (G.mods.gear & 2 ? 10 : 0);
export function pour() { const l = Math.min(G.can, TANK - G.fuel); G.can -= l; if (G.can < 0.05) G.can = 0; G.fuel += l; passTime(0.05); return l; }
export function swap() { G.flat = 0; G.used = 1; passTime(0.4); }
export function camp() { passTime(tillMorning()); G.warm = 100; G.cozy = 2; G.cabin = Math.max(G.cabin, 5); const first = !G.camped; G.camped = 1; return first; }
export const PATCH = 15;
export function refuel() { const need = TANK - G.fuel + canMax() - G.can, l = Math.min(need, G.money / FUEL_PRICE), a = Math.min(l, TANK - G.fuel); G.fuel += a; G.can += l - a; G.money = Math.max(0, Math.round(G.money - l * FUEL_PRICE)); if (G.fuel < 10) G.fuel = 10; } // the pump never leaves you stranded
export const fuelCost = () => Math.min(G.money, Math.round((TANK - G.fuel + canMax() - G.can) * FUEL_PRICE));
export const fixCost = () => Math.min(G.money, Math.ceil((100 - G.cond) * FIX_PRICE));
export function repair() { const c = fixCost(); G.cond = Math.min(100, G.cond + c / FIX_PRICE); if (100 - G.cond < 1) G.cond = 100; G.money -= c; if (G.cond < 35) G.cond = 35; }
// the workshop: a part is paid for when it is ordered and comes next morning at eight
export const orderHere = () => !!G.order && (G.order.car || 'niva') === G.auto, orderReady = () => orderHere() && G.day * 24 + G.hour >= G.order.at;
export const shop = () => ({ cond: G.cond, money: G.money, flat: G.flat, tyre: G.flat || G.used ? Math.min(PATCH, G.money) : -1, fix: Math.ceil((100 - G.cond) * FIX_PRICE), pay: fixCost(), order: G.order && { ...G.order, ...PARTS[G.order.id], ready: orderReady(), other: orderHere() ? '' : CARS[G.order.car || 'niva'].name }, car: G.auto, parts: Object.entries(PARTS).filter(([k]) => !G.up[k] && G.order?.id !== k).map(([id, p]) => ({ id, ...p })) });
export function order(id) { const p = PARTS[id]; if (!p || G.order || G.up[id] || G.money < p.price) return false; G.money -= p.price; G.order = { id, car: G.auto, at: (G.day + (G.hour < 8 ? 0 : 1)) * 24 + 8 }; return true; }
// a change of looks: paid and fitted on the spot
export function mod(set, cost) { if (G.money < cost) return false; const had = G.mods.own || {}; G.money -= cost; G.mods = fit(G.mods, set); for (const k of ['rack2', 'gear2']) if (!had[k] && G.mods.own[k]) G.can = (G.can || 0) + 10; /* sold full */ fitted(); return true; }
export function serve(kind) { if (kind === 'mod') { G.dirt = 0.2; passTime(1); return; } if (kind === 'tyre') { G.money -= Math.min(PATCH, G.money); G.flat = G.used = 0; passTime(0.5); return; } if (kind === 'fix') { const h = 0.5 + (100 - G.cond) / 40; repair(); passTime(h); return; } if (!orderReady()) return; G.up[G.order.id] = 1; G.order = null; fitted(); passTime(2); }
export function rest(h) { passTime(h); G.warm = Math.min(100, G.warm + h * 40); G.cabin = 18; }
// hot food: price, warmth it gives, hours during which you cool down slowly
export const CUP = 3;
export const MENU = { kofe: { name: 'Yola qəhvə', price: 4, warm: 0, cozy: 0, cup: true }, cay: { name: 'Çay', price: 3, warm: 25, cozy: 0 }, sorba: { name: 'Mərci şorbası', price: 8, warm: 100, cozy: 0 }, dusbere: { name: 'Düşbərə', price: 12, warm: 100, cozy: 3 }, portagal: { name: 'Portağal', price: 2, warm: 8, cozy: 1, quick: true }, otcay: { name: 'Dağ otlarının çayı', price: 4, warm: 60, cozy: 1, quick: true } };
// warm clothes from Kənan, bought once: n name, p price, w share of the cold they keep out
export const WEAR = { papaq: { n: 'Yun papaq', p: 25, w: 0.1 }, serf: { n: 'Toxunma şərf', p: 30, w: 0.12 }, cekme: { n: 'Qış çəkməsi', p: 70, w: 0.16 }, palto: { n: 'Qoyun dərisi palto', p: 140, w: 0.28 } };
export const coldness = () => 1 - Object.keys(WEAR).reduce((a, k) => a + (G.wear?.[k] ? WEAR[k].w : 0), 0);
export function wear(k) { const q = WEAR[k]; if (!q || G.wear?.[k] || G.money < q.p) return false; G.money -= q.p; (G.wear ||= {})[k] = 1; return true; }
export function sip() { if (!G.cup) return false; G.cup--; G.warm = Math.min(100, G.warm + 12); G.cozy = Math.max(G.cozy, 0.4); return true; }
export function bite() { if (!G.kete) return false; G.kete--; G.warm = Math.min(100, G.warm + 30); G.cozy = Math.max(G.cozy, 2); return true; } // grandmother's kətə from the bag
export function eat(k, free = false) { const m = MENU[k]; if (!m || !free && G.money < m.price) return null; if (!free) G.money -= m.price; if (m.cup) { G.cup = CUP; passTime(0.05); return m; } passTime(m.quick ? 0.1 : 0.5); G.warm = Math.min(100, G.warm + m.warm); G.cozy = Math.max(G.cozy, m.cozy); G.cabin = Math.max(G.cabin, 12); return m; }
// what the heater holds in the cabin: three clear steps; hard frost takes a little off until Kamal's better heater is in
export const HEAT = [0, 14, 20, 26];
export const heatGoal = (h = G.heat) => h ? HEAT[h] - (G.up.soba ? 0 : Math.max(0, -12 - ENV.temp) * 0.35) : Math.min(-3, ENV.temp + 4);
export const tillMorning = () => ((8 - G.hour) % 24 + 24) % 24 || 24;
export function rescue() {
  const fee = Math.min(G.money, RESCUE), lost = G.job?.on && G.job.where !== 'table' ? CARGO[G.job.kind].name : null; G.money -= fee; if (lost) G.job = null; G.at = 'qaraj';
  passTime(tillMorning()); G.warm = 100; G.cabin = 18; G.fuel = Math.max(G.fuel, 10); G.cond = Math.max(G.cond, 35); G.engine = true; return { fee, lost };
}
export function photo(id) {
  const key = id + G.day; if (G.seen[key]) return 0; const w = weather(), n = isNight(G.hour), p = n && w === 'clear' ? 45 : G.hour > 16.4 && w === 'clear' ? 35 : { clear: 20, snow: 25, fog: 30, storm: 45 }[w];
  G.seen = { ...Object.fromEntries(Object.entries(G.seen).filter(([k]) => k.endsWith(String(G.day)))), [key]: 1 }; G.money += p; G.earned += p; return p;
}

// one frame of driving; returns 'frozen' when the driver can not go on
let pHit = 0, pAir = 0;
// out: the driver is on foot; moving keeps a body warmer than standing
export function tick(dt, car, inp, out = null) {
  passTime(dt * MIN_PER_SEC / 60);
  const v = car.speed, km = v * dt / 1000, S = CARS[G.auto], load = (G.job?.where === 'boot' ? CARGO[G.job.kind].w : 0) * S.tow;
  if (G.engine) { G.fuel -= dt * (0.007 + inp.gas * 0.004) + km * 2.4 * S.eat * (1 + 0.05 * Math.max(0, car.big)) * (1 + load) * (1 + car.deep * 0.9 + car.drift * 0.5); if (G.fuel <= 0) { G.fuel = 0; G.engine = false; } }
  // the heater follows the engine; the driver follows the cabin
  let goal = G.engine ? heatGoal() + (G.heat ? S.heat : 0) : ENV.temp; if (G.win) goal += (ENV.temp - goal) * 0.65; G.cabin += (goal - G.cabin) * (1 - Math.exp(-dt / (goal > G.cabin ? G.up.soba ? 9 : 14 : G.win ? 12 : G.engine ? 20 : 48)));
  if (G.cozy > 0) G.cozy = Math.max(0, G.cozy - dt * MIN_PER_SEC / 60);
  if (out?.room) G.warm = clamp(G.warm + dt * 0.9, 0, 100); // a heated room
  else if (out) G.warm = clamp(G.warm + dt * Math.min(0, ENV.temp - 12) * 0.0125 * (G.cozy > 0 ? 0.5 : 1) * (out.speed > 0.5 ? 0.75 : 1) * coldness(), 0, 100);
  else G.warm = clamp(G.warm + dt * (G.cabin > 12 ? 0.5 : (G.cabin - 12) * (G.cozy > 0 ? 0.025 : 0.05) * coldness()), 0, 100);
  let blow = 0; if (car.hit > pHit + 0.06) blow += Math.max(0, car.hit - 0.22) * 25; if (pAir > 0.22 && car.air < 0.05) blow += Math.min(9, pAir * 14); if (G.up.asqi) blow *= 0.55; pHit = car.hit; pAir = car.air;
  // a tyre gives up now and then: sooner on stones, deep snow and after hard knocks
  if (v > 1) G.tw -= km * (1 + car.deep * 2); if (blow > 4) G.tw -= blow * 0.12; if (G.trips < 2) G.tw = Math.max(G.tw, 3); if (G.tw <= 0 && !G.flat && v > 5) { G.flat = 1 + (Math.random() * 4 | 0); G.tw = 45 + Math.random() * 35; G.bang = 1; } car.flat = G.flat;
  if (blow) G.cond = Math.max(0, G.cond - blow * 0.8);
  if (G.job?.where === 'boot') {
    const j = G.job, c = CARGO[j.kind]; if (v > 1 && v < 60) { j.sum += ENV.W.mult * v * dt; j.dist += v * dt; }
    j.cond = Math.max(0, j.cond - blow * c.frag - (c.cold && G.cabin < 4 ? dt * 0.8 : 0));
  }
  car.tyres = !!G.up.teker; car.plus = S.snow; car.top = S.top; car.power = G.engine ? S.power * (G.cond < 30 ? 0.55 : 1) * (G.up.motor ? 1.25 : 1) * (G.cond <= 0 ? 0 : 1) * (G.flat ? 0.8 : 1) : 0; car.load = load; car.drift = ENV.W.cover * (car.ice ? 0 : 1); car.wind = ENV.wind;
  return G.warm <= 0 ? 'frozen' : '';
}

// The people at every place. Each one can grow into a full character later: add lines, orders or a schedule here.
const SK = ['#f0c39b', '#e2aa7e', '#c98d62', '#f5d0b0'];
export const PEOPLE = {
  bazar: { who: 'Səmayə', role: 'Bazar satıcısı', look: { skin: SK[2], hair: '#1f1a1e', coat: '#7fa3b8', hat: 'braid', hatC: '#3a3038', bg: '#d98b3a' } },
  gul: { who: 'Solmaz', role: 'Gülçü', look: { skin: '#a56d48', hair: '#211b1e', coat: '#8a7394', hat: 'bun', bg: '#a83f63' } },
  xestexana: { who: 'Nərgiz', role: 'Həkim', look: { skin: '#6d4433', hair: '#1c1719', coat: '#3a4a86', hat: 'bun', bg: '#b0524c' } },
  aptek: { who: 'Nigar', role: 'Əczaçı', look: { skin: SK[2], hair: '#3f241e', coat: '#9c4534', hat: 'long', bg: '#3aa06c' } },
  baytar: { who: 'Lalə', role: 'Baytar həkim', look: { skin: SK[1], hair: '#6b3228', coat: '#8f7fb0', hat: 'bun', bg: '#2f6688' } },
  poct: { who: 'Vəfa', role: 'Poçt müdiri', look: { skin: '#8f5b3e', hair: '#2a2226', coat: '#8fa3b8', hat: 'cap', hatC: '#2f3d5c', bg: '#dba936' } },
  tikinti: { who: 'Rövşən', role: 'Anbardar', look: { skin: SK[0], hair: '#b39a62', coat: '#34508a', beard: '#b8994f', bg: '#c4642a' } },
  restoran: { who: 'Gülnar xala', role: 'Restoran sahibi', look: { skin: SK[2], hair: '#2a2220', coat: '#3f5f92', hat: 'braid', hatC: '#c98a2c', bg: '#a8562c' } },
  nene: { who: 'Nənə', role: 'Evdə sizi gözləyir', look: { skin: SK[2], hair: '#a5a3a2', coat: '#b98446', hat: 'scarf', hatC: '#8f9a5c', bg: '#8a6a4a' } },
  qaraj: { who: 'Usta Kamal', role: 'Mexanik', look: { skin: SK[1], hair: '#b5a184', coat: '#3f5f45', beard: '#c9b697', bg: '#5f7885' } },
  ydm1: { who: 'Elçin', role: 'YDM işçisi', look: { skin: SK[2], hair: '#5c5552', coat: '#a87a2a', hat: 'cap', hatC: '#4a4a4c', bg: '#a8c7b4' } },
  ydm2: { who: 'Turanə', role: 'YDM işçisi', look: { skin: SK[2], hair: '#2b2220', coat: '#5f6240', hat: 'tail', hatC: '#7c2a42', bg: '#8fb7a3' } },
  ydm3: { who: 'Nadir', role: 'YDM işçisi', look: { skin: SK[1], hair: '#4a3226', coat: '#2f6a66', hat: 'cap', hatC: '#c23b2a', bg: '#7fa594' } },
  kend: { who: 'Gülnisə', role: 'Kənd ağbirçəyi', look: { skin: SK[1], hair: '#a3a3a8', coat: '#a39a86', hat: 'braid', hatC: '#8f4f3c', bg: '#8bb7d4' } },
  ferma: { who: 'Həsən', role: 'Fermer', look: { skin: SK[0], hair: '#c4c2be', coat: '#8a3a2c', hat: 'cap', hatC: '#5e4a38', tache: '#e4e1db', bg: '#d0b06b' } },
  meteo: { who: 'Aylin', role: 'Hava müşahidəçisi', look: { skin: SK[3], hair: '#c9a765', coat: '#5f8f7c', hat: 'long', bg: '#6f9cc4' } },
  karxana: { who: 'Cavad', role: 'Karxana ustası', look: { skin: '#7a4a34', hair: '#5a5654', coat: '#c98a2c', hat: 'knit', hatC: '#2b2d3d', beard: '#77726e', bg: '#8a8579' } },
  baliqci: { who: 'Şahin', role: 'Balıqçı', look: { skin: SK[2], hair: '#37332f', coat: '#b06a26', beard: '#5d5853', bg: '#8cc4d8' } },
  taxta: { who: 'Mübariz', role: 'Mişarxana ustası', look: { skin: SK[1], hair: '#8f8478', coat: '#8e2f35', hat: 'knit', hatC: '#4a413b', beard: '#a89c8e', bg: '#6f8f5a' } },
  dusherge: { who: 'Fidan', role: 'Düşərgə rəhbəri', look: { skin: SK[2], hair: '#2a1f1d', coat: '#4a6b48', hat: 'bandana', hatC: '#c9a848', bg: '#46785e' } },
  yataqxana: { who: 'Səfər', role: 'Yataqxana komendantı', look: { skin: SK[0], hair: '#a08c70', coat: '#2f4668', hat: 'cap', hatC: '#1f2636', beard: '#b09a7c', tache: '#cbb594', bg: '#8b7d9a' } },
  geyim: { who: 'Kənan', role: 'Geyim satıcısı', look: { skin: SK[0], hair: '#a9803f', coat: '#9a5228', glasses: true, bg: '#6f7f56' } },
  universitet: { who: 'Zahid', role: 'Professor, buzlaq alimi', look: { skin: SK[1], hair: '#94979b', coat: '#4a5263', bg: '#7f93ad' } },
  herbi: { who: 'Tahir', role: 'Mayor', look: { skin: SK[0], hair: '#4a4038', coat: '#6b7264', hat: 'helmet', hatC: '#474c4a', bg: '#9aa6a0' } },
  mbazar: { who: 'Əjdər dayı', role: 'Maşın satıcısı', look: { skin: SK[2], hair: '#a9adb2', coat: '#9a6a34', hat: 'cap', hatC: '#27304a', beard: '#b9bec4', bg: '#6d8a86' } },
  polis: { who: 'Fəridə', role: 'Polis rəisi', look: { skin: '#7a4a34', hair: '#2e2523', coat: '#5f88b4', hat: 'bun', glasses: true, bg: '#33466b' } },
  koma: { who: 'Yunus', role: 'Meşəbəyi və dağ xilasedicisi', look: { skin: SK[2], hair: '#5a4a3c', coat: '#a8322b', hat: 'knit', hatC: '#4a4b4c', bg: '#a7b98d' } },
};
