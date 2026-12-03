"""Narration + timeline for the Preppy launch video.

Synthesizes every phrase in script.json with Kokoro (kokoro-onnx, voice af_heart),
then lays the phrases and scene cuts on a 120 BPM grid and writes:
  vo/NN.wav         one file per phrase (24 kHz, trimmed, level-matched)
  vo_track.wav      the whole narration on the video's timeline (48 kHz)
  timeline.json     cuts, phrase times and visual/sound events, read by the page and music.py
  ../brag.srt       captions from the phrase timings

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
BEAT = 60 / script["bpm"]
E8, S16, BAR = BEAT / 2, BEAT / 4, BEAT * 4


def up(x, grid):
    return round(math.ceil(x / grid - 1e-9) * grid, 4)


kokoro = Kokoro(str(work / "models" / "kokoro-v1.0.onnx"), str(work / "models" / "voices-v1.0.bin"))

# ---- 1. synthesize every phrase ------------------------------------------------
(work / "vo").mkdir(exist_ok=True)
clips = []
n = 0
for sc in script["scenes"]:
    for text in sc["phrases"]:
        print(f"{n:02d} {kokoro.tokenizer.phonemize(text, script['lang'])}")
        audio, sr = kokoro.create(text, voice=script["voice"], speed=speed, lang=script["lang"], trim=True)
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
        clips.append({"text": text, "file": f.name, "dur": round(len(audio) / sr, 3), "sr": sr, "audio": audio})
        n += 1

# ---- 2. timeline on the beat grid -------------------------------------------------
scenes, it = [], iter(clips)
prev = None
for sc in script["scenes"]:
    if prev is None:
        cut = 0.0
    else:
        tail = 0.35 if sc["act"] == prev["act"] else 0.6
        cut = max(prev["voEnd"] + tail, prev["cut"] + prev.get("minDur", 0))
        cut = up(cut, BAR if sc.get("barCut") else BEAT)
    phrases, t = [], None
    for j, _ in enumerate(sc["phrases"]):
        c = next(it)
        t = up(cut + sc.get("lead", E8), E8) if j == 0 else up(phrases[-1]["end"] + sc.get("gap", 0.25), E8)
        phrases.append({"text": c["text"], "file": c["file"], "start": t, "dur": c["dur"], "end": round(t + c["dur"], 3)})
    cur = {"id": sc["id"], "act": sc["act"], "cut": cut, "phrases": phrases, "voEnd": phrases[-1]["end"], "minDur": sc.get("minDur", 0)}
    scenes.append(cur)
    prev = cur
end = up(scenes[-1]["voEnd"] + script["scenes"][-1].get("hold", 1.5), BEAT)
for a, b in zip(scenes, scenes[1:] + [None]):
    a["end"] = b["cut"] if b else end

# ---- 3. events every scene's visuals and the music hang on -------------------------
S = {s["id"]: s for s in scenes}
P = lambda sid, i: S[sid]["phrases"][i]
ev = {}
s1 = P("s1", 0)
ev["s1Words"] = [round(s1["start"] + i * S16, 3) for i in range(5)]
ev["s2Lines"] = [p["start"] for p in S["s2"]["phrases"]]
ev["s3Logo"], ev["s3Tag"] = S["s3"]["cut"], P("s3", 1)["start"]
ev["s4Flips"] = [round(S["s4"]["cut"] + 0.25 + i * E8, 3) for i in range(3)]
c5 = S["s5"]["cut"]
ev["s5Domains"] = [c5 + E8 + i * E8 for i in range(7)]  # the domain runs through all seven
ev["s5Diff"], ev["s5Press"] = c5 + 2.0, c5 + 2.5
ev["s6Type"] = P("s6", 0)["start"]
s7 = P("s7", 0)
ev["s7FollowUp"] = up(s7["start"] + 0.2 * s7["dur"], E8)
ev["s8RingFrom"] = P("s8", 0)["start"]
ev["s8RingTo"] = ev["s8RingFrom"] + 2 * BEAT
ev["s8Split"] = P("s8", 1)["start"]
ev["s8Stats"] = up(P("s8", 1)["start"] + 0.55 * P("s8", 1)["dur"], E8)
ev["s9Tip"] = S["s9"]["cut"] + 0.25
ev["s9Points"] = [P("s9", 0)["start"] + 0.5 + i * E8 for i in range(4)]
s10 = P("s10", 0)
ev["s10From"] = up(s10["start"] + 0.4 * s10["dur"], E8)
ev["s10To"] = ev["s10From"] + 2 * BEAT
ev["s11Logo"] = S["s11"]["cut"]
ev["s11Lines"] = [p["start"] for p in S["s11"]["phrases"][1:]]
ev["s11Pill"] = up(S["s11"]["voEnd"] + 0.25, E8)
ev["s11Facts"] = ev["s11Pill"] + E8

timeline = {"bpm": script["bpm"], "end": end, "speed": speed, "scenes": scenes, "ev": ev}
(work / "timeline.json").write_text(json.dumps(timeline, indent=1))

# ---- 4. the narration track on the timeline, at 48 kHz -------------------------------
sr = clips[0]["sr"]
track = np.zeros(int(end * sr) + 1)
for sc in scenes:
    for p in sc["phrases"]:
        a = next(c["audio"] for c in clips if c["file"] == p["file"])
        i = int(round(p["start"] * sr))
        track[i : i + len(a)] += a[: len(track) - i]
sf.write(work / "vo_track_24k.wav", track.astype(np.float32), sr)
subprocess.run(
    ["ffmpeg", "-loglevel", "error", "-y", "-i", str(work / "vo_track_24k.wav"), "-ar", "48000", "-c:a", "pcm_f32le", str(work / "vo_track.wav")],
    check=True,
)

# ---- 5. captions -------------------------------------------------------------------
def stamp(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


cues = [p for sc in scenes for p in sc["phrases"]]
srt = []
for i, p in enumerate(cues):
    nxt = cues[i + 1]["start"] if i + 1 < len(cues) else end
    srt.append(f"{i + 1}\n{stamp(p['start'])} --> {stamp(min(p['end'] + 0.3, nxt - 0.05))}\n{p['text']}\n")
(work.parent / "brag.srt").write_text("\n".join(srt))

# ---- report -------------------------------------------------------------------------
print(f"\nspeed {speed} · total {end:.2f}s · narration {sum(c['dur'] for c in clips):.1f}s")
for sc in scenes:
    ph = " | ".join(f"{p['start']:.2f}+{p['dur']:.2f}" for p in sc["phrases"])
    print(f"{sc['id']:>4} {sc['act']:<8} cut {sc['cut']:6.2f} → {sc['end']:6.2f} ({sc['end'] - sc['cut']:.2f}s)  {ph}")
