import { describe, it, expect, vi, beforeEach } from "vitest";

const userA = { id: "user-a", name: "Alice", email: "alice@example.com", image: null };
const userB = { id: "user-b", name: "Bob", email: "bob@example.com", image: null };

const getCurrentUser = vi.fn(async () => userA as typeof userA | null);
const getOnboardingProfile = vi.fn(async () => null as { subjects: { subject: { id: number } }[] } | null);
const getLessonDetail = vi.fn(async (chapterId: string, lessonId: string) => {
  void chapterId;
  void lessonId;
  return null as { quizzes: { id: string; title: string; difficulty: string; timeLimitSeconds: number | null; questions: unknown[] }[] } | null;
});

vi.mock("@/lib/dal", () => ({ getCurrentUser, getOnboardingProfile, getLessonDetail }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Args = any;

const prismaMock = {
  quiz: { findFirst: vi.fn(async (args: Args) => (void args, null as unknown)) },
  quizAttempt: { findMany: vi.fn(async (args: Args) => (void args, [] as unknown[])) },
};

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { getLessonQuizzes, getQuizForPlayer } = await import("./quizDal");

function resetMocks() {
  getCurrentUser.mockResolvedValue(userA);
  getOnboardingProfile.mockResolvedValue(null);
  getLessonDetail.mockResolvedValue(null);
  prismaMock.quiz.findFirst.mockResolvedValue(null);
  prismaMock.quizAttempt.findMany.mockResolvedValue([]);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetMocks();
});

const quiz1 = {
  id: "quiz-1",
  title: "Newton's Laws",
  difficulty: "MEDIUM",
  timeLimitSeconds: 300,
  questions: [{ id: "q1" }, { id: "q2" }],
};
const quiz2 = {
  id: "quiz-2",
  title: "Momentum",
  difficulty: "HARD",
  timeLimitSeconds: null,
  questions: [{ id: "q3" }],
};

describe("getLessonQuizzes", () => {
  it("returns an empty list when there is no authenticated user", async () => {
    getCurrentUser.mockResolvedValue(null);

    expect(await getLessonQuizzes(1, "ch1", "l1")).toEqual([]);
  });

  it("returns an empty list for a lesson that isn't accessible (invalid/unauthorized)", async () => {
    getLessonDetail.mockResolvedValue(null);

    expect(await getLessonQuizzes(1, "ch1", "l1")).toEqual([]);
  });

  it("returns an empty list — honest, not fabricated — for a lesson with no quizzes", async () => {
    getLessonDetail.mockResolvedValue({ quizzes: [] });

    expect(await getLessonQuizzes(1, "ch1", "l1")).toEqual([]);
  });

  it("builds a real summary per quiz: question count, difficulty, time limit, href", async () => {
    getLessonDetail.mockResolvedValue({ quizzes: [quiz1] });

    const [summary] = await getLessonQuizzes(1, "ch1", "l1");

    expect(summary).toMatchObject({
      id: "quiz-1",
      title: "Newton's Laws",
      difficulty: "MEDIUM",
      questionCount: 2,
      timeLimitSeconds: 300,
      href: "/subject/1/chapter/ch1/lesson/l1/quiz/quiz-1",
    });
  });

  it("reports no attempts (null scores, 0 count) for a quiz never taken", async () => {
    getLessonDetail.mockResolvedValue({ quizzes: [quiz1] });
    prismaMock.quizAttempt.findMany.mockResolvedValue([]);

    const [summary] = await getLessonQuizzes(1, "ch1", "l1");

    expect(summary).toMatchObject({ attemptCount: 0, bestScore: null, latestScore: null, lastAttemptAt: null });
  });

  it("computes bestScore as the max and latestScore as the most recent attempt", async () => {
    getLessonDetail.mockResolvedValue({ quizzes: [quiz1] });
    const older = new Date("2026-01-01");
    const newer = new Date("2026-01-05");
    prismaMock.quizAttempt.findMany.mockResolvedValue([
      { quizId: "quiz-1", score: 40, completedAt: older },
      { quizId: "quiz-1", score: 90, completedAt: newer },
    ]);

    const [summary] = await getLessonQuizzes(1, "ch1", "l1");

    expect(summary).toMatchObject({ attemptCount: 2, bestScore: 90, latestScore: 90, lastAttemptAt: newer });
  });

  it("keeps each quiz's attempt stats independent when a lesson has multiple quizzes", async () => {
    getLessonDetail.mockResolvedValue({ quizzes: [quiz1, quiz2] });
    prismaMock.quizAttempt.findMany.mockResolvedValue([{ quizId: "quiz-1", score: 75, completedAt: new Date() }]);

    const summaries = await getLessonQuizzes(1, "ch1", "l1");

    expect(summaries.find((s) => s.id === "quiz-1")).toMatchObject({ attemptCount: 1, bestScore: 75 });
    expect(summaries.find((s) => s.id === "quiz-2")).toMatchObject({ attemptCount: 0, bestScore: null });
  });

  it("scopes the attempt lookup to the current user — never another user's scores", async () => {
    getLessonDetail.mockResolvedValue({ quizzes: [quiz1] });

    await getLessonQuizzes(1, "ch1", "l1");

    expect(prismaMock.quizAttempt.findMany.mock.calls[0][0].where.userId).toBe(userA.id);
    expect(prismaMock.quizAttempt.findMany.mock.calls[0][0].where.userId).not.toBe(userB.id);
  });
});

describe("getQuizForPlayer", () => {
  it("returns null when there is no authenticated user", async () => {
    getCurrentUser.mockResolvedValue(null);

    expect(await getQuizForPlayer(1, "ch1", "l1", "quiz-1")).toBeNull();
    expect(prismaMock.quiz.findFirst).not.toHaveBeenCalled();
  });

  it("returns null for a subject the user never selected (authorization)", async () => {
    getOnboardingProfile.mockResolvedValue({ subjects: [{ subject: { id: 2 } }] });

    expect(await getQuizForPlayer(1, "ch1", "l1", "quiz-1")).toBeNull();
    expect(prismaMock.quiz.findFirst).not.toHaveBeenCalled();
  });

  it("returns null for a quiz id that doesn't belong to this lesson/chapter/subject (invalid quiz)", async () => {
    getOnboardingProfile.mockResolvedValue({ subjects: [{ subject: { id: 1 } }] });
    prismaMock.quiz.findFirst.mockResolvedValue(null);

    expect(await getQuizForPlayer(1, "ch1", "l1", "does-not-exist")).toBeNull();
  });

  it("scopes the query to the full hierarchy: quiz -> lesson -> chapter -> subject", async () => {
    getOnboardingProfile.mockResolvedValue({ subjects: [{ subject: { id: 1 } }] });
    prismaMock.quiz.findFirst.mockResolvedValue({ id: "quiz-1", questions: [] });

    await getQuizForPlayer(1, "ch1", "l1", "quiz-1");

    expect(prismaMock.quiz.findFirst.mock.calls[0][0].where).toMatchObject({
      id: "quiz-1",
      lessonId: "l1",
      lesson: { chapterId: "ch1", chapter: { id: "ch1", subjectId: 1 } },
    });
  });

  it("never selects isCorrect on options — grading key must not reach the client", async () => {
    getOnboardingProfile.mockResolvedValue({ subjects: [{ subject: { id: 1 } }] });
    prismaMock.quiz.findFirst.mockResolvedValue({ id: "quiz-1", questions: [] });

    await getQuizForPlayer(1, "ch1", "l1", "quiz-1");

    const select = prismaMock.quiz.findFirst.mock.calls[0][0].select;
    expect(select.questions.select.options.select).not.toHaveProperty("isCorrect");
    expect(select.questions.select.options.select).toEqual({ id: true, order: true, text: true });
  });
});
