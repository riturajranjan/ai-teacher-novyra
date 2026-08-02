import { describe, it, expect } from "vitest";

import { questionInputSchema, createQuizSchema } from "./quiz";

const baseOptions = [
  { order: 0, text: "A", isCorrect: true },
  { order: 1, text: "B", isCorrect: false },
];

describe("questionInputSchema", () => {
  it("accepts a question with at least one correct option", () => {
    const result = questionInputSchema.safeParse({ order: 0, prompt: "2+2?", marks: 1, options: baseOptions });
    expect(result.success).toBe(true);
  });

  it("rejects a question with no correct option", () => {
    const result = questionInputSchema.safeParse({
      order: 0,
      prompt: "2+2?",
      marks: 1,
      options: baseOptions.map((option) => ({ ...option, isCorrect: false })),
    });
    expect(result.success).toBe(false);
  });

  it("rejects fewer than 2 options", () => {
    const result = questionInputSchema.safeParse({ order: 0, prompt: "2+2?", marks: 1, options: [baseOptions[0]] });
    expect(result.success).toBe(false);
  });
});

describe("createQuizSchema", () => {
  it("rejects a quiz with zero questions", () => {
    const result = createQuizSchema.safeParse({ lessonId: "l1", title: "Quiz", questions: [] });
    expect(result.success).toBe(false);
  });

  it("accepts a quiz with one valid question", () => {
    const result = createQuizSchema.safeParse({
      lessonId: "l1",
      title: "Quiz",
      questions: [{ order: 0, prompt: "2+2?", marks: 1, options: baseOptions }],
    });
    expect(result.success).toBe(true);
  });
});
