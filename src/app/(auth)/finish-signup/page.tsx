import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/PasswordForms";

export const metadata: Metadata = { title: "choose a password" };

/** The last step of signing up from a free trial with email: see SignupForm. */
export default function FinishSignupPage() {
  return (
    <Suspense>
      <ResetPasswordForm finishSignup />
    </Suspense>
  );
}
