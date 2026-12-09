import type { Metadata } from "next";
import { RestingBee } from "@/components/brand/Bee";
import { HiveBackdrop } from "@/components/brand/HiveBackdrop";
import { Logo } from "@/components/brand/Logo";
import { PillLink } from "@/components/common/PillButton";

export const metadata: Metadata = { title: "not found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col px-5 md:px-0">
      <HiveBackdrop />
      <header className="flex h-20 items-center md:h-24">
        <Logo />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-4 pb-24 text-center">
        <RestingBee className="scale-125" />
        <h1 className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.03em]">this cell is empty.</h1>
        <p className="max-w-[340px] text-[15px] text-foreground/70">the page you&apos;re after isn&apos;t in this hive. it may have moved, or the link is off.</p>
        <PillLink href="/" size="sm" arrow className="mt-2">
          back home
        </PillLink>
      </main>
    </div>
  );
}
