# The sound of the opening film, made from nothing: python sound.py cuts.json out.wav
import sys, json, wave
import numpy as np
SR = 48000; C = json.load(open(sys.argv[1], encoding='utf-8')); cuts, TOTAL = C['cuts'], C['total']; N = int((TOTAL + 0.1) * SR); L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(4)
def put(x, t, g=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N or i < 0: return
    x = x[:N - i] * g; L[i:i + len(x)] += x * np.sqrt((1 - pan) / 2) * 1.414; R[i:i + len(x)] += x * np.sqrt((1 + pan) / 2) * 1.414
def T(d): return np.arange(int(d * SR)) / SR
def band(d, lo, hi, tilt=0.0):
    n = max(int(d * SR), 64); f = np.fft.rfftfreq(n, 1 / SR); X = rng.normal(size=len(f)) + 1j * rng.normal(size=len(f)); m = 1 / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6) * np.maximum(f, 20) ** -tilt; y = np.fft.irfft(X * m, n); return y / (np.abs(y).max() + 1e-9)
def env(x, a, r):
    n = len(x); a = min(int(a * SR), n // 2); r = min(int(r * SR), n - a); e = np.ones(n)
    if a: e[:a] = np.linspace(0, 1, a)
    if r: e[-r:] *= np.linspace(1, 0, r) ** 1.5
    return x * e
hit = lambda d, lo, hi, k: band(d, lo, hi) * np.exp(-T(d)[:max(int(d * SR), 64)] * k) if int(d * SR) >= 64 else band(d, lo, hi)
click = [hit(0.05, 900, 4200, 110) * 0.8 + np.pad(hit(0.03, 2500, 7000, 200) * 0.3, (900, 960))[:2400] for _ in range(8)]
step = [hit(0.16, 60, 420, 34) + 0.35 * hit(0.16, 800, 3000, 90) for _ in range(6)]
tick = hit(0.03, 2200, 6500, 260); tock = hit(0.03, 1500, 4200, 240)
def beep(): x = np.zeros(int(0.62 * SR)); q = T(0.085); b = env(np.sign(np.sin(2 * np.pi * 1020 * q)) * 0.4 + np.sin(2 * np.pi * 1020 * q) * 0.6, 0.004, 0.02); [x.__setitem__(slice(int(k * 0.14 * SR), int(k * 0.14 * SR) + len(b)), b) for k in range(3)]; return x
def buzz(d=0.55): q = T(d); return env((np.sin(2 * np.pi * 152 * q) + 0.5 * np.sin(2 * np.pi * 304 * q) + 0.25 * np.sin(2 * np.pi * 76 * q)) * (0.75 + 0.25 * np.sin(2 * np.pi * 31 * q)), 0.02, 0.05)
def engine(d, f0, f1): q = np.linspace(f0, f1, int(d * SR)); ph = np.cumsum(q) / SR * 2 * np.pi; return np.sin(ph) * 0.6 + np.sin(ph * 2 + 0.4) * 0.35 + np.sin(ph * 3.01) * 0.18 + band(d, 60, 420)[:len(q)] * 0.5
def note(f, d, a=0.01, k=2.2, soft=1.0): # a felt piano
    q = T(d); return env(sum(np.sin(2 * np.pi * f * n * (1 + 0.0004 * n * n) * q) * np.exp(-q * k * (0.6 + 0.5 * n)) / n ** (1.5 + soft) for n in range(1, 7)), a, 0.15)
def pad(fs, d, a, r): q = T(d); return env(sum(np.sin(2 * np.pi * f * q * w + p) for f in fs for w, p in ((1, 0), (1.003, 1), (0.997, 2))) / len(fs) / 3, a, r)
M = lambda n: 440 * 2 ** ((n - 69) / 12)

days = [[c for c in cuts if c.get('day') == d] for d in range(4)]
# ---- what is heard in every shot; k is how fast the day goes
for c in cuts:
    t, d, i, k = c['t'], c['dur'], c['id'], c.get('k', 1); q = min(k, 4); short = lambda x, n=0.02: env(x, min(0.03, d / 6), min(0.06, d / 5))
    if 'day' in c and c['day'] and i != 'wake': put(tick if int(t * 10) % 2 else tock, t, 0.25)
    if i == 'wake':
        put(short(band(d, 80, 900, 0.6)), t, 0.03); on = t + 1.7 / k
        for j in range(1 if k > 2 else 2): put(beep()[:int((t + d - on) * SR)], on + j * 0.8, 0.30)
    elif i == 'sit': put(short(band(d, 200, 2200, 0.5)), t, 0.05); put(hit(min(0.4, d), 150, 1500, 9), t + d * 0.1, 0.16)
    elif i == 'suit':
        for a in (0.05, 0.3, 0.42, 0.62, 0.84): x = hit(0.22 / max(1, k / 2), 1200, 6000, 16); put(env(x, 0.03 / k, 0.05), t + a * d, 0.13, rng.uniform(-.3, .3))
    elif i == 'stop':
        put(short(band(d, 100, 1200, 0.7)), t, 0.06); g = env(engine(d, 58, 46), 0.9 * d * 0.4, d * 0.15); put(g, t, 0.22); put(env(band(0.5 / q, 2500, 9000), 0.02, 0.35 / q), t + 1.95 / k, 0.2)
    elif i in ('bus', 'busN'):
        put(short(engine(d, 50, 57)), t, 0.17 if i == 'bus' else 0.14); put(short(band(d, 60, 500, 0.5)), t, 0.1)
        for j in range(int(5 * d / max(1, k / 1.5))): put(tick, t + rng.uniform(0.1, 0.95) * d, 0.10, rng.uniform(-.9, .9))
    elif i == 'lobby':
        put(short(band(d, 120, 1400, 0.6)), t, 0.06)
        for j in range(int(d * k * 1.9 / max(1, k / 2.2))): put(step[j % 6], t + (j + 0.3) / (1.9 * k) * max(1, k / 2.2), 0.42)
        for j in range(int(d * 9)): put(step[j % 6], t + rng.uniform(0, 0.95) * d, rng.uniform(.05, .16), rng.uniform(-1, 1))
    elif i in ('desks', 'face'):
        put(short(np.sin(2 * np.pi * 100 * T(d)) + 0.4 * np.sin(2 * np.pi * 200 * T(d))), t, 0.018); n = int(d * (17 if i == 'desks' else 10) * (1 + k / 6))
        for j in range(n): put(click[j % 8], t + rng.uniform(0, 0.97) * d, rng.uniform(.08, .3), rng.uniform(-1, 1))
    elif i == 'clock':
        n = max(3, int(9 / max(1, k / 2)))
        for j in range(n): put(tick if j % 2 else tock, t + d * (j / n), 0.7)
    elif i == 'sitN': put(short(band(d, 70, 600, 0.7)), t, 0.06); put(tick, t + d * 0.3, 0.1); put(tick, t + d * 0.6, 0.1)
    elif i == 'sleep': put(short(band(d, 60, 500, 0.7)), t, 0.05); put(hit(min(0.09, d), 400, 2400, 60), t + 1.9 / k, 0.3)
# ---- the music of the machine: the same four notes, faster with the days
pat = [45, 52, 48, 50]; t = days[0][0]['t'] + 2.0; step_n = 0; end = next(c for c in cuts if c['id'] == 'grid'); gend = end['t'] + end['dur']
while t < gend - 0.03:
    c = next((c for c in cuts if c['t'] <= t < c['t'] + c['dur']), cuts[0]); d = c.get('day', 4); u = (t - end['t']) / end['dur'] if c['id'] == 'grid' else 0
    gap = [0.5, 0.25, 0.168, 0.125, 0.125 - 0.06 * max(u, 0)][d]; put(note(M(pat[(step_n // (1 if d == 0 else 2)) % 4]), min(1.4, gap * 3.2), 0.004, 3.4, 0.9 - 0.1 * d), t, 0.16 + 0.03 * d)
    if d > 0: put(tick, t, 0.07 + 0.02 * d, 0.3 if step_n % 2 else -0.3)
    if d > 1 and step_n % 4 == 0: put(hit(0.25, 35, 130, 16), t, 0.5)
    step_n += 1; t += gap
# a tone that climbs without an end, over the last days and the wall
t0 = days[2][0]['t']; D = gend - t0; q = T(D); x = np.zeros(len(q))
for j in range(8): p = (j + q / D * 2.2) % 8; x += np.sin(2 * np.pi * np.cumsum(27.5 * 2 ** p) / SR) * np.exp(-((p - 3.4) / 1.5) ** 2)
put(x * (q / D) ** 2, t0, 0.20)
gt, gd = end['t'], end['dur']; q = T(gd)
for s in range(900): u = rng.random() ** 0.55; i = rng.integers(0, 4); put([click[s % 8], tick, step[s % 6], click[(s + 3) % 8]][i], gt + u * gd * 0.995, rng.uniform(.05, .22), rng.uniform(-1, 1))
for s in range(46): u = rng.random() ** 0.5; put(beep()[:int(0.2 * SR)], gt + u * (gd - 0.25), 0.05 + 0.06 * u, rng.uniform(-1, 1))
n = band(gd, 90, 3000, 0.5); put(n[:len(q)] * (q / gd) ** 3, gt, 0.5)
# ---- silence, and the question
a = next(c for c in cuts if c['id'] == 'ask'); i = int(a['t'] * SR); f = int(0.012 * SR); L[i:i + f] *= np.linspace(1, 0, f); R[i:i + f] *= np.linspace(1, 0, f); L[i + f:] = 0; R[i + f:] = 0
for j in range(4): put(hit(0.3, 35, 95, 15), a['t'] + 1.3 + j * 0.9, 0.55 - j * 0.08); put(hit(0.25, 35, 85, 18), a['t'] + 1.3 + j * 0.9 + 0.22, 0.34 - j * 0.05)
# ---- grandmother's call
r = next(c for c in cuts if c['id'] == 'ring'); k = next(c for c in cuts if c['id'] == 'call'); l = next(c for c in cuts if c['id'] == 'leave'); z = next(c for c in cuts if c['id'] == 'title')
put(env(band(r['dur'] + k['dur'], 120, 1500, 0.7), 1.5, 2), r['t'], 0.03)
for j in range(4): put(buzz(), r['t'] + 0.25 + j * 1.3, 0.24)
put(hit(0.06, 500, 3000, 70), k['t'] + 0.35, 0.35)
for j in range(int((r['dur'] + 3) * 5)): put(click[j % 8], r['t'] + j / 5 + rng.uniform(0, .1), 0.07 * max(0, 1 - j / 40), rng.uniform(-1, 1))
put(pad([M(45), M(52), M(57)], 11, 3, 3.5), k['t'] + 1, 0.05); put(pad([M(41), M(48), M(57)], 13, 3, 4), k['t'] + 11, 0.055)
mel = [(1.5, 64), (3.0, 60), (4.5, 57), (7.0, 55), (8.6, 57), (11.2, 53), (12.8, 60), (14.4, 57), (17.0, 55), (18.6, 60), (20.2, 64)]
for s, n in mel: put(note(M(n), 4.5, 0.012, 1.1, 1.0), k['t'] + s, 0.2, 0.15); put(note(M(n - 24), 4.5, 0.012, 1.0, 1.2), k['t'] + s, 0.1, -0.15)
# ---- he goes out
put(pad([M(41), M(48), M(57), M(60), M(64)], l['dur'] + z['dur'] + 0.5, 4, 3.5), l['t'] - 0.5, 0.12)
for j in range(int(l['dur'] * 1.9)): put(step[j % 6], l['t'] + 0.2 + j / 1.95, 0.4 * (1 - 0.6 * j / (l['dur'] * 1.9)))
for j in range(70): u = rng.random(); put(step[j % 6], l['t'] + u * l['dur'], 0.12 * (1 - u), rng.uniform(-1, 1))
for j, n in enumerate([60, 64, 69, 72, 76, 72]): put(note(M(n), 5, 0.01, 0.9, 1.0), l['t'] + 1.2 + j * 1.7, 0.2, -0.3 + j * 0.12)
w = band(l['dur'] + z['dur'], 200, 1100, 0.4); q = np.arange(len(w)) / len(w); put(w * np.clip((q - 0.25) * 2, 0, 1) * (0.7 + 0.3 * np.sin(q * 19)) * np.clip((1 - q) * 8, 0, 1), l['t'], 0.2)
for s, n in ((0.6, 65), (0.75, 69), (0.9, 72), (1.05, 77)): put(note(M(n), 4, 0.01, 0.8, 1.0), z['t'] + s, 0.17)
# a small room around everything
def room(x):
    n = int(1.1 * SR); h = rng.normal(size=n) * np.exp(-np.arange(n) / SR * 5.5); h[0] = 0; F = 1 << int(np.ceil(np.log2(len(x) + n))); y = np.fft.irfft(np.fft.rfft(x, F) * np.fft.rfft(h, F), F)[:len(x)]; return x + y * 0.012
a0 = int(a['t'] * SR); L, R = [np.concatenate([room(x[:a0]), room(x[a0:])]) for x in (L, R)]
m = np.stack([L, R], 1); m = np.tanh(m * 1.15); m *= 0.86 / np.abs(m).max(); e = int(0.6 * SR); m[-e:] *= np.linspace(1, 0, e)[:, None]
with wave.open(sys.argv[2], 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((m * 32767).astype('<i2').tobytes())
rms = lambda a, b: round(float(20 * np.log10(np.sqrt((m[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-6)), 1)
for i in ('ask', 'grid', 'ring', 'call', 'leave', 'title'): c = next(c for c in cuts if c['id'] == i); print(i, rms(c['t'], c['t'] + c['dur']))
for d in range(4): print('day', d, rms(days[d][0]['t'], days[d][-1]['t'] + days[d][-1]['dur']))
