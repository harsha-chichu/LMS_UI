import { Suspense } from "react";
import { HiveBackdrop } from "@/components/brand/HiveBackdrop";
import { AccentSync } from "@/components/common/AccentSync";
import { AnnouncementBanner } from "@/components/common/AnnouncementBanner";
import { WelcomeDialog } from "@/components/common/WelcomeDialog";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <HiveBackdrop />
      <AccentSync />
      <Suspense fallback={null}>
        <AnnouncementBanner />
      </Suspense>
      <WelcomeDialog />
      {children}
    </div>
  );
}
