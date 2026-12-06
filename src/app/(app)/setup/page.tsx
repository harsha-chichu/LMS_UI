import type { Metadata } from "next";
import { SetupScreen } from "@/components/setup/SetupScreen";

export const metadata: Metadata = { title: "practice" };

export default function SetupPage() {
  return <SetupScreen />;
}
