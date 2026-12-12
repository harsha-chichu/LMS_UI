# BeePrep — bee prepared.

BeePrep is interview practice that talks back. Pick a domain, answer out loud (or type), get follow-ups when an answer is thin, and finish with a report scored out of 100 (70% answer content, 30% communication). Each question shows what worked, what to improve, your answer and a suggested answer.

**Built with:** Next.js 16 (App Router), Supabase (auth + Postgres), Tailwind CSS v4 and shadcn/ui (Base UI).

**AI services:**
- **Scoring:** the separate **eval agent** ([`harsha-chichu/preppy_eval_agent`](https://github.com/harsha-chichu/preppy_eval_agent), Python, Gemini) decides follow-ups, scores answers, writes the suggested answers and summarises the session.
- **Claude** (Anthropic SDK) is the **backup** scorer when the agent fails, and writes new questions when the question bank can't fill a session.
- **Deepgram** transcribes voice answers live.

## Brand

**BeePrep**, tagline **bee prepared.** Bees get the hive full through small, steady work, and that's the idea here: short daily practice beats cramming. The bee shows up where it fits the product:
- **practice flights:** young bees fly practice loops round the hive before they forage; a session is your practice flight.
- **one cell at a time:** honeycomb visuals (logo, activity heatmap, landing background) and the streak.
- **nectar into honey:** feedback and suggested answers turn raw answers into strong ones.
- **the waggle dance:** bees have to communicate what they found; 30% of the score is how you say it.
- **the hive:** friends and the weekly board, topped by the "queen bee".

Puns stay on brand moments (landing, logo, milestones, celebrations, the hive); functional UI text stays plain, and all copy is lowercase. The name and tagline live in `src/lib/brand.ts`, with the site address (`SITE_URL`) and the title and description search results show; the logo in `src/components/brand/Logo.tsx`; the default honey accent in `src/lib/accent.ts`. The site icon is the bee: `src/app/icon.svg` and `favicon.ico` (16, 32 and 48 px) show the bee alone on black so it reads in a browser tab; `apple-icon.png` (180 px, also the logo in search results' structured data) is the bee inside the honeycomb hexagon, the same as the logo on Google sign-in.

For search engines: `src/app/robots.ts` keeps crawlers out of the signed-in app, `src/app/sitemap.ts` lists the public pages (add new ones there), and the landing page carries structured data (site name, logo, the FAQ) and a canonical link to `https://beeprep.dev`.

**Public question pages** (`/interview-questions`, then one per domain and one per topic, about 50 pages) show the question bank to search engines and visitors. They list active questions with source `seed` (the curated ones and those added in `/admin/questions`), never ones Claude generated mid-session, and refresh daily (`src/lib/questions/public.ts`). Each domain's search phrase, intro and the topic phrases live in `src/lib/questions/catalog.ts`. "practise these" goes to sign-up and then setup with that domain and topic picked (`/setup?domain=…&topic=…`). The build needs `SUPABASE_SERVICE_ROLE_KEY` to fill them; without it the topic pages are empty and return not found.

Older internal names stay on purpose: `lms_*` tables and functions, the `lms-accent` storage key (so saved colours survive), the repo names and past migrations.

## Run it

```bash
npm install
cp .env.example .env.local      # fill in the keys (see "Environment variables")
npm run dev                     # http://localhost:3000
```

Run the eval agent from its own repo, in a second terminal:

```bash
git clone https://github.com/harsha-chichu/preppy_eval_agent
```

```bash
cd preppy_eval_agent && uv run uvicorn server:app --host 127.0.0.1 --port 8000
```

Use the same token on both sides: `EVAL_AGENT_TOKEN` in the agent's `.env` and in this app's `.env.local`. Point `EVAL_AGENT_URL` at the agent (`http://127.0.0.1:8000` locally). Without an agent the app still works, with Claude scoring everything.

## Environment variables

Set them in `.env.local` locally and in Vercel → Settings → Environment Variables in production, then redeploy. Never prefix a secret with `NEXT_PUBLIC_`. `/admin/system` shows which are set (names only).

| Variable | Needed? | What it's for | Without it |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL | nothing works |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `…_PUBLISHABLE_KEY`) | yes | browser and server Supabase clients | nothing works |
| `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`) | yes | server-only writes (sessions, admin, logs) | sessions can't be saved |
| `EVAL_AGENT_URL`, `EVAL_AGENT_TOKEN` | recommended | the eval agent (main scorer) | Claude scores everything |
| `ANTHROPIC_API_KEY` | recommended | backup scoring, follow-ups and summaries; new questions for custom topics | no backup when the agent fails (answers end up "not scored"); custom topics get existing bank questions instead of new ones |
| `DEEPGRAM_API_KEY` | optional | live transcription | browser speech recognition (Chrome, Edge, Safari) |
| `ADMIN_EMAILS` | for `/admin` | comma-separated admin emails | only profiles with `role = 'admin'` can open `/admin` |
| `ADMIN_MFA_REQUIRED` | optional | `false` turns off admin two-factor sign-in (local dev only) | 2FA required |
| `CRON_SECRET` | for alerts | lets the Supabase schedule call `/api/cron/tick` | no alerts or budget alerts |
| `RESEND_API_KEY`, `EMAIL_FROM` | optional | email alerts and `/admin/email` (needs a domain verified in Resend) | no email |
| `ALERT_EMAILS` | optional | who gets alert emails | alerts go to `ADMIN_EMAILS` |
| `ALERT_WEBHOOK_URL` | optional | Slack or Discord channel for alerts | no chat alerts |
| `NEXT_PUBLIC_APP_URL` | optional | links in emails and alerts | relative links |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | for payments | Razorpay orders and checkout (test keys `rzp_test_…` first) | the paywall still shows after the free sessions, but buying is off |
| `RAZORPAY_WEBHOOK_SECRET` | for payments | checks Razorpay webhooks, which add the pass when a buyer closes the tab before checkout reports back | passes only come from checkout's own callback |

## One-time Supabase setup
1. **SQL editor:** run every file in `supabase/migrations/`, in order (`0001` … `0020`).
   - The early ones create profiles, sessions, the question bank and their policies.
   - `0014` and `0015` add the admin dashboard.
   - `0016` adds new sign-up alerts and the welcome note.
   - `0017` adds alerts for admin sign-ins and new admin authenticators.
   - `0020` adds the free trial and paid passes (see "Free sessions and plans").
   - Existing tables are untouched.
2. **Service key:** copy the service_role key into `SUPABASE_SERVICE_ROLE_KEY`.
3. **Authentication → URL configuration:**
   - site URL: `https://beeprep.dev` (`http://localhost:3000` for a local-only project)
   - redirect URLs: `https://beeprep.dev/**` and `http://localhost:3000/**`
4. **Authentication → Providers → Google:** enable it, then paste the client id and secret from Google Cloud. The authorised redirect URI is `https://<project>.supabase.co/auth/v1/callback`. On the Google consent screen (Google Auth Platform → Branding), set the home page to `https://beeprep.dev`, the privacy policy to `https://beeprep.dev/privacy`, the terms to `https://beeprep.dev/terms`, and add `beeprep.dev` under authorised domains. Then publish the app (Audience → Publish app); while it's in Testing, only listed test users can sign in.
5. **Authentication → Emails → SMTP settings:** turn on custom SMTP. Supabase's built-in mailer is for testing only: it sends just a few emails an hour, and only to your Supabase team's addresses, so sign-up confirmations and password resets fail for real users. With Resend: host `smtp.resend.com`, port `465`, username `resend`, password = a Resend API key, sender = an address on your Resend-verified domain (same as `EMAIL_FROM`).
6. **For `/admin`:** follow "Admin dashboard → Setup" below (2FA and the health-check schedule).
7. **For the free trial:** Authentication → Sign In / Providers → turn on **Allow anonymous sign-ins**, and **Allow manual linking** (so a trial user can sign up with Google and keep their session). Under Authentication → Rate limits, keep anonymous sign-ins low (e.g. 10 an hour per IP): each one is a free session.

## How it works

**How questions are picked**
- Questions come from a bank in Supabase (`lms_questions`, seeded by `supabase/migrations/0006_seed_question_bank.sql`), not generated per session. When a session completes, each bank question's score is recorded in `lms_question_attempts`.
- Sessions adapt to the user (`src/lib/questions/pick.ts`): about 60% from topics they haven't mastered, 25% questions they've never seen, 15% review of mastered topics not practised for 3 weeks. A topic is mastered after 2+ answers averaging 8/10 over the last 3. Questions from the last 5 sessions never repeat. Thresholds live in `ADAPTIVE` in `src/lib/constants.ts`.
- Only when the bank can't fill a session (a custom topic, or everything mastered) does Claude write new questions; they're saved to the bank for everyone. Duplicates are skipped, and generated questions that most people skip are retired automatically.
- Follow-ups are still generated live from the user's answer.
- The profile shows each user's weak and mastered topics.

**How voice answers are transcribed**
- With `DEEPGRAM_API_KEY` set, mic audio streams to Deepgram (nova-3) and words appear live as the user speaks (`src/hooks/deepgram.ts`). The browser gets a 60-second token from `/api/speech/token`; the key never leaves the server. The token is fetched while the question is on screen, so tapping the mic doesn't wait on the server. Audio is captured as soon as the mic opens and queued until the socket is ready, so the first words aren't lost. The browser console logs how long each step took (`[voice] token … · mic … · socket … · first words …`). Technical words from the question and the session's topics are sent as keyterms so names like `useEffect` or `OAuth` come out right.
- Without the key, or if Deepgram can't be reached, it falls back to the browser's own speech recognition (Chrome, Edge, Safari).
- Either way, the transcript lands in the answer box to fix before it's sent.

**How scoring works**
For each answer, in this order:
1. **Eval agent.** The answer (with the recording, for voice) goes to the eval agent. It replies as soon as it has decided whether to ask a follow-up. Scoring then continues in the background (score, feedback, strengths and weaknesses, suggested answer and key points, delivery scores for voice) and is collected when the session finishes.
2. **Claude.** If the agent is down or errors, Claude scores instead (`src/lib/llm/`).
3. **Not scored.** If both fail, the answer is kept and retried when the session finishes. If it still can't be scored, the report marks it "not scored" and leaves it out of the average. Admins can **re-score** it later from `/admin/sessions`.

More details:
- The session summary also comes from the agent first, then Claude, then a plain fallback text.
- The report weights answers 70% and communication 30%. With recorded audio, the agent's grammar, pronunciation, fluency and clarity scores are blended into communication.
- The agent keeps state in memory. Restarting it mid-session drops in-flight evaluations; the fallback covers them.
- API routes require a signed-in user. Routes that cost money are rate-limited per user (defaults in `src/lib/limits.ts`, editable in `/admin/system`): 30 sessions a day, 120 transcription tokens and 300 answers an hour, 20 feedback messages a day, 20 checkouts an hour. A free-trial (anonymous) sign-in counts as signed in for practising. Counters live in Postgres (`lms_rate_limit`) and are taken atomically.
- Saving an answer is a compare-and-set on that question (`lms_save_result_guarded`). A double submit or a second tab gets a 409 instead of overwriting the first answer.
- Users can read their own sessions but not write them. Only the API routes write them, with the service-role key, so scores on the friends leaderboard can't be edited from the browser.
- New sessions can be blocked by maintenance mode, "pause new sessions" or the daily AI budget (all in `/admin/system`). Everything else keeps working.

## Checks

```bash
npm run lint
npm run typecheck   # generates Next's route types, then tsc
npm test            # vitest
npm run build
```

CI (`.github/workflows/ci.yml`) runs all of these on every pull request, plus `npm audit` for production dependencies and a job that applies every migration to a fresh Postgres.

**Region:** API routes run in Vercel's Seoul region (`icn1`, set in `vercel.json`), next to the Supabase project (ap-northeast-2). Each answer makes several sequential Supabase calls plus one to the eval agent (Singapore), so a far-away region adds a round trip to each. Move it if the database moves.

**Deploying a new migration:** run it in Supabase *before* deploying the code that uses it. Without `0014` and `0015`, the app keeps working, but `/admin` shows errors, and usage and server errors aren't recorded. Without `0016`, new users get no welcome note and you get no sign-up alerts.

## Free sessions and plans

- **Without an account:** one free session. The landing page's "try a free session" signs the visitor in anonymously (a Supabase anonymous user, `is_anonymous`) and opens setup. They can practise and see the report; profile, friends, settings and feedback ask them to sign up (`src/proxy.ts`, `requireMember` in `src/lib/auth.ts`).
- **After signing up:** 5 more, so 6 in all. Signing up converts the same user (`updateUser` with the email, then a password at `/finish-signup` once it's confirmed; `linkIdentity` for Google), so the trial session and its report stay theirs. Someone who signs up without trying first also gets 6. A trial user who logs in to an existing account instead leaves the trial session behind.
- **Then:** starting a session answers `402` and the app shows the plans: a **1 week** and a **1 month** pass, unlimited sessions for that long (the 30-a-day rate limit still applies). A pass is a one-time Razorpay payment and never renews; buying another while one is running adds it on after.
- **What counts:** a session counts when it starts, except one closed with no answer or skip. Admins and support never hit the paywall.
- **Settings:** prices, pass lengths and the two free-session numbers are in `/admin/system` (defaults in `src/lib/billing/plans.ts`: ₹99 a week, ₹299 a month, 1 + 5 free). `/admin/users/[id]` shows a user's passes and payments and can grant a pass or end one (refunds themselves happen in the Razorpay dashboard). `/admin` shows trials, trial → sign-up, revenue and active passes.
- **How it's enforced:** `POST /api/sessions` checks before picking questions, then inserts through `lms_create_session_guarded`, which re-checks under a per-user lock, so two tabs can't both take the last free session. Trial users have no `lms_profiles` row until they sign up, which keeps them out of user counts, the funnel and email audiences.

**Payments (Razorpay Orders + Standard Checkout):**
1. `POST /api/billing/orders` creates an order at the server's price and a `lms_payments` row.
2. The browser opens Razorpay Checkout (`src/lib/billing/client.ts`).
3. On success, `POST /api/billing/verify` checks the signature (HMAC of `order_id|payment_id`) and calls `lms_activate_pass`.
4. `POST /api/billing/webhook` does the same for `payment.captured` / `order.paid` (and records `payment.failed`), so a closed tab still gets its pass. Activation is idempotent: whichever arrives first adds the pass.

Errors: a forged or mismatched signature, or missing fields, get 400 and nothing is marked paid. If Razorpay rejects the keys (its 401), the buyer sees "payments aren't set up correctly" (500) and `/admin/errors` logs it; with no keys set, "payments aren't open yet" (503). In the browser, closing Checkout is silent, but closing it after a failed attempt (`payment.failed`) shows the bank's reason under the plans.

**Razorpay setup:**
1. Dashboard → Account & Settings → API keys: put the key id and secret in `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (test mode first): in `.env.local` locally (gitignored) and in Vercel. The browser gets the key id from the order response; the secret never leaves the server.
2. Dashboard → Webhooks → add `https://beeprep.dev/api/billing/webhook` with events `payment.captured`, `order.paid` and `payment.failed`, and a secret; put it in `RAZORPAY_WEBHOOK_SECRET`.
3. Payment capture: automatic (Account & Settings → Payment capture).
4. Test with card `4111 1111 1111 1111` (any future expiry and CVV) or UPI `success@razorpay`; UPI `failure@razorpay` tries a failed payment. Then switch to live keys and a live webhook.
5. Going live, Razorpay reviews the site. Give it: `/terms`, `/privacy`, `/refunds` (cancellation and refund policy), `/delivery` (shipping and delivery), `/contact` and `/plans` (prices). The policy pages share `src/components/legal/LegalPage.tsx`; `/contact` shows only the email, so add an address or phone there if Razorpay asks.

**Handling a refund request** (policy at `/refunds`: full refund within 7 days of paying if no session was started on that pass; payment errors always):
1. Open the user's page in `/admin/users`: check the payment date and whether any session started after that pass began.
2. Refund it in the Razorpay dashboard: Transactions → Payments → the payment → Refund.
3. Click "end pass" on the user's page. It ends all of their passes, so if they're refunding a queued second pass while the first is still running, grant the rest of the first back with "grant pass". The payment stays marked as paid in `lms_payments`; Razorpay's dashboard is the record of the refund.

## Admin dashboard (`/admin`)

**Setup (once):**
1. Run `supabase/migrations/0014_admin.sql`, then `0015_admin_more.sql` and `0016_welcome.sql`, in the Supabase SQL editor *before* deploying.
2. In Vercel (Project → Settings → Environment Variables) and `.env.local`, set:
   - `ADMIN_EMAILS`: comma-separated admin emails. Those accounts are always admins. Emails live in env only, never in the repo.
   - `CRON_SECRET`: a long random string, for the scheduled health check.
   - Optional: `RESEND_API_KEY` + `EMAIL_FROM` (email alerts and `/admin/email`), `ALERT_EMAILS`, `ALERT_WEBHOOK_URL` (Slack or Discord), `NEXT_PUBLIC_APP_URL` (links in emails).
3. **Two-factor sign-in:** in Supabase → Authentication → Multi-factor, make sure TOTP (authenticator app) is enabled. Every admin is asked to set it up at `/admin-mfa` the first time, then to enter a code once per sign-in. `ADMIN_MFA_REQUIRED=false` turns this off (local development only). You get an alert (same channels as other alerts) each time someone signs in to `/admin` with two-factor, and the first time the app sees a new authenticator on an admin account (needs migration `0017`). Right after deploying `0017`, expect one "new authenticator" alert per existing admin.
4. **Schedule the health check:** run the commented `cron.schedule` block at the top of `0015_admin_more.sql` once in the SQL editor, with your app URL and `CRON_SECRET`. Supabase then calls `/api/cron/tick` every 10 minutes. This works on any Vercel plan.
5. Redeploy.

**Roles:** `ADMIN_EMAILS` and `role = 'admin'` get full access. `role = 'support'` can see everything but change nothing (no buttons, 403 from write APIs; CSV/JSON exports are allowed). Set roles from `/admin/users/[id]`. Admins and support get an "open admin dashboard" link in settings.

**Pages:**

| Route | What it does |
|---|---|
| `/admin` | KPIs, daily trends, sign-up funnel (signed up → started → finished → came back), sessions by domain, weekly retention, and everything needing attention (open alerts, unscored answers, new errors, new feedback, stuck sessions) |
| `/admin/ai` | Claude, eval agent and Deepgram calls, failures and latency per operation; estimated Claude cost (`src/lib/admin/pricing.ts`); agent vs fallback vs not-scored share; score distribution |
| `/admin/errors` | Server errors grouped by kind (count, users affected, first/last seen, recent stack traces). Recorded from API routes and from `src/instrumentation.ts` for anything uncaught |
| `/admin/alerts` | Open alerts and history, thresholds, delivery status, "send test alert". The 10-minute check alerts on AI failure rate, eval agent down, stuck sessions, new kinds of error and budget (80% / 100%), and again when each recovers (one message per incident) |
| `/admin/system` | Live checks, configuration, DB size, busiest rate-limit buckets, **plan prices** and **free sessions**. Switches: **maintenance mode** (banner + no new sessions), **pause new sessions**. **Daily AI budget**: new sessions pause once today's estimated Claude spend reaches it. **Rate limits** editable without a deploy |
| `/admin/users` | Search, sort, CSV export. Detail page: stats, sessions, feedback, AI usage; suspend, roles (admin / support), temporary rate-limit override, reset progress, delete account, JSON data export |
| `/admin/sessions` | Filter by status (including stuck, "has unscored answers" and "missing suggested answers"), domain and level. Viewer with every answer, follow-up, evaluation, suggested answer and scoring error. **Add suggested answers** where the scorer left them out (score and feedback stay the same). **Re-score** unscored answers with the eval agent, Claude as backup (rebuilds the report and per-question stats); force-abandon stuck sessions |
| `/admin/feedback` | Inbox with new / triaged / resolved status, private notes, CSV export |
| `/admin/email` | Email users through Resend: people who said ok to contact, inactive for N days, everyone, or one user. Preview recipients first; opted-out users are skipped; every send is logged |
| `/admin/welcome` | The welcome note new users see once as a popup after signing up, and get by email (`{name}` becomes their first name). Off until you write it and switch it on. Also lists recent sign-ups; you're alerted on each one through the usual alert channels (`ALERT_EMAILS`/`ADMIN_EMAILS` and `ALERT_WEBHOOK_URL`) |
| `/admin/announcements` | Banners shown at the top of the app, with an optional end time |
| `/admin/questions` | Bank browser with stats; add, edit, retire/restore; **CSV import** (checked first, duplicates skipped); coverage per domain and level; CSV export |
| `/admin/quality` | Spot-check random scored answers (fair / too high / too low) with a summary by domain and scorer; weakest and strongest topics across all users, with "add question" for a topic |
| `/admin/audit` | Every admin action: who, what, when |
| `/admin/search` | The search box in the header: users, sessions and questions; a pasted id opens it directly |

**Security:** each admin page and `/api/admin/*` route checks access, role and two-factor sign-in on the server (`src/lib/admin/guard.ts`). Admin data is read with the service-role key, server-side only, through `lms_admin_*` functions only the service role can call. Users can't change their own role or suspension (a trigger rejects it). Every write is logged to `lms_admin_audit`. You can't suspend, demote or delete your own account from the dashboard.

**Recorded by the app:** Claude, eval-agent and Deepgram calls (`lms_usage_events`, since 0014) and server errors (`lms_error_events`, since 0015). Both are written after the response is sent, and a failed write never affects the user.

**Users' side:** settings has a "product emails" switch (`lms_profiles.email_opt_out`). Rate limits resolve as: the user's unexpired override, then the admin setting, then the default in `src/lib/limits.ts`. They're cached for a minute per server instance.

## Screens

| Route | What it is |
|---|---|
| `/` | Landing |
| `/plans` | Free sessions and the passes; buy one when signed in |
| `/setup` | Session setup |
| `/session/[id]` | Listening · follow-up · text mode (resumes after refresh) |
| `/report/[id]` | Final report: per question, what worked / to improve, then your answer next to the suggested answer |
| `/profile`, `/friends`, `/settings` | Progress, friends, preferences |
| `/admin/*` | Admin dashboard (see above) |
| `/admin-mfa` | Two-factor sign-in for admins |

Plus `/login`, `/signup`, `/finish-signup`, `/forgot-password`, `/reset-password`. Everything except the landing page, `/plans`, the question pages and auth screens requires sign-in (`src/proxy.ts`); a free-trial user may open `/setup`, `/session` and `/report` only.

## Troubleshooting

| What you see | Why | Fix |
|---|---|---|
| Re-score or scoring error `claude: 401 … invalid x-api-key`; `/admin/system` shows Claude **key rejected** | `ANTHROPIC_API_KEY` is missing or wrong. Claude is only the backup, so this shows up when the eval agent also fails | Put a valid key from console.anthropic.com in Vercel, then redeploy |
| Answers "not scored" | The eval agent and Claude both failed at the time (the reason is on the session in `/admin/sessions`) | Fix the cause, then use **re-score** on the session |
| No "suggested answer" in a report, mostly on questions with follow-ups | The eval agent returned a score without one. Fixed in `preppy_eval_agent`, where the suggested answer is now required | Redeploy the agent. For existing reports, go to `/admin/sessions` → "missing suggested answers" → **add suggested answers** (scores don't change) |
| No alerts arrive | The scheduled check isn't running | Set `CRON_SECRET`, run the `cron.schedule` block from `0015` once, then check `select status_code, created from net._http_response order by created desc limit 5;` (401 = wrong secret, 503 = not set or not redeployed, 404 = wrong URL) |
| "send reset link" or sign-up says "we couldn't send the email" or "something went wrong" | Supabase couldn't send the email. The browser console shows the raw error (`[auth] 500 … Error sending recovery email`), and so does Supabase → Logs → Auth | Set up custom SMTP ("One-time Supabase setup", step 5). If it's already set up, check the SMTP password (Resend API key) and that the sender's domain is verified |
| `/admin-mfa` can't show a QR code | TOTP is off in Supabase | Supabase → Authentication → Multi-factor → enable authenticator app (TOTP). It's free; only SMS is paid |
| Locked out of `/admin` (lost authenticator) | 2FA is required | Temporarily set `ADMIN_MFA_REQUIRED=false`, redeploy, set up 2FA again, then remove it |
| A page in `/admin` shows "This page couldn't load" | A server error | `/admin/errors` lists it with the stack trace, and so do the Vercel logs |

## Where things live

```
src/
├─ app/
│  ├─ (app)/               signed-in user screens (setup, profile, report, friends, settings)
│  ├─ (admin)/admin/       admin dashboard pages
│  ├─ (admin-mfa)/         two-factor sign-in for admins
│  └─ api/
│     ├─ sessions/*        start, answers, skip, complete, abandon
│     ├─ admin/*           admin actions (every route checks access + 2FA)
│     └─ cron/tick         scheduled health check (alerts)
├─ instrumentation.ts      records uncaught server errors for /admin/errors
├─ proxy.ts                Supabase session refresh + route gating (Next 16's "middleware")
├─ components/             brand (logo), auth, landing, setup, session, report, profile, admin, common, ui (shadcn)
├─ hooks/                  speech recognition, audio recorder, session state machine, timer
├─ lib/
│  ├─ admin/               guard (roles, 2FA), audit log, usage + error logging, alerts, budget, CSV, dashboard queries
│  ├─ billing/             free sessions + paywall rule, plans, Razorpay orders and signatures, checkout
│  ├─ agent/               HTTP client + mapping for the eval agent
│  ├─ sessions/            per-question scoring engine (agent → Claude), re-scoring, persistence
│  ├─ llm/                 Claude client, prompts, schemas
│  ├─ supabase/            browser + server clients
│  ├─ limits.ts            rate-limit defaults
│  ├─ scoring.ts           report assembly + 70/30 weighting
│  └─ stats.ts             streaks, heatmap, trend
└─ types/
supabase/migrations/       database schema (run in order)
```

The eval agent lives in its own repo, [`harsha-chichu/preppy_eval_agent`](https://github.com/harsha-chichu/preppy_eval_agent).
