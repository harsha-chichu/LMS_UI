import type { Metadata } from "next";
import Link from "next/link";
import { H2, PageHeading, PracticeCta, QuestionsShell, SECTION } from "@/components/questions/parts";
import { DOMAINS, TOPICS } from "@/lib/constants";
import { DOMAIN_COPY, QUESTIONS_PATH, domainPath, topicPath, topicPhrase } from "@/lib/questions/catalog";
import { publicQuestions } from "@/lib/questions/public";

export const metadata: Metadata = {
  title: "interview questions to practise out loud",
  description:
    "hundreds of interview questions for ai/ml, data science, backend, frontend, system design, behavioral and finance interviews, sorted by topic and difficulty. practise them out loud with ai feedback.",
  alternates: { canonical: QUESTIONS_PATH },
};

export default async function InterviewQuestionsPage() {
  const counts = await Promise.all(DOMAINS.map((d) => publicQuestions(d.value).then((qs) => qs.length)));
  const total = counts.reduce((a, b) => a + b, 0);

  return (
    <QuestionsShell crumbs={[{ name: "interview questions", href: QUESTIONS_PATH }]}>
      <PageHeading
        title="interview questions to practise out loud"
        lead={`${total} real interview questions across seven domains, sorted by topic and from easy to hard. read them here, then answer them out loud and get the follow-up and a score.`}
        cta={{ href: "/signup", label: "start practising" }}
      />
      <ul className={`${SECTION} grid gap-5 md:grid-cols-2`}>
        {DOMAINS.map((d, i) => (
          <li key={d.value} className="rounded-3xl border border-line bg-surface/60 p-6">
            <h2 className={H2}>
              <Link href={domainPath(d.value)} className="hover:text-brand">
                {DOMAIN_COPY[d.value].phrase} interview questions
              </Link>
            </h2>
            <p className="mt-1.5 text-[13px] text-subtle">{counts[i]} questions</p>
            <p className="mt-3 text-[14px] leading-relaxed text-foreground/65">{DOMAIN_COPY[d.value].intro}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {TOPICS[d.value].map((topic) => (
                <li key={topic}>
                  <Link
                    href={topicPath(d.value, topic)}
                    className="inline-block rounded-full border border-line px-3 py-1 text-[13px] text-foreground/75 hover:border-brand hover:text-brand"
                  >
                    {topicPhrase(d.value, topic)}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <PracticeCta href="/signup" line="pick a domain, answer three questions out loud, and see your score out of 100." />
    </QuestionsShell>
  );
}
