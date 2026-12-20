# Ink's tune for the 12 second clip, made from code: 4 bars at 80 beats a minute, so it loops with the picture.
#   /Applications/Blender.app/Contents/Resources/4.5/python/bin/python3.11 tune.py   ->  tune.wav
import numpy as np, wave
SR, LOOP = 48000, 12.0; N = int(SR * LOOP); L = np.zeros(N * 2 + SR * 4); R = L.copy(); rng = np.random.default_rng(8)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(sig, t, pan=0., g=1.): i = int(t * SR); a = (pan + 1) * np.pi / 4; L[i:i + len(sig)] += sig * g * np.cos(a); R[i:i + len(sig)] += sig * g * np.sin(a)
def mallet(m, dur=1.6, v=1.):  # soft wooden bar
    t = np.arange(int(dur * SR)) / SR; f = hz(m); return v * (np.sin(2 * np.pi * f * t) * np.exp(-t * 3.6) + .28 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 11) + .10 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 26)) * np.minimum(1, t / .003) * np.minimum(1, (dur - t) / .05)
def pad(ms, dur):  # slow water underneath
    t = np.arange(int(dur * SR)) / SR; s = sum(np.sin(2 * np.pi * hz(m) * (1 + d) * t + p) for m in ms for d, p in ((-.0016, 0), (.0017, 1.3), (0, 2.1))); env = np.minimum(1, t / .9) * np.minimum(1, (dur - t) / .9); return s * env * (1 + .18 * np.sin(2 * np.pi * .33 * t)) / len(ms)
def bubble(f, dur=.11): t = np.arange(int(dur * SR)) / SR; return np.sin(2 * np.pi * (f * t + f * 2.6 * t * t)) * np.sin(np.pi * t / dur) ** 2
def thump(): t = np.arange(int(.3 * SR)) / SR; return np.sin(2 * np.pi * (52 * t + 5 * (1 - np.exp(-t * 30)))) * np.exp(-t * 13)
B = .75; CH = [(48, 55, 64, 71), (45, 52, 60, 67), (53, 60, 64, 69), (43, 55, 62, 65)]                       # C maj7, A min7, F maj7, G7
TUNE = [[(0, 76), (.5, 79), (1.5, 83), (2, 79), (3, 74)], [(0, 72), (.5, 76), (1.5, 79), (2.5, 76), (3, 72)], [(0, 69), (.5, 72), (1, 76), (2, 81), (3, 79)], [(0, 77), (1, 74), (1.5, 71), (2.5, 74), (3.25, 79), (3.5, 83)]]
for rep in (0, 1):
    for b in range(4):
        t0 = rep * LOOP + b * 4 * B; add(pad(CH[b], 4 * B + .9), t0, 0, .085); add(mallet(CH[b][0] - 0, 2.2), t0, -.1, .34); add(mallet(CH[b][0] + 7, 1.6), t0 + 2 * B, .1, .20)
        for k in range(8): add(mallet(CH[b][1 + (k * 2) % 3] + (12 if k % 4 == 3 else 0), 1.0), t0 + k * B / 2 + (.018 if k % 2 else 0), -.45 + .12 * k, .085 + .02 * (k % 2 == 0))
        for x, m in TUNE[b]: add(mallet(m), t0 + x * B, .22, .27)
        for x in (0, 2, 2.5): add(thump(), t0 + x * B, 0, .30 if x != 2.5 else .16)
rng = np.random.default_rng(8); bs = [(rng.uniform(0, LOOP), rng.uniform(420, 1100), rng.uniform(-.8, .8), rng.uniform(.03, .09)) for _ in range(26)]
for rep in (0, 1):
    for t, f, p, g in bs: add(bubble(f), rep * LOOP + t, p, g)
def room(x):  # a short soft echo
    y = x.copy()
    for d, g in ((.187, .24), (.311, .17), (.433, .11), (.607, .07)): k = int(d * SR); y[k:] += g * x[:-k]
    return y
out = np.stack([room(L)[N:2 * N], room(R)[N:2 * N]], 1); out = np.tanh(out / np.abs(out).max() * 1.15); out *= .80 / np.abs(out).max()  # second pass only, so its tails wrap round and the loop has no seam
with wave.open('tune.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
print('seam jump', float(np.abs(out[0] - out[-1]).max()), 'biggest step inside', float(np.abs(np.diff(out, axis=0)).max()), 'rms', float(np.sqrt((out ** 2).mean())), 'secs', len(out) / SR)
