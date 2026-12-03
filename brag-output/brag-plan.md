# /brag-slim plan: LMS. (interview practice)

## What it is
**One sentence:** interview practice that talks back. You answer real questions out loud, get the follow-up a real interviewer would ask, then a score out of 100 and the answer you should have given.

- **Who it's for:** anyone with an interview coming up, in AI/ML, data science, backend, frontend, system design, behavioral or finance.
- **What sets it apart:** it pushes back. A thin answer gets the probing follow-up before any score. The score is out of 100 (70% what you said, 30% how you said it), and every question comes with a suggested answer.
- **Most striking claim (the app's own copy):** "reading model answers isn't practice."
- **Visual hook:** the real listening screen, with the pulsing orange mic. The live transcript types out the hook line itself: *"say it out loud."*
- **Real flow shown:** listening → question and spoken answer → follow-up → report ring → suggested answer.
- **Share caption:** see `share-copy.txt`.

## Angle
The landing headline is the whole story in three beats: **"say it out loud. get the follow-up. get better."**
Each beat is shown with the real UI. Every other headline comes from the hero copy: "interview practice that talks back", "a score out of 100", "the answer you should have given".

## Tone, format, timing
- **Tone:** `default` (punchy, playful, clean), restrained to match the product's lowercase, black-and-orange voice.
- **Format:** landscape 1920×1080, 30 fps. Laid out at 1200×675 CSS px, rendered at 1.6× so the app's own Tailwind sizes stay true.
- **Length:** 22.0 s, 660 frames.
- **Music:** 120 BPM (one beat = 0.5 s = 15 frames), D major, I–V–vi–IV (D A Bm G). Every cut lands on a beat.

## Visual identity (from `src/app/globals.css`, `src/app/layout.tsx`)
- **Background:** `#000`. Surfaces `#121212` / `#1f1f1f`, lines `#222`, subtle text `#8c8c8c`.
- **Accent:** `--brand: #ff6a00` (the default accent). `--bubble` and `--brand-hot` are derived from it with `color-mix`, as in the app.
- **Type:** Inter Tight, lowercase copy, tight negative tracking on headlines.
- **Reused as-is:** `.landing-glow`, `.landing-grid`, `.text-brand-gradient`, and the `ring-pulse` and caret look.
- **Markup copied** with the same class lists from: `ListeningView`, `LiveDemo`, `session/parts` (`QuestionMeta`, `ProgressBars`, `AnswerBubble`, `FollowUpBlock`), `ScoreRing`, `FeedbackPreview` / `QuestionDetail` (next-time tip, key points), `Logo`, `PillLink`, and the `Hero` facts row.
- **CSS:** compiled with the project's own Tailwind v4 from `globals.css`. The video page is the only content source.
- **Why not render the components directly:** they need the Next.js runtime (`next/link`, client hooks), so their markup is mirrored instead.

## Storyboard (seconds; beat = 0.5 s)

| # | Scene | Time | Beats | On screen | Read time |
|---|---|---|---|---|---|
| 1 | **Hook** | 0.0–2.5 | 0–5 | The real listening screen: `listening · 0:0x`, the question in small type, the pulsing mic (rings on the beat). The live transcript types the hook in big type, one word per eighth note: **"say it out loud."** | 4 words (1.2 s needed); fully on by 0.9 s, held to 2.25 s |
| 2 | **Reveal** | 2.5–6.5 | 5–13 | Hero layout: `LMS.` logo top-left. Headline **"interview practice that talks back."** The session card rises in: `question 3 · ai/ml · medium`, progress bars, the question *"a retrieval-augmented chatbot keeps citing the wrong document. how do you debug it?"* The spoken answer fills the bubble word by word, mic `listening…` | headline 5 words (1.5 s); question 13 words (3.9 s), on screen 2.6–11.5 s |
| 3 | **Highlight 1: the follow-up** | 6.5–11.5 | 13–23 | Headline **"get the follow-up."** The follow-up block slides in with its orange rule: *"using only logs, how would you tell a retrieval failure from a generation failure?"* The reply types under it (texture) | follow-up 14 words (4.2 s); settled by 7.05 s, held to 11.5 s (4.4 s) |
| 4 | **Highlight 2: the score** | 11.5–14.5 | 23–29 | Headline **"then a score out of 100."** The card switches to the report: ring fills 0 → 68 over two beats (12.0–13.0), then `52 → 68 · +16 vs the last try`, then answers 70 · communication 64 · follow-ups 3 | 6 words (1.8 s) |
| 5 | **Highlight 3: the suggested answer** | 14.5–18.0 | 29–36 | Headline **"and the answer you should have given."** The card shows the real `FeedbackPreview` example: `what does an roc curve show?` 7.5 (+2.5), next-time tip, then the four key points popping in on eighth notes | 7 words (2.1 s) |
| 6 | **Punchline / outro** | 18.0–22.0 | 36–44 | Landing glow and grid. `LMS.` pops in, then the three lines one per eighth note: **"say it out loud. get the follow-up. get better."** (gradient on "get better."), then the `start practising →` pill and the facts row: 7 domains · voice or text · follow-ups on thin answers · scored out of 100 | 10 words (3 s); settled by 18.9 s, held 3.1 s |

**Transitions:** staggered, never a plain crossfade. Old content exits (fade and lift, 0.25 s, ending on the cut); new content enters on the cut (fade and rise, 0.3–0.35 s). Inside the card, screens swap the same way `LiveDemo` does. Scenes 1→2 and 5→6 dip through black.

## Sound (one piece, D major, 120 BPM, shared reverb)

| Bars (2 s each) | Chords and parts |
|---|---|
| 1 (0–2) | D. Kick on every beat, offbeat hats, soft pad. The hook words are pluck notes D5 F#5 A5 D6, so the effect *is* the melody |
| 2–8 (2–16) | A Bm G D A Bm G. Clap on 2 and 4, 8th-note bass ducked under the kick, syncopated chord plucks |
| 9 (16–18) | G \| A turnaround |
| 10 (18–20) | D. Outro hit: soft crash and sub. The three headline lines are plucks D5 F#5 A5; the pill gets D6 |
| 11 (20–22) | D rings out. Last kick at 20.0, fade to silence by 22.0 |

**Effects:**
- Soft whooshes swell into each cut (2.5, 6.5, 11.5, 14.5, 18.0).
- Two-note chime A5→D6 when the follow-up arrives (6.75).
- Rising blips on 16ths while the ring fills (12.0–12.875), then a soft D-major bell as the score lands (13.0).
- Pluck blips on the key points (15.25–16.0), notes from the G chord.
- Everything sits under the music. Mastered to about −14 LUFS, true peak −1.5 dB.

## Privacy
- Every name, score and answer on screen comes from the project's own fictional landing examples (`LiveDemo`, `FeedbackPreview`).
- No data from the database, no keys, no hostnames. No real user appears.
- The repo doesn't state a production URL, so the outro ends on the logo and the real `start practising` call to action, with no URL. Add one if you want it.

## Tools
- Already on the machine: ffmpeg 6.1, Playwright and Chromium, Python with numpy.
- Fetched into `work/node_modules` (the system and project are untouched): `tailwindcss` and `@tailwindcss/cli` 4.3.5, `tw-animate-css` 1.4.0, `@fontsource-variable/inter-tight` 5.3.0 (Inter Tight), `lucide-static` 1.87.0 (the app's Lucide icons).
