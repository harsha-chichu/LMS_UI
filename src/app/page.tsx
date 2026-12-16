import type { Metadata } from "next";
import { HiveBackdrop } from "@/components/brand/HiveBackdrop";
import { Bento } from "@/components/landing/Bento";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { LandingBee } from "@/components/landing/LandingBee";
import {
  BeeWay,
  Domains,
  FaqSection,
  FinalCta,
  FreeSection,
  Footer,
  Hero,
  LandingNav,
  Why,
} from "@/components/landing/sections";
import { QUESTIONS } from "@/components/landing/faq-questions";
import { BRAND_NAME, CONTACT_EMAIL, SEO_DESCRIPTION, SITE_URL } from "@/lib/brand";
import { DOMAINS } from "@/lib/constants";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/**
 * Structured data for search engines: the site's name and logo (shown beside
 * the result), what the app is, and the FAQ as it reads on the page.
 */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: BRAND_NAME,
      alternateName: ["beeprep", "beeprep.dev"],
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: BRAND_NAME,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/apple-icon.png`,
      email: CONTACT_EMAIL,
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: BRAND_NAME,
      url: `${SITE_URL}/`,
      description: SEO_DESCRIPTION,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      browserRequirements: "Requires a modern web browser. A microphone is optional.",
      about: ["mock interview", "interview practice", "interview preparation", ...DOMAINS.map((d) => `${d.short} interview`)],
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: QUESTIONS.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

export default function LandingPage() {
  return (
    <div className="relative overflow-x-clip">
      {/* "<" escaped so the data can't close the script tag. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }}
      />
      {/* Without scripts nothing would scroll into view, so show the sections outright. */}
      <noscript>
        <style>{".reveal,.how-pop{opacity:1!important;transform:none!important}.how-story{display:none!important}.how-stack{display:block!important}"}</style>
      </noscript>
      <HiveBackdrop />
      <div className="landing-glow pointer-events-none absolute inset-x-0 top-0 h-[720px]" aria-hidden />

      <div className="relative mx-auto w-full max-w-[1040px] px-5 md:px-8 lg:px-0">
        <LandingNav />
        <main>
          <Hero />
          <FreeSection />
          <Why />
          <HowItWorks />
          <Bento />
          <Domains />
          <BeeWay />
          <FaqSection />
          <FinalCta />
        </main>
        <Footer />
      </div>
      <LandingBee />
    </div>
  );
}
