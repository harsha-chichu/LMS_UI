import { logServerError } from "@/lib/admin/errors";
import { recordUsage } from "@/lib/admin/usage";
import { requireUser } from "@/lib/auth";
import { rateLimited, takeRateLimit } from "@/lib/rate-limit";

const GRANT_URL = "https://api.deepgram.com/v1/auth/grant";

/**
 * Mints a short-lived Deepgram token so the browser can open a live
 * transcription socket without ever seeing DEEPGRAM_API_KEY. The token only
 * has to be valid when the socket opens; the connection outlives it.
 * 404 when Deepgram isn't configured: the client falls back to the browser's
 * own speech recognition.
 */
export async function POST() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const key = process.env.DEEPGRAM_API_KEY;
  if (!key) return Response.json({ error: "live transcription isn't set up" }, { status: 404 });

  let started = 0;
  // Only failures after the rate-limit check count as failed grants in the usage log, as before.
  let checked = false;
  try {
    // Each token opens a socket billed to our Deepgram account, so cap them per user.
    // A refusal makes the client fall back to the browser's own speech recognition.
    // The grant runs alongside the check (minting a token is free; only sockets are
    // billed) and is thrown away on a refusal, to save a round trip.
    started = Date.now();
    const grant = fetch(GRANT_URL, {
      method: "POST",
      headers: { authorization: `Token ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ ttl_seconds: 60 }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    // Handled below; this only stops an unawaited rejection when the check refuses or throws.
    grant.catch(() => {});
    if (!(await takeRateLimit(auth.user.id, "speechToken"))) return rateLimited();
    checked = true;
    const res = await grant;
    if (!res.ok) throw new Error(`deepgram grant failed: ${res.status}`);
    const { access_token } = (await res.json()) as { access_token?: string };
    if (!access_token) throw new Error("deepgram grant returned no token");
    recordUsage({ kind: "deepgram", operation: "grant", ok: true, latencyMs: Date.now() - started, userId: auth.user.id });
    return Response.json({ token: access_token }, { headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error(err);
    logServerError("speech-api", err, { route: "/api/speech/token", userId: auth.user.id });
    if (checked) {
      recordUsage({
        kind: "deepgram",
        operation: "grant",
        ok: false,
        latencyMs: Date.now() - started,
        userId: auth.user.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
    return Response.json({ error: "couldn't reach the transcription service" }, { status: 502 });
  }
}
