"use client";

import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { PillLink } from "@/components/common/PillButton";
import { showSignUpPrompt, useAccessStatus, useSignUpPrompt } from "@/lib/trial/client";

/**
 * Shown when a visitor without an account starts a session after their free
 * ones (a 402 from /api/sessions): signing up is free and lets them keep
 * sessions. The trial sessions and their reports move into the new account.
 */
export function SignUpPrompt({ onClose }: { onClose: () => void }) {
  const path = usePathname();
  const { data: status } = useAccessStatus();
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const total = status?.trialTotal;
  const used = total ? `you've used your ${total} ${total === 1 ? "session" : "sessions"} without an account` : "you've used your sessions without an account";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signup-prompt-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[480px] rounded-t-[20px] border border-line bg-surface-2 p-6 pb-[max(24px,env(safe-area-inset-bottom))] shadow-xl sm:rounded-[20px]"
      >
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          aria-label="close"
          className="absolute top-4 right-4 rounded-full p-1 text-subtle hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
        <h2 id="signup-prompt-title" className="pr-8 text-[22px] font-semibold tracking-tight">
          keep practising, free
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-foreground/80">
          {used}. create a free account to keep going. there&apos;s nothing to pay, and your sessions and reports come with you.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <PillLink href={`/signup?${new URLSearchParams({ next: path || "/setup" })}`} arrow className="h-12 px-6">
            sign up free
          </PillLink>
          <button type="button" onClick={onClose} className="h-12 px-4 text-[15px] text-subtle hover:text-foreground">
            not now
          </button>
        </div>
      </div>
    </div>
  );
}

/** The app-wide sign-up prompt: shown when useStartSession hits the trial limit. In the app layout. */
export function SignUpPromptHost() {
  const open = useSignUpPrompt();
  const path = usePathname();
  // Leaving the page (e.g. to sign up) closes it, so it doesn't greet them on the way back.
  useEffect(() => () => void showSignUpPrompt(false), [path]);
  if (!open) return null;
  return <SignUpPrompt onClose={() => void showSignUpPrompt(false)} />;
}
