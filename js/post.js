// Post pipeline: SSAO + ray-marched light in one half-res pass, fog, TAA, motion blur. Glow, colours and the rest of the finish are in finish.js.
import * as THREE from 'three';
import { Pass, SUN } from './sky.js';
import { FX, TIME, FRAME } from './world.js';
import { CAR_INV } from './car.js';
import { ENV } from './env.js';
import { IN } from './room.js';
import { Finish } from './finish.js';

const HF = THREE.HalfFloatType;
const DEPTH = /* glsl */`
uniform sampler2D tDepth; uniform mat4 uInvVP; uniform vec3 uCam; uniform vec2 uNF;
float raw(vec2 uv){return texture2D(tDepth,uv).r;}
float lin(float d){float z=d*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
vec3 wpos(vec2 uv,float d){vec4 p=uInvVP*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
// exponential height fog, integrated analytically
const FOG = /* glsl */`
uniform float uFD,uFH;
#define FD uFD
#define FH uFH
uniform mat4 uRoom; uniform vec4 uRoomH; bool home(vec3 w){ vec3 q=(uRoom*vec4(w,1.)).xyz; return abs(q.x)<uRoomH.x+.02&&abs(q.z)<uRoomH.w+.02&&q.y>uRoomH.y-.1&&q.y<uRoomH.z+.1; } // no fog and softer corners in a room
float fogT(vec3 a,vec3 b,float L){float h0=max(a.y+1.,0.),h1=max(b.y+1.,0.),dh=h1-h0;
  float m=abs(dh)<.05?exp(-FH*h0):(exp(-FH*h0)-exp(-FH*h1))/(FH*dh); return exp(-FD*L*m);}`;

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.base = { tDepth: { value: null }, uInvVP: { value: new THREE.Matrix4() }, uFD: ENV.uFD, uFH: ENV.uFH, uRoom: IN.uRoom, uRoomH: IN.uRoomH, uCam: { value: new THREE.Vector3() }, uNF: { value: new THREE.Vector2() } };
    const B = this.base, V = () => new THREE.Vector2();
    this.light = new Pass(`#include <packing>
      ${DEPTH} ${FOG}
      uniform sampler2D tShadow; uniform mat4 uSM; uniform vec3 uSun,uSC,uLP,uLD,uAmb; uniform float uLampV; uniform vec2 uPx; uniform float uAO,uVol,uTime,uProj,uFrame; uniform mat4 uView;
      float sh(vec3 p){vec4 c=uSM*vec4(p,1.); vec3 q=c.xyz/c.w; if(any(greaterThan(abs(q.xy-.5),vec2(.49)))||q.z>1.)return 1.; return step(q.z-.0006,unpackRGBAToDepth(texture2D(tShadow,q.xy)));}
      float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){
        float d=raw(vUv); vec3 P=wpos(vUv,d); float z=lin(d), rnd=ign(gl_FragCoord.xy+uFrame*5.588238);
        // ambient occlusion
        float ao=1.;
        if(uAO>.5&&z<90.){
          vec3 l=P-wpos(vUv-vec2(uPx.x,0.),raw(vUv-vec2(uPx.x,0.))), r=wpos(vUv+vec2(uPx.x,0.),raw(vUv+vec2(uPx.x,0.)))-P;
          vec3 b=P-wpos(vUv-vec2(0.,uPx.y),raw(vUv-vec2(0.,uPx.y))), t=wpos(vUv+vec2(0.,uPx.y),raw(vUv+vec2(0.,uPx.y)))-P;
          vec3 N=normalize(cross(dot(l,l)<dot(r,r)?l:r,dot(b,b)<dot(t,t)?b:t));
          float R=min(.9*uProj/z,.16), s=0.;
          for(int i=0;i<9;i++){
            float a=(float(i)+rnd)*2.39996, q=(float(i)+.5+rnd*.5)/9.; vec2 uv=vUv+vec2(cos(a)*uPx.x/uPx.y,sin(a))*R*q;
            vec3 v=wpos(uv,raw(uv))-P; float vv=dot(v,v); s+=max(0.,dot(v,N)-.018*sqrt(z)*.6)/(vv+.05)*smoothstep(1.6,.3,sqrt(vv));
          }
          ao=pow(clamp(1.-s*.265,0.,1.),1.5); ao=mix(ao,1.,smoothstep(50.,90.,z)); 
        }
        if(home(P)){ gl_FragColor=vec4(0.,0.,0.,mix(1.,ao,.38)); return; }
        // single scattering through the sun's shadow map
        vec3 dir=P-uCam; float L=min(length(dir),900.); dir=normalize(dir); float mL=min(L,170.);
        float mu=dot(dir,uSun), g=.72, hg=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.0796+.045;
        vec3 sunS=uSC*hg*3.5, amb=uAmb, acc=vec3(0.); float T=1.;
        const int S=16; float prev=0.;
        for(int i=0;i<S;i++){
          float t1=pow((float(i)+1.)/float(S),1.6)*mL, dt=t1-prev, t=prev+dt*(uVol>.5?rnd:.5); prev=t1;
          vec3 p=uCam+dir*t; float den=FD*exp(-FH*max(p.y+1.,0.)); float vis=1.;
          if(uVol>.5){ den*=.35+1.3*n3(p*.11+vec3(uTime*.18,0.,uTime*.1)); vis=sh(p)*1.9; }
          vec3 s=sunS*vis+amb;
          if(uVol>.5&&t<45.){vec3 q=p-uLP; float r=length(q),c=dot(q/r,uLD); s+=vec3(1.,.85,.6)*smoothstep(.86,.985,c)*uLampV/(1.+r*r*.12);}
          float a=den*dt; acc+=T*s*a; T*=exp(-a);
        }
        if(L>mL){vec3 a=uCam+dir*mL; acc+=T*(sunS+amb)*(1.-fogT(a,uCam+dir*L,L-mL));}
        gl_FragColor=vec4(acc,ao);
      }`, { ...B, tShadow: { value: null }, uSM: { value: null }, uSun: { value: SUN }, uSC: ENV.uFogSun, uAmb: ENV.uFogAmb, uLampV: ENV.uLampV, uLP: { value: new THREE.Vector3() }, uLD: { value: new THREE.Vector3() }, uPx: { value: V() }, uAO: FX.ao, uVol: FX.vol, uTime: TIME, uFrame: FRAME, uProj: { value: 1 } });

    this.blurP = new Pass(`${DEPTH} uniform sampler2D tA; uniform vec2 uPx;
      void main(){ float z=lin(raw(vUv)); vec4 s=vec4(0.); float w=0.;
        for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 u=vUv+vec2(x,y)*uPx; float k=exp(-abs(lin(raw(u))-z)/(z*.04+.05))*exp(-float(x*x+y*y)*.16); s+=texture2D(tA,u)*k; w+=k;}
        gl_FragColor=s/max(w,1e-4); }`, { ...B, tA: { value: null }, uPx: { value: V() } });

    this.comb = new Pass(`${DEPTH} ${FOG} uniform sampler2D tC,tA; uniform vec2 uHalf; uniform mat4 uCarInv;
      void main(){ float d=raw(vUv), z=lin(d); vec3 c=min(texture2D(tC,vUv).rgb,vec3(400.)); vec3 P=wpos(vUv,d);
        vec2 q=vUv/uHalf-.5, b=floor(q), f=q-b; vec4 a=vec4(0.); float w=0.;
        for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 o=vec2(x,y),u=(b+o+.5)*uHalf; vec2 k=mix(1.-f,f,o); float e=k.x*k.y/(.02+abs(lin(raw(u))-z)/z)+1e-5; a+=texture2D(tA,u)*e; w+=e;}
        a/=w; float lum=dot(c,vec3(.3,.6,.1)); c*=mix(a.a,1.,smoothstep(.5,2.2,lum)*.6);
        float L=min(length(P-uCam),900.); vec3 dir=normalize(P-uCam); c=c*(home(P)?1.:fogT(uCam,uCam+dir*L,L))+a.rgb;
        vec3 l=abs((uCarInv*vec4(P,1.)).xyz-vec3(0.,1.22,0.)); float car=step(l.x,1.2)*step(l.y,1.17)*step(l.z,2.65);
        gl_FragColor=vec4(c,1.-car); }`, { ...B, tC: { value: null }, tA: { value: null }, uHalf: { value: V() }, uCarInv: CAR_INV });

    // Temporal upscaling: jittered low-res frames are reprojected and accumulated at full output resolution
    this.taa = new Pass(`${DEPTH} uniform sampler2D tC,tH; uniform vec2 uJ,uIn,uOut; uniform mat4 uPrevVP,uCurVP,uCarDelta; uniform float uReset;
      vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));} vec3 itm(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.003);}
      vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));} vec3 iyc(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
      vec3 hist(vec2 uv){ // Catmull-Rom, five bilinear taps
        vec2 s=uv*uOut,c=floor(s-.5)+.5,f=s-c; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2;
        vec2 a=(c-1.)/uOut,b=(c+w2/w)/uOut,d=(c+2.)/uOut; vec4 r=vec4(tm(texture2D(tH,b).rgb),1.)*w.x*w.y;
        r+=vec4(tm(texture2D(tH,vec2(b.x,a.y)).rgb),1.)*w.x*w0.y; r+=vec4(tm(texture2D(tH,vec2(a.x,b.y)).rgb),1.)*w0.x*w.y;
        r+=vec4(tm(texture2D(tH,vec2(d.x,b.y)).rgb),1.)*w3.x*w.y; r+=vec4(tm(texture2D(tH,vec2(b.x,d.y)).rgb),1.)*w.x*w3.y; return max(r.rgb/r.a,0.); }
      void main(){
        vec2 p=(vUv+uJ)*uIn,c=floor(p)+.5; vec3 sum=vec3(0.),m1=vec3(0.),m2=vec3(0.),mn=vec3(9.),mx=vec3(-9.); float ws=0.,wb=0.,cz=2.; vec2 cu=c/uIn;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
          if(x*x+y*y>1)continue; // cross pattern: five taps are enough and much cheaper on integrated GPUs
          vec2 t=c+vec2(x,y),u=clamp(t/uIn,.5/uIn,1.-.5/uIn); vec3 s=yc(tm(min(texture2D(tC,u).rgb,vec3(200.)))); vec2 d=p-t; float w=exp(-2.6*dot(d,d));
          sum+=s*w; ws+=w; wb=max(wb,w); m1+=s; m2+=s*s; mn=min(mn,s); mx=max(mx,s);
          float z=raw(u); if(z<cz){cz=z;cu=u;}
        }
        vec3 cur=sum/ws; float car=texture2D(tC,cu).a; vec4 P=vec4(wpos(cu,cz),1.),Q=P; if(car<.5)Q=uCarDelta*P;
        vec4 a=uCurVP*P,b=uPrevVP*Q; vec2 v=(a.xy/a.w-b.xy/b.w)*.5,h=vUv-v; float al=mix(.035,.13,wb);
        if(uReset>.5||any(lessThan(h,vec2(0.)))||any(greaterThan(h,vec2(1.)))){gl_FragColor=vec4(itm(iyc(cur)),car);return;}
        m1/=5.; vec3 sg=sqrt(max(m2/5.-m1*m1,0.))*1.5; vec3 lo=max(mn,m1-sg),hi=min(mx,m1+sg);
        vec3 H=yc(hist(h)),e=(hi+lo)*.5,r=(hi-lo)*.5+.002,q=abs((H-e)/r); float k=max(q.x,max(q.y,q.z)); if(k>1.)H=e+(H-e)/k;
        al=mix(al,.22,clamp(length(v*uOut)*.02,0.,1.)*.5);
        gl_FragColor=vec4(itm(clamp(iyc(mix(H,cur,al)),0.,.997)),car); }`, { ...B, tC: { value: null }, tH: { value: null }, uJ: { value: V() }, uIn: { value: V() }, uOut: { value: V() }, uPrevVP: { value: new THREE.Matrix4() }, uCurVP: { value: new THREE.Matrix4() }, uCarDelta: { value: new THREE.Matrix4() }, uReset: { value: 1 } });

    this.mb = new Pass(`${DEPTH} uniform sampler2D tC; uniform mat4 uPrevVP,uCurVP,uCarDelta; uniform float uAmt; uniform vec2 uJ;
      void main(){ vec4 c0=texture2D(tC,vUv); vec4 P=vec4(wpos(vUv+uJ,raw(vUv+uJ)),1.),n=uCurVP*P; if(c0.a<.5)P=uCarDelta*P;
        vec4 q=uPrevVP*P; vec2 v=(n.xy/n.w-q.xy/q.w)*.5*uAmt; float l=length(v); v*=min(1.,.022/max(l,1e-5));
        if(l<.0012){gl_FragColor=c0;return;}
        vec3 s=c0.rgb; float w=1., j=ign(gl_FragCoord.xy)-.5;
        for(int i=0;i<7;i++){vec2 u=vUv+v*((float(i)+.5+j)/7.-.5); vec4 c=texture2D(tC,clamp(u,.001,.999)); float k=c0.a<.5?1.:c.a; s+=min(c.rgb,vec3(30.))*k; w+=k;}
        gl_FragColor=vec4(s/w,1.); }`, { ...B, tC: { value: null }, uPrevVP: { value: new THREE.Matrix4() }, uCurVP: { value: new THREE.Matrix4() }, uCarDelta: { value: new THREE.Matrix4() }, uAmt: { value: 1 }, uJ: this.taa.u.uJ });

    this.prevVP = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.nj = new THREE.Matrix4(); this.k = 0; this.flip = 0; this.finish = null; this.home = 0;
  }
  // full-resolution targets follow the window; only the 3D pass scales, so quality changes never touch the canvas
  output(w, h) {
    for (const t of [...(this.hist || []), this.c2]) t && t.dispose();
    const R = () => new THREE.WebGLRenderTarget(w, h, { type: HF, depthBuffer: false });
    this.ow = w; this.oh = h; this.hist = [R(), R()]; this.c2 = R(); this.has = false;
    this.finish ||= new Finish(this.r, new THREE.PerspectiveCamera(), this.base); this.finish.output(w, h);
    this.taa.u.uOut.value.set(w, h);
  }
  size(w, h, half = 2) {
    if (w === this.w && h === this.h) return;
    for (const t of [this.hdr, this.a, this.b, this.c1]) t && t.dispose();
    this.w = w; this.h = h; const R = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: HF, depthBuffer: false, ...o });
    this.hdr = R(w, h, { depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    this.a = R(w / half, h / half); this.b = R(w / half, h / half); this.c1 = R(w, h); this.taa.u.uIn.value.set(w, h);
    this.finish.size(w, h);
    this.base.tDepth.value = this.hdr.depthTexture;
  }
  jitter(cam) {
    cam.updateProjectionMatrix(); this.nj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    this.k = (this.k + 1) % 32; FRAME.value = this.k; const x = (hal(this.k + 1, 2) - 0.5) / this.w, y = (hal(this.k + 1, 3) - 0.5) / this.h;
    this.taa.u.uJ.value.set(x, y); cam.projectionMatrix.elements[8] -= 2 * x; cam.projectionMatrix.elements[9] -= 2 * y; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  render(cam, sun, lamp, carDelta, dt) {
    const r = this.r, B = this.base, { a, b, c1, c2 } = this;
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); B.uInvVP.value.copy(this.vp).invert(); B.uCam.value.setFromMatrixPosition(cam.matrixWorld); B.uNF.value.set(cam.near, cam.far);
    const L = this.light.u; L.tShadow.value = sun.shadow.map ? sun.shadow.map.texture : null; L.uSM.value = sun.shadow.matrix; L.uPx.value.set(1 / this.w, 1 / this.h);
    L.uLP.value.copy(lamp.pos); L.uLD.value.copy(lamp.dir); L.uProj.value = cam.projectionMatrix.elements[5] * 0.5;
    this.light.render(r, a);
    this.blurP.u.tA.value = a.texture; this.blurP.u.uPx.value.set(1 / a.width, 1 / a.height); this.blurP.render(r, b);
    const C = this.comb.u; C.tC.value = this.hdr.texture; C.tA.value = b.texture; C.uHalf.value.set(1 / b.width, 1 / b.height); this.comb.render(r, c1);
    const A = this.taa.u, hOut = this.hist[this.flip], hIn = this.hist[1 - this.flip]; this.flip = 1 - this.flip;
    A.tC.value = c1.texture; A.tH.value = hIn.texture; A.uPrevVP.value.copy(this.prevVP); A.uCurVP.value.copy(this.nj); A.uCarDelta.value.copy(carDelta); A.uReset.value = this.has ? 0 : 1; this.taa.render(r, hOut);
    let out = hOut;
    if (FX.blur.value > 0.01 && this.has) { const M = this.mb.u; M.tC.value = hOut.texture; M.uPrevVP.value.copy(this.prevVP); M.uCurVP.value.copy(this.nj); M.uCarDelta.value.copy(carDelta); M.uAmt.value = Math.min(0.7, 0.0058 / Math.max(dt, 0.004)) * FX.blur.value; this.mb.render(r, c2); out = c2; }
    const cut = !this.has; this.prevVP.copy(this.nj); this.has = true;
    this.finish.render(cam, c1, out, dt, this.home, cut, this.taa.u.uJ.value);
  }
}
