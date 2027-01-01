// Inside of the car, seen only from the driver's seat. Units and axes are those of the car body: +x left, +z ahead.
import * as THREE from 'three';
import { STATIONS } from './radio.js';
import { makeDog } from './dog.js';
import { INSIDE } from './car.js';
import { bendMesh } from './bend.js';
const FONT = '"Sofia Sans",Arial,sans-serif';

export function buildCabin(parent) {
  const g = new THREE.Group(); g.visible = false; parent.add(g);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, ...o });
  const add = (geo, m, x = 0, y = 0, z = 0, p = g, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), tex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return [c.getContext('2d'), t]; };
  const plastic = std(0x3b3835), soft = std(0x4b4642, { roughness: 0.92 }), trim = std(0x242221, { roughness: 0.5 }), lining = std(0x9a948a, { roughness: 0.95 }), seat = std(0x6b4a33, { roughness: 0.75 }), chrome = std(0x9a9fa4, { roughness: 0.35, metalness: 0.7 }), rubber = std(0x121315), shell = std(0xc9c5b8, { roughness: 0.55 }), skin = std(0xb98d72, { roughness: 0.65 }), wool = std(0x6b8f72, { roughness: 0.95 }), cuffM = std(0x2f475a, { roughness: 0.95 });

  // shell: pillars, lining, doors, floor
  const posts = new THREE.Group(); g.add(posts); // the posts and the ceiling: a little smaller when seen from outside, so that they stay behind the sheet metal
  const bar = (a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = add(new THREE.BoxGeometry(r, A.distanceTo(B), r * 1.5), m, 0, 0, 0, posts); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return o; };
  const was = {}, doors = {}; for (const s of [-1, 1]) { const d = doors[s] = new THREE.Group(); d.position.set(s * 0.87, 0, 0.72); g.add(d); } const onDoor = (s, geo, m, x, y, z) => add(geo, m, x - s * 0.87, y, z - 0.72, doors[s]); // they swing with those of the body
  for (const s of [-1, 1]) { bar([s * 0.79, 1.16, 0.56], [s * 0.755, 1.91, 0.12], 0.075, shell); bar([s * 0.80, 1.16, -0.62], [s * 0.765, 1.91, -0.66], 0.08, shell); bar([s * 0.79, 1.16, -1.95], [s * 0.76, 1.91, -1.93], 0.1, shell); bar([s * 0.765, 1.90, 0.12], [s * 0.765, 1.90, -1.95], 0.07, lining);
    add(box(0.06, 0.62, 1.38), soft, s * 0.82, 0.86, -1.31); add(box(0.075, 0.05, 1.355), shell, s * 0.805, 1.165, -1.2975); onDoor(s, box(0.06, 0.62, 1.22), soft, s * 0.82, 0.86, -0.01); onDoor(s, box(0.075, 0.05, 1.195), shell, s * 0.805, 1.165, -0.0225); onDoor(s, box(0.07, 0.05, 0.42), plastic, s * 0.765, 0.98, -0.28); onDoor(s, box(0.02, 0.025, 0.13), chrome, s * 0.775, 1.07, -0.12); }
  add(box(1.56, 0.03, 2.2), lining, 0, 1.925, -0.92, posts); add(box(1.5, 0.07, 0.07), soft, 0, 1.90, 0.12); add(box(1.62, 0.04, 2.7), rubber, 0, 0.56, -0.7); add(box(1.5, 0.55, 0.06), soft, 0, 0.9, -1.98);
  for (const s of [-1, 1]) add(box(0.46, 0.13, 0.03), lining, s * 0.38, 1.86, 0.08, g, 0.75);
  // the upper edge of the door glass, seen while it winds down
  const edges = [-1, 1].map(s => { const o = onDoor(s, box(0.008, 0.014, 0.66), chrome, s * 0.785, 1.86, -0.25); o.visible = false; return o; });
  // seats
  for (const s of [-1, 1]) { add(box(0.5, 0.15, 0.52), seat, s * 0.38, 0.78, -0.42); add(box(0.48, 0.62, 0.14), seat, s * 0.38, 1.10, -0.74, g, -0.16); add(box(0.27, 0.16, 0.10), seat, s * 0.38, 1.50, -0.81, g, -0.1); } add(box(1.4, 0.15, 0.5), seat, 0, 0.78, -1.45); add(box(1.4, 0.55, 0.14), seat, 0, 1.08, -1.78, g, -0.15);
  // dashboard
  add(box(1.60, 0.07, 0.52), soft, 0, 1.125, 0.43, g, 0.05); add(box(1.6, 0.5, 0.04), rubber, 0, 0.85, 0.66); add(box(1.62, 0.30, 0.10), plastic, 0, 0.95, 0.24, g, -0.16); add(box(1.60, 0.035, 0.115), trim, 0, 1.03, 0.222, g, -0.16); add(new THREE.CapsuleGeometry(0.035, 1.55, 4, 10).rotateZ(Math.PI / 2), soft, 0, 1.115, 0.185);
  // the old binnacle: a tin box with a hood, five round dials in chrome rings, needles that are real pieces
  add(box(0.50, 0.17, 0.13), plastic, 0.36, 1.215, 0.305, g, 0.42); add(box(0.52, 0.016, 0.115), soft, 0.36, 1.321, 0.262, g, 0.12); for (const s of [-1, 1]) add(box(0.014, 0.15, 0.115), soft, 0.36 + s * 0.254, 1.243, 0.262, g, 0.20);
  add(box(0.34, 0.26, 0.26), plastic, 0, 0.69, 0.14); add(box(0.24, 0.2, 0.75), plastic, 0, 0.68, -0.3);
  const [rc, rt] = tex(384, 128), scr = t => new THREE.MeshBasicMaterial({ map: t }), clus = new THREE.Group(); clus.position.set(0.36, 1.234, 0.228); clus.rotation.set(-0.42, Math.PI, 0, 'YXZ'); g.add(clus);
  const [gc, gt] = tex(1024, 336), faces = scr(gt), PX = 1024 / 0.472, A0 = 2.44, A1 = 7.0, needles = []; // angles run clockwise from the right, as on a canvas
  gc.fillStyle = '#17181a'; gc.fillRect(0, 0, 1024, 336);
  const face = (x, y, r, o) => { // o: ticks, numbers, red from, unit
    gc.save(); gc.translate(x, y); gc.fillStyle = '#0a0b0c'; gc.beginPath(); gc.arc(0, 0, r, 0, 7); gc.fill(); const at = k => o.a0 + (o.a1 - o.a0) * k, F = '"Sofia Sans Extra Condensed","Arial Narrow",sans-serif';
    if (o.red) { gc.strokeStyle = '#c8371f'; gc.lineWidth = r * 0.07; gc.beginPath(); gc.arc(0, 0, r * 0.90, at(o.red[0]), at(o.red[1])); gc.stroke(); }
    gc.strokeStyle = '#e9e4d2'; for (let i = 0; i <= o.n; i++) { const a = at(i / o.n), big = i % o.big === 0; gc.lineWidth = big ? r * 0.040 : r * 0.022; gc.beginPath(); gc.moveTo(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94); gc.lineTo(Math.cos(a) * r * (big ? 0.80 : 0.87), Math.sin(a) * r * (big ? 0.80 : 0.87)); gc.stroke(); }
    gc.fillStyle = '#e9e4d2'; gc.textAlign = 'center'; gc.textBaseline = 'middle'; gc.font = `700 ${r * (o.num ? 0.22 : 0.30)}px ${F}`; (o.num || []).forEach((t, i) => { const a = at(i / (o.num.length - 1)); gc.fillText(t, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62); });
    gc.font = `600 ${r * (o.num ? 0.17 : 0.27)}px ${F}`; gc.fillText(o.unit, 0, r * (o.num ? 0.40 : 0.42)); gc.restore();
    const X = (x - 512) / PX, Y = (168 - y) / PX, rr = r / PX; add(new THREE.TorusGeometry(rr * 1.02, rr * 0.055, 6, 32), chrome, X, Y, 0.002, clus); const nd = new THREE.Group(); nd.position.set(X, Y, 0.004); clus.add(nd); add(new THREE.BoxGeometry(rr * 0.92, rr * 0.055, 0.002).translate(rr * 0.32, 0, 0), new THREE.MeshBasicMaterial({ color: 0xe8431f }), 0, 0, 0, nd); add(new THREE.CylinderGeometry(rr * 0.13, rr * 0.13, 0.005, 14).rotateX(Math.PI / 2), rubber, 0, 0, 0, nd);
    needles.push({ nd, a0: o.a0, a1: o.a1, v: 0 });
  };
  face(330, 168, 148, { a0: A0, a1: A1, n: 32, big: 4, num: ['0', '20', '40', '60', '80', '100', '120', '140', '160'], unit: 'km/saat' }); face(694, 168, 148, { a0: A0, a1: A1, n: 32, big: 4, num: ['0', '1', '2', '3', '4', '5', '6', '7', '8'], red: [0.70, 1], unit: 'dövr × 1000' });
  const SM = { a0: 3.60, a1: 5.82, n: 4, big: 2 }; face(92, 88, 66, { ...SM, red: [0.82, 1], unit: '°C' }); face(92, 250, 66, { ...SM, unit: 'V', red: [0, 0.2] }); face(932, 168, 72, { ...SM, red: [0, 0.16], unit: 'benzin' });
  add(new THREE.PlaneGeometry(0.472, 0.472 * 336 / 1024), faces, 0, 0, 0, clus);
  // a cassette radio with a tuning scale
  add(box(0.30, 0.118, 0.03), chrome, 0, 0.955, 0.186, g, -0.16); add(box(0.288, 0.106, 0.034), rubber, 0, 0.955, 0.183, g, -0.16); add(new THREE.PlaneGeometry(0.186, 0.062).rotateY(Math.PI), scr(rt), 0, 0.966, 0.1635, g, -0.16); for (let k = 0; k < 5; k++) add(box(0.030, 0.013, 0.014), std(0xd9d2bd), -0.072 + k * 0.036, 0.921, 0.168, g, -0.16);
  const knob = (x, y, z, r) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.x = -0.16; g.add(o); add(new THREE.CylinderGeometry(r, r * 1.08, 0.022, 20).rotateX(Math.PI / 2), chrome, 0, 0, -0.008, o); const t = new THREE.Group(); o.add(t); add(box(0.004, r * 0.8, 0.004), rubber, 0, r * 0.55, -0.021, t); return t; };
  const kVol = knob(0.118, 0.957, 0.164, 0.016), kTune = knob(-0.118, 0.957, 0.164, 0.016); const kHeat = knob(0, 0.865, 0.184, 0.021); knob(0.075, 0.865, 0.184, 0.017); knob(-0.075, 0.865, 0.184, 0.017);
  for (const x of [-0.62, -0.23, 0.13, 0.66]) { add(box(0.15, 0.062, 0.02), rubber, x, 1.045 - (Math.abs(x) < 0.3 ? 0.0 : 0), 0.178, g, -0.16); for (let k = 0; k < 4; k++) add(box(0.142, 0.004, 0.012), plastic, x, 1.025 + k * 0.013, 0.165, g, 0.3); }
  add(box(0.42, 0.14, 0.02), soft, -0.46, 0.92, 0.178, g, -0.16); add(box(0.07, 0.012, 0.012), chrome, -0.46, 0.965, 0.160);
  for (const [x, z, h, r] of [[0, -0.14, 0.28, 0.026], [0.045, -0.30, 0.15, 0.019], [-0.045, -0.30, 0.15, 0.019]]) { add(new THREE.CylinderGeometry(0.008, 0.011, h, 10), chrome, x, 0.72 + h / 2, z, g, 0.12); add(new THREE.SphereGeometry(r, 14, 10), rubber, x, 0.72 + h, z - h * 0.06); add(new THREE.CylinderGeometry(r * 1.1, r * 2, 0.06, 12), rubber, x, 0.785, z + 0.006); } // gears, low range, locked axles
  add(box(0.26, 0.075, 0.03), rubber, 0, 1.80, 0.14, g, 0.15, -0.12); add(new THREE.CylinderGeometry(0.007, 0.007, 0.1, 8), rubber, 0, 1.86, 0.15);
  const cup = new THREE.Group(), CUP0 = new THREE.Vector3(-0.16, 1.165, 0.30); cup.position.copy(CUP0); g.add(cup); { const c = cup; add(new THREE.CylinderGeometry(0.036, 0.028, 0.095, 20), std(0xe8e2d2), 0, 0.04, 0, c); add(new THREE.CylinderGeometry(0.0375, 0.0375, 0.012, 20), std(0x3b2417), 0, 0.09, 0, c); add(new THREE.CylinderGeometry(0.0355, 0.032, 0.035, 20), std(0x8a5a36), 0, 0.045, 0, c); }

  // wheel and hands
  const col = new THREE.Group(); col.position.set(0.36, 1.055, -0.02); col.rotation.x = 0.46; g.add(col); const wh = new THREE.Group(); col.add(wh);
  // thin and big, two flat spokes, a pad with the horn
  const hard = std(0x151516, { roughness: 0.42 }); add(new THREE.TorusGeometry(0.185, 0.0105, 10, 48), hard, 0, 0, 0, wh); add(box(0.135, 0.080, 0.026), hard, 0, -0.004, 0.002, wh); add(box(0.110, 0.056, 0.010), soft, 0, -0.004, -0.014, wh); add(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 16).rotateX(Math.PI / 2), chrome, 0, -0.004, -0.021, wh);
  for (const s of [-1, 1]) add(box(0.135, 0.034, 0.010), hard, s * 0.118, -0.028, 0.006, wh, 0, 0, s * 0.20); add(new THREE.CylinderGeometry(0.030, 0.040, 0.22, 14).rotateX(Math.PI / 2), plastic, 0, 0, 0.13, col); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.005, 0.005, 0.15, 6).rotateZ(Math.PI / 2 + s * 0.22), rubber, s * 0.095, 0.018, 0.075, col);
  const hands = [1, -1].map(s => {
    const h = new THREE.Group(); wh.add(h); const a = s * 1.12; h.position.set(Math.sin(a) * 0.185, Math.cos(a) * 0.185, 0); h.rotation.z = -a; // the grip follows the rim
    add(new THREE.SphereGeometry(0.043, 16, 12).scale(1.05, 0.62, 0.95), skin, 0, 0.008, -0.034, h); for (let k = 0; k < 4; k++) add(new THREE.CapsuleGeometry(0.0105, 0.036, 4, 10).rotateX(0.5), skin, (k - 1.5) * 0.0205, 0.024, -0.003, h, 0.9); add(new THREE.CapsuleGeometry(0.0115, 0.04, 4, 10), skin, s * 0.035, -0.012, -0.012, h, 0.2, 0, s * 0.9);
    const arm = add(new THREE.CylinderGeometry(0.041, 0.062, 1, 16).translate(0, -0.5, 0), wool), cuff = add(new THREE.CylinderGeometry(0.044, 0.044, 0.05, 16), cuffM); return { h, s, arm, cuff, p: h.position.clone(), q: h.quaternion.clone() };
  });
  const dog = makeDog(); dog.group.position.set(-0.40, 0.855, -0.40); dog.group.rotation.y = 0.10; dog.size(0.62); g.add(dog.group);
  // the right hand leaves the wheel to reach for something and comes back: act = { k: what, t: seconds }
  let act = null, petK = 0, grown = 0; const HP = new THREE.Vector3(), HQ = new THREE.Quaternion(), PQ = new THREE.Quaternion(), PM = new THREE.Matrix4(), MOUTH = new THREE.Vector3(0.315, 1.44, -0.13), PALM = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -1, 0)));
  const ez = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, DUR = { cup: 3.4, dog: 4.2 };
  // The dome lamp lives in the cabin's own shaders. A real PointLight here would change the light count of the scene
  // whenever the view moves inside, and every material of the world would be compiled again: a freeze.
  const lampAt = new THREE.Vector3(0, 1.82, -0.25), lampC = new THREE.Color(0xffc48a), uDome = { uDomeP: { value: new THREE.Vector3() }, uDomeC: { value: new THREE.Color(0) }, uDomeOn: INSIDE };
  const domed = m => {
    if (m.userData.domed) return; m.userData.domed = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (s, r) => { was.call(m, s, r); Object.assign(s.uniforms, uDome); s.fragmentShader = 'uniform vec3 uDomeP,uDomeC; uniform float uDomeOn;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if(uDomeOn>.5){ vec3 dl=(viewMatrix*vec4(uDomeP,1.)).xyz+vViewPosition; float dd=max(length(dl),.05), dq=clamp(1.-pow(dd/2.6,4.),0.,1.); reflectedLight.directDiffuse+=uDomeC*max(dot(normal,dl/dd),0.)*pow(dd,-1.2)*dq*dq*BRDF_Lambert(material.diffuseColor); }`); };
    m.customProgramCacheKey = () => key() + '|dome';
  };
  g.traverse(o => { if (o.material?.isMeshStandardMaterial) domed(o.material); });

  // wipers turn on the outside of the windscreen; drops land on the glass and stay until a blade passes
  const wind = new THREE.Group(); wind.position.set(0, 1.585, 0.452); wind.rotation.x = -0.555; parent.add(wind);
  const PIV = [[0.58, -0.375], [-0.05, -0.375]], SWING = 1.75, LEN = 0.52, wu = { uWet: { value: 0 }, uOn: { value: 0 }, uT: { value: 0 }, uFlake: { value: 0 }, uLum: { value: 1 } };
  const arms = PIV.map(([x, y]) => { const a = new THREE.Group(); a.position.set(x, y, 0.045); wind.add(a); add(box(LEN * 0.6, 0.012, 0.012), rubber, -LEN * 0.3, 0, 0, a); add(box(LEN * 0.78, 0.016, 0.014), rubber, -LEN * 0.6, 0.004, -0.012, a); add(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 12).rotateX(Math.PI / 2), rubber, 0, 0, 0, a); return a; });
  const PERIOD = 1.5; let wt = 0, blade = 0;
  const drops = add(new THREE.PlaneGeometry(1.36, 0.70).translate(0, 0, 0.012), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: wu, vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uWet,uOn,uT,uFlake,uLum; varying vec2 vP; float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      float since(vec2 c){ vec2 d=vP-c; float r=length(d), a=atan(d.y,-d.x); if(r>${LEN.toFixed(2)}||r<.10||a<0.||a>${SWING.toFixed(2)}) return 99.; float u=acos(1.-2.*a/${SWING.toFixed(2)})/6.2831853*${PERIOD.toFixed(2)}; return min(mod(uT-u,${PERIOD.toFixed(2)}),mod(uT+u,${PERIOD.toFixed(2)})); }
      void main(){ float s=uOn>.5?min(since(vec2(${PIV[0].join(',')})),since(vec2(${PIV[1].join(',')}))):99., A=0., L=0.;
        for(int k=0;k<3;k++){ float f=k==0?26.:(k==1?41.:63.), fk=float(k); vec2 g=vP*f, c=floor(g); float r=h(vec3(c,fk)), T=2.6+r*2.4, q=uT/T+r*7., n=floor(q), age=fract(q)*T; if(age>s||h(vec3(c,n+fk*9.))>uWet*.75) continue;
          vec2 o=vec2(h(vec3(c,n+1.)),h(vec3(c,n+2.)))*.5+.25, e=fract(g)-o; float R=.11+.12*h(vec3(c,n+3.)), d=length(e*vec2(1.,.86))/R; float a=smoothstep(1.,.72,d)*smoothstep(0.,.05,age)*smoothstep(T,T-.4,age); float l=mix(mix(.95,.18,smoothstep(-.6,.7,e.y/R)),1.05,uFlake); A=max(A,a); L=mix(L,l,a); }
        if(A<.01) discard; gl_FragColor=vec4(vec3(.62,.68,.75)*L*uLum,A*mix(.55,.8,uFlake)); }` }), 0, 0, 0, wind); drops.renderOrder = 7;

  let key2 = '', tw = 0; const NIGHT = new THREE.Color(0xc8e6b0); const V4 = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), UP = new THREE.Vector3(0, -1, 0), inv = new THREE.Matrix4();
  const api = {
    group: g, guest: false, doors,
    // the walls, the posts and the glass take the proportions of the car around them
    fit(f) {
      f ||= v => v; const I = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3();
      for (const s of [-1, 1]) { was[s] ||= doors[s].position.clone(); f(doors[s].position.copy(was[s])); }
      for (const [p, s] of [[g, 0], [posts, 0], [doors[1], 1], [doors[-1], -1]]) for (const o of p.children) {
        if (!o.isMesh || o.isInstancedMesh || o.children.length || edges.includes(o)) continue; if (!o.userData.p0) { o.geometry = o.geometry.clone(); o.userData.p0 = o.geometry.attributes.position.array.slice(); o.userData.n0 = o.geometry.attributes.normal.array.slice(); }
        o.updateMatrix(); const M = o.matrix.clone(), Q = o.matrix.clone(); if (s) { M.premultiply(I.makeTranslation(was[s])); Q.premultiply(I.makeTranslation(doors[s].position)); } bendMesh(o, f, M, Q.invert(), o.userData.p0, o.userData.n0);
      }
      f(a.set(0, 1.585 - 0.36, 0.452 + 0.223)); f(b.set(0, 1.585 + 0.36, 0.452 - 0.223)); wind.position.copy(a).add(b).multiplyScalar(0.5); wind.rotation.x = Math.atan2(b.z - a.z, b.y - a.y); wind.scale.y = a.distanceTo(b) / 0.847;
    },
    dress(id) { const [a, b, c] = { niva: [0x6b4a33, 0x4b4642, 0x3b3835], vaqon: [0x6f6c63, 0x56554f, 0x45443f], pikap: [0x3e4f63, 0x3f444b, 0x34373b], yeddi: [0x5a3b2c, 0x3a3634, 0x2c2a29], ceyirtke: [0x33363a, 0x2c2e31, 0x26282a], dordgoz: [0x8a7c66, 0x6a5f50, 0x3a3733], colluk: [0x6e6454, 0x4f4a42, 0x35332f], pasa: [0x75706a, 0x5b5650, 0x46423d], patrul: [0x5f656a, 0x4c5054, 0x3a3d40], seksen: [0x94805f, 0x776850, 0x51483b], qirgi: [0x3a2b2b, 0x2c2c2e, 0x242426], dovsan: [0x3c3d40, 0x34363a, 0x2a2c2f], coban: [0x4e5650, 0x434a45, 0x343936], general: [0x7a4a30, 0x3a322d, 0x2b2725], narinci: [0x2e2c2b, 0x5b3a26, 0x2b2a29] }[id]; seat.color.setHex(a); soft.color.setHex(b); plastic.color.setHex(c); }, bare(v, paint) { posts.scale.set(v ? 0.93 : 1, v ? 0.985 : 1, 1); if (v) { shell.color.copy(paint); lining.color.copy(paint).multiplyScalar(0.45); } else { shell.color.setHex(0xc9c5b8); lining.color.setHex(0x9a948a); } for (const q of hands) q.h.visible = q.arm.visible = q.cuff.visible = !v; }, // bare: seen from outside, with nobody's hands on the wheel
    act(k) { if (act) return false; act = { k, t: 0 }; return true; }, get busy() { return !!act; }, get petting() { return act?.k === 'dog' ? act.t : -1; }, dog,
    // wet: rain or flakes on the glass, dt: seconds
    wipe(dt, wet, flake, lum, inside, run) { const on = run && wet > 0.12; if (on || blade > 0.03) { wt = (wt + dt) % (PERIOD * 4000); } else wt = Math.ceil(wt / PERIOD - 1e-6) * PERIOD; blade = SWING * (0.5 - 0.5 * Math.cos(wt / PERIOD * Math.PI * 2)); for (const a of arms) a.rotation.z = -blade; wu.uT.value = on || blade > 0.03 ? wt : wu.uT.value + dt; wu.uOn.value = +on; wu.uWet.value = wet; wu.uFlake.value = flake; wu.uLum.value = 0.12 + lum * 0.9; drops.visible = inside && wet > 0.02; },
    update(o) { // o: steer, kmh, fuel, rpm, on, heat, radio, vol, dark, cabin, clock
      for (const e of edges) { e.visible = o.win > 0.02 && o.win < 0.98; e.position.y = 1.87 - 0.68 * o.win; }
      wh.rotation.z = -o.steer * 2.6; const R = hands[1]; R.h.position.copy(R.p); R.h.quaternion.copy(R.q); cup.visible = o.cup > 0 || act?.k === 'cup'; cup.position.copy(CUP0); cup.rotation.x = 0; petK = 0; dog.group.visible = o.dog > 0; if (api.guest) dog.group.position.set(-0.30, 0.855, -1.36); else dog.group.position.set(-0.40, 0.855, -0.40);
      if (o.dog) { dog.collar(o.dog > 1); if (o.grown !== grown) dog.size(grown = o.grown); } if (o.dog) dog.update(o.dt, { pet: act?.k === 'dog' && act.t > 0.7 && act.t < 3.5 ? 1 : 0, face: 1.15, ax: o.ax, az: o.az, bump: o.bump, cold: o.cabin < 6 });
      if (act) {
        const a = act, t = a.t += o.dt; let k; g.updateMatrixWorld(true); PM.copy(g.matrixWorld).invert().multiply(wh.matrixWorld).invert(); PQ.setFromRotationMatrix(PM);
        if (a.k === 'cup') { k = ez(0, 0.6, t) * (1 - ez(2.8, 3.4, t)); const m = ez(0.75, 1.35, t) * (1 - ez(2.1, 2.7, t)); cup.position.lerpVectors(CUP0, MOUTH, m); cup.position.y += Math.sin(m * Math.PI) * 0.05; cup.rotation.x = -ez(1.25, 1.55, t) * (1 - ez(1.85, 2.15, t)) * 0.75; HP.copy(cup.position); HP.x -= 0.02; HP.y += 0.045; HP.z -= 0.012; HQ.copy(PQ).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, 0, 1.3))); }
        else { k = ez(0, 0.7, t) * (1 - ez(3.5, 4.2, t)); const w = Math.sin(t * 5) * 0.5 + 0.5; dog.head.getWorldPosition(HP).applyMatrix4(V4.copy(g.matrixWorld).invert()); HP.x += 0.012 - w * 0.02; HP.y += 0.026 - w * 0.008; HP.z += -0.045 - w * 0.07; HQ.copy(PQ).multiply(PALM); petK = k; }
        HP.applyMatrix4(PM); R.h.position.lerp(HP, k); R.h.quaternion.slerp(HQ, k); if (t > DUR[a.k]) act = null;
      }
      g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
      for (const q of hands) { q.h.getWorldPosition(V).applyMatrix4(inv); V.z -= q.s < 0 ? 0.05 * (1 - petK * 0.7) : 0.05; { const b = q.s < 0 ? petK : 0; W.set(0.36 + q.s * 0.30 - b * 0.02, 0.86 + b * 0.30, -0.52 - b * 0.42); } const d = V.distanceTo(W); q.arm.position.copy(V); q.arm.scale.y = d; q.arm.quaternion.setFromUnitVectors(UP, W.sub(V).normalize()); q.cuff.position.copy(V).addScaledVector(W, 0.02); q.cuff.quaternion.copy(q.arm.quaternion); }
      kHeat.rotation.z = -1.9 + o.heat * 1.25; kVol.rotation.z = -2.2 + o.vol * 4.4; uDome.uDomeP.value.copy(lampAt).applyMatrix4(g.matrixWorld); uDome.uDomeC.value.copy(lampC).multiplyScalar(o.on && o.dome ? 0.05 + o.dark * 0.8 : 0);
      // needles lag behind, as the old ones do; the tank float swims a little
      const to = [o.kmh / 160, o.rpm / 8000, o.on ? 0.20 + 0.42 * Math.min(1, Math.max(0, (o.cabin + 12) / 30)) : 0, o.on ? 0.62 * (o.bat ?? 1) : 0, o.on ? o.fuel + (o.az || 0) * 0.008 : 0]; needles.forEach((q, i) => { q.v += (Math.min(1, Math.max(0, to[i])) - q.v) * (1 - Math.exp(-o.dt * (i < 2 ? 9 : 2.2))); const a = q.a0 + (q.a1 - q.a0) * q.v + (i === 0 && o.kmh > 12 ? Math.sin(o.kmh * 0.7 + (tw += o.dt) * 21) * 0.010 : 0); q.nd.rotation.z = -a; });
      faces.color.setScalar(o.on ? 0.75 + 0.25 * (1 - o.dark) : 0.12 + 0.5 * (1 - o.dark)); if (o.on && o.dark > 0.3) faces.color.multiply(NIGHT); const S0 = STATIONS[o.radio]; kTune.rotation.z = S0 ? (parseFloat(S0.freq.replace(',', '.')) - 98) * 0.22 : 0;
      const k2 = [o.radio, o.on, o.clock, o.heat, Math.round(o.cabin)].join(); if (k2 !== key2) { key2 = k2; rc.fillStyle = o.on && o.radio >= 0 ? '#e9c98a' : '#3a3226'; rc.fillRect(0, 0, 384, 128); if (o.on) { const S = STATIONS[o.radio], X = f => 22 + (f - 88) / 20 * 340; rc.fillStyle = rc.strokeStyle = S ? '#3a2412' : '#8a7550'; rc.textAlign = 'center'; rc.font = `700 22px ${FONT}`; rc.lineWidth = 2; for (let f = 88; f <= 108; f++) { rc.beginPath(); rc.moveTo(X(f), 30); rc.lineTo(X(f), f % 4 ? 40 : 48); rc.stroke(); if (f % 4 === 0) rc.fillText(f, X(f), 22); }
        if (S) { rc.fillStyle = '#c8321a'; rc.fillRect(X(parseFloat(S.freq.replace(',', '.'))) - 3, 26, 6, 32); } rc.fillStyle = S ? '#2a1a0c' : '#a08a60'; rc.textAlign = 'left'; rc.font = `700 34px ${FONT}`; rc.fillText(S ? S.name : 'Sönülü', 16, 100); rc.textAlign = 'right'; rc.fillText(o.clock, 368, 100); } rt.needsUpdate = true; }
    },
  }; return api;
}
