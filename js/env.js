// Time of day and weather: one place that drives sky, light, fog, snowfall and temperature.
import * as THREE from 'three';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z), U = value => ({ value });

export const WEATHER = {
  clear: { name: 'Aydın', cloud: 0, fd: 0.0044, fh: 0.050, snow: 0.3, wind: 0, temp: -6, cover: 0, mult: 1 },
  snow: { name: 'Qar yağır', cloud: 0.75, fd: 0.010, fh: 0.035, snow: 0.8, wind: 2, temp: -11, cover: 0.6, mult: 1.5 },
  fog: { name: 'Duman', cloud: 0.55, fd: 0.034, fh: 0.018, snow: 0.12, wind: 0.5, temp: -8, cover: 0, mult: 1.7 },
  rain: { name: 'Yağış', cloud: 0.9, fd: 0.011, fh: 0.030, snow: 0, rain: 1, wind: 3, temp: 4, cover: 0, mult: 1.3 },
  sleet: { name: 'Sulu qar', cloud: 0.95, fd: 0.015, fh: 0.024, snow: 0.55, rain: 0.55, wind: 4, temp: 1, cover: 0.12, mult: 1.6 },
  storm: { name: 'Çovğun', cloud: 1, fd: 0.036, fh: 0.010, snow: 1, wind: 9, temp: -24, cover: 1, mult: 2.5 },
};
// uniforms shared by the sky, fog, ground and particle shaders
export const ENV = { uRain: U(0), uWetR: U(0), uDusk: U(0), uNight: U(0), uCloud: U(0), uOver: U(0.6), uCover: U(0), uFD: U(0.0042), uFH: U(0.055), uFogSun: U(V(1, 0.8, 0.56)), uFogAmb: U(V(0.38, 0.456, 0.608)), uLum: U(1), uExp: U(1.12), uLampV: U(22), uLampP: U(V(0, 0, 0)), uLampD: U(V(0, 0, 1)), uLampI: U(0), uLampX: U(new THREE.Vector2()), uDark: U(0), uSnow: U(0.3), tCloud: U(null), tPeaks: U(null), light: 1, dark: 0, sunColor: new THREE.Color(1, 0.88, 0.72), wind: 0, temp: -6, W: { ...WEATHER.clear } };
const KEYS = ['cloud', 'fd', 'fh', 'snow', 'wind', 'temp', 'cover', 'mult', 'rain'];

export const isNight = h => h > 19 || h < 6.3;
// sun is the shared direction vector: the sun by day, the moon by night, always from the same side as the baked glow
export function applyEnv(hour, kind, sun, dt = 0) {
  const W = ENV.W, k = dt ? 1 - Math.exp(-dt * 0.11) : 1; for (const n of KEYS) W[n] = lerp(W[n] || 0, WEATHER[kind][n] || 0, k);
  const dusk = hour < 12 ? 1 - smooth(6.9, 8.2, hour) : smooth(16.4, 17.9, hour), night = hour < 12 ? 1 - smooth(5.7, 6.9, hour) : smooth(18.1, 19.5, hour);
  const moon = night > 0.5, el = (moon ? 21 : lerp(21, 5, dusk) - night * 5) * Math.PI / 180, l = Math.hypot(0.62, 0.7);
  sun.set(0.62 / l * Math.cos(el), Math.sin(el), 0.7 / l * Math.cos(el));
  const day = 1 - smooth(0, 0.45, night), moonI = smooth(0.55, 1, night), c = W.cloud, through = 1 - c * 0.96;
  ENV.light = (moon ? moonI * 0.12 : day * lerp(1, 0.8, dusk)) * through;
  if (moon) ENV.sunColor.setRGB(0.5, 0.68, 1); else ENV.sunColor.setRGB(1, lerp(0.88, 0.60, dusk), lerp(0.72, 0.34, dusk));
  const lum = lerp(lerp(1, 0.52, dusk), 0.055, night); ENV.uLum.value = lum; ENV.uOver.value = lum * 0.62;
  ENV.uDusk.value = dusk; ENV.uNight.value = night; ENV.uCloud.value = c; ENV.uCover.value = W.cover; ENV.uFD.value = W.fd; ENV.uFH.value = W.fh; ENV.uSnow.value = W.snow; ENV.wind = W.wind; ENV.uRain.value = W.rain; { const q = ENV.uWetR, w = Math.min(1, W.rain * 1.5); q.value = dt ? q.value + (w - q.value) * (1 - Math.exp(-dt * (w > q.value ? 0.05 : 0.012))) : w; } // the road soaks fast and dries slowly
  ENV.temp = W.temp - 8 * night * (1 - Math.min(1, W.rain * 1.6));
  ENV.uFogSun.value.set(1, moon ? 1.2 : lerp(0.8, 0.52, dusk), moon ? 1.7 : lerp(0.56, 0.28, dusk)).multiplyScalar(ENV.light);
  const a = ENV.uFogAmb.value; a.set(lerp(0.38, 0.46, dusk), lerp(0.456, 0.42, dusk), lerp(0.608, 0.56, dusk)); a.lerp(V(0.56, 0.60, 0.67), c).multiplyScalar(lum); if (night) a.z *= 1 + night * 0.5;
  ENV.dark = clamp(night + dusk * 0.35 + c * 0.35); ENV.uDark.value = smooth(0.35, 0.9, ENV.dark); ENV.uExp.value = lerp(1.12, 2.1, night) * lerp(1, 1.12, dusk * (1 - night));
  ENV.lampV = ENV.uLampV.value = lerp(6, 22, ENV.dark) * clamp(0.010 / W.fd, 0.22, 1) * lerp(1, 0.45, night);
}
// GLSL: day, dusk, night and overcast skies over the baked clouds and peaks
export const SKY_MIX = /* glsl */`
uniform vec3 uSun; uniform float uDusk,uNight,uCloud,uOver,uTime; uniform sampler2D tCloud,tPeaks;
float veil(vec2 q){vec4 a=texture2D(tCloud,q),b=texture2D(tCloud,q*2.9+.37); return a.r*.62+b.r*.28+(a.g-.5)*.55+.05;}
vec2 cloudUV(vec3 d){return d.xz/(max(d.y,0.)+.20)*.115+uTime*vec2(.0011,.0004);}
float skyVeil(vec3 d){return smoothstep(.34,.66,veil(cloudUV(d)));}
vec3 skyMix(vec3 d){
  float y=max(d.y,0.), sd=max(dot(d,uSun),0.), az=dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5;
  vec3 hd=mix(vec3(.66,.75,.86),vec3(1.16,1.04,.90),az*az*.8), hk=mix(vec3(.46,.38,.50),vec3(1.30,.62,.32),az*az), hor=mix(hd,hk,uDusk);
  vec3 day=mix(hor,mix(vec3(.36,.52,.76),vec3(.30,.29,.50),uDusk),smoothstep(0.,.34,y)); day=mix(day,mix(vec3(.13,.27,.54),vec3(.09,.12,.30),uDusk),smoothstep(.22,.95,y));
  day+=mix(vec3(1.,.80,.56),vec3(1.,.46,.18),uDusk)*(pow(sd,7.)*.30+pow(sd,60.)*.9);
  vec3 c=day;
  if(d.y>0.){ // broken cloud, thicker towards the horizon, lit from the sun's side
    vec2 q=cloudUV(d); float n=veil(q), k=smoothstep(.34,.66,n), l=clamp((n-veil(q+normalize(uSun.xz)*.018))*3.2+.52,0.,1.);
    vec3 cs=mix(vec3(.50,.56,.65),vec3(.34,.30,.40),uDusk), cl=mix(vec3(1.10,1.08,1.04),vec3(1.25,.70,.44),uDusk);
    vec3 cc=mix(cs,cl,clamp(l*.85+az*.22-.05,0.,1.))+mix(vec3(1.,.86,.66),vec3(1.,.5,.2),uDusk)*pow(sd,9.)*(1.1-k*.5); c=mix(c,cc,k*.92*smoothstep(.0,.10,d.y));
  }
  float el=asin(clamp(d.y,-1.,1.)), over=0.;
  vec4 m=el<PHI&&el>PLO?textureLod(tPeaks,vec2(atan(d.z,d.x)/6.2831853+.5,(el-PLO)/(PHI-PLO)),0.):vec4(0.); m.rgb/=max(m.a,.01);
  if(m.a>0.){
    vec3 al=mix(vec3(.36,.38,.42),vec3(.90,.94,1.),m.g)*(.35+.65*m.g), amb=mix(vec3(.40,.48,.62),vec3(.30,.26,.40),uDusk), sl=mix(vec3(.86,.78,.68),vec3(1.0,.48,.24),uDusk);
    vec3 r=al*(amb+sl*m.r); r=mix(r,hor*.92,.16+m.b*.40+.30*smoothstep(.10,0.,el)); c=mix(c,r,m.a); over=m.a*(1.-m.b*.3);
  }
  if(d.y<0.)c=mix(c,mix(vec3(.50,.56,.66),vec3(.32,.27,.36),uDusk),smoothstep(0.,-.12,d.y));
  if(uNight>.001){
    vec3 n=mix(vec3(.026,.044,.088),vec3(.006,.012,.038),smoothstep(0.,.7,y)); float up=smoothstep(.02,.3,d.y);
    vec3 g=d*190.,i=floor(g); float h=fract(sin(dot(i,vec3(12.99,78.23,37.72)))*43758.5453); n+=step(.9972,h)*smoothstep(.42,.05,length(fract(g)-.5))*up*vec3(.55,.62,.75)*(.4+.6*fract(h*917.));
    float a=atan(d.x,-d.z), y0=.30+.07*sin(a*3.+uTime*.05)+.035*sin(a*7.-uTime*.08), q=d.y-y0;
    n+=smoothstep(-.03,.02,q)*exp(-max(q,0.)*7.)*(.55+.45*sin(a*46.+sin(a*11.+uTime*.25)*3.))*mix(vec3(.05,.55,.28),vec3(.22,.10,.42),clamp(q*4.,0.,1.))*.30*smoothstep(-.35,.5,cos(a-.6));
    n=mix(n,mix(vec3(.010,.014,.022),vec3(.050,.072,.125),m.g*(.35+m.r*.9)),m.a); if(d.y>0.)n=mix(n,vec3(.020,.028,.045),skyVeil(d)*.55*(1.-m.a));
    c=mix(c,n,uNight);
  }
  vec3 ov=mix(vec3(1.0,1.03,1.08),vec3(.72,.78,.88),smoothstep(0.,.7,d.y)); if(d.y>0.)ov*=.90+.22*texture2D(tCloud,cloudUV(d)*.8).r; ov*=1.-over*.13*(1.-uCloud*.6);
  return mix(c,ov*uOver,uCloud);
}`.replace(/PLO/g, '(-.050)').replace(/PHI/g, '.360');
export const skyUniforms = () => ({ uDusk: ENV.uDusk, uNight: ENV.uNight, uCloud: ENV.uCloud, uOver: ENV.uOver, tCloud: ENV.tCloud, tPeaks: ENV.tPeaks });
