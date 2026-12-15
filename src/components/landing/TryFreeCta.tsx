"use client";

import type { ComponentProps } from "react";
import { useStartTrial } from "@/components/auth/TryFree";
import { PillButton } from "@/components/common/PillButton";

/**
 * The landing page's main button ("try for free"): straight into a free session, no account.
 * Someone already signed in just goes to setup.
 */
export function TryFreeCta({ children, className, ...props }: ComponentProps<typeof PillButton>) {
  const { startTrial, pending, error } = useStartTrial();
  return (
    <span className="inline-flex flex-col items-start">
      <PillButton type="button" arrow={!pending} onClick={startTrial} disabled={pending} className={className} {...props}>
        {pending ? "getting it ready…" : children}
      </PillButton>
      {error && (
        <span role="alert" className="mt-2 text-[13px] text-brand">
          {error}
        </span>
      )}
    </span>
  );
}
