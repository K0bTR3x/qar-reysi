// Where the cars stand: three at the market, ours in grandmother's yard, one under us.
import * as T from './track.js';
import { stop } from './trip.js';
import { CARS, IDS } from './mods.js';
import { makeCar, place } from './cars.js';
import { addCollider } from './world.js';
import { indoors, toWorld } from './room.js';

const FOR_SALE = IDS.slice(1);
export function makeLot(scene, J) {
  const cars = {}; let spot = null;
  for (const id of IDS) {
    const m = cars[id] = makeCar(id); m.root.traverse(q => { const t = q.material; if (q.isMesh && t.isMeshStandardMaterial && !t.userData.indoors) indoors(t); });
    if (id === 'niva') spot = m.spot; else { m.spot.parent.remove(m.spot.target); m.spot.parent.remove(m.spot); m.spot = null; } scene.add(m.root); m.at = null;
  }
  const frame = (id, u) => { const s = stop(id), side = s.side || 1; return { x: T.RX[s.i] + T.TZ[s.i] * u * side, z: T.RZ[s.i] - T.TX[s.i] * u * side, ry: Math.atan2(-T.TZ[s.i] * side, T.TX[s.i] * side) }; };
  const spotAt = (f, x, z, turn, y) => { const [X, Z] = toWorld(f, x, z), yaw = f.ry + turn, s = Math.sin(yaw), c = Math.cos(yaw); return { x: X, z: Z, yaw, y: y ?? T.surface(X, Z), c: [-1, 0, 1].map(k => { const o = addCollider(X + s * k, Z + c * k, 0.82); o.off = true; return o; }), id: null }; };
  const B = frame('mbazar', 16), H = frame('nene', 14), by = T.surface(B.x, B.z) + 0.075;
  const market = [...[-14.7, -10.5, -6.3, -2.1, 2.1, 6.3, 10.5, 14.7].map(x => [x, 1.9]), ...[-14.5, -11.2, -7.9, 7.9, 11.2, 14.5].map(x => [x, -4.5])].map(([x, z]) => spotAt(B, x, z, 0.14, by)), home = [1.2, -4.6, -10.4, -16.2, -22].flatMap(z => [7.6, 10.6, 13.6].map(x => spotAt(H, x, z, 0.08)));
  const own = id => id === J.G.auto && !J.G.trial || !!J.G.cars[id], price = id => CARS[id].price;
  // the cars go where the saved game says they are
  function refresh() {
    const G = J.G; for (const p of [...market, ...home]) { p.id = null; for (const c of p.c) c.off = true; } let n = 0;
    for (const id of IDS) {
      const m = cars[id]; m.at = null; if (id === G.auto) continue; const mine = G.cars[id], trial = mine && G.trial?.own === id, p = trial ? market[FOR_SALE.indexOf(G.auto)] : mine ? home[n++] : market[FOR_SALE.indexOf(id)];
      m.mods(mine ? mine.mods : CARS[id].mods, null); m.look.uDirtK.value = mine ? mine.dirt : 0.25; m.look.uSnowy.value = mine ? 0.5 : 0.35; place(m, p); m.trunk.visible = false; m.lift(0); m.doors[1].rotation.y = m.doors[-1].rotation.y = 0; m.red.emissiveIntensity = 0.3; m.bulb(0.05); m.extra(0.1, 0.1); m.camp(false); m.at = p; p.id = id; for (const c of p.c) c.off = false;
    }
  }
  return {
    cars, market, home, own, price, refresh, forSale: () => FOR_SALE.filter(id => !own(id)), mine: () => IDS.filter(own), get spot() { return spot; },
    // the standing car within reach of the feet
    near(f) { let best = null, d0 = 2.0; for (const id of IDS) { const p = cars[id].at; if (!p) continue; const dx = f.x - p.x, dz = f.z - p.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw), l = Math.abs(c * dx - s * dz), a = Math.abs(s * dx + c * dz), d = Math.hypot(Math.max(0, l - 0.85), Math.max(0, a - 2.0)); if (d < d0 && d < 1.3) { d0 = d; best = id; } } return best; },
    see(eye, all) { for (const id of IDS) { const m = cars[id]; if (m.at) m.root.visible = all || Math.hypot(eye.x - m.at.x, eye.z - m.at.z) < 120; } },
  };
}
// numbers of a car as bars from 0 to 1
export const bars = id => { const c = CARS[id], p = v => Math.max(0.12, Math.min(1, v)); return [['Sürət', p((c.power * c.top - 20) / 22)], ['Dərin qar', p(0.42 + c.snow * 0.45)], ['İstilik', p(0.5 + c.heat * 0.09)], ['Yük', p(0.35 + c.hold * 0.05 + (1 - c.tow) * 0.55)], ['Qənaət', p(1.55 - c.eat * 0.92)]]; };
