// Terrain, road, frozen lake, forest and props, all with textures made in bake.js.
import * as THREE from 'three';
import * as T from './track.js';
import { SUN, SUN_COLOR } from './sky.js';
import { bakeTrees, tuftTexture } from './bake.js';
import { ENV } from './env.js';
import { STOPS } from './trip.js';
import { buildPlaces } from './town.js';

const { clamp, lerp, smooth, rng } = T;
export const FX = {}; // effect uniforms shared by every material
for (const k of ['ao', 'shadow', 'refl', 'part', 'vol', 'blur']) FX[k] = { value: 1 };
export const MIRROR = { tRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflY: { value: 0 }, uReflOn: { value: 0 } };
export const LOD = { near: 78, far: 460, shadow: 135, proxy: 260, trees: null, grass: [] };
export const TIME = { value: 0 }, FRAME = { value: 0 }; // FRAME rotates sampling noise so the temporal pass averages it out

const COMMON = /* glsl */`
varying vec3 vWP; varying vec3 vWN; varying vec4 vTown;
uniform float uWetR,uDark,uRefl,uTime,uReflY,uReflOn,uCover,uLampI; uniform vec3 uLampP,uLampD; uniform vec2 uLampX;
uniform sampler2D tSnowN,tSnowM,tMudN,tMudM,tPackN,tPackM,tIceN,tIceM,tRefl; uniform mat4 uReflM;
float snowZone(vec2 p,float n){return max(uCover*.72,smoothstep(${T.MUD.a}.,${T.MUD.b}.,length(p-vec2(${T.MUD.x}.,${T.MUD.z}.))+n));}
vec2 slope(vec4 t){vec3 n=t.xyz*2.-1.;return n.xy/max(n.z,.2);}
vec3 toView(vec3 n){return normalize((viewMatrix*vec4(n,0.)).xyz);}
vec3 sNrm; float sRough,sAO,sSnow,sThin,sMirror; vec2 sWob;
vec3 planar(vec2 wob,float rough){
  vec4 p=uReflM*vec4(vWP,1.); vec2 uv=p.xy/p.w+wob;
  vec3 c=vec3(0.); float r=.0015+rough*.02;
  for(int i=0;i<3;i++){float a=float(i)*2.4+fract(gl_FragCoord.x*.37+gl_FragCoord.y*.71)*6.28;c+=min(texture2D(tRefl,uv+vec2(cos(a),sin(a)*1.7)*r*float(i)*.5).rgb,vec3(12.));}
  return c/3.;
}
float glint(vec3 p,vec3 v){
  vec2 q=p.xz*42.; vec2 i=floor(q); vec2 h=fract(sin(vec2(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3))))*43758.5453);
  float d=length(fract(q)-.2-.6*h);
  float a=fract(h.x*7.+dot(v,vec3(9.,6.,11.))*(.7+h.y));
  return smoothstep(.22,.05,d)*smoothstep(.955,1.,a);
}`;

// Subsurface scattering for snow: per-channel wrapped diffusion, coloured shadow bleed and back-lit glow
const SSS = /* glsl */`
{
  vec3 L=directLight.direction, S=directLight.color;
  float nl=dot(geometryNormal,L);
  vec3 sunC=directionalLights[0].color; float vis=clamp(dot(S,vec3(.333))/max(dot(sunC,vec3(.333)),1e-4),0.,1.);
  vec3 wrap=vec3(.18,.32,.55);
  vec3 dif=max(vec3(0.),(vec3(nl)+wrap)/(1.+wrap))-max(0.,nl);
  float back=pow(clamp(dot(geometryViewDir,-normalize(L+geometryNormal*.45)),0.,1.),3.);
  float k=sSnow;
  reflectedLight.directDiffuse+=k*S*dif*diffuseColor.rgb*vec3(.62,.86,1.1)*.32;
  reflectedLight.directDiffuse+=k*sunC*(vis*(1.-vis)*4.)*vec3(.05,.13,.24)*.32;
  reflectedLight.directDiffuse+=k*sunC*(.25+.75*vis)*back*sThin*vec3(.30,.62,.80)*.5;
  reflectedLight.directSpecular+=sSnow*S*glint(vWP,normalize(cameraPosition-vWP))*1.6*smoothstep(38.,6.,length(cameraPosition-vWP));
}
if(vTown.z*uDark>.01){ // street lamps: warm pools along the kerb
  float s=mod(vTown.y,30.)-15., e=vTown.x-6.; float p=exp(-(e*e+s*s)/46.)*1.0+exp(-(e*e*.35+s*s)/150.)*.22; p=mix(.34,p,vTown.w);
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.62,.30)*p*vTown.z*uDark*1.15;
}
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.50,.68,1.)*uDark*.055;
if(uLampI>.001){ // headlights, in world space
  vec3 q=vWP-uLampP; float r=length(q); q/=r; float c=dot(q,uLampD), b=smoothstep(.80,.985,c)*.75+smoothstep(.96,.999,c)*.9;
  b+=uLampX.x*smoothstep(.40,.92,c)*1.1*smoothstep(26.,8.,r)+uLampX.y*(smoothstep(.86,.99,c)*.5+smoothstep(.975,.999,c)*1.1); // fog lamps near by, the roof bar far ahead
  float nl=max(dot(sNrm,-q)*.88+.12,0.);
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.84,.60)*uLampI*b*nl*smoothstep(95.+60.*uLampX.y,40.+40.*uLampX.y,r)/(1.+r*r*(.0045-.0022*uLampX.y));
}`;

let TEX, TREE;
export function patch(mat, { head = '', color = '', vhead = '', vert = '', after = '', uni = {}, key, cheap }) {
  mat.onBeforeCompile = s => {
    s.uniforms.uRefl = FX.refl; s.uniforms.uTime = TIME; s.uniforms.uFrame = FRAME; for (const k of ['uWetR', 'uCover', 'uLampP', 'uLampD', 'uLampI', 'uLampX', 'uDark']) s.uniforms[k] = ENV[k]; Object.assign(s.uniforms, MIRROR, uni);
    for (const k of ['snow', 'mud', 'pack', 'ice']) for (const m of 'NM') s.uniforms['t' + k[0].toUpperCase() + k.slice(1) + m] = { value: TEX[k + m] };
    s.vertexShader = 'varying vec3 vWP; varying vec3 vWN; varying vec4 vTown;\n' + vhead + '\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTown=vec4(0.);\n' + vert)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wq=vec4(transformed,1.); vec3 wn=objectNormal;
        #ifdef USE_INSTANCING
          wq=instanceMatrix*wq; wn=mat3(instanceMatrix)*wn;
        #endif
        vWP=(modelMatrix*wq).xyz; vWN=normalize(mat3(modelMatrix)*wn); }`);
    s.fragmentShader = (cheap ? '#define CHEAP_SHADOW\n' : '') + COMMON + head + '\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        sNrm=normalize(vWN)*(gl_FrontFacing?1.:-1.); sRough=roughness; sAO=1.; sSnow=0.; sThin=0.; sMirror=0.; sWob=vec2(0.);
        ${color}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=sRough;')
      .replace('#include <normal_fragment_maps>', 'normal=toView(sNrm);')
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + SSS)
      .replace('#include <aomap_fragment>', `
        reflectedLight.indirectDiffuse*=sAO; reflectedLight.indirectSpecular*=sAO;
        reflectedLight.directDiffuse*=mix(1.,sAO,.35);
        if(sMirror>.003 && uRefl*uReflOn>.5){
          float near=smoothstep(.55,.2,abs(vWP.y-uReflY));
          vec3 V=normalize(cameraPosition-vWP); float F=.05+.95*pow(1.-clamp(dot(sNrm,V),0.,1.),4.);
          float k=sMirror*near;
          reflectedLight.indirectSpecular*=1.-k; reflectedLight.indirectDiffuse*=1.-k*F;
          totalEmissiveRadiance+=planar(sWob,sRough)*k*F;
        }
        ${after}`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

// ---------- Ground (terrain + road ribbon share one shader) ----------
function groundMaterial(road) {
  return patch(new THREE.MeshStandardMaterial({ roughness: 0.9 }), {
    key: 'ground' + road, uni: road ? { uBay: { value: T.BAYS.map(b => new THREE.Vector4(b.x, b.z, b.tx, b.tz)) } } : {},
    vhead: road ? 'attribute vec2 aRoad; attribute vec4 aDir; attribute float aJn; varying vec2 vRoad; varying vec3 vDir;' : '',
    vert: road ? 'vRoad=aRoad; vDir=aDir.xyz; vTown=vec4(aRoad,aDir.w,aJn);' : '',
    head: road ? `varying vec2 vRoad; varying vec3 vDir; uniform vec4 uBay[${T.BAYS.length}];` : '',
    color: /* glsl */`
    {
      vec2 w=vWP.xz, uA=w/5.5, uB=w.yx/19.+.3;
      vec4 sM=texture2D(tSnowM,uA), sM2=texture2D(tSnowM,uB), mM=texture2D(tMudM,w/4.2);
      float macro=texture2D(tSnowM,w/150.).b, mid=texture2D(tMudM,w/47.).b;
      float zone=snowZone(w,(macro-.5)*170.);
      // even the lowland keeps patches of old snow between the dry grass
      float cov=smoothstep(0.,.26,max(zone*1.6,.52+(mid-.5)*1.5+(sM2.b-.5)*.9)-.20-(1.-sNrm.y)*.55-mM.b*.42*(1.-zone*.75));
      vec3 soil=mix(vec3(.050,.034,.022),vec3(.170,.118,.072),mM.b);
      vec3 turf=mix(vec3(.105,.082,.042),vec3(.330,.250,.130),clamp(mM.b*.7+sM.b*.7-.3,0.,1.));
      vec3 g=mix(soil,turf,smoothstep(.34,.60,mid+(sM2.b-.5)*.5));
      vec2 sl=slope(texture2D(tMudN,w/4.2))*.8, ss=slope(texture2D(tSnowN,uA))*.55+slope(texture2D(tSnowN,uB)).yx*.75;
      float rg=mM.g*.35+.6, ag=mM.r;
      vec3 snow=mix(vec3(.70,.76,.86),vec3(.88,.905,.94),smoothstep(.3,.65,sM.b*.5+sM2.b*.5));
      float wet=0.;
    ${road ? /* glsl */`
      vec2 r=vec2(vRoad.x/5.5,vRoad.y/6.2); vec2 T=vDir.xy, Lf=vec2(T.y,-T.x);
      vec4 rM=texture2D(tMudM,r), pM=texture2D(tPackM,r*vec2(1.,.8));
      float ax=abs(vRoad.x); for(int i=0;i<${T.BAYS.length};i++){ vec2 d=w-uBay[i].xy; float e=max(abs(dot(d,uBay[i].zw))-3.6,abs(d.x*uBay[i].w-d.y*uBay[i].z)-1.5)+(sM.b-.5)*1.1; ax=mix(ax,min(ax,1.45),smoothstep(.3,-.2,e)); } // cleared like the road itself
      float a=ax+(sM.b-.5)*3.2+(mM.b-.5)*1.1;
      float m=smoothstep(5.1,4.3,a)*vDir.z, q=(ax-.92)/.36, ruts=vTown.w*exp(-q*q), lane=vTown.w*exp(-q*q*.16);
      vec2 mt=slope(texture2D(tMudN,r))*mix(.85,.45,ruts); mt=(mt.x*Lf+mt.y*T)*vTown.w;
      vec2 pt=slope(texture2D(tPackN,r*vec2(1.,.8)))*.8; pt=(pt.x*Lf+pt.y*T)*vTown.w;
      vec3 mud=mix(vec3(.036,.023,.014),vec3(.150,.100,.060),smoothstep(.2,.9,rM.b)); mud*=(1.-.45*ruts)*(1.-.38*uWetR);
      g=mix(g,mud,m); sl=mix(sl,mt,m); rg=mix(rg,mix(mix(.22,.80,rM.b)-.12*lane,.12+.26*rM.b,uWetR*.85),m); ag=mix(ag,rM.r,m);
      // standing water: long glossy stretches in the ruts, pools elsewhere
      float pn=texture2D(tSnowM,vec2(vRoad.x/21.+.13,vRoad.y/37.)).b*.72+texture2D(tMudM,vec2(vRoad.x/9.,vRoad.y/15.)).b*.28;
      wet=m*smoothstep(.575,.603,pn*.8+.105+uWetR*.055+ruts*.115-rM.b*.05)*smoothstep(4.4,3.0,ax);
      // snow holds on between and outside the wheel lanes; a storm lays it over everything
      float keep=zone*(.62+.55*smoothstep(2.1,4.4,ax)+.18*smoothstep(.55,.05,ax))+uCover*.45-lane*.62+(pM.b-.5)*.95+(mid-.5)*.7-rM.b*.22-.16*vDir.z;
      float rc=smoothstep(.12,.42,keep)*smoothstep(.02,.35,zone);
      cov=mix(cov,rc,m); wet*=1.-smoothstep(.10,.55,cov);
      vec3 pk=mix(vec3(.42,.45,.52),vec3(.74,.78,.85),smoothstep(.25,.7,pM.b)); pk=mix(pk,vec3(.25,.19,.14),clamp(lane*.55+(1.-pM.b)*.25,0.,.6)); pk*=1.-.30*uWetR;
      snow=mix(snow,pk,m); ss=mix(ss,pt,m);
      // thrown dirt on the verge
      float dirt=(1.-m)*smoothstep(8.4,4.4,ax)*smoothstep(.46,.70,mM.b*.7+sM.b*.45)*vDir.z; snow=mix(snow,vec3(.20,.145,.10),dirt*.62);
      sM.r=mix(sM.r,pM.r,m); sM.g=mix(sM.g,pM.g*.8-lane*.15,m);
      sThin=smoothstep(4.6,6.6,ax)*(1.-smoothstep(7.6,10.,ax))*vDir.z;
    ` : ''}
      vec3 c=mix(g,snow,cov); c=mix(c,vec3(.030,.023,.017),wet); diffuseColor.rgb=c;
      vec2 sp=mix(sl,ss,cov)*(1.-wet);
      // the raised edge where snow ends on bare ground
      float lip=cov*(1.-cov)*4.; sp+=lip*vec2(sM.b-.5,mM.b-.5)*.9;
      sWob=vec2(sin(vWP.x*3.+uTime*1.7),cos(vWP.z*3.4+uTime*1.3))*.0012*wet;
      { vec2 gn2=mix(sNrm.xz,vec2(0.),wet)+sp*sNrm.y; sNrm=normalize(vec3(gn2.x,max(sNrm.y,.05),gn2.y)); }
      sRough=mix(mix(rg,sM.g,cov),.05,wet); sAO=mix(mix(ag,sM.r,cov),1.,wet)*(1.-lip*.22);
      sSnow=cov; sThin=max(sThin,.12)*cov; sMirror=wet;
    }`,
  });
}

function buildTerrain(group) {
  const n = 560, cell = 2 * T.HALF / n, w = n + 1;
  const H = new Float32Array(w * w);
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
    const x = i * cell - T.HALF, z = j * cell - T.HALF, q = T.nearest(x, z);
    // tuck the coarse grid under the detailed road ribbon
    H[j * w + i] = T.baseHeight(x, z, q) - 0.9 * smooth(11.2, 8.2, q.d);
  }
  const at = (i, j) => H[clamp(j, 0, n) * w + clamp(i, 0, n)];
  const mat = groundMaterial(false), C = 32;
  for (let cj = 0; cj < n; cj += C) for (let ci = 0; ci < n; ci += C) {
    const pos = [], nor = [], idx = [];
    for (let j = 0; j <= C; j++) for (let i = 0; i <= C; i++) {
      const a = ci + i, b = cj + j;
      pos.push(a * cell - T.HALF, at(a, b), b * cell - T.HALF);
      const nx = at(a - 1, b) - at(a + 1, b), nz = at(a, b - 1) - at(a, b + 1), l = Math.hypot(nx, nz, 2 * cell);
      nor.push(nx / l, 2 * cell / l, nz / l);
      if (i < C && j < C) { const k = j * (C + 1) + i; idx.push(k, k + C + 1, k + 1, k + 1, k + C + 1, k + C + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m);
  }
}

// 1 on a clean stretch, 0 where two roads are equally near: hides the seam between their ribbons
const nearJoint = T.JOINTS.map(j => [...Array(T.N).keys()].filter(i => Math.hypot(T.RX[i] - T.RX[j], T.RZ[i] - T.RZ[j]) < 44));
function blend(x, z, u, id) {
  let d = 99; T.JOINTS.forEach((j, n) => { if (Math.hypot(x - T.RX[j], z - T.RZ[j]) < 32) for (const i of nearJoint[n]) if (T.RID[i] !== id) d = Math.min(d, Math.hypot(x - T.RX[i], z - T.RZ[i])); });
  return smooth(0.4, 5, d - u);
}
function buildRoad(group) {
  const us = [-11.4, -10, -8.8, -7.8, -7, -6.2, -5.4, -4.6, -3.2, -1.7, -1.3, -0.92, -0.5, 0, 0.5, 0.92, 1.3, 1.7, 3.2, 4.6, 5.4, 6.2, 7, 7.8, 8.8, 10, 11.4];
  const mat = groundMaterial(true), K = us.length, C = 85, q = {};
  for (const R of T.ROADS) {
    const last = R.b - R.a - 1, rows = last + (R.open ? 6 : R.loop ? 1 : 0); // a dead end runs on a little to close its turning place
    const P = [], Y = [], hid = [];
    for (let g = 0; g <= rows; g++) {
      const over = R.loop ? 0 : Math.max(0, g - last), i = R.loop ? T.adv(R.a, g) : Math.min(R.a + g, R.b - 1), o = over * T.STEP;
      for (const u of us) {
        const x = T.RX[i] + T.TZ[i] * u + T.TX[i] * o, z = T.RZ[i] - T.TX[i] * u + T.TZ[i] * o; T.nearest(x, z, q);
        P.push(x, z); Y.push(T.baseHeight(x, z, q) + (q.d < 11 ? T.profile(q.u, q.i, q.t, q.land) : 0)); hid.push(q.r !== R.id && q.d < Math.abs(u) - 1.4); // another road's ribbon is the visible one here
      }
    }
    for (let c = 0; c < rows; c += C) {
      const pos = [], nor = [], rd = [], dir = [], jn = [], idx = [], e = Math.min(C, rows - c);
      for (let k = 0; k <= e; k++) {
        const g = c + k, over = R.loop ? 0 : Math.max(0, g - last), i = R.loop ? T.adv(R.a, g) : Math.min(R.a + g, R.b - 1);
        const g0 = R.loop && g === 0 ? rows - 1 : Math.max(0, g - 1), g1 = R.loop && g === rows ? 1 : Math.min(rows, g + 1), dl = (R.loop ? 2 : g1 - g0) * R.step;
        for (let a = 0; a < K; a++) {
          const v = g * K + a, a0 = Math.max(0, a - 1), a1 = Math.min(K - 1, a + 1), du = (Y[g * K + a1] - Y[g * K + a0]) / (us[a1] - us[a0]), ds = (Y[g1 * K + a] - Y[g0 * K + a]) / dl;
          pos.push(P[v * 2], Y[v] - (Math.abs(us[a]) > 11 ? 0.45 : 0) + (hid[v] ? -0.5 : 0.004 * R.id), P[v * 2 + 1]);
          const nx = -(du * T.TZ[i] + ds * T.TX[i]), nz = -(-du * T.TX[i] + ds * T.TZ[i]), l = Math.hypot(nx, 1, nz);
          nor.push(nx / l, 1 / l, nz / l); rd.push(us[a], g * R.step); dir.push(T.TX[i], T.TZ[i], T.LAND[i] * smooth(5, 1, over), T.TWN[i]); jn.push(blend(P[v * 2], P[v * 2 + 1], Math.abs(us[a]), R.id));
          if (k < e && a < K - 1) { const w = k * K + a; idx.push(w, w + K, w + 1, w + 1, w + K, w + K + 1); }
        }
      }
      const g = new THREE.BufferGeometry();
      for (const [n, arr, s] of [['position', pos, 3], ['normal', nor, 3], ['aRoad', rd, 2], ['aDir', dir, 4], ['aJn', jn, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(arr, s));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = m.castShadow = true; group.add(m);
    }
  }
}

function buildLake(group) {
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.1 }), {
    key: 'lake',
    color: /* glsl */`
    {
      vec2 w=vWP.xz; vec4 iM=texture2D(tIceM,w/21.), iM2=texture2D(tIceM,w.yx/8.3+.2), sM=texture2D(tSnowM,w/6.);
      float drift=texture2D(tSnowM,w/58.+.4).b*.75+texture2D(tMudM,w/23.).b*.25;
      float sn=smoothstep(.53,.60,drift+(sM.b-.5)*.16);
      vec3 deep=mix(vec3(.012,.060,.085),vec3(.050,.165,.200),texture2D(tSnowM,w/33.).b);
      vec3 ice=deep+vec3(.42,.55,.60)*(smoothstep(.45,.95,iM.b)*.75+smoothstep(.5,1.,iM2.b)*.3);
      diffuseColor.rgb=mix(ice,vec3(.86,.90,.95),sn);
      vec2 s=mix(slope(texture2D(tIceN,w/21.))*.25+slope(texture2D(tIceN,w/8.3))*.12,slope(texture2D(tSnowN,w/6.))*.6,sn);
      sNrm=normalize(vec3(s.x,1.,s.y));
      sRough=mix(.07+iM.g*.35,sM.g,sn); sAO=mix(1.,sM.r,sn);
      sSnow=sn; sThin=.15*sn; sMirror=1.-sn; sWob=s*.05;
    }`,
  });
  const g = new THREE.CircleGeometry(T.LAKE.r * 1.6, 72).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.set(T.LAKE.x, T.LAKE.y, T.LAKE.z); m.receiveShadow = true;
  group.add(m); return m;
}

// ---------- Forest ----------
export const colliders = new Map(); // 10 m hash of {x,z,r}
const ck = (x, z) => Math.floor(x / 10) * 4096 + Math.floor(z / 10);
export const addCollider = (x, z, r, car = false) => { /* car: people walk through it */ const k = ck(x, z); const c = { x, z, r, car, off: false }; (colliders.get(k) || colliders.set(k, []).get(k)).push(c); return c; };
export function near(x, z, fn) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = colliders.get(ck(x + a * 10, z + b * 10)); if (l) for (const c of l) c.off || fn(c); } }

// needles, snow and shade are the same for a modelled tree and for its picture
const LEAF = /* glsl */`
void leaf(inout vec4 dc,vec4 t,float ao,float id,float zone){
  vec3 g=mix(vec3(.012,.021,.015),mix(vec3(.070,.100,.052),vec3(.046,.084,.062),id),t.r)*mix(.55,1.,ao);
  float s=smoothstep(.16,.44,t.g*(.42+.62*clamp(zone*1.3+.25,0.,1.))-.16*(1.-id));
  dc.rgb=mix(g,mix(vec3(.38,.46,.60),vec3(.80,.85,.91),t.b*t.b),s); sSnow=s*.7; sThin=.5*s; sAO=mix(.38,1.,ao)*mix(.75,1.,max(t.r,s)); sRough=.86;
}`;
const BILL = /* glsl */`{ mat3 im=mat3(instanceMatrix); vec3 b=instanceMatrix[3].xyz, to=normalize(vec3(cameraPosition.x-b.x,0.,cameraPosition.z-b.z)), rt=vec3(to.z,0.,-to.x);
  float fl=fract(b.x*.37+b.z*.73)<.5?-1.:1.; vec3 q=rt*(position.x*length(im[0])*fl)+im[1]*position.y; transformed=vec3(dot(q,im[0])/dot(im[0],im[0]),dot(q,im[1])/dot(im[1],im[1]),dot(q,im[2])/dot(im[2],im[2])); VOUT }`;
const nearTree = tree => patch(new THREE.MeshStandardMaterial({ map: tree.bough, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85 }), {
  key: 'tree', cheap: true, vhead: 'attribute float aLeaf; varying float vLeaf; varying vec3 vBase; uniform float uTime;',
  vert: `vLeaf=aLeaf; vBase=instanceMatrix[3].xyz; transformed.xz+=sin(uTime*1.1+vBase.x*.3+transformed.y*.35)*vec2(.05,.035)*aLeaf*transformed.y*.07;`,
  head: 'varying float vLeaf; varying vec3 vBase;' + LEAF,
  color: /* glsl */`{ vec4 t=diffuseColor; t.rgb/=max(t.a,.05); float id=fract(sin(dot(vBase.xz,vec2(12.98,78.2)))*43758.5), zone=snowZone(vBase.xz,(id-.5)*60.); sNrm=normalize(vWN);
    if(vLeaf<.01){ vec3 bark=mix(vec3(.040,.030,.024),vec3(.190,.140,.105),t.r); float s=smoothstep(.55,.75,texture2D(tSnowM,vWP.xz*.4+vWP.y*.21).b+dot(sNrm.xz,vec2(-.4,-.25)))*zone; diffuseColor.rgb=mix(bark,vec3(.80,.85,.92),s); sRough=.95; }
    else leaf(diffuseColor,t,vLeaf,id,zone); diffuseColor.a=t.a; }`,
});
const farTree = tree => patch(new THREE.MeshStandardMaterial({ map: tree.col, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }), {
  key: 'treeFar', cheap: true, vhead: 'varying vec3 vBase,vTo,vRt;', vert: BILL.replace('VOUT', 'vBase=b; vTo=to; vRt=rt*fl;'),
  head: 'varying vec3 vBase,vTo,vRt; uniform sampler2D tNor;' + LEAF, uni: { tNor: { value: tree.nor } },
  color: /* glsl */`{ vec4 t=diffuseColor; t.rgb/=max(t.a,.05); vec2 px=fwidth(vMapUv)*vec2(${tree.near.length * 512}.,1024.); float mip=max(0.,log2(max(px.x,px.y)));
    diffuseColor.a=clamp((t.a*(1.+mip*.28)-.5)/max(fwidth(t.a),.08)+.5,0.,1.); if(diffuseColor.a<.5)discard;
    float id=fract(sin(dot(vBase.xz,vec2(12.98,78.2)))*43758.5), zone=snowZone(vBase.xz,(id-.5)*60.); vec4 nt=texture2D(tNor,vMapUv); vec3 n=nt.xyz/max(nt.a,.05)*2.-1.;
    sNrm=normalize(vRt*n.x+vec3(0.,1.,0.)*n.y+vTo*n.z); leaf(diffuseColor,t,.35+.65*smoothstep(.05,.6,max(t.r,t.g)),id,zone); }`,
});

function buildForest(group) {
  const r = rng(1234), mat = nearTree(TREE), fmat = farTree(TREE), dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: TREE.col, alphaTest: 0.4 });
  dmat.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BILL.replace('VOUT', '')); };
  const kinds = TREE.near.map((g, i) => ({ near: g, far: TREE.far[i] }));
  const CS = 80, cells = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), nq = {};
  let count = 0;
  for (let z = -1330; z < 1330; z += 6.2) for (let x = -1330; x < 1330; x += 6.2) {
    const X = x + (r() - 0.5) * 5.4, Z = z + (r() - 0.5) * 5.4, a = r(), b = r(), c = r(), f = r();
    T.nearest(X, Z, nq);
    if (nq.d < 9.6 + f * 3 || T.lakeDist(X, Z) < 1.38 || (T.townDist(X, Z) < 1.12 && (a > 0.05 || nq.d < 34))) continue;
    const dens = 0.42 + 0.75 * T.fbm(X / 75, Z / 75, 3), dist = nq.d > 400 ? 60 : nq.d;
    let pr = clamp(dens, 0.05, 0.85) * (dist < 26 ? 0.8 : 1) * (dist > 90 ? 0.55 : 1) * (nq.d > 400 ? 0.5 : 1);
    if (a > pr) continue;
    const clear = props.some(o => Math.hypot(o.x - X, o.z - Z) < (o.r || 9)); if (clear) continue;
    const kind = b < 0.40 ? 0 : b < 0.72 ? 1 : b < 0.90 ? 2 : 3, sc = 0.72 + c * 0.62;
    e.set((r() - 0.5) * 0.07, r() * 6.28, (r() - 0.5) * 0.07); q.setFromEuler(e);
    const y = T.surface(X, Z, nq);
    m.compose(p.set(X, y - 0.1, Z), q, s.set(sc, sc * (0.9 + f * 0.25), sc));
    const key = kind + ':' + Math.floor(X / CS) + ':' + Math.floor(Z / CS);
    if (!cells.has(key)) cells.set(key, { kind, x: (Math.floor(X / CS) + 0.5) * CS, z: (Math.floor(Z / CS) + 0.5) * CS, mats: [] });
    cells.get(key).mats.push(...m.elements); count++;
    if (nq.d < 60) addCollider(X, Z, 0.3 * sc);
  }
  const lods = []; LOD.trees = mat;
  for (const c of cells.values()) {
    const n = c.mats.length / 16, attr = new THREE.InstancedBufferAttribute(new Float32Array(c.mats), 16);
    const mk = (g, mt, isFar) => { const im = new THREE.InstancedMesh(g, mt, n); im.instanceMatrix = attr; im.castShadow = isFar; im.receiveShadow = !isFar; if (isFar) im.customDepthMaterial = dmat; im.computeBoundingSphere(); im.visible = false; group.add(im); return im; };
    lods.push({ x: c.x, z: c.z, near: mk(kinds[c.kind].near, mat, false), far: mk(kinds[c.kind].far, fmat, true) });
  }
  // proxy=true: the light far model everywhere, used for the shadow map and the mirror
  return { count, update(cam, proxy) {
    for (const g of LOD.grass) g.visible = !proxy && Math.hypot(g.boundingSphere.center.x - cam.x, g.boundingSphere.center.z - cam.z) < 95 + g.boundingSphere.radius;
    for (const l of lods) {
      const d = Math.hypot(l.x - cam.x, l.z - cam.z), n = !proxy && d < LOD.near;
      l.near.visible = n; l.far.visible = !n && d < (proxy ? LOD.proxy : LOD.far); l.far.castShadow = d < LOD.shadow;
    }
  } };
}

// ---------- Rocks, grass, marker poles, gates, cabins ----------
const props = [];
function instanced(group, geo, mat, list, shadow = true) {
  const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m));
  im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); group.add(im); return im;
}
const banner = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const place = (i, u) => [T.RX[i] + T.TZ[i] * u, T.RZ[i] - T.TX[i] * u, Math.atan2(T.TX[i], T.TZ[i])];

// shared vertices give smooth normals
function weld(g) { const p = g.attributes.position, m = new Map(), P = [], I = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e4)).join(); if (!m.has(k)) { m.set(k, P.length / 3); P.push(p.getX(i), p.getY(i), p.getZ(i)); } I.push(m.get(k)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setIndex(I); return o; }
const std = o => new THREE.MeshStandardMaterial({ roughness: 0.7, ...o });
function buildProps(group) {
  const r = rng(55), D = new THREE.Object3D(), nq = {};
  const mat = (x, y, z, ry, sx, sy = sx, sz = sx, rx = 0, rz = 0) => { D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); return D.matrix.clone(); };

  buildPlaces(group, { std, banner, place, addCollider, props, mergeStatic });
  const clash = (x, z) => props.some(o => Math.hypot(o.x - x, o.z - z) < (o.r || 0));

  // Rocks
  const stone = lod => { const rg = weld(new THREE.IcosahedronGeometry(1, lod)), pa = rg.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), k = 0.80 + 0.46 * T.noise(x * 1.3 + 4, z * 1.3 + y * 1.7) + 0.16 * T.noise(x * 3.7, y * 3.7 + z * 3) + 0.06 * T.noise(x * 9, y * 9 + z * 7);
    pa.setXYZ(i, x * k, y * k * 0.72, z * k);
  }
  rg.computeVertexNormals(); return rg; }, RG = [stone(1), stone(4)];
  const rockMat = patch(new THREE.MeshStandardMaterial({ roughness: 0.9 }), {
    key: 'rock', color: `{ vec2 u=vWP.xz*.42+vWP.y*vec2(.31,.23); vec4 a=texture2D(tMudM,u), f=texture2D(tMudM,u*3.1+.4); vec2 s=slope(texture2D(tMudN,u))*.6+slope(texture2D(tMudN,u*3.1+.4))*.5;
      float zone=max(snowZone(vWP.xz,0.),.35), up=sNrm.y;
      vec3 c=mix(vec3(.075,.075,.078),vec3(.300,.290,.275),a.b*.65+f.b*.45); c=mix(c,vec3(.10,.105,.055),(1.-zone)*smoothstep(.45,.9,up+a.b*.3-.2)*.5);
      float sn=smoothstep(.40,.60,up*(.55+zone*.55)+(a.b-.5)*.45+(f.b-.5)*.2); diffuseColor.rgb=mix(c,vec3(.84,.88,.94),sn);
      sNrm=normalize(sNrm+vec3(s.x,s.y*.6,s.y)*.6*(1.-sn)+vec3(0.,.35,0.)*sn); sRough=mix(.55+a.g*.4,.8,sn); sAO=mix(a.r*f.r,1.,sn); sSnow=sn; sThin=.2; }` });
  const rocks = {};
  for (let i = 0; i < 4200; i++) {
    const k = (r() * T.N) | 0, u = (r() < 0.5 ? -1 : 1) * (7.6 + r() * r() * 42), [x, z] = place(k, u);
    T.nearest(x, z, nq); if (nq.d < 7.4 || T.BANK[k] < 0.5 || clash(x, z) || T.lakeDist(x, z) < 1.3) continue;
    const s = 0.13 + Math.pow(r(), 5) * 2.3;
    (rocks[(s > 0.5 ? 'b' : 's') + Math.floor(k / 60)] ||= []).push(mat(x, T.surface(x, z, nq) + s * 0.12, z, r() * 6.28, s * (0.8 + r() * 0.5), s, s * (0.8 + r() * 0.5), (r() - 0.5) * 0.5, (r() - 0.5) * 0.5));
    if (s > 0.55 && nq.d > 8) addCollider(x, z, s * 0.85);
  }
  for (const c in rocks) { const im = instanced(group, RG[+(c[0] === 'b')], rockMat, rocks[c], c[0] === 'b'); if (c[0] === 's') LOD.grass.push(im); }

  // Dry grass and bare bushes: two crossed cut-outs, one of four pictures each
  const gg = new THREE.BufferGeometry(), gp = [], gn = [], gu = [], gi = [];
  for (const [c, q] of [[1, 0.1], [-0.35, 0.94]]) { const k = gp.length / 3; gp.push(-c * 0.62, -0.06, -q * 0.62, c * 0.62, -0.06, q * 0.62, c * 0.62, 0.98, q * 0.62, -c * 0.62, 0.98, -q * 0.62); gn.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0); gu.push(0, 0, 1, 0, 1, 1, 0, 1); gi.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  for (const [n, a, z] of [['position', gp, 3], ['normal', gn, 3], ['uv', gu, 2]]) gg.setAttribute(n, new THREE.Float32BufferAttribute(a, z)); gg.setIndex(gi);
  const grassMat = patch(new THREE.MeshStandardMaterial({ map: tuftTexture(), alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.95 }), {
    key: 'grass', cheap: true, vhead: 'varying float vTip,vId; uniform float uTime;',
    vert: 'vTip=uv.y; { vec3 b=instanceMatrix[3].xyz; vId=fract(sin(dot(b.xz,vec2(12.98,78.2)))*43758.5); float cell=vId<.12?3.:floor(fract(vId*17.)*3.); vMapUv=vec2((cell+.006+uv.x*.988)*.25,uv.y); if(cell>2.5)transformed*=1.7; transformed.xz+=sin(uTime*1.9+b.x*.6+b.z*.3)*vec2(.05,.03)*uv.y*uv.y; }', head: 'varying float vTip,vId;',
    color: `{ vec4 t=diffuseColor; t.rgb/=max(t.a,.08); t.rgb*=t.rgb; float zone=snowZone(vWP.xz,0.); sNrm=vec3(0.,1.,0.); float frost=smoothstep(.35,.0,vTip)*.55+zone*.18; vec3 c=t.rgb*mix(.62,1.05,vTip)*mix(vec3(.92,.86,.74),vec3(1.05,1.,.94),vId);
      diffuseColor=vec4(mix(c,vec3(.80,.84,.90),clamp(frost*max(zone,.35),0.,1.)),smoothstep(.10,.45,t.a)); sAO=mix(.45,1.,vTip); }` });
  const cells = {};
  for (let i = 0; i < 30000; i++) {
    const k = (r() * T.N) | 0, u = (r() < 0.5 ? -1 : 1) * (5.0 + r() * r() * 26), [x, z] = place(k, u);
    if (r() < T.snowAt(x, z) * 0.35 || T.fbm(x / 14, z / 14, 2) < 0.02 - r() * 0.35) continue;
    T.nearest(x, z, nq); if (nq.d < 5 || T.TWN[k] > 0.3 || clash(x, z) || T.lakeDist(x, z) < 1.3) continue;
    const s = 0.45 + r() * 0.75; (cells[Math.floor(k / 60)] ||= []).push(mat(x, T.surface(x, z, nq), z, r() * 6.28, s));
  }
  for (const c in cells) LOD.grass.push(instanced(group, gg, grassMat, cells[c], false));

  // Marker poles
  const pole = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  pole.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY=position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <color_fragment>', 'diffuseColor.rgb=mix(vec3(.80,.13,.02),vec3(.95),step(1.0,vY)*step(vY,1.22));');
  };
  const poles = [];
  for (let i = 6; i < T.N; i += 11) for (const s of [-1, 1]) {
    if (T.BANK[i] < 0.6) continue; const [x, z] = place(i, s * 5.35); poles.push(mat(x, T.surface(x, z), z, 0, 1, 0.9 + r() * 0.2, 1, (r() - 0.5) * 0.16, (r() - 0.5) * 0.16));
  }
  instanced(group, new THREE.CylinderGeometry(0.028, 0.028, 1.7, 6).translate(0, 0.75, 0), pole, poles);

  // Corner boards
  for (const left of [true, false]) {
    const tex = banner(256, 128, (c, w, h) => { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#d3340c'; for (let i = 0; i < 3; i++) { const x = 20 + i * 80; c.beginPath(); const P = left ? [[x + 50, 10], [x, 64], [x + 50, 118], [x + 74, 118], [x + 24, 64], [x + 74, 10]] : [[x + 4, 10], [x + 54, 64], [x + 4, 118], [x + 28, 118], [x + 78, 64], [x + 28, 10]]; P.forEach(p => c.lineTo(...p)); c.fill(); } });
    const L = [], post = [];
    T.NOTES.filter(n => n.left === left && n.grade <= 4).forEach(n => { for (const f of [0.3, 0.55, 0.8]) {
      const i = Math.round(lerp(n.a, n.b, f)), [x, z, ry] = place(i, (left ? -1 : 1) * 8.4), y = T.surface(x, z);
      if (T.LAND[i] < 0.9 || T.BANK[i] < 0.9) continue; L.push(mat(x, y + 1.15, z, ry + Math.PI, 1)); post.push(mat(x, y + 0.3, z, ry, 1));
    } });
    instanced(group, new THREE.PlaneGeometry(1.7, 0.85), std({ map: tex, side: THREE.DoubleSide }), L);
    instanced(group, new THREE.BoxGeometry(0.08, 1.8, 0.05).translate(0, 0, 0.05), std({ color: 0x4a3524 }), post);
  }

  // Small road signs on the driver's right before every place
  const steel = std({ color: 0x6f7880, metalness: 0.5, roughness: 0.5 });
  const roadSign = (i, dir, text, bg) => {
    const u = -dir * 7.3, [x, z, ry] = place(i, u), y = T.surface(x, z), h = 0.6, w = 0.55 + text.length * 0.17, g = new THREE.Group();
    const tex = banner(Math.round(256 * w / h), 256, (c, W, H) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, W, H); c.fillStyle = bg; c.beginPath(); c.roundRect(12, 12, W - 24, H - 24, 26); c.fill(); c.fillStyle = '#fff'; let p = 178; c.textAlign = 'center'; c.textBaseline = 'middle'; do c.font = `800 ${p}px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif`; while (c.measureText(text).width > W - 70 && (p *= 0.95)); c.fillText(text, W / 2, H * 0.53); });
    for (const s of w > 1.6 ? [-0.34, 0.34] : [0]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3, 8), steel); p.position.set(s * w, 1, -0.05); p.castShadow = true; g.add(p); }
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 })), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), steel); f.position.set(0, 2.2, 0.002); b.position.set(0, 2.2, -0.018); b.castShadow = true; g.add(f, b);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.1), std({ color: 0xeef3fa })); cap.position.set(0, 2.52, -0.01); cap.visible = T.snowAt(x, z) > 0.5; g.add(cap);
    g.position.set(x, y, z); g.rotation.y = ry + (dir > 0 ? Math.PI : 0); group.add(g); addCollider(x, z, 0.12); props.push({ x, z, r: 4 });
  };
  for (const o of STOPS) if (o.type === 'site' || o.type === 'shelter' || o.type === 'view') for (const dir of [1, -1]) { const i = T.adv(o.i, -dir * 14); if (T.adv(i, dir * 14) === o.i && i !== o.i) roadSign(i, dir, o.sign, o.type === 'site' ? '#14507a' : o.type === 'shelter' ? '#7a4a14' : '#2c5a3a'); }
  for (let i = 1; i < T.N; i++) if (T.RID[i] === T.RID[i - 1] && (T.TWN[i] > 0.5) !== (T.TWN[i - 1] > 0.5)) roadSign(i, T.TWN[i] > 0.5 ? 1 : -1, 'QARLIDAĞ', '#14507a');
}

// Bake a group's plain child meshes into one mesh per material
export function mergeStatic(g) {
  const by = new Map();
  for (const o of [...g.children]) if (o.isMesh && !o.isInstancedMesh && !o.children.length && !o.material.map) { o.updateMatrix(); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(o); g.remove(o); }
  for (const [mat, list] of by) {
    const P = [], N = [];
    for (const o of list) { const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); for (const v of q.attributes.position.array) P.push(v); for (const v of q.attributes.normal.array) N.push(v); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
}

// ---------- Planar mirror (lake ice and puddles) ----------
export class Mirror {
  constructor() {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false });
    this.cam = new THREE.PerspectiveCamera(); MIRROR.tRefl.value = this.rt.texture;
  }
  render(renderer, scene, cam, y, hide) {
    const v = this.cam, pos = cam.position, dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    v.position.set(pos.x, 2 * y - pos.y, pos.z); 
    v.up.set(-up.x, up.y, -up.z);
    v.lookAt(pos.x + dir.x, 2 * y - (pos.y + dir.y), pos.z + dir.z);
    v.near = cam.near; v.far = cam.far; v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix);
    MIRROR.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // oblique near plane so nothing below the surface leaks in
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y - 0.05)).applyMatrix4(v.matrixWorldInverse), P = v.projectionMatrix, e = P.elements;
    const c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
    const q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
    v.projectionMatrixInverse.copy(P).invert();
    MIRROR.uReflOn.value = 0; MIRROR.tRefl.value = null; hide.forEach(o => { o.userData.v = o.visible; o.visible = false; });
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, v);
    hide.forEach(o => { o.visible = o.userData.v; });
    MIRROR.uReflOn.value = 1; MIRROR.tRefl.value = this.rt.texture; MIRROR.uReflY.value = y;
  }
}

export async function buildWorld(scene, tick, tex, trees) {
  TEX = tex; TREE = trees;
  const g = new THREE.Group(); scene.add(g);
  await tick('Relyef qurulur', 0.3); buildTerrain(g);
  await tick('Yol çəkilir', 0.5); buildRoad(g);
  await tick('Göl donur', 0.65); const lake = buildLake(g); buildProps(g);
  await tick('Meşə böyüyür', 0.75); const forest = buildForest(g);
  const sun = new THREE.DirectionalLight(SUN_COLOR, 4.6);
  sun.castShadow = true; scene.add(sun, sun.target);
  return { group: g, lake, forest, sun, SUN };
}
