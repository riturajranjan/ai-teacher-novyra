import { describe, expect, it } from "vitest";

import { computeTopicPerformance } from "./quizScoring";

describe("computeTopicPerformance", () => {
  it("excludes untagged questions from both buckets — never fabricates a topic", () => {
    const { weakTopics, strongTopics } = computeTopicPerformance([
      { topic: null, isCorrect: false },
      { topic: null, isCorrect: true },
    ]);

    expect(weakTopics).toEqual([]);
    expect(strongTopics).toEqual([]);
  });

  it("buckets a topic as weak when under 50% correct", () => {
    const { weakTopics } = computeTopicPerformance([
      { topic: "kinematics", isCorrect: false },
      { topic: "kinematics", isCorrect: false },
      { topic: "kinematics", isCorrect: true },
    ]);

    expect(weakTopics).toEqual([{ topic: "kinematics", correct: 1, total: 3, percent: 33 }]);
  });

  it("buckets a topic as strong when 80% or more correct", () => {
    const { strongTopics } = computeTopicPerformance([
      { topic: "forces", isCorrect: true },
      { topic: "forces", isCorrect: true },
      { topic: "forces", isCorrect: true },
      { topic: "forces", isCorrect: true },
      { topic: "forces", isCorrect: false },
    ]);

    expect(strongTopics).toEqual([{ topic: "forces", correct: 4, total: 5, percent: 80 }]);
  });

  it("leaves a middling topic (50-79%) out of both buckets", () => {
    const { weakTopics, strongTopics } = computeTopicPerformance([
      { topic: "energy", isCorrect: true },
      { topic: "energy", isCorrect: false },
    ]);

    expect(weakTopics).toEqual([]);
    expect(strongTopics).toEqual([]);
  });

  it("sorts weak topics worst-first and strong topics best-first", () => {
    const { weakTopics, strongTopics } = computeTopicPerformance([
      { topic: "a", isCorrect: false },
      { topic: "a", isCorrect: false },
      { topic: "b", isCorrect: false },
      { topic: "c", isCorrect: true },
      { topic: "d", isCorrect: true },
      { topic: "d", isCorrect: false },
      { topic: "d", isCorrect: false },
      { topic: "d", isCorrect: false },
      { topic: "d", isCorrect: false },
    ]);

    expect(weakTopics.map((t) => t.topic)).toEqual(["a", "b", "d"]);
    expect(strongTopics.map((t) => t.topic)).toEqual(["c"]);
  });

  it("handles multiple correct answers across separately tagged questions in the same topic", () => {
    const { strongTopics } = computeTopicPerformance([
      { topic: "vectors", isCorrect: true },
      { topic: "vectors", isCorrect: true },
    ]);

    expect(strongTopics).toEqual([{ topic: "vectors", correct: 2, total: 2, percent: 100 }]);
  });
});
