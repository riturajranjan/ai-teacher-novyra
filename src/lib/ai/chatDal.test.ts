import { describe, it, expect, vi, beforeEach } from "vitest";

const userA = { id: "user-a" };

const getCurrentUser = vi.fn(async () => userA as typeof userA | null);
const getLessonDetail = vi.fn(async (chapterId: string, lessonId: string) => {
  void chapterId;
  void lessonId;
  return null as { chapter: { subject: { id: number } } } | null;
});

vi.mock("@/lib/dal", () => ({ getCurrentUser, getLessonDetail }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Args = any;

const prismaMock = {
  chatSession: {
    findUnique: vi.fn(async (args: Args) => (void args, null as unknown)),
    findFirst: vi.fn(async (args: Args) => (void args, null as unknown)),
    findMany: vi.fn(async (args: Args) => (void args, [] as unknown[])),
    create: vi.fn(async (args: Args) => (void args, { id: "session-1" })),
    delete: vi.fn(async (args: Args) => (void args, { id: "session-1" })),
  },
  chatMessage: {
    findMany: vi.fn(async (args: Args) => (void args, [] as unknown[])),
    create: vi.fn(async (args: Args) => (void args, { id: "msg-1" })),
    findFirst: vi.fn(async (args: Args) => (void args, null as unknown)),
    deleteMany: vi.fn(async (args: Args) => (void args, { count: 0 })),
  },
  aiUsageLog: {
    create: vi.fn(async (args: Args) => (void args, { id: "usage-1" })),
  },
};

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const {
  getOrCreateChatSession,
  getChatMessages,
  persistMessage,
  deleteTrailingAssistantMessages,
  getChatSessionsForUser,
  deleteChatSession,
  recordAiUsage,
} = await import("./chatDal");

function reset() {
  getCurrentUser.mockResolvedValue(userA);
  getLessonDetail.mockResolvedValue(null);
  prismaMock.chatSession.findUnique.mockResolvedValue(null);
  prismaMock.chatSession.findFirst.mockResolvedValue(null);
  prismaMock.chatSession.findMany.mockResolvedValue([]);
  prismaMock.chatSession.create.mockResolvedValue({ id: "session-1" });
  prismaMock.chatSession.delete.mockResolvedValue({ id: "session-1" });
  prismaMock.chatMessage.findMany.mockResolvedValue([]);
  prismaMock.chatMessage.create.mockResolvedValue({ id: "msg-1" });
  prismaMock.chatMessage.findFirst.mockResolvedValue(null);
  prismaMock.chatMessage.deleteMany.mockResolvedValue({ count: 0 });
  prismaMock.aiUsageLog.create.mockResolvedValue({ id: "usage-1" });
}

beforeEach(() => {
  vi.clearAllMocks();
  reset();
});

const validLesson = { chapter: { subject: { id: 1 } } };

describe("getOrCreateChatSession", () => {
  it("returns null when there is no authenticated user", async () => {
    getCurrentUser.mockResolvedValue(null);
    expect(await getOrCreateChatSession(1, "ch1", "l1")).toBeNull();
  });

  it("returns null for a lesson the user can't access (invalid/unauthorized)", async () => {
    getLessonDetail.mockResolvedValue(null);
    expect(await getOrCreateChatSession(1, "ch1", "l1")).toBeNull();
  });

  it("returns null when the claimed subjectId doesn't match the lesson's actual subject", async () => {
    getLessonDetail.mockResolvedValue(validLesson);
    expect(await getOrCreateChatSession(999, "ch1", "l1")).toBeNull();
  });

  it("returns the existing session for this user+lesson instead of creating a duplicate", async () => {
    getLessonDetail.mockResolvedValue(validLesson);
    prismaMock.chatSession.findUnique.mockResolvedValue({ id: "existing-session" });

    const result = await getOrCreateChatSession(1, "ch1", "l1");

    expect(result).toEqual({ id: "existing-session" });
    expect(prismaMock.chatSession.create).not.toHaveBeenCalled();
  });

  it("creates a new session scoped to the current user when none exists yet", async () => {
    getLessonDetail.mockResolvedValue(validLesson);

    await getOrCreateChatSession(1, "ch1", "l1");

    expect(prismaMock.chatSession.create).toHaveBeenCalledWith({ data: { userId: "user-a", lessonId: "l1" } });
  });
});

describe("getChatMessages", () => {
  it("returns an empty list for a chat session that isn't owned by the current user — never another user's chat", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue(null);
    expect(await getChatMessages("session-x")).toEqual([]);
  });

  it("returns messages ordered oldest-first for an owned session", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue({ id: "session-1", userId: "user-a" });
    prismaMock.chatMessage.findMany.mockResolvedValue([{ id: "m1" }, { id: "m2" }]);

    const result = await getChatMessages("session-1");

    expect(result).toEqual([{ id: "m1" }, { id: "m2" }]);
    expect(prismaMock.chatMessage.findMany.mock.calls[0][0]).toMatchObject({ orderBy: { createdAt: "asc" } });
  });

  it("scopes the ownership lookup by the current user's id", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue({ id: "session-1" });
    await getChatMessages("session-1");
    expect(prismaMock.chatSession.findFirst.mock.calls[0][0].where).toEqual({ id: "session-1", userId: "user-a" });
  });
});

describe("persistMessage", () => {
  it("throws rather than writing when the session isn't owned by the current user", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue(null);
    await expect(persistMessage("session-x", "USER", "hello")).rejects.toThrow();
    expect(prismaMock.chatMessage.create).not.toHaveBeenCalled();
  });

  it("persists role, content, and (via createdAt default) timestamp for an owned session", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue({ id: "session-1" });

    await persistMessage("session-1", "USER", "What is inertia?");

    expect(prismaMock.chatMessage.create).toHaveBeenCalledWith({
      data: { chatSessionId: "session-1", role: "USER", content: "What is inertia?" },
    });
  });
});

describe("deleteTrailingAssistantMessages", () => {
  it("is a no-op for a session that isn't owned by the current user", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue(null);
    await deleteTrailingAssistantMessages("session-x");
    expect(prismaMock.chatMessage.deleteMany).not.toHaveBeenCalled();
  });

  it("is a no-op when there's no user message yet — nothing to regenerate", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue({ id: "session-1" });
    prismaMock.chatMessage.findFirst.mockResolvedValue(null);

    await deleteTrailingAssistantMessages("session-1");

    expect(prismaMock.chatMessage.deleteMany).not.toHaveBeenCalled();
  });

  it("deletes only assistant messages created after the last user message", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue({ id: "session-1" });
    const lastUserMessage = { id: "m1", createdAt: new Date("2026-01-01") };
    prismaMock.chatMessage.findFirst.mockResolvedValue(lastUserMessage);

    await deleteTrailingAssistantMessages("session-1");

    expect(prismaMock.chatMessage.deleteMany).toHaveBeenCalledWith({
      where: { chatSessionId: "session-1", role: "ASSISTANT", createdAt: { gt: lastUserMessage.createdAt } },
    });
  });
});

describe("getChatSessionsForUser", () => {
  it("returns an empty list when there is no authenticated user", async () => {
    getCurrentUser.mockResolvedValue(null);
    expect(await getChatSessionsForUser()).toEqual([]);
  });

  it("scopes the query to the current user, most recently active first", async () => {
    await getChatSessionsForUser();

    expect(prismaMock.chatSession.findMany.mock.calls[0][0]).toMatchObject({
      where: { userId: "user-a" },
      orderBy: { updatedAt: "desc" },
    });
  });

  it("returns whatever sessions the DAL query resolves", async () => {
    prismaMock.chatSession.findMany.mockResolvedValue([{ id: "session-1" }, { id: "session-2" }]);
    expect(await getChatSessionsForUser()).toEqual([{ id: "session-1" }, { id: "session-2" }]);
  });
});

describe("deleteChatSession", () => {
  it("returns false and deletes nothing for a session that isn't owned by the current user", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue(null);
    expect(await deleteChatSession("session-x")).toBe(false);
    expect(prismaMock.chatSession.delete).not.toHaveBeenCalled();
  });

  it("returns false and deletes nothing when there is no authenticated user", async () => {
    getCurrentUser.mockResolvedValue(null);
    expect(await deleteChatSession("session-1")).toBe(false);
    expect(prismaMock.chatSession.delete).not.toHaveBeenCalled();
  });

  it("deletes the session for an owned session and returns true", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue({ id: "session-1", userId: "user-a" });

    expect(await deleteChatSession("session-1")).toBe(true);
    expect(prismaMock.chatSession.delete).toHaveBeenCalledWith({ where: { id: "session-1" } });
  });
});

describe("recordAiUsage", () => {
  const usage = { provider: "anthropic", model: "claude-opus-5", inputTokens: 120, outputTokens: 340 };

  it("is a no-op for a session that isn't owned by the current user", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue(null);
    await recordAiUsage("session-x", usage);
    expect(prismaMock.aiUsageLog.create).not.toHaveBeenCalled();
  });

  it("writes a usage row scoped to the owning session's userId, not a passed-in id", async () => {
    prismaMock.chatSession.findFirst.mockResolvedValue({ id: "session-1", userId: "user-a" });

    await recordAiUsage("session-1", usage);

    expect(prismaMock.aiUsageLog.create).toHaveBeenCalledWith({
      data: { userId: "user-a", chatSessionId: "session-1", ...usage },
    });
  });
});
