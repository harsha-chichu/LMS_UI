# /brag-slim plan: Preppy. launch video (v3, "the follow-up")

v3 tells a story people have lived, instead of explaining the product. You read every model answer the night before. In the interview, the follow-up comes and you freeze. Preppy is where you hear that follow-up first. At the next interview, same question: you're ready.

Earlier versions are in git history:
- **v1** (`f817502`): 22 s, no voice, branded "LMS.".
- **v2** (`9971c08`): 47.5 s, narrated feature walkthrough.

The name **Preppy** appears only in the video and its share copy. The app's code is unchanged.

## Outputs (this folder)
| File | What |
|---|---|
| `brag.mp4` | Landscape, 1920×1080, 30 fps, 59.5 s (1785 frames). H.264 crf 16, AAC 192k. Frame 0 is the poster. |
| `brag-vertical.mp4` | Vertical, 1080×1920, the same timeline and soundtrack. Frame 0 is the poster. |
| `brag.jpg`, `brag-vertical.jpg` | Posters: the freeze (t = 18.64 s). The room is dimmed, "silence · 0:03", the follow-up quoted above your "um…". |
| `brag.srt` | Captions, one cue per line; dialogue labelled INTERVIEWER / YOU. |
| `share-copy.txt` | A post caption, ready to paste. |

## The story

**The key idea:** the follow-up that floors you in the interview is the exact follow-up Preppy's real session screen shows (from `LiveDemo`): *"using only logs, how would you tell a retrieval failure from a generation failure?"* The product shot isn't a feature tour; it's you meeting that question before the interview does.

| # | Act | Time (s) | On screen | Audio |
|---|---|---|---|---|
| 1 | Night | 0.0–5.5 | **11:48 pm**, "the night before." Five tabs pile up (model answers, cheat sheets, a notes pdf), then a notification: **tomorrow · interview · 10:00 am** | N: "The night before." "Forty model answers in." "You know this." A clock ticks, dark pad, a chime on the notification |
| 2 | Interview | 5.5–19.5 | A video call. It's generic and uses the app's own styling.<br>• The question in a strip: the chatbot citing the wrong document.<br>• Interviewer and you in tiles; rings and level bars follow the real voices.<br>• Live captions type as each person speaks.<br>• Then the freeze: the room dims, a **silence · 0:01 → 0:04** counter, and the follow-up stays quoted above your "um…". | Y: "So I'd check whether the right passage is even in the top-k."<br>I: "Okay. Using only logs, how would you tell a retrieval failure from a generation failure?"<br>Y: "Um…" then 3.4 s of nothing but a slow heartbeat. |
| 3 | After | 19.5–24.5 | A text from sam: "how'd it go?" / "blanked on the follow-up." Then: **you knew it. you'd just never said it out loud.** | N: "You knew it." "You'd just never said it out loud." Message pops, a lone pad |
| 4 | Turn | 24.5–28.0 | **so say it out loud first.** | N: "So say it out loud first." A riser into the drop |
| 5 | Preppy | 28.0–38.0 | On the bar-line drop: **Preppy.** "interview practice that talks back." Then the real product card, in two steps:<br>• **answer out loud.**: the listening screen, your answer typing.<br>• **hear the follow-up first.**: the session screen, where *the same follow-up* slides in. | N: "Meet Preppy." "It asks real interview questions, and listens." "Then it pushes back with the follow-up, before an interviewer does." The full groove |
| 6 | Rerun | 38.0–50.5 | **next interview** · 2:00 pm. Same call, the same follow-up (the caption picks up mid-question). This time your level bars move straight away and your caption flows. Your tile lights up brand orange on "that's exactly it." | I: "…How would you tell a retrieval failure from a generation failure?"<br>Y: "Log the top-k. If the right passage isn't there, it's retrieval. If it is, it's generation."<br>I: "That's exactly it." The groove, stripped back, lands on D as you finish and comes back in full on "exactly". |
| 7 | Pay-off | 50.5–53.5 | sam: "how'd it go?" / **"they asked the follow-up. i was ready."** | Message pops, rising this time |
| 8 | CTA | 53.5–59.5 | **Preppy.** say it out loud. get the follow-up. get better. The `start practising →` pill, then the facts row | N: "Preppy." "Say it out loud." "Get the follow-up." "Get better." The hook arpeggio, a final D hit at 58.0, fade |

**Names and copy:**
- "sam" and the interviewer are generic. No company, product chrome (Zoom, Meet, iMessage) or real person appears.
- Product screens, the question, the answer and the follow-up come from the app's own fictional `LiveDemo` example.
- The closing lines are the landing page's headline.

**Readability:**
- Captions type in step with each line's speech.
- Story text stays up for at least 0.3 s per word. The reveal tagline appears with "Meet Preppy." so it's up for 1.5 s, and the pay-off text gets 3 s.

## Voices (Kokoro TTS, run locally with `kokoro-onnx` 0.6.1)
| Who | Voice | Speed | In the mix |
|---|---|---|---|
| Narrator | `af_heart` (warm US female) | 1.0 | close, full range (high-pass 80 Hz) |
| Interviewer | `am_michael` (US male) | 1.1 | a light video-call EQ: high-pass 200 Hz, low-pass 7 kHz, a little more room |
| You | `af_bella` (US female) | 1.05 | the same call EQ |

- Pronunciations were checked by phoneme before synthesis ("Preppy" /pɹˈɛpi/, "top-k" /tˈɑːpkˈeɪ/).
- Every line is compressed (3:1) and levelled to the same RMS after EQ.
- **Not heard by a person yet:** only measured. Listen before posting, especially the "Um…", the interviewer's delivery, and "top-k".

## How the pieces fit (audio first)
1. **`work/script.json`** is the single source: scenes, and each line with its speaker, plus optional pauses (`gap`) and silences (`hold`, 2.5 s after "Um…").
2. **`work/voice.py`** synthesizes each line in its speaker's voice, then lays lines and cuts on the 120 BPM grid.
   - Cuts snap to the beat; the drop snaps to a bar line.
   - It writes `vo_narrator.wav`, `vo_dialogue.wav`, `timeline.json` and `../brag.srt`.
   - `timeline.json` holds the cuts, lines, events, and per-frame speaking levels that drive the call tiles.
3. **`work/build.py`** builds `scene.html` with the timeline injected. It compiles the project's own `globals.css` with Tailwind v4, plus a `v:` variant for the vertical layout.
4. **`work/music.py`** writes the soundtrack from the same timeline: music, effects, both voice tracks, ducking and master, as `mix.wav`.
5. **`work/render.js`** renders every frame in headless Chromium (1200×675 or 675×1200 CSS px at 1.6×). Every frame is a pure function of time; frame 0 is the poster.

## Sound (120 BPM, D major, one shared reverb)
| Time | Chords | Music |
|---|---|---|
| 0–16 | Bm G D A Bm G D A | Night: a clock ticks on the beat, a dark pad, a muted pluck arpeggio. Interview: a soft pulse; the arpeggio stops when the follow-up is asked. |
| 16.1–19.5 | Bm, fading | The freeze: the pad empties over 0.6 s, then only a slow heartbeat (lub-dub every second) and faint room tone. |
| 20–28 | G D G A | After: a lone pad and message pops. Turn: a 2-second riser and an A swell that stops dead on the drop. |
| 28–38 | D A Bm G D | The drop: crash and a D bell chord, then kick, clap, hats, 8th-note bass and chord stabs. A two-note chime when the follow-up appears on Preppy. |
| 38–49 | Bm G D A G A → D | The rerun, stripped back: hats, bass and a dark pad. It resolves to D as your answer finishes. |
| 49–59.5 | D G A \| D | On "exactly": crash and bells, and the full groove returns. A clap fill into the CTA. The hook arpeggio D5 F#5 A5 D6 on the CTA lines and pill. The final hit at 58.0, then a fade. |

**Mix and master:**
- The music ducks 10 dB under every line (effects 6 dB): 50 ms attack, 300 ms release, gaps under 0.5 s held.
- Master: a look-ahead peak limiter plus gain, measured with ffmpeg's EBU R128 meter until it reads −14 LUFS.

## Verification (measured, not listened to)
- **Picture:** stills of every scene and its transitions, in both formats, on contact sheets. The vertical safe band (13–80% of height, clear of the right 140 px in the lower half) is drawn on them.
- **Voices over music:** every line is 10.8–19 dB above the music.
- **The freeze:** −36.7 dBFS RMS, 20 dB under the interview before it.
- **Loudness:** −14.0 LUFS, true peak −1.45 dBTP.
- **Limiter:** more than 1 dB of reduction for 3.7% of the time, mostly on speech peaks.
- **Encoded files:** 1785 frames each, audio 59.5 s, frame 0 = the poster.

## Rebuild
From `brag-output/work`, after `npm ci` and downloading `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [kokoro-onnx `model-files-v1.0` release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) into `models/`:
```bash
uv run --no-project --with kokoro-onnx==0.6.1 --with soundfile python -I voice.py .
python3 -I build.py . ../../src/app/globals.css
python3 -I music.py . mix.wav
node render.js pipe landscape 30 59.5 18.64 | ffmpeg -f image2pipe -framerate 30 -c:v png -i - -i mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ../brag.mp4
node render.js pipe vertical 30 59.5 18.64 | ffmpeg -f image2pipe -framerate 30 -c:v png -i - -i mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ../brag-vertical.mp4
```

## Tools
- **Already on the machine:** ffmpeg 6.1, Playwright and Chromium, Python with numpy, uv.
- **Fetched into `work/node_modules`** (the system and project are untouched): `tailwindcss` and `@tailwindcss/cli` 4.3.5, `tw-animate-css` 1.4.0, `@fontsource-variable/inter-tight` 5.3.0, `lucide-static` 1.87.0.
- **Run through uv** (not installed system-wide): `kokoro-onnx` 0.6.1 and `soundfile`; matplotlib, for a plot of the mix only.
