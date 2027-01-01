// Sky dome with drifting clouds and mountains, image lighting and soft shadows.
import * as THREE from 'three';
import { SKY_MIX, skyUniforms, ENV } from './env.js';
import { Pass, bakeSky } from './bake.js';
export { Pass };

export const SUN = new THREE.Vector3(0.62, 0.36, 0.7).normalize();
export const SUN_COLOR = new THREE.Color(1.0, 0.8, 0.56);
export function makeSky(renderer, scene, uTime, wide) {
  const B = bakeSky(renderer, SUN, wide); ENV.tCloud.value = B.clouds; ENV.tPeaks.value = B.peaks;
  const U = { ...skyUniforms(), uTime, uSun: { value: SUN } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 vD; void main(){vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vD; ${SKY_MIX} void main(){ vec3 d=normalize(vD);
      vec3 disk=mix(vec3(1.,.88,.68)*90.,vec3(.8,.9,1.)*2.2,step(.5,uNight))*smoothstep(.99982,.99992,dot(d,uSun))*pow(1.-uCloud,3.)*smoothstep(0.,.35,abs(uNight-.5)*2.)*(1.-.94*smoothstep(.2,.7,skyVeil(d)));
      gl_FragColor=vec4(skyMix(d)+disk,1.);}`,
  }));
  dome.renderOrder = -100; dome.frustumCulled = false; scene.add(dome);
  // image-based lighting: a small copy of the current sky, prefiltered again whenever it has changed
  const pm = new THREE.PMREMGenerator(renderer), small = new THREE.WebGLRenderTarget(512, 256, { type: THREE.HalfFloatType, depthBuffer: false }); small.texture.mapping = THREE.EquirectangularReflectionMapping;
  const sp = new Pass(`${SKY_MIX} void main(){float t=(vUv.x-.5)*6.2831853,f=(vUv.y-.5)*3.14159265; vec3 d=vec3(cos(f)*cos(t),sin(f),cos(f)*sin(t)), c=skyMix(d); float a=t*31.; // a dark line of trees, so that paint, glass and water have something to mirror
      float tree=.10+.09*sin(t*3.+1.)+.05*sin(t*7.3)+.075*abs(fract(a)-.5)*2.+.05*fract(sin(floor(a)*12.9)*437.5); vec3 wood=mix(vec3(.055,.068,.075),vec3(.30,.33,.38),smoothstep(-.4,.2,d.y)*.3)*uOver*1.6; c=mix(c,wood,smoothstep(tree+.03,tree-.03,d.y)*smoothstep(-.10,-.01,d.y)*.85);
      gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.97,1.,1.05),.35),1.);}`, U);
  let target = null; const sky = { dome, hdr: null, key: '', follow(p) { dome.position.copy(p); }, refresh() {
    const k = [U.uDusk, U.uNight, U.uCloud, U.uOver].map(u => u.value.toFixed(2)).join(); if (k === sky.key) return; sky.key = k;
    sp.render(renderer, small); target = pm.fromEquirectangular(small.texture, target); sky.hdr = target.texture; renderer.setRenderTarget(null);
  } };
  sky.refresh(); return sky;
}

// ---------- Contact-hardening soft shadows (PCSS) ----------
export function installSoftShadows(sizeX, sizeY, depth, lite) {
  const nb = lite ? 4 : 6, np = lite ? 6 : 10;
  const pcss = /* glsl */`
  #define SH_EXT vec2(${sizeX.toFixed(1)},${sizeY.toFixed(1)})
  uniform float uFrame;
  float ignS(vec2 p){p+=uFrame*5.588238;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  float pcssShadow(sampler2D map,vec4 c,float soft){
    vec2 e=smoothstep(vec2(.5),vec2(.44),abs(c.xy-.5)); float edge=e.x*e.y;
    if(soft<.5) return mix(1.,step(c.z,unpackRGBAToDepth(texture2D(map,c.xy))),edge);
  #ifdef GLOSS_SHADOW
    // lacquer and glass show every grain, so the car gets a fixed cubic filter instead of the dithered one
    { vec2 n=vec2(textureSize(map,0)), p=c.xy*n-.5, i=floor(p), f=p-i, g=1.-f; vec4 wx=vec4(g.x*g.x*g.x,3.*f.x*f.x*f.x-6.*f.x*f.x+4.,3.*g.x*g.x*g.x-6.*g.x*g.x+4.,f.x*f.x*f.x)/6., wy=vec4(g.y*g.y*g.y,3.*f.y*f.y*f.y-6.*f.y*f.y+4.,3.*g.y*g.y*g.y-6.*g.y*g.y+4.,f.y*f.y*f.y)/6.; float q=0.;
      for(int y=0;y<4;y++)for(int x=0;x<4;x++)q+=wx[x]*wy[y]*step(c.z,unpackRGBAToDepth(texture2D(map,(i+vec2(float(x),float(y))-.5)/n)));
      return mix(1.,q,edge); }
  #endif
    float far=1./gl_FragCoord.w; if(far>${lite ? 45 : 75}.) return mix(1.,step(c.z,unpackRGBAToDepth(texture2D(map,c.xy))),edge);
    float rot=ignS(gl_FragCoord.xy)*6.2831853, zb=0., nb=0.;
  #ifdef CHEAP_SHADOW
    float q=0.; for(int i=0;i<4;i++){float a=float(i)*1.5708+rot;q+=step(c.z,unpackRGBAToDepth(texture2D(map,c.xy+vec2(cos(a),sin(a))*.16/SH_EXT)));} return mix(1.,q*.25,edge);
  #endif
    for(int i=0;i<${nb};i++){
      float a=float(i)*2.39996+rot,r=sqrt((float(i)+.5)/${nb}.)*.8;
      float z=unpackRGBAToDepth(texture2D(map,c.xy+vec2(cos(a),sin(a))*r/SH_EXT));
      if(z<c.z){zb+=z;nb++;}
    }
    if(nb<.5) return 1.;
    float pen=clamp((c.z-zb/nb)*${depth.toFixed(1)}*.035,.05,.9), s=0.;
    for(int i=0;i<${np};i++){
      float a=float(i)*2.39996+rot,r=sqrt((float(i)+.5)/${np}.)*pen;
      s+=step(c.z,unpackRGBAToDepth(texture2D(map,c.xy+vec2(cos(a),sin(a))*r/SH_EXT)));
    }
    return mix(1.,s/${np}.,edge);
  }
`;
  let c = THREE.ShaderChunk.shadowmap_pars_fragment;
  c = c.replace('#ifdef USE_SHADOWMAP', '#ifdef USE_SHADOWMAP\n' + pcss);
  const before = c;
  c = c.replace('#if defined( SHADOWMAP_TYPE_PCF )', 'return pcssShadow( shadowMap, shadowCoord, shadowRadius );\n#if defined( SHADOWMAP_TYPE_PCF )');
  if (c === before) console.warn('PCSS patch did not apply');
  THREE.ShaderChunk.shadowmap_pars_fragment = c;
}
