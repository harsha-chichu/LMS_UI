"""Soundtrack for the Preppy launch video ("the follow-up"): music, sound effects, narration
and dialogue, mixed and mastered in one pass. Everything hangs on timeline.json (voice.py).

120 BPM (beat = 0.5 s), D major, one grid counted from the first frame. The music follows
the story:
  night     a dark pad, a clock ticking on the beat, a muted pluck arpeggio
  interview the pad and a soft pulse; the arpeggio stops when the follow-up is asked
  freeze    the music drops out: a slow heartbeat and room tone, nothing else
  after     a lone pad, message pops
  turn      a riser and a swell of the A chord into the bar-line drop
  Preppy    the full groove (kick, clap, hats, bass, chord stabs)
  rerun     stripped back (hats, bass, a dark pad) under the dialogue; it lands on D as
            your answer finishes and the full groove comes back on "that's exactly it"
  CTA       the hook arpeggio on each line, a final D hit, fade
Effects are pitched to the chord under them and share the music's reverb. The narrator is
close and full-range; the interview dialogue gets a light video-call EQ. The music ducks
10 dB under every line (effects 6 dB). The master is a peak limiter plus gain, measured
with ffmpeg's EBU R128 meter until it reads -14 LUFS.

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
DROP = SC["reveal"]["cut"]  # a bar line
CALL1, CALL2, CTA = SC["call1"]["cut"], SC["call2"]["cut"], SC["cta"]["cut"]
FREEZE0, FREEZE1 = EV["freezeFrom"], EV["freezeTo"]
FOLLOWUP_ASKED = next(p["start"] for p in SC["call1"]["phrases"] if p["who"] == "interviewer")
LIFT = np.ceil(EV["exactlyIt"] / BEAT) * BEAT  # the beat on "exactly": the groove comes back
LAST = np.floor((DUR - 1.0) / BAR) * BAR  # the last bar line with room to ring out
assert abs(DROP / BAR - round(DROP / BAR)) < 1e-9, "the drop must sit on a bar line"
rng = np.random.default_rng(7)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def beats(a, b, step):
    """Grid times in [a, b)."""
    return [k * step for k in range(int(np.ceil(a / step - 1e-9)), int(np.ceil(b / step - 1e-9)))]


# ---- song map -----------------------------------------------------------------------------
TRIADS = {"D": [62, 66, 69], "A": [61, 64, 69], "Bm": [62, 66, 71], "G": [62, 67, 71]}
ROOTS = {"D": 38, "A": 33, "Bm": 35, "G": 31}
CHORDS = []  # (start, end, chord)


def bars(t0, t1, cycle):
    """Fill [t0, t1) with a chord per bar from cycle; a short last bar becomes an A pickup."""
    t, i = t0, 0
    while t < t1 - 1e-9:
        e = min(t + BAR, t1)
        CHORDS.append((t, e, "A" if e - t < BAR and e == t1 and cycle[-1] != "A" else cycle[i % len(cycle)]))
        t, i = e, i + 1


# before the drop: Bm G D A until the freeze, Bm held through it, then G D … G A into the drop
AFTER_BAR = np.ceil(FREEZE1 / BAR) * BAR
for b in range(int(round(AFTER_BAR / BAR))):
    t = b * BAR
    CHORDS.append((t, t + BAR, "Bm" if t + BAR > FREEZE0 else ["Bm", "G", "D", "A"][b % 4]))
n_post = int(round((DROP - AFTER_BAR) / BAR))
for b, c in enumerate((["G", "D"] * n_post)[: n_post - 2] + ["G", "A"]):
    CHORDS.append((AFTER_BAR + b * BAR, AFTER_BAR + (b + 1) * BAR, c))
# Preppy: D A Bm G from the drop to the second call
bars(DROP, CALL2, ["D", "A", "Bm", "G"])
# the rerun: tense, then home to D on the bar where your answer lands
RESOLVE = np.floor(EV["exactlyIt"] / BAR) * BAR
bars(CALL2, RESOLVE - BAR, ["Bm", "G", "D", "A"])
CHORDS += [(RESOLVE - BAR, RESOLVE - BAR / 2, "G"), (RESOLVE - BAR / 2, RESOLVE, "A")]
bars(RESOLVE, CTA, ["D", "G"])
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


# ---- buses ----------------------------------------------------------------------------------
dry = np.zeros((N, 2))
send = np.zeros((N, 2))
bass_bus = np.zeros(N)
pad_bus = np.zeros((N, 2))
pluck_bus = np.zeros((N, 2))
fx_dry = np.zeros((N, 2))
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


def fft_filter(x, hp=None, lp=None, order=2):
    """Zero-phase Butterworth-shaped high-/low-pass for long signals."""
    L = 1 << int(np.ceil(np.log2(len(x))))
    f = np.maximum(np.fft.rfftfreq(L, 1 / SR), 1e-3)
    h = np.ones_like(f)
    if hp:
        h /= np.sqrt(1 + (hp / f) ** (2 * order))
    if lp:
        h /= np.sqrt(1 + (f / lp) ** (2 * order))
    return np.fft.irfft(np.fft.rfft(x, L) * h, L)[: len(x)]


# ---- instruments -------------------------------------------------------------------------------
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


def clock_tick(high):
    """A dry little clock: a filtered click with a faint wooden ring."""
    t = tt(0.06)
    n = highpass(rng.standard_normal(len(t)), 2500) * np.exp(-t / 0.003)
    ring = np.sin(2 * np.pi * (2400 if high else 1900) * t) * np.exp(-t / 0.012) * 0.5
    return (n + ring) * attack(t, 0.0003)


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


def pop(m):
    """A message bubble: a short sine that bends up into the note."""
    t = tt(0.16)
    f = hz(m) * (0.7 + 0.3 * (1 - np.exp(-t / 0.012)))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.04) * attack(t, 0.001)


def bass_note(m, dur):
    t = tt(dur + 0.03)
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.32 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    return np.tanh(1.3 * s) * attack(t, 0.004) * np.clip((dur + 0.03 - t) / 0.03, 0, 1)


def sub_pulse(m, decay=0.15):
    t = tt(0.45)
    s = np.sin(2 * np.pi * hz(m) * t) + 0.2 * np.sin(4 * np.pi * hz(m) * t)
    return s * np.exp(-t / decay) * attack(t, 0.008)


def heartbeat():
    """Lub-dub: two low thumps an eighth apart."""
    t = tt(0.4)
    f = 52 + 30 * np.exp(-t / 0.03)
    thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09) * attack(t, 0.004)
    out = np.zeros(int(0.7 * SR))
    out[: len(thump)] += thump
    out[int(E8 * SR) : int(E8 * SR) + len(thump)] += 0.7 * thump
    return out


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


# ---- arrangement ----------------------------------------------------------------------------
GROOVE = [(DROP, CALL2), (LIFT, LAST)]  # full drums; between them (the rerun) only hats and bass


def in_spans(t, spans):
    return any(a <= t < b for a, b in spans)


# pad: dark before the drop and in the rerun, open in the groove; gone during the freeze
for a, b, c in CHORDS:
    a2, b2 = a, min(b, DUR)
    if b2 <= a2 or FREEZE0 <= a < AFTER_BAR:  # nothing new starts in the freeze
        continue
    dark = a < DROP or (CALL2 <= a < RESOLVE)
    place(pad_bus, pad_chord(TRIADS[c], b2 - a2, 2.4 if dark else 1.8), a2, 0.5 if dark else 0.55)
t_all = np.arange(N) / SR
# the room empties over 0.6 s when you freeze, and the pad only returns with the next chord
pad_auto = np.clip(1 - (t_all - FREEZE0) / 0.6, 0, 1) + np.clip((t_all - AFTER_BAR) / 0.25, 0, 1)
pad_auto = np.minimum(pad_auto, 1.0)

# the clock: night only, tick-tock on the beats
for t in beats(0, CALL1, BEAT):
    place(dry, clock_tick(round(t / BEAT) % 2 == 0), t, 0.05, 0.35)
    place(send, clock_tick(True), t, 0.015)

# a muted pluck arpeggio: the night, the interview until the follow-up is asked, and (sparser) after
ARP_AT, ARP_IX = (0, 3, 6, 8, 11, 14), (0, 2, 1, 3, 2, 1)
AFTER0, TURN0 = SC["after"]["cut"], SC["turn"]["cut"]
for t in beats(0, DROP - BEAT, S16):
    k16 = round(t / S16) % 16
    if k16 not in ARP_AT:
        continue
    if FOLLOWUP_ASKED <= t < AFTER0:
        continue
    if AFTER0 <= t < TURN0 and k16 not in (0, 8):
        continue
    j = ARP_AT.index(k16)
    sig = pluck(tones(t, 4, 62)[ARP_IX[j]], 0.5, 0.45, 0.2)
    place(pluck_bus, sig, t, 0.07, 0.3 if j % 2 else -0.3)
    place(send, sig, t, 0.05)

# a soft pulse under the interview, until the freeze
for t in beats(CALL1, FREEZE0, BEAT):
    on13 = round(t / BEAT) % 2 == 0
    place(dry, sub_pulse(ROOTS[chord_at(t)] + 12), t, 0.24 if on13 else 0.13)

# the freeze: a slow heartbeat and the hum of an empty room
for t in beats(FREEZE0 + 0.2, FREEZE1, 2 * BEAT):
    place(dry, heartbeat(), t, 0.13)
room_t = tt(FREEZE1 - FREEZE0)
room = fft_filter(rng.standard_normal(len(room_t)), hp=60, lp=900)
room *= np.clip(room_t / 0.4, 0, 1) * np.clip((len(room_t) / SR - room_t) / 0.3, 0, 1)
place(dry, room / np.sqrt(np.mean(room**2)), FREEZE0, 0.01)

# the turn: the riser into the drop, and an A swell that stops dead on the cut
place(dry, whoosh(1.9), DROP - 1.9, 0.1, -0.3)
place(dry, whoosh(1.9), DROP - 1.9, 0.1, 0.3)
place(send, whoosh(1.9), DROP - 1.9, 0.05)
n_sw = int(round(2 * BEAT * SR))
swell = pad_chord(TRIADS["A"] + [76], 2 * BEAT, 1.4)[:n_sw] * np.linspace(0, 1, n_sw) ** 2
place(dry, swell, DROP - 2 * BEAT, 0.45)

# drums, bass and chord stabs
kicks = [t for a, b in GROOVE for t in beats(a, b, BEAT)] + [LAST]
for t in kicks:
    place(dry, kick(), t, 0.42)
FILL = [CTA - 3 * S16, CTA - 2 * S16, CTA - S16]  # 16th claps into the call to action
for t in beats(0, LAST, BEAT):
    if in_spans(t, GROOVE) and round(t / BEAT) % 4 in (1, 3):
        c = clap()
        place(dry, c, t, 0.3, 0.05)
        place(send, c, t, 0.12)
for i, t in enumerate(FILL):
    c = clap()
    place(dry, c, t, 0.18 + 0.04 * i, 0.05)
    place(send, c, t, 0.08)
for t in beats(DROP, LAST, S16):
    k4 = round(t / S16) % 4
    full = in_spans(t, GROOVE)
    if k4 == 2:
        place(dry, hat(0.035), t, 0.17 if full else 0.12, 0.35)
    elif k4 % 2 == 1 and full:
        place(dry, hat(0.018), t, 0.065, -0.3)
for t in beats(DROP, LAST, E8):
    full = in_spans(t, GROOVE)
    pop8 = 12 if round(t / E8) % 4 == 3 and full else 0
    place(bass_bus, bass_note(ROOTS[chord_at(t)] + pop8, 0.21), t, 0.16 if full else 0.12)
place(bass_bus, bass_note(38, 1.9) * np.exp(-tt(1.93) / 0.9), LAST, 0.16)
STAB = [0, 3, 6, 10, 12]
for bar in beats(DROP, LAST, BAR):
    for s in STAB:
        t = bar + s * S16
        if not in_spans(t, GROOVE):
            continue
        for j, m in enumerate(TRIADS[chord_at(t)]):
            sig = pluck(m + 12, 0.45, 0.7, 0.16)
            place(pluck_bus, sig, t, 0.11, (-0.4, 0.0, 0.4)[j])
            place(send, sig, t, 0.04)

# ---- effects, in key, on the story's events ----------------------------------------------------
FX = []  # (time, label) for the report


def fx(sig, t, gain, pan=0.0, wet=0.45, label=None):
    place(fx_dry, sig, t, gain, pan)
    place(fx_send, sig, t, gain * wet)
    if label:
        FX.append((t, label))


for i, t in enumerate(EV["tabs"]):  # tabs pile up
    fx(pop(tones(t, 5, 67)[i]), t, 0.35, -0.3 + 0.15 * i, 0.3)
FX.append((EV["tabs"][0], "tabs"))
for t, m in zip((EV["notif"], EV["notif"] + S16), tones(EV["notif"], 2, 81)):  # tomorrow, 10:00
    fx(bell(m, 1.4, 0.55), t, 0.22, 0.2, label="notification")
for start in (CALL1, CALL2):  # joining the call: two chord tones, down
    for t, m in zip((start, start + S16), tones(start, 2, 81)[::-1]):
        fx(blip(m), t, 0.22, 0.0, 0.3)
    FX.append((start, "call joins"))
for t, m in zip(EV["bubbles1"], (tones(EV["bubbles1"][0], 1, 83)[0], tones(EV["bubbles1"][1], 1, 78)[0])):  # message pops, falling
    fx(pop(m), t, 0.2, 0.0, 0.3, "message")
for c in (crash(), crash()):  # the drop
    fx(c, DROP, 0.06, rng.uniform(-0.25, 0.25), 0.5)
for m in tones(DROP, 3, 74):
    fx(bell(m, 2.0, 0.9), EV["logo"], 0.08, (m - 78) / 10)
FX.append((DROP, "drop"))
for t, m in zip((EV["m2FollowUp"], EV["m2FollowUp"] + S16), tones(EV["m2FollowUp"], 2, 81)):  # the follow-up, first
    fx(bell(m, 1.2, 0.5), t, 0.2, 0.1, label="follow-up (Preppy)")
for c in (crash(), crash()):  # "that's exactly it"
    fx(c, LIFT, 0.05, rng.uniform(-0.25, 0.25), 0.5)
for m in tones(LIFT, 3, 74):
    fx(bell(m, 1.8, 0.8), LIFT, 0.14, (m - 78) / 10)
FX.append((LIFT, "exactly it"))
for t, m in zip(EV["bubbles2"], tones(EV["bubbles2"][0], 2, 83)):  # rising this time
    fx(pop(m), t, 0.2, 0.0, 0.3, "message")
for c in (crash(), crash()):  # the call to action
    fx(c, CTA, 0.05, rng.uniform(-0.25, 0.25), 0.5)
FX.append((CTA, "call to action"))
for t, m in zip(EV["ctaLines"] + [EV["ctaPill"]], (74, 78, 81, 86)):  # the hook arpeggio, one note per line
    fx(pluck(m, 0.9, 1.6, 0.3), t, 0.45, (m - 80) / 12, 0.35, "cta line")
for c in (crash(), crash()):  # the last bar line: a D chord to ring out on
    fx(c, LAST, 0.035, rng.uniform(-0.25, 0.25), 0.5)
for m in (62, 66, 69, 74):
    fx(bell(m, 2.5, 1.1), LAST, 0.05)
FX.append((LAST, "final hit"))

# ---- bass, pad and plucks breathe with the kick ------------------------------------------------
duck_k = np.ones(N)
for tk in kicks:
    i0, i1 = int(tk * SR), min(N, int((tk + 0.6) * SR))
    duck_k[i0:i1] = np.minimum(duck_k[i0:i1], 1 - 0.65 * np.exp(-(t_all[i0:i1] - tk) / 0.11))
pad_bus *= pad_auto[:, None]
music = dry + (bass_bus * duck_k)[:, None] * np.sqrt(0.5)
music += pad_bus * (0.6 + 0.4 * duck_k)[:, None]
music += pluck_bus * (0.7 + 0.3 * duck_k)[:, None]
send += pad_bus * 0.25

# ---- one shared room ----------------------------------------------------------------------------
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


wet = room(send)
wet[(t_all >= FREEZE0 + 0.6) & (t_all < FREEZE1)] *= 0.3  # the freeze stays dry and close
music += wet * 1.1
fxs = fx_dry + room(fx_send) * 1.1


# ---- voices -------------------------------------------------------------------------------------
def read_mono(path):
    raw = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
        check=True, capture_output=True,
    ).stdout
    x = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    return np.pad(x, (0, max(0, N - len(x))))[:N]


def block_env(x, ms=1.0):
    """Peak per block, the block count, the block size."""
    H = int(SR * ms / 1000)
    nb = -(-len(x) // H)
    return np.pad(x, (0, nb * H - len(x))).reshape(nb, H).max(axis=1), nb, H


def compress(x, thr_db=-22.0, ratio=3.0, att=0.003, rel=0.08):
    """Feed-forward peak compressor for the voices, 1 ms control rate."""
    pk, nb, H = block_env(np.abs(x))
    lvl = 20 * np.log10(np.maximum(pk, 1e-9))
    target = np.minimum(0.0, (thr_db - lvl) * (1 - 1 / ratio))
    a_att, a_rel = np.exp(-1 / (att * 1000)), np.exp(-1 / (rel * 1000))
    g, e = np.empty(nb), 0.0
    for i, v in enumerate(target):
        e = v + (e - v) * (a_att if v < e else a_rel)
        g[i] = e
    return x * np.interp(np.arange(len(x)), np.arange(nb) * H + H / 2, 10 ** (g / 20))


def rms_db(x):
    return 10 * np.log10(np.mean(x**2) + 1e-20)


def win(x, a, b):
    return x[int(a * SR) : int(b * SR)]


def level_lines(x, who):
    """After EQ and compression every line sits at the same RMS (the call EQ thins the male voice more)."""
    y = x.copy()
    for p in PHRASES:
        if p["who"] in who:
            g = 10 ** ((-20 - rms_db(win(x, p["start"], p["end"]))) / 20)
            y[int((p["start"] - 0.02) * SR) : int((p["end"] + 0.02) * SR)] *= g
    return y


narr = level_lines(compress(fft_filter(read_mono(work / "vo_narrator.wav"), hp=80)), {"narrator"})
dlg = level_lines(compress(fft_filter(read_mono(work / "vo_dialogue.wav"), hp=200, lp=7000)), {"interviewer", "you"})  # a video call
vo_st = np.repeat((narr + dlg)[:, None], 2, axis=1)  # centred
vo_st += room(narr) * 0.06 + room(dlg) * 0.1

# ---- the music ducks under every line ------------------------------------------------------------
CTRL = 1000  # Hz
act = np.zeros(int(DUR * CTRL) + 2)
spans = []
for p in sorted(PHRASES, key=lambda p: p["start"]):  # gaps under half a second stay ducked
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

# levels: the groove sits 3 dB under the voices when they're out
vo_db = rms_db(np.concatenate([win(vo_st, p["start"], p["end"]) for p in PHRASES]))
open_groove = (env < 0.05) & np.array([in_spans(t, GROOVE) for t in t_all[:: SR // 100]]).repeat(SR // 100)[:N]
g_music = 10 ** ((vo_db - 3.0 - rms_db(music[open_groove])) / 20)
music *= g_music
fxs *= g_music
bed = music + fxs
mix = bed + vo_st
fade = np.clip((DUR - t_all) / 0.6, 0, 1)[:, None]  # the last 0.6 s fades to silence
mix *= fade


# ---- master: peak limiter + gain to -14 LUFS -------------------------------------------------------
def limit(x, ceil_db=-2.0, rel=0.06):
    """Look-ahead peak limiter (1 ms blocks, 2 ms ahead, instant attack, smooth release)."""
    need = np.minimum(1.0, 10 ** (ceil_db / 20) / np.maximum(np.max(np.abs(x), axis=1), 1e-9))
    blk, nb, H = block_env(-need)
    blk = -blk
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

# ---- report (I can't listen, so measure) ----------------------------------------------------------
G = 10 ** (gain_db / 20)
vo_m, bed_m = vo_st * fade * G, bed * fade * G
print(f"\nwrote {OUT} {N / SR:.2f}s")
print("\nmusic under the voices, per line (RMS, dB):")
margins = []
for p in PHRASES:
    v, m = rms_db(win(vo_m, p["start"], p["end"])), rms_db(win(bed_m, p["start"], p["end"]))
    margins.append(v - m)
    print(f"  {p['start']:6.2f} {p['who']:<11} voice {v:6.1f}  music {m:6.1f}  margin {v - m:5.1f}  {p['text'][:40]}")
print(f"  smallest margin {min(margins):.1f} dB (want ≥ 10)")

fr = win(master, FREEZE0 + 0.5, FREEZE1 - 0.3)
print(f"\nthe freeze ({FREEZE0 + 0.5:.2f}–{FREEZE1 - 0.3:.2f}s): RMS {rms_db(fr):.1f} dBFS, peak {20 * np.log10(np.max(np.abs(fr))):.1f} dBFS"
      f"  (the interview before it: RMS {rms_db(win(master, CALL1 + 0.5, FREEZE0)):.1f})")

BANDS = [(20, 120, "lows"), (120, 500, "low-mids"), (500, 2000, "mids"), (2000, 6000, "highs"), (6000, 16000, "air")]


def bands(x):
    s = np.abs(np.fft.rfft(x.mean(axis=1) if x.ndim == 2 else x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.array([s[(f >= a) & (f < b)].sum() for a, b, _ in BANDS])


def rel(e):
    return 10 * np.log10(e / e.max())


print("\nspectral balance, dB per band relative to the loudest band:")
print("  " + " " * 22 + "".join(f"{n:>10}" for _, _, n in BANDS))
for name, x in [("music (groove)", win(bed_m, DROP, CALL2)), ("narrator", narr), ("dialogue (call EQ)", dlg), ("full mix", master)]:
    print(f"  {name:<22}" + "".join(f"{v:10.1f}" for v in rel(bands(x))))

print("\neffects: what each adds to the mix over 300 ms, and its peak against the voice's peak there:")
fx_m, rest_m = fxs * fade * G, (music + vo_st) * fade * G
for t, label in sorted(FX):
    a, b = rms_db(win(rest_m + fx_m, t, t + 0.3)), rms_db(win(rest_m, t, t + 0.3))
    pf, pv = np.max(np.abs(win(fx_m, t, t + 0.3))), np.max(np.abs(win(vo_m, t, t + 0.3)))
    vs = f"{20 * np.log10(pf / pv):+5.1f} dB vs voice" if pv > 1e-4 else "  (no voice)"
    print(f"  {t:6.2f}  {label:<20} adds {a - b:4.1f} dB   peak {vs}")
gr = -limit.gain_db
print(f"\nlimiter: max {gr.max():.1f} dB, >1 dB for {np.mean(gr > 1) * 100:.1f}% of the time, >3 dB for {np.mean(gr > 3) * 100:.2f}%")
hot = sorted({round(i / 1000 * 2) / 2 for i in np.flatnonzero(gr > 2)})
print("  working hardest (>2 dB) around:", " ".join(f"{h:g}" for h in hot[:40]))
print(f"music gain {20 * np.log10(g_music):+.1f} dB · master gain {gain_db:+.1f} dB")
print("chords:", " ".join(f"{a:g}{c}" for a, b, c in CHORDS))
