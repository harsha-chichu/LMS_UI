import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/PasswordForms";

export const metadata: Metadata = { title: "reset password" };

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
