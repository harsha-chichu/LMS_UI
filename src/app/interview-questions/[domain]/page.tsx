import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { H2, PageHeading, PracticeCta, QuestionsByDifficulty, QuestionsShell, SECTION, WhatCostsPoints } from "@/components/questions/parts";
import { DOMAINS, TOPICS } from "@/lib/constants";
import { DOMAIN_COPY, QUESTIONS_PATH, domainPath, findDomain, practiceHref, topicPath, topicPhrase } from "@/lib/questions/catalog";
import { publicQuestions } from "@/lib/questions/public";
import type { Domain } from "@/types";

export function generateStaticParams() {
  return DOMAINS.map((d) => ({ domain: d.value }));
}

async function load(params: PageProps<"/interview-questions/[domain]">["params"]) {
  const domain = findDomain((await params).domain)?.value;
  if (!domain) notFound();
  return { domain, questions: await publicQuestions(domain) };
}

export async function generateMetadata({ params }: PageProps<"/interview-questions/[domain]">): Promise<Metadata> {
  const { domain, questions } = await load(params);
  const { phrase } = DOMAIN_COPY[domain];
  return {
    title: `${phrase} interview questions (${questions.length}, easy to hard)`,
    description: `${questions.length} ${phrase} interview questions, from easy to hard, on ${TOPICS[domain].map((t) => topicPhrase(domain, t)).join(", ")}. practise answering out loud and get a score out of 100.`,
    alternates: { canonical: domainPath(domain) },
  };
}

export default async function DomainQuestionsPage({ params }: PageProps<"/interview-questions/[domain]">) {
  const { domain, questions } = await load(params);
  const { phrase, intro, pitfalls } = DOMAIN_COPY[domain];
  const topics = TOPICS[domain] as readonly string[];
  const count = (topic: string) => questions.filter((q) => q.topics.includes(topic)).length;
  const topicTags = (q: { topics: string[] }) =>
    q.topics.filter((t) => topics.includes(t)).map((t) => ({ label: topicPhrase(domain, t), href: topicPath(domain, t) }));

  return (
    <QuestionsShell
      crumbs={[
        { name: "interview questions", href: QUESTIONS_PATH },
        { name: phrase, href: domainPath(domain) },
      ]}
    >
      <PageHeading
        title={`${phrase} interview questions`}
        lead={`${questions.length} questions, easy to hard. ${intro}`}
        cta={{ href: practiceHref(domain), label: "practise these out loud" }}
      />
      <section className={SECTION}>
        <h2 className={H2}>by topic</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {topics.map((topic) => (
            <li key={topic}>
              <Link
                href={topicPath(domain, topic)}
                className="flex h-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface/60 px-4 py-3 text-[15px] hover:border-brand"
              >
                {topicPhrase(domain, topic)}
                <span className="text-[13px] text-subtle tabular-nums">{count(topic)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <QuestionsByDifficulty questions={questions} tags={topicTags} />
      <WhatCostsPoints pitfalls={pitfalls} />
      <OtherDomains current={domain} />
      <PracticeCta
        href={practiceHref(domain)}
        line={`answer ${phrase} questions by voice, get the follow-up a real interviewer would ask, and a suggested answer for each.`}
      />
    </QuestionsShell>
  );
}

function OtherDomains({ current }: { current: Domain }) {
  return (
    <section className={SECTION}>
      <h2 className={H2}>other interview questions</h2>
      <ul className="mt-5 flex flex-wrap gap-2">
        {DOMAINS.filter((d) => d.value !== current).map((d) => (
          <li key={d.value}>
            <Link
              href={domainPath(d.value)}
              className="inline-block rounded-full border border-line px-4 py-2 text-[14px] text-foreground/75 hover:border-brand hover:text-brand"
            >
              {DOMAIN_COPY[d.value].phrase}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
