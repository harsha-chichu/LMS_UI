import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/brand";
import { DOMAINS } from "@/lib/constants";
import { ALL_TOPIC_PAGES, QUESTIONS_PATH, domainPath, topicPath } from "@/lib/questions/catalog";

/** /sitemap.xml: the pages anyone can open. Add new public pages here. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}${QUESTIONS_PATH}`, changeFrequency: "weekly", priority: 0.9 },
    ...DOMAINS.map((d) => ({ url: `${SITE_URL}${domainPath(d.value)}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...ALL_TOPIC_PAGES.map(({ domain, topic }) => ({
      url: `${SITE_URL}${topicPath(domain, topic)}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    { url: `${SITE_URL}/plans`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/signup`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/refunds`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/delivery`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/contact`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
