import { describe, it, expect, vi, beforeEach } from "vitest";

const userA = {
  id: "user-a",
  name: "Alice",
  email: "alice@example.com",
  image: null,
  emailVerified: null,
  createdAt: new Date("2026-01-01"),
};
const userB = {
  id: "user-b",
  name: "Bob",
  email: "bob@example.com",
  image: null,
  emailVerified: null,
  createdAt: new Date("2026-01-01"),
};

const auth = vi.fn(async () => ({ user: { id: userA.id } }) as unknown);
vi.mock("@/lib/auth", () => ({ auth }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Args = any;

const prismaMock = {
  user: { findUnique: vi.fn(async (args: Args) => (void args, userA)) },
  onboardingProfile: { findUnique: vi.fn(async (args: Args) => (void args, null as unknown)) },
  userSubject: { findFirst: vi.fn(async (args: Args) => (void args, null as unknown)) },
  chapter: {
    findMany: vi.fn(async (args: Args) => (void args, [] as unknown[])),
    findFirst: vi.fn(async (args: Args) => (void args, null as unknown)),
  },
  lesson: { findFirst: vi.fn(async (args: Args) => (void args, null as unknown)) },
  lessonCompletion: { findMany: vi.fn(async (args: Args) => (void args, [] as { lessonId: string }[])) },
};

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const {
  getUserSelectedSubject,
  getOnboardingProfile,
  getSubjectWithChapters,
  getChapterWithLessons,
  getLessonDetail,
  getCompletedLessonIds,
} = await import("./dal");

function resetPrismaMock() {
  prismaMock.user.findUnique.mockResolvedValue(userA);
  prismaMock.onboardingProfile.findUnique.mockResolvedValue(null);
  prismaMock.userSubject.findFirst.mockResolvedValue(null);
  prismaMock.chapter.findMany.mockResolvedValue([]);
  prismaMock.chapter.findFirst.mockResolvedValue(null);
  prismaMock.lesson.findFirst.mockResolvedValue(null);
  prismaMock.lessonCompletion.findMany.mockResolvedValue([]);
}

beforeEach(() => {
  vi.clearAllMocks();
  auth.mockResolvedValue({ user: { id: userA.id } });
  resetPrismaMock();
});

const physicsSubject = { id: 1, title: "Physics" };

describe("getSubjectWithChapters", () => {
  it("returns null for a subject the user never selected during onboarding (invalid subject / authorization)", async () => {
    prismaMock.userSubject.findFirst.mockResolvedValue(null);

    const result = await getSubjectWithChapters(999);

    expect(result).toBeNull();
  });

  it("returns null when there is no authenticated session", async () => {
    auth.mockResolvedValue(null);

    const result = await getSubjectWithChapters(1);

    expect(result).toBeNull();
    expect(prismaMock.userSubject.findFirst).not.toHaveBeenCalled();
  });

  it("returns chapters in the order the database provides them, ordered by `order` ascending", async () => {
    prismaMock.userSubject.findFirst.mockResolvedValue({ subject: physicsSubject });
    const orderedChapters = [
      { id: "ch1", order: 1, lessons: [{ id: "l1" }, { id: "l2" }] },
      { id: "ch2", order: 2, lessons: [{ id: "l3" }] },
    ];
    prismaMock.chapter.findMany.mockResolvedValue(orderedChapters);

    const result = await getSubjectWithChapters(1);

    expect(result?.chapters.map((c) => c.id)).toEqual(["ch1", "ch2"]);
    expect(prismaMock.chapter.findMany.mock.calls[0][0]).toMatchObject({ orderBy: { order: "asc" } });
  });
});

describe("getChapterWithLessons", () => {
  it("returns null for a subject the user never selected (authorization)", async () => {
    prismaMock.userSubject.findFirst.mockResolvedValue(null);

    const result = await getChapterWithLessons(1, "ch1");

    expect(result).toBeNull();
    expect(prismaMock.chapter.findFirst).not.toHaveBeenCalled();
  });

  it("returns null for a chapter id that doesn't exist under an owned subject (invalid chapter)", async () => {
    prismaMock.userSubject.findFirst.mockResolvedValue({ subject: physicsSubject });
    prismaMock.chapter.findFirst.mockResolvedValue(null);

    const result = await getChapterWithLessons(1, "does-not-exist");

    expect(result).toBeNull();
  });

  it("returns lessons in the order the database provides them, ordered by `order` ascending", async () => {
    prismaMock.userSubject.findFirst.mockResolvedValue({ subject: physicsSubject });
    const orderedLessons = [
      { id: "l1", order: 1 },
      { id: "l2", order: 2 },
      { id: "l3", order: 3 },
    ];
    prismaMock.chapter.findFirst.mockResolvedValue({ id: "ch1", order: 1, lessons: orderedLessons });

    const result = await getChapterWithLessons(1, "ch1");

    expect(result?.chapter.lessons.map((l) => l.id)).toEqual(["l1", "l2", "l3"]);
    expect(prismaMock.chapter.findFirst.mock.calls[0][0]).toMatchObject({
      include: { lessons: { orderBy: { order: "asc" } } },
    });
  });

  it("scopes the chapter lookup to the requested subjectId — a chapter from another subject resolves to null", async () => {
    prismaMock.userSubject.findFirst.mockResolvedValue({ subject: physicsSubject });
    prismaMock.chapter.findFirst.mockResolvedValue(null);

    await getChapterWithLessons(1, "ch-from-another-subject");

    expect(prismaMock.chapter.findFirst.mock.calls[0][0].where).toMatchObject({
      id: "ch-from-another-subject",
      subjectId: 1,
    });
  });
});

describe("getLessonDetail", () => {
  it("returns null when there is no authenticated session", async () => {
    auth.mockResolvedValue(null);

    expect(await getLessonDetail("ch1", "l1")).toBeNull();
  });

  it("returns null when the user has no selected subjects yet (authorization)", async () => {
    prismaMock.onboardingProfile.findUnique.mockResolvedValue({ boardId: null, subjects: [] });

    const result = await getLessonDetail("ch1", "l1");

    expect(result).toBeNull();
    expect(prismaMock.lesson.findFirst).not.toHaveBeenCalled();
  });

  it("returns null for a lesson id that doesn't exist (invalid lesson)", async () => {
    prismaMock.onboardingProfile.findUnique.mockResolvedValue({
      boardId: null,
      subjects: [{ subject: physicsSubject }],
    });
    prismaMock.lesson.findFirst.mockResolvedValue(null);

    expect(await getLessonDetail("ch1", "does-not-exist")).toBeNull();
  });

  it("scopes the lesson lookup to only the subjects the user selected", async () => {
    prismaMock.onboardingProfile.findUnique.mockResolvedValue({
      boardId: null,
      subjects: [{ subject: physicsSubject }],
    });
    prismaMock.lesson.findFirst.mockResolvedValue({ id: "l1", chapterId: "ch1" });

    await getLessonDetail("ch1", "l1");

    expect(prismaMock.lesson.findFirst.mock.calls[0][0].where.chapter.subjectId.in).toEqual([1]);
  });
});

describe("getOnboardingProfile", () => {
  it("returns null when there is no authenticated user", async () => {
    auth.mockResolvedValue(null);

    expect(await getOnboardingProfile()).toBeNull();
    expect(prismaMock.onboardingProfile.findUnique).not.toHaveBeenCalled();
  });
});

describe("getCompletedLessonIds", () => {
  it("scopes the query by the current userId — two different users never see each other's completions", async () => {
    auth.mockResolvedValue({ user: { id: userA.id } });
    prismaMock.user.findUnique.mockResolvedValue(userA);
    prismaMock.lessonCompletion.findMany.mockResolvedValue([{ lessonId: "l1" }]);

    const resultA = await getCompletedLessonIds(["l1", "l2"]);
    const userAQueriedId = prismaMock.lessonCompletion.findMany.mock.calls[0][0].where.userId;

    vi.clearAllMocks();
    resetPrismaMock();
    auth.mockResolvedValue({ user: { id: userB.id } });
    prismaMock.user.findUnique.mockResolvedValue(userB);
    prismaMock.lessonCompletion.findMany.mockResolvedValue([]);

    const resultB = await getCompletedLessonIds(["l1", "l2"]);
    const userBQueriedId = prismaMock.lessonCompletion.findMany.mock.calls[0][0].where.userId;

    expect(resultA).toEqual(new Set(["l1"]));
    expect(resultB).toEqual(new Set());
    expect(userAQueriedId).toBe(userA.id);
    expect(userBQueriedId).toBe(userB.id);
    expect(userAQueriedId).not.toBe(userBQueriedId);
  });

  it("returns an empty set without querying when there is no authenticated user", async () => {
    auth.mockResolvedValue(null);

    const result = await getCompletedLessonIds(["l1"]);

    expect(result).toEqual(new Set());
    expect(prismaMock.lessonCompletion.findMany).not.toHaveBeenCalled();
  });
});

describe("getUserSelectedSubject", () => {
  it("returns null for a subject id that was never selected (invalid subject)", async () => {
    prismaMock.userSubject.findFirst.mockResolvedValue(null);

    expect(await getUserSelectedSubject(12345)).toBeNull();
  });

  it("scopes the lookup by the current userId — never trusts a bare subjectId", async () => {
    prismaMock.userSubject.findFirst.mockResolvedValue({ subject: physicsSubject });

    await getUserSelectedSubject(1);

    expect(prismaMock.userSubject.findFirst.mock.calls[0][0].where).toMatchObject({
      subjectId: 1,
      onboardingProfile: { userId: userA.id },
    });
  });
});
