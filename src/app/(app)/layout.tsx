import { Suspense } from "react";
import { SignUpPromptHost } from "@/components/auth/SignUpPrompt";
import { YourHive } from "@/components/brand/YourHive";
import { AccentSync } from "@/components/common/AccentSync";
import { AnnouncementBanner } from "@/components/common/AnnouncementBanner";
import { WelcomeDialog } from "@/components/common/WelcomeDialog";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <YourHive />
      <AccentSync />
      <Suspense fallback={null}>
        <AnnouncementBanner />
      </Suspense>
      <WelcomeDialog />
      <Suspense fallback={null}>
        <SignUpPromptHost />
      </Suspense>
      {children}
    </div>
  );
}
