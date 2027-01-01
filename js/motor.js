// The sound of an old four-cylinder engine, made of its parts: uneven firing, an exhaust that rings, ticking valves,
// the whine of the transfer box and a tired starter. Nothing is recorded, everything is computed once at the start.
const TAU = Math.PI * 2, rnd = seed => () => ((seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x6D2B79F5 | 0) >>> 0) / 4294967296;

// A seamless loop of whole engine cycles at a steady speed. load: 0 idling, 1 pulling
export function engineLoop(sr, revs, cycles, load, seed = 7) {
  const R = rnd(seed), per = sr * 120 / revs, n = Math.round(per * cycles), ex = new Float32Array(n), tick = new Float32Array(n), out = new Float32Array(n), CYL = [1, 0.84, 0.95, 0.74]; // one cylinder is weak, that is the limp you hear
  for (let c = 0; c < cycles; c++) for (let k = 0; k < 4; k++) {
    const at = (c + (k + (R() - 0.5) * (load ? 0.03 : 0.07)) / 4) * per, a = CYL[k] * (1 + (R() - 0.5) * (load ? 0.16 : 0.34)), w = sr * 0.0034;
    for (let i = 0; i < w * 5; i++) { const j = ((at + i | 0) % n + n) % n, u = i / w; ex[j] += a * ((u < 1 ? Math.sin(u * Math.PI) : 0) + (R() - 0.5) * (0.22 + load * 0.30) * Math.exp(-u * 1.1)); }
    for (const o of [0.31, 0.68]) { const t = at + o * per / 4, b = 0.5 + R() * 0.5; for (let i = 0; i < sr * 0.0012; i++) tick[((t + i | 0) % n + n) % n] += b * (R() - 0.5) * Math.exp(-i / sr * 2600); }
  }
  // every resonance is brought to its own loudness g, so the balance does not depend on the speed
  const ring = (src, f, q, g) => { const w = TAU * f / sr, r = Math.exp(-w / (2 * q)), a1 = 2 * r * Math.cos(w), a2 = -r * r, o = new Float32Array(n); let y1 = 0, y2 = 0, x1 = src[n - 1], e = 0; for (let p = 0; p < 2; p++) for (let i = 0; i < n; i++) { const x = src[i], y = x - x1 + a1 * y1 + a2 * y2; x1 = x; y2 = y1; y1 = y; if (p) { o[i] = y; e += y * y; } } e = g / Math.sqrt(e / n || 1); for (let i = 0; i < n; i++) out[i] += o[i] * e; }; // the second lap starts where the first ended: no click at the seam
  ring(ex, 74, 1.6, 0.60 - load * 0.12); ring(ex, 148, 2.6, 0.48); ring(ex, 265, 3, 0.40 + load * 0.06); ring(ex, 540, 2.6, 0.27 + load * 0.12); ring(ex, 1150, 1.8, 0.13 + load * 0.12); ring(tick, 3100, 3, 0.11 - load * 0.04); ring(tick, 4700, 4, 0.05);
  let e = 0; for (const v of out) e += v * v; e = 0.20 / Math.sqrt(e / n || 1); for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * e * 1.4) / 1.4; return out;
}
// the starter turns the cold engine: slow, loaded turns that get a little quicker
export function starterSound(sr, len, seed = 3) {
  const R = rnd(seed), n = sr * len | 0, o = new Float32Array(n); let ph = 0, p2 = 0, lp = 0;
  for (let i = 0; i < n; i++) { const t = i / sr, u = t / len, turn = 4.6 + u * 2.4; ph += turn / sr; const push = 0.5 + 0.5 * Math.cos(ph * TAU), f = 205 + u * 60 - push * 48; p2 += f / sr; const s = (p2 % 1) * 2 - 1; lp += ((s * 0.55 + (R() - 0.5) * 0.7) * (0.35 + 0.65 * push) - lp) * 0.22; o[i] = lp * Math.min(1, t * 40) * Math.min(1, (len - t) * 14) * 0.55; if (t < 0.03) o[i] += (R() - 0.5) * Math.exp(-t * 160) * 0.8; }
  return o;
}

export const IDLE = 850;
export function makeMotor(c, out) {
  const buf = d => { const b = c.createBuffer(1, d.length, c.sampleRate); b.copyToChannel(d, 0); return b; }, wall = c.createBiquadFilter(), main = c.createGain(); wall.type = 'lowpass'; wall.Q.value = 0.4; main.gain.value = 0; wall.connect(main).connect(out);
  const voices = [[900, 8, 0], [1500, 12, 1], [2700, 22, 1]].map(([r, n, l], i) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf(engineLoop(c.sampleRate, r, n, l, 7 + i)); s.loop = true; g.gain.value = 0; s.connect(g).connect(wall); s.start(); return { s, g, r }; });
  const whine = [1, 2.01].map((k, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = 60; g.gain.value = 0; o.connect(g).connect(main); o.start(); return { o, g, k }; });
  const starters = new Map(); let was = null, crank = 0, dying = 0, revs = IDLE, cough = 0, t0 = 0;
  const play = len => { if (!starters.has(len)) starters.set(len, buf(starterSound(c.sampleRate, len))); const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.42; s.buffer = starters.get(len); s.connect(g).connect(out); s.start(); };
  return {
    get revs() { return revs; }, get cranking() { return crank > 0; },
    // revs: where the engine wants to be; gas 0..1; v: metres a second; near: loudness by distance; inside: we sit in it
    update(dt, o) {
      if (was !== null && o.on !== was && o.live) { if (o.on) { const len = o.cold ? 1.7 : 0.8; play(len); crank = len; dying = 0; } else { dying = 0.5; crank = 0; } } if (!o.live) crank = dying = 0; was = o.on; t0 += dt;
      if (crank > 0) { crank -= dt; if (crank <= 0) { revs = 1750; } } if (dying > 0) dying -= dt;
      const run = o.on && crank <= 0; if (!o.gas && o.v < 1 && Math.random() < dt * 0.22) cough = 1; cough = Math.max(0, cough - dt * 5); // now and then it misses a beat
      const idle = IDLE * (1 + 0.025 * Math.sin(t0 * 2.3) + 0.02 * Math.sin(t0 * 5.1)) - cough * 130 + (o.cold ? 120 : 0), want = run ? Math.max(idle, o.revs) : dying > 0 ? 260 : IDLE; revs += (want - revs) * (1 - Math.exp(-dt * (want > revs ? 6 : dying > 0 ? 5 : 3.2)));
      const t = c.currentTime, S = 0.03, mix = Math.min(1, Math.max(0, (revs - 1500) / 1100)), pull = Math.min(1, o.gas * 0.8 + Math.max(0, revs - 1000) / 2600), w = [(1 - pull) * (1 - mix), pull * (1 - mix), mix];
      voices.forEach((q, i) => { q.s.playbackRate.setTargetAtTime(Math.max(0.2, revs / q.r), t, S); q.g.gain.setTargetAtTime(Math.sqrt(w[i]), t, S); });
      main.gain.setTargetAtTime((run ? 0.25 + pull * 0.10 + o.gas * 0.12 : dying > 0 ? 0.22 * dying / 0.5 : 0) * o.near, t, run ? 0.04 : 0.02); wall.frequency.setTargetAtTime((o.inside ? 620 + revs * 0.22 : 1700 + revs * 0.8) + o.gas * 500, t, 0.05);
      const wh = Math.min(1, o.v / 16) * (o.gas ? 1 : 0.6) * (o.inside ? 1 : 0.4); whine.forEach(q => { q.o.frequency.setTargetAtTime(70 + o.v * 27 * q.k, t, S); q.g.gain.setTargetAtTime((q.k === 1 ? 0.040 : 0.016) * wh, t, 0.06); });
    },
  };
}
