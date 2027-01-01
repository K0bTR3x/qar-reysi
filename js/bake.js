// Everything textured is made here at load time: ground maps, clouds, the mountain panorama, spruce branches and tree billboards.
import * as THREE from 'three';

export const NOISE = /* glsl */`
uvec2 pcg2(uvec2 v){v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;return v;}
vec2 hash2(ivec2 p){return vec2(pcg2(uvec2(p+ivec2(32768))))/4294967295.0;}
ivec2 wrapi(ivec2 i,ivec2 p){return ((i%p)+p)%p;}
float gn(vec2 p,ivec2 per){
  ivec2 i=ivec2(floor(p)); vec2 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  float a=dot(hash2(wrapi(i,per))*2.-1.,f);
  float b=dot(hash2(wrapi(i+ivec2(1,0),per))*2.-1.,f-vec2(1,0));
  float c=dot(hash2(wrapi(i+ivec2(0,1),per))*2.-1.,f-vec2(0,1));
  float d=dot(hash2(wrapi(i+ivec2(1,1),per))*2.-1.,f-vec2(1,1));
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y)*1.4;
}
float fbm(vec2 p,ivec2 per,int oct){
  float a=.5,s=0.;
  for(int i=0;i<oct;i++){s+=a*gn(p,per);p*=2.;per*=2;a*=.5;}
  return s;
}
vec2 worley(vec2 p,ivec2 per){
  ivec2 i=ivec2(floor(p)); vec2 f=fract(p); vec2 r=vec2(9.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 g=ivec2(x,y); vec2 o=vec2(g)+hash2(wrapi(i+g,per))-f; float d=dot(o,o);
    if(d<r.x){r.y=r.x;r.x=d;}else if(d<r.y)r.y=d;
  }
  return sqrt(r);
}`;

const VS = `varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}`;
const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

export class Pass {
  constructor(fs, uniforms = {}, defines = {}) {
    this.u = uniforms;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms, defines,
      depthTest: false, depthWrite: false, toneMapped: false,
    });
    this.scene = new THREE.Scene();
    const m = new THREE.Mesh(tri, this.mat); m.frustumCulled = false; this.scene.add(m);
  }
  render(r, target) { r.setRenderTarget(target); r.render(this.scene, cam); }
}

const HEIGHT_FS = kind => NOISE + /* glsl */`
void main(){
  vec2 p=vUv; float h=0.;
#if ${kind}==0
  // wind-packed snow: soft drifts, sastrugi ripples and fine grain
  float w=fbm(p*4.,ivec2(4),4);
  float rip=1.-abs(gn(vec2(p.x*7.+w*2.2,p.y*22.+w*3.),ivec2(7,22)));
  h=.5+.55*fbm(p*5.,ivec2(5),6)+.10*rip*rip+.07*fbm(p*90.,ivec2(90),3);
#elif ${kind}==1
  // mud: tyre-pressed ridges along v, clods and pebbles
  float w=fbm(p*6.,ivec2(6),4);
  float ridge=abs(gn(vec2(p.x*14.+w*2.,p.y*3.),ivec2(14,3)));
  vec2 c=worley(p*26.,ivec2(26)), c2=worley(p*61.+7.,ivec2(61));
  float clod=smoothstep(.55,.05,c.x)*smoothstep(-.1,.35,w);
  h=.40+.55*w+.34*ridge+.10*clod+.035*smoothstep(.4,.0,c2.x)+.17*fbm(p*17.+w,ivec2(17),4)+.09*fbm(p*70.,ivec2(70),3);
#elif ${kind}==2
  // packed snow road: long groomed streaks and broken crust
  float w=fbm(p*vec2(8.,2.),ivec2(8,2),4);
  float st=gn(vec2(p.x*46.+w*3.,p.y*4.),ivec2(46,4))+.6*gn(vec2(p.x*90.,p.y*9.),ivec2(90,9));
  vec2 c=worley(p*22.+w,ivec2(22));
  h=.5+.30*w+.18*st+.16*smoothstep(.5,.1,c.x)*smoothstep(-.05,.3,fbm(p*5.,ivec2(5),3))+.07*fbm(p*80.,ivec2(80),3);
#else
  // lake ice: crack network at two scales and faint frost
  vec2 q=p*5.+.35*vec2(fbm(p*9.,ivec2(9),3),fbm(p*9.+3.,ivec2(9),3));
  vec2 a=worley(q,ivec2(5)), b=worley(p*17.,ivec2(17));
  float cr=smoothstep(.035,.0,a.y-a.x), cr2=smoothstep(.03,.0,b.y-b.x)*smoothstep(.0,.25,fbm(p*4.,ivec2(4),3));
  h=clamp(max(cr,cr2*.6)+.18*fbm(p*30.,ivec2(30),4)*.5,0.,1.);
#endif
  gl_FragColor=vec4(h,0.,0.,1.);
}`;

const DERIVE = /* glsl */`
uniform sampler2D tH; uniform float uStr,uAoK; uniform int uMode; uniform vec2 uRough;
float H(vec2 o){return texture2D(tH,vUv+o).r;}
void main(){
  float e=1./1024.; float h=H(vec2(0));
  if(uMode==0){
    vec3 n=normalize(vec3((H(vec2(-e,0))-H(vec2(e,0)))*uStr,(H(vec2(0,-e))-H(vec2(0,e)))*uStr,1.));
    gl_FragColor=vec4(n*.5+.5,clamp(h,0.,1.)); return;
  }
  float occ=0.;
  for(int i=0;i<24;i++){
    float a=float(i)*2.39996,r=(1.+float(i)*.9)*e*1.3;
    occ+=max(0.,H(vec2(cos(a),sin(a))*r)-h)/(1.+float(i)*.12);
  }
  float ao=clamp(1.-occ*uAoK,.25,1.);
  gl_FragColor=vec4(ao,clamp(mix(uRough.x,uRough.y,clamp(h,0.,1.)),.03,1.),clamp(h,0.,1.),1.);
}`;

export function bakeTextures(renderer, aniso0 = 8) {
  const S = 1024, aniso = Math.min(aniso0, renderer.capabilities.getMaxAnisotropy());
  const cfg = [
    { k: 'snow', str: 9, ao: 0.55, rough: [0.92, 0.72] },
    { k: 'mud', str: 15, ao: 0.42, rough: [0.38, 0.95] },
    { k: 'pack', str: 9, ao: 0.5, rough: [0.8, 0.42] },
    { k: 'ice', str: 3, ao: 0.1, rough: [0.05, 0.6] },
  ];
  const out = {};
  const hrt = new THREE.WebGLRenderTarget(S, S, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: 1000, wrapT: 1000 });
  const derive = new Pass(DERIVE, { tH: { value: hrt.texture }, uStr: { value: 1 }, uAoK: { value: 1 }, uMode: { value: 0 }, uRough: { value: new THREE.Vector2() } });
  cfg.forEach((c, i) => {
    const p = new Pass(HEIGHT_FS(i)); p.render(renderer, hrt); p.mat.dispose();
    derive.u.uStr.value = c.str; derive.u.uAoK.value = c.ao; derive.u.uRough.value.set(...c.rough);
    for (const [m, s] of [[0, 'N'], [1, 'M']]) {
      const rt = new THREE.WebGLRenderTarget(S, S, {
        depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter, anisotropy: aniso,
      });
      derive.u.uMode.value = m; derive.render(renderer, rt); out[c.k + s] = rt.texture;
    }
  });
  hrt.dispose(); derive.mat.dispose(); renderer.setRenderTarget(null);
  return out;
}


// ---------- Sky: tiling clouds and a rendered ring of rocky peaks ----------
export const PANO = { lo: -0.05, hi: 0.36 }; // elevation range of the panorama, radians
export function bakeSky(renderer, sun, wide) {
  const rt = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, ...o });
  const clouds = rt(1024, 1024);
  const c = new Pass(NOISE + /* glsl */`void main(){ vec2 p=vUv; vec2 w=vec2(fbm(p*4.,ivec2(4),4),fbm(p*4.+9.,ivec2(4),4));
    float n=fbm(p*5.+w*1.1,ivec2(5),7), big=fbm(p*2.+w*.4+3.,ivec2(2),4), b=0.,a=.5; vec2 q=p*7.+w*1.6; ivec2 per=ivec2(7); for(int i=0;i<4;i++){b+=a*(1.-worley(q,per).x);q*=2.;per*=2;a*=.5;}
    gl_FragColor=vec4(clamp(.5+n*.62+(b-.45)*.55,0.,1.),clamp(.5+big*.95,0.,1.),0.,1.); }`);
  c.render(renderer, clouds); c.mat.dispose();

  // peaks: a ridged height field around the valley, drawn once with a cylindrical projection
  const cols = 2048, rows = 110, P = new Float32Array((cols + 1) * rows * 3), I = new Uint32Array(cols * (rows - 1) * 6); let o = 0;
  for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i <= cols; i++, k += 3) { P[k] = i / cols; P[k + 1] = j / (rows - 1); }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; I.set([a, b, a + 1, a + 1, b, b + 1], o); o += 6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const H = NOISE + /* glsl */`
    float ridged(vec2 p,int oct){float s=0.,a=.52,w=1.; for(int i=0;i<oct;i++){float n=1.-abs(gn(p,ivec2(4096))*1.25); n*=n*w; w=clamp(n*1.9,0.,1.); s+=n*a; a*=.5; p=mat2(.8,.6,-.6,.8)*p*2.03+17.;} return s;}
    float hgt(vec2 p,int oct){ float r=length(p); float e=smoothstep(1.7,4.3,r); float big=.62+.75*gn(p*.23+31.,ivec2(4096)); return e*big*1.95*ridged(p*.42+vec2(53.,21.),oct)-.10; }`;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uSun: { value: new THREE.Vector3(sun.x, 0, sun.z).normalize() } },
    vertexShader: H + `varying vec3 vP; void main(){ float a=(position.x-.5)*6.2831853, r=mix(1.7,8.5,position.y*position.y*.35+position.y*.65); vec2 p=vec2(cos(a),sin(a))*r; float h=hgt(p,8); vP=vec3(p.x,h,p.y); float el=atan(h,r); gl_Position=vec4(position.x*2.-1.,(el-(${PANO.lo.toFixed(3)}))/${(PANO.hi - PANO.lo).toFixed(3)}*2.-1.,r/10.*2.-1.,1.); }`,
    fragmentShader: H + `varying vec3 vP; uniform vec3 uSun; void main(){ vec2 p=vP.xz; float r=length(p), e=.0032*r*.3; const int O=10; float h=hgt(p,O);
      vec3 n=normalize(vec3(h-hgt(p+vec2(e,0.),O),e,h-hgt(p+vec2(0.,e),O))); vec3 n2=normalize(vec3(n.x,n.y*2.2,n.z));
      float grain=gn(p*9.,ivec2(65536))+.6*gn(p*31.,ivec2(65536)), sn=smoothstep(.30,.56,n.y+grain*.10+clamp((h-.55)*.12,-.1,.1));
      float l=max(dot(n2,normalize(vec3(uSun.x,.55,uSun.z))),0.), rock=.55+.45*gn(vec2(p.x*7.+h*4.,h*46.),ivec2(65536));
      gl_FragColor=vec4(l,mix(.30*rock,1.,sn),smoothstep(1.7,8.5,r),1.); }` }));
  m.frustumCulled = false; const sc = new THREE.Scene(); sc.add(m);
  const mt = rt(wide ? 8192 : 4096, 512, { depthBuffer: true, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: false, minFilter: THREE.LinearFilter });
  const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(mt); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(null); renderer.setClearColor(cc, ca);
  g.dispose(); m.material.dispose(); return { clouds: clouds.texture, peaks: mt.texture };
}

// ---------- Spruce ----------
const rand = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
// one bough seen from above: red = needle shade, green = snow, blue = light and shade in the snow, alpha = cut-out
function boughTexture() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rand(77), mid = 236; r(); x.lineCap = 'round';
  const pts = [];
  const twig = (ox, oy, a, len, w) => {
    const ex = ox + Math.cos(a) * len, ey = oy + Math.sin(a) * len; x.strokeStyle = 'rgb(30,0,120)'; x.lineWidth = w; x.beginPath(); x.moveTo(ox, oy); x.lineTo(ex, ey); x.stroke();
    for (let t = 0; t < 1; t += 1.25 / len) for (const s of [-1, 1]) {
      const b = a + s * (0.45 + r() * 0.55), l = (10 + r() * 12) * (1.1 - t * 0.45), px = ox + (ex - ox) * t, py = oy + (ey - oy) * t;
      x.strokeStyle = `rgb(${50 + r() * 190 | 0},0,120)`; x.lineWidth = 1.5 + r() * 0.8; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); x.stroke();
    }
    for (let t = 0.1; t < 0.95; t += 9 / len) pts.push([ox + (ex - ox) * t, oy + (ey - oy) * t, (1.1 - t * 0.6) * Math.min(1, len / 90)]);
  };
  twig(4, mid, 0, 990, 8);
  for (let i = 0; i < 46; i++) { const t = i / 46, s = i % 2 ? 1 : -1, len = (1 - t * 0.8) * 235 * (0.7 + r() * 0.45), a = s * (0.80 + r() * 0.28), ox = 20 + t * 930; twig(ox, mid, a, len, 3.4); for (const q of [0.35, 0.62]) if (len > 80) twig(ox + Math.cos(a) * len * q, mid + Math.sin(a) * len * q, a - s * (0.5 + r() * 0.3), len * 0.42, 2.2); }
  // snow lies in pillows along the twigs, leaving the needle tips free
  x.globalCompositeOperation = 'source-atop';
  for (const [px, py, k] of pts) { if (r() > 0.82) continue; const a = (7 + r() * 11) * k, g = x.createRadialGradient(px - a * 0.25, py - a * 0.3, 0, px, py, a), b = 185 + r() * 70 | 0; g.addColorStop(0, `rgba(200,255,${b},1)`); g.addColorStop(0.62, `rgba(190,245,${b * 0.82 | 0},.96)`); g.addColorStop(1, 'rgba(150,120,110,0)'); x.fillStyle = g; x.fillRect(px - a, py - a, 2 * a, 2 * a); }
  x.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 1024; i += 2) { const v = 60 + r() * 130 | 0; x.fillStyle = `rgb(${v},0,120)`; x.fillRect(i, H - 30, 3, 30); } // bark strip
  const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t;
}
// Whorls of boughs, each folded along its spine like a roof, on a tapering trunk
export function spruceGeometry({ h, from, levels, per, width, droop, trunk, seed, shape }) {
  const r = rand(seed * 991 + 7), P = [], Nn = [], U = [], L = [], I = []; r();
  const v = (p, n, u, l) => { P.push(...p); Nn.push(...n); U.push(...u); L.push(l); return P.length / 3 - 1; };
  for (let k = 0; k <= 2; k++) { const y = k ? k / 2 * h * 0.96 : -0.6, rad = trunk * (1 - k / 2 * 0.9) * (k ? 1 : 1.3); for (let i = 0; i <= 5; i++) { const a = i / 5 * 6.28318, id = v([Math.cos(a) * rad, y, Math.sin(a) * rad], [Math.cos(a), 0, Math.sin(a)], [i / 5, 0.03], 0); if (k < 2 && i < 5) I.push(id, id + 6, id + 1, id + 1, id + 6, id + 7); } }
  for (let j = 0; j < levels; j++) {
    const t = (j + r() * 0.5) / levels, y = h * (from + (0.985 - from) * t), n = Math.max(3, Math.round(per * (1 - t * 0.45))), o = r() * 6.28;
    for (let k = 0; k < n; k++) {
      const len = width * (Math.pow(1 - t, shape) * 0.96 + 0.06) * (0.72 + r() * 0.42), a = o + (k + (r() - 0.5) * 0.5) / n * 6.28318, dr = droop * (1 - t * 1.7) + (r() - 0.5) * 0.2, w = len * 0.46 + 0.12, ca = Math.cos(a), sa = Math.sin(a), y0 = y + (r() - 0.5) * h * 0.03, hang = 0.55 + r() * 0.45, ids = [];
      for (const [f, sag] of [[0, 0], [1, 0.06]]) for (const g of [-1, 0, 1]) {
        const d = len * f * Math.cos(dr), q = [ca * d - sa * g * w, y0 - Math.sin(dr) * len * f + sag * len - Math.abs(g) * w * hang, sa * d + ca * g * w], nn = new THREE.Vector3(ca * (0.3 + f * 0.45) - sa * g * 0.55, 0.72, sa * (0.3 + f * 0.45) + ca * g * 0.55).normalize();
        ids.push(v(q, [nn.x, nn.y, nn.z], [f * 0.97 + 0.012, 1 - (236 + g * 224) / 512], 0.22 + f * 0.78));
      }
      for (const b of [0, 1]) I.push(ids[b], ids[b + 3], ids[b + 1], ids[b + 1], ids[b + 3], ids[b + 4]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(L, 1)); g.setIndex(I); return g;
}
// Every species is drawn once into an atlas; the forest beyond the first few rows is made of these pictures
export function bakeTrees(renderer, specs) {
  const bough = boughTexture(), W = 512, H = 1024, n = specs.length, near = specs.map(spruceGeometry), far = [];
  const atlas = () => new THREE.WebGLRenderTarget(W * n, H, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2 });
  const big = new THREE.WebGLRenderTarget(W * 2, H * 2, { minFilter: THREE.LinearFilter }), col = atlas(), nor = atlas(), U = { tB: { value: bough }, uMode: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute float aLeaf; varying vec2 vU; varying float vL; varying vec3 vN; void main(){vU=uv; vL=aLeaf; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vU; varying float vL; varying vec3 vN; uniform sampler2D tB; uniform int uMode; void main(){ vec4 t=texture2D(tB,vU); if(t.a<.42)discard; t.rgb/=t.a; vec3 n=normalize(vN);
      if(uMode==1){gl_FragColor=vec4(n*.5+.5,1.);return;} gl_FragColor=vec4(t.r*(vL<.01?.55:mix(.30,1.,vL)),t.g*step(.01,vL),t.b*mix(.45,1.,vL),1.); }` });
  const copy = new Pass('uniform sampler2D tC; void main(){gl_FragColor=texture2D(tC,vUv);}', { tC: { value: big.texture } }), sc = new THREE.Scene(), mesh = new THREE.Mesh(near[0], mat); mesh.frustumCulled = false; sc.add(mesh);
  const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), ac = renderer.autoClear; renderer.setClearColor(0, 0);
  for (const [mode, rt] of [[0, col], [1, nor]]) { U.uMode.value = mode; renderer.setRenderTarget(rt); renderer.clear(); specs.forEach((s, i) => {
    const w = s.width * 1.1, top = s.h * 1.03, bot = -0.35, oc = new THREE.OrthographicCamera(-w, w, top, bot, 0.1, 60); oc.position.set(0, 0, 30); oc.updateMatrixWorld(); mesh.geometry = near[i];
    renderer.autoClear = true; renderer.setRenderTarget(big); renderer.render(sc, oc); renderer.autoClear = false; rt.viewport.set(i * W, 0, W, H); rt.scissor.set(i * W, 0, W, H); rt.scissorTest = true; copy.render(renderer, rt); rt.scissorTest = false; rt.viewport.set(0, 0, W * n, H);
    if (!mode) { const g = new THREE.BufferGeometry(), e = 0.5 / (W * n); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, bot, 0, w, bot, 0, w, top, 0, -w, top, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([i / n + e, 0, (i + 1) / n - e, 0, (i + 1) / n - e, 1, i / n + e, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); far.push(g); }
  }); }
  renderer.autoClear = ac; renderer.setClearColor(cc, ca); renderer.setRenderTarget(null); big.dispose(); mat.dispose(); copy.mat.dispose();
  return { bough, near, far, col: col.texture, nor: nor.texture };
}

// ---------- Dry grass and bare bushes: four cut-outs side by side ----------
export function tuftTexture() {
  const S = 512, c = document.createElement('canvas'); c.width = S * 4; c.height = S; const x = c.getContext('2d'), r = rand(4111); r(); x.lineCap = 'round';
  for (let k = 0; k < 3; k++) for (let i = 0; i < 190; i++) {
    const cx = S * (k + 0.5) + (r() - 0.5) * 150, l = (0.35 + r() * 0.6) * S * 0.92, lean = (r() - 0.5) * 230 + (cx - S * (k + 0.5)) * 0.8, v = i / 190, b = 0.45 + v * 0.55, ex = Math.max(S * k + 8, Math.min(S * (k + 1) - 8, cx + lean)), ey = S - l;
    const g = x.createLinearGradient(0, S, 0, ey); g.addColorStop(0, `rgb(${70 * b | 0},${52 * b | 0},${30 * b | 0})`); g.addColorStop(0.5, `rgb(${168 * b | 0},${132 * b | 0},${78 * b | 0})`); g.addColorStop(1, `rgb(${222 * b | 0},${190 * b | 0},${128 * b | 0})`);
    x.strokeStyle = g; x.lineWidth = 2 + r() * 3; x.beginPath(); x.moveTo(cx, S); x.quadraticCurveTo(cx + lean * 0.12, S - l * 0.65, ex, ey); x.stroke();
    if (r() < 0.3) { x.fillStyle = `rgb(${205 * b | 0},${170 * b | 0},${112 * b | 0})`; x.beginPath(); x.ellipse(ex, ey + 8, 4, 15, Math.atan2(lean, l), 0, 7); x.fill(); }
  }
  const twig = (px, py, a, l, w) => { const ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l; if (ex < S * 3 + 6 || ex > S * 4 - 6 || ey < 6) return; const v = 38 + r() * 42; x.strokeStyle = `rgb(${v * 1.35 | 0},${v | 0},${v * 0.78 | 0})`; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke(); if (r() < 0.6 && w > 2) { x.strokeStyle = 'rgb(226,234,244)'; x.lineWidth = w * 0.7; x.beginPath(); x.moveTo(px + (ex - px) * 0.2, py + (ey - py) * 0.2 - w * 0.55); x.lineTo(px + (ex - px) * 0.8, py + (ey - py) * 0.8 - w * 0.55); x.stroke(); } if (l > 26) for (let i = 0; i < 2; i++) twig(ex, ey, a + (r() - 0.5) * 1.3, l * (0.66 + r() * 0.2), Math.max(1.8, w * 0.7)); };
  for (let i = 0; i < 8; i++) twig(S * 3.5 + (r() - 0.5) * 60, S, -1.571 + (i - 4) * 0.24 + (r() - 0.5) * 0.2, 105 + r() * 50, 7);
  const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 2; return t;
}
