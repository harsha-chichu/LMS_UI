import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { H2, PageHeading, PracticeCta, QuestionsByDifficulty, QuestionsShell, SECTION, WhatCostsPoints } from "@/components/questions/parts";
import { TOPICS } from "@/lib/constants";
import {
  ALL_TOPIC_PAGES,
  DOMAIN_COPY,
  QUESTIONS_PATH,
  domainPath,
  findDomain,
  findTopic,
  practiceHref,
  topicPath,
  topicPhrase,
  topicSlug,
} from "@/lib/questions/catalog";
import { publicQuestions } from "@/lib/questions/public";

type Props = PageProps<"/interview-questions/[domain]/[topic]">;

export function generateStaticParams() {
  return ALL_TOPIC_PAGES.map(({ domain, topic }) => ({ domain, topic: topicSlug(topic) }));
}

async function load(params: Props["params"]) {
  const { domain: domainSlug, topic: slug } = await params;
  const domain = findDomain(domainSlug)?.value;
  const topic = domain && findTopic(domain, slug);
  if (!domain || !topic) notFound();
  const questions = (await publicQuestions(domain)).filter((q) => q.topics.includes(topic));
  return { domain, topic, questions };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { domain, topic, questions } = await load(params);
  const phrase = topicPhrase(domain, topic);
  return {
    title: `${phrase} interview questions (${questions.length}, easy to hard)`,
    description: `${questions.length} ${phrase} interview questions for ${DOMAIN_COPY[domain].phrase} interviews, from easy to hard. practise answering out loud, get the follow-up, and see a suggested answer.`,
    alternates: { canonical: topicPath(domain, topic) },
  };
}

export default async function TopicQuestionsPage({ params }: Props) {
  const { domain, topic, questions } = await load(params);
  // An empty page helps no one; only a build without the bank gets here.
  if (!questions.length) notFound();
  const phrase = topicPhrase(domain, topic);
  const domainPhrase = DOMAIN_COPY[domain].phrase;
  const practice = practiceHref(domain, topic);

  return (
    <QuestionsShell
      crumbs={[
        { name: "interview questions", href: QUESTIONS_PATH },
        { name: domainPhrase, href: domainPath(domain) },
        { name: phrase, href: topicPath(domain, topic) },
      ]}
    >
      <PageHeading
        title={`${phrase} interview questions`}
        lead={`${questions.length} ${phrase} questions asked in ${domainPhrase} interviews, from fundamentals to the hard follow-ups. read them, then practise answering out loud: you get the probing follow-up on a thin answer, a score, and the answer you should have given.`}
        cta={{ href: practice, label: "practise these out loud" }}
      />
      <QuestionsByDifficulty questions={questions} />
      <WhatCostsPoints pitfalls={DOMAIN_COPY[domain].pitfalls} />
      <section className={SECTION}>
        <h2 className={H2}>more {domainPhrase} topics</h2>
        <ul className="mt-5 flex flex-wrap gap-2">
          {TOPICS[domain]
            .filter((t) => t !== topic)
            .map((t) => (
              <li key={t}>
                <Link
                  href={topicPath(domain, t)}
                  className="inline-block rounded-full border border-line px-4 py-2 text-[14px] text-foreground/75 hover:border-brand hover:text-brand"
                >
                  {topicPhrase(domain, t)}
                </Link>
              </li>
            ))}
          <li>
            <Link href={domainPath(domain)} className="inline-block px-2 py-2 text-[14px] text-brand hover:brightness-110">
              all {domainPhrase} questions →
            </Link>
          </li>
        </ul>
      </section>
      <PracticeCta href={practice} line={`a few ${phrase} questions a day, answered out loud, beat a weekend of reading.`} />
    </QuestionsShell>
  );
}
