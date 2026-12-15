"use client";

import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AuthField,
  AuthShell,
  FormError,
  GoogleButton,
  OrDivider,
  PasswordChecklist,
  friendlyAuthError,
  safeNext,
} from "@/components/auth/parts";
import { TryFreeLink } from "@/components/auth/TryFree";
import { PillButton } from "@/components/common/PillButton";
import { emailProblem, normalizeEmail, passwordProblem } from "@/lib/credentials";
import { getSupabase } from "@/lib/supabase/client";

export function SignupForm() {
  const router = useRouter();
  // Where to land after signing up: a page that sent them here (a question page's "practise these"), or /setup.
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const loginHref = params.has("next") ? `/login?${new URLSearchParams({ next })}` : "/login";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  // A free-trial user (anonymous sign-in) is turned into an account rather than
  // replaced, so their trial session and report come with them.
  const [trial, setTrial] = useState(false);
  useEffect(() => {
    void getSupabase()
      .auth.getSession()
      .then(({ data }: { data: { session: Session | null } }) => setTrial(data.session?.user.is_anonymous === true));
  }, []);

  if (sentTo) {
    return (
      <AuthShell
        title="check your inbox"
        subtitle={
          trial
            ? `we sent a confirmation link to ${sentTo}. open it on this device, then choose a password. your free sessions come with you.`
            : `we sent a confirmation link to ${sentTo}. open it on this device to finish creating your account.`
        }
        footer={
          <p className="text-[15px] text-foreground/80">
            already confirmed?{" "}
            <Link href={loginHref} className="text-brand hover:brightness-110">
              log in
            </Link>
          </p>
        }
      >
        <button type="button" onClick={() => setSentTo(null)} className="text-[14px] text-subtle hover:text-foreground">
          wrong email? go back
        </button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="create your account"
      subtitle={
        trial
          ? "takes a minute. your free sessions and their reports move into your account."
          : "takes a minute. your sessions and reports are saved to your profile."
      }
      footer={
        <>
          <p className="text-[15px] text-foreground/80">
            already have an account?{" "}
            <Link href={loginHref} className="text-brand hover:brightness-110">
              log in
            </Link>
          </p>
          {!trial && (
            <p className="mt-3 text-[15px]">
              <TryFreeLink />
            </p>
          )}
          <p className="mt-4 text-[13px] text-subtle">
            by signing up you agree to the{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
              privacy policy
            </Link>
            .
          </p>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          const problem = emailProblem(email) ?? passwordProblem(password, email);
          if (problem) return setError(problem);
          setPending(true);
          setError(null);
          const auth = getSupabase().auth;
          const { data: current } = await auth.getSession();
          if (current.session?.user.is_anonymous) {
            // Supabase sets the password only once the email is confirmed, so
            // the link leads to /finish-signup to choose one.
            const finish = `/finish-signup?${new URLSearchParams({ next })}`;
            const { error: err } = await auth.updateUser(
              { email: normalizeEmail(email), data: { name: name.trim() } },
              { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(finish)}` },
            );
            if (err) setError(friendlyAuthError(err));
            else setSentTo(normalizeEmail(email));
            setPending(false);
            return;
          }
          const { data, error: err } = await auth.signUp({
            email: normalizeEmail(email),
            password,
            options: {
              data: { name: name.trim() },
              emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
            },
          });
          if (err) {
            setError(friendlyAuthError(err));
            setPending(false);
            return;
          }
          // With email confirmation on, there's no session until the link is opened.
          if (!data.session) {
            setSentTo(normalizeEmail(email));
            setPending(false);
            return;
          }
          router.replace(next);
          router.refresh();
        }}
      >
        <AuthField
          id="name"
          label="name"
          autoComplete="given-name"
          placeholder="sam"
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <AuthField
          id="email"
          label="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <AuthField
          id="password"
          label="password"
          type="password"
          autoComplete="new-password"
          placeholder="create a strong password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {password && <PasswordChecklist password={password} />}
        {error && <FormError>{error}</FormError>}
        <PillButton type="submit" size="lg" arrow={!pending} disabled={pending} className="mt-1 md:h-[56px]">
          {pending ? "creating your account…" : "create account"}
        </PillButton>
      </form>
      <OrDivider />
      <GoogleButton next={next} link />
    </AuthShell>
  );
}
