// The car radio: three quiet stations, all played live by the browser. No recordings.
export const STATIONS = [
  { name: 'Dağ FM', freq: '98,4', bpm: 70, drums: 1, lead: 'keys', bars: [[50, 57, 60, 65, 69], [55, 59, 62, 65, 69], [48, 55, 59, 64, 67], [45, 55, 60, 64, 71]], scale: [72, 74, 76, 79, 81, 84] },
  { name: 'Gecə dalğası', freq: '102,1', bpm: 48, drums: 0, lead: 'pad', bars: [[45, 57, 60, 64, 71], [41, 53, 57, 64, 67], [48, 55, 59, 64, 74], [43, 55, 59, 62, 69]], scale: [76, 79, 81, 83, 86, 88] },
  { name: 'Ocaq başı', freq: '91,7', bpm: 84, drums: 0, lead: 'pluck', bars: [[45, 52, 57, 60, 64], [43, 50, 55, 59, 62], [41, 48, 53, 57, 60], [40, 47, 52, 56, 59]], scale: [69, 71, 72, 74, 76, 77] },
];
const hz = m => 440 * 2 ** ((m - 69) / 12);

export function makeRadio(ctx) {
  let c = null, out, tone, send, noise, hiss, st = -1, next = 0, step = 0, duck = 1, plucks = new Map();
  const init = () => {
    if (c || !ctx()) return !!c; c = ctx(); out = c.createGain(); out.gain.value = 0; tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 3200; tone.connect(out).connect(c.destination);
    const d = c.createDelay(1), f = c.createGain(), w = c.createGain(), lp = c.createBiquadFilter(); d.delayTime.value = 0.31; f.gain.value = 0.42; w.gain.value = 0.5; lp.type = 'lowpass'; lp.frequency.value = 1500; send = c.createGain(); send.connect(d).connect(lp).connect(f).connect(d); lp.connect(w).connect(tone);
    noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = (Math.random() * 2 - 1) * 0.05 + (Math.random() > 0.9997 ? (Math.random() - 0.5) * 0.9 : 0); // tape hiss with a few crackles
    const s = c.createBufferSource(); s.buffer = noise; s.loop = true; hiss = c.createGain(); hiss.gain.value = 0.10; s.connect(hiss).connect(tone); s.start(); return true;
  };
  const env = (t, a, v, len, wet = 0.25) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(tone); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(send); } return g; };
  const osc = (type, f, t, len, to, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det + Math.sin(t * 0.7) * 5; o.connect(to); o.start(t); o.stop(t + len + 0.05); };
  const keys = (m, t, len, v) => { const g = env(t, 0.012, v, len); osc('sine', hz(m), t, len, g); const h = env(t, 0.004, v * 0.22, len * 0.35, 0); osc('sine', hz(m + 24), t, len * 0.35, h); osc('triangle', hz(m), t, len, g, 6); };
  const pad = (m, t, len, v) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * 0.35); g.gain.linearRampToValueAtTime(0, t + len * 1.15); g.connect(tone); g.connect(send); for (const d of [-7, 7]) osc('triangle', hz(m), t, len * 1.15, g, d); };
  // a plucked string (Karplus-Strong), rendered once per note
  const pluck = (m, t, v) => {
    let b = plucks.get(m); if (!b) { const R = c.sampleRate, n = Math.round(R / hz(m)); b = c.createBuffer(1, R * 2, R); const d = b.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) d[i] = p = p * 0.55 + (Math.random() * 2 - 1) * 0.45; for (let i = n; i < d.length; i++) d[i] = (d[i - n] + d[Math.max(0, i - n - 1)]) * 0.4985; plucks.set(m, b); }
    const s = c.createBufferSource(), g = env(t, 0.002, v, 1.9, 0.3); s.buffer = b; s.connect(g); s.start(t); s.stop(t + 1.95);
  };
  const drum = (t, k) => { if (k === 'kick') { const g = env(t, 0.003, 0.34, 0.2, 0), o = c.createOscillator(); o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); o.connect(g); o.start(t); o.stop(t + 0.22); return; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = env(t, 0.002, k === 'snare' ? 1.5 : 0.55, k === 'snare' ? 0.13 : 0.05, k === 'snare' ? 0.2 : 0); s.buffer = noise; f.type = k === 'snare' ? 'bandpass' : 'highpass'; f.frequency.value = k === 'snare' ? 1700 : 6500; s.connect(f).connect(g); s.start(t, Math.random() * 2, 0.2); };
  const play = (S, n, t, q) => { // one eighth note
    const bar = Math.floor(n / 8), k = n % 8, B = S.bars[bar % 4], sw = S.drums && k & 1 ? q * 0.14 : 0, r = Math.random; t += sw;
    if (S.lead === 'keys') { if (k === 0) B.slice(1).forEach((m, i) => keys(m, t + i * 0.018, q * 7, 0.052)); if (k === 5 && r() < 0.6) B.slice(2).forEach(m => keys(m, t, q * 2.4, 0.034)); if (k === 0 || k === 3) keys(B[0] - 12, t, q * 3, 0.15); if (r() < (bar % 8 > 3 ? 0.3 : 0.1)) keys(S.scale[(r() * 6) | 0], t, q * 3.5, 0.045); if (bar > 1) { if (k === 0 || (k === 5 && r() < 0.7)) drum(t, 'kick'); if (k === 2 || k === 6) drum(t, 'snare'); if (r() < 0.85) drum(t, 'hat'); } }
    else if (S.lead === 'pad') { if (k === 0) { B.forEach((m, i) => pad(m, t, q * 8, i ? 0.026 : 0.06)); } if (r() < 0.14) keys(S.scale[(r() * 6) | 0], t, q * 6, 0.04); }
    else { const pat = [0, 2, 3, 4, 1, 3, 4, 2]; pluck(B[pat[k]], t, k ? 0.24 : 0.34); if (k === 0) pluck(B[0] - 12, t, 0.3); if (bar % 4 > 1 && r() < 0.3) pluck(S.scale[(r() * 6) | 0], t, 0.26); }
  };
  return {
    get st() { return st; }, get on() { return st >= 0; },
    set(i) { st = i; step = 0; next = 0; },
    talk(s) { duck = 0.22; clearTimeout(this.w); this.w = setTimeout(() => { duck = 1; }, s * 1000); if (init() && this.on) for (const [f, w] of [[784, 0], [1047, 0.16]]) { const g = env(c.currentTime + w, 0.01, 0.07, 0.5, 0.4); osc('sine', f, c.currentTime + w, 0.5, g); } },
    // v: loudness, near: 1 inside the car, less from outside
    update(v, near) {
      if (st < 0 && !c) return; if (!init()) return; const t = c.currentTime; out.gain.setTargetAtTime(st < 0 ? 0 : v * duck, t, 0.12); tone.frequency.setTargetAtTime(700 + 3400 * near, t, 0.2); if (st < 0 || v <= 0) return;
      const S = STATIONS[st], q = 30 / S.bpm; if (next < t) next = t + 0.06; while (next < t + 0.25) { play(S, step++, next, q); next += q; }
    },
  };
}
