"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { QUESTIONS } from "@/components/landing/faq-questions";

export function Faq() {
  return (
    <Accordion className="border-y border-line">
      {QUESTIONS.map(({ q, a }) => (
        <AccordionItem key={q} value={q} className="border-line">
          <AccordionTrigger className="py-5 text-[16px] font-medium hover:no-underline md:text-[17px] **:data-[slot=accordion-trigger-icon]:size-5">
            {q}
          </AccordionTrigger>
          {/* Closed answers stay in the page (hidden until found), so search engines and the browser's find can read them. */}
          <AccordionContent hiddenUntilFound className="max-w-[640px] pb-5 text-[15px] leading-relaxed text-foreground/70">
            {a}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
