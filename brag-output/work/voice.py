"""Narration, dialogue and the timeline for the Preppy launch video ("the follow-up").

Synthesizes every phrase in script.json with Kokoro (kokoro-onnx), each in its speaker's
voice (narrator, interviewer, you), then lays phrases and scene cuts on a 120 BPM grid and
writes:
  vo/NN.wav           one file per phrase (24 kHz, trimmed, level-matched)
  vo_narrator.wav     the narrator on the video's timeline (48 kHz)
  vo_dialogue.wav     the interview dialogue on the video's timeline (48 kHz)
  timeline.json       cuts, phrases (with speaker), visual/sound events, and per-frame
                      speaking levels for the call screen; read by the page and music.py
  ../brag.srt         captions, dialogue labelled by speaker

Run: uv run --no-project --with kokoro-onnx==0.6.1 --with soundfile python -I voice.py <work dir> [speed]
"""
import json
import math
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

work = pathlib.Path(sys.argv[1]).resolve()
script = json.loads((work / "script.json").read_text())
speed = float(sys.argv[2]) if len(sys.argv) > 2 else script["speed"]
VOICES = script["voices"]
SPEEDS = script.get("speeds", {})  # per speaker, on top of the overall speed
LANG = script["lang"]
BEAT = 60 / script["bpm"]
E8, S16, BAR = BEAT / 2, BEAT / 4, BEAT * 4
FPS = 30
DIALOGUE = ("interviewer", "you")


def up(x, grid):
    return round(math.ceil(x / grid - 1e-9) * grid, 4)


kokoro = Kokoro(str(work / "models" / "kokoro-v1.0.onnx"), str(work / "models" / "voices-v1.0.bin"))

# ---- 1. synthesize every phrase in its speaker's voice ------------------------------------
(work / "vo").mkdir(exist_ok=True)
for old in (work / "vo").glob("*.wav"):
    old.unlink()
clips = []
for sc in script["scenes"]:
    for ph in sc["phrases"]:
        n = len(clips)
        who, text = ph["who"], ph["text"]
        print(f"{n:02d} {who:<11} {kokoro.tokenizer.phonemize(text, LANG)}")
        audio, sr = kokoro.create(text, voice=VOICES[who], speed=speed * SPEEDS.get(who, 1.0), lang=LANG, trim=True)
        audio = audio.astype(np.float64)
        # trim residual silence (-45 dBFS), keep 20 ms either side
        loud = np.flatnonzero(np.abs(audio) > 10 ** (-45 / 20))
        a, b = max(0, loud[0] - int(0.02 * sr)), min(len(audio), loud[-1] + int(0.02 * sr))
        audio = audio[a:b]
        # level-match phrases: -20 dBFS RMS, peaks no higher than -3 dBFS
        audio *= 10 ** (-20 / 20) / np.sqrt(np.mean(audio**2))
        audio *= min(1.0, 10 ** (-3 / 20) / np.max(np.abs(audio)))
        f = work / "vo" / f"{n:02d}.wav"
        sf.write(f, audio.astype(np.float32), sr)
        clips.append({"who": who, "text": text, "file": f.name, "dur": round(len(audio) / sr, 3), "sr": sr, "audio": audio})
um = next(c for c in clips if c["text"].lower().startswith("um"))
assert um["dur"] >= 0.3, f"the 'um' came out {um['dur']}s long; try 'Uh.'"

# ---- 2. timeline on the beat grid ----------------------------------------------------------
scenes, it = [], iter(clips)
prev = None
for sc in script["scenes"]:
    if prev is None:
        cut = 0.0
    else:
        tail = 0.35 if sc["act"] == prev["act"] else 0.6
        cut = max(prev["busy"] + tail, prev["cut"] + prev["minDur"])
        cut = up(cut, BAR if sc.get("barCut") else BEAT)
    phrases = []
    for j, ph in enumerate(sc["phrases"]):
        c = next(it)
        if j == 0:
            t = up(cut + sc.get("lead", E8), E8)
        else:
            turn = phrases[-1]["who"] != ph["who"]  # a change of speaker gets a slightly longer pause
            t = up(phrases[-1]["end"] + ph.get("gap", 0.35 if turn else 0.25), E8)
        phrases.append({"who": c["who"], "text": c["text"], "file": c["file"], "start": t, "dur": c["dur"],
                        "end": round(t + c["dur"], 3), "hold": ph.get("hold", 0)})
    vo_end = phrases[-1]["end"] if phrases else cut
    busy = max([p["end"] + p["hold"] for p in phrases], default=cut)
    cur = {"id": sc["id"], "act": sc["act"], "cut": cut, "phrases": phrases, "voEnd": vo_end,
           "busy": round(busy, 3), "minDur": sc.get("minDur", 0)}
    scenes.append(cur)
    prev = cur
end = up(scenes[-1]["busy"] + script["scenes"][-1].get("hold", 1.5), BEAT)
for a, b in zip(scenes, scenes[1:] + [None]):
    a["end"] = b["cut"] if b else end

# ---- 3. events every scene's visuals and the music hang on ----------------------------------
S = {s["id"]: s for s in scenes}
P = lambda sid, i: S[sid]["phrases"][i]
ev = {}
ev["nightLine"] = P("night", 0)["start"]
ev["tabs"] = [round(P("night", 1)["start"] + i * E8, 3) for i in range(5)]  # tabs pile up on 8ths
ev["notif"] = P("night", 2)["start"]  # "you know this." — and the interview is tomorrow
umP = next(p for p in S["call1"]["phrases"] if p["text"].lower().startswith("um"))
ev["freezeFrom"], ev["freezeTo"] = umP["end"], S["after"]["cut"]
a = S["after"]["cut"]
ev["bubbles1"] = [a + E8, a + 0.75]  # sam asks, you answer
ev["knewIt"] = [p["start"] for p in S["after"]["phrases"]]  # the thread gives way to the big line
ev["turnWords"] = [round(P("turn", 0)["start"] + i * S16, 3) for i in range(6)]
ev["logo"] = S["reveal"]["cut"]
ev["tag"] = S["reveal"]["cut"] + 0.5  # with "meet Preppy", so it is up long enough to read
ev["m1Type"] = P("m1", 0)["start"]
m2 = P("m2", 0)
ev["m2FollowUp"] = up(m2["start"] + 0.2 * m2["dur"], E8)  # just ahead of "the follow-up", so it can be read
ev["call2Label"] = S["call2"]["cut"]
ev["exactlyIt"] = P("call2", 2)["start"]
b = S["payoff"]["cut"]
ev["bubbles2"] = [b, b + 0.375]  # "how'd it go?" is already familiar
ev["ctaLogo"] = S["cta"]["cut"]
ev["ctaLines"] = [p["start"] for p in S["cta"]["phrases"][1:]]
ev["ctaPill"] = up(S["cta"]["voEnd"] + 0.25, E8)
ev["ctaFacts"] = ev["ctaPill"] + E8

# ---- 4. the voice tracks, and how loud each speaker is on every frame -----------------------
sr = clips[0]["sr"]
tracks = {w: np.zeros(int(end * sr) + 1) for w in ("narrator",) + DIALOGUE}
for sc in scenes:
    for p in sc["phrases"]:
        audio = next(c["audio"] for c in clips if c["file"] == p["file"])
        i = int(round(p["start"] * sr))
        tracks[p["who"]][i : i + len(audio)] += audio[: len(tracks[p["who"]]) - i]
hop = sr // FPS
env = {}
for w in DIALOGUE:
    x = tracks[w]
    nfr = int(end * FPS) + 1
    x = np.pad(x, (0, max(0, nfr * hop - len(x))))[: nfr * hop].reshape(nfr, hop)
    db = 10 * np.log10(np.mean(x**2, axis=1) + 1e-12)
    raw = np.clip((db + 48) / 30, 0, 1)
    lvl, e = [], 0.0
    for v in raw:  # instant rise, a short fall, so the meter doesn't flicker
        e = max(v, e * 0.72)
        lvl.append(round(float(e), 2))
    env[w] = lvl


def to48k(x, name):
    tmp = work / f"{name}_24k.wav"
    sf.write(tmp, x.astype(np.float32), sr)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(tmp), "-ar", "48000", "-c:a", "pcm_f32le", str(work / f"{name}.wav")], check=True)
    tmp.unlink()


to48k(tracks["narrator"], "vo_narrator")
to48k(tracks["interviewer"] + tracks["you"], "vo_dialogue")

timeline = {"bpm": script["bpm"], "end": end, "fps": FPS, "speed": speed, "voices": VOICES, "speeds": SPEEDS, "scenes": scenes, "ev": ev, "env": env}
(work / "timeline.json").write_text(json.dumps(timeline, indent=1))

# ---- 5. captions -----------------------------------------------------------------------------
def stamp(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


LABEL = {"narrator": "", "interviewer": "INTERVIEWER: ", "you": "YOU: "}
cues = [p for sc in scenes for p in sc["phrases"]]
srt = []
for i, p in enumerate(cues):
    nxt = cues[i + 1]["start"] if i + 1 < len(cues) else end
    srt.append(f"{i + 1}\n{stamp(p['start'])} --> {stamp(min(p['end'] + 0.3 + p['hold'] * 0.5, nxt - 0.05))}\n{LABEL[p['who']]}{p['text']}\n")
(work.parent / "brag.srt").write_text("\n".join(srt))

# ---- report ------------------------------------------------------------------------------------
print(f"\nspeed {speed} · total {end:.2f}s · " + " · ".join(
    f"{w} {sum(c['dur'] for c in clips if c['who'] == w):.1f}s" for w in ("narrator",) + DIALOGUE))
for sc in scenes:
    ph = " | ".join(f"{p['who'][0]} {p['start']:.2f}+{p['dur']:.2f}" + (f" (+{p['hold']} hold)" if p["hold"] else "") for p in sc["phrases"])
    print(f"{sc['id']:>7} {sc['act']:<9} cut {sc['cut']:6.2f} → {sc['end']:6.2f} ({sc['end'] - sc['cut']:.2f}s)  {ph}")
