// The 4x4: procedural model, loose-surface physics, tyre tracks and spray.
import * as THREE from 'three';
import { IN } from './room.js';
import * as T from './track.js';
import { patch, near, mergeStatic, FX, TIME } from './world.js';
import { SUN } from './sky.js';
import { ENV } from './env.js';
import { COLORS, RIMS } from './mods.js';

const { clamp, lerp, smooth } = T;
// LR, LB, LT: wheel, wheelbase and half track in the units of the model; the others are metres on the ground
export const SIZE = 0.9, LR = 0.43, LB = 2.72, LT = 0.77, WHEEL_R = LR * SIZE, BASE = LB * SIZE, TRACKW = LT * SIZE;
export const AXES = [[1, 1], [-1, 1], [1, -1], [-1, -1]], AX = AXES; // side (+left), axle (+front)

// ---------- Model ----------
const carInv = { value: new THREE.Matrix4() }; // of the car we drive
// paint, plastic and glass under a coat of road mud; snow settles on the upward faces and packs into the lower edges
// every car has a look of its own; LOOK is the one of the car we drive
export const newLook = () => ({ uOpen: { value: 0 }, uWin: { value: 0 }, uRustK: { value: 1 }, uDirtK: { value: 1 }, uRoofK: { value: 0 }, uRoof: { value: new THREE.Color(1, 1, 1) }, uIn: { value: 0 }, uSnowy: { value: 0.6 }, uCarInv: { value: new THREE.Matrix4() } });
export let LOOK = newLook(); let making = LOOK;
export const paintFor = l => making = l; // the cars made from now on are painted with this one
export const wearLook = l => { LOOK = l; };
export const INSIDE = { value: 0 }; // 1 while the camera sits in the cabin: the body leaves room for the interior
export function carMat(o, key, { dirt = 0.7, snow = 1, phys, mirror = 0, rust = 0 } = {}) {
  const m = phys ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o);
  m.userData.car = true;
  patch(m, {
    vhead: 'attribute vec4 aL; attribute vec3 aLN; varying vec4 vL; varying vec3 vLN;', vert: 'vL=aL; vLN=aLN;',
    uni: { uLum: ENV.uLum, ...making },
    after: mirror ? `{ // the wood along the road, mirrored in glass and lacquer
      vec3 V=normalize(vWP-cameraPosition), R=reflect(V,sNrm); float y=R.y+.05*sin(atan(R.z,R.x)*3.+(vWP.x+vWP.z)*.06), w=smoothstep(.40,.04,y);
      vec3 sky=mix(vec3(.62,.70,.80),vec3(.34,.46,.64),smoothstep(.05,.7,R.y)), wood=mix(vec3(.035,.045,.045),vec3(.17,.19,.21),smoothstep(.02,-.30,R.y));
      float F=${mirror.toFixed(3)}+(1.-${mirror.toFixed(3)})*pow(1.-clamp(dot(-V,sNrm),0.,1.),4.5); totalEmissiveRadiance+=mix(sky,wood,w)*F*uLum*(1.-sSnow)*smoothstep(.85,.3,sRough)*.95; }` : '',
    key: 'car' + key, head: '\n#define GLOSS_SHADOW\nuniform mat4 uCarInv; uniform float uSnowy,uLum,uIn,uRustK,uDirtK,uRoofK,uWin,uOpen; uniform vec3 uRoof; varying vec4 vL; varying vec3 vLN;',
    color: /* glsl */`{
      if(uIn>.5&&vL.w<.5&&abs(vL.x)<.80&&vL.y>.5&&vL.y<1.175&&vL.z>-2.02&&vL.z<.70) discard;
      ${key === 'glass' || key === 'dglass' ? 'if(uIn>.5) discard;' : ''} ${key === 'glass' ? 'if(uOpen>.001&&abs(vL.x)<.84&&(vL.z>-1.2||abs(vL.x)>.70&&vL.z>-1.99)&&vL.z<.64&&vL.y>1.165&&uOpen>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;' : ''} ${key === 'black' ? 'if(uOpen>.001&&vL.w<.5&&vL.y>.5&&vL.y<1.175&&vL.z>-2.02&&(abs(vL.x)<.80&&vL.z<.70||abs(vL.x)<.835&&vL.z>-.63&&vL.z<.64)) discard;' : ''} // from the seat we look out through it
      ${key === 'niva' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,uRoof,uRoofK*step(1.925,vL.y));' : ''}
      vec3 l=vL.xyz, ln=normalize(vLN), an=abs(ln); float wh=vL.w, hy=(uCarInv*vec4(vWP,1.)).y; vec2 u=an.x>.6?l.zy:(an.y>.6?l.xz:l.xy);
      vec4 a=texture2D(tMudM,u*.37), b=texture2D(tSnowM,u*1.25+.3), f=texture2D(tMudM,u*1.9+.17);
      // spray fans out behind each wheel and climbs the tail
      float fan=smoothstep(1.05,.1,length((l.zy-vec2(l.z>0.?1.05:-1.72,.42))*vec2(.85,1.)))*step(.6,abs(l.x)), low=mix(smoothstep(1.02,.45,l.y)*.75+fan*.45+smoothstep(-1.7,-2.25,l.z)*smoothstep(1.3,.8,l.y)*.42,.72,wh);
      float d=smoothstep(.50,.95,a.b*.34+f.b*.20+low*.62-.08)*${dirt.toFixed(2)}*uDirtK, film=clamp(low*.9+.04,0.,1.)*${dirt.toFixed(2)}*.38*uDirtK;
      vec3 mud=mix(vec3(.070,.046,.030),vec3(.215,.158,.108),b.b*.6+f.b*.4);
      float sRustK=0.;
      // snow lies on the roof, the load and the ledges; the engine keeps the bonnet clear
      float cool=1.-smoothstep(.70,.82,l.z)*smoothstep(2.12,2.04,l.z), sn=uSnowy*clamp(smoothstep(.80,.96,ln.y)*smoothstep(.40,.50,a.b*.55+b.b*.45)*step(.8,l.y)*cool+smoothstep(.62,.80,b.b*.5+low*.42)*.35*step(l.y,.75),0.,1.)*${snow.toFixed(2)};
      ${rust ? `{ // rust eats in from the sills, the arches, the seams and the lip of the bonnet, and runs down from there
        vec4 r1=texture2D(tMudM,u*.83+.41), r2=texture2D(tSnowM,u*2.7+.13); float n=a.b*.30+r1.b*.42+r2.b*.28, arch=abs(length(vec2(abs(l.z)-1.36,l.y-.45))-.56), sd=step(.6,an.x);
        float m=max(smoothstep(.74,.48,l.y),smoothstep(.13,.02,arch)*sd*.95); m=max(m,smoothstep(1.93,2.07,l.z)*smoothstep(1.0,1.13,l.y)*.85); m=max(m,smoothstep(.10,.0,abs(l.y-1.215))*.62*step(l.z,.8)); m=max(m,smoothstep(.07,.0,min(abs(l.z-.72),abs(l.z+.62)))*step(l.y,1.2)*sd*.66); m=max(m,smoothstep(-1.95,-2.06,l.z)*smoothstep(.95,.78,l.y)*.85); m=max(m,smoothstep(1.90,1.97,l.y)*.50*(1.-step(.9,ln.y)));
        m=mix(m,.55,wh); float run=texture2D(tMudM,vec2(u.x*2.3,l.y*.16)).b*smoothstep(1.25,.95,l.y)*sd*(1.-wh), k=n+(m*.46*${rust.toFixed(2)}+run*.07)*uRustK-(1.-uRustK)*.12, hole=smoothstep(.80,.845,k), stain=smoothstep(.66,.84,k);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.57,.36),stain*.75); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.115,.040,.018),vec3(.34,.135,.045),smoothstep(.30,.70,r2.b*.6+f.b*.4)),hole); film=max(film,hole*.2); d=max(d*(1.-hole*.3),0.); sRustK=hole; }` : ''}
      vec3 base=mix(diffuseColor.rgb,vec3(.23,.185,.145),film); diffuseColor.rgb=mix(mix(base,mud,d),vec3(.82,.87,.94),sn);
      sRough=mix(mix(mix(roughness+film*.5,.95,sRustK),.92,d),.8,sn); sSnow=sn; sThin=.2; vec2 s=slope(texture2D(tMudN,u*.8))*.22*max(d*d,sn); sNrm=normalize(sNrm+vec3(s.x,s.y,s.x)*.6);
      ${key === 'glass' || key === 'dglass' ? `if(uWin>.001&&abs(vL.x)>.6&&vL.z>-.63&&vL.z<.10&&vL.y>1.2){ float top=mix(1.87,1.27,uWin); if(vL.y>top){ diffuseColor.rgb=mix(vec3(.020,.016,.013),vec3(.055,.040,.028),smoothstep(1.62,1.30,vL.y)); sRough=1.; sSnow=0.; } else if(vL.y>top-.014) diffuseColor.rgb=vec3(.20,.30,.28); } // the door glass wound down: the dark cabin behind it` : ''}
      sAO=mix(.30,1.,smoothstep(.25,.95,hy));
    }`,
  });
  return m;
}

// Smooth normals across soft edges, hard ones where faces meet at more than `deg`
export function crease(g, deg = 38) {
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = p.count, F = [], by = new Map(), lim = Math.cos(deg * Math.PI / 180), N = new Float32Array(n * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), key = i => Math.round(p.getX(i) * 2e3) + ',' + Math.round(p.getY(i) * 2e3) + ',' + Math.round(p.getZ(i) * 2e3);
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); const f = b.clone().cross(c), len = f.length(); f.divideScalar(len || 1); F.push({ f, len }); for (let k = 0; k < 3; k++) { const q = key(i + k); (by.get(q) || by.set(q, []).get(q)).push(F.length - 1); } }
  for (let i = 0; i < n; i++) { const me = F[(i / 3) | 0]; a.set(0, 0, 0); for (const j of by.get(key(i))) if (F[j].f.dot(me.f) > lim) a.addScaledVector(F[j].f, F[j].len); a.normalize(); N.set([a.x, a.y, a.z], i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
export function rbox(w, h, d, r = 0.04) { // rounded box
  const s = new THREE.Shape(), a = w / 2, b = h / 2, q = Math.min(r, a * 0.98, b * 0.98), e = Math.min(q, d / 2 * 0.98);
  s.moveTo(-a + q, -b + q); s.lineTo(a - q, -b + q); s.lineTo(a - q, b - q); s.lineTo(-a + q, b - q); s.closePath();
  return crease(new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * e), bevelThickness: e, bevelSize: q, bevelSegments: r < 0.03 ? 1 : 2, curveSegments: 1 }).translate(0, 0, -(d - 2 * e) / 2));
}
export function side(shape, w, bevel = 0.05, seg = 3) { // extrude a (z,y) silhouette across the car
  return crease(new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, w - 2 * bevel), bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 18 }).rotateY(-Math.PI / 2).translate(w / 2 - bevel, 0, 0));
}
export const poly = (pts, holes = []) => { const mk = (T2, P) => { if (P[1].length > 2 && P.at(-1).length === 2) P = [P.at(-1), ...P.slice(0, -1)]; /* an arc right after moveTo swallows the first point */ const s = new T2(); P.forEach((p, i) => p.length > 2 ? s.absarc(...p) : i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; }, s = mk(THREE.Shape, pts); s.holes = holes.map(h => mk(THREE.Path, h)); return s; };
export const label = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// what is seen when the back door is open
export function bootInside(t, plain) {
 // carpet, seat back, a blanket and a tool box; a little glow, because no lamp reaches in here
    const cloth = (c, e = 0.10) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, emissive: c, emissiveIntensity: e }), rug = cloth(0x6b5642), seat = cloth(0x8a5a38), wool = cloth(0xa8482f), wool2 = cloth(0xd8c39a), tin = cloth(0x3d6b78);
    t(rbox(0.68, 0.014, 0.92, 0.005), rug, 0, 0.80, -1.60); for (const s of [-1, 1]) { t(rbox(0.46, 0.014, 0.92, 0.005), rug, s * 0.578, 1.09, -1.60); t(rbox(0.012, 0.28, 0.90, 0.004), rug, s * 0.342, 0.94, -1.60); } t(rbox(0.68, 0.36, 0.014, 0.005), rug, 0, 0.97, -1.158);
    t(rbox(1.42, 0.46, 0.06, 0.03), seat, 0, 1.36, -1.20); for (const x of [-0.36, 0.36]) t(rbox(0.30, 0.18, 0.07, 0.035), seat, x, 1.68, -1.20); t(rbox(1.46, 0.10, 0.02, 0.008), rug, 0, 1.12, -1.17);
    t(rbox(0.34, 0.09, 0.42, 0.04), wool, 0.56, 1.14, -1.52); t(rbox(0.35, 0.05, 0.10, 0.02), wool2, 0.56, 1.165, -1.52); t(rbox(0.36, 0.15, 0.20, 0.02), tin, -0.56, 1.17, -1.44); t(rbox(0.16, 0.025, 0.03, 0.01), wool2, -0.56, 1.27, -1.44);
    t(rbox(0.26, 0.02, 0.06, 0.008), plain(0xfff0d0, 0xffdf9e, 1.6), 0, 1.945, -1.75);
}
// merges the parts, writes the coordinates of the paint shader, adds the beam and sets the size
export function finish({ root, body, wheels, spare, still }) {
  mergeStatic(body); mergeStatic(root); const small = new Set(still); root.traverse(o => { if (small.has(o.material)) o.castShadow = false; });
  root.updateMatrixWorld(true); const turn = new Set(); for (const w of wheels) w.steer.traverse(o => turn.add(o)); spare?.traverse(o => turn.add(o));
  root.traverse(o => {
    if (!o.isMesh || !o.material.userData.car) return; const g = o.geometry = o.geometry.clone(), p = g.attributes.position, q = g.attributes.normal, n = p.count, L = new Float32Array(n * 4), M = new Float32Array(n * 3), a = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < n; i++) { a.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); L.set([a.x, a.y, a.z, turn.has(o) ? 1 : 0], i * 4); a.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); M.set([a.x, a.y, a.z], i * 3); }
    g.setAttribute('aL', new THREE.BufferAttribute(L, 4)); g.setAttribute('aLN', new THREE.BufferAttribute(M, 3));
  });
  const spot = new THREE.SpotLight(0xffe6bf, 90, 85, 0.56, 0.7, 1.35); spot.position.set(0, 1.7, 2.2); spot.target.position.set(0, -0.2, 17); body.add(spot, spot.target);
  root.scale.setScalar(SIZE); return spot;
}

// The big orange one, sold at the car market (cars.js) the way its last owner left it
export function buildCar() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const paint = carMat({ color: 0xc7571a, roughness: 0.34, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.10 }, 'paint', { dirt: 0.92, phys: true, mirror: 0.045 });
  const black = carMat({ color: 0x141518, roughness: 0.66 }, 'black', { dirt: 0.75 }), gloss = carMat({ color: 0x0b0c0e, roughness: 0.30 }, 'gloss', { dirt: 0.6 });
  const metal = carMat({ color: 0x84888d, roughness: 0.36, metalness: 0.9 }, 'metal', { dirt: 0.6 }), rim = carMat({ color: 0x26282c, roughness: 0.42, metalness: 0.65 }, 'rim', { dirt: 0.75, snow: 0.6 });
  const glass = carMat({ color: 0x05070a, roughness: 0.05, metalness: 0 }, 'glass', { dirt: 0.24, snow: 0.25, mirror: 0.20 }), rubber = carMat({ color: 0x131313, roughness: 0.94 }, 'rubber', { dirt: 0.85, snow: 0.7 });
  const plain = (c, e, i, r = 0.22) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, roughness: r });
  const red = plain(0x6a0403, 0xff1804, 0.6), amber = plain(0xb85605, 0xff7a10, 0.22), lamp = plain(0xffffff, 0xfff0d8, 3.2), hook = carMat({ color: 0xd4480c, roughness: 0.5 }, 'hook', { dirt: 0.5, snow: 0.5 }), lens = plain(0x9aa4ad, 0xffffff, 0.05, 0.08);
  const add = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, p = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const cyl = (r, h, n = 18, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n), zc = (r, h, n, r2) => cyl(r, h, n, r2).rotateX(Math.PI / 2), xc = (r, h, n, r2) => cyl(r, h, n, r2).rotateZ(Math.PI / 2);
  const tube = (pts, r, m, n = 24, p = body) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.12), n, r, 8), m, 0, 0, 0, 0, 0, 0, p);
  // the back door swings on the right, with the window, the spare wheel and the ladder on it; trunk: what is seen when it is open
  const HX = -0.745, HZ = -2.06, tail = new THREE.Group(), trunk = new THREE.Group(); tail.position.set(HX, 0, HZ); body.add(tail, trunk); trunk.visible = false;
  const onTail = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => add(g, m, x - HX, y, z - HZ, rx, ry, rz, tail);
  // the doors hang on their front edge, as in the Niva
  const doors = {}; for (const s of [-1, 1]) { const d = doors[s] = new THREE.Group(); d.position.set(s * 0.87, 0, 0.72); body.add(d); } const onDoor = (s, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => add(g, m, x - s * 0.87, y, z - 0.72, rx, ry, rz, doors[s]), barM = plain(0xffffff, 0xfff4dc, 3.0);
  const bolt = new THREE.CylinderGeometry(0.011, 0.011, 0.012, 6).rotateZ(Math.PI / 2);
  const WF = 1.36, WR = -1.36, AR = 0.60, AY = 0.45, arc = (z, y) => { const c = Math.sqrt(AR * AR - (y - AY) ** 2), a = Math.atan2(y - AY, c); return [z, AY, AR, Math.PI - a, a, true]; }; // wheel opening, travelled from the rear to the front

  // Dark inner shell, then the painted panels on top with real gaps between them
  for (const s of [-1, 1]) add(side(poly([[-2.06, 0.62], arc(WR, 0.62), arc(WF, 0.62), [2.04, 0.62], [2.04, 1.10], [0.7, 1.15], [-1.15, 1.165], [-1.15, 1.08], [-2.06, 1.08]]), 0.485, 0.01, 1), black, s * 0.5875);
  add(side(poly([[-2.06, 0.62], [2.04, 0.62], [2.04, 1.10], [0.7, 1.15], [-1.15, 1.165], [-1.15, 0.79], [-2.06, 0.79]]), 0.70, 0.004, 1), black);
  add(rbox(1.0, 0.36, 3.9, 0.05), black, 0, 0.60, 0); for (const s of [-1, 1]) add(rbox(0.10, 0.13, 4.1, 0.02), black, s * 0.48, 0.47, 0);
  const G = 0.007, sill = 0.565, belt = 1.205;
  const panels = [
    [[0.72 + G, sill + 0.02], arc(WF, sill + 0.02), [2.085, sill + 0.09], [2.085, 1.12], [1.98, 1.165], [0.72 + G, belt]],
    [[-0.62 + G, sill], [0.72 - G, sill], [0.72 - G, belt], [-0.62 + G, belt]],
    [[-2.105, sill + 0.11], arc(WR, sill + 0.11).slice(0, 4).concat([Math.asin((sill - AY) / AR), true]), [-0.62 - G, sill], [-0.62 - G, belt], [-2.105, belt]],
  ];
  for (const s of [-1, 1]) {
    panels.forEach((p, i) => (i === 1 ? (...q) => onDoor(s, ...q) : add)(side(poly(p), 0.07, 0.016, 3), paint, s * 0.845));
    // crease line, handles, hinges, fuel flap
    for (const z of [-0.47]) { onDoor(s, rbox(0.012, 0.06, 0.20, 0.006), black, s * 0.882, 1.135, z); onDoor(s, rbox(0.030, 0.028, 0.17, 0.012), gloss, s * 0.900, 1.140, z); }
    for (const z of [0.725]) for (const y of [0.74, 1.02]) add(rbox(0.03, 0.055, 0.075, 0.010), gloss, s * 0.888, y, z);
    if (s > 0) add(xc(0.085, 0.014, 24), black, s * 0.884, 1.03, -1.86);
    // wide bolted flares, sill guard, step tube, flaps
    for (const z of [WF, WR]) {
      const o = AR + 0.115, out = [], a0 = -0.02; out.push([z - o, AY + 0.10], [z, AY, o, Math.PI - 0.14, 0.14, true], [z + o, AY + 0.10], [z + AR - 0.01, AY + 0.10], [z, AY, AR - 0.01, 0.16, Math.PI - 0.16, false], [z - AR + 0.01, AY + 0.10]);
      add(side(poly(out), 0.17, 0.028, 3), black, s * 0.925); for (let k = 0; k < 9; k++) { const a = 0.32 + k / 8 * (Math.PI - 0.64), R = AR + 0.055; add(bolt, metal, s * 1.012, AY + Math.sin(a) * R, z + Math.cos(a) * R); }
      add(side(poly([[z - AR, AY + 0.1], [z, AY, AR, Math.PI - 0.17, 0.17, true], [z + AR - 0.03, AY + 0.1], [z, AY, AR - 0.03, 0.17, Math.PI - 0.17, false]]), 0.55, 0.004, 1), black, s * 0.62);
      add(new THREE.BoxGeometry(0.30, 0.30, 0.014), black, s * 0.82, 0.42, z - 0.63, 0.06);
    }
    add(rbox(0.09, 0.10, 1.42, 0.02), black, s * 0.865, 0.535, 0.0); tube([[s * 0.80, 0.46, 0.68], [s * 0.985, 0.43, 0.56], [s * 0.985, 0.43, -0.56], [s * 0.80, 0.46, -0.68]], 0.036, gloss, 30); for (const z of [0.36, -0.02, -0.40]) add(rbox(0.14, 0.018, 0.24, 0.006), black, s * 0.965, 0.468, z);
    // mirrors
    { const m = tube([[s * 0.80, 1.27, 0.60], [s * 0.93, 1.30, 0.62], [s * 1.00, 1.36, 0.63]], 0.017, black, 8); m.position.set(-s * 0.87, 0, -0.72); doors[s].add(m); } onDoor(s, rbox(0.19, 0.20, 0.10, 0.035), gloss, s * 1.05, 1.42, 0.63); onDoor(s, rbox(0.155, 0.16, 0.01, 0.004), glass, s * 1.05, 1.42, 0.576);
  }

  // Bonnet with a raised centre, vents and catches; scuttle below the screen
  const hood = poly([[0.80, 1.19], [0.80, 1.262], [1.30, 1.258], [1.86, 1.225], [2.04, 1.175], [2.08, 1.12]]);
  add(side(hood, 1.60, 0.028, 3), paint); add(side(poly([[0.92, 1.22], [0.98, 1.305], [1.55, 1.292], [1.90, 1.245], [1.98, 1.20]]), 0.86, 0.03, 3), paint);
  for (const s of [-1, 1]) { add(rbox(0.20, 0.012, 0.34, 0.005), black, s * 0.27, 1.306, 1.26, 0.03); for (let k = 0; k < 4; k++) add(rbox(0.18, 0.014, 0.022, 0.005), gloss, s * 0.27, 1.314, 1.14 + k * 0.08, 0.3); add(rbox(0.05, 0.03, 0.09, 0.01), gloss, s * 0.70, 1.245, 1.92, 0.12); add(rbox(0.10, 0.045, 0.15, 0.018), amber, s * 0.79, 1.215, 1.90, 0.10); }
  add(rbox(1.44, 0.05, 0.16, 0.015), black, 0, 1.235, 0.76);

  // Face: slatted grille, round lamps in deep bezels, badge
  add(rbox(1.72, 0.40, 0.09, 0.05), gloss, 0, 0.965, 2.065);
  for (let k = 0; k < 4; k++) add(rbox(0.80, 0.030, 0.05, 0.010), black, 0, 0.855 + k * 0.072, 2.112); for (let k = -4; k <= 4; k++) add(rbox(0.016, 0.27, 0.03, 0.006), black, k * 0.092, 0.965, 2.108);
  const badge = new THREE.MeshStandardMaterial({ roughness: 0.4, map: label(512, 96, (c, w, h) => { c.fillStyle = '#0e0f11'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9edf0'; c.font = '800 78px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '26px'; c.fillText('ZİRVƏ', w / 2 + 12, h / 2 + 4); }) });
  add(new THREE.PlaneGeometry(0.50, 0.075), badge, 0, 0.965, 2.139);
  for (const s of [-1, 1]) {
    add(zc(0.176, 0.07, 32), black, s * 0.625, 0.975, 2.095); add(new THREE.TorusGeometry(0.150, 0.020, 10, 36), metal, s * 0.625, 0.975, 2.132); add(zc(0.142, 0.02, 32), lens, s * 0.625, 0.975, 2.124); add(new THREE.TorusGeometry(0.118, 0.010, 8, 36), lamp, s * 0.625, 0.975, 2.138); add(zc(0.062, 0.03, 20), lamp, s * 0.625, 0.975, 2.134);
    add(rbox(0.05, 0.16, 0.03, 0.01), amber, s * 0.825, 0.965, 2.108);
  }

  // Steel front bumper with a winch, hoop, spots and orange shackles
  const wing = new THREE.Shape(); [[-0.93, -0.15], [-0.93, -0.02], [-0.60, 0.13], [0.60, 0.13], [0.93, -0.02], [0.93, -0.15]].forEach((p, i) => i ? wing.lineTo(...p) : wing.moveTo(...p)); wing.closePath();
  add(crease(new THREE.ExtrudeGeometry(wing, { depth: 0.16, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2 }).rotateX(Math.PI / 2)), black, 0, 0.735, 2.20);
  add(rbox(0.80, 0.055, 0.15, 0.015), black, 0, 0.745, 2.30); add(rbox(1.05, 0.10, 0.03, 0.01), black, 0, 0.53, 2.24, -0.6); add(rbox(0.9, 0.02, 0.5, 0.01), metal, 0, 0.44, 2.05, 0.35);
  add(xc(0.055, 0.30, 20), metal, 0, 0.815, 2.27); for (let k = -5; k <= 5; k++) add(new THREE.TorusGeometry(0.058, 0.010, 6, 18).rotateY(Math.PI / 2), hook, k * 0.024, 0.815, 2.27); for (const s of [-1, 1]) add(rbox(0.13, 0.15, 0.16, 0.03), gloss, s * 0.225, 0.82, 2.27); add(rbox(0.22, 0.06, 0.03, 0.01), metal, 0, 0.665, 2.352);
  tube([[-0.50, 0.75, 2.26], [-0.47, 1.05, 2.25], [-0.36, 1.135, 2.24], [0.36, 1.135, 2.24], [0.47, 1.05, 2.25], [0.50, 0.75, 2.26]], 0.026, gloss, 40);
  for (const s of [-1, 1]) { add(zc(0.075, 0.06, 24), gloss, s * 0.20, 1.215, 2.24); add(zc(0.064, 0.02, 24), lens, s * 0.20, 1.215, 2.268); add(rbox(0.05, 0.10, 0.09, 0.012), black, s * 0.62, 0.64, 2.345); add(new THREE.TorusGeometry(0.044, 0.014, 8, 18), hook, s * 0.62, 0.595, 2.40, 0, Math.PI / 2); add(rbox(0.16, 0.06, 0.02, 0.01), lens, s * 0.76, 0.655, 2.255, 0, s * 0.45); }

  // Cabin: dark glass core behind painted frames with cut windows
  const lean = y => 0.8775 - 0.045 * y; // half width of the cabin at height y
  { const g = side(poly([[-1.16, 1.17], [-1.16, 1.94], [0.16, 1.95], [0.62, 1.18]]), 1.50, 0.004, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) / 0.75 * (lean(p.getY(i)) - 0.032)); g.computeVertexNormals(); add(g, glass); }
  const frame = poly([[-2.10, 1.19], [-2.055, 1.90], [-2.00, 1.975], [0.13, 1.985], [0.235, 1.94], [0.70, 1.19], [0.600, 1.19], [0.195, 1.905], [-0.632, 1.905], [-0.632, 1.19]], [[[-1.94, 1.275], [-0.76, 1.275], [-0.76, 1.84], [-1.905, 1.84]]].map(h => h.reverse()));
  const W2 = [[-0.55, 1.275], [0.500, 1.275], [0.160, 1.86], [-0.55, 1.86]], dframe = poly([[-0.622, 1.192], [0.590, 1.192], [0.189, 1.896], [-0.622, 1.896]], [[...W2].reverse()]), pane = carMat({ color: 0x05070a, roughness: 0.05, metalness: 0 }, 'dglass', { dirt: 0.24, snow: 0.25, mirror: 0.20 });
  for (const s of [-1, 1]) {
    add(side(frame, 0.085, 0.018, 3), paint, s * 0.835, 0, 0, 0, 0, s * 0.045); add(side(poly([[-2.0, 1.18], [-1.97, 1.92], [-1.14, 1.93], [-1.14, 1.18]]), 0.02, 0.002, 1), glass, s * 0.8355, 0, 0, 0, 0, s * 0.045);
    onDoor(s, side(dframe, 0.080, 0.014, 2), paint, s * 0.835, 0, 0, 0, 0, s * 0.045); onDoor(s, side(poly([[-0.57, 1.26], [0.52, 1.26], [0.17, 1.875], [-0.57, 1.875]]), 0.02, 0.002, 1), pane, s * 0.825, 0, 0, 0, 0, s * 0.045);
    for (const z of [-0.70]) add(rbox(0.024, 0.655, 0.118, 0.008), gloss, s * lean(1.5625), 1.5625, z, 0, 0, s * 0.045); // full-height posts over the painted ones
    add(rbox(0.02, 0.030, 1.42, 0.008), black, s * lean(1.225), 1.225, -1.34); onDoor(s, rbox(0.02, 0.030, 1.20, 0.008), black, s * lean(1.225), 1.225, -0.01);
    tube([[s * 0.815, 2.0, -2.0], [s * 0.80, 2.02, -1.9], [s * 0.80, 2.025, 0.02], [s * 0.80, 1.96, 0.25]], 0.014, black, 20);
  }
  const screen = (w, h, m) => { const q = new THREE.Shape(); q.moveTo(-w / 2, -h / 2); q.lineTo(w / 2, -h / 2); q.lineTo(w / 2 - 0.05, h / 2); q.lineTo(-w / 2 + 0.05, h / 2); q.closePath(); const e = new THREE.Path(); e.moveTo(-w / 2 + m, -h / 2 + m); e.lineTo(-w / 2 + m + 0.04, h / 2 - m); e.lineTo(w / 2 - m - 0.04, h / 2 - m); e.lineTo(w / 2 - m, -h / 2 + m); e.closePath(); q.holes = [e]; return crease(new THREE.ExtrudeGeometry(q, { depth: 0.03, bevelThickness: 0.012, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 2 }).translate(0, 0, -0.015)); };
  add(screen(1.60, 0.90, 0.085), paint, 0, 1.585, 0.445, -0.555); add(screen(1.42, 0.735, 0.03), black, 0, 1.585, 0.452, -0.555);
  onTail(rbox(1.50, 0.78, 0.05, 0.02), paint, 0, 1.58, -2.045, 0.06); onTail(rbox(1.24, 0.52, 0.03, 0.012), black, 0, 1.60, -2.072, 0.06); onTail(rbox(1.18, 0.46, 0.03, 0.010), glass, 0, 1.60, -2.082, 0.06); onTail(rbox(1.18, 0.46, 0.02, 0.008), glass, 0, 1.60, -2.012, 0.06); onTail(rbox(1.10, 0.48, 0.02, 0.008), black, 0, 0.90, -2.058); onTail(rbox(0.40, 0.014, 0.014, 0.004), black, 0.18, 1.43, -2.11, 0.06, 0, 0.5);
  // roof skin with ribs
  add(rbox(1.56, 0.055, 2.18, 0.025), gloss, 0, 1.985, -0.94); for (let k = -3; k <= 3; k++) add(rbox(0.07, 0.016, 1.95, 0.007), gloss, k * 0.20, 2.014, -0.95);

  // Tail: panel, lamps, plate, ladder, bumper
  onTail(rbox(1.204, 0.60, 0.05, 0.02), paint, 0, 0.90, -2.09); for (const s of [-1, 1]) add(rbox(0.222, 0.60, 0.05, 0.02), paint, s * 0.719, 0.90, -2.09); onTail(rbox(0.05, 0.05, 0.03, 0.01), gloss, 0.54, 1.12, -2.125); for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.010, 0.56, 0.006), black, s * 0.605, 0.90, -2.115);
  for (const s of [-1, 1]) { add(rbox(0.17, 0.37, 0.06, 0.02), gloss, s * 0.745, 0.945, -2.115); add(rbox(0.13, 0.155, 0.03, 0.012), red, s * 0.745, 1.035, -2.148); add(rbox(0.13, 0.065, 0.03, 0.010), amber, s * 0.745, 0.915, -2.148); add(rbox(0.13, 0.065, 0.03, 0.010), lens, s * 0.745, 0.835, -2.148); add(rbox(0.05, 0.12, 0.10, 0.012), black, s * 0.60, 0.60, -2.35); add(new THREE.TorusGeometry(0.044, 0.014, 8, 18), hook, s * 0.60, 0.565, -2.41, 0, Math.PI / 2); add(rbox(0.13, 0.04, 0.02, 0.008), red, s * 0.80, 0.645, -2.33); }
  add(rbox(1.84, 0.19, 0.22, 0.03), black, 0, 0.63, -2.22); add(rbox(0.9, 0.012, 0.16, 0.004), metal, 0, 0.729, -2.22);
  const plate = new THREE.MeshStandardMaterial({ roughness: 0.5, map: label(512, 112, (c, w, h) => { c.fillStyle = '#e9ebe8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#16181a'; c.lineWidth = 7; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#16181a'; c.font = '700 84px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('10 – QR – 044', w / 2, h / 2 + 5); }) });
  add(new THREE.PlaneGeometry(0.50, 0.11), plate, -0.36, 0.635, -2.334, 0, Math.PI); add(new THREE.PlaneGeometry(0.46, 0.10), plate, 0, 0.56, 2.292, -0.6);
  for (const x of [0.36, 0.63]) {
    tube([[x, 0.72, -2.19], [x, 1.20, -2.175], [x, 1.90, -2.135], [x, 1.965, -2.125]].map(([a, b, c]) => [a - HX, b, c - HZ]), 0.014, gloss, 24, tail);
    for (const [y, z0, z1] of [[0.80, -2.10, -2.19], [1.27, -2.07, -2.175], [1.90, -2.03, -2.140]]) onTail(rbox(0.030, 0.034, z0 - z1, 0.006), gloss, x, y, (z0 + z1) / 2);
  }
  for (let k = 0; k < 5; k++) onTail(xc(0.012, 0.27, 8), gloss, 0.495, 0.95 + k * 0.225, -2.183 + k * 0.011);
  tube([[0.52, 0.40, -1.7], [0.55, 0.40, -2.1], [0.60, 0.39, -2.33]], 0.034, metal, 10); add(rbox(0.7, 0.24, 0.5, 0.05), black, 0, 0.46, -1.75);

  // Roof rack and its load
  const ry = 2.115;
  for (const s of [-1, 1]) { for (const y of [0, 0.13]) add(zc(0.017, 2.12, 10), black, s * 0.735, ry + y, -0.92); for (const z of [-1.95, -1.42, -0.90, -0.38, 0.12]) { add(cyl(0.013, 0.14, 8), black, s * 0.735, ry + 0.065, z); } for (const z of [-1.7, -0.9, -0.1]) add(rbox(0.05, 0.11, 0.07, 0.012), black, s * 0.735, ry - 0.06, z); }
  for (const z of [-1.98, 0.14]) for (const y of [0, 0.13]) add(xc(0.017, 1.48, 10), black, 0, ry + y, z); for (let i = 0; i < 9; i++) add(rbox(1.46, 0.020, 0.075, 0.006), black, 0, ry - 0.005, -1.86 + i * 0.235);
  const canvas = carMat({ color: 0x4a4b34, roughness: 0.96 }, 'canvas', { dirt: 0.4 }), box = carMat({ color: 0x1d2024, roughness: 0.62 }, 'box', { dirt: 0.4 }), can = carMat({ color: 0x9c2c10, roughness: 0.48 }, 'can', { dirt: 0.4 });
  const chest = (x, z, w, h, d) => { add(rbox(w, h * 0.72, d, 0.025), box, x, ry + 0.02 + h * 0.36, z); add(rbox(w + 0.03, h * 0.28, d + 0.03, 0.03), box, x, ry + 0.02 + h * 0.86, z); for (const o of [-0.28, 0.28]) { add(rbox(0.035, h * 0.98, d + 0.05, 0.01), gloss, x + o * w, ry + 0.02 + h * 0.5, z); add(rbox(0.06, 0.07, 0.02, 0.006), metal, x + o * w, ry + 0.02 + h * 0.70, z - d / 2 - 0.02); } };
  chest(0.33, -1.42, 0.66, 0.30, 0.86); chest(0.36, -0.52, 0.58, 0.24, 0.62);
  add(xc(0.125, 1.24, 20), canvas, -0.02, ry + 0.135, -0.03); for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.128, 0.012, 6, 20).rotateY(Math.PI / 2), black, s * 0.36, ry + 0.135, -0.03); add(rbox(0.52, 0.20, 0.60, 0.085), canvas, -0.36, ry + 0.115, -0.62);
  for (const z of [-1.18, -1.38]) { add(rbox(0.33, 0.44, 0.165, 0.035), can, -0.46, ry + 0.235, z); add(rbox(0.22, 0.30, 0.172, 0.02), can, -0.46, ry + 0.225, z); for (const o of [-0.07, 0, 0.07]) add(rbox(0.018, 0.018, 0.15, 0.006), can, -0.46 + o, ry + 0.475, z); add(cyl(0.028, 0.04, 12), gloss, -0.34, ry + 0.475, z); }
  // recovery boards on the right side, shovel on the left
  for (const o of [0, 0.035]) { add(rbox(0.026, 0.25, 1.06, 0.010), hook, -0.768 - o, ry + 0.13, -0.98); for (let k = 0; k < 9; k++) for (const y of [-0.06, 0.06]) if (o) add(rbox(0.018, 0.055, 0.045, 0.008), hook, -0.80 - o - 0.014, ry + 0.13 + y, -1.40 + k * 0.105); }
  add(zc(0.015, 1.05, 10), canvas, 0.785, ry + 0.17, -0.80); add(rbox(0.018, 0.13, 0.22, 0.008), gloss, 0.785, ry + 0.15, -1.42); add(rbox(0.03, 0.10, 0.03, 0.01), black, 0.785, ry + 0.17, -0.27);
  // light bar, snorkel, antenna
  add(rbox(1.16, 0.10, 0.08, 0.025), gloss, 0, 2.115, 0.235); for (let i = 0; i < 10; i++) add(rbox(0.094, 0.064, 0.02, 0.006), i % 3 ? lens : barM, -0.486 + i * 0.108, 2.115, 0.272); for (const s of [-1, 1]) add(rbox(0.03, 0.12, 0.06, 0.01), black, s * 0.60, 2.075, 0.225);
  tube([[-0.86, 1.10, 1.02], [-0.885, 1.20, 0.92], [-0.862, 1.30, 0.735], [-0.83, 1.70, 0.475], [-0.815, 2.00, 0.29], [-0.815, 2.12, 0.27]], 0.034, black, 30); add(rbox(0.095, 0.13, 0.13, 0.03), black, -0.815, 2.165, 0.285); add(rbox(0.07, 0.10, 0.01, 0.004), gloss, -0.815, 2.165, 0.352);
  tube([[0.74, 1.26, 1.05], [0.75, 1.75, 0.98], [0.76, 2.45, 0.82]], 0.0045, black, 10); add(cyl(0.018, 0.06, 10), black, 0.74, 1.28, 1.05);
  for (const z of [WF, WR]) { add(xc(0.055, 1.44, 12), black, 0, LR, z, 0, 0, 0, root); add(new THREE.SphereGeometry(0.15, 14, 10), black, 0.12, LR, z, 0, 0, 0, root); for (const s of [-1, 1]) { tube([[s * 0.52, 0.45, z - 0.02], [s * 0.46, 0.95, z - 0.10]], 0.036, hook, 4); add(rbox(0.05, 0.05, 0.70, 0.015), black, s * 0.42, 0.42, z + (z > 0 ? -0.40 : 0.40)); } }

  // Wheels: rounded carcass, blocks in three rows that wrap over the shoulder, white lettering, bead-lock rim
  const tyreG = crease(new THREE.LatheGeometry([[0.245, -0.135], [0.262, -0.158], [0.31, -0.170], [0.36, -0.166], [0.395, -0.148], [0.412, -0.115], [0.416, 0], [0.412, 0.115], [0.395, 0.148], [0.36, 0.166], [0.31, 0.170], [0.262, 0.158], [0.245, 0.135]].map(p => new THREE.Vector2(...p)), 44).rotateZ(Math.PI / 2), 50);
  const block = (w, h, d, t = 0.75) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * t); p.setZ(i, p.getZ(i) * t); } return g.toNonIndexed(); };
  const tread = [], put = (g, x, y, rz, ry, a) => { const o = new THREE.Mesh(g); o.position.set(x, y, 0); o.rotation.set(0, ry, rz); o.updateMatrix(); const m = new THREE.Matrix4().makeRotationX(a).multiply(o.matrix); const q = g.clone().applyMatrix4(m); tread.push(q); };
  const inner = block(0.082, 0.042, 0.074), shoulder = block(0.088, 0.048, 0.060, 0.82), lug = block(0.020, 0.075, 0.046, 0.9), NB = 22;
  for (let i = 0; i < NB; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0.5 : 0)) / NB * 6.28318; put(inner, s * 0.050, 0.428, 0, s * 0.42, a); put(shoulder, s * 0.128, 0.418, -s * 0.30, -s * 0.12, a + 0.14); put(lug, s * 0.168, 0.362, -s * 0.16, 0, a + (i % 2 ? 0.14 : 0.10)); }
  const treadG = (() => { const P = [], N = []; for (const q of tread) { q.computeVertexNormals(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; })();
  const wall = new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: label(1024, 1024, (c, w) => { c.translate(w / 2, w / 2); c.fillStyle = 'rgba(214,212,204,.88)'; c.font = '800 74px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const R = w / 2 * 0.86; for (const [t, o] of [['QARLIDAĞ', -1.571], ['PALÇIQ M/T', 1.571]]) for (let i = 0; i < t.length; i++) { c.save(); c.rotate(o + (i - (t.length - 1) / 2) * 0.128 + 1.571); c.fillText(t[i], 0, -R); c.restore(); } }) });
  const wallG = new THREE.RingGeometry(0.275, 0.355, 40, 1); { const p = wallG.attributes.position, u = wallG.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 0.365 / 2 + 0.5, p.getY(i) / 0.365 / 2 + 0.5); }
  const makeWheel = () => {
    const g = new THREE.Group(), A = (q, m, ...r) => add(q, m, ...[...r, 0, 0, 0, 0, 0, 0].slice(0, 6), g); A(tyreG, rubber); A(treadG, rubber);
    A(new THREE.CylinderGeometry(0.248, 0.248, 0.27, 36, 1, true).rotateZ(Math.PI / 2), rim); A(xc(0.247, 0.02, 32), black);
    for (const s of [-1, 1]) {
      A(new THREE.TorusGeometry(0.248, 0.020, 8, 40).rotateY(Math.PI / 2), rim, s * 0.150); A(new THREE.TorusGeometry(0.222, 0.012, 6, 36).rotateY(Math.PI / 2), metal, s * 0.142); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28318; A(bolt, metal, s * 0.170, Math.cos(a) * 0.248, Math.sin(a) * 0.248); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28318; A(rbox(0.032, 0.165, 0.052, 0.012), rim, s * 0.100, Math.cos(a) * 0.142, Math.sin(a) * 0.142, a, 0, s * -0.16); }
      A(xc(0.074, 0.06, 24), rim, s * 0.088); A(xc(0.040, 0.05, 20), gloss, s * 0.120); A(xc(0.028, 0.02, 6), metal, s * 0.148); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28318; A(bolt, metal, s * 0.122, Math.cos(a) * 0.056, Math.sin(a) * 0.056); }
      const t = new THREE.Mesh(wallG, wall); t.position.x = s * 0.1735; t.rotation.y = s * Math.PI / 2; g.add(t);
    }
    return mergeStatic(g);
  };
  const wheels = AX.map(([sx, fz]) => { const steer = new THREE.Group(), spin = makeWheel(); steer.add(spin); steer.position.set(sx * LT, LR, fz * LB / 2); root.add(steer); return { steer, spin, y: 0 }; });
  const spare = makeWheel(); spare.position.set(-0.14 - HX, 1.17, -2.31 - HZ); spare.rotation.y = Math.PI / 2; tail.add(spare); onTail(rbox(0.12, 0.12, 0.16, 0.02), black, -0.14, 1.17, -2.15);
  bootInside((g, m, x, y, z, rx, ry, rz) => add(g, m, x, y, z, rx, ry, rz, trunk), plain); mergeStatic(trunk); mergeStatic(tail); mergeStatic(doors[1]); mergeStatic(doors[-1]);
  const spot = finish({ root, body, wheels, spare, still: [metal, hook, lens, lamp, barM, amber, red, badge, plate, wall, canvas, can] });
  // only its paint can be changed: everything else is on it already
  const mods = (M, car) => { paint.color.setHex(M.color === 'narinci' ? 0xc7571a : COLORS[M.color]); rim.color.setHex(M.rim === 'qara' ? 0x26282c : RIMS[M.rim]); if (car) { car.k = car.kx = 1; car.big = 1; } };
  return { paint, root, body, wheels, red, spot, tail, trunk, doors, mods, bulb: v => { lamp.emissiveIntensity = v; }, camp() {}, all() {}, extra: (f, b) => { barM.emissiveIntensity = b; }, lift: e => { tail.rotation.y = e * 1.72; } };
}

// ---------- Physics ----------
export class Car {
  constructor(model) { this.m = model; this.k = 1; this.kx = 1; this.big = 0; this.bog = 0; this.flat = 0; this.pull = null; this.out = false; this.power = 1; this.load = 0; this.drift = 0; this.wind = 0; this.up = new THREE.Vector3(0, 1, 0); this.q = {}; this.prev = new THREE.Matrix4(); this.reset(0); }
  reset(i, dir = 1) {
    this.x = T.RX[i]; this.z = T.RZ[i]; this.yaw = Math.atan2(T.TX[i] * dir, T.TZ[i] * dir);
    this.bog = 0; this.pull = null; this.vx = this.vz = this.vy = this.r = 0; this.y = T.surface(this.x, this.z); this.steer = 0; this.spin = 0; this.roll = this.pitch = this.rollV = this.pitchV = 0;
    this.air = 0; this.slip = 0; this.hit = 0; this.idx = i; this.off = 0; this.drive = 0; this.bump = 0; this.deep = 0; this.ice = false; this.vf = this.vl = 0; this.gy = undefined; this.snowy = T.snowAt(this.x, this.z); this.up.set(0, 1, 0); this.sync(1);
  }
  // stands in the parking bay of a place
  park(b) { this.x = b.x; this.z = b.z; this.y = T.surface(b.x, b.z); this.gy = undefined; this.sync(1); }
  get speed() { return Math.hypot(this.vx, this.vz); }
  // what the winch hooks on: a tree beyond the road, or else a stake on its far edge
  anchor() {
    const q = T.nearest(this.x, this.z), rx = T.RX[q.i] - this.x, rz = T.RZ[q.i] - this.z, d = Math.hypot(rx, rz) || 1, ux = rx / d, uz = rz / d; let best = null, top = 0.93;
    for (const a of [-18, 0, 18]) for (const b of [-18, 0, 18]) near(this.x + a, this.z + b, o => { const x = o.x - this.x, z = o.z - this.z, D = Math.hypot(x, z), k = (x * ux + z * uz) / D; if (!o.car && o.r < 0.7 && D > d + 3 && D < 30 && k > top) { top = k; best = { x: o.x, z: o.z, tree: true }; } });
    return best || { x: this.x + ux * (d + 5), z: this.z + uz * (d + 5), tree: false };
  }
  step(dt, inp) {
    const big = this.big + (this.plus || 0); // what the car itself adds to its tyres in deep snow
    if (this.pull) { inp = { gas: 0, brake: 0, steer: 0, hand: false }; this.bog = 0; this.vx = this.pull[0]; this.vz = this.pull[1]; this.r = 0; }
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), q = T.nearest(this.x, this.z, this.q), G = 9.81;
    let vf = this.vx * s + this.vz * c, vl = this.vx * c - this.vz * s;
    const sp = Math.hypot(vf, vl), snowy = T.snowAt(this.x, this.z), ice = q.d < 1e8 && this.y < 0.03 && T.lakeDist(this.x, this.z) < 1.5;
    const deep = T.bayAt(this.x, this.z, 0.6) ? 0 : smooth(4.4, 6.5, q.d);
    this.off = q.d; this.idx = q.i; this.ice = ice; this.snowy = snowy; this.deep = ice ? 0 : deep;
    let mu = ice ? this.tyres ? 0.76 : 0.62 : lerp(lerp(this.big < 0 ? 1.08 : 1.02, (this.tyres ? 1.02 : 0.92) + (this.big < 0 ? 0.05 : 0), snowy), clamp((this.tyres ? 0.86 : 0.72) + big * 0.05), deep) * (1 - 0.10 * this.drift) * (1 - (this.wet || 0));
    if (this.flat) mu *= 0.86;
    // left standing in deep snow the car sinks; very big tyres carry it
    if (deep < 0.4 || ice) this.bog = 0; else if (sp > 3) this.bog = Math.max(0, this.bog - dt * 0.6); else if (!this.out && !this.pull && deep > 0.7 && sp < 1.2 && big < 2 && this.air < 0.1) this.bog = Math.min(1, this.bog + dt / (big >= 1 ? 10 : 4.5));
    // steering: lighter lock at speed, plus a gentle nudge into the slide
    const lock = 0.60 / (1 + sp * 0.038), drift = sp > 4 && vf > 0 ? Math.atan2(vl, vf) : 0;
    const want = clamp(inp.steer * lock + drift * 0.55 + (this.flat ? AX[this.flat - 1][0] * 0.045 * Math.min(1, sp / 8) : 0), -0.62, 0.62);
    this.steer += clamp(want - this.steer, -3.4 * dt, 3.4 * dt);
    const ground = this.air < 0.06 ? 1 : 0, gN = G * ground;
    const den = Math.max(Math.abs(vf), 2.5), sg = vf < -0.5 ? -1 : 1, hl = BASE / 2;
    const af = Math.atan2(vl + hl * this.r, den) - this.steer * sg, ar = Math.atan2(vl - hl * this.r, den);
    const tyre = a => Math.sin(1.45 * Math.atan(7.5 * a));
    // drive and brakes
    let fx = 0;
    if (inp.gas > 0) fx += inp.gas * this.power / (1 + this.load) / (1 + 0.04 * Math.max(0, this.big)) * Math.min(5.6, 118 / Math.max(6, Math.abs(vf))) * (vf > (this.top || 28) ? 0 : 1);
    if (inp.brake > 0) fx += vf > 1 ? -inp.brake * 8.5 : -inp.brake * (vf > -7 ? 3.6 * this.power : 0);
    if (this.bog > 0) fx *= this.bog > 0.97 ? 0 : 1 - this.bog * 0.6;
    fx = clamp(fx, -mu * G * 0.95, mu * G * 0.95) * ground;
    const ell = Math.sqrt(Math.max(0.2, 1 - (fx / (mu * G)) ** 2 * 0.75));
    let ff = -mu * gN * 0.5 * tyre(af) * ell * 1.04, fr = -mu * gN * 0.5 * tyre(ar) * ell * 1.08;
    if (inp.hand) { fr *= 0.36; if (Math.abs(vf) > 0.5) fx -= Math.sign(vf) * 3.6 * ground; }
    const drag = 0.0024 * sp + 0.10 / Math.max(1, sp) * 2 + (0.05 + deep * (0.13 + 0.10 * snowy) * (1 - 0.2 * big) + this.drift * 0.05 + (this.flat ? 0.09 : 0)) * ground * (ice ? 0.3 : 1);
    let axf = fx - vf * drag, axl = (ff * Math.cos(this.steer) + fr) - vl * drag;
    // slope
    const u = this.up; axf += G * (u.x * s + u.z * c) * ground * 0.85; axl += G * (u.x * c - u.z * s) * ground * 0.85;
    if (this.wind && sp > 2) { const g = this.wind * 0.13 * (0.6 + 0.6 * Math.sin(TIME.value * 0.7) * Math.sin(TIME.value * 1.9)); axl += g * (0.9 * c - 0.42 * s) * ground; }
    if (sp < 0.6 && !inp.gas && !inp.brake) { axf = -vf * 6; axl = -vl * 6; }
    this.r += (hl * ff * Math.cos(this.steer) - hl * fr) / (2.15 * SIZE) * dt;
    this.r *= 1 - (0.9 * ground) * dt;
    if (sp < 4) { const k = (1 - sp / 4) * Math.min(1, dt * 14) * ground; this.r += (vf * Math.tan(this.steer) / BASE - this.r) * k; vl -= vl * k; }
    vf += axf * dt; vl += axl * dt; this.yaw += this.r * dt;
    this.vx = vf * s + vl * c; this.vz = vf * c - vl * s;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.drive = fx; this.slip = Math.abs(vl) + (inp.hand ? Math.abs(vf) * 0.3 : 0) + (inp.gas && sp < 9 ? (9 - sp) * 0.35 : 0);
    // spring-damped lean
    const tr = clamp(axl * 0.011, -0.12, 0.12), tp = clamp(-axf * 0.009, -0.09, 0.09);
    this.rollV += ((tr - this.roll) * 90 - this.rollV * 11) * dt; this.pitchV += ((tp - this.pitch) * 90 - this.pitchV * 11) * dt;
    this.roll += this.rollV * dt; this.pitch += this.pitchV * dt;
    // solid objects
    this.hit = Math.max(0, this.hit - dt * 3);
    for (const e of [1.05, -1.05]) near(this.x, this.z, o => {
      const cx = this.x + Math.sin(this.yaw) * e, cz = this.z + Math.cos(this.yaw) * e, dx = cx - o.x, dz = cz - o.z, d = Math.hypot(dx, dz), R = o.r + 0.90;
      if (d >= R || d < 1e-4) return;
      const nx = dx / d, nz = dz / d, vn = this.vx * nx + this.vz * nz; this.x += nx * (R - d); this.z += nz * (R - d);
      if (vn < 0) { this.vx -= nx * vn * 1.35; this.vz -= nz * vn * 1.35; this.vx *= 0.86; this.vz *= 0.86; this.r += (Math.sin(this.yaw) * nz - Math.cos(this.yaw) * nx) * -e * vn * -0.10; this.hit = Math.max(this.hit, clamp(-vn / 10)); }
    });
    // ride height, jumps
    const S = Math.sin(this.yaw), C = Math.cos(this.yaw), h = []; let sum = 0;
    for (const [sx, fz] of AX) { const y = T.surface(this.x + C * sx * TRACKW + S * fz * hl, this.z - S * sx * TRACKW + C * fz * hl); h.push(y); sum += y; }
    const gy = sum / 4, gv = clamp((gy - (this.gy ?? gy)) / dt, -14, 14); this.gy = gy;
    this.vy -= G * dt; const ny = this.y + this.vy * dt;
    if (ny <= gy || (ny - gy < 0.05 && gv - this.vy > -0.4)) {
      if (this.air > 0.25) { this.rollV += (Math.random() - 0.5); this.pitchV += 1.1; this.bump = 1; }
      this.y = gy; this.vy = lerp(this.vy, gv, 0.35); if (this.vy < gv - 3) this.vy = gv;
    } else this.y = ny;
    this.air = this.y - gy; this.h = h;
    const n = new THREE.Vector3((h[1] + h[3] - h[0] - h[2]) / (4 * TRACKW), 1, (h[2] + h[3] - h[0] - h[1]) / (2 * BASE));
    n.set(n.x * C + n.z * S, 1, -n.x * S + n.z * C).normalize();
    this.up.lerp(n, 1 - Math.exp(-dt * (this.air > 0.1 ? 1.2 : 13))).normalize();
    this.spin += (vf + (inp.gas ? Math.max(0, 5 - sp) * 0.8 : 0)) / (WHEEL_R * this.k) * dt * (inp.hand ? 0.15 : 1);
    this.vf = vf; this.vl = vl; this.braking = (inp.brake > 0 && vf > 0.5) || inp.hand;
  }
  sync() {
    const { root, body, wheels, red } = this.m, X = this.fix, at = X || this, up = X ? new THREE.Vector3(0, 1, 0) : this.up, f = new THREE.Vector3(Math.sin(at.yaw), 0, Math.cos(at.yaw)); // fix: it stands somewhere else for a while, on the lift of the garage
    const l = new THREE.Vector3().crossVectors(up, f).normalize(); f.crossVectors(l, up);
    root.position.set(at.x, at.y - (X ? 0 : this.bog * 0.11), at.z); root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(l, up, f));
    body.rotation.set(X ? 0 : this.pitch, 0, X ? 0 : this.roll);
    if (this.flat && !X) { const [sx, fz] = AX[this.flat - 1]; body.rotation.z -= sx * 0.030; body.rotation.x += fz * 0.012; }
    root.updateMatrixWorld(true); carInv.value.copy(root.matrixWorld).invert(); LOOK.uCarInv.value.copy(carInv.value);
    const p = new THREE.Vector3();
    wheels.forEach((w, i) => {
      const [sx, fz] = AX[i]; let d = 0;
      if (X) d = -0.13 * clamp(X.up * 5); else if (this.h) { p.set(sx * LT, 0, fz * LB / 2).applyMatrix4(root.matrixWorld); d = clamp(this.h[i] - p.y, -0.16, 0.13); }
      w.y = lerp(w.y, d, 0.35); w.steer.position.y = LR * this.k + w.y / SIZE - (this.flat === i + 1 && !X ? 0.075 : 0); w.steer.rotation.y = fz > 0 ? this.steer : 0; w.spin.rotation.x = this.spin;
    });
    red.emissiveIntensity = this.braking ? 6 : 0.7;
    const sn = LOOK.uSnowy; sn.value = X ? sn.value * 0.8 : lerp(sn.value, this.snowy || 0, 0.01);
  }
}
export const CAR_INV = carInv;

// Autopilot used by the title screen and the effect demo
export function autopilot(car, pace = 1, dir = 1, goal = -1) {
  const v = car.speed; let P;
  if (goal >= 0) P = T.path(car.idx, T.field(goal), 60); else { P = []; for (let k = 0; k < 60; k++) P.push(T.adv(car.idx, dir * k)); }
  const n = P.length - 1, j = P[Math.min(n, Math.round((7 + v * 0.55) / T.STEP))];
  const a = Math.atan2(T.RX[j] - car.x, T.RZ[j] - car.z); let d = a - car.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  let vt = 32 * pace; if (goal >= 0 && n < 58) vt = Math.min(vt, Math.sqrt(Math.max(0, (n - 2) * T.STEP) * 5));
  for (let k = 3; k < Math.min(45, n - 3); k++) {
    const [p, q, r] = [P[k - 3], P[k], P[k + 3]]; let c = Math.atan2(T.RX[r] - T.RX[q], T.RZ[r] - T.RZ[q]) - Math.atan2(T.RX[q] - T.RX[p], T.RZ[q] - T.RZ[p]); c = Math.abs(Math.atan2(Math.sin(c), Math.cos(c))) / (3 * T.STEP);
    const lim = Math.sqrt(5.0 / Math.max(c, 1e-3)) * pace; vt = Math.min(vt, Math.sqrt(lim * lim + 2 * 3.4 * k * T.STEP * 0.7));
  }
  if (car.ice) vt = Math.min(vt, 20); if (Math.abs(d) > 1.2) vt = Math.min(vt, 5);
  return { steer: clamp(d * 2.6 - car.r * 0.12, -1, 1), gas: v < vt ? clamp((vt - v) * 0.5) : 0, brake: v > vt + 1.5 || (vt < 0.5 && v > 0.3) ? clamp((v - vt) * 0.25 + 0.1) : 0, hand: false };
}

// ---------- Tyre tracks ----------
export class Tracks {
  constructor(scene, atlas) {
    const N = this.N = 900; this.head = 0; this.last = [null, null];
    const g = this.g = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * 2 * 4 * 3); this.dat = new Float32Array(N * 2 * 4 * 4); const idx = [];
    for (let i = 0; i < N * 2; i++) { const v = i * 4; idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aD', new THREE.BufferAttribute(this.dat, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide, uniforms: { uLum: ENV.uLum },
      vertexShader: 'attribute vec4 aD; varying vec4 vD; void main(){vD=aD; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec4 vD; uniform float uLum; void main(){
        float u=vD.x,e=smoothstep(1.,.75,abs(u)); float t=fract(vD.y*5.5+abs(u)*.55); float lug=smoothstep(.08,.2,t)*smoothstep(.62,.5,t)*smoothstep(.06,.16,abs(u));
        vec3 sn=mix(vec3(.30,.38,.52),vec3(.52,.60,.72),lug), md=mix(vec3(.018,.012,.008),vec3(.05,.034,.022),lug);
        float a=e*vD.w*mix(.85,.55,lug); gl_FragColor=vec4(mix(md,sn,vD.z)*uLum,a);}`,
    })); m.frustumCulled = false; m.renderOrder = 2; scene.add(m); this.mesh = m;
  }
  clear() { this.dat.fill(0); this.last = [null, null]; this.dist = 0; }
  update(car) {
    if (car.air > 0.08 || car.ice) { this.last = [null, null]; return; }
    const s = Math.sin(car.yaw), c = Math.cos(car.yaw);
    const L0 = this.last[0]; const bx = car.x - s * BASE / 2, bz = car.z - c * BASE / 2;
    if (L0 && Math.hypot(bx - L0.bx, bz - L0.bz) < 0.45) return;
    let step = 0;
    [1, -1].forEach((sx, k) => {
      const p = []; for (const e of [-0.135 * car.kx, 0.135 * car.kx]) { const x = bx + c * (sx * TRACKW + e), z = bz - s * (sx * TRACKW + e); p.push(x, T.surface(x, z) + 0.035, z); }
      const o = this.last[k], cur = { p, bx, bz, d: 0 };
      if (o) {
        const len = Math.hypot(bx - o.bx, bz - o.bz); cur.d = o.d + len; if (len > 3) { this.last[k] = cur; return; }
        const v = (this.head * 2 + k) * 4; this.pos.set(o.p, v * 3); this.pos.set(p, (v + 2) * 3);
        const a = 0.75; [[-1, o.d], [1, o.d], [-1, cur.d], [1, cur.d]].forEach(([u, d], i) => this.dat.set([u, d % 1000, car.off < 4.3 ? car.snowy * 0.12 : car.snowy, car.off < 4.3 ? 0.42 : a], (v + i) * 4)); step = 1;
      }
      this.last[k] = cur;
    });
    if (step) { this.head = (this.head + 1) % this.N; this.g.attributes.position.needsUpdate = this.g.attributes.aD.needsUpdate = true; }
  }
}

// ---------- Particles: falling snow and wheel spray ----------
const DRY = 'uniform mat4 uRoom; uniform vec4 uRoomH; bool dry(vec3 w){ vec3 q=(uRoom*vec4(w,1.)).xyz; return abs(q.x)<uRoomH.x+.2&&abs(q.z)<uRoomH.w+.2&&q.y<uRoomH.z+1.&&q.y>uRoomH.y-1.; }'; // no snow under a roof
export class Particles {
  constructor(scene, count = 7000) {
    const M = count, a = new Float32Array(M * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.su = { uTime: TIME, uIn: INSIDE, uCam: { value: new THREE.Vector3() }, uH: { value: 800 }, uAmt: ENV.uSnow, uCover: ENV.uCover, uNight: ENV.uNight, uAmbC: ENV.uFogAmb, uOff: { value: new THREE.Vector3() }, uSun: { value: SUN }, uSC: ENV.uFogSun, uRoom: IN.uRoom, uRoomH: IN.uRoomH };
    this.snow = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.su,
      vertexShader: `uniform float uTime,uH,uAmt,uCover,uIn; uniform vec3 uCam,uOff; ${DRY} varying float vA;
        void main(){ vec3 B=vec3(46.,22.,46.); vec3 p=position*B; float k=fract(position.x*91.7+position.z*17.);
          p+=uOff+uTime*vec3(k,-k*1.2,0.)+vec3(sin(uTime*1.3+k*40.),0.,cos(uTime*1.1+k*60.))*.4;
          p=mod(p-uCam+B*.5,B)-B*.5+uCam; float zone=smoothstep(${T.MUD.a}.+30.,${T.MUD.b}.,length(p.xz-vec2(${T.MUD.x}.,${T.MUD.z}.)));
          vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float s=(.012+k*.018)*uH/max(-mv.z,.1);
          gl_PointSize=clamp(s,1.6,26.); vA=step(k,uAmt*max(uCover,.12+.88*zone))*min(1.,s/1.6)*smoothstep(.4,1.6,-mv.z)*(1.-uIn*(1.-smoothstep(1.8,2.6,length(p-uCam))))*smoothstep(23.,17.,length(p-uCam)); if(vA<.01||dry(p))gl_Position=vec4(3.,3.,3.,1.); }`,
      fragmentShader: `uniform vec3 uSC,uAmbC; uniform float uNight; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uSC*.7+uAmbC*1.25+vec3(.10,.09,.07)*uNight,vA*smoothstep(1.,.2,d)*.8); }`,
    }));
    { // rain: short streaks in the same wrapping box as the flakes
      const n = count, q = new Float32Array(n * 12), e = new Float32Array(n * 8), ix = []; for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; for (let v = 0; v < 4; v++) { q.set(a, (i * 4 + v) * 3); e.set([v & 1 ? 1 : -1, v >> 1], (i * 4 + v) * 2); } const b = i * 4; ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(q, 3)); G.setAttribute('aE', new THREE.BufferAttribute(e, 2)); G.setIndex(ix); this.su.uRain = ENV.uRain;
      this.rain = new THREE.Mesh(G, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: this.su,
        vertexShader: `attribute vec2 aE; uniform float uTime,uRain,uIn; uniform vec3 uCam,uOff; ${DRY} varying float vA; void main(){ vec3 B=vec3(22.,13.,22.); float k=fract(position.x*91.7+position.z*17.); vec3 v=vec3(0.,-11.-k*3.,0.);
          vec3 p=mod(position*B+uOff+uTime*v-uCam+B*.5,B)-B*.5; float d=length(p); p.y+=aE.y*(.34+k*.26); p.xz+=normalize(vec2(-p.z,p.x)+1e-5)*aE.x*(.0025+d*.0011); gl_Position=projectionMatrix*viewMatrix*vec4(p+uCam,1.);
          vA=step(k,uRain)*smoothstep(11.,7.,d)*smoothstep(1.+uIn*1.4,2.2+uIn*1.4,d)*(1.-aE.y*.75); if(vA<.01||dry(p+uCam))gl_Position=vec4(3.,3.,3.,1.); }`,
        fragmentShader: `uniform vec3 uSC,uAmbC; uniform float uNight; varying float vA; void main(){ gl_FragColor=vec4(uAmbC*1.75+uSC*.4+vec3(.10,.09,.07)*uNight,vA*.5); }` }));
      this.rain.frustumCulled = false; this.rain.renderOrder = 6; scene.add(this.rain);
    }
    this.snow.frustumCulled = false; this.snow.renderOrder = 6; scene.add(this.snow);

    const P = this.P = 1500; this.i = 0; this.p = Array.from({ length: P }, () => ({ l: 0, t: 1 }));
    this.pos = new Float32Array(P * 3); this.dat = new Float32Array(P * 4); this.g = new THREE.BufferGeometry();
    this.g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); this.g.setAttribute('aD', new THREE.BufferAttribute(this.dat, 4).setUsage(THREE.DynamicDrawUsage));
    this.spray = new THREE.Points(this.g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.su,
      vertexShader: 'attribute vec4 aD; uniform float uH,uIn; varying vec4 vD; varying vec3 vV; void main(){vD=aD; vec4 mv=viewMatrix*vec4(position,1.); vV=position-cameraPosition; gl_Position=projectionMatrix*mv; gl_PointSize=mix(1.,.45,step(.5,fract(aD.w)))*clamp(aD.x*uH/max(-mv.z,.3),0.,420.); if(aD.y<=.003||(uIn>.5&&length(vV)<2.))gl_Position=vec4(3.,3.,3.,1.);}',
      fragmentShader: `varying vec4 vD; varying vec3 vV; uniform vec3 uSun,uSC,uAmbC;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.)discard; float clod=step(.5,fract(vD.w)), mud=step(1.,vD.w);
          float s=vD.z*50.; float f=n(q*2.3+s)*.6+n(q*5.+s*2.)*.4; float a=mix(smoothstep(1.,.1,r+(f-.5)*.9)*(.35+.65*f),smoothstep(.80,.62,r+(f-.5)*.9),clod)*vD.y;
          vec3 N=normalize(vec3(q.x,-q.y,sqrt(max(0.,1.-r*r)))); float nl=dot(N,normalize((viewMatrix*vec4(uSun,0.)).xyz))*.5+.5; float fw=pow(max(dot(normalize(vV),uSun),0.),6.);
          vec3 c=mix(vec3(.88,.92,.98),mix(vec3(.17,.12,.08),vec3(.07,.045,.03),clod),mud);
          gl_FragColor=vec4(c*(uSC*(nl*1.05+fw*1.6)+uAmbC*.85),a); }`,
    }));
    this.spray.frustumCulled = false; this.spray.renderOrder = 5; scene.add(this.spray);
  }
  emit(x, y, z, vx, vy, vz, size, life, alpha, mud, clod, grow) {
    const o = this.p[this.i]; this.i = (this.i + 1) % this.P; Object.assign(o, { x, y, z, vx, vy, vz, size, l: life, t: life, alpha, mud, clod, grow, s: Math.random() });
  }
  update(dt, car, cam, h, on) {
    this.su.uCam.value.copy(cam.position); this.su.uH.value = h / (2 * Math.tan(cam.fov * Math.PI / 360)); this.snow.visible = this.spray.visible = on > 0; this.rain.visible = on > 0 && ENV.uRain.value > 0.02;
    this.su.uOff.value.x += (1.6 + ENV.wind) * dt; this.su.uOff.value.y -= (1.5 + ENV.wind * 0.12) * dt; this.su.uOff.value.z += (0.7 + ENV.wind * 0.45) * dt;
    if (!on) return;
    const sp = car.speed, s = Math.sin(car.yaw), c = Math.cos(car.yaw), R = () => Math.random() - 0.5;
    if (car.air < 0.1 && sp > 2) for (let k = 0; k < 4; k++) {
      const [sx, fz] = AX[k], rate = (sp * 1.1 + car.slip * 9 + car.deep * sp * 4) * (fz < 0 ? 1 : 0.45) * dt * (car.ice ? 0.5 : 1); let n = Math.floor(rate + Math.random());
      const x = car.x + c * sx * TRACKW + s * (fz * BASE / 2 - 0.3), z = car.z - s * sx * TRACKW + c * (fz * BASE / 2 - 0.3), y = car.y + 0.08;
      while (n-- > 0) {
        const mud = car.snowy < 0.15 + Math.random() * 0.5 || (car.off < 4.4 && !car.ice && Math.random() < 0.55) ? 1 : 0, clod = Math.random() < (mud ? 0.72 : 0.38) ? 1 : 0, e = 0.25 + Math.random() * 0.5, out = car.vl * 0.25;
        if (clod) this.emit(x + R() * 0.2, y, z + R() * 0.2, car.vx * 0.45 + R() * 2.4 + c * out, 1.2 + Math.random() * (1.6 + sp * 0.12), car.vz * 0.45 + R() * 2.4 - s * out, 0.03 + Math.random() * 0.065, 1.1, 1, mud, 1, 0);
        else this.emit(x + R() * 0.3, y, z + R() * 0.3, car.vx * e + R() * 1.6 + c * out, 0.5 + Math.random() * (0.9 + car.slip * 0.09 + car.deep), car.vz * e + R() * 1.6 - s * out, 0.35 + Math.random() * 0.4, 0.7 + Math.random() * 0.9, mud ? 0.10 : clamp(0.16 + car.slip * 0.03 + car.deep * 0.25, 0, 0.5), mud, 0, 1.7);
      }
    }
    if (car.bump) { car.bump = 0; for (let k = 0; k < 90; k++) this.emit(car.x + R() * 2.4, car.y + 0.1, car.z + R() * 4, car.vx * 0.5 + R() * 6, 1 + Math.random() * 2.5, car.vz * 0.5 + R() * 6, 0.5, 1.2, 0.3, car.snowy < 0.4 ? 1 : 0, 0, 2); }
    for (let i = 0; i < this.P; i++) {
      const o = this.p[i], d = i * 4; if (o.l <= 0) { this.dat[d + 1] = 0; continue; }
      o.l -= dt; const k = o.clod ? 0.4 : 2.6; o.vx -= o.vx * k * dt; o.vz -= o.vz * k * dt; o.vy -= (o.clod ? 9.8 : 0.9) * dt; if (!o.clod) o.vy -= o.vy * 1.6 * dt;
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.clod && o.y < car.y - 0.6) o.l = 0;
      const a = o.l / o.t; this.pos[i * 3] = o.x; this.pos[i * 3 + 1] = o.y; this.pos[i * 3 + 2] = o.z;
      this.dat[d] = o.size * 2 * (1 + o.grow * (1 - a)); this.dat[d + 1] = Math.max(0, o.alpha * (o.clod ? 1 : a * Math.min(1, (1 - a) * 8))); this.dat[d + 2] = o.s; this.dat[d + 3] = (o.mud ? 1 : 0) + (o.clod ? 0.6 : 0.1);
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.aD.needsUpdate = true;
  }
}
