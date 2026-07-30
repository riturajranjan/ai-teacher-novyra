import { describe, it, expect, vi, beforeEach } from "vitest";

const mockUser = { id: "user-1", name: "Test User", email: "test@example.com" };

const requireUser = vi.fn(async () => mockUser);
const getOnboardingProfile = vi.fn();

vi.mock("@/lib/dal", () => ({ requireUser, getOnboardingProfile }));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

const prismaMock = {
  quiz: { findFirst: vi.fn() },
  quizAttempt: { create: vi.fn(), aggregate: vi.fn() },
  questionResponse: { createMany: vi.fn() },
  studySession: { create: vi.fn() },
  activity: { create: vi.fn() },
  $transaction: vi.fn(async (callback: (tx: unknown) => unknown) => callback(prismaMock)),
};

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { submitQuizAttempt } = await import("./quiz");

const baseProfile = { subjects: [{ subject: { id: 1, title: "Physics" } }] };

const baseQuiz = {
  id: "quiz-1",
  title: "Newton's Laws Quiz",
  lessonId: "lesson-1",
  timeLimitSeconds: 300,
  lesson: { chapterId: "chapter-1", chapter: { subjectId: 1 } },
  questions: [
    {
      id: "q1",
      topic: "kinematics",
      options: [
        { id: "opt-a", isCorrect: true },
        { id: "opt-b", isCorrect: false },
      ],
    },
    {
      id: "q2",
      topic: "kinematics",
      options: [
        { id: "opt-c", isCorrect: false },
        { id: "opt-d", isCorrect: true },
      ],
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue(mockUser);
  getOnboardingProfile.mockResolvedValue(baseProfile);
  prismaMock.$transaction.mockImplementation(async (callback: (tx: unknown) => unknown) => callback(prismaMock));
  prismaMock.quiz.findFirst.mockResolvedValue(baseQuiz);
  prismaMock.quizAttempt.create.mockResolvedValue({ id: "attempt-1" });
  prismaMock.quizAttempt.aggregate.mockResolvedValue({ _max: { score: null } });
});

describe("submitQuizAttempt", () => {
  it("rejects a quizId that isn't part of the user's selected subjects", async () => {
    prismaMock.quiz.findFirst.mockResolvedValue(null);

    const result = await submitQuizAttempt({
      quizId: "quiz-1",
      responses: [{ questionId: "q1", selectedOptionId: "opt-a" }],
    });

    expect(result && "error" in result ? result.error : undefined).toBeTruthy();
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("rejects an invalid quiz id the same way as an unauthorized one", async () => {
    prismaMock.quiz.findFirst.mockResolvedValue(null);

    const result = await submitQuizAttempt({
      quizId: "does-not-exist",
      responses: [{ questionId: "q1", selectedOptionId: "opt-a" }],
    });

    expect(result && "error" in result ? result.error : undefined).toBeTruthy();
  });

  it("grades server-side and treats an unanswered question as incorrect", async () => {
    const result = await submitQuizAttempt({
      quizId: "quiz-1",
      responses: [{ questionId: "q1", selectedOptionId: "opt-a" }],
    });

    expect(result).toMatchObject({ score: 50, correctAnswers: 1, totalQuestions: 2, attemptId: "attempt-1" });
  });

  it("computes XP from correct answers only, never trusting client input", async () => {
    await submitQuizAttempt({
      quizId: "quiz-1",
      responses: [
        { questionId: "q1", selectedOptionId: "opt-a" },
        { questionId: "q2", selectedOptionId: "opt-d" },
      ],
    });

    expect(prismaMock.activity.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        type: "QUIZ_COMPLETED",
        subjectId: 1,
        chapterId: "chapter-1",
        lessonId: "lesson-1",
        title: "Completed quiz: Newton's Laws Quiz",
        xp: 10,
      },
    });
  });

  it("scores 0 for an option id that doesn't belong to the question it was submitted for", async () => {
    const result = await submitQuizAttempt({
      quizId: "quiz-1",
      responses: [{ questionId: "q1", selectedOptionId: "opt-d" }],
    });

    expect(result).toMatchObject({ score: 0, correctAnswers: 0, totalQuestions: 2 });
  });

  it("computes xp, previousBestScore, and isNewBest for a first attempt (no prior score)", async () => {
    prismaMock.quizAttempt.aggregate.mockResolvedValue({ _max: { score: null } });

    const result = await submitQuizAttempt({
      quizId: "quiz-1",
      responses: [
        { questionId: "q1", selectedOptionId: "opt-a" },
        { questionId: "q2", selectedOptionId: "opt-d" },
      ],
    });

    expect(result).toMatchObject({ xp: 10, previousBestScore: null, isNewBest: true });
  });

  it("flags isNewBest only when the new score beats the prior best", async () => {
    prismaMock.quizAttempt.aggregate.mockResolvedValue({ _max: { score: 100 } });

    const result = await submitQuizAttempt({
      quizId: "quiz-1",
      responses: [{ questionId: "q1", selectedOptionId: "opt-a" }],
    });

    expect(result).toMatchObject({ score: 50, previousBestScore: 100, isNewBest: false });
  });

  it("groups weak/strong topics from the tagged questions in this attempt", async () => {
    const result = await submitQuizAttempt({
      quizId: "quiz-1",
      responses: [{ questionId: "q1", selectedOptionId: "opt-a" }], // 1/2 correct in "kinematics" = 50%, neither weak nor strong
    });

    expect(result && "weakTopics" in result ? result.weakTopics : undefined).toEqual([]);
    expect(result && "strongTopics" in result ? result.strongTopics : undefined).toEqual([]);
  });

  it("records a real StudySession from the quiz's time limit", async () => {
    await submitQuizAttempt({
      quizId: "quiz-1",
      responses: [{ questionId: "q1", selectedOptionId: "opt-a" }],
    });

    expect(prismaMock.studySession.create).toHaveBeenCalledWith({
      data: { userId: "user-1", subjectId: 1, minutes: 5, source: "quiz_completion" },
    });
  });

  it("records 0 minutes (never skipped) for an untimed quiz", async () => {
    prismaMock.quiz.findFirst.mockResolvedValue({ ...baseQuiz, timeLimitSeconds: null });

    await submitQuizAttempt({
      quizId: "quiz-1",
      responses: [{ questionId: "q1", selectedOptionId: "opt-a" }],
    });

    expect(prismaMock.studySession.create).toHaveBeenCalledWith({
      data: { userId: "user-1", subjectId: 1, minutes: 0, source: "quiz_completion" },
    });
  });

  it("creates a QuestionResponse for every question, including unanswered ones", async () => {
    await submitQuizAttempt({
      quizId: "quiz-1",
      responses: [{ questionId: "q1", selectedOptionId: "opt-a" }],
    });

    expect(prismaMock.questionResponse.createMany).toHaveBeenCalledWith({
      data: [
        { quizAttemptId: "attempt-1", questionId: "q1", selectedOptionId: "opt-a", isCorrect: true },
        { quizAttemptId: "attempt-1", questionId: "q2", selectedOptionId: null, isCorrect: false },
      ],
    });
  });

  it("allows retaking a quiz — not idempotent", async () => {
    await submitQuizAttempt({ quizId: "quiz-1", responses: [{ questionId: "q1", selectedOptionId: "opt-a" }] });
    await submitQuizAttempt({ quizId: "quiz-1", responses: [{ questionId: "q1", selectedOptionId: "opt-a" }] });

    expect(prismaMock.quizAttempt.create).toHaveBeenCalledTimes(2);
  });
});
