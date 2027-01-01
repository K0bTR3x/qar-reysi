// The cows of the farm: one shape drawn many times, each with its own coat. They chew, eat, breathe, wave the tail and turn the head to whoever comes near.
import * as THREE from 'three';
import * as T from './track.js';
import { COW } from './cowmesh.js';
import { ENV } from './env.js';
import { indoors, toWorld, STALLS } from './room.js';

// name in the hint, coat, patches, how much of them (-1 none), size
const RED = 0x8a4524, TAN = 0xb9834e, BLACK = 0x2a2422, MILK = 0xe9dfcc, DARK = 0x54301d, GREY = 0x8d8378;
const WHO = [['Ağcanı', MILK, TAN, 0.62], ['Maralı', RED, MILK, 0.5], ['Qaraqaşı', BLACK, MILK, 0.42], ['Ceyranı', TAN, MILK, 0.6], ['Sarını', 0xc9985c, MILK, -1], ['Alagözü', BLACK, MILK, 0.55], ['Qızılı', RED, MILK, 0.66], ['Zanbağı', MILK, BLACK, 0.5], ['Fındığı', DARK, MILK, 0.7], ['Ulduzu', RED, MILK, 0.4], ['Bənövşəni', GREY, MILK, 0.55], ['Şəkəri', MILK, RED, 0.45], ['Gülgəzi', TAN, MILK, 0.45], ['Qaratəli', BLACK, MILK, 0.7], ['Müdiri', 0x3a2219, DARK, 0.6, 1.2]]; // the last one is the bull
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), PIV = [1.02, 0.62];

export function makeHerd(scene, R) {
  const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), P = new Int16Array(raw(COW.pos).buffer), Q = raw(COW.dat), pos = Array.from(P, v => v / 12000), dat = Array.from(Q);
  for (const s of [-1, 1]) for (const [r, x, y, z, k] of [[0.036, 0.142, 1.318, 1.168, 4], [0.011, 0.170, 1.334, 1.184, 9]]) { const g = new THREE.IcosahedronGeometry(r, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { pos.push(a.getX(i) + s * x, a.getY(i) + y, a.getZ(i) + z); dat.push(k, 255, 0, 0); } }
  const g = new THREE.InstancedBufferGeometry(), N = STALLS.length; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(0.577), 3)); g.setAttribute('aD', new THREE.BufferAttribute(new Uint8Array(dat), 4)); g.instanceCount = N;
  const at = new Float32Array(N * 4), look = new Float32Array(N * 4), A = new Float32Array(N * 3), B = new Float32Array(N * 3), S = new Float32Array(N * 4), col = new THREE.Color();
  const cows = STALLS.map(([x, z, turn], i) => {
    const [name, a, b, much, size = 0.94 + (i * 37 % 10) * 0.012] = WHO[i], [X, Z] = toWorld(R, x, z), yaw = R.ry + turn; at.set([X, R.y + R.floor + 0.02, Z, yaw], i * 4); col.set(a).toArray(A, i * 3); col.set(b).toArray(B, i * 3); S.set([size, i * 3.7 + 1, much, i * 1.9], i * 4);
    return { name, x: X, z: Z, y: R.y + R.floor, yaw, size, i, a: 0, p: 0, c: 0, r: 0, t: i * 7.3, pet: 0 };
  });
  const H = new THREE.InstancedBufferAttribute(look, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 4)); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 3)); g.setAttribute('iH', H);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), time = { value: 0 };
  m.onBeforeCompile = s => {
    s.uniforms.uCow = time; s.uniforms.uLum = ENV.uLum;
    s.vertexShader = /* glsl */`uniform float uCow; attribute vec4 aD,iAt,iS,iH; attribute vec3 iA,iB; varying vec3 vC,vA,vB; varying vec4 vK;\n` + s.vertexShader.replace('#include <begin_vertex>', /* glsl */`
      vec3 p=position; float t=uCow+iS.w, hw=aD.y/255., tw=aD.z/255., mz=abs(aD.x-1.)<.5?1.:0.; vC=position; vA=iA; vB=iB; vK=vec4(aD.x,iS.y,iS.z,hw);
      p.x*=1.+.013*sin(t*1.5)*(1.-hw)*step(.5,p.y); p.x+=tw*tw*(.20*sin(t*1.7)+.10*sin(t*3.1+1.)); p.z+=tw*tw*.05*sin(t*2.3);
      p.x+=mz*iH.z*.016*sin(t*5.2); p.y+=mz*iH.z*.012*cos(t*5.2);
      { float a=iH.y*hw, c=cos(a), s=sin(a); vec2 q=p.yz-vec2(${PIV[0]},${PIV[1]}); p.yz=vec2(${PIV[0]},${PIV[1]})+vec2(q.x*c-q.y*s,q.y*c+q.x*s); a=iH.x*hw; c=cos(a); s=sin(a); q=vec2(p.x,p.z-${PIV[1]}); p.x=q.x*c+q.y*s; p.z=${PIV[1]}+q.y*c-q.x*s; p.z+=iH.w*hw; }
      p*=iS.x; { float c=cos(iAt.w), s=sin(iAt.w); p=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x)+iAt.xyz; } vec3 transformed=p;`);
    s.fragmentShader = /* glsl */`uniform float uLum; varying vec3 vC,vA,vB; varying vec4 vK;
      float cowN(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 a=vec4(0.,1.,57.,58.)+dot(i,vec3(1.,57.,113.)); vec4 u=fract(sin(a)*43758.5453), v=fract(sin(a+113.)*43758.5453); vec4 w=mix(u,v,f.z); vec2 k=mix(w.xz,w.yw,f.x); return mix(k.x,k.y,f.y); }\n` + s.fragmentShader.replace('#include <color_fragment>', /* glsl */`
      { float k=floor(vK.x+.5); float n=cowN(vC*vec3(2.3,2.1,2.0)+vK.y*7.); vec3 c=mix(vA,vB,step(vK.z,n)*step(0.,vK.z));
        if(vK.z>0.&&vC.z>1.02&&vC.y>1.12&&abs(vC.x)<.055+.03*sin(vK.y*5.)) c=mix(c,vec3(.80,.72,.60),.92); // a blaze on the forehead
        if(k>.5&&k<1.5) c=mix(vec3(.62,.32,.27),vA*.5,step(vK.z,.41)); else if(k>1.5&&k<2.5) c=vec3(.52,.43,.28); else if(k>2.5&&k<3.5) c=vec3(.07,.055,.045); else if(k>3.5&&k<4.5) c=vec3(.012,.009,.008); else if(k>4.5&&k<5.5) c=vec3(.10,.04,.035); else if(k>5.5&&k<6.5) c=vec3(.66,.36,.31); else if(k>7.5&&k<8.5) c=vA*.35; else if(k>8.5) c=vec3(1.);
        diffuseColor.rgb=c; }`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(.02+.10*uLum);');
  };
  m.customProgramCacheKey = () => 'cow'; indoors(m); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.receiveShadow = true; scene.add(mesh);
  const V = new THREE.Vector3(), nose = (q, x, y, z, out) => { const s = q.size, c = Math.cos(q.yaw + q.a), n = Math.sin(q.yaw + q.a), d = z - PIV[1], h = y - PIV[0], cp = Math.cos(q.p), sp = Math.sin(q.p), Y = PIV[0] + h * cp - d * sp, D = d * cp + h * sp + q.r, bx = Math.sin(q.yaw) * PIV[1], bz = Math.cos(q.yaw) * PIV[1]; return out.set(q.x + s * (bx + n * D + c * x), q.y + s * Y, q.z + s * (bz + c * D - n * x)); };
  return {
    mesh, cows,
    // the cow whose head is within reach
    near(w) { let best = null, bd = 1.35; for (const q of cows) { nose(q, 0, 1.2, 1.3, V); const d = Math.hypot(V.x - w.x, V.z - w.z); if (d < bd) { bd = d; best = q; } } return best; },
    pet(q) { q.pet = 2.6; },
    cheeks(q, L, R) { const s = Math.sin(time.value * 5) * 0.035; nose(q, -0.15, 1.27 + s, 1.17, L); nose(q, 0.15, 1.27 - s, 1.17, R); },
    update(dt, who) { // who: the player when he is in the barn
      mesh.visible = R.near.visible; if (!mesh.visible) return; time.value += dt; const e = 1 - Math.exp(-dt * 3);
      for (const q of cows) {
        q.t += dt; q.pet = Math.max(0, q.pet - dt); const dx = who ? who.x - q.x : 0, dz = who ? who.z - q.z : 0, d = who ? Math.hypot(dx, dz) : 99, w = wrap(Math.atan2(dx, dz) - q.yaw), sees = d < 3.4 && Math.abs(w) < 1.3, u = q.t % 31, eat = !q.pet && u > 14 && !(sees && d < 2.6);
        const a = sees ? T.clamp(w, -0.55, 0.55) : eat ? Math.sin(q.t * 0.5) * 0.12 : Math.sin(q.t * 0.23) * 0.3 * (Math.sin(q.t * 0.11) > 0 ? 1 : 0.2), p = eat ? 0.50 + 0.05 * Math.sin(q.t * 1.3) : q.pet ? 0.06 : 0.03 * Math.sin(q.t * 0.7);
        q.a += (a - q.a) * e; q.p += (p - q.p) * e; q.c += ((q.pet ? 0 : 1) - q.c) * e; q.r += ((q.pet ? 0.12 : 0) - q.r) * e; look.set([q.a, q.p, q.c, q.r], q.i * 4);
      }
      H.needsUpdate = true;
    },
  };
}
