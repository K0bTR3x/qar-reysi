// Town, shops, filling stations and the delivery places. Buildings are coloured boxes merged per block.
import * as THREE from 'three';
import * as T from './track.js';
import { STOPS, DROPS, BENCH } from './trip.js';
import { patch, TIME } from './world.js';
import { ENV } from './env.js';
import { furnish } from './furn.js';
import { ROOMS, FILL, indoors, soft, toWorld } from './room.js';

export const FOOT = []; // footprints for the map: x, z, w, d, ry
const { rng } = T;
const SNOW = 0xe9eff7, DARK = 0x2a2522, WOOD = 0x5b3d26, CONC = 0x8b8a86, STEEL = 0x6f7880, WARM = [2.7, 1.45, 0.55];

// what a colour is made of: 0 plaster, 1 timber boards, 2 snow, 3 ribbed steel, 4 concrete, 5 glass, 6 plain paint
const KIND = new Map([[SNOW, 2], [WOOD, 1], [CONC, 4], [STEEL, 3], [0x1b2632, 5], [0x9a4a34, 1], [0xb98a4a, 1], [0x4f6f86, 1], [0x6f7f5c, 1], [0xc4b9a4, 0], [0x7b5138, 1], [0x4a7391, 1], [0x9a2f1f, 1], [0x7b2015, 1], [0x6a4a2e, 1], [0xb5452a, 1], [0xc79a45, 1], [0x7c8790, 3], [0x3d464d, 3], [0xb7bcc0, 3], [0x2f6d9c, 3], [0xa33a16, 3], [0x3f5a3a, 3], [0x6d7a80, 3], [0x6b4a2e, 1], [0x7d5a39, 1], [0x77736c, 4], [0x69665f, 4], [0x7f7a70, 4], [0x6a5a50, 4], [0x8f8a7e, 4], [0x5f7d8c, 1], [0x6b4432, 1], [0xd9c3b8, 0], [0xdfe3e2, 0], [0xcfd6da, 0], [0xe8e4da, 6], [DARK, 6], [0xc99a5c, 1], [0xb5854a, 1]]);
const facade = () => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), {
  key: 'town', vhead: 'attribute vec3 aM; varying vec3 vM;', vert: 'vM=aM;', head: 'varying vec3 vM;',
  color: /* glsl */`{ vec2 u=vM.xy; float k=floor(vM.z+.5), up=vWN.y, wet=step(vM.z-k,.1); /* +.25: under a roof, no snow */ vec4 a=texture2D(tMudM,u*.31), b=texture2D(tSnowM,u*.85+.2), c=texture2D(tMudM,u*vec2(.9,.12)+.4); vec3 col=diffuseColor.rgb, side=normalize(vec3(vWN.z,0.,-vWN.x)+1e-4); vec2 n=vec2(0.); float ao=1.;
    if(k<.5){ col*=.80+.34*b.b; col*=1.-.30*smoothstep(.62,.80,a.b); n=slope(texture2D(tSnowN,u*.85+.2))*.35; sRough=.92; }
    else if(k<1.5){ float t=fract(u.y*5.2), id=fract(sin(floor(u.y*5.2)*12.98)*4375.8); float gap=smoothstep(0.,.10,t)*smoothstep(1.,.965,t); col*=(.74+.40*texture2D(tMudM,vec2(u.x*.13+id*3.,u.y*1.7)).b)*(.88+.20*id); ao=mix(.42,1.,gap); n.y=(t-.5)*.22-(1.-smoothstep(0.,.10,t))*.5; sRough=.82; }
    else if(k<2.5){ vec2 s=slope(texture2D(tSnowN,u*.30))*.8; col=mix(vec3(.70,.76,.86),vec3(.88,.905,.94),b.b); sNrm=normalize(sNrm+vec3(s.x,0.,s.y)*.55); sSnow=1.; sThin=.2; sRough=.85; }
    else if(k<3.5){ float r=sin(u.x*26.); n.x=cos(u.x*26.)*.34; ao=.80+.20*r; col*=(.84+.24*c.b)*(1.-.10*step(.96,fract(u.y*.42))); col=mix(col,vec3(.20,.095,.045),smoothstep(.60,.80,c.b*.6+a.b*.45)*.55); sRough=.55; }
    else if(k<4.5){ col*=.66+.55*a.b; n=slope(texture2D(tMudN,u*.31))*.5; ao=a.r; sRough=.94; }
    else if(k<5.5){ col=vec3(.030,.040,.048); sRough=.05; }
    else { col*=.88+.2*b.b; sRough=.6; }
    if(abs(up)<.5&&(k<1.6||(k>2.6&&k<4.6))){ // splashed foot of the wall, snow blown against it, streaks under the eaves
      float foot=smoothstep(1.15,.0,u.y+(a.b-.5)*1.1); col=mix(col,vec3(.13,.10,.075),foot*.55); col*=1.-.22*smoothstep(.55,.8,c.b);
      float dr=smoothstep(.42,.10,u.y+(a.b-.5)*.9)*.9*wet; col=mix(col,vec3(.80,.85,.92),dr); sSnow=dr; n*=1.-dr; }
    else if(wet>.5&&up>.6&&k!=2.&&k!=5.){ float s=smoothstep(.42,.62,b.b*.6+a.b*.4)*.85; col=mix(col,vec3(.82,.87,.93),s); sSnow=s; }
    diffuseColor.rgb=col; sNrm=normalize(sNrm+side*n.x+vec3(0.,n.y,0.)); sAO=ao; }`,
});

// the smoke over grandmother's house: thick on the day of the kətə
export const thick = { at: 0, n: 0, on: null, set() {} };
export function buildPlaces(group, { std, banner, place, addCollider, props }) {
  const lit = facade(), glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  glow.onBeforeCompile = s => { s.uniforms.uDark = ENV.uDark; s.fragmentShader = 'uniform float uDark;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.20,1.,uDark);'); };
  const blocks = new Map(), r = rng(77), col = new THREE.Color(), D = new THREE.Object3D(), M = new THREE.Matrix4();
  let F = null, B = null;

  // ---- drawing helpers, all relative to the current frame F (local +z looks at the road) ----
  let dry = 0; const put = (geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
    D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); M.multiplyMatrices(F, D.matrix);
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(M), hot = Array.isArray(color), b = hot ? B.hot : B.lit, n = g.attributes.position.count;
    let c = color; if (!hot) { col.set(color); c = [col.r, col.g, col.b]; }
    const L = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(D.matrix), lp = L.attributes.position, ln = L.attributes.normal, kd = hot ? 0 : dry + (KIND.get(color) ?? (typeof color === "number" && y > 3 && !rx ? 6 : 0));
    for (let i = 0; i < n; i++) { const X = Math.abs(ln.getX(i)), Y = Math.abs(ln.getY(i)), Z = Math.abs(ln.getZ(i)); if (Y > 0.6) b.M.push(lp.getX(i), lp.getZ(i), kd); else b.M.push(X > Z ? lp.getZ(i) : lp.getX(i), lp.getY(i), kd); }
    for (const v of g.attributes.position.array) b.P.push(v); for (const v of g.attributes.normal.array) b.N.push(v); for (let i = 0; i < n; i++) b.C.push(c[0], c[1], c[2]);
  };
  const box = (w, h, d, x, y, z, c, rx, ry, rz) => put(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
  const cyl = (r1, h, x, y, z, c, rx, ry, rz, r2 = r1, n = 12) => put(new THREE.CylinderGeometry(r2, r1, h, n), c, x, y, z, rx, ry, rz);
  const frame = (i, u, turn = 0) => {
    const [x, z] = place(i, u), s = Math.sign(u); return stand(x, z, Math.atan2(-T.TZ[i] * s, T.TX[i] * s) + turn);
  };
  const stand = (x, z, ry) => {
    const y = T.surface(x, z); F = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    const k = Math.floor(x / 110) + ':' + Math.floor(z / 110); B = blocks.get(k); if (!B) blocks.set(k, B = { lit: { P: [], N: [], C: [], M: [] }, hot: { P: [], N: [], C: [], M: [] } });
    return { x, y, z, ry };
  };
  // solid footprint, also drawn on the map; keeps trees away
  const solid = (f, w, d, ox = 0, oz = 0, hollow = false) => { // hollow: only cars are stopped by the whole block, feet meet the walls of the room
    const c = Math.cos(f.ry), s = Math.sin(f.ry), x = f.x + c * ox + s * oz, z = f.z - s * ox + c * oz, R = Math.min(w, d) / 2, L = Math.max(w, d) / 2 - R, n = Math.max(1, Math.ceil(L / R) + 1);
    FOOT.push({ x, z, w, d, ry: f.ry, hollow }); props.push({ x, z, r: Math.hypot(w, d) / 2 + 3.5 });
    for (let k = 0; k < n; k++) { const t = n > 1 ? -L + 2 * L * k / (n - 1) : 0; addCollider(x + (w > d ? c * t : s * t), z + (w > d ? -s * t : c * t), R, hollow); }
  };
  const sign = (text, w, h, x, y, z, bg, fg = '#fff', back = false) => {
    const tex = banner(1024, Math.round(1024 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; let p = H * 0.8; c.textAlign = 'center'; c.textBaseline = 'middle'; do c.font = `800 ${p}px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif`; while (c.measureText(text).width > W * 0.92 && (p *= 0.94)); c.fillText(text, W / 2, H * 0.54); });
    for (const k of back ? [0, 1] : [0]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.32 })); D.position.set(x, y, z - k * 0.16); D.rotation.set(0, k * Math.PI, 0); D.scale.set(1, 1, 1); D.updateMatrix(); m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(F, D.matrix); m.receiveShadow = true; group.add(m); }
  };
  // a board fixed flat on the wall whose face is at z
  const plate = (text, w, h, x, y, z, bg, fg) => { box(w + 0.16, h + 0.16, 0.1, x, y, z + 0.05, DARK); box(w + 0.2, 0.07, 0.22, x, y + h / 2 + 0.11, z + 0.1, SNOW); sign(text, w, h, x, y, z + 0.115, bg, fg); };
  // chimney smoke: soft puffs that rise, drift and thin out
  const puffs = [], PV = new THREE.Vector3();
  const smoke = (x, y, z, k = 1) => { PV.set(x, y, z).applyMatrix4(F); for (let n = 0; n < 7; n++) puffs.push(PV.x, PV.y, PV.z, n / 7 + (puffs.length % 5) * 0.03, k); };
  // a parked car, nose along local +z before turning
  const auto = (x, z, c, ry = 0, van = false) => {
    const f0 = F; F = F.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)); const h = van ? 1.5 : 0.62, H = van ? 1.72 : 1.05;
    box(1.8, h, van ? 4.9 : 4.2, 0, H * 0.5 + 0.22, 0, c); if (van) box(1.72, 0.62, 1.1, 0, 1.55, 2.0, 0x1b2632); else { box(1.62, 0.58, 2.2, 0, 1.28, -0.2, 0x1b2632); box(1.56, 0.1, 1.9, 0, 1.6, -0.25, c); box(1.5, 0.08, 1.8, 0, 1.68, -0.25, SNOW); }
    if (van) box(1.7, 0.1, 4.6, 0, 1.92, 0, SNOW); for (const a of [-0.86, 0.86]) for (const b of [-1.3, 1.3]) cyl(0.35, 0.24, a, 0.35, b, 0x17181a, 0, 0, Math.PI / 2, 0.35, 12);
    for (const a of [-0.62, 0.62]) { box(0.34, 0.18, 0.06, a, 0.78, van ? 2.46 : 2.11, 0xe8e4da); box(0.28, 0.16, 0.06, a, 0.8, van ? -2.46 : -2.11, 0xb5311a); } F = f0;
  };
  const win = (x, y, z, w = 1.1, h = 1.1, on = true, side = 0) => { const a = side ? [0.12, h + 0.24, w + 0.24] : [w + 0.24, h + 0.24, 0.12], b = side ? [0.16, h, w] : [w, h, 0.16]; box(...a, x, y, z, 0xe8e4da); box(...b, x, y, z, on ? WARM : 0x1b2632); };
  const gable = (w, h, d, y, c, over = 0.5) => { // ridge runs along x, snow on both slopes
    const a = Math.atan2(h, d / 2), L = Math.hypot(h, d / 2) + over;
    for (const s of [-1, 1]) box(w + 2 * over, 0.3, L, 0, y + h / 2 + 0.12 - Math.sin(a) * over / 2, s * (d / 4 + Math.cos(a) * over / 2), SNOW, s * a);
    put(new THREE.CylinderGeometry(1, 1, w, 3, 1, false, Math.PI / 2), c, 0, y + h / 3, 0, 0, 0, Math.PI / 2, h / 1.5, 1, d / Math.sqrt(3));
  };
  const flat = (w, h, d, c) => { box(w, h + 1.2, d, 0, h / 2 - 0.6, 0, c); box(w + 0.3, 0.45, d + 0.3, 0, h, 0, 0xd9d6cf); box(w - 0.3, 0.3, d - 0.3, 0, h + 0.24, 0, SNOW); };
  const door = (x, z, c = 0x3a2a1e, w = 1.1) => { box(w + 0.3, 2.4, 0.1, x, 1.2, z, 0xe8e4da); box(w, 2.2, 0.16, x, 1.1, z, c); box(w + 1, 0.18, 1.2, x, 0.02, z + 0.5, CONC); };
  const crate = (x, z, c, s = 0.8, y = 0) => { box(s, s * 0.7, s, x, y + s * 0.35, z, WOOD); box(s * 0.86, 0.12, s * 0.86, x, y + s * 0.72, z, c); };
  const logs = (x, z, n, len = 6, ry = 0) => { for (let l = 0; l < n; l++) for (let k = 0; k < n - l; k++) { const o = (k - (n - l - 1) / 2) * 0.62; cyl(0.3, len, x + Math.cos(ry) * o, 0.3 + l * 0.53, z - Math.sin(ry) * o, l + k & 1 ? 0x6b4a2e : 0x7d5a39, Math.PI / 2, 0, -ry, 0.3, 9); } };

  const house = (i, u, seed, big, dark) => {
    const q = rng(seed * 97 + 13); q(); const w = 7 + q() * 2.4, d = 6 + q(), h = big ? 5.6 : 3.1, c = [0x9a4a34, 0xb98a4a, 0x4f6f86, 0x6f7f5c, 0xc4b9a4, 0x7b5138][Math.floor(q() * 6)], f = frame(i, u, (q() - 0.5) * 0.12);
    box(w, h + 1.6, d, 0, h / 2 - 0.8, 0, c); box(w + 0.1, 0.6, d + 0.1, 0, 0.1, 0, CONC); gable(w, 2.3, d, h, c); door(-w * 0.28, d / 2, 0x33261c);
    for (let l = 0; l < (big ? 2 : 1); l++) { for (const x of [0.1, 0.33]) win(w * x, 1.75 + l * 2.6, d / 2, 1.1, 1.1, q() < 0.7 && !dark); if (l) win(-w * 0.28, 1.75 + l * 2.6, d / 2, 1.1, 1.1, q() < 0.6); for (const s of [-1, 1]) win(s * w / 2, 1.75 + l * 2.6, 0, 1.2, 1.1, q() < 0.6 && !dark, 1); }
    box(0.7, 1.9, 0.7, w * 0.25, h + 2, -d * 0.18, 0x6a5a50); box(0.8, 0.14, 0.8, w * 0.25, h + 3, -d * 0.18, SNOW); solid(f, w, d); if (!dark && q() < 0.45) smoke(w * 0.25, h + 3.1, -d * 0.18); return { ...f, w, d };
  };

  // ---- buildings with a room inside ----
  const bucket = () => ({ lit: { P: [], N: [], C: [], M: [] }, hot: { P: [], N: [], C: [], M: [] } }), into = (b, fn) => { const o = B; B = b; fn(); B = o; };
  const bake = (o, mat, to) => { if (!o.P.length) return null; const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', o.P], ['normal', o.N], ['color', o.C], ['aM', o.M]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Mesh(g, mat); to.add(m); return m; };
  let paint = null, bulb = null, pane = null;
  // w, d: outside size, h: wall height, holes in the front wall: { x, w, y0, y1, door }
  // o: id of the room, H its height, dh height of the door, barn: planks and earth in place of plaster and boards, tone: colours of the walls
  const keep = (f, X, Z) => { const c = Math.cos(f.ry), n = Math.sin(f.ry); for (const x of X) for (const z of Z) props.push({ x: f.x + c * x + n * z, z: f.z - n * x + c * z, r: 4 }); }; // ground that stays empty
  const bay = (s, f, U) => { // the parking bay: painted corners, a log to stop at, the sign
        const [a0, u] = s.bay, a = a0 * (s.side || 1), z = U - u, L = 3.5, W = 1.4, P = 0xdfe3e2; for (const q of [-1, 1]) { box(0.14, 0.02, 2 * W + 0.14, a + q * L, 0.012, z, P); box(1.4, 0.02, 0.14, a + q * (L - 0.7), 0.012, z + W, P); box(1.4, 0.02, 0.14, a + q * (L - 0.7), 0.012, z - W, P); }
        cyl(0.12, 5.2, a + 0.2, 0.1, z - W - 0.35, WOOD, 0, 0, Math.PI / 2, 0.12, 8); box(5.0, 0.05, 0.15, a + 0.2, 0.215, z - W - 0.35, SNOW); for (let k = 0; k < 11; k++) { const X = a + 0.2 + (k / 10 - 0.5) * 5, Z = z - W - 0.35, c = Math.cos(f.ry), n = Math.sin(f.ry); addCollider(f.x + c * X + n * Z, f.z - n * X + c * Z, 0.14, true); }
        const X = a - L - 0.35, Z = z - W - 0.3; cyl(0.045, 2.5, X, 1.2, Z - 0.075, 0x39424a, 0, 0, 0, 0.045, 8); box(0.62, 0.62, 0.05, X, 2.2, Z, 0xeef1f3); sign('P', 0.54, 0.54, X, 2.2, Z + 0.035, '#1f5fae', '#fff'); box(0.64, 0.05, 0.12, X, 2.53, Z, SNOW);
      };
  const hollow = (s, f, w, d, h, c, holes, o0 = {}) => { const o = o0;
    const { id = s.id, H: tall = 3, dh: doorH = 2.15, barn = false, tone = [0xeadfc8, 0x6f9488, 0x688c80, 0x7a4b2a, 0xd8c4a0, 0xb0825a] } = o;
    paint ||= indoors(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), true); bulb ||= new THREE.MeshBasicMaterial({ vertexColors: true }); pane ||= new THREE.MeshBasicMaterial({ color: 0xa8c4d4, transparent: true, opacity: 0.07, depthWrite: false });
    const TH = 0.2, hw = w / 2 - TH, hd = d / 2 - TH, D0 = holes.find(o => o.door); let top = -9; for (let a = -1; a <= 1; a += 0.25) for (let b = -1; b <= 1; b += 0.25) { const [x, z] = toWorld(f, a * w / 2, b * d / 2); top = Math.max(top, T.surface(x, z) - f.y); }
    const fl = Math.max(0.1, top + 0.06), cl = tall + fl; D0.y0 = fl; D0.y1 = fl + doorH;
    const R = { id, x: f.x, y: f.y, z: f.z, ry: f.ry, m: F.clone(), hw, hd, floor: fl, ceil: cl, door: D0, solid: [], lamps: [], near: new THREE.Group(), far: new THREE.Group(), open: 0 }; group.add(R.near, R.far); R.near.visible = false; ROOMS.push(R);
    const H = [...holes].sort((a, b) => a.x - b.x), wallF = (z, t, y0, y1, col, X = w / 2) => { let x = -X; for (const o of [...H, null]) { const e = o ? o.x - o.w / 2 : X; box(e - x, y1 - y0, t, (x + e) / 2, (y0 + y1) / 2, z, col); if (!o) break; if (o.y0 > y0) box(o.w, Math.min(o.y0, y1) - y0, t, o.x, (y0 + Math.min(o.y0, y1)) / 2, z, col); if (o.y1 < y1) box(o.w, y1 - Math.max(o.y1, y0), t, o.x, (Math.max(o.y1, y0) + y1) / 2, z, col); x = o.x + o.w / 2; } };
    // shell
    wallF(d / 2 - TH / 2, TH, -0.8, h, c); box(w, h + 0.8, TH, 0, h / 2 - 0.4, -d / 2 + TH / 2, c); for (const q of [-1, 1]) box(TH, h + 0.8, d - 2 * TH, q * (w / 2 - TH / 2), h / 2 - 0.4, 0, c); box(w - 0.02, 0.16, d - 0.02, 0, h - 0.1, 0, WOOD);
    for (const o of H) { const y = (o.y0 + o.y1) / 2, hh = o.y1 - o.y0; for (const q of [-1, 1]) box(0.12, hh + 0.12, 0.25, o.x + q * (o.w / 2 + 0.03), y, d / 2 - 0.05, 0xe8e4da); box(o.w + 0.2, 0.12, 0.25, o.x, o.y1 + 0.03, d / 2 - 0.05, 0xe8e4da); if (!o.door) { box(o.w + 0.3, 0.08, 0.32, o.x, o.y0 - 0.02, d / 2 - 0.01, 0xe8e4da); box(0.05, hh, 0.05, o.x, y, d / 2 - 0.08, 0xe8e4da); box(o.w, 0.05, 0.05, o.x, y + hh * 0.12, d / 2 - 0.08, 0xe8e4da); } }
    box(D0.w + 0.7, fl + 0.5, 1.1, D0.x, fl / 2 - 0.25 - 0.01, d / 2 + 0.5, CONC); // doorstep
    // seen from afar the openings are painted
    const far = bucket(); into(far, () => { for (const o of H) o.door ? box(o.w, o.y1 - o.y0, 0.05, o.x, (o.y0 + o.y1) / 2, d / 2 - 0.1, 0x7a4b2a) : box(o.w, o.y1 - o.y0, 0.03, o.x, (o.y0 + o.y1) / 2, d / 2 - 0.12, WARM); }); bake(far.lit, lit, R.far); bake(far.hot, glow, R.far);
    // lining, floor, furniture
    const b = bucket(), S = (x, z, sw, sd, low = false) => R.solid.push({ x, z, w: sw, d: sd, low });
    S(0, -d / 2 + TH / 2, w, TH); S(-w / 2 + TH / 2, 0, TH, d); S(w / 2 - TH / 2, 0, TH, d); { const a = D0.x - D0.w / 2, e = D0.x + D0.w / 2; S((a - w / 2) / 2, d / 2 - TH / 2, a + w / 2, TH); S((e + w / 2) / 2, d / 2 - TH / 2, w / 2 - e, TH); }
    into(b, () => {
      const F0 = F, up = F.clone().multiply(new THREE.Matrix4().makeTranslation(0, fl, 0)), Q = 0.04, CREAM = barn ? 0x6b4a30 : tone[0], things = [];
      wallF(hd - Q / 2, Q, fl, cl, CREAM, hw); box(2 * hw, cl - fl, Q, 0, (cl + fl) / 2, -hd + Q / 2, CREAM); for (const q of [-1, 1]) box(Q, cl - fl, 2 * hd, q * (hw - Q / 2), (cl + fl) / 2, 0, CREAM); box(2 * hw, 0.06, 2 * hd, 0, cl + 0.03, 0, barn ? 0x5e4029 : tone[4]);
      for (const o of H) { const y = (o.y0 + o.y1) / 2, hh = o.y1 - o.y0, z = hd - 0.02, C = 0xf0ebe0; for (const q of [-1, 1]) box(0.11, hh + 0.1, 0.11, o.x + q * (o.w / 2 + 0.045), y, z, C); box(o.w + 0.2, 0.11, 0.11, o.x, o.y1 + 0.045, z, C); if (!o.door) box(o.w + 0.3, 0.05, 0.22, o.x, o.y0 - 0.015, z - 0.03, C); } // frames on the inside
      F = up; const y1 = 0.95, plank = (x, z, ry, n) => put(soft(0.285, y1, 0.03, 0.012), n % 3 ? tone[1] : tone[2], x, y1 / 2, z, 0, ry), RAIL = barn ? 0x4f3420 : tone[3];
      if (barn) { // rough boards up to the roof, posts and heavy beams
        const q = rng(57), C = [0x8a5f3c, 0x7d5535, 0x94683f, 0x74502f, 0x86593a], tint = () => C[Math.floor(q() * 5)], hh = cl - fl, gap = (x, y0) => H.find(o => Math.abs(x - o.x) < o.w / 2 + 0.12);
        for (let x = -hw + 0.2; x < hw; x += 0.4) { box(0.385, hh, 0.03, x, hh / 2, -hd + 0.055, tint()); const o = gap(x), c = tint(); if (!o) box(0.385, hh, 0.03, x, hh / 2, hd - 0.055, c); else { const a = o.y0 - fl, b = o.y1 - fl; if (a > 0.1) box(0.385, a - 0.05, 0.03, x, (a - 0.05) / 2, hd - 0.055, c); box(0.385, hh - b - 0.05, 0.03, x, (hh + b + 0.05) / 2, hd - 0.055, c); } }
        for (let z = -hd + 0.2; z < hd; z += 0.4) for (const s of [-1, 1]) box(0.03, hh, 0.385, s * (hw - 0.055), hh / 2, z, tint());
        for (let x = -hw + 0.1; x <= hw; x += (2 * hw - 0.2) / 5) { put(soft(0.2, 0.26, 2 * hd, 0.03), RAIL, x, hh - 0.13, 0); for (const s of [-1, 1]) { if (!(s > 0 && gap(x))) put(soft(0.16, hh, 0.14, 0.02), RAIL, x, hh / 2, s * (hd - 0.1)); put(soft(0.1, 1.25, 0.1, 0.02), RAIL, x, hh - 0.62, s * (hd - 0.5), -s * 0.78); } } put(soft(2 * hw, 0.16, 0.16, 0.02), RAIL, 0, hh - 0.34, -hd + 0.14);
      } else {
      for (let k = 0, x = -hw + 0.15; x < hw; x += 0.29, k++) { plank(x, -hd + 0.055, 0, k); if (!H.some(o => o.door && Math.abs(x - o.x) < o.w / 2 + 0.2)) plank(x, hd - 0.055, 0, k + 1); } for (let k = 0, z = -hd + 0.15; z < hd; z += 0.29, k++) for (const q of [-1, 1]) plank(q * (hw - 0.055), z, Math.PI / 2, k + q);
      put(soft(2 * hw, 0.07, 0.07, 0.02), RAIL, 0, y1 + 0.03, -hd + 0.06); for (const q of [-1, 1]) put(soft(0.07, 0.07, 2 * hd, 0.02), RAIL, q * (hw - 0.06), y1 + 0.03, 0); { const e = D0.x + D0.w / 2 + 0.1, a = D0.x - D0.w / 2 - 0.1; put(soft(hw - e, 0.07, 0.07, 0.02), RAIL, (hw + e) / 2, y1 + 0.03, hd - 0.06); put(soft(a + hw, 0.07, 0.07, 0.02), RAIL, (a - hw) / 2, y1 + 0.03, hd - 0.06); }
      for (let x = -hw + 1.45; x < hw; x += 2.9) put(soft(0.18, 0.2, 2 * hd, 0.03), RAIL, x, cl - fl - 0.1, 0); // beams
      }
      const K = { put, box, cyl, model: (...a) => furnish(put, ...a), f: fl, ceil: cl - fl, soft: (a, e, g, x, y, z, k, ry = 0, r0 = 0.03) => put(soft(a, e, g, r0), k, x, y, z, 0, ry), at(x, z, ry, fn) { const o = F; F = F.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)); fn(); F = o; }, thing(a, e, x, z, tall = false) { S(x, z, a, e, !tall); things.push([x, z, a / 2, e / 2]); }, lamp(x, y, z, k, fall, fire) { R.lamps.push({ at: [x, y + fl, z], c: k, k: fall, fire }); } };
      FILL[id](K);
      // floorboards in one sheet, darker beside whatever stands on them
      const q = rng(31), o = b.lit, col = new THREE.Color(), STRAW = new THREE.Color(0xb99a5c), V = new THREE.Vector3(), N = new THREE.Vector3(0, 1, 0), st = 0.2, dark = (x, z) => { let k = 1; for (const [a, e, i, j] of things) { const u = Math.max(0, Math.abs(x - a) - i), v = Math.max(0, Math.abs(z - e) - j); k *= 1 - 0.62 * Math.exp(-(u * u + v * v) * 22); } return k; };
      for (let z = -hd; z < hd - 1e-4; z += st) { const t = o0.slab ? 1 : 0.86 + q() * 0.26, shift = o0.slab ? 1e6 : q() * 2.4; for (let x = -hw; x < hw - 1e-4; x += st) { const seam = !o0.slab && Math.abs(((x + shift) % 2.4) - 0) < st ? 0.8 : 1, x2 = Math.min(hw, x + st), z2 = Math.min(hd, z + st), e = o0.slab ? 0 : 0.005; for (const [a, c2] of [[x, z + e], [x, z2 - e], [x2, z + e], [x2, z + e], [x, z2 - e], [x2, z2 - e]]) { V.set(a, 0, c2).applyMatrix4(up); const k = t * dark(a, c2) * (seam < 1 && a === x ? 0.82 : 1); if (barn) { const g = Math.sin(a * 3.1 + Math.sin(c2 * 2.3) * 2) * Math.sin(c2 * 2.7 + 1) * 0.5 + 0.5; col.set(0x7d6548).lerp(STRAW, 0.15 + 0.5 * g).multiplyScalar(dark(a, c2) * (0.9 + 0.1 * t)); } else col.set(tone[5]).multiplyScalar(k); o.P.push(V.x, V.y, V.z); o.N.push(0, 1, 0); o.C.push(col.r, col.g, col.b); o.M.push(a, c2, 1); } } }
      box(2 * hw, 0.05, 2 * hd, 0, -0.03, 0, 0x6a4528); F = F0;
    });
    const m = bake(b.lit, paint, R.near); m.receiveShadow = true; bake(b.hot, bulb, R.near);
    for (const o of H) if (!o.door) { const g = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.y1 - o.y0), pane); g.matrixAutoUpdate = false; g.matrix.multiplyMatrices(F, new THREE.Matrix4().makeTranslation(o.x, (o.y0 + o.y1) / 2, d / 2 - 0.08)); R.near.add(g); }
    { // the door itself, hung on its left side
      const g = new THREE.Group(), lf = bucket(), F0 = F, dw = (D0.w - 0.02) / (barn ? 2 : 1), dh = doorH - 0.02, C1 = 0x9a5a32, C2 = 0x7a4b2a; F = new THREE.Matrix4(); const planks = k => { for (let i = 0; i < 4; i++) box(dw / 4 - 0.012, dh, 0.05, k * (i + 0.5) * dw / 4, dh / 2, 0, i & 1 ? 0x7b2015 : 0x8a2719); for (const y of [0.25, dh / 2, dh - 0.25]) box(dw - 0.04, 0.14, 0.09, k * dw / 2, y, 0, 0xe8e0d0); for (const y of [0.25, dh / 2]) box(0.12, Math.hypot(dh / 2 - 0.25, dw) - 0.1, 0.085, k * dw / 2, y + (dh / 2 - 0.25) / 2, 0, 0xe8e0d0, 0, 0, -k * Math.atan2(dw - 0.1, dh / 2 - 0.25)); box(0.05, 0.26, 0.14, k * (dw - 0.1), 1.05, 0, 0x2f2f33); }; if (barn) into(lf, () => planks(1)); else into(lf, () => { box(dw, 1.0, 0.06, dw / 2, 0.5, 0, C1); box(dw, 0.22, 0.06, dw / 2, dh - 0.11, 0, C1); for (const x of [0.09, dw - 0.09]) box(0.18, dh - 1.2, 0.06, x, 1 + (dh - 1.22) / 2, 0, C1); box(0.04, dh - 1.2, 0.05, dw / 2, 1 + (dh - 1.22) / 2, 0, C1); for (const x of [0.32, dw - 0.32]) box(0.4, 0.66, 0.08, x, 0.5, 0, C2); for (const q of [-1, 1]) box(0.12, 0.04, 0.05, dw - 0.1, 1.02, q * 0.07, 0xd39a3a); }); F = F0;
      const q = bake(lf.lit, paint, g); q.castShadow = q.receiveShadow = true; const p = new THREE.Group(); p.applyMatrix4(F.clone().multiply(new THREE.Matrix4().makeTranslation(D0.x - D0.w / 2 + 0.01, fl + 0.01, hd - 0.02))); p.add(g); R.near.add(p); R.leaf = g;
      if (barn) { const r = bucket(), g2 = new THREE.Group(), p2 = new THREE.Group(), F1 = F; F = new THREE.Matrix4(); into(r, () => planks(-1)); F = F1; const q2 = bake(r.lit, paint, g2); q2.castShadow = q2.receiveShadow = true; p2.applyMatrix4(F.clone().multiply(new THREE.Matrix4().makeTranslation(D0.x + D0.w / 2 - 0.01, fl + 0.01, hd - 0.02))); p2.add(g2); R.near.add(p2); R.leaf2 = g2; }
    }
    solid(f, w, d, 0, 0, true); return R;
  };

  // ---- shops ----
  const front = s => (s.side || 1);
  const S = {
    bazar(s) { // a hall between two lower stores, crates of fruit under the awnings
      const f = frame(s.i, front(s) * 15), C = 0xc98d3f; hollow(s, f, 14, 9, 4.8, C, [{ x: 0, w: 1.6, door: true }, ...[-5.1, -2.7, 2.7, 5.1].map(x => ({ x, w: 1.9, y0: 1.1, y1: 2.5 }))], { H: 3.3, tone: [0xf0dcae, 0xb5622f, 0xa85628, 0x6b3f22, 0xd8bf8f, 0xa9713f] });
      box(14.3, 0.45, 9.3, 0, 4.8, 0, 0xd9d6cf); box(13.7, 0.3, 8.7, 0, 5.04, 0, SNOW); plate('BAZAR', 5.4, 0.8, 0, 4.1, 4.5, '#a32a12'); for (const q of [-1, 1]) { const x = q * 8.5; box(3, 4.6, 7, x, 1.5, -0.8, 0xb77d35); box(3.3, 0.35, 7.3, x, 3.8, -0.8, 0xd9d6cf); box(2.8, 0.26, 6.8, x, 4.0, -0.8, SNOW); win(x, 1.7, 2.7, 1.3, 1.2); solid(f, 3, 7, x, -0.8); }
      for (let k = 0; k < 8; k++) box(1.72, 0.1, 2.2, -6.02 + k * 1.72, 3.2, 5.5, k & 1 ? 0xf1ece0 : 0xb5311a, 0.28);
      const P = [0xd9541e, 0x7da32c, 0xe0b02c, 0xb92f22, 0x5d8f3a, 0xd98a2a]; for (let k = 0; k < 8; k++) crate((k > 3 ? 2 : -6.2) + (k % 4) * 1.35, 5.2 + (k % 2) * 0.35, P[k % 6], 0.85);
      box(0.5, 1.3, 0.5, 6.05, 5.6, -3.45, 0x6a5a50); box(0.6, 0.12, 0.6, 6.05, 6.3, -3.45, SNOW); smoke(6.05, 6.4, -3.45); bay(s, f, 15);
    },
    aptek(s) {
      const f = frame(s.i, front(s) * 13.5); hollow(s, f, 12, 8, 4.2, 0xe6e9e6, [{ x: 1.6, w: 1.3, door: true }, { x: -4, w: 1.9, y0: 1.15, y1: 2.45 }, { x: -1.4, w: 1.9, y0: 1.15, y1: 2.45 }, { x: 4.4, w: 1.5, y0: 1.15, y1: 2.45 }], { H: 2.95, tone: [0xe9ead8, 0x7fa890, 0x759e86, 0x6b4a32, 0xd6d3bc, 0xa9764a] });
      box(12.3, 0.45, 8.3, 0, 4.2, 0, 0xd9d6cf); box(11.7, 0.3, 7.7, 0, 4.44, 0, SNOW); box(12.1, 0.9, 0.2, 0, 3.4, 4.02, 0x1f8a4c); plate('APTEK', 4, 0.74, -1.4, 3.4, 4.12, '#167a40');
      box(0.12, 0.12, 1.3, 5.2, 4.6, 4.6, DARK); for (const [a, b] of [[1.5, 0.5], [0.5, 1.5]]) box(0.3, a, b, 5.2, 4.6, 5.3, [0.15, 3.2, 0.9]); bay(s, f, 13.5);
    },
    baytar(s) {
      const f = frame(s.i, front(s) * 13.5); hollow(s, f, 12, 8, 4.2, 0x4a7391, [{ x: -3.6, w: 1.2, door: true }, { x: 0, w: 1.7, y0: 1.15, y1: 2.4 }, { x: 3.6, w: 1.7, y0: 1.15, y1: 2.4 }]); gable(12, 2.4, 8, 4.2, 0x4a7391); plate('BAYTAR', 4.2, 0.74, 1.8, 3.2, 4, '#17415e'); smoke(-4.95, 6.2, -2.95); box(0.5, 2.6, 0.5, -4.95, 5.2, -2.95, 0x6a5a50); box(0.6, 0.12, 0.6, -4.95, 6.5, -2.95, SNOW);
      for (let k = 0; k < 7; k++) { cyl(0.07, 1.4, 7.2 + k * 1.2, 0.6, 3.6, WOOD, 0, 0, 0, 0.07, 6); } for (const y of [0.5, 1.05]) box(7.4, 0.1, 0.06, 10.8, y, 3.6, WOOD);
      for (const [x, z, y] of [[9, 1.4, 0.55], [10.6, 1.2, 0.55], [9.8, 1.3, 1.6]]) cyl(0.6, 1.4, x, y, z, 0xb9973f, Math.PI / 2, 0, 0, 0.6, 12); solid(f, 4, 2.5, 10, 1.2);
      bay(s, f, 13.5);
    },
    poct(s) {
      const f = frame(s.i, front(s) * 13.5); hollow(s, f, 11, 8, 4.2, 0xd8a62a, [{ x: 1.6, w: 1.3, door: true }, { x: -3.7, w: 1.9, y0: 1.15, y1: 2.45 }, { x: -1.2, w: 1.9, y0: 1.15, y1: 2.45 }, { x: 4.1, w: 1.4, y0: 1.15, y1: 2.45 }], { H: 2.95, tone: [0xf0e4c4, 0x3f5f8c, 0x37557f, 0x5f4128, 0xdccfae, 0xa9764a] });
      box(11.3, 0.45, 8.3, 0, 4.2, 0, 0xd9d6cf); box(10.7, 0.3, 7.7, 0, 4.44, 0, SNOW); box(11.1, 0.9, 0.2, 0, 3.4, 4.02, 0x1c3f8a); plate('POÇT', 3.4, 0.74, -1.2, 3.4, 4.12, '#1c3f8a');
      box(0.55, 0.9, 0.45, 3.1, 0.95, 4.6, 0x1c4fb0); box(0.1, 0.6, 0.1, 3.1, 0.3, 4.6, DARK); box(0.6, 0.1, 0.5, 3.1, 1.44, 4.6, SNOW); cyl(0.05, 7, 4.6, 7, -2, STEEL, 0, 0, 0, 0.03, 6); for (const y of [8.2, 9.2]) box(1.6, 0.05, 0.05, 4.6, y, -2, STEEL); bay(s, f, 13.5);
      for (let k = 0; k < 5; k++) box(0.6 + k * 0.05, 0.5, 0.6, -2.9 - (k % 3) * 0.7, 0.25 + (k > 2 ? 0.5 : 0), 4.45 + (k > 2 ? 0 : 0.05), 0xa9804f, 0, k * 0.2);
    },
    tikinti(s) { // the shop under the gable, a store with a rolling door on each side
      const f = frame(s.i, front(s) * 15.5), C = 0x7c8790; hollow(s, f, 12, 10, 5.0, C, [{ x: -3.4, w: 1.4, door: true }, { x: 0.4, w: 2.2, y0: 1.15, y1: 2.5 }, { x: 3.6, w: 2.2, y0: 1.15, y1: 2.5 }], { H: 3.5, tone: [0xe2d6bc, 0xb07f4e, 0xa57546, 0x5b4630, 0xcbbd9f, 0x9c7a52] }); gable(12, 2, 10, 5, C); plate('TİKİNTİ MATERİALLARI', 8.6, 0.84, 0, 3.75, 5, '#c4510f');
      for (const q of [-1, 1]) { const x = q * 8; box(4, 5, 8, x, 1.5, -0.6, 0x6d7a80); box(4.3, 0.35, 8.3, x, 4.05, -0.6, 0xd9d6cf); box(3.8, 0.28, 7.8, x, 4.28, -0.6, SNOW); box(3.1, 2.9, 0.2, x, 1.45, 3.42, 0x3d464d); for (let k = 0; k < 4; k++) box(3.1, 0.05, 0.26, x, 0.5 + k * 0.68, 3.42, 0x59646c); solid(f, 4, 8, x, -0.6); }
      for (let k = 0; k < 5; k++) box(3.6, 0.16, 1.1, 8.1, 0.12 + k * 0.22, 5, k & 1 ? 0xc99a5c : 0xb5854a); for (let k = 0; k < 8; k++) box(0.85, 0.24, 0.55, -8.6 + (k % 2) * 0.9, 0.14 + Math.floor(k / 2) * 0.25, 4.7, 0xa7a69f);
      box(0.5, 1.9, 0.5, 5.0, 6.0, -4.12, 0x6a5a50); box(0.6, 0.12, 0.6, 5.0, 7.0, -4.12, SNOW); smoke(5.0, 7.1, -4.12); bay(s, f, 15.5);
    },
    qaraj(s) {
      const f = frame(s.i, front(s) * 15); hollow(s, f, 16, 10, 5, 0x6d7a80, [{ x: 3, w: 1.3, door: true }, { x: 5.75, w: 2.1, y0: 1.2, y1: 2.5 }], { H: 3.9, slab: true, tone: [0xd9d2bf, 0x5f7a80, 0x587277, 0x4a5a5e, 0xc9c2ae, 0x8f8c84] });
      box(16.3, 0.45, 10.3, 0, 5, 0, 0xd9d6cf); box(15.7, 0.3, 9.7, 0, 5.24, 0, SNOW); box(16.1, 0.86, 0.2, 0, 4.2, 5, 0xe2571c); plate('QARAJ', 4.2, 0.74, -3.2, 4.2, 5.1, '#e2571c', '#1c0a02');
      for (const x of [-5.4, -1]) { box(3.9, 3.4, 0.16, x, 1.7, 5, 0xdedbd2); for (let k = 0; k < 4; k++) box(3.9, 0.05, 0.22, x, 0.7 + k * 0.75, 5, 0xa5a29a); box(3.2, 0.4, 0.2, x, 2.7, 5, WARM); }
      box(0.5, 1.5, 0.5, 6.9, 5.9, -3.9, 0x6a5a50); box(0.6, 0.12, 0.6, 6.9, 6.7, -3.9, SNOW); smoke(6.9, 6.8, -3.9);
      for (let k = 0; k < 4; k++) cyl(0.42, 0.26, 7.3, 0.14 + k * 0.27, 5.8, 0x17181a, 0, 0, 0, 0.42, 16); cyl(0.3, 0.9, 4.45, 0.45, 5.6, 0x2f6d9c, 0, 0, 0, 0.3, 12); bay(s, f, 15);
    },
    fuel(s) {
      const f = frame(s.i, front(s) * 7); // local origin is the bay itself
      box(11, 0.55, 6.4, 0, 5, -1.6, 0xf0ede4); box(11.1, 0.3, 6.5, 0, 5, -1.6, 0x1b9e58); box(10.6, 0.25, 6, 0, 5.36, -1.6, SNOW); for (const x of [-3.6, 0, 3.6]) box(1.6, 0.08, 0.7, x, 4.7, -0.6, [2.6, 2.7, 2.9]);
      for (const x of [-4, 4]) { cyl(0.17, 5, x, 2.4, -3.6, 0xdedbd2); } box(9.6, 0.24, 1.3, 0, 0.06, -3.6, CONC);
      for (const x of [-1.9, 1.9]) { box(0.9, 1.7, 0.55, x, 0.95, -3.6, 0x1b9e58); box(0.6, 0.35, 0.6, x, 1.45, -3.6, [0.9, 1.5, 1.1]); box(0.95, 0.12, 0.6, x, 1.84, -3.6, SNOW); cyl(0.03, 1.1, x + 0.5, 1.05, -3.3, 0x111111, 0, 0, 0.2, 0.03, 6); } solid(f, 9.6, 1.3, 0, -3.6);
      box(1.5, 5.2, 0.3, 8.2, 2.6, -1.5, 0x1b7a46); sign('YDM', 1.36, 1.1, 8.2, 4.4, -1.33, '#167a40', '#fff', false); sign('2,00 ₼', 1.36, 0.8, 8.2, 3.2, -1.33, '#101a14', '#9dffbe'); solid(f, 1.5, 0.8, 8.2, -1.5);
      const g = frame(s.i, front(s) * 19), C = { ydm1: 0x2f7a52, ydm2: 0x7c2a42, ydm3: 0x2f6a66 }[s.id] || 0x1b9e58, tone = { ydm1: [0xe6e0d0, 0x8a9a86, 0x80907c, 0x5a4a38, 0xd6ccb4, 0x9a8468], ydm2: [0xf0e2cc, 0xa8606c, 0x9c5662, 0x6a3a2a, 0xdcc8a8, 0xb0805a], ydm3: [0xe8e6d8, 0x6fa09a, 0x65958f, 0x7a4b2a, 0xd4d0bc, 0xb48a5e] }[s.id];
      hollow(s, g, 9, 6, 3.6, 0xe6e2d6, [{ x: 2.4, w: 1.2, door: true }, { x: -2.5, w: 2.0, y0: 1.15, y1: 2.45 }, { x: 0.1, w: 2.0, y0: 1.15, y1: 2.45 }], { H: 2.9, tone }); box(9.3, 0.4, 6.3, 0, 3.6, 0, C); box(8.8, 0.25, 5.8, 0, 3.85, 0, SNOW); box(9.1, 0.3, 0.1, 0, 3.05, 3.02, C);
    },
    bench(s) { const [u, x, z] = BENCH[s.id], f = frame(s.i, u * front(s)), [X, Z] = toWorld(f, x, z), y = T.surface(X, Z) - f.y; for (const q of [-0.19, 0, 0.19]) box(1.05, 0.05, 0.17, x, y + 0.395, z + q, WOOD); for (const a of [-0.42, 0.42]) { box(0.08, 0.6, 0.5, x + a, y + 0.07, z, WOOD); } addCollider(X, Z, 0.42); },
    table(s) { const x = s.drop[0], z = s.drop[1], f = frame(s.i, DROPS[s.id] * front(s)); box(1.15, 0.07, 0.62, 0, 0.78, 0, WOOD); for (const a of [-0.48, 0.48]) for (const b of [-0.22, 0.22]) box(0.08, 0.80, 0.08, a, 0.37, b, WOOD); box(1.0, 0.05, 0.06, 0, 0.3, 0, WOOD); for (const a of [-0.52, 0.52]) box(0.07, 1.25, 0.07, a, 1.4, -0.26, WOOD); box(1.35, 0.07, 0.85, 0, 2.05, -0.02, WOOD, 0.16); box(1.37, 0.09, 0.87, 0, 2.12, -0.02, SNOW, 0.16); put(new THREE.SphereGeometry(0.07, 8, 6), [3.2, 1.9, 0.8], 0.42, 1.86, 0.1); addCollider(f.x, f.z, 0.55); s.table = [f.x, f.y + 0.815, f.z, f.ry]; },
    kend(s) {
      { // where Gülnisə stands: a bench with the samovar and glasses, her knitting basket, peppers drying on a string
        const f = frame(s.i, 15), y = (x, z) => T.surface(...toWorld(f, x, z)) - f.y, st = (x, z, r) => addCollider(...toWorld(f, x, z), r); const a = y(3.1, 6.1); box(1.3, 0.07, 0.5, 3.1, a + 0.52, 6.1, 0x8a5f38); for (const q of [-0.5, 0.5]) box(0.08, 0.6, 0.4, 3.1 + q, a + 0.22, 6.1, WOOD); st(3.1, 6.1, 0.55);
        cyl(0.13, 0.06, 2.85, a + 0.58, 6.1, 0xa8782c, 0, 0, 0, 0.15, 12); cyl(0.15, 0.3, 2.85, a + 0.76, 6.1, 0xd9a441, 0, 0, 0, 0.11, 12); cyl(0.07, 0.1, 2.85, a + 0.96, 6.1, 0xa8782c, 0, 0, 0, 0.11, 12); put(new THREE.SphereGeometry(0.085, 10, 7), 0xe8e4da, 2.85, a + 1.07, 6.1); box(0.03, 0.03, 0.14, 2.85, a + 0.68, 6.28, 0xa8782c); smoke(2.85, a + 1.2, 6.1, 0.28);
        for (const q of [3.15, 3.28]) cyl(0.035, 0.09, q, a + 0.6, 6.2, 0xb5582a, 0, 0, 0, 0.028, 8); cyl(0.16, 0.16, 3.52, a + 0.63, 6.08, 0xb98a4a, 0, 0, 0, 0.12, 10); for (const [q, c] of [[-0.06, 0xb5432e], [0.06, 0xe8e0cc]]) put(new THREE.SphereGeometry(0.075, 9, 7), c, 3.52 + q, a + 0.73, 6.08);
        const b = y(-2.2, 6.2); for (const q of [-0.7, 0.7]) { box(0.08, 1.9, 0.08, -2.2 + q, b + 0.85, 6.2, WOOD); st(-2.2 + q, 6.2, 0.15); } box(1.5, 0.05, 0.05, -2.2, b + 1.74, 6.2, WOOD); for (let i = 0; i < 9; i++) put(new THREE.ConeGeometry(0.04, 0.24 + (i % 3) * 0.05, 5), i % 4 === 3 ? 0xd8862a : 0xb52a20, -2.72 + i * 0.13, b + 1.58, 6.2, Math.PI);
      }
      for (let k = 0; k < 14; k++) { const o = -42 + Math.floor(k / 2) * 15; house(T.adv(s.i, o + (k & 1) * 6), (k & 1 ? 1 : -1) * (17 + (k * 7 % 5)), 40 + k, k === 6); } const f = frame(s.i, 15.5); cyl(1, 0.9, 0, 0.45, 0, 0x8b8a86); cyl(0.8, 0.1, 0, 0.9, 0, 0x9fc3d8); for (const x of [-0.9, 0.9]) cyl(0.07, 2.4, x, 1.2, 0, WOOD, 0, 0, 0, 0.07, 6); box(2.6, 0.12, 1.6, 0, 2.5, 0, SNOW, 0.25); solid(f, 2, 2); },
    ferma(s) {
      const HAY = 0xc9a44e, HAY2 = 0xb98f3e, f = frame(s.i, 19), F0 = F, gx = (x, z) => T.surface(...toWorld(f, x, z)) - f.y, yard = (x, z, turn = 0) => stand(...toWorld(f, x, z), f.ry + turn), stop = (g, x, z, r) => addCollider(...toWorld(g, x, z), r);
      const bale = (x, y, z, ry = 0) => { box(1.1, 0.48, 0.54, x, y + 0.25, z, (Math.round(x * 7 + y * 5 + z * 3) & 1) ? HAY : HAY2, 0, ry); for (const q of [-0.28, 0.28]) box(0.03, 0.5, 0.56, x + Math.cos(ry) * q, y + 0.25, z - Math.sin(ry) * q, 0x7a5a2c, 0, ry); };
      // the cowshed: 14 cows, a bull, a wide door on the left
      hollow(s, f, 16, 10, 5.3, 0x9a2f1f, [{ x: -5.5, w: 2.2, door: true }, ...[-1.2, 1.9, 5].map(x => ({ x, w: 1.6, y0: 2.15, y1: 3.05 }))], { id: 'tovle', H: 4.1, dh: 2.7, barn: true });
      gable(16, 3.6, 10, 5.3, 0x9a2f1f); plate('AĞBULAQ FERMASI', 5.2, 0.62, 1.9, 4.25, 5, '#5e3f28', '#f1e6d0'); for (const q of [-1, 1]) { box(0.2, 5.3, 0.2, q * 7.95, 2.6, 5, 0xf1ece0); for (const z of [-2.4, 1.2]) win(q * 8, 2.6, z, 1.3, 0.9, true, q); } box(3.4, 0.14, 1.1, -5.5, 3.55, 5.5, SNOW, 0.22); for (const q of [-1.5, 1.5]) box(0.09, 0.9, 0.09, -5.5 + q, 3.2, 5.4, WOOD, 0.75); box(0.2, 0.3, 0.2, -4.0, 2.75, 5.16, [4.2, 2.3, 0.8]);
      for (const [x, z] of [[-3.7, 5.55], [-3.25, 5.7]]) { cyl(0.2, 0.5, x, 0.27, z, 0xb7bcc0, 0, 0, 0, 0.2, 12); cyl(0.12, 0.16, x, 0.6, z, 0xb7bcc0, 0, 0, 0, 0.17, 12); cyl(0.13, 0.05, x, 0.7, z, 0x8b9195, 0, 0, 0, 0.13, 12); } stop(f, -3.5, 5.6, 0.45); // milk cans
      cyl(2.2, 9.5, 11, 4.5, -3, 0xb7bcc0, 0, 0, 0, 2.2, 18); put(new THREE.SphereGeometry(2.25, 18, 8, 0, 6.29, 0, 1.57), SNOW, 11, 9.2, -3); solid(f, 4.4, 4.4, 11, -3);
      { // where Həsən lives
        const g = yard(-19, 0.5, 0.2); hollow(s, g, 8.6, 6.6, 3.5, 0xb98a4a, [{ x: -2.7, w: 1.1, door: true }, { x: 0.3, w: 1.35, y0: 1.2, y1: 2.35 }, { x: 2.75, w: 1.2, y0: 1.2, y1: 2.35 }], { id: 'hesen', H: 2.7, tone: [0xe7d3a8, 0x8f9a66, 0x868f5e, 0x6b4126, 0xcfae7c, 0xa8744a] });
        gable(8.6, 2.4, 6.6, 3.5, 0xb98a4a, 0.6); box(0.62, 2.9, 0.62, -3.3, 4.9, -2.1, 0x6a5a50); box(0.74, 0.12, 0.74, -3.3, 6.38, -2.1, SNOW); smoke(-3.3, 6.5, -2.1, 1.1); box(2.4, 0.1, 1.5, -2.7, 2.85, 3.95, WOOD, 0.2); box(2.4, 0.1, 1.5, -2.7, 2.96, 3.95, SNOW, 0.2); for (const q of [-1.1, 1.1]) box(0.11, 2.9, 0.11, -2.7 + q, 1.2, 4.55, WOOD); box(0.16, 0.24, 0.16, -1.85, 2.2, 3.4, [4.2, 2.3, 0.8]); win(4.3, 1.75, -0.6, 1.1, 1.1, true, 1);
        for (let l = 0; l < 5; l++) for (let k = 0; k < 10; k++) cyl(0.12, 0.6, 4.75, 0.14 + l * 0.22, -2.6 + k * 0.25 + (l & 1) * 0.12, (l + k) & 1 ? 0x6b4a2e : 0x7d5a39, 0, 0, Math.PI / 2, 0.12, 7); box(1.0, 0.08, 3, 4.8, 1.45, -1.4, SNOW, 0, 0, -0.15); for (const z of [-2.4, -1.4, -0.5]) stop(g, 4.8, z, 0.5);
        box(1.5, 0.07, 0.4, 1.5, 0.45, 3.65, WOOD); for (const q of [-0.6, 0.6]) box(0.08, 0.45, 0.34, 1.5 + q, 0.2, 3.65, WOOD); box(1.5, 0.05, 0.4, 1.5, 0.5, 3.65, SNOW); for (const q of [-0.5, 0, 0.5]) stop(g, 1.5 + q, 3.65, 0.24); // bench under the window
      }
      { // the hay barn: open to the yard
        dry = 0.25;
        const g = yard(19.6, 0.2, -0.12), w = 9.6, d = 6.4; for (const x of [-4.7, 0, 4.7]) for (const [z, h] of [[3.1, 4.4], [-3.1, 3.5]]) if (x || z < 0) box(0.22, h + 1, 0.22, x, h / 2 - 0.5, z, WOOD);
        for (let k = 0; k < 24; k++) box(0.37, 4.2, 0.07, -4.6 + k * 0.4, 1.5, -3.15, k % 3 ? 0x7b5138 : 0x6b4432); for (const q of [-1, 1]) for (let k = 0; k < 16; k++) box(0.07, 3.2 + k * 0.05, 0.37, q * 4.75, 1.0 + k * 0.025, -2.95 + k * 0.4, k % 3 ? 0x7b5138 : 0x6b4432);
        box(w + 1, 0.14, d + 1.5, 0, 4.02, 0.1, WOOD, -0.14); box(w + 1.05, 0.2, d + 1.55, 0, 4.18, 0.1, SNOW, -0.14); for (const x of [-4.7, 0, 4.7]) box(0.16, 0.18, d + 1, x, 3.9, 0.1, WOOD, -0.14); box(w, 0.2, 0.18, 0, 4.2, 3.1, WOOD); const low = (x, z) => T.surface(...toWorld(g, x, z)) - g.y; for (let a = 0; a < 12; a++) for (let b = 0; b < 9; b++) { const X = (a - 5.5) * 0.79, Z = (b - 4) * 0.69, y = Math.max(low(X - 0.39, Z - 0.34), low(X + 0.39, Z - 0.34), low(X - 0.39, Z + 0.34), low(X + 0.39, Z + 0.34), low(X, Z)); box(0.8, 0.5, 0.7, X, y - 0.22, Z, 0x8d7440); } // the floor under the hay
        for (const [n, z, y0] of [[8, -2.75, 0], [8, -2.18, 0], [6, -1.6, 0]]) for (let l = 0; l < n - 3 - (z > -1.7 ? 1 : 0); l++) for (let k = 0; k < 8 - (l > 2 ? l - 2 : 0) - (z > -1.7 ? 2 : 0); k++) bale(-4.05 + k * 1.13 + (l & 1) * 0.12, 0.06 + l * 0.5, z, (k * 7 + l * 3) % 5 * 0.015 - 0.03);
        bale(3.4, 0.06, 0.2, 0.5); bale(3.5, 0.06, 0.95, 0.35); bale(3.4, 0.56, 0.6, 0.6); bale(2.2, 0.06, 1.6, -0.7);
        put(new THREE.IcosahedronGeometry(1, 2), HAY, -2.9, 0.05, 0.9, 0, 0.4, 0, 1.55, 1.0, 1.25); put(new THREE.IcosahedronGeometry(0.7, 2), HAY2, -1.7, 0.02, 1.5, 0, 0, 0, 1.3, 0.6, 1.1); const q = rng(9); for (let k = 0; k < 70; k++) { const x = -4.3 + q() * 8.6, z = -0.8 + q() * 4.6; box(0.34, 0.012, 0.03, x, low(x, z) + 0.05, z, q() < 0.5 ? HAY : HAY2, 0, q() * 3.1); }
        { const x = -0.2, z = 0.1; for (const e of [-0.22, 0.22]) box(0.07, 3.0, 0.07, 1.5 + e, 1.42, -1.0, WOOD, -0.22); for (let k = 0; k < 8; k++) box(0.44, 0.05, 0.05, 1.5, 0.35 + k * 0.33, -0.77 - k * 0.074, WOOD); box(0.04, 1.6, 0.04, x - 0.75, 0.95, z + 0.55, 0x9a6a3c, -0.25, 0, 0.12); for (const e of [-0.1, 0, 0.1]) box(0.018, 0.34, 0.018, x - 0.64 + e, 0.14, z + 0.76, STEEL, -0.25); } // ladder, fork in the heap
        dry = 0; FOOT.push({ x: g.x, z: g.z, w, d, ry: g.ry, hollow: true }); props.push({ x: g.x, z: g.z, r: 9 }); for (let x = -4.5; x <= 4.5; x += 0.6) { stop(g, x, -2.3, 0.75); if (x < 2) stop(g, x, -1.75, 0.45); } for (const e of [-1, 1]) for (let z = -3; z <= 3.2; z += 0.45) stop(g, e * 4.75, z, 0.24); stop(g, -2.9, 0.9, 1.1); stop(g, 3.45, 0.5, 0.75); stop(g, 2.2, 1.6, 0.5);
      }
      { // the old tractor
        const g = yard(10.4, 6.4, 0.35), C = 0x3f6a86, D = 0x2a2522; box(0.72, 0.62, 1.7, 0, 1.0, 0.85, C); box(0.76, 0.1, 1.74, 0, 1.35, 0.85, SNOW); box(0.6, 0.5, 0.06, 0, 0.98, 1.72, D); for (const q of [-0.24, 0.24]) cyl(0.09, 0.06, q, 1.12, 1.76, 0xe8e4da, Math.PI / 2, 0, 0, 0.09, 10); box(0.6, 0.4, 2.6, 0, 0.68, 0.2, D); cyl(0.045, 0.9, 0.2, 1.75, 1.1, D, 0, 0, 0, 0.045, 8);
        for (const q of [-1, 1]) { cyl(0.72, 0.36, q * 0.78, 0.72, -0.75, 0x1c1c1e, 0, 0, Math.PI / 2, 0.72, 18); cyl(0.38, 0.38, q * 0.78, 0.72, -0.75, 0xc79a45, 0, 0, Math.PI / 2, 0.38, 12); cyl(0.4, 0.22, q * 0.62, 0.4, 1.35, 0x1c1c1e, 0, 0, Math.PI / 2, 0.4, 14); cyl(0.2, 0.24, q * 0.62, 0.4, 1.35, 0xc79a45, 0, 0, Math.PI / 2, 0.2, 10); box(0.42, 0.07, 1.1, q * 0.78, 1.5, -0.75, C, 0.05); box(0.44, 0.07, 1.12, q * 0.78, 1.57, -0.75, SNOW, 0.05); }
        box(0.5, 0.1, 0.45, 0, 1.12, -0.6, D); box(0.5, 0.5, 0.08, 0, 1.4, -0.85, D, -0.12); cyl(0.03, 0.6, 0, 1.5, 0.05, D, -0.5, 0, 0, 0.03, 6); put(new THREE.TorusGeometry(0.2, 0.022, 6, 14), D, 0, 1.78, -0.1, -Math.PI / 2 - 0.5); solid(g, 1.9, 3.2, 0, 0.2);
      }
      { // water trough and pump, hen house, a sledge with hay
        let g = yard(-11.6, 6.4, 0.1); box(2.2, 0.5, 0.75, 0, 0.27, 0, WOOD); box(2.0, 0.06, 0.56, 0, 0.5, 0, 0x9fc3d8); cyl(0.09, 1.2, 0, 0.6, -0.62, 0x3f5a3a, 0, 0, 0, 0.09, 10); box(0.1, 0.1, 0.42, 0, 1.02, -0.42, 0x3f5a3a); box(0.05, 0.05, 0.7, 0, 1.3, -0.85, 0x3f5a3a, 0.45); put(new THREE.SphereGeometry(0.12, 10, 6), SNOW, 0, 1.24, -0.62); solid(g, 2.2, 1.0, 0, -0.1);
        g = yard(-11.2, -1.4, 0.35); box(2.2, 1.3, 1.6, 0, 1.15, 0, 0x4f6f86); for (const a of [-0.9, 0.9]) for (const b of [-0.6, 0.6]) box(0.12, 0.8, 0.12, a, 0.25, b, WOOD); for (const q of [-1, 1]) box(2.5, 0.12, 1.15, 0, 2.05, q * 0.48, SNOW, q * 0.55); box(0.5, 0.6, 0.06, -0.55, 1.0, 0.82, DARK); box(0.7, 0.5, 0.06, 0.5, 1.25, 0.82, WARM); box(0.42, 0.05, 1.3, -0.55, 0.38, 1.35, WOOD, 0.5); solid(g, 2.2, 1.6);
        for (const [x, z, a, c] of [[-1.3, 1.9, 0.8, 0xf1ece0], [0.2, 2.3, -1.2, 0x9a5a32], [0.9, 1.6, 2.4, 0xc98242]]) { const f1 = F; F = F.clone().multiply(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0.0, z)); put(new THREE.IcosahedronGeometry(0.17, 1), c, 0, 0.3, 0, -0.25, 0, 0, 0.85, 0.9, 1.25); put(new THREE.ConeGeometry(0.11, 0.26, 6), c, 0, 0.44, -0.2, -0.7); cyl(0.07, 0.2, 0, 0.45, 0.14, c, 0.25, 0, 0, 0.055, 8); put(new THREE.IcosahedronGeometry(0.075, 1), c, 0, 0.57, 0.17); put(new THREE.ConeGeometry(0.025, 0.07, 5), 0xe0a030, 0, 0.56, 0.26, Math.PI / 2); box(0.02, 0.07, 0.09, 0, 0.65, 0.16, 0xc03020); for (const q of [-0.05, 0.05]) cyl(0.012, 0.18, q, 0.09, 0, 0xe0a030, 0, 0, 0, 0.012, 5); F = f1; } // hens
        g = yard(14.6, 7.6, -0.5); for (const q of [-0.42, 0.42]) { box(0.08, 0.1, 2.3, q, 0.1, 0, WOOD); box(0.08, 0.1, 0.5, q, 0.24, 1.28, WOOD, -0.7); for (const z of [-0.7, 0.6]) box(0.07, 0.3, 0.07, q, 0.28, z, WOOD); } box(1.1, 0.06, 2.0, 0, 0.44, -0.05, WOOD); bale(0, 0.46, -0.5); bale(0, 0.46, 0.15); bale(0.02, 0.95, -0.2, 0.1); solid(g, 1.1, 2.3);
      }
      { // the paddock over the road, empty until spring
        const g = frame(T.adv(s.i, 2), -15); for (let k = 0; k < 9; k++) cyl(0.08, 1.5, -8 + k * 2, 0.65, 3, WOOD, 0, 0, 0, 0.08, 6); for (const y of [0.6, 1.15]) box(16.4, 0.12, 0.07, 0, y, 3, WOOD); for (const [x, z, y] of [[-3, -1, 0.7], [-1.2, -1, 0.7], [-2.1, -1, 2], [4, 0, 0.7]]) cyl(0.75, 1.5, x, y, z, 0xb9973f, Math.PI / 2, 0, 0, 0.75, 12); solid(g, 5, 3, -2, -1); solid(g, 16, 0.6, 0, 3);
      }
    },
    meteo(s) {
      let f = frame(s.i, 17); hollow(s, f, 11, 7, 3.6, 0xd5d8d6, [{ x: 0, w: 1.3, door: true }, { x: -3.3, w: 1.9, y0: 1.2, y1: 2.35 }, { x: 3.3, w: 1.9, y0: 1.2, y1: 2.35 }], { H: 2.9, tone: [0xe4e2d4, 0x4f7f9c, 0x487791, 0x6b4a32, 0xcfc6b0, 0xa8794e] }); box(11.3, 0.45, 7.3, 0, 3.65, 0, 0xd9d6cf); box(10.7, 0.3, 6.7, 0, 3.89, 0, SNOW); box(11.1, 0.6, 0.12, 0, 3.05, 3.55, 0x2a5f8f); plate('METEOSTANSİYA', 4.6, 0.46, 0, 3.05, 3.6, '#2a5f8f'); cyl(0.11, 1.3, -4.75, 4.5, -2.8, 0x3a3a40, 0, 0, 0, 0.11, 9); cyl(0.17, 0.1, -4.75, 5.2, -2.8, 0x3a3a40, 0, 0, 0, 0.17, 9); smoke(-4.75, 5.4, -2.8, 0.7);
      { const R = ROOMS.find(r => r.id === 'meteo'), [x, z] = toWorld(f, -1.75, 0.55); s.table = [x, f.y + R.floor + 0.765, z, f.ry + 0.3]; } // the parcel comes inside, to her round table
      cyl(1.7, 5.4, 10.5, 2.4, -1, 0xc9ccc9, 0, 0, 0, 1.5, 14); put(new THREE.SphereGeometry(2.7, 20, 14), 0xf2f4f5, 10.5, 7, -1); solid(f, 4, 4, 10.5, -1);
      f = frame(T.adv(s.i, 3), -16); for (let k = 0; k < 3; k++) { const a = k * 2.094; cyl(0.09, 19, Math.cos(a) * 0.55, 9, Math.sin(a) * 0.55, k & 1 ? 0xb5311a : 0xe8e4da, 0, 0, 0, 0.05, 6); } for (let y = 1; y < 18; y += 1.7) box(0.95, 0.07, 0.95, 0, y, 0, y > 9 ? 0xb5311a : 0xe8e4da, 0, y); put(new THREE.SphereGeometry(0.28, 10, 8), [5, 0.25, 0.1], 0, 18.7, 0); solid(f, 1.6, 1.6);
      for (const x of [-5, -7]) { cyl(0.05, 2, x, 1, 1, 0xe8e4da, 0, 0, 0, 0.05, 6); box(0.8, 0.8, 0.8, x, 2.1, 1, 0xf2f4f5); }
    },
    // a fire in an iron drum: warm light beside somebody who works outside
    drum(x, z, y = 0) { y -= 0.14; cyl(0.3, 0.82, x, y + 0.41, z, 0x5a3b2a, 0, 0, 0, 0.3, 12); for (const h of [0.2, 0.6]) cyl(0.315, 0.035, x, y + h, z, 0x3c2a20, 0, 0, 0, 0.315, 12); for (let i = 0; i < 5; i++) box(0.05, 0.09, 0.02, x + Math.sin(i * 1.257) * 0.3, y + 0.32, z + Math.cos(i * 1.257) * 0.3, [6, 2.0, 0.35], 0, i * 1.257); cyl(0.25, 0.03, x, y + 0.79, z, [5, 1.5, 0.25], 0, 0, 0, 0.25, 10); for (let i = 0; i < 4; i++) put(new THREE.ConeGeometry(0.1, 0.34 + (i % 3) * 0.1, 5), [7, 2.4, 0.4], x + Math.cos(i * 1.6) * 0.1, y + 0.95, z + Math.sin(i * 1.6) * 0.1); smoke(x, y + 1.2, z, 0.5); },
    herbi(s) { // the post at the end of the mountain road: headquarters, two round hangars, a watchtower, a barrier that stands open
      const G1 = 0x6a7360, G2 = 0x59614f; let f = frame(s.i, 17); hollow(s, f, 11, 7, 3.6, G1, [{ x: 0, w: 1.3, door: true }, { x: -3.3, w: 1.9, y0: 1.2, y1: 2.35 }, { x: 3.3, w: 1.9, y0: 1.2, y1: 2.35 }], { H: 2.9, tone: [0xdedccb, 0x66705a, 0x5e6852, 0x4a4032, 0xcac4ae, 0x9c744c] }); box(11.3, 0.45, 7.3, 0, 3.65, 0, 0xd9d6cf); box(10.7, 0.3, 6.7, 0, 3.89, 0, SNOW); plate('HƏRBİ HİSSƏ', 3.6, 0.46, 0, 3.05, 3.55, '#3f4838', '#f1ece0'); cyl(0.11, 1.3, -4.7, 4.5, 2.4, 0x3a3a40, 0, 0, 0, 0.11, 9); smoke(-4.7, 5.3, 2.4, 0.7);
      { const R = ROOMS.find(r => r.id === 'herbi'), [x, z] = toWorld(f, 1.7, 0.06); s.table = [x, f.y + R.floor + 0.77, z, f.ry]; }
      cyl(0.07, 11, 3.9, 7.4, -2.6, STEEL, 0, 0, 0, 0.04, 7); for (const y of [9, 10.3, 11.6]) box(1.5 - (y - 9) * 0.35, 0.05, 0.05, 3.9, y, -2.6, STEEL); put(new THREE.SphereGeometry(0.1, 8, 6), [5, 0.25, 0.1], 3.9, 13, -2.6);
      for (const o of [-9, -16]) { f = frame(T.adv(s.i, o), 21); cyl(3.7, 10, 0, -0.3, 0, G2, Math.PI / 2, 0, 0, 3.7, 20); cyl(3.62, 9.3, 0, -0.08, 0, SNOW, Math.PI / 2, 0, 0, 3.62, 20); for (const z of [-4.9, -1.7, 1.7, 4.9]) cyl(3.8, 0.22, 0, -0.26, z, G1, Math.PI / 2, 0, 0, 3.8, 20); box(3.6, 2.7, 0.12, 0, 1.3, 5.0, 0x3c4336); box(0.08, 2.7, 0.16, 0, 1.3, 5.02, DARK); for (const q of [-0.9, 0.9]) box(1.3, 0.1, 0.16, q, 1.9, 5.02, G1); sign(o === -9 ? '1' : '2', 0.7, 0.5, 2.55, 1.6, 5.06, '#3c4336', '#f1ece0'); solid(f, 7.4, 10); }
      { f = frame(T.adv(s.i, -12), 12); const C = 0x5d6650, K = 0x23262a; box(2.3, 0.35, 5.6, 0, 1.0, 0, K); box(2.3, 1.5, 1.7, 0, 1.9, 1.95, C); box(2.05, 0.65, 0.1, 0, 2.2, 2.82, 0x1b2632); for (const q of [-1, 1]) { box(0.1, 0.6, 1.0, q * 1.13, 2.2, 1.95, 0x1b2632); put(new THREE.SphereGeometry(0.14, 9, 7), 0xe9e4d2, q * 0.8, 1.35, 2.85); for (const z of [1.9, -0.9, -2.1]) cyl(0.56, 0.4, q * 1.0, 0.54, z, K, 0, 0, Math.PI / 2, 0.56, 14); } box(2.4, 0.5, 3.5, 0, 1.45, -1.0, C); box(2.36, 1.35, 3.4, 0, 2.3, -1.0, 0x7b7a5c); for (const z of [-2.5, -1.5, -0.5, 0.5]) box(2.42, 1.4, 0.08, 0, 2.32, z, 0x6a694e); box(2.3, 0.14, 3.3, 0, 3.03, -1.0, SNOW); box(2.1, 0.12, 1.5, 0, 2.7, 1.95, SNOW); solid(f, 2.5, 6); }
      f = frame(T.adv(s.i, 1), -16); for (const a of [-1.3, 1.3]) for (const b of [-1.3, 1.3]) box(0.22, 7.4, 0.22, a, 3.1, b, WOOD); for (const y of [1.6, 4]) { for (const q of [-1.3, 1.3]) { box(3.3, 0.12, 0.1, 0, y, q, WOOD, 0, 0, 0.55); box(0.1, 0.12, 3.3, q, y, 0, WOOD, 0.55); } } box(3.5, 0.18, 3.5, 0, 6.4, 0, WOOD); for (const q of [-1.65, 1.65]) { box(3.5, 0.9, 0.1, 0, 6.95, q, G1); box(0.1, 0.9, 3.5, q, 6.95, 0, G1); } for (const a of [-1.55, 1.55]) for (const b of [-1.55, 1.55]) box(0.14, 2.2, 0.14, a, 7.5, b, WOOD); put(new THREE.ConeGeometry(2.9, 1.1, 4), 0x3d464d, 0, 9.1, 0, 0, Math.PI / 4); put(new THREE.ConeGeometry(2.5, 0.95, 4), SNOW, 0, 9.3, 0, 0, Math.PI / 4); cyl(0.3, 0.35, 1.2, 7.7, 1.5, [4.5, 3.6, 2.2], Math.PI / 2, 0, 0, 0.3, 12); for (let y = 0.4; y < 6.4; y += 0.5) box(0.6, 0.07, 0.07, 0, y, 1.5, WOOD); solid(f, 3, 3);
      f = frame(T.adv(s.i, -24), 8.6); box(0.4, 1.3, 0.4, 0, 0.5, 0, 0xe8e4da); for (let k = 0; k < 8; k++) box(0.14, 0.9, 0.14, 0, 1.4 + k * 0.89, 0.25 + k * 0.1, k & 1 ? 0xf1ece0 : 0xb5311a, 0.11); box(0.5, 0.5, 0.4, 0, 0.9, -0.5, DARK); solid(f, 0.6, 1); f = frame(T.adv(s.i, -24), -10.5); box(2.2, 3.2, 2.2, 0, 1, 0, G1); box(2.5, 0.25, 2.5, 0, 2.7, 0, 0xd9d6cf); box(2.3, 0.2, 2.3, 0, 2.88, 0, SNOW); win(0, 1.55, 1.1, 1.2, 0.9); win(1.1, 1.55, 0, 1.0, 0.9, true, 1); win(-1.1, 1.55, 0, 1.0, 0.9, true, 1); solid(f, 2.3, 2.3);
      for (let o = -22; o <= 6; o += 2) { f = frame(T.adv(s.i, o), 30); cyl(0.06, 2.6, 0, 0.9, 0, WOOD, 0, 0, 0, 0.06, 6); for (const y of [0.7, 1.3, 1.9]) box(4.1, 0.025, 0.025, 2, y, 0, 0x4a5055); }
    },
    karxana(s) {
      { // where Cavad stands: the drum, a crate of tools, a cut block with the lunch on it
        const f = frame(s.i, 21), y = (x, z) => T.surface(...toWorld(f, x, z)) - f.y, st = (x, z, r) => addCollider(...toWorld(f, x, z), r); S.drum(3.3, 11.1, y(3.3, 11.1)); st(3.3, 11.1, 0.4);
        const a = y(2.5, 9.7); box(1.1, 0.55, 0.7, 2.5, a + 0.26, 9.7, 0x8b8880, 0, 0.2); box(0.3, 0.16, 0.2, 2.25, a + 0.62, 9.75, 0xb5432e, 0, 0.3); cyl(0.05, 0.24, 2.7, a + 0.66, 9.6, 0x3f6f9c, 0, 0, 0, 0.05, 9); st(2.5, 9.7, 0.55);
        const b = y(-1.9, 10.6); box(0.9, 0.42, 0.5, -1.9, b + 0.2, 10.6, 0xc78a1d, 0, -0.3); for (const q of [-0.2, 0.15]) { cyl(0.022, 1.0, -1.9 + q, b + 0.72, 10.6, 0xb98a55, 0.2, 0, q, 0.022, 6); box(0.44, 0.06, 0.05, -1.9 + q * 0.2, b + 1.2, 10.7, 0x59616a, 0, 0.3, q); } st(-1.9, 10.6, 0.5); put(new THREE.IcosahedronGeometry(0.45, 0), 0x8a867c, -3.1, y(-3.1, 9.9) + 0.2, 9.9, 0.4, 0.3); st(-3.1, 9.9, 0.45);
      }
      let f = frame(s.i, 21); box(6, 9, 6, 0, 3.6, 0, 0x7f7a70); box(6.4, 0.4, 6.4, 0, 8.2, 0, SNOW); box(3, 2.4, 0.2, 0, 1.2, 3, 0x2e2b28); win(0, 6, 3, 1.6, 1.1); plate('DAŞ KARXANASI', 4.4, 0.6, 0, 3.5, 3, '#c78a1d', '#1d1408'); box(1.3, 0.35, 15, 9, 4.6, 0, 0x4d5358, 0, Math.PI / 2, 0); solid(f, 6, 6);
      box(1.2, 0.3, 14, 7.8, 4.2, 0.5, 0xc78a1d, 0, 1.57, 0); for (const x of [6, 12]) for (const z of [-0.7, 0.9]) box(0.25, 5, 0.25, x, 1.9, z, STEEL); put(new THREE.ConeGeometry(4.4, 4.2, 12), 0x77736c, 15.5, 1.7, 1); put(new THREE.ConeGeometry(2.6, 1.6, 12), SNOW, 15.5, 3.1, 1); solid(f, 7, 7, 15.5, 1);
      f = frame(T.adv(s.i, -9), -15); for (const [x, c] of [[0, 0x2f6d9c], [0, 0xa33a16]]) box(6.2, 2.5, 2.5, x, c === 0x2f6d9c ? 1.2 : 3.75, 0, c, 0, c === 0x2f6d9c ? 0 : 0.06); box(5.9, 0.18, 2.3, 0, 5.08, 0, SNOW, 0, 0.06); win(1, 1.4, 1.25, 1.2, 0.9); solid(f, 6.2, 2.5);
      f = frame(T.adv(s.i, 4), -17); put(new THREE.ConeGeometry(4, 3.4, 11), 0x69665f, 0, 1.3, 0); put(new THREE.ConeGeometry(2.4, 1.3, 11), SNOW, 0, 2.4, 0); solid(f, 6, 6);
    },
    baliqci(s) {
      { // where Şahin stands: the drum, a crate of fish on ice, an upturned bucket to sit on, rods against a stand
        const f = frame(s.i, 15.5), y = (x, z) => T.surface(...toWorld(f, x, z)) - f.y, st = (x, z, r) => addCollider(...toWorld(f, x, z), r); S.drum(3.3, 5.9, y(3.3, 5.9)); st(3.3, 5.9, 0.4); const a = y(-2.1, 6.1); box(0.95, 0.3, 0.6, -2.1, a + 0.14, 6.1, 0x3f6f9c); box(0.85, 0.05, 0.5, -2.1, a + 0.3, 6.1, 0xe6f1f6); for (let i = 0; i < 5; i++) { const x = -2.42 + i * 0.16; put(new THREE.SphereGeometry(1, 8, 6), i & 1 ? 0x8fa3ad : 0x748c98, x, a + 0.36, 6.1, 0, 0.1 * (i - 2), 0, 0.055, 0.045, 0.2); put(new THREE.ConeGeometry(0.06, 0.1, 4), 0x748c98, x, a + 0.36, 5.88, Math.PI / 2, 0, 0); } st(-2.1, 6.1, 0.55);
        const b = y(2.6, 5.0); cyl(0.15, 0.36, 2.6, b + 0.17, 5.0, 0xc79a45, 0, 0, 0, 0.19, 12); st(2.6, 5, 0.25); const d = y(-3.2, 5.6); for (const q of [-0.4, 0.4]) box(0.08, 1.1, 0.08, -3.2 + q, d + 0.5, 5.6, WOOD); box(1, 0.07, 0.07, -3.2, d + 1.02, 5.6, WOOD); for (const q of [-0.25, 0, 0.25]) { cyl(0.012, 2.3, -3.2 + q, d + 1.12, 5.68, 0xb98a55, -0.1, 0, q * 0.3, 0.02, 5); cyl(0.05, 0.05, -3.2 + q, d + 0.5, 5.8, 0x33373c, 0, 0, Math.PI / 2, 0.05, 8); } st(-3.2, 5.6, 0.45);
      }
      [0x4f6f86, 0xb5452a, 0xc79a45].forEach((c, k) => { const f = frame(T.adv(s.i, -9 + k * 7), 15.5 + (k & 1) * 3); box(5, 4, 5, 0, 1, 0, c); gable(5, 2, 5, 3, c); door(-1, 2.5); win(1.2, 1.6, 2.5); if (k === 1) plate('BALIQÇILAR', 2.6, 0.48, 0, 2.72, 2.5, '#5e3f28', '#f1e6d0'); solid(f, 5, 5); });
      const f = frame(T.adv(s.i, 2), -13); put(new THREE.SphereGeometry(1, 12, 6, 0, 6.29, 0, 1.57), 0x2f6d9c, -2, 0, 0, 0, 0.3, 0, 2.6, 0.75, 1); for (const x of [2, 5]) { for (const q of [-0.35, 0.35]) box(0.1, 2.5, 0.1, x, 1.1, 0, WOOD, q); } box(3.6, 0.1, 0.1, 3.5, 2.1, 0, WOOD); for (let k = 0; k < 8; k++) box(0.14, 0.6, 0.05, 2.2 + k * 0.4, 1.75, 0, 0xaab4b8); solid(f, 9, 2, 1, 0);
    },
    taxta(s) {
      { // where Mübariz stands: the drum, a plank on trestles, two stumps to sit on, the leg of a chair
        const f = frame(s.i, 19), y = (x, z) => T.surface(...toWorld(f, x, z)) - f.y, st = (x, z, r) => addCollider(...toWorld(f, x, z), r); S.drum(3.3, 8.2, y(3.3, 8.2)); st(3.3, 8.2, 0.4);
        const a = y(-2.3, 7.4); for (const q of [-0.75, 0.75]) { for (const w of [-1, 1]) box(0.07, 0.95, 0.07, -2.3 + q, a + 0.42, 7.4 + w * 0.2, WOOD, w * -0.35); box(0.1, 0.08, 0.5, -2.3 + q, a + 0.86, 7.4, WOOD); } box(2.4, 0.07, 0.34, -2.3, a + 0.93, 7.4, 0xd6a765); box(0.07, 0.62, 0.07, -1.75, a + 1.0, 7.42, 0xb0773f, 0, 0.3, 1.5); box(0.3, 0.07, 0.05, -2.7, a + 1.0, 7.38, 0xc23b2a, 0, 0.4); st(-2.9, 7.4, 0.45); st(-1.7, 7.4, 0.45);
        for (const [x, z] of [[2.6, 6.9], [4.3, 7.1]]) { const b = y(x, z); cyl(0.26, 0.46, x, b + 0.22, z, 0x6a4a2e, 0, 0, 0, 0.28, 10); cyl(0.235, 0.02, x, b + 0.46, z, 0xd8b27a, 0, 0, 0, 0.235, 10); st(x, z, 0.32); }
      }
      let f = frame(s.i, 19); for (const x of [-7, 0, 7]) for (const z of [-3.6, 3.6]) box(0.4, 5, 0.4, x, 2, z, WOOD); gable(15, 1.8, 8, 4.4, 0x6a4a2e); box(15, 4.6, 0.25, 0, 2, -3.7, 0x6a4a2e); box(7, 0.9, 1.6, -1, 0.45, 0, STEEL); cyl(0.75, 0.08, -1, 1, 0, 0xc5ccd0, Math.PI / 2, 0, 0, 0.75, 20); box(5, 0.35, 0.4, -1, 1.1, 0.5, 0xc99a5c); box(0.8, 0.08, 0.5, -4, 4.1, 0, WARM); box(0.8, 0.08, 0.5, 4, 4.1, 0, WARM); plate('MİŞARXANA', 4.4, 0.66, 0, 3.9, 3.8, '#5e3f28', '#f1e6d0'); solid(f, 15, 8);
      logs(12.5, 0, 6, 7); solid(f, 4, 7, 12.5, 0); f = frame(T.adv(s.i, -4), -14); logs(0, 0, 5, 7, Math.PI / 2); solid(f, 7, 3.4); f = frame(T.adv(s.i, 5), -14); for (let k = 0; k < 7; k++) box(5, 0.16, 1.5, 0, 0.12 + k * 0.24, 0, k & 1 ? 0xc99a5c : 0xb5854a); box(5, 0.14, 1.5, 0, 1.85, 0, SNOW); solid(f, 5, 1.6);
    },
    dusherge(s) {
      { // where Fidan stands: the board of names, a log to sit on, a guitar against it, a lantern
        const f = frame(s.i, 13), y = (x, z) => T.surface(...toWorld(f, x, z)) - f.y, st = (x, z, r) => addCollider(...toWorld(f, x, z), r); const a = y(-2.3, 4.2); for (const q of [-0.75, 0.75]) { box(0.1, 2.1, 0.1, -2.3 + q, a + 0.95, 4.2, WOOD); st(-2.3 + q, 4.2, 0.18); } box(1.6, 1.0, 0.07, -2.3, a + 1.35, 4.2, 0xa8744a); box(1.8, 0.08, 0.3, -2.3, a + 2.02, 4.2, SNOW); for (let i = 0; i < 15; i++) box(0.2 + (i * 7 % 4) * 0.05, 0.045, 0.02, -2.85 + (i % 3) * 0.52, a + 1.74 - Math.floor(i / 3) * 0.17, 4.25, [0xf1e6d0, 0xe2b23c, 0x8fc0c9][i % 3], 0, 0, (i % 5 - 2) * 0.03);
        const b = y(3.2, 4.0); cyl(0.2, 1.5, 3.2, b + 0.2, 4.0, 0x6a4a2e, 0, 0, Math.PI / 2, 0.2, 9); for (const q of [-0.76, 0.76]) cyl(0.17, 0.02, 3.2 + q, b + 0.2, 4.0, 0xd8b27a, 0, 0, Math.PI / 2, 0.17, 9); st(2.8, 4, 0.35); st(3.6, 4, 0.35); cyl(0.19, 0.09, 3.55, b + 0.26, 4.28, 0xc9853c, Math.PI / 2 - 0.25, 0, 0, 0.19, 12); cyl(0.14, 0.09, 3.55, b + 0.5, 4.22, 0xc9853c, Math.PI / 2 - 0.25, 0, 0, 0.14, 12); cyl(0.06, 0.1, 3.55, b + 0.34, 4.27, 0x2a1a10, Math.PI / 2 - 0.25, 0, 0, 0.06, 10); box(0.06, 0.62, 0.035, 3.55, b + 0.9, 4.11, 0x4a2f1c, -0.25);
        box(0.16, 0.03, 0.16, 2.75, b + 0.42, 4, 0x33373c); box(0.1, 0.16, 0.1, 2.75, b + 0.52, 4, [4.6, 2.6, 0.9]); box(0.16, 0.03, 0.16, 2.75, b + 0.62, 4, 0x33373c);
      }
      [[-8, 14, 0x6b6f3a], [-3, 16, 0x8a5a2a], [7, -14, 0x50623c], [12, -15, 0x6b6f3a]].forEach(([o, u, c]) => { const f = frame(T.adv(s.i, o), u); put(new THREE.CylinderGeometry(1, 1, 5, 3), c, 0, 0.9, 0, Math.PI / 2, 0, 0, 2.2, 1, 2); box(0.9, 1.4, 0.1, 0, 0.6, 2.5, 0x15140f); solid(f, 3.4, 5); });
      const f = frame(T.adv(s.i, 3), 13); for (let k = 0; k < 7; k++) put(new THREE.IcosahedronGeometry(0.22, 0), 0x55504a, Math.cos(k * 0.9) * 0.8, 0.1, Math.sin(k * 0.9) * 0.8); for (let k = 0; k < 4; k++) cyl(0.08, 1.1, 0, 0.35, 0, 0x33241a, 0.9, k * 1.57, 0, 0.08, 6); put(new THREE.ConeGeometry(0.34, 1, 7), [7, 2.2, 0.35], 0, 0.6, 0); solid(f, 1.4, 1.4); const g = frame(T.adv(s.i, 9), 15); box(6.2, 2.5, 2.5, 0, 1.2, 0, 0x3f5a3a); win(1.4, 1.4, 1.25); plate('MEŞƏ DÜŞƏRGƏSİ', 3, 0.42, -1.2, 2.12, 1.25, '#e8e4da', '#22301c'); solid(g, 6.2, 2.5);
    },
    koma(s) {
      { // where Yunus stands: the rescue sledge with a red blanket, skis in the snow, a coil of rope, the stump with the axe
        const f = frame(s.i, 15 * front(s)), y = (x, z) => T.surface(...toWorld(f, x, z)) - f.y, st = (x, z, r) => addCollider(...toWorld(f, x, z), r); const a = y(3.2, 5.9); for (const q of [-0.28, 0.28]) { box(0.06, 0.06, 1.9, 3.2 + q, a + 0.06, 5.9, 0xc9a070); box(0.06, 0.06, 0.4, 3.2 + q, a + 0.16, 6.95, 0xc9a070, -0.6); for (const z of [-0.6, 0.5]) box(0.05, 0.2, 0.05, 3.2 + q, a + 0.17, 5.9 + z, WOOD); } box(0.66, 0.05, 1.7, 3.2, a + 0.28, 5.9, 0xa8744a); box(0.56, 0.14, 1.2, 3.2, a + 0.37, 5.8, 0xb52a24); box(0.57, 0.15, 0.14, 3.2, a + 0.37, 5.8, 0xf1ece0); st(3.2, 5.4, 0.45); st(3.2, 6.3, 0.45);
        put(new THREE.TorusGeometry(0.16, 0.05, 6, 12), 0xe08a2a, 3.2, a + 0.35, 6.55, Math.PI / 2); put(new THREE.TorusGeometry(0.15, 0.05, 6, 12), 0xe08a2a, 3.2, a + 0.42, 6.55, Math.PI / 2);
        const b = y(-1.9, 5.9); for (const q of [-0.1, 0.1]) box(0.09, 1.9, 0.03, -1.9 + q, b + 0.85, 5.9, 0xc2402c, 0.06, 0, q * 0.3); for (const q of [-0.35, 0.35]) cyl(0.015, 1.3, -1.9 + q, b + 0.6, 5.95, 0xaab4b8, 0.05, 0, 0, 0.015, 5); st(-1.9, 5.9, 0.35);
        const d = y(-3.1, 5.5); cyl(0.3, 0.5, -3.1, d + 0.23, 5.5, 0x6a4a2e, 0, 0, 0, 0.33, 10); cyl(0.27, 0.02, -3.1, d + 0.49, 5.5, 0xd8b27a, 0, 0, 0, 0.27, 10); cyl(0.022, 0.75, -3.0, d + 0.8, 5.5, 0xb98a55, 0, 0, -0.5, 0.022, 6); box(0.22, 0.13, 0.04, -3.14, d + 0.53, 5.5, 0x8b9195, 0, 0, -0.5); st(-3.1, 5.5, 0.4);
      }
      const h = house(s.i, front(s) * 15, 5); plate('MEŞƏBƏYİ', 1.9, 0.42, 0, 2.72, h.d / 2, '#5e3f28', '#f1e6d0'); const f = frame(T.adv(s.i, 7), front(s) * 14); logs(0, 0, 4, 3); solid(f, 3, 3); },
    daxma(s) { house(s.i, front(s) * 15, 8, false, true); },
    restoran(s) { // the warm heart of the street
      const f = frame(s.i, front(s) * 14.5), C = 0x6b4432; hollow(s, f, 13, 8, 4.1, C, [{ x: 0, w: 1.35, door: true }, ...[-4.6, -2.3, 2.3, 4.6].map(x => ({ x, w: 1.7, y0: 1.05, y1: 2.4 }))], { H: 3.1, tone: [0xe6cfa6, 0x8a4a34, 0x7f432f, 0x4f2f1e, 0xc9a878, 0xa06a42] });
      gable(13, 2.8, 8, 4.1, C, 0.8); plate('OCAQ', 2.8, 0.7, 0, 3.32, 5.86, '#2a1a10', '#ffcf7a'); for (const x of [-1, 1]) box(0.1, 0.8, 0.1, x, 3.2, 5.82, WOOD);
      for (const x of [-6, -1.2, 1.2, 6]) box(0.18, 2.9, 0.18, x, 1.4, 5.7, WOOD); box(12.6, 0.14, 2, 0, 2.92, 4.95, WOOD, 0.12); box(12.6, 0.12, 2, 0, 3.05, 4.95, SNOW, 0.12); for (const x of [-1.2, 1.2]) box(0.2, 0.3, 0.2, x, 2.35, 5.9, [4.2, 2.3, 0.8]);
      box(1.1, 4.4, 1.3, -5.6, 6.2, -0.6, 0x6a5a50); box(1.3, 0.2, 1.5, -5.6, 8.4, -0.6, 0x6a5a50); smoke(-5.6, 8.6, -0.6, 1.5); box(2.4, 0.1, 0.5, 3.4, 0.5, 5.2, WOOD); for (const x of [2.4, 4.4]) box(0.1, 0.5, 0.4, x, 0.25, 5.2, WOOD); // the smoke of the fireplace, a bench
    },
    nene(s) { // grandmother's house: small, blue, lived in
      const f = frame(s.i, front(s) * 14), C = 0x5f7d8c, WH = 0xe8e4da; keep(f, [7.6, 10.6, 13.6], [1.2, -4.6, -10.4, -16.2, -22]); hollow(s, f, 9, 7, 3.7, C, [{ x: 0, w: 1.15, door: true }, ...[-2.9, 2.9].map(x => ({ x, w: 1.35, y0: 1.15, y1: 2.35 }))], { id: 'nene', H: 2.75, tone: [0xf0e4cc, 0x8fa3ab, 0x8498a1, 0x6b4126, 0xdcc9a6, 0xa9713f] });
      gable(9, 2.5, 7, 3.7, C, 0.7); for (const x of [-2.9, 2.9]) { for (const q of [-0.93, 0.93]) box(0.34, 1.3, 0.08, x + q, 1.75, 3.54, WH); box(1.6, 0.22, 0.32, x, 0.94, 3.7, WOOD); box(1.5, 0.08, 0.28, x, 1.07, 3.7, SNOW); } for (const q of [-1, 1]) win(q * 4.5, 1.7, 0.6, 1.2, 1.1, true, 1);
      for (const x of [-1.4, 1.4]) box(0.14, 2.9, 0.14, x, 1.3, 5.1, WH); box(3.4, 0.12, 2.0, 0, 2.78, 4.4, WOOD, 0.16); box(3.4, 0.12, 2.0, 0, 2.91, 4.4, SNOW, 0.16); box(0.18, 0.26, 0.18, 0.95, 2.2, 3.62, [4.2, 2.3, 0.8]);
      box(0.85, 4.0, 0.85, 2.65, 5.4, -2.35, 0x6a5a50); box(1.0, 0.16, 1.0, 2.65, 7.44, -2.35, 0x6a5a50); thick.at = puffs.length; smoke(2.65, 7.6, -2.35, 1.2); thick.n = puffs.length; // the oven stands under it
      box(3.4, 0.1, 1.1, -7, 2, 1.6, SNOW, 0.2); for (const x of [-8.5, -5.5]) box(0.12, 2, 0.12, x, 1, 2, WOOD); for (let l = 0; l < 6; l++) for (let k = 0; k < 11; k++) cyl(0.13, 0.7, -8.3 + k * 0.27 + (l & 1) * 0.13, 0.14 + l * 0.24, 1.6, (l + k) & 1 ? 0x6b4a2e : 0x7d5a39, Math.PI / 2, 0, 0, 0.13, 7); solid(f, 3.4, 1, -7, 1.6);
      for (let k = 0; k < 6; k++) if (k !== 2 && k !== 3) for (const y of [0.4, 0.8]) box(1.7, 0.08, 0.06, -4.6 + k * 1.8, y, 5.7, WOOD); for (let k = 0; k < 7; k++) if (k !== 3) { box(0.1, 1.05, 0.1, -5.5 + k * 1.8, 0.45, 5.7, WOOD); box(0.14, 0.07, 0.14, -5.5 + k * 1.8, 1.0, 5.7, SNOW); }
      box(1.7, 0.08, 0.42, 3.1, 0.5, 4.3, WOOD); box(1.7, 0.4, 0.07, 3.1, 0.85, 4.1, WOOD); for (const x of [2.4, 3.8]) box(0.09, 0.5, 0.38, x, 0.25, 4.3, WOOD); box(1.6, 0.06, 0.36, 3.1, 0.57, 4.3, SNOW); solid(f, 1.7, 0.5, 3.1, 4.25); // their bench
    },
    laleev(s) { // Lalə's house, alone at the way out of town
      const f = frame(s.i, front(s) * 14), C = 0xb9796b, WH = 0xe8e4da; hollow(s, f, 8.6, 6.6, 3.5, C, [{ x: -2.7, w: 1.1, door: true }, { x: 0.3, w: 1.35, y0: 1.2, y1: 2.35 }, { x: 2.75, w: 1.2, y0: 1.2, y1: 2.35 }], { id: 'laleev', H: 2.7, tone: [0xefe0cc, 0x9c7f98, 0x937690, 0x6b4532, 0xd9c3a0, 0xb07f55] });
      gable(8.6, 2.5, 6.6, 3.5, C, 0.7); box(0.62, 2.9, 0.62, -3.3, 4.9, -2.1, 0x6a5a50); box(0.74, 0.12, 0.74, -3.3, 6.38, -2.1, SNOW); smoke(-3.3, 6.5, -2.1, 1.1); win(4.3, 1.75, -0.6, 1.1, 1.1, true, 1);
      for (const [x, w] of [[0.3, 1.35], [2.75, 1.2]]) { for (const q of [-1, 1]) box(0.34, 1.3, 0.08, x + q * (w / 2 + 0.26), 1.78, 3.36, 0x6f8f86); box(w + 0.3, 0.24, 0.3, x, 1.0, 3.5, WOOD); box(w + 0.2, 0.08, 0.26, x, 1.14, 3.5, SNOW); } // shutters, flower boxes under the snow
      box(2.5, 0.1, 1.5, -2.7, 2.85, 3.95, WOOD, 0.2); box(2.5, 0.1, 1.5, -2.7, 2.96, 3.95, SNOW, 0.2); for (const q of [-1.15, 1.15]) box(0.11, 2.9, 0.11, -2.7 + q, 1.2, 4.55, WH); box(0.16, 0.24, 0.16, -1.85, 2.2, 3.4, [4.2, 2.3, 0.8]);
      for (let k = 0; k < 7; k++) { const x = -0.9 + k * 0.85; box(0.09, 0.95, 0.09, x, 0.42, 5.6, WH); if (k < 6) for (const y of [0.35, 0.72]) box(0.85, 0.09, 0.05, x + 0.42, y, 5.6, WH); } for (let k = 0; k < 6; k++) box(0.13, 0.07, 0.13, -0.9 + k * 0.85, 0.92, 5.6, SNOW);
      box(0.1, 1.25, 0.1, -4.3, 0.55, 5.6, WOOD); box(0.44, 0.3, 0.28, -4.3, 1.3, 5.6, 0x3f6f6a); box(0.48, 0.07, 0.32, -4.3, 1.48, 5.6, SNOW); // letter box
      for (let l = 0; l < 5; l++) for (let k = 0; k < 9; k++) cyl(0.12, 0.6, 5.0, 0.13 + l * 0.22, -1.6 + k * 0.25 + (l & 1) * 0.12, (l + k) & 1 ? 0x6b4a2e : 0x7d5a39, 0, 0, Math.PI / 2, 0.12, 7); box(0.95, 0.08, 2.6, 5.0, 1.35, -0.6, SNOW, 0, 0, -0.12); solid(f, 0.9, 2.5, 5.0, -0.6);
      box(0.9, 0.62, 0.75, 3.6, 0.3, 4.5, WOOD); box(1.05, 0.1, 0.55, 3.6, 0.72, 4.3, 0x6f8f86, -0.5); box(1.05, 0.1, 0.55, 3.6, 0.72, 4.7, 0x6f8f86, 0.5); box(1.0, 0.08, 0.5, 3.6, 0.81, 4.3, SNOW, -0.5); box(1.0, 0.08, 0.5, 3.6, 0.81, 4.7, SNOW, 0.5); box(0.3, 0.34, 0.03, 3.6, 0.2, 4.89, 0x15110d); // a little house for stray cats
    },
    gul(s) { // flower shop with a glasshouse, the only green light in winter
      const f = frame(s.i, front(s) * 13.5), W = 0xd9c3b8; hollow(s, f, 10, 7.4, 3.9, W, [{ x: 2.6, w: 1.2, door: true }, { x: -3.2, w: 2.3, y0: 0.95, y1: 2.4 }, { x: -0.4, w: 2.3, y0: 0.95, y1: 2.4 }], { H: 2.9, tone: [0xefe3d4, 0x8fae8a, 0x84a480, 0x5f4630, 0xd8cfb8, 0xa67c50] });
      box(10.3, 0.45, 7.7, 0, 3.9, 0, 0xd9d6cf); box(9.7, 0.3, 7.1, 0, 4.14, 0, SNOW); plate('GÜLLƏR', 3.4, 0.62, -1.8, 3.35, 3.7, '#a83f63'); for (let k = 0; k < 5; k++) box(1.14, 0.1, 1.3, -4.08 + k * 1.14, 2.75, 4.25, k & 1 ? 0xf1ece0 : 0xb0506e, 0.3);
      box(0.5, 1.5, 0.5, 4.1, 4.6, -2.87, 0x6a5a50); box(0.6, 0.12, 0.6, 4.1, 5.4, -2.87, SNOW); smoke(4.1, 5.5, -2.87); bay(s, f, 13.5);
      const C = [0xd8425e, 0xe9c23a, 0xf1ece0, 0xa04fb0, 0xe2743a]; for (let k = 0; k < 5; k++) { box(0.62, 0.4, 0.5, -3.5 + k * 0.72, 0.42, 4.5, WOOD); for (let q = 0; q < 5; q++) { const x = -3.7 + k * 0.72 + (q % 3) * 0.19, z = 4.4 + (q > 2 ? 0.2 : 0); cyl(0.02, 0.36, x, 0.75, z, 0x3f7a3a, 0, 0, 0, 0.02, 5); put(new THREE.IcosahedronGeometry(0.1, 0), C[k], x, 0.95 + (q & 1) * 0.06, z); } }
      { const f0 = F; F = F.clone().multiply(new THREE.Matrix4().setPosition(-8.0, 0, 6.2));
      const G = [0.34, 0.62, 0.3], Z = -7.2; for (const q of [-1, 1]) { box(0.06, 2, 7.4, q * 2.9, 1.1, Z, G); box(0.06, 3.15, 7.4, q * 1.45, 2.72, Z, G, 0, 0, q * 1.16); } box(5.7, 2, 0.06, 0, 1.1, Z - 3.7, G); for (let k = 0; k < 7; k++) { const z = Z - 3.7 + k * 1.233; for (const q of [-1, 1]) { box(0.09, 2.2, 0.09, q * 2.94, 1.1, z, 0xe8e4da); box(0.1, 3.2, 0.1, q * 1.47, 2.76, z, 0xe8e4da, 0, 0, q * 1.16); } } box(0.12, 0.12, 7.5, 0, 3.4, Z, 0xe8e4da); for (const q of [-1, 1]) { box(2.2, 0.7, 0.08, q * 1.8, 0.45, Z + 3.7, 0xe8e4da); for (const x of [0.7, 1.8]) box(0.07, 2.1, 0.07, q * x, 1.2, Z + 3.7, 0xe8e4da); } box(5.8, 0.09, 0.09, 0, 2.14, Z + 3.7, 0xe8e4da); box(6, 0.4, 7.6, 0, 0.1, Z, CONC); for (let k = 0; k < 10; k++) put(new THREE.IcosahedronGeometry(0.42, 1), 0x2f6b33, -2.2 + (k % 2) * 4.4, 0.9, Z - 3 + Math.floor(k / 2) * 1.5); F = f0; } solid(f, 6, 7.6, -8.0, -1);
    },
    geyim(s) {
      const f = frame(s.i, front(s) * 13); hollow(s, f, 10, 8, 6.0, 0xc4b9a4, [{ x: 1.5, w: 1.3, door: true }, { x: -2.3, w: 3.4, y0: 0.7, y1: 2.5 }, { x: 3.7, w: 1.5, y0: 0.7, y1: 2.5 }], { H: 2.95, tone: [0xeee2d0, 0x7a7fa6, 0x6e7398, 0x6b452c, 0xdccdb6, 0xb98a5c] }); box(10.3, 0.45, 8.3, 0, 6.0, 0, 0xd9d6cf); box(9.7, 0.3, 7.7, 0, 6.24, 0, SNOW); box(10.1, 0.84, 0.16, 0, 3.35, 4.0, 0x4a4f7a); plate('GEYİM', 3, 0.66, -1.2, 3.35, 4.1, '#4a4f7a'); for (const x of [-3.1, 0, 3.1]) win(x, 4.7, 4, 1.2, 1.1, x !== 0);
      bay(s, f, 13);
    },
    xestexana(s) {
      const f = frame(s.i, front(s) * 14.5); hollow(s, f, 16, 9, 6.8, 0xdfe3e2, [{ x: 0, w: 1.6, door: true }, ...[-6.4, -4.2, 4.2, 6.4].map(x => ({ x, w: 1.5, y0: 1.2, y1: 2.6 }))], { H: 3.0, dh: 2.3, tone: [0xeeeadd, 0x8fb8ac, 0x86aea2, 0x6f8f88, 0xe2dccb, 0xb9a58a] }); box(16.3, 0.45, 9.3, 0, 6.8, 0, 0xd9d6cf); box(15.7, 0.3, 8.7, 0, 7.04, 0, SNOW); box(16.1, 0.5, 0.16, 0, 3.6, 4.5, 0xb03030); plate('XƏSTƏXANA', 5, 0.74, 0, 4.35, 4.5, '#b03030'); for (const x of [-6.4, -4.2, 4.2, 6.4]) win(x, 5.4, 4.5, 1.5, 1.3, x > 0); for (const x of [-2, 0, 2]) win(x, 5.5, 4.5, 1.2, 1, x === 0);
      box(4.4, 0.24, 2.6, 0, 2.95, 5.7, 0xe8e4da); box(4.3, 0.16, 2.5, 0, 3.14, 5.7, SNOW); for (const x of [-2, 2]) cyl(0.08, 2.9, x, 1.4, 6.8, 0xe8e4da, 0, 0, 0, 0.08, 8); box(2.6, 0.06, 0.3, 0, 2.8, 5.8, [2.4, 2.6, 2.8]);
      auto(-5.6, 6.9, 0xe8e4da, Math.PI / 2, true); box(4.95, 0.16, 1.86, -5.6, 1.2, 6.9, 0xb03030); box(0.4, 0.16, 1.1, -4.4, 2.05, 6.9, [0.2, 0.6, 3]); solid(f, 4.9, 1.8, -5.6, 6.9); bay(s, f, 14.5);
    },
    polis(s) {
      const f = frame(s.i, front(s) * 13.5); hollow(s, f, 12, 8, 4.4, 0xcfd6da, [{ x: 1.6, w: 1.3, door: true }, ...[-4.2, -2, 4.2].map(x => ({ x, w: 1.4, y0: 1.1, y1: 2.35 }))], { H: 2.95, tone: [0xe6dfca, 0x6f86a0, 0x667d97, 0x5a4230, 0xd2c8b0, 0x9c7650] }); box(12.3, 0.45, 8.3, 0, 4.4, 0, 0xd9d6cf); box(11.7, 0.3, 7.7, 0, 4.64, 0, SNOW); box(12.1, 0.86, 0.2, 0, 3.4, 4, 0x1c3f8a); plate('POLİS', 3, 0.7, 0, 3.4, 4.1, '#1c3f8a'); box(0.3, 0.42, 0.3, 2.7, 2.5, 4.2, [0.25, 0.7, 3.6]); cyl(0.05, 7, -5.2, 7, -2.5, STEEL, 0, 0, 0, 0.03, 6);
      auto(-3.6, 6.6, 0xe8e4da, Math.PI / 2); box(3.4, 0.2, 1.84, -3.6, 0.9, 6.6, 0x1c3f8a); box(0.3, 0.14, 1.1, -3.9, 1.76, 6.6, [0.25, 0.6, 3.2]); solid(f, 4.2, 1.8, -3.6, 6.6); bay(s, f, 13.5);
    },
    mbazar(s) { // used cars under strings of bulbs, Əjdər's office behind them; the cars for sale are in lot.js
      const U = 16, f = frame(s.i, front(s) * U); box(36.5, 0.3, 14.4, 0, -0.08, -0.2, 0x69665f); for (let k = 0; k < 9; k++) box(0.12, 0.012, 4.8, -16.8 + k * 4.2, 0.078, 1.9, 0xc9ccc8, 0, 0.14);
      keep(f, [-16, -11, -4, 4, 11, 16], [-3, 2]); // no houses among the cars
      for (const x of [-17.7, 0, 17.7]) { cyl(0.07, 5, x, 2.4, 6.4, STEEL, 0, 0, 0, 0.07, 8); cyl(0.07, 5, x, 2.4, -3.6, STEEL, 0, 0, 0, 0.07, 8); } for (const z of [6.4, -3.6]) for (let k = 0; k < 27; k++) { const t = (k / 26) * 2 % 1; box(0.13, 0.17, 0.13, (k - 13) * 1.36, 4.8 - 2.6 * t * (1 - t) * 1.2, z, [4.4, 2.6, 1]); }
      bay(s, f, U);
      const g = frame(s.i, front(s) * (U + 9)); hollow(s, g, 9, 6, 3.5, 0x7c8790, [{ x: -2.9, w: 1.1, door: true }, { x: 0.2, w: 2.3, y0: 1.15, y1: 2.4 }, { x: 3.0, w: 1.7, y0: 1.15, y1: 2.4 }], { H: 2.75, tone: [0xe3d9c2, 0x5f7f86, 0x58777e, 0x5a4230, 0xd2c6ae, 0x9a7350] });
      box(9.4, 0.3, 6.4, 0, 3.6, 0, DARK); box(8.9, 0.26, 5.9, 0, 3.84, 0, SNOW); plate('MAŞIN BAZARI', 5, 0.66, 0.9, 3.02, 3.06, '#2c5f6e'); box(0.34, 1.5, 0.34, 3.5, 4.3, -2.2, 0x5b6468); smoke(3.5, 5.2, -2.2);
    },
    universitet(s) { // one old stone building: the hall in the middle, a wing on each side, a clock tower over the door and a small dome
      const f = frame(s.i, front(s) * 19), C = 0x8f8a7e; hollow(s, f, 14, 11, 7.8, C, [{ x: 0, w: 1.9, door: true }, ...[-5.2, -3.4, 3.4, 5.2].map(x => ({ x, w: 1.3, y0: 1.2, y1: 2.9 }))], { H: 3.3, dh: 2.4, tone: [0xe9dfc8, 0x6f5a44, 0x66523e, 0x4f3524, 0xd8cbb0, 0xa57546] });
      for (const q of [-1, 1]) { box(5, 9, 10.4, q * 9.5, 3.3, -0.3, C); solid(f, 5, 10.4, q * 9.5, -0.3); for (const a of [-1.1, 1.1]) { win(q * 9.5 + a, 2.1, 4.9, 1.2, 1.8, a * q > 0); win(q * 9.5 + a, 6, 4.9, 1.2, 1.7, a * q < 0); } box(5.1, 0.35, 10.6, q * 9.5, 4.1, -0.3, 0xd9d6cf); }
      for (const x of [-5.2, -3.4, 3.4, 5.2]) win(x, 6, 5.5, 1.3, 1.7, x < 0); box(13.9, 0.35, 0.2, 0, 4.1, 5.5, 0xd9d6cf); box(24.6, 0.5, 11.6, 0, 7.8, 0, 0xd9d6cf); box(24, 0.3, 11, 0, 8.1, 0, SNOW);
      box(4.6, 8.9, 1.6, 0, 8.25, 5.7, C); box(4.6, 5, 2.4, 0, 10.2, 4.2, C); for (const q of [-1, 1]) { box(0.55, 4.6, 0.55, q * 2, 1.5, 6.2, C); box(0.7, 0.3, 0.7, q * 2, 3.7, 6.2, 0xd9d6cf); solid(f, 0.6, 0.6, q * 2, 6.2); } box(5, 0.4, 3.4, 0, 12.6, 5, 0xd9d6cf); put(new THREE.ConeGeometry(3.3, 3, 4), 0x3d464d, 0, 14.3, 5, 0, Math.PI / 4); put(new THREE.ConeGeometry(2.2, 2, 4), SNOW, 0, 14.95, 5, 0, Math.PI / 4); cyl(1.05, 0.14, 0, 10.7, 6.52, 0x2a2522, Math.PI / 2, 0, 0, 1.05, 24); cyl(0.92, 0.2, 0, 10.7, 6.52, [1.9, 1.7, 1.2], Math.PI / 2, 0, 0, 0.92, 24); box(0.09, 0.62, 0.05, 0, 10.95, 6.65, DARK); box(0.42, 0.08, 0.05, 0.18, 10.7, 6.65, DARK);
      plate('DAĞ UNİVERSİTETİ', 4.3, 0.6, 0, 4.4, 6.5, '#4d4636', '#f1e6d0'); for (const x of [-2.9, 2.9]) { cyl(0.05, 2.4, x, 1.2, 7.4, DARK, 0, 0, 0, 0.05, 6); put(new THREE.SphereGeometry(0.2, 10, 8), [4.2, 2.6, 1.1], x, 2.5, 7.4); }
      cyl(2.2, 0.9, 8, 8.6, -1, 0xd9d6cf, 0, 0, 0, 2.2, 20); put(new THREE.SphereGeometry(2.2, 20, 10, 0, 6.29, 0, 1.57), 0xe8e4da, 8, 9, -1); box(0.5, 2, 0.4, 8, 10.4, 0.7, 0x1b2632, -0.9); bay(s, f, 19);
    },
    yataqxana(s) {
      const f = frame(s.i, front(s) * 14); hollow(s, f, 13, 8, 6.2, 0xc4b9a4, [{ x: 0, w: 1.4, door: true }, ...[-4.9, -2.9, 3.0, 4.9].map(x => ({ x, w: 1.3, y0: 1.15, y1: 2.45 }))], { H: 2.95, tone: [0xe8e0cc, 0x6d8799, 0x647d8f, 0x5b4630, 0xd6cdb6, 0xa9784c] }); box(13.3, 0.45, 8.3, 0, 6.2, 0, 0xd9d6cf); box(12.7, 0.3, 7.7, 0, 6.44, 0, SNOW); plate('YATAQXANA', 3.6, 0.52, 0, 3.15, 4, '#4d4636', '#f1e6d0'); for (let k = 0; k < 6; k++) win(-5.3 + k * 2.12, 4.6, 4, 1.1, 1.2, k % 3 !== 0); bay(s, f, 14);
      for (const [r, y] of [[0.55, 0.42], [0.4, 1.2], [0.27, 1.75]]) put(new THREE.SphereGeometry(r, 14, 10), SNOW, -4.6, y, 5.6); put(new THREE.ConeGeometry(0.05, 0.3, 6), 0xd9541e, -4.6, 1.75, 5.96, Math.PI / 2); cyl(0.24, 0.26, -4.6, 2.05, 5.6, 0x7a2f2a, 0, 0, 0, 0.2, 10);
    },

  };
  for (const s of STOPS) (S[s.id] || (s.type === 'fuel' ? S.fuel : null))?.(s);
  for (const s of STOPS) if (s.drop) { S.table(s); S.bench(s); }

  // roadside boards for the shops, readable from both directions
  const BG = { restoran: '#7a3a1c', gul: '#a83f63', geyim: '#4a4f7a', xestexana: '#b03030', polis: '#1c3f8a', mbazar: '#2c5f6e', universitet: '#4d4636', yataqxana: '#4d4636', bazar: '#a32a12', aptek: '#167a40', baytar: '#17415e', poct: '#1c3f8a', tikinti: '#c4510f', qaraj: '#e2571c' };
  for (const s of STOPS) if (BG[s.id]) { const t = { tikinti: 'TİKİNTİ', universitet: 'UNİVERSİTET' }[s.id] || s.sign, w = 0.5 + t.length * 0.145, f = frame(T.adv(s.i, s.id === 'mbazar' ? -4 : 3), front(s) * 6.6, Math.PI / 2); cyl(0.045, 3.1, 0, 1.4, 0, 0x39424a, 0, 0, 0, 0.045, 8); box(w + 0.1, 0.54, 0.06, 0, 2.62, 0, DARK); box(w + 0.1, 0.06, 0.16, 0, 2.92, 0, SNOW); sign(t, w, 0.44, 0, 2.62, 0.08, BG[s.id], '#fff', true); addCollider(f.x, f.z, 0.1); }

  // ---- homes on the free plots of the town, street lamps ----
  const free = (x, z, q) => !props.some(o => Math.hypot(o.x - x, o.z - z) < (o.r || 9) + q), nq = {}; let seed = 100;
  for (const R of [T.ROADS[1], T.ROADS[2], T.ROADS[3], T.ROADS[4]]) for (let i = R.a + 6; i < R.b - 6; i += 5) for (const sd of [-1, 1]) {
    if (T.TWN[i] < 0.5) continue; const u = sd * (13 + (seed * 13 % 4) * 0.5), [x, z] = place(i, u); T.nearest(x, z, nq);
    if (nq.d < 11.5 || !free(x, z, 4.5) || T.JOINTS.some(j => Math.hypot(T.RX[j] - x, T.RZ[j] - z) < 17)) continue; house(i, u, seed++, seed % 4 === 0);
  }
  for (const R of T.ROADS.slice(1, 5)) for (let i = R.a + 3; i < R.b - 3; i++) {
    const s = T.SS[i] % 30; if (Math.abs(s - 15) > R.step / 2 || T.TWN[i] < 0.6) continue; const [x, z] = place(i, 6.3); T.nearest(x, z, nq); if (nq.d < 5.6 || T.bayAt(x, z, 5)) continue;
    frame(i, 6.3); cyl(0.08, 6, 0, 2.9, 0, 0x39424a, 0, 0, 0, 0.06, 8); box(0.1, 0.1, 1.7, 0, 5.85, 0.8, 0x39424a); box(0.34, 0.12, 0.7, 0, 5.78, 1.5, [4.6, 2.7, 1.1]); addCollider(x, z, 0.12);
  }

  { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), a = new THREE.InstancedInterleavedBuffer(new Float32Array(puffs), 5); thick.set = on => { for (let i = thick.at; i < thick.n; i += 5) a.array[i + 4] = on ? 2.5 : 1.2; a.needsUpdate = true; }; g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('aO', new THREE.InterleavedBufferAttribute(a, 3, 0)); g.setAttribute('aS', new THREE.InterleavedBufferAttribute(a, 2, 3)); g.instanceCount = puffs.length / 5;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: TIME, uNight: ENV.uDark, uLum: ENV.uLum }, vertexShader: `attribute vec3 aO; attribute vec2 aS; uniform float uTime; varying vec2 vU; varying float vA; void main(){ float t=fract(uTime*.085+aS.x), k=step(1.8,aS.y); vec3 p=aO+vec3(t*t*3.4+sin(t*7.+aO.x)*.25,t*(5.2+4.5*k),t*1.1); vec4 v=viewMatrix*vec4(p,1.); float s=(.45+t*2.1)*aS.y; v.xy+=position.xy*s; vU=position.xy*2.; vA=smoothstep(0.,.08,t)*(1.-t)*mix((1.-t)*.95,1.9,k)*(1.-smoothstep(160.,260.,-v.z)); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform float uNight,uLum; varying vec2 vU; varying float vA; void main(){ float a=min(vA*(1.-smoothstep(.1,1.,length(vU))),.9); if(a<.004) discard; gl_FragColor=vec4(mix(vec3(.15,.16,.19),vec3(1.5,1.62,2.1),uNight)*uLum,a); }` })); m.frustumCulled = false; m.renderOrder = 3; group.add(m); }

  for (const b of blocks.values()) for (const [k, mat] of [['lit', lit], ['hot', glow]]) {
    const o = b[k]; if (!o.P.length) continue; const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', o.P], ['normal', o.N], ['color', o.C], ['aM', o.M]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
    const m = new THREE.Mesh(g, mat); m.castShadow = k === 'lit'; m.receiveShadow = k === 'lit'; group.add(m);
  }
}
