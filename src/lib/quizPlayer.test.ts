import { describe, expect, it } from "vitest";

import { buildQuizResponses, computeNextRemainingSeconds, hasTimerExpired } from "./quizPlayer";

describe("buildQuizResponses", () => {
  it("includes every question, with null for ones the user never answered", () => {
    const answers = new Map([["q1", "opt-a"]]);

    const responses = buildQuizResponses(["q1", "q2", "q3"], answers);

    expect(responses).toEqual([
      { questionId: "q1", selectedOptionId: "opt-a" },
      { questionId: "q2", selectedOptionId: null },
      { questionId: "q3", selectedOptionId: null },
    ]);
  });

  it("produces the same payload shape whether triggered manually or by timeout — no partial-answer special-casing", () => {
    const partialAnswers = new Map<string, string | null>();

    expect(buildQuizResponses(["q1"], partialAnswers)).toEqual([{ questionId: "q1", selectedOptionId: null }]);
  });
});

describe("computeNextRemainingSeconds", () => {
  it("decrements by one second", () => {
    expect(computeNextRemainingSeconds(10)).toBe(9);
  });

  it("floors at 0, never goes negative", () => {
    expect(computeNextRemainingSeconds(0)).toBe(0);
  });
});

describe("hasTimerExpired", () => {
  it("is false while time remains", () => {
    expect(hasTimerExpired(1)).toBe(false);
  });

  it("is true at exactly 0 and below", () => {
    expect(hasTimerExpired(0)).toBe(true);
    expect(hasTimerExpired(-1)).toBe(true);
  });
});
