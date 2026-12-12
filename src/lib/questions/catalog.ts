import { DOMAINS, TOPICS } from "@/lib/constants";
import type { Difficulty, Domain, WeaknessCategory } from "@/types";

/**
 * The public question pages (/interview-questions/…): their URLs, and the
 * words people search with for each domain and topic. Pure data, so the
 * sitemap, the pages and tests can all use it.
 */

/** A question as the public pages show it. */
export type PublicQuestion = { text: string; difficulty: Difficulty; topics: string[] };

type DomainCopy = {
  /** What people search for, before "interview questions". */
  phrase: string;
  /** One or two sentences under the heading. */
  intro: string;
  /** The habits that cost the most points in this domain (WEAKNESS_CATEGORIES). */
  pitfalls: WeaknessCategory[];
};

export const DOMAIN_COPY: Record<Domain, DomainCopy> = {
  "ai-ml": {
    phrase: "ai and machine learning",
    intro:
      "ml fundamentals, deep learning, llms and rag, evaluation and running models in production: the ground ml engineer and applied scientist interviews cover.",
    pitfalls: ["no_tradeoffs", "vague_no_example", "factual_error"],
  },
  "data-science": {
    phrase: "data science",
    intro:
      "statistics, a/b testing, product analytics, modeling and causal inference: what data scientist and analyst interviews ask.",
    pitfalls: ["no_reasoning", "vague_no_example", "missing_edge_cases"],
  },
  backend: {
    phrase: "backend",
    intro: "apis, databases, reliability, performance, distributed systems and security, for backend and software engineer interviews.",
    pitfalls: ["no_tradeoffs", "missing_edge_cases", "no_reasoning"],
  },
  frontend: {
    phrase: "frontend",
    intro: "javascript, css, react and state, performance, accessibility and architecture, for frontend and web developer interviews.",
    pitfalls: ["no_reasoning", "missing_edge_cases", "vague_no_example"],
  },
  "system-design": {
    phrase: "system design",
    intro:
      "fundamentals, storage, messaging, reliability and large-scale products: the open-ended round where the trade-offs you name matter more than one right answer.",
    pitfalls: ["no_tradeoffs", "missing_edge_cases", "poor_structure"],
  },
  behavioral: {
    phrase: "behavioral",
    intro:
      "the “tell me about a time” round: you, conflict, failure, leadership, prioritization and feedback. answer with one real story and how it ended.",
    pitfalls: ["missing_impact", "vague_no_example", "off_question"],
  },
  "finance-accounting": {
    phrase: "finance and accounting",
    intro:
      "accounting standards, financial analysis, valuation, audit, risk and compliance, direct tax and gst. mostly indian rules (ind as, income-tax act, gst, companies act) with ifrs mixed in, for ca, finance and audit interviews.",
    pitfalls: ["factual_error", "no_reasoning", "vague_no_example"],
  },
};

/** What people search for, per topic, where the topic's own name isn't it. */
const TOPIC_PHRASES: Partial<Record<Domain, Record<string, string>>> = {
  "ai-ml": {
    "ml fundamentals": "machine learning fundamentals",
    "llms & rag": "llm and rag",
    evaluation: "ml model evaluation",
    "mlops & production": "mlops",
  },
  "data-science": { experimentation: "a/b testing and experimentation", modeling: "data science modeling" },
  backend: { apis: "api design", databases: "database", reliability: "backend reliability", performance: "backend performance", security: "backend security" },
  frontend: { "css & layout": "css", "react & state": "react", performance: "frontend performance", accessibility: "web accessibility", architecture: "frontend architecture" },
  "system-design": {
    fundamentals: "system design fundamentals",
    "data & storage": "data and storage system design",
    "messaging & real-time": "messaging and real-time system design",
    reliability: "reliability system design",
    "large-scale products": "large-scale system design",
  },
  behavioral: {
    "about you": "“tell me about yourself”",
    "leadership & influence": "leadership",
    "growth & feedback": "feedback and growth",
  },
  "finance-accounting": {
    "accounting & standards": "accounting",
    "audit & assurance": "audit",
    "governance, risk & compliance": "risk and compliance",
    "gst & indirect tax": "gst",
  },
};

/** "llms & rag" → "llms-rag", "governance, risk & compliance" → "governance-risk-compliance". */
export function topicSlug(topic: string) {
  return topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function topicPhrase(domain: Domain, topic: string) {
  return TOPIC_PHRASES[domain]?.[topic] ?? topic.replace(/ & /g, " and ");
}

export const QUESTIONS_PATH = "/interview-questions";
export const domainPath = (domain: Domain) => `${QUESTIONS_PATH}/${domain}`;
export const topicPath = (domain: Domain, topic: string) => `${QUESTIONS_PATH}/${domain}/${topicSlug(topic)}`;

export function findDomain(slug: string) {
  return DOMAINS.find((d) => d.value === slug);
}

export function findTopic(domain: Domain, slug: string): string | undefined {
  return TOPICS[domain].find((t) => topicSlug(t) === slug);
}

/** Every topic page, for static params and the sitemap. */
export const ALL_TOPIC_PAGES = DOMAINS.flatMap((d) => TOPICS[d.value].map((topic) => ({ domain: d.value, topic })));

/**
 * Where "practise these" goes: sign up, then setup with the domain (and topic)
 * already picked. Someone signed in skips straight to setup.
 */
export function practiceHref(domain: Domain, topic?: string) {
  const setup = new URLSearchParams({ domain });
  if (topic) setup.set("topic", topic);
  return `/signup?${new URLSearchParams({ next: `/setup?${setup}` })}`;
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "fundamentals",
  medium: "applied",
  hard: "depth and trade-offs",
};
