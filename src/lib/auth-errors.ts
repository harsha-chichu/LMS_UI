/** The parts of a Supabase AuthError the auth screens look at. */
export type AuthErrorLike = { message?: string; code?: string; status?: number };

/**
 * Turns a Supabase auth error into a short message for the auth screens.
 * The raw error is logged to the browser console, so the real cause is
 * visible in devtools even when the screen shows a friendly line.
 */
export function friendlyAuthError(err: AuthErrorLike) {
  console.warn("[auth]", err.status ?? "", err.code ?? "", err.message ?? "");
  const m = (err.message ?? "").toLowerCase();
  const code = err.code ?? "";

  if (m.includes("invalid login")) return "that email and password don't match.";
  if (m.includes("email not confirmed")) return "confirm your email first — check your inbox for the link.";
  if (m.includes("already registered") || code === "email_exists" || code === "identity_already_exists")
    return "an account with that email already exists — log in instead.";
  if (code === "anonymous_provider_disabled" || m.includes("anonymous sign-ins are disabled"))
    return "starting without an account isn't open right now — sign up (it's free) to practise.";
  if (code === "manual_linking_disabled") return "google sign-up isn't available from a trial yet — use email for now.";
  if (m.includes("provider is not enabled")) return "google sign-in isn't set up yet — use email for now.";

  // Supabase allows one email per address every 60 seconds (resends, double clicks).
  const wait = m.match(/after (\d+) seconds?/);
  if (wait) return `wait ${wait[1]} seconds, then try again.`;
  if (m.includes("rate limit") || code.startsWith("over_")) return "too many attempts — wait a minute and try again.";

  // The mail provider refused or failed: "Error sending recovery email" and friends.
  if (m.includes("error sending")) return "we couldn't send the email just now — try again in a few minutes.";
  // Supabase's built-in mailer only sends to the project's team members.
  if (code === "email_address_not_authorized" || (m.includes("email") && m.includes("not authorized")))
    return "we can't send email to that address yet — try again later.";

  if (m.includes("pwned") || m.includes("known to be weak") || m.includes("easy to guess"))
    return "that password has shown up in a data breach — pick a different one.";
  if (m.includes("password should contain") || m.includes("password should be at least"))
    return "that password is too weak — use upper and lowercase letters, a number and a symbol.";
  if (m.includes("same as the old") || m.includes("different from the old")) return "pick a password you haven't used here before.";
  if (m.includes("password")) return m;
  if (m.includes("email") && (m.includes("invalid") || m.includes("validate")))
    return "enter a valid email address, like you@example.com.";

  // fetch() never reached Supabase: offline, blocked, or the request was cut off.
  if (err.status === 0 || m.includes("failed to fetch") || m.includes("load failed") || m.includes("networkerror"))
    return "can't reach the server — check your connection and try again.";
  if (err.status && err.status >= 500) return "sign-in is having trouble right now — try again in a few minutes.";
  return "something went wrong — try again.";
}
