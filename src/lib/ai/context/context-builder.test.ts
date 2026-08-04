import { describe, it, expect, vi, beforeEach } from "vitest";

const getCurrentUser = vi.fn(async () => ({ id: "user-a" }) as { id: string } | null);
const getLessonDetail = vi.fn(async (chapterId: string, lessonId: string) => {
  void chapterId;
  void lessonId;
  return null as unknown;
});
const getOnboardingProfile = vi.fn(async () => null as unknown);

vi.mock("@/lib/dal", () => ({ getCurrentUser, getLessonDetail, getOnboardingProfile }));

const getSubjectProgress = vi.fn(async (subjectId: number) => {
  void subjectId;
  return null as unknown;
});
const getSubjectDetailStats = vi.fn(async (subjectId: number) => {
  void subjectId;
  return null as unknown;
});

vi.mock("@/lib/contentDal", () => ({ getSubjectProgress, getSubjectDetailStats }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Args = any;

const prismaMock = {
  questionResponse: { findMany: vi.fn(async (args: Args) => (void args, [] as unknown[])) },
  quizAttempt: {
    aggregate: vi.fn(async (args: Args) => (void args, { _count: { id: 0 }, _avg: { score: null as number | null } })),
  },
};

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { buildConversationContext } = await import("./context-builder");

const validProfile = {
  board: { id: "cbse", title: "CBSE" },
  schoolClass: { id: 10, title: "Class 10" },
  learningStyles: [{ learningStyle: { id: "visual", title: "Visual" } }],
  dailyGoal: { id: "steady", title: "Steady", duration: "60 mins / day" },
  targetScore: { id: 1, title: "90+", score: "90-100" },
};
const validLesson = {
  id: "l1",
  title: "Newton's First Law",
  summary: "Summary",
  content: "Content",
  analogy: null,
  formula: null,
  aiTeacherIntro: null,
  chapter: { id: "ch1", title: "Motion", description: "desc", subject: { id: 1, title: "Physics" } },
};

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "user-a" });
  getOnboardingProfile.mockResolvedValue(validProfile);
  getLessonDetail.mockResolvedValue(validLesson);
  prismaMock.questionResponse.findMany.mockResolvedValue([]);
  prismaMock.quizAttempt.aggregate.mockResolvedValue({ _count: { id: 0 }, _avg: { score: null } });
  getSubjectProgress.mockResolvedValue({
    progressPercent: 40,
    completedLessonCount: 2,
    lessonCount: 5,
    chapterCount: 2,
  });
  getSubjectDetailStats.mockResolvedValue({ quizAverageScore: null, studyMinutes: 95, todaysTasks: [] });
});

describe("buildConversationContext", () => {
  it("returns null when there is no authenticated user", async () => {
    getCurrentUser.mockResolvedValue(null);
    expect(await buildConversationContext("ch1", "l1")).toBeNull();
  });

  it("returns null when onboarding (board/class) isn't complete", async () => {
    getOnboardingProfile.mockResolvedValue(null);
    expect(await buildConversationContext("ch1", "l1")).toBeNull();
  });

  it("returns null for a lesson the user can't access (authorization)", async () => {
    getLessonDetail.mockResolvedValue(null);
    expect(await buildConversationContext("ch1", "l1")).toBeNull();
  });

  it("reports zero quiz attempts honestly when none exist yet", async () => {
    const context = await buildConversationContext("ch1", "l1");
    expect(context?.quizPerformance).toEqual({ attemptCount: 0, averageScore: null, weakTopics: [], strongTopics: [] });
  });

  it("carries the real learning styles and goals through from the already-fetched profile", async () => {
    const context = await buildConversationContext("ch1", "l1");
    expect(context?.learningStyles).toEqual([{ id: "visual", title: "Visual" }]);
    expect(context?.goals).toEqual({
      dailyGoal: { id: "steady", title: "Steady", duration: "60 mins / day" },
      targetScore: { id: 1, title: "90+", score: "90-100" },
    });
  });

  it("reports no learning styles/goals honestly when the profile has none set", async () => {
    getOnboardingProfile.mockResolvedValue({ ...validProfile, learningStyles: [], dailyGoal: null, targetScore: null });
    const context = await buildConversationContext("ch1", "l1");
    expect(context?.learningStyles).toEqual([]);
    expect(context?.goals).toEqual({ dailyGoal: null, targetScore: null });
  });

  it("carries real subject progress and study minutes through from the existing Dashboard/Subject-page DAL", async () => {
    const context = await buildConversationContext("ch1", "l1");
    expect(context?.studyProgress).toEqual({
      subjectProgressPercent: 40,
      completedLessonCount: 2,
      lessonCount: 5,
      studyMinutes: 95,
    });
    expect(getSubjectProgress).toHaveBeenCalledWith(1); // validLesson.chapter.subject.id
    expect(getSubjectDetailStats).toHaveBeenCalledWith(1);
  });

  it("reports zero study progress honestly rather than fabricating it when the subject has no progress row yet", async () => {
    getSubjectProgress.mockResolvedValue(null);
    getSubjectDetailStats.mockResolvedValue(null);
    const context = await buildConversationContext("ch1", "l1");
    expect(context?.studyProgress).toEqual({
      subjectProgressPercent: 0,
      completedLessonCount: 0,
      lessonCount: 0,
      studyMinutes: 0,
    });
  });

  it("computes a real average score and weak/strong topics from the user's quiz history", async () => {
    prismaMock.quizAttempt.aggregate.mockResolvedValue({ _count: { id: 2 }, _avg: { score: 65 } });
    prismaMock.questionResponse.findMany.mockResolvedValue([
      { isCorrect: false, question: { topic: "kinematics" } },
      { isCorrect: false, question: { topic: "kinematics" } },
      { isCorrect: true, question: { topic: "forces" } },
      { isCorrect: true, question: { topic: "forces" } },
    ]);

    const context = await buildConversationContext("ch1", "l1");

    expect(context?.quizPerformance.attemptCount).toBe(2);
    expect(context?.quizPerformance.averageScore).toBe(65);
    expect(context?.quizPerformance.weakTopics).toEqual([{ topic: "kinematics", correct: 0, total: 2, percent: 0 }]);
    expect(context?.quizPerformance.strongTopics).toEqual([{ topic: "forces", correct: 2, total: 2, percent: 100 }]);
  });

  it("scopes the quiz-history query to the current user and this lesson's quizzes only", async () => {
    await buildConversationContext("ch1", "l1");

    expect(prismaMock.questionResponse.findMany.mock.calls[0][0].where).toEqual({
      quizAttempt: { userId: "user-a", quiz: { lessonId: "l1" } },
    });
  });
});
