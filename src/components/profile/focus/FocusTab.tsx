"use client";

import { Card } from "@/components/common/Layout";
import { PillLink } from "@/components/common/PillButton";
import { Delivery } from "@/components/profile/focus/Delivery";
import { Habits } from "@/components/profile/focus/Habits";
import { SkillProfile } from "@/components/profile/focus/SkillProfile";
import { TopGap } from "@/components/profile/focus/TopGap";
import { TopicTrends } from "@/components/profile/focus/TopicTrends";
import { type CompletedSession, useAttempts } from "@/lib/data";
import { deliverySummary, habits, topGap } from "@/lib/insights";
import { topicMastery } from "@/lib/mastery";

/**
 * The profile's first tab: what to work on and why. The #1 gap, the habits
 * behind it, a skill profile per rubric criterion, weak topics with their
 * direction, and delivery. Each part hides until it has data.
 */
export function FocusTab({ sessions }: { sessions: CompletedSession[] }) {
  const { data: attempts } = useAttempts();
  if (!attempts) return null;

  if (!attempts.length && !sessions.length) {
    return (
      <Card className="flex flex-col items-center gap-4 py-8 text-center">
        <p className="text-[15px] text-foreground/85">finish a session and we&apos;ll show you where you lose points, and why.</p>
        <PillLink href="/setup" size="sm" arrow>
          start a session
        </PillLink>
      </Card>
    );
  }

  const topics = topicMastery(attempts);
  const found = habits(attempts);
  const gap = topGap(found, topics);

  return (
    <div className="grid gap-3.5 lg:grid-cols-2 lg:items-start">
      <div className="grid min-w-0 gap-3.5">
        {gap && <TopGap gap={gap} />}
        <Habits habits={found} />
        <SkillProfile attempts={attempts} />
      </div>
      <div className="grid min-w-0 gap-3.5">
        <TopicTrends topics={topics} attempts={attempts} />
        <Delivery summary={deliverySummary(sessions)} />
      </div>
    </div>
  );
}
