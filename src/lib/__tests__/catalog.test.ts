import { describe, expect, it } from "vitest";
import { DOMAINS, TOPICS } from "@/lib/constants";
import { ALL_TOPIC_PAGES, DOMAIN_COPY, findTopic, practiceHref, topicPath, topicPhrase, topicSlug } from "@/lib/questions/catalog";
import { safeNext } from "@/lib/redirect";

describe("question page catalog", () => {
  it("makes clean slugs", () => {
    expect(topicSlug("llms & rag")).toBe("llms-rag");
    expect(topicSlug("governance, risk & compliance")).toBe("governance-risk-compliance");
    expect(topicSlug("messaging & real-time")).toBe("messaging-real-time");
  });

  it("gives every topic a unique path that finds it again", () => {
    const paths = ALL_TOPIC_PAGES.map(({ domain, topic }) => topicPath(domain, topic));
    expect(new Set(paths).size).toBe(paths.length);
    for (const { domain, topic } of ALL_TOPIC_PAGES) expect(findTopic(domain, topicSlug(topic))).toBe(topic);
  });

  it("covers every domain and topic", () => {
    expect(ALL_TOPIC_PAGES).toHaveLength(DOMAINS.reduce((n, d) => n + TOPICS[d.value].length, 0));
    for (const d of DOMAINS) expect(DOMAIN_COPY[d.value].pitfalls.length).toBeGreaterThan(0);
  });

  it("reads topics as search phrases", () => {
    expect(topicPhrase("frontend", "react & state")).toBe("react");
    expect(topicPhrase("backend", "distributed systems")).toBe("distributed systems");
    expect(topicPhrase("behavioral", "failure & mistakes")).toBe("failure and mistakes");
  });

  it("sends practice links through signup to setup with the topic", () => {
    const href = practiceHref("finance-accounting", "gst & indirect tax");
    const next = new URL(href, "http://x").searchParams.get("next");
    expect(safeNext(next)).toBe(next);
    const setup = new URL(next!, "http://x").searchParams;
    expect(setup.get("domain")).toBe("finance-accounting");
    expect(setup.get("topic")).toBe("gst & indirect tax");
  });
});
