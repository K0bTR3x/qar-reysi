// The last stretch of the picture, on top of pmndrs/postprocessing (Zlib licence): sharpening, glow, film curve,
// colour tone (LUT), the light edge around whoever can be spoken to, and grain. The library folds them into one pass.
import * as THREE from 'three';
import { BlendFunction, BloomEffect, Effect, EffectAttribute, EffectPass, LookupTexture, LUT3DEffect } from 'postprocessing';
import { FX, TIME } from './world.js';
import { ENV } from './env.js';

const U = value => new THREE.Uniform(value), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const step3 = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
FX.tone = U(1); FX.rim = U(1);

// ---------- Colour tones ----------
// Each tone is a small colour cube. lo tints the shadows, hi the highlights; sat is colour strength, con contrast, lift raises black.
const N = 17, TONES = {
  day: { lo: [-0.012, 0.002, 0.016], hi: [0.012, 0.005, -0.010], sat: 1.07, con: 0.10, lift: 0 },
  dusk: { lo: [0.010, -0.012, 0.030], hi: [0.030, 0.004, -0.030], sat: 1.10, con: 0.08, lift: 0.004 },
  night: { lo: [-0.014, 0.000, 0.026], hi: [0.030, 0.012, -0.022], sat: 1.02, con: 0.06, lift: 0.006 },
  storm: { lo: [-0.008, 0.003, 0.016], hi: [-0.010, 0.000, 0.012], sat: 0.84, con: -0.04, lift: 0.010 },
  home: { lo: [0.014, 0.000, -0.012], hi: [0.010, 0.004, -0.008], sat: 1.04, con: 0.07, lift: 0.004 },
};
const cube = f => { const o = new Float32Array(N ** 3 * 3); let i = 0; for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { const c = f([r / (N - 1), g / (N - 1), b / (N - 1)]); for (const v of c) o[i++] = clamp(v); } return o; };
const tone = t => cube(c => {
  const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, d = 4 * l * (1 - l), s = d * (1 - l), h = d * l; // pure black and pure white stay clean
  return c.map((v, k) => { v = l + (v - l) * t.sat; v += (v * v * (3 - 2 * v) - v) * t.con; return v + t.lo[k] * s * 1.6 + t.hi[k] * h * 1.6 + t.lift * (1 - l) ** 4; });
});

class Tone {
  constructor() {
    this.plain = cube(c => c); this.set = Object.values(TONES).map(tone); this.half = new Uint16Array(N ** 3 * 4); this.w = null; this.t = 0;
    this.half.fill(THREE.DataUtils.toHalfFloat(1)); this.tex = new LookupTexture(this.half, N); this.tex.type = THREE.HalfFloatType; this.mix([0, 0, 0, 0, 0]);
  }
  mix(w) {
    const n = 1 - w.reduce((a, b) => a + b, 0), H = this.half, h = THREE.DataUtils.toHalfFloat;
    for (let i = 0, k = 0; i < H.length; i += 4) for (let c = 0; c < 3; c++, k++) { let v = this.plain[k] * n; for (let q = 0; q < 5; q++) if (w[q]) v += this.set[q][k] * w[q]; H[i + c] = h(clamp(v)); }
    this.tex.needsUpdate = true;
  }
  // follows the clock, the weather and the room; walking through a door takes about a second
  tick(dt, home, cut) {
    if (!cut && (this.t += dt) < 0.06) return; const el = this.t; this.t = 0;
    const night = ENV.uNight.value, dusk = ENV.uDusk.value * (1 - night), bad = step3(0.6, 1, ENV.uCloud.value), on = FX.tone.value, out = on * (1 - home);
    const goal = [out * (1 - bad) * (1 - night) * (1 - dusk), out * (1 - bad) * dusk, out * night * (1 - bad * 0.5), out * bad * (1 - night) + out * night * bad * 0.5, on * home];
    if (this.w && this.w.every((v, i) => Math.abs(v - goal[i]) < 0.002)) return;
    const k = cut || !this.w ? 1 : 1 - Math.exp(-el * 4); this.w = goal.map((v, i) => { const a = this.w ? this.w[i] : v, b = a + (v - a) * k; return Math.abs(b - v) < 0.004 ? v : b; }); this.mix(this.w);
  }
}

// ---------- Effects ----------
class Sharp extends Effect { // contrast-adaptive sharpening
  constructor() {
    super('Sharp', `vec3 tap(const in vec2 u){vec3 c=texture2D(inputBuffer,u).rgb;return c/(1.+max(c.r,max(c.g,c.b)));}
      void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
        vec3 m=inputColor.rgb/(1.+max(inputColor.r,max(inputColor.g,inputColor.b))),a=tap(uv+vec2(0.,texelSize.y)),b=tap(uv-vec2(0.,texelSize.y)),c=tap(uv+vec2(texelSize.x,0.)),d=tap(uv-vec2(texelSize.x,0.));
        vec3 mn=min(m,min(min(a,b),min(c,d))),mx=max(m,max(max(a,b),max(c,d))); vec3 w=-sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.))*.17;
        vec3 r=clamp((m+(a+b+c+d)*w)/(1.+4.*w),0.,.997); outputColor=vec4(r/(1.-max(r.r,max(r.g,r.b))),1.); }`, { attributes: EffectAttribute.CONVOLUTION, blendFunction: BlendFunction.SRC });
  }
}
class Glow extends BloomEffect { // reads the smaller 3D frame, not the full-size one, and keeps the sun from flooding the screen
  constructor() {
    super({ blendFunction: BlendFunction.ADD, luminanceThreshold: 1.3, luminanceSmoothing: 2.3, intensity: 0.4, radius: 0.72, levels: 6 }); this.src = null;
    const m = this.luminanceMaterial, a = 'vec4 texel=texture2D(inputBuffer,vUv);'; if (!m.fragmentShader.includes(a)) console.warn('postprocessing: the luminance shader has changed');
    m.fragmentShader = m.fragmentShader.replace(a, a + 'texel.rgb=min(texel.rgb,vec3(40.)); texel.rgb/=1.+max(texel.r,max(texel.g,texel.b))*.05;');
  }
  update(r, input, dt) { super.update(r, this.src || input, dt); }
  setSize() {} // follows the 3D frame instead, see Finish.size
}
class Film extends Effect {
  constructor() {
    super('Film', `uniform float exposure,wide;
      vec3 aces(const in vec3 x){ vec3 v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081; v=a/b;
        return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
      void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
        vec3 c=inputColor.rgb*exposure; float l=dot(c,vec3(.2126,.7152,.0722)); c*=mix(vec3(.95,1.0,1.07),vec3(1.03,1.0,.965),smoothstep(.02,.9,l)); // cool shadows, warm highlights
        c=aces(c); c=mix(c,c*c*(3.-2.*c),.14); l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,1.05),0.);
        vec2 q=uv-.5; q.x*=mix(1.,wide,.35); c*=1.-smoothstep(.2,.95,dot(q,q)*1.7)*.38; outputColor=vec4(c,1.); }`,
    { blendFunction: BlendFunction.SRC, uniforms: new Map([['exposure', ENV.uExp], ['wide', U(1)]]) });
  }
}
class Rim extends Effect { // works on the finished screen colours
  constructor() {
    super('Rim', `uniform sampler2D mask; uniform vec2 thick; uniform float power,clock;
      float grain(const in vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){ vec3 c=inputColor.rgb;
        if(power>.004){ float s=0.; for(int i=0;i<8;i++){float a=float(i)*.785398; s+=texture2D(mask,uv+vec2(cos(a),sin(a))*thick).r;}
          float e=smoothstep(.04,.42,s*.125)*(1.-texture2D(mask,uv).r); c=mix(c,vec3(1.,.90,.66),e*power*.8); }
        outputColor=vec4(c+(grain(uv*vec2(913.,717.)+fract(clock)*7.)-.5)*.012,1.); }`,
    { blendFunction: BlendFunction.SRC, uniforms: new Map([['mask', U(null)], ['thick', U(new THREE.Vector2())], ['power', U(0)], ['clock', TIME]]) });
    this.inputColorSpace = THREE.SRGBColorSpace; this.outputColorSpace = THREE.LinearSRGBColorSpace; // already screen colours: this only stops the library from converting there and back
  }
}

export class Finish {
  constructor(renderer, cam, depth) {
    this.r = renderer; this.tone = new Tone(); this.glow = new Glow(); this.film = new Film(); this.rim = new Rim();
    this.pass = new EffectPass(cam, new Sharp(), this.glow, this.film, new LUT3DEffect(this.tone.tex), this.rim);
    this.pass.initialize(renderer, false, THREE.HalfFloatType); this.pass.renderToScreen = true; this.pass.fullscreenMaterial.encodeOutput = false;
    // the chosen figure is drawn alone into a mask; whatever stands in front of it (a counter, a tree) hides the edge too
    this.mask = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }); this.rim.uniforms.get('mask').value = this.mask.texture; this.target = null; this.shown = null;
    this.px = { value: new THREE.Vector2() }; const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false, depthTest: false, depthWrite: false });
    m.onBeforeCompile = s => { s.uniforms.tDepth = depth.tDepth; s.uniforms.uNF = depth.uNF; s.uniforms.uPx = this.px;
      s.fragmentShader = 'uniform highp sampler2D tDepth; uniform vec2 uNF,uPx; float lz(float d){float z=d*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}\n' + s.fragmentShader.replace('#include <dithering_fragment>', 'if(lz(gl_FragCoord.z)>lz(texture2D(tDepth,gl_FragCoord.xy*uPx).r)+.12) discard; gl_FragColor=vec4(1.);'); };
    this.stage = new THREE.Scene(); this.stage.overrideMaterial = m; this.stage.matrixWorldAutoUpdate = false; this.black = new THREE.Color(); this.was = new THREE.Color();
  }
  output(w, h) { this.pass.setSize(w, h); this.film.uniforms.get('wide').value = w / h; const t = Math.max(1.6, h / 460); this.rim.uniforms.get('thick').value.set(t / w, t / h); }
  size(w, h) { BloomEffect.prototype.setSize.call(this.glow, w, h); this.mask.setSize(w, h); this.px.value.set(1 / w, 1 / h); }
  outline(cam, dt, jx, jy) {
    const p = this.rim.uniforms.get('power'), want = this.target && FX.rim.value ? 1 : 0; if (want) this.shown = this.target;
    p.value += (want - p.value) * (1 - Math.exp(-dt * 7)); if (!want && p.value < 0.01) { p.value = 0; this.shown = null; } if (!this.shown) return;
    const r = this.r, e = cam.projectionMatrix.elements, a = r.getClearAlpha(); r.getClearColor(this.was); r.setClearColor(this.black, 0);
    e[8] += 2 * jx; e[9] += 2 * jy; this.stage.children[0] = this.shown; r.setRenderTarget(this.mask); r.clear(); r.render(this.stage, cam); this.stage.children.length = 0; e[8] -= 2 * jx; e[9] -= 2 * jy; r.setClearColor(this.was, a);
  }
  render(cam, small, full, dt, home, cut, jitter) {
    this.tone.tick(dt, home, cut); this.outline(cam, dt, jitter.x, jitter.y); this.glow.src = small; this.pass.render(this.r, full, null, dt);
  }
}
