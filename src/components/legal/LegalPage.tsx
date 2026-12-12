import Link from "next/link";
import type { ReactNode } from "react";
import { HiveBackdrop } from "@/components/brand/HiveBackdrop";
import { Logo } from "@/components/brand/Logo";

/** Shell for the policy pages (privacy, terms, refunds, delivery, contact): logo, title, last-updated date, then sections. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-1 flex-col px-5 md:px-0">
      <HiveBackdrop />
      <header className="flex h-20 items-center md:h-24">
        <Logo />
      </header>
      <main className="pb-24">
        <h1 className="text-[30px] leading-tight font-semibold tracking-[-0.03em]">{title}</h1>
        <p className="mt-2 text-[13px] text-subtle">last updated {updated}</p>
        <div className="mt-10 flex flex-col gap-9">{children}</div>
        <nav className="mt-14 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-6 text-[14px] text-subtle">
          <Link href="/" className="hover:text-foreground">home</Link>
          <Link href="/privacy" className="hover:text-foreground">privacy</Link>
          <Link href="/terms" className="hover:text-foreground">terms</Link>
          <Link href="/refunds" className="hover:text-foreground">refunds</Link>
          <Link href="/delivery" className="hover:text-foreground">delivery</Link>
          <Link href="/contact" className="hover:text-foreground">contact</Link>
        </nav>
      </main>
    </div>
  );
}

/** One titled section. Children are paragraphs or a <List>. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 text-[15px] leading-relaxed text-foreground/75">
      <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function List({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-subtle">{children}</ul>;
}
