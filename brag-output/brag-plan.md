# /brag-slim plan: Preppy. launch video (v2, narrated)

v1 (22 s, no voice, branded "LMS.") is in git history at `f817502`. v2 is a narrated launch video: **problem → Preppy → how it works → progress → call to action**.
The name **Preppy** appears only in the video and its share copy. The app's code is unchanged.

## Outputs (this folder)
| File | What |
|---|---|
| `brag.mp4` | Landscape, 1920×1080, 30 fps, 47.5 s (1425 frames). H.264 crf 16, AAC 192k. Frame 0 is the poster. |
| `brag-vertical.mp4` | Vertical, 1080×1920, the same timeline and soundtrack. Frame 0 is the poster. |
| `brag.jpg`, `brag-vertical.jpg` | Posters: the reveal, "Preppy. interview practice that talks back." (t = 13.25 s). |
| `brag.srt` | Captions, one cue per narration phrase, for muted autoplay. |
| `share-copy.txt` | A post caption, ready to paste. |

## What it is
**One sentence:** interview practice that talks back. You answer real questions out loud, get the follow-up a real interviewer would ask, then a score out of 100 and the answer you should have given.

- **Who it's for:** anyone with an interview coming up, in AI/ML, data science, backend, frontend, system design, behavioral or finance.
- **The problem it answers (the landing page's own copy):** "reading model answers isn't practice": you rehearse in your head, nobody pushes back, and you never hear what good sounds like.
- **Real flow shown:** setup → listening with live transcript → follow-up → report (score and 70/30 split) → suggested answer → retry and progress.

## Voice
- **Engine:** Kokoro TTS, voice `af_heart` (warm US female), speed 1.0, run locally with `kokoro-onnx` 0.6.1. The model files come from the kokoro-onnx GitHub release; Hugging Face is blocked here.
- **Pronunciation:** checked by phonemes before synthesis. "Preppy" comes out as /pɹˈɛpi/.
- **Processing:** each phrase is trimmed, level-matched (−20 dBFS RMS, peaks ≤ −3 dBFS), then in the mix high-passed at 80 Hz, lightly compressed (2.5:1) and given a little of the music's room.
- **Not heard by a person yet:** only measured. Listen before posting.

## How the pieces fit (audio first)
1. `work/script.json` is the single source: every scene's narration, split into phrases, plus timing hints.
2. `work/voice.py` synthesizes each phrase, then lays phrases and cuts on the 120 BPM grid and writes `timeline.json`, `vo_track.wav` and `../brag.srt`.
   - Cuts snap to the beat (0.5 s), and the reveal to a bar line (2 s) so the music drops on it.
   - Phrases start on 8th notes (0.25 s).
   - A scene cuts at least 0.35 s after its last phrase ends (0.6 s when the act changes).
3. `work/build.py` writes `scene.html` (the timeline injected as `window.TL`, Lucide icons inlined). It compiles the project's own `globals.css` with Tailwind v4, adding a `v:` variant for the vertical layout.
4. `work/music.py` writes the soundtrack from the same timeline (music, effects, narration, master) as `mix.wav`.
5. `work/render.js` renders each frame in headless Chromium (1200×675 or 675×1200 CSS px at 1.6×). Every frame is a pure function of time, and frame 0 is the poster. ffmpeg encodes the frames with `mix.wav`.

## Storyboard (seconds; beat = 0.5 s)

| # | Act | Time | On screen | Narration (start) |
|---|---|---|---|---|
| 1 | Problem | 0.0–3.0 | Big type, word by word on 16ths: **"reading model answers isn't practice."** | "Reading model answers isn't practice." (0.25) |
| 2 | Problem | 3.0–10.0 | The three landing `Why` cards in their "before" state, one per phrase, each with an X: *you rehearse in your head* / *nobody pushes back* / *you never hear what good sounds like* | "You rehearse in your head." (3.25) "Nobody pushes back." (4.75) "You never hear what good sounds like." (6.5) |
| 3 | Reveal | 10.0–14.0 | On the music drop: **Preppy.** then "interview practice that **talks back.**" | "Meet Preppy." (10.5) "Interview practice that talks back." (11.75) |
| 4 | Reveal | 14.0–17.0 | The same cards flip on 8ths: the "before" line struck through, then → *you say it out loud* / *you get the follow-up* / *you see the strong answer* | "Here's how it works." (14.25) |
| 5 | How | 17.0–20.0 | `01` **pick your domain.** The setup card: the domain runs through all seven, difficulty moves to medium (19.0), start session presses (19.5) | "Pick from seven domains, at three levels." (17.25) |
| 6 | How | 20.0–23.5 | `02` **answer out loud.** The listening card: pulsing mic, the live transcript typing | "Answer out loud." (20.25) "Your words appear as you speak." (21.5) |
| 7 | How | 23.5–28.5 | `03` **get the follow-up.** Question, spoken answer, then the follow-up slides in (24.75) | "If an answer's thin, you get the follow-up a real interviewer would ask." (23.75) |
| 8 | How | 28.5–34.0 | `04` **a score out of 100.** Ring fills to 68 (28.75–29.75), the 70% / 30% split bar (30.5), then answers 70 · communication 64 · follow-ups 3 | "Then a score out of a hundred." (28.75) "Seventy percent what you said, thirty percent how you said it." (30.5) |
| 9 | How | 34.0–38.0 | `04` stays (the suggested answer is part of the report) **and the answer you should have given.** Next-time tip, four key points popping in on 8ths | "Plus the answer you should have given, for every question." (34.25) |
| 10 | Progress | 38.0–41.0 | `after every session` **watch the number move.** Score 52 → 68, +16 vs the last try, the day streak flame and the practice heatmap (from `Bento`) | "Retry, and watch the number move." (38.25) |
| 11 | CTA | 41.0–47.5 | **Preppy.** then *say it out loud. get the follow-up. get better.* one line per phrase, the `start practising →` pill (45.75) and the facts row: 7 domains · voice or text · follow-ups on thin answers · scored out of 100 | "Preppy." (41.25) "Say it out loud." (42.25) "Get the follow-up." (43.5) "Get better." (44.75) |

**Transitions:** staggered, never a plain crossfade. Old content fades and lifts out, ending on the cut; new content rises in from the cut. Card screens swap the way `LiveDemo` does.
**Readability:** every line is on screen for at least 0.3 s per word. Scene 4 and scene 7 got a minimum length for this.

## Vertical layout
- One page and one timeline, laid out by `v:` classes.
- The headline sits above the card, the card is at most 500 CSS px wide and centered, and the nav is hidden.
- Everything readable is between 13% and 80% of the height, and out of the right 140 px of the lower half. Checked with the bands drawn on stills.

## Visual identity (from `src/app/globals.css`, `src/app/layout.tsx`)
- **Colors:** background `#000`. Surfaces `#121212` / `#1f1f1f`, lines `#222`, subtle text `#8c8c8c`. Accent `--brand: #ff6a00`.
- **Type:** Inter Tight, lowercase copy, tight tracking on headlines.
- **Markup** copied with the same class lists from:
  - landing: `Why` cards (`sections.tsx`), `LiveDemo`, `FeedbackPreview`, `Bento` (score ring, `StreakFlame`, heatmap), the `Hero` facts row and `PillLink`;
  - setup: `SetupScreen` rows and `SegmentedPicker`;
  - session: `ListeningView` and `session/parts`;
  - report: `ScoreRing` and `QuestionDetail`.
- **Logo:** `Preppy<span class="text-brand">.</span>`, in the video only.

## Sound (one piece, 120 BPM, D major, shared reverb)
| Time | Music |
|---|---|
| 0–10 (problem) | Bm G D A, then G\|A. A dark pad, a soft sub pulse on the beats, a muted pluck arpeggio. No drums. The last beat before the drop is only the riser. |
| 8.1–10 | A two-second noise riser and a swell of the A chord that stops dead on the cut. |
| 10–41 (reveal → how → progress) | The drop: crash and a D bell chord. Then the full groove, D A Bm G: kick on every beat, clap on 2 and 4, 16th hats, 8th-note bass and pad ducked under the kick, syncopated chord plucks. The half bar before the CTA is an A pickup with a 16th clap fill. |
| 41–47.5 (CTA) | Crash on the cut. The three lines and the pill are the hook arpeggio, D5 F#5 A5 D6. The final D hit is at 46.0, with drums out, then a fade to silence by 47.5. |

**Effects** are pitched to the chord under them and land on timeline events:
- a dull pluck on each problem line;
- plucks as the cards flip;
- ticks as the domain list turns over;
- a blip on the difficulty tap and a pluck on start;
- a two-note chime when the follow-up appears;
- a rising run while the ring fills, then a bell as the score lands;
- plucks on the key points;
- a run and a bell as the number moves.

**Mix and master:**
- The music ducks 10 dB under every phrase (effects duck 6 dB): 50 ms attack, 300 ms release, gaps under 0.5 s held.
- With the voice out, the groove sits 3 dB under the voice's level.
- Master: a look-ahead peak limiter plus gain, measured with ffmpeg's EBU R128 meter until it reads −14 LUFS. The true peak is ≤ −1.5 dBTP.

## Verification (measured, not listened to)
- **Every frame:** stills of each scene, settled and mid-transition, in both formats, checked on contact sheets.
- **Vertical:** safe-band overlay checked.
- **Soundtrack:**
  - voice 10–17 dB above the music in every phrase;
  - the music's spectral balance matches v1's;
  - effects sit 8–18 dB under the voice's peaks;
  - the limiter works for under 1% of the time.
- **Encoded files:** 1425 frames each, audio 47.5 s, frame 0 = the poster.

## Privacy
- Every name, score and answer on screen comes from the project's own fictional landing examples (`LiveDemo`, `FeedbackPreview`, `Bento`).
- No database data, keys or hostnames. No real person appears.
- The repo states no production URL, so the video ends on the logo and the `start practising` call to action. Add a URL if you want one.

## Rebuild
From `brag-output/work`, after `npm ci` and downloading `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [kokoro-onnx `model-files-v1.0` release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) into `models/`:
```bash
uv run --no-project --with kokoro-onnx==0.6.1 --with soundfile python -I voice.py .
python3 -I build.py . ../../src/app/globals.css
python3 -I music.py . mix.wav
node render.js pipe landscape 30 47.5 13.25 | ffmpeg -f image2pipe -framerate 30 -c:v png -i - -i mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ../brag.mp4
node render.js pipe vertical 30 47.5 13.25 | ffmpeg -f image2pipe -framerate 30 -c:v png -i - -i mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ../brag-vertical.mp4
```

## Tools
- **Already on the machine:** ffmpeg 6.1, Playwright and Chromium, Python with numpy, uv.
- **Fetched into `work/node_modules`** (the system and project are untouched): `tailwindcss` and `@tailwindcss/cli` 4.3.5, `tw-animate-css` 1.4.0, `@fontsource-variable/inter-tight` 5.3.0, `lucide-static` 1.87.0.
- **Run through uv** (not installed system-wide): `kokoro-onnx` 0.6.1 and `soundfile`. Kokoro v1.0 model files go into `work/models/`.
