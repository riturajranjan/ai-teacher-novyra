import { describe, it, expect, vi, beforeEach } from "vitest";

const prismaMock = {
  quiz: { create: vi.fn(), update: vi.fn(), findUnique: vi.fn(), delete: vi.fn() },
  question: { deleteMany: vi.fn(), update: vi.fn(), create: vi.fn() },
  questionOption: { findMany: vi.fn(async () => []), deleteMany: vi.fn(), update: vi.fn(), create: vi.fn() },
  questionResponse: { count: vi.fn() },
  quizAttempt: { count: vi.fn() },
  $transaction: vi.fn(async (callback: (tx: unknown) => unknown) => callback(prismaMock)),
};
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { updateQuiz, deleteQuiz } = await import("./quizDal");

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.$transaction.mockImplementation(async (callback: (tx: unknown) => unknown) => callback(prismaMock));
  prismaMock.questionOption.findMany.mockResolvedValue([]);
});

const baseInput = {
  lessonId: "l1",
  title: "Quiz",
  difficulty: "MEDIUM" as const,
  timeLimitSeconds: null,
  questions: [] as never[],
};

describe("updateQuiz", () => {
  it("returns an error when the quiz doesn't exist", async () => {
    prismaMock.quiz.findUnique.mockResolvedValue(null);

    const result = await updateQuiz("missing", baseInput, "admin-1");

    expect(result).toEqual({ ok: false, reason: "Quiz not found." });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("blocks removing a question that already has recorded student responses", async () => {
    prismaMock.quiz.findUnique.mockResolvedValueOnce({ version: 1, questions: [{ id: "q1" }] });
    prismaMock.questionResponse.count.mockResolvedValue(2);

    const result = await updateQuiz("quiz-1", baseInput, "admin-1");

    expect(result).toEqual({
      ok: false,
      reason: "Some removed questions already have student responses recorded and can't be deleted.",
    });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("deletes questions with zero responses and creates the new question set", async () => {
    prismaMock.quiz.findUnique
      .mockResolvedValueOnce({ version: 1, questions: [{ id: "q1" }] })
      .mockResolvedValueOnce({ id: "quiz-1", questions: [] });
    prismaMock.questionResponse.count.mockResolvedValue(0);

    const result = await updateQuiz(
      "quiz-1",
      {
        ...baseInput,
        questions: [
          {
            order: 0,
            prompt: "New?",
            marks: 1,
            options: [
              { order: 0, text: "A", isCorrect: true },
              { order: 1, text: "B", isCorrect: false },
            ],
          },
        ] as never,
      },
      "admin-1",
    );

    expect(result.ok).toBe(true);
    expect(prismaMock.question.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["q1"] } } });
    expect(prismaMock.question.create).toHaveBeenCalledTimes(1);
    expect(prismaMock.quiz.update).toHaveBeenCalledWith({
      where: { id: "quiz-1" },
      data: expect.objectContaining({ version: 2, updatedById: "admin-1" }),
    });
  });

  it("keeps an existing question (no delete) when its id is present in the submitted set", async () => {
    prismaMock.quiz.findUnique
      .mockResolvedValueOnce({ version: 3, questions: [{ id: "q1" }] })
      .mockResolvedValueOnce({ id: "quiz-1", questions: [] });

    await updateQuiz(
      "quiz-1",
      {
        ...baseInput,
        questions: [
          {
            id: "q1",
            order: 0,
            prompt: "Edited?",
            marks: 1,
            options: [
              { id: "o1", order: 0, text: "A", isCorrect: true },
              { order: 1, text: "B", isCorrect: false },
            ],
          },
        ] as never,
      },
      "admin-1",
    );

    expect(prismaMock.question.deleteMany).not.toHaveBeenCalled();
    expect(prismaMock.question.update).toHaveBeenCalledWith({
      where: { id: "q1" },
      data: expect.objectContaining({ prompt: "Edited?" }),
    });
    expect(prismaMock.question.create).not.toHaveBeenCalled();
  });
});

describe("deleteQuiz", () => {
  it("blocks deletion once students have attempted the quiz", async () => {
    prismaMock.quizAttempt.count.mockResolvedValue(3);

    const result = await deleteQuiz("quiz-1");

    expect(result).toEqual({ ok: false, reason: "Students have attempted this quiz; it can't be deleted." });
    expect(prismaMock.quiz.delete).not.toHaveBeenCalled();
  });

  it("deletes when no attempts exist", async () => {
    prismaMock.quizAttempt.count.mockResolvedValue(0);

    const result = await deleteQuiz("quiz-1");

    expect(result).toEqual({ ok: true });
    expect(prismaMock.quiz.delete).toHaveBeenCalledWith({ where: { id: "quiz-1" } });
  });
});
