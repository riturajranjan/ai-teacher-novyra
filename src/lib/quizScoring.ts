/**
 * Weak/strong topic breakdown is derived, never stored — same rule as
 * progress.ts. Only questions with a tagged `topic` count toward either
 * bucket; untagged questions are silently excluded rather than fabricating
 * a topic for them.
 */

export interface TopicPerformance {
  topic: string;
  correct: number;
  total: number;
  percent: number;
}

export interface TopicResponseInput {
  topic: string | null;
  isCorrect: boolean;
}

const WEAK_THRESHOLD_PERCENT = 50;
const STRONG_THRESHOLD_PERCENT = 80;

/** Groups graded responses by their question's topic tag and buckets each topic as weak (<50%) or strong (>=80%); topics in between appear in neither. */
export function computeTopicPerformance(responses: TopicResponseInput[]): {
  weakTopics: TopicPerformance[];
  strongTopics: TopicPerformance[];
} {
  const byTopic = new Map<string, { correct: number; total: number }>();

  for (const response of responses) {
    if (!response.topic) continue;
    const entry = byTopic.get(response.topic) ?? { correct: 0, total: 0 };
    entry.total += 1;
    if (response.isCorrect) entry.correct += 1;
    byTopic.set(response.topic, entry);
  }

  const performances: TopicPerformance[] = Array.from(byTopic.entries()).map(([topic, { correct, total }]) => ({
    topic,
    correct,
    total,
    percent: Math.round((correct / total) * 100),
  }));

  return {
    weakTopics: performances.filter((p) => p.percent < WEAK_THRESHOLD_PERCENT).sort((a, b) => a.percent - b.percent),
    strongTopics: performances
      .filter((p) => p.percent >= STRONG_THRESHOLD_PERCENT)
      .sort((a, b) => b.percent - a.percent),
  };
}
