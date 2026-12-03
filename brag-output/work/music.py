"""Soundtrack for the Preppy launch video: music, sound effects and narration, mixed and
mastered in one pass. Everything hangs on timeline.json (written by voice.py).

120 BPM (beat = 0.5 s), D major, one grid counted from the first frame.
  problem act      Bm–G–D–A, a dark pad, a soft sub pulse on the beats, muted plucks; no drums
  reveal           a riser into the bar-line cut, then the full groove (D–A–Bm–G)
  call to action   a clap fill into it, the hook arpeggio on each line, a final D hit, fade
Effects are pitched to the chord under them and share the music's reverb. The narration
(vo_track.wav) is high-passed, lightly compressed and given a little of the same room; the
music ducks 10 dB under every phrase (effects 6 dB, so they still read). The master is a
peak limiter plus gain, measured with ffmpeg's EBU R128 meter until it reads -14 LUFS.

Usage: python3 -I music.py <work dir> <out.wav>
"""
import json
import pathlib
import subprocess
import sys

import numpy as np

work = pathlib.Path(sys.argv[1]).resolve()
OUT = pathlib.Path(sys.argv[2]).resolve()
TL = json.loads((work / "timeline.json").read_text())
SC = {s["id"]: s for s in TL["scenes"]}
EV = TL["ev"]
PHRASES = [p for s in TL["scenes"] for p in s["phrases"]]

SR = 48000
DUR = TL["end"]
N = int(round(SR * DUR))
BEAT = 60 / TL["bpm"]
BAR, E8, S16 = 4 * BEAT, BEAT / 2, BEAT / 4
REVEAL = SC["s3"]["cut"]
CTA = SC["s11"]["cut"]
LAST = np.floor((DUR - 1.0) / BAR) * BAR  # the last bar line with room to ring out
assert abs(REVEAL / BAR - round(REVEAL / BAR)) < 1e-9, "the reveal must sit on a bar line"
rng = np.random.default_rng(7)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def beats(a, b, step):
    """Grid times in [a, b)."""
    return [k * step for k in range(int(round(a / step)), int(round(b / step)))]


# ---- song map ---------------------------------------------------------------------
TRIADS = {"D": [62, 66, 69], "A": [61, 64, 69], "Bm": [62, 66, 71], "G": [62, 67, 71]}
ROOTS = {"D": 38, "A": 33, "Bm": 35, "G": 31}
CHORDS = []  # (start, end, chord)
nbars = int(round(REVEAL / BAR))
for b in range(nbars - 1):
    CHORDS.append((b * BAR, (b + 1) * BAR, ["Bm", "G", "D", "A"][b % 4]))
CHORDS += [((nbars - 1) * BAR, REVEAL - 2 * BEAT, "G"), (REVEAL - 2 * BEAT, REVEAL, "A")]
t0, i = REVEAL, 0
while t0 < CTA - 1e-9:
    t1 = min(t0 + BAR, CTA)
    CHORDS.append((t0, t1, "A" if t1 - t0 < BAR else ["D", "A", "Bm", "G"][i % 4]))  # a short bar: dominant pickup
    t0, i = t1, i + 1
CHORDS.append((CTA, DUR + 1, "D"))


def chord_at(t):
    for a, b, c in CHORDS:
        if a <= t + 1e-9 < b:
            return c
    return "D"


def tones(t, n, lo):
    """The n chord tones of the chord at t, from MIDI note lo upwards."""
    pcs = {m % 12 for m in TRIADS[chord_at(t)]}
    out, m = [], lo
    while len(out) < n:
        if m % 12 in pcs:
            out.append(m)
        m += 1
    return out


# ---- buses ------------------------------------------------------------------------
dry = np.zeros((N, 2))  # drums and the parts that don't follow the kick
send = np.zeros((N, 2))  # into the shared room
bass_bus = np.zeros(N)
pad_bus = np.zeros((N, 2))
pluck_bus = np.zeros((N, 2))
fx_dry = np.zeros((N, 2))  # effects duck less than the music under the narration
fx_send = np.zeros((N, 2))


def place(buf, sig, t0, gain=1.0, pan=0.0):
    """Add a mono signal at t0 seconds, constant-power pan (-1 left … 1 right)."""
    i = int(round(t0 * SR))
    if i >= N or i < 0:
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


def lowpass(x, cutoff):
    """One-pole low-pass; cutoff may be an array (time-varying). Short signals only."""
    a = np.exp(-2 * np.pi * np.broadcast_to(cutoff, x.shape) / SR)
    y = np.empty_like(x)
    acc = 0.0
    for k in range(len(x)):
        acc = (1 - a[k]) * x[k] + a[k] * acc
        y[k] = acc
    return y


def highpass(x, cutoff):
    return x - lowpass(x, cutoff)


def fft_highpass(x, fc, order=2):
    """Zero-phase Butterworth-shaped high-pass for long signals."""
    L = 1 << int(np.ceil(np.log2(len(x))))
    f = np.fft.rfftfreq(L, 1 / SR)
    h = 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * order))
    return np.fft.irfft(np.fft.rfft(x, L) * h, L)[: len(x)]


# ---- instruments (v1's, plus a sub pulse and a tick) ----------------------------------
def kick():
    t = tt(0.4)
    f = 46 + 110 * np.exp(-t / 0.035)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.13)
    click = rng.standard_normal(len(t)) * np.exp(-t / 0.002) * 0.25
    return np.tanh(1.6 * (body + click)) * attack(t, 0.001)


def clap():
    t = tt(0.35)
    n = highpass(lowpass(rng.standard_normal(len(t)), 3200), 900)
    env = np.zeros(len(t))
    for d in (0.0, 0.009, 0.018):
        k = t >= d
        env[k] += np.exp(-(t[k] - d) / (0.012 if d < 0.018 else 0.12))
    return n * env * attack(t, 0.0005)


def hat(decay=0.03):
    t = tt(0.12)
    return highpass(rng.standard_normal(len(t)), 7000) * np.exp(-t / decay)


def tick():
    t = tt(0.03)
    return highpass(rng.standard_normal(len(t)), 4000) * np.exp(-t / 0.004)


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
    return np.tanh(1.3 * s) * attack(t, 0.004) * np.clip((dur + 0.03 - t) / 0.03, 0, 1)


def sub_pulse(m):
    t = tt(0.45)
    s = np.sin(2 * np.pi * hz(m) * t) + 0.2 * np.sin(4 * np.pi * hz(m) * t)
    return s * np.exp(-t / 0.15) * attack(t, 0.008)


def pad_chord(notes, dur, slope=1.8):
    """Detuned saw-ish pad; a steeper harmonic slope is darker."""
    t = tt(dur + 0.4)
    out = np.zeros(len(t))
    for m in notes:
        for cents in (-7, 0, 7):
            f = hz(m) * 2 ** (cents / 1200)
            ph = rng.uniform(0, 2 * np.pi)
            for k in range(1, 9):
                out += np.sin(2 * np.pi * f * k * t + ph * k) / k**slope
    env = np.clip(t / 0.25, 0, 1) * np.clip((dur + 0.4 - t) / 0.4, 0, 1)
    return out * env / (len(notes) * 3)


def whoosh(rise=0.45):
    """Filtered noise that rises for `rise` seconds, then drops away; place it at peak - rise."""
    t = tt(rise + 0.15)
    prog = np.clip(t / rise, 0, 1)
    swept = lowpass(rng.standard_normal(len(t)), 250 + 5500 * prog**2)
    env = np.where(t < rise, prog**2.5, np.exp(-(t - rise) / 0.06))
    return highpass(swept, 150) * env


def crash():
    t = tt(1.6)
    return highpass(rng.standard_normal(len(t)), 5000) * np.exp(-t / 0.5) * attack(t, 0.001)


# ---- problem act: no drums ----------------------------------------------------------------
QUIET = REVEAL - BEAT  # the last beat before the drop is only the riser
for a, b, c in CHORDS:
    if a >= REVEAL:
        break
    place(pad_bus, pad_chord(TRIADS[c], b - a, 2.4), a, 0.5)
for t in beats(0, QUIET, BEAT):
    on13 = round(t / BEAT) % 2 == 0
    place(dry, sub_pulse(ROOTS[chord_at(t)] + 12), t, 0.3 if on13 else 0.17)
ARP_AT, ARP_IX = (0, 3, 6, 8, 11, 14), (0, 2, 1, 3, 2, 1)
for t in beats(0, QUIET, S16):
    k = round(t / S16) % 16
    if k in ARP_AT:
        j = ARP_AT.index(k)
        sig = pluck(tones(t, 4, 62)[ARP_IX[j]], 0.5, 0.45, 0.2)
        place(pluck_bus, sig, t, 0.07, 0.3 if j % 2 else -0.3)
        place(send, sig, t, 0.05)
place(dry, kick(), 0.0, 0.22)  # a soft first downbeat

# the riser: two seconds of rising air, and a swell of the A chord that stops dead on the cut
place(dry, whoosh(1.9), REVEAL - 1.9, 0.1, -0.3)
place(dry, whoosh(1.9), REVEAL - 1.9, 0.1, 0.3)
place(send, whoosh(1.9), REVEAL - 1.9, 0.05)
n_sw = int(round(2 * BEAT * SR))
swell = pad_chord(TRIADS["A"] + [76], 2 * BEAT, 1.4)[:n_sw] * np.linspace(0, 1, n_sw) ** 2
place(dry, swell, REVEAL - 2 * BEAT, 0.45)

# ---- the groove: reveal → the last bar line --------------------------------------------------
kicks = beats(REVEAL, LAST, BEAT) + [LAST]
for t in kicks:
    place(dry, kick(), t, 0.42)
FILL = [CTA - 3 * S16, CTA - 2 * S16, CTA - S16]  # 16th claps into the call to action
for t in beats(REVEAL, LAST, BEAT):
    if round(t / BEAT) % 4 in (1, 3):
        c = clap()
        place(dry, c, t, 0.3, 0.05)
        place(send, c, t, 0.12)
for i, t in enumerate(FILL):
    c = clap()
    place(dry, c, t, 0.18 + 0.04 * i, 0.05)
    place(send, c, t, 0.08)
for t in beats(REVEAL, LAST, S16):
    k = round(t / S16) % 4
    if k == 2:
        place(dry, hat(0.035), t, 0.17, 0.35)
    elif k % 2 == 1:
        place(dry, hat(0.018), t, 0.065, -0.3)
for t in beats(REVEAL, LAST, E8):
    pop = 12 if round(t / E8) % 4 == 3 else 0  # an octave pop on the last 8th of each beat pair
    place(bass_bus, bass_note(ROOTS[chord_at(t)] + pop, 0.21), t, 0.16)
place(bass_bus, bass_note(38, 1.9) * np.exp(-tt(1.93) / 0.9), LAST, 0.16)
for a, b, c in CHORDS:
    if a >= REVEAL:
        place(pad_bus, pad_chord(TRIADS[c], min(b, DUR) - a), a, 0.55)
STAB = [0, 3, 6, 10, 12]  # syncopated chord plucks, every bar
for bar in beats(REVEAL, LAST, BAR):
    for s in STAB:
        t = bar + s * S16
        for j, m in enumerate(TRIADS[chord_at(t)]):
            sig = pluck(m + 12, 0.45, 0.7, 0.16)
            place(pluck_bus, sig, t, 0.11, (-0.4, 0.0, 0.4)[j])
            place(send, sig, t, 0.04)

# ---- effects, in key, on the timeline's events --------------------------------------------
FX = []  # (time, label) for the report


def fx(sig, t, gain, pan=0.0, wet=0.45, label=None):
    place(fx_dry, sig, t, gain, pan)
    place(fx_send, sig, t, gain * wet)
    if label:
        FX.append((t, label))


for t in EV["s2Lines"]:  # each problem lands on a dull chord tone
    fx(pluck(tones(t, 1, 69)[0], 0.8, 0.5, 0.3), t, 0.45, 0.0, 0.6, "problem line")
for c in (crash(), crash()):  # the reveal
    fx(c, REVEAL, 0.06, rng.uniform(-0.25, 0.25), 0.5)
for m in tones(REVEAL, 3, 74):
    fx(bell(m, 2.0, 0.9), EV["s3Logo"], 0.08, (m - 78) / 10)
FX.append((REVEAL, "reveal"))
for t, m in zip(EV["s4Flips"], tones(EV["s4Flips"][0], 3, 83)):  # each card flips on a chord tone
    fx(pluck(m, 0.6, 1.3, 0.18), t, 0.35, (m - 86) / 8, label="card flip")
for t in EV["s5Domains"]:  # the domain list ticks over
    fx(tick(), t, 0.08, 0.2, 0.2)
fx(blip(tones(EV["s5Diff"], 1, 86)[0]), EV["s5Diff"], 0.3, label="difficulty tap")
fx(pluck(tones(EV["s5Press"], 1, 81)[0], 0.5, 1.2, 0.15), EV["s5Press"], 0.18, label="start press")
for t, m in zip((EV["s7FollowUp"], EV["s7FollowUp"] + S16), tones(EV["s7FollowUp"], 2, 81)):  # the follow-up arrives
    fx(bell(m, 1.2, 0.5), t, 0.14, 0.1, label="follow-up")
RUN = [74, 76, 78, 79, 81, 83, 85, 86]  # D major, an octave of it
for i, m in enumerate(RUN):  # the ring fills
    fx(blip(m + 12), EV["s8RingFrom"] + i * S16, 0.28 + 0.08 * i / 7, -0.3 + 0.6 * i / 7, 0.35)
for m in tones(EV["s8RingTo"], 3, 81):  # the score lands
    fx(bell(m, 1.8, 0.8), EV["s8RingTo"], 0.15)
FX += [(EV["s8RingFrom"], "ring fills"), (EV["s8RingTo"], "score lands")]
for t, m in zip(EV["s9Points"], tones(EV["s9Points"][0], 4, 74)):  # key points
    fx(pluck(m, 0.6, 1.3, 0.18), t, 0.3, (m - 80) / 12, label="key point")
for i, m in enumerate(RUN):  # the number moves
    fx(blip(m + 7), EV["s10From"] + i * S16, 0.28 + 0.08 * i / 7, -0.3 + 0.6 * i / 7, 0.35)
for m in tones(EV["s10To"], 3, 81):
    fx(bell(m, 1.6, 0.7), EV["s10To"], 0.08)
FX += [(EV["s10From"], "number moves"), (EV["s10To"], "new score")]
for c in (crash(), crash()):  # the call to action
    fx(c, CTA, 0.05, rng.uniform(-0.25, 0.25), 0.5, None)
FX.append((CTA, "call to action"))
for t, m in zip(EV["s11Lines"] + [EV["s11Pill"]], (74, 78, 81, 86)):  # the hook arpeggio, one note per line
    fx(pluck(m, 0.9, 1.6, 0.3), t, 0.45, (m - 80) / 12, 0.35, "cta line")
for c in (crash(), crash()):  # the last bar line: a D chord to ring out on
    fx(c, LAST, 0.035, rng.uniform(-0.25, 0.25), 0.5)
for m in (62, 66, 69, 74):
    fx(bell(m, 2.5, 1.1), LAST, 0.05)
FX.append((LAST, "final hit"))

# ---- bass, pad and plucks breathe with the kick ---------------------------------------------
t_all = np.arange(N) / SR
duck_k = np.ones(N)
for tk in kicks:
    i0, i1 = int(tk * SR), min(N, int((tk + 0.6) * SR))
    duck_k[i0:i1] = np.minimum(duck_k[i0:i1], 1 - 0.65 * np.exp(-(t_all[i0:i1] - tk) / 0.11))
music = dry + (bass_bus * duck_k)[:, None] * np.sqrt(0.5)
music += pad_bus * (0.6 + 0.4 * duck_k)[:, None]
music += pluck_bus * (0.7 + 0.3 * duck_k)[:, None]
send += pad_bus * 0.25

# ---- one shared room ----------------------------------------------------------------------
ir_t = np.arange(int(1.6 * SR)) / SR
ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t / 0.38)[:, None]
ir[: int(0.012 * SR)] = 0  # predelay
ir[:, 0] = lowpass(ir[:, 0], 6000)
ir[:, 1] = lowpass(ir[:, 1], 6000)
ir /= np.sqrt((ir**2).sum(axis=0))
L_FFT = 1 << int(np.ceil(np.log2(N + len(ir_t))))
IR_F = [np.fft.rfft(ir[:, c], L_FFT) for c in range(2)]


def room(x):
    """x: (N,) or (N, 2) → (N, 2) wet signal."""
    x2 = np.repeat(x[:, None], 2, axis=1) if x.ndim == 1 else x
    return np.stack([np.fft.irfft(np.fft.rfft(x2[:, c], L_FFT) * IR_F[c], L_FFT)[:N] for c in range(2)], axis=1)


music += room(send) * 1.1
fxs = fx_dry + room(fx_send) * 1.1


# ---- narration ----------------------------------------------------------------------------
def read_mono(path):
    raw = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
        check=True, capture_output=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def block_env(x, ms=1.0):
    """Peak per block, the block count, the block size."""
    H = int(SR * ms / 1000)
    nb = -(-len(x) // H)
    return np.pad(x, (0, nb * H - len(x))).reshape(nb, H).max(axis=1), nb, H


def compress(x, thr_db=-16.0, ratio=2.5, att=0.004, rel=0.08):
    """Light feed-forward peak compressor, 1 ms control rate."""
    pk, nb, H = block_env(np.abs(x))
    lvl = 20 * np.log10(np.maximum(pk, 1e-9))
    target = np.minimum(0.0, (thr_db - lvl) * (1 - 1 / ratio))  # dB of gain, ≤ 0
    a_att, a_rel = np.exp(-1 / (att * 1000)), np.exp(-1 / (rel * 1000))
    g, e = np.empty(nb), 0.0
    for i, v in enumerate(target):
        e = v + (e - v) * (a_att if v < e else a_rel)
        g[i] = e
    gain = np.interp(np.arange(len(x)), np.arange(nb) * H + H / 2, 10 ** (g / 20))
    return x * gain


vo = read_mono(work / "vo_track.wav")
vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
vo = compress(fft_highpass(vo, 80.0))
vo_st = np.repeat(vo[:, None], 2, axis=1)  # centred, same level in both ears
vo_st += room(vo) * 0.07

# ---- the music ducks under every phrase ----------------------------------------------------
CTRL = 1000  # Hz
act = np.zeros(int(DUR * CTRL) + 2)
spans = []
for p in PHRASES:  # gaps under half a second inside a run of phrases stay ducked
    a, b = p["start"] - 0.1, p["end"]
    if spans and a - spans[-1][1] < 0.5:
        spans[-1][1] = b
    else:
        spans.append([a, b])
for a, b in spans:
    act[int(a * CTRL) : int(b * CTRL)] = 1
a_att, a_rel = np.exp(-1 / (0.05 * CTRL)), np.exp(-1 / (0.3 * CTRL))
env, e = np.empty(len(act)), 0.0
for i, v in enumerate(act):
    e = v + (e - v) * (a_att if v > e else a_rel)
    env[i] = e
env = np.interp(t_all, np.arange(len(act)) / CTRL, env)
music *= (10 ** (-10 * env / 20))[:, None]
fxs *= (10 ** (-6 * env / 20))[:, None]


# ---- levels: the music sits 3 dB under the voice when the voice is out ----------------------
def rms_db(x):
    return 10 * np.log10(np.mean(x**2) + 1e-20)


def win(x, a, b):
    return x[int(a * SR) : int(b * SR)]


vo_db = rms_db(np.concatenate([win(vo_st, p["start"], p["end"]) for p in PHRASES]))
groove_open = music[(env < 0.05) & (t_all >= REVEAL) & (t_all < LAST)]  # groove, voice out, not ducked
g_music = 10 ** ((vo_db - 3.0 - rms_db(groove_open)) / 20)
music *= g_music
fxs *= g_music
bed = music + fxs
mix = bed + vo_st
fade = np.clip((DUR - t_all) / 0.6, 0, 1)[:, None]  # last 0.6 s fades to silence
mix *= fade


# ---- master: peak limiter + gain to -14 LUFS --------------------------------------------------
def limit(x, ceil_db=-2.0, rel=0.06):
    """Look-ahead peak limiter (1 ms blocks, 2 ms ahead, instant attack, smooth release)."""
    need = np.minimum(1.0, 10 ** (ceil_db / 20) / np.maximum(np.max(np.abs(x), axis=1), 1e-9))
    blk, nb, H = block_env(-need)
    blk = -blk  # per-block minimum gain
    padded = np.r_[1.0, blk, 1.0, 1.0]
    g = np.minimum.reduce([padded[k : k + nb] for k in range(4)])  # blocks i-1 … i+2
    a = np.exp(-1 / (rel * 1000))
    out, e = np.empty(nb), 1.0
    for i, v in enumerate(g):
        e = v if v < e else v + (e - v) * a
        out[i] = e
    gain = np.interp(np.arange(len(x)), np.arange(nb) * H, out)
    limit.gain_db = 20 * np.log10(out)
    return np.clip(x * gain[:, None], -(10 ** (ceil_db / 20)), 10 ** (ceil_db / 20))


def measure(x):
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
         "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
        input=x.astype(np.float32).tobytes(), capture_output=True, check=True,
    )
    err = r.stderr.decode()
    j = json.loads(err[err.rindex("{") : err.rindex("}") + 1])
    return float(j["input_i"]), float(j["input_tp"]), float(j["input_lra"])


gain_db = 0.0
for it in range(5):
    master = limit(mix * 10 ** (gain_db / 20))
    lufs, tp, lra = measure(master)
    print(f"master pass {it + 1}: gain {gain_db:+.2f} dB → {lufs:.2f} LUFS, true peak {tp:.2f} dBTP, LRA {lra:.1f}")
    if abs(lufs + 14) < 0.15:
        break
    gain_db += -14 - lufs

subprocess.run(
    ["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s24le", str(OUT)],
    input=master.astype(np.float32).tobytes(), check=True,
)

# ---- report (I can't listen, so measure) ------------------------------------------------------
G = 10 ** (gain_db / 20)
vo_m, bed_m = vo_st * fade * G, bed * fade * G
print(f"\nwrote {OUT} {N / SR:.2f}s")
print("\nmusic under the voice, per phrase (RMS, dB):")
margins = []
for p in PHRASES:
    v, m = rms_db(win(vo_m, p["start"], p["end"])), rms_db(win(bed_m, p["start"], p["end"]))
    margins.append(v - m)
    print(f"  {p['start']:6.2f}  voice {v:6.1f}  music {m:6.1f}  margin {v - m:5.1f}  {p['text'][:44]}")
print(f"  smallest margin {min(margins):.1f} dB (want ≥ 10)")

print("\nspectral balance, dB per band relative to the loudest band:")
BANDS = [(20, 120, "lows"), (120, 500, "low-mids"), (500, 2000, "mids"), (2000, 6000, "highs"), (6000, 16000, "air")]


def balance(x):
    s = np.abs(np.fft.rfft(x.mean(axis=1) if x.ndim == 2 else x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / SR)
    e = np.array([s[(f >= a) & (f < b)].sum() for a, b, _ in BANDS])
    return 10 * np.log10(e / e.max())


v1 = read_mono(work / "music.wav") if (work / "music.wav").exists() else None
rows = [("v1 music", v1), ("v2 music (groove)", win(bed_m, REVEAL, LAST)), ("v2 full mix", master)]
print("  " + " " * 18 + "".join(f"{n:>10}" for _, _, n in BANDS))
for name, x in rows:
    if x is not None:
        print(f"  {name:<18}" + "".join(f"{v:10.1f}" for v in balance(x)))

print("\neffects: what each adds to the mix over 300 ms, and its peak against the voice's peak there:")
fx_m, rest_m = fxs * fade * G, (music + vo_st) * fade * G
for t, label in sorted(FX):
    a, b = rms_db(win(rest_m + fx_m, t, t + 0.3)), rms_db(win(rest_m, t, t + 0.3))
    pf, pv = np.max(np.abs(win(fx_m, t, t + 0.3))), np.max(np.abs(win(vo_m, t, t + 0.3)))
    vs = f"{20 * np.log10(pf / pv):+5.1f} dB vs voice" if pv > 1e-4 else "  (no voice)"
    print(f"  {t:6.2f}  {label:<16} adds {a - b:4.1f} dB   peak {vs}")
gr = -limit.gain_db
print(f"\nlimiter: max {gr.max():.1f} dB, >1 dB for {np.mean(gr > 1) * 100:.1f}% of the time, >3 dB for {np.mean(gr > 3) * 100:.2f}%")
print(f"music gain {20 * np.log10(g_music):+.1f} dB · master gain {gain_db:+.1f} dB")
