import Link from "next/link";
import type { ReactNode } from "react";
import { HiveBackdrop } from "@/components/brand/HiveBackdrop";
import { HexMark, Logo } from "@/components/brand/Logo";
import { PillLink } from "@/components/common/PillButton";
import { NavActions } from "@/components/landing/NavActions";
import { Footer } from "@/components/landing/sections";
import { SITE_URL } from "@/lib/brand";
import { DIFFICULTIES, WEAKNESS_CATEGORIES } from "@/lib/constants";
import { DIFFICULTY_LABEL, type PublicQuestion } from "@/lib/questions/catalog";
import type { WeaknessCategory } from "@/types";

export type Crumb = { name: string; href: string };

/** Shell for the public question pages: the landing nav, breadcrumbs, then the page. */
export function QuestionsShell({ crumbs, children }: { crumbs: Crumb[]; children: ReactNode }) {
  return (
    <div className="relative overflow-x-hidden">
      <HiveBackdrop />
      <div className="relative mx-auto w-full max-w-[860px] px-5 md:px-8 lg:px-0">
        <header className="flex h-16 items-center justify-between gap-3 md:h-20">
          <Logo />
          <nav className="flex items-center gap-3 md:gap-5">
            <NavActions />
          </nav>
        </header>
        <BreadcrumbData crumbs={crumbs} />
        <nav aria-label="breadcrumb" className="mt-4 text-[13px] text-subtle md:mt-8">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {crumbs.map((c, i) => (
              <li key={c.href} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden>/</span>}
                {i === crumbs.length - 1 ? (
                  <span aria-current="page" className="text-foreground/80">{c.name}</span>
                ) : (
                  <Link href={c.href} className="hover:text-foreground">{c.name}</Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <main className="pb-16 md:pb-24">{children}</main>
        <Footer />
      </div>
    </div>
  );
}

/** The breadcrumb trail for search results. */
function BreadcrumbData({ crumbs }: { crumbs: Crumb[] }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${SITE_URL}${c.href}` })),
  };
  // "<" escaped so the data can't close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function PageHeading({ title, lead, cta }: { title: string; lead: ReactNode; cta: { href: string; label: string } }) {
  return (
    <div className="mt-5">
      <h1 className="text-[32px] leading-[1.05] font-semibold tracking-[-0.04em] text-balance md:text-[46px]">{title}</h1>
      <p className="mt-4 max-w-[640px] text-[15px] leading-relaxed text-foreground/70 md:text-[17px]">{lead}</p>
      <PillLink href={cta.href} arrow className="mt-7 h-[50px] px-7">
        {cta.label}
      </PillLink>
    </div>
  );
}

export const SECTION = "mt-12 border-t border-line pt-10 md:mt-16 md:pt-12";
export const H2 = "text-[22px] leading-tight font-semibold tracking-[-0.03em] md:text-[26px]";

/** Questions grouped easy → hard. `tags` adds links under each question (the domain page links its topics). */
export function QuestionsByDifficulty({
  questions,
  tags,
}: {
  questions: PublicQuestion[];
  tags?: (q: PublicQuestion) => { label: string; href: string }[];
}) {
  return DIFFICULTIES.map((difficulty) => {
    const level = questions.filter((q) => q.difficulty === difficulty);
    if (!level.length) return null;
    return (
      <section key={difficulty} className={SECTION}>
        <h2 className={H2}>
          {difficulty} <span className="text-subtle">· {DIFFICULTY_LABEL[difficulty]}</span>
        </h2>
        <p className="mt-2 text-[13px] text-subtle">{level.length} questions</p>
        <ol className="mt-6 flex flex-col">
          {level.map((q, i) => (
            <li key={q.text} className="flex gap-4 border-t border-line py-4 first:border-t-0 md:gap-5">
              <span className="w-6 shrink-0 pt-0.5 text-right text-[13px] text-subtle tabular-nums">{i + 1}</span>
              <div className="min-w-0">
                <p className="text-[15px] leading-relaxed md:text-[16px]">{q.text}</p>
                {tags && (
                  <p className="mt-1.5 flex flex-wrap gap-x-3 text-[13px] text-subtle">
                    {tags(q).map((t) => (
                      <Link key={t.href} href={t.href} className="hover:text-brand">
                        {t.label}
                      </Link>
                    ))}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  });
}

/** How answers are judged, and the habits that cost the most points in this domain. */
export function WhatCostsPoints({ pitfalls }: { pitfalls: WeaknessCategory[] }) {
  return (
    <section className={SECTION}>
      <h2 className={H2}>what a strong answer has</h2>
      <p className="mt-3 max-w-[640px] text-[15px] leading-relaxed text-foreground/70">
        each answer is scored out of 10 for correctness, depth, structure and concrete examples. these are the habits that cost
        the most points here:
      </p>
      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {pitfalls.map((key) => (
          <li key={key} className="rounded-3xl border border-line bg-surface/60 p-5">
            <p className="flex items-center gap-2 text-[16px] font-medium">
              <HexMark className="size-2" />
              {WEAKNESS_CATEGORIES[key].label}
            </p>
            <p className="mt-2 text-[14px] leading-relaxed text-foreground/65">{WEAKNESS_CATEGORIES[key].tip}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Closing call to action. */
export function PracticeCta({ href, line }: { href: string; line: string }) {
  return (
    <section className={`${SECTION} flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between`}>
      <div>
        <h2 className={H2}>reading isn&apos;t practice.</h2>
        <p className="mt-2 max-w-[460px] text-[15px] leading-relaxed text-foreground/70">{line}</p>
      </div>
      <PillLink href={href} arrow className="h-[50px] shrink-0 px-7">
        practise out loud
      </PillLink>
    </section>
  );
}
