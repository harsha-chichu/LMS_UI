import { type CriterionScore, type Evaluation, WEAKNESS_CATEGORY_VALUES, type WeaknessCategory } from "@/types";

const CATEGORIES = new Set<string>(WEAKNESS_CATEGORY_VALUES);

/** A category from a scorer, or "other" when it isn't one we know (e.g. a newer agent). */
export const toCategory = (value: unknown): WeaknessCategory =>
  typeof value === "string" && CATEGORIES.has(value) ? (value as WeaknessCategory) : "other";

/**
 * Weaknesses and their categories, kept in step: blank weaknesses are dropped
 * together with their tag, a missing tag becomes "other", and `max` trims both.
 * `weaknessTags` is left out when the scorer sent no categories at all (older agent).
 */
export function tagWeaknesses(
  texts: string[],
  tags: readonly unknown[] | null | undefined,
  max = Infinity,
): { weaknesses: string[]; weaknessTags?: WeaknessCategory[] } {
  const pairs = texts
    .map((text, i) => ({ text: text.trim(), tag: toCategory(tags?.[i]) }))
    .filter((p) => p.text)
    .slice(0, max);
  return {
    weaknesses: pairs.map((p) => p.text),
    ...(tags ? { weaknessTags: pairs.map((p) => p.tag) } : {}),
  };
}

/** Criterion scores with a name and a finite score, clamped to 0–10 and rounded to one decimal. */
export function cleanCriteria(raw: readonly { name?: unknown; score?: unknown }[] | null | undefined): CriterionScore[] {
  return (raw ?? []).flatMap((c) => {
    const score = Number(c.score);
    if (typeof c.name !== "string" || !c.name.trim() || !Number.isFinite(score)) return [];
    return [{ name: c.name.trim(), score: Math.round(Math.min(10, Math.max(0, score)) * 10) / 10 }];
  });
}

/** A tagged weakness as stored on lms_question_attempts.weaknesses. */
export interface TaggedWeakness {
  category: WeaknessCategory;
  text: string;
}

/**
 * The attempt columns for an evaluation, matching what lms_record_attempts copies
 * (migration 0019). `weaknesses` is null when the scorer didn't tag them, so an
 * answer with no weaknesses ([]) differs from one that wasn't analysed.
 */
export function attemptInsights(evaluation: Evaluation | undefined): {
  weaknesses: TaggedWeakness[] | null;
  criteria: CriterionScore[];
} {
  const tags = evaluation?.weaknessTags;
  return {
    weaknesses: tags
      ? (evaluation?.weaknesses ?? []).map((text, i) => ({ category: toCategory(tags[i]), text }))
      : null,
    criteria: evaluation?.criteria ?? [],
  };
}
