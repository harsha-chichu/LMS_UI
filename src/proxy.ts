import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/redirect";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

// /admin is only checked for sign-in here; the admin check itself runs on the server for every page and API.
const PROTECTED = ["/setup", "/session", "/report", "/profile", "/settings", "/friends", "/reset-password", "/finish-signup", "/admin", "/admin-mfa"];
const AUTH_ONLY_SIGNED_OUT = ["/login", "/signup"];
// Free-trial users (anonymous sign-in, no account yet) may only practise: these
// need an account, so they're sent to sign up. /login and /signup stay open to them.
const MEMBERS_ONLY = ["/profile", "/settings", "/friends", "/reset-password", "/finish-signup", "/admin", "/admin-mfa"];

const matches = (path: string, prefixes: string[]) =>
  prefixes.some((p) => path === p || path.startsWith(`${p}/`));

/** Refreshes the Supabase session cookie and gates app routes. */
export async function proxy(request: NextRequest) {
  // A sign-in whose return address isn't on Supabase's allow list comes back
  // to the Site URL as /?code=…; hand it to the callback instead of dropping it.
  if (request.nextUrl.pathname === "/" && request.nextUrl.searchParams.has("code")) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // getClaims() verifies the JWT; don't trust getSession() here.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const anonymous = signedIn && data?.claims?.is_anonymous === true;
  const path = request.nextUrl.pathname;

  if (!signedIn && matches(path, PROTECTED)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return redirectWithCookies(url, response);
  }

  if (anonymous && matches(path, MEMBERS_ONLY)) {
    const url = request.nextUrl.clone();
    url.pathname = "/signup";
    url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return redirectWithCookies(url, response);
  }

  if (signedIn && !anonymous && matches(path, AUTH_ONLY_SIGNED_OUT)) {
    // Already signed in: go where the link meant to (?next=), else /setup.
    const url = new URL(safeNext(request.nextUrl.searchParams.get("next")), request.nextUrl.origin);
    return redirectWithCookies(url, response);
  }

  return response;
}

function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = {
  matcher: ["/((?!api|auth/callback|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
