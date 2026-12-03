"""Music + sound effects for the LMS. brag video, written as one piece.

120 BPM (beat = 0.5 s), D major, I–V–vi–IV. Every part sits on one grid counted
from the first frame. Effects are pitched to the chord underneath them and share
the music's reverb. Usage: python3 -I music.py out.wav
"""
import sys
import wave

import numpy as np

SR = 48000
DUR = 22.0
N = int(SR * DUR)
BEAT = 0.5
BAR = 2.0
S16 = 0.125
rng = np.random.default_rng(7)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


# ---- song map -------------------------------------------------------------
TRIADS = {  # close voicings around D4
    "D": [62, 66, 69],
    "A": [61, 64, 69],
    "Bm": [62, 66, 71],
    "G": [62, 67, 71],
}
ROOTS = {"D": 38, "A": 33, "Bm": 35, "G": 31}  # bass, octave 1–2
# (start, end, chord)
CHORDS = [
    (0, 2, "D"), (2, 4, "A"), (4, 6, "Bm"), (6, 8, "G"),
    (8, 10, "D"), (10, 12, "A"), (12, 14, "Bm"), (14, 16, "G"),
    (16, 17, "G"), (17, 18, "A"), (18, 20, "D"), (20, 22, "D"),
]
CUTS = [2.5, 6.5, 11.5, 14.5, 18.0]


def chord_at(t):
    for a, b, c in CHORDS:
        if a <= t < b:
            return c
    return "D"


# ---- buses ----------------------------------------------------------------
dry = np.zeros((N, 2))
send = np.zeros((N, 2))  # into the shared reverb
duck_bus = {"bass": np.zeros(N), "pad": np.zeros((N, 2)), "pluck": np.zeros((N, 2))}


def place(buf, sig, t0, gain=1.0, pan=0.0):
    """Add a mono signal at t0 seconds, constant-power pan (-1 left … 1 right)."""
    i = int(round(t0 * SR))
    if i >= N:
        return
    sig = sig[: N - i] * gain
    if buf.ndim == 1:
        buf[i : i + len(sig)] += sig
        return
    ang = (pan + 1) * np.pi / 4
    buf[i : i + len(sig), 0] += sig * np.cos(ang)
    buf[i : i + len(sig), 1] += sig * np.sin(ang)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def attack(t, a=0.003):
    return np.clip(t / a, 0, 1)


# ---- instruments ------------------------------------------------------------
def kick():
    t = tt(0.4)
    f = 46 + 110 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / 0.13)
    click = rng.standard_normal(len(t)) * np.exp(-t / 0.002) * 0.25
    return np.tanh(1.6 * (body + click)) * attack(t, 0.001)


def lowpass(x, cutoff):
    """One-pole low-pass; cutoff may be an array (time-varying)."""
    a = np.exp(-2 * np.pi * np.broadcast_to(cutoff, x.shape) / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def highpass(x, cutoff):
    return x - lowpass(x, cutoff)


def clap():
    t = tt(0.35)
    n = rng.standard_normal(len(t))
    n = highpass(lowpass(n, 3200), 900)
    env = np.zeros(len(t))
    for d in (0.0, 0.009, 0.018):
        k = t >= d
        env[k] += np.exp(-(t[k] - d) / (0.012 if d < 0.018 else 0.12))
    return n * env * attack(t, 0.0005)


def hat(decay=0.03):
    t = tt(0.12)
    n = highpass(rng.standard_normal(len(t)), 7000)
    return n * np.exp(-t / decay)


def pluck(m, dur=0.5, bright=1.0, tau=0.22):
    t = tt(dur)
    f = hz(m)
    out = np.zeros(len(t))
    for k in range(1, 24):
        if f * k > 15000:
            break
        out += np.sin(2 * np.pi * f * k * t) / k * np.exp(-t * k * 9 / bright)
    return out * np.exp(-t / tau) * attack(t, 0.002)


def bell(m, dur=1.6, tau=0.7):
    t = tt(dur)
    f = hz(m)
    out = np.zeros(len(t))
    for ratio, amp, d in ((1, 1.0, tau), (2, 0.35, tau * 0.5), (3.01, 0.14, tau * 0.28), (4.2, 0.05, tau * 0.15)):
        out += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / d)
    return out * attack(t, 0.002)


def blip(m):
    t = tt(0.12)
    f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)) * np.exp(-t / 0.03) * attack(t, 0.001)


def bass_note(m, dur):
    t = tt(dur + 0.03)
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.32 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    env = attack(t, 0.004) * np.clip((dur + 0.03 - t) / 0.03, 0, 1)
    return np.tanh(1.3 * s) * env


def pad_chord(notes, dur):
    t = tt(dur + 0.4)
    out = np.zeros(len(t))
    for m in notes:
        for cents in (-7, 0, 7):
            f = hz(m) * 2 ** (cents / 1200)
            ph = rng.uniform(0, 2 * np.pi)
            for k in range(1, 9):
                out += np.sin(2 * np.pi * f * k * t + ph * k) / k**1.8
    env = np.clip(t / 0.25, 0, 1) * np.clip((dur + 0.4 - t) / 0.4, 0, 1)
    return out * env / (len(notes) * 3)


def whoosh(peak_t, rise=0.45):
    t = tt(rise + 0.15)
    n = rng.standard_normal(len(t))
    prog = np.clip(t / rise, 0, 1)
    swept = lowpass(n, 250 + 5500 * prog**2)
    env = np.where(t < rise, prog**2.5, np.exp(-(t - rise) / 0.06))
    return highpass(swept, 150) * env, peak_t - rise


def crash():
    t = tt(1.6)
    n = highpass(rng.standard_normal(len(t)), 5000)
    return n * np.exp(-t / 0.5) * attack(t, 0.001)


# ---- arrangement ------------------------------------------------------------
kicks = [b * BEAT for b in range(40)] + [20.0]  # every beat through bar 10, then one last
for tk in kicks:
    place(dry, kick(), tk, 0.42)

for b in range(4, 40):  # claps on 2 and 4 from bar 2
    if b % 4 in (1, 3):
        place(dry, clap(), b * BEAT, 0.3, 0.05)
        place(send, clap(), b * BEAT, 0.12)

for i in range(int(20.0 / S16)):  # hats
    t0 = i * S16
    if i % 4 == 2:  # offbeat 8ths, from the top
        place(dry, hat(0.035), t0, 0.17, 0.35)
    elif t0 >= 2.0 and i % 2 == 1:  # 16th ghosts from bar 2
        place(dry, hat(0.018), t0, 0.065, -0.3)

# bass: 8ths on the chord root, bars 2–10, then one long note
for i in range(int(2.0 / 0.25), int(20.0 / 0.25)):
    t0 = i * 0.25
    root = ROOTS[chord_at(t0)]
    m = root + (12 if i % 4 == 3 else 0)  # a small octave pop on the last 8th of each beat pair
    place(duck_bus["bass"], bass_note(m, 0.21), t0, 0.16)
place(duck_bus["bass"], bass_note(38, 1.9) * np.exp(-tt(1.93) / 0.9), 20.0, 0.16)

# pad: every chord, whole length
for a, b, c in CHORDS:
    place(duck_bus["pad"], pad_chord(TRIADS[c], b - a), a, 0.55, 0.0)

# chord plucks: syncopated stabs, bars 2–10
STAB = [0, 3, 6, 10, 12]
for bar in range(1, 10):
    for s in STAB:
        t0 = bar * BAR + s * S16
        for j, m in enumerate(TRIADS[chord_at(t0)]):
            sig = pluck(m + 12, 0.45, 0.7, 0.16)
            place(duck_bus["pluck"], sig, t0, 0.11, (-0.4, 0.0, 0.4)[j])
            place(send, sig, t0, 0.04)

# ---- effects, in key ----------------------------------------------------------
# hook: each word of "say it out loud." is a note of a D arpeggio; the outro brings it back
for t0, m in zip((0.0, 0.25, 0.5, 0.75), (74, 78, 81, 86)):
    sig = pluck(m, 0.9, 1.6, 0.3)
    place(dry, sig, t0, 0.36, (m - 80) / 12)
    place(send, sig, t0, 0.12)
for t0, m in zip((18.25, 18.5, 18.75, 19.25), (74, 78, 81, 86)):
    sig = pluck(m, 0.9, 1.6, 0.3)
    place(dry, sig, t0, 0.3, (m - 80) / 12)
    place(send, sig, t0, 0.12)

for c in CUTS:  # soft whooshes into each cut, well under the music
    sig, start = whoosh(c)
    place(dry, sig, start, 0.05, -0.2)
    place(dry, whoosh(c)[0], start, 0.05, 0.2)
    place(send, sig, start, 0.03)

for t0, m in ((6.75, 81), (6.875, 86)):  # the follow-up arrives: A5 → D6
    sig = bell(m, 1.2, 0.5)
    place(dry, sig, t0, 0.2, 0.1)
    place(send, sig, t0, 0.09)

for i, m in enumerate((74, 76, 78, 79, 81, 83, 85, 86)):  # the ring fills: D major run on 16ths
    sig = blip(m + 12)
    place(dry, sig, 12.0 + i * S16, 0.08 + 0.02 * i / 7, -0.3 + 0.6 * i / 7)
    place(send, sig, 12.0 + i * S16, 0.03)
for m in (83, 86, 90):  # the score lands: Bm (B5 D6 F#6) over the Bm bar
    sig = bell(m, 1.8, 0.8)
    place(dry, sig, 13.0, 0.13)
    place(send, sig, 13.0, 0.07)

for t0, m in zip((15.25, 15.5, 15.75, 16.0), (79, 83, 86, 91)):  # key points: G chord tones
    sig = pluck(m, 0.6, 1.3, 0.18)
    place(dry, sig, t0, 0.18, (m - 85) / 14)
    place(send, sig, t0, 0.07)

place(dry, crash(), 18.0, 0.055, -0.15)  # outro hit
place(dry, crash(), 18.0, 0.055, 0.15)
place(send, crash(), 18.0, 0.04)

# ---- sidechain: bass, pad and plucks breathe with the kick ------------------------
t_all = np.arange(N) / SR
duck = np.ones(N)
for tk in kicks:
    k = t_all >= tk
    duck[k] = np.minimum(duck[k], 1 - 0.65 * np.exp(-(t_all[k] - tk) / 0.11))
place(dry, duck_bus["bass"] * duck, 0.0, 1.0)
dry += duck_bus["pad"] * (0.6 + 0.4 * duck)[:, None]
dry += duck_bus["pluck"] * (0.7 + 0.3 * duck)[:, None]
send += duck_bus["pad"] * 0.25

# ---- one shared room ------------------------------------------------------------
ir_t = np.arange(int(1.6 * SR)) / SR
ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t / 0.38)[:, None]
ir[: int(0.012 * SR)] = 0  # predelay
ir[:, 0] = lowpass(ir[:, 0], 6000)
ir[:, 1] = lowpass(ir[:, 1], 6000)
ir /= np.sqrt((ir**2).sum(axis=0))
L = 1 << int(np.ceil(np.log2(N + len(ir_t))))
wet = np.stack([np.fft.irfft(np.fft.rfft(send[:, c], L) * np.fft.rfft(ir[:, c], L), L)[:N] for c in range(2)], axis=1)

mix = dry + wet * 1.1
# gentle end: everything fades to silence over the last 0.6 s
fade = np.clip((DUR - t_all) / 0.6, 0, 1)
mix *= fade[:, None]
mix = np.tanh(mix * 0.9) / 0.9  # soft bus saturation; loudness is set later by loudnorm
mix /= np.max(np.abs(mix)) / 0.89

out = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(out.tobytes())
print("wrote", sys.argv[1], f"{N / SR:.2f}s")
