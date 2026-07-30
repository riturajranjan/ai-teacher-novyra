import { describe, it, expect, vi, beforeEach } from "vitest";

const mockUser = { id: "user-1", name: "Test User", email: "test@example.com" };

const requireUser = vi.fn(async () => mockUser);
vi.mock("@/lib/dal", () => ({ requireUser }));

const getOrCreateChatSession = vi.fn();
const getChatSessionsForUser = vi.fn();
const getChatMessages = vi.fn();
const deleteChatSession = vi.fn();

vi.mock("@/lib/ai/chatDal", () => ({
  getOrCreateChatSession,
  getChatSessionsForUser,
  getChatMessages,
  deleteChatSession,
}));

const {
  createChatSession,
  getChatSessions,
  getChatHistory,
  deleteChatSession: deleteChatSessionAction,
} = await import("./chat");

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue(mockUser);
  getOrCreateChatSession.mockResolvedValue({ id: "session-1" });
  getChatSessionsForUser.mockResolvedValue([{ id: "session-1" }]);
  getChatMessages.mockResolvedValue([{ id: "msg-1" }]);
  deleteChatSession.mockResolvedValue(true);
});

describe("createChatSession", () => {
  it("requires an authenticated user before doing anything", async () => {
    await createChatSession({ subjectId: 1, chapterId: "ch1", lessonId: "l1" });
    expect(requireUser).toHaveBeenCalled();
  });

  it("rejects a malformed request without calling the DAL", async () => {
    const result = await createChatSession({ subjectId: -1, chapterId: "", lessonId: "l1" });
    expect(result).toEqual({ error: "Invalid request." });
    expect(getOrCreateChatSession).not.toHaveBeenCalled();
  });

  it("returns the session id on success", async () => {
    const result = await createChatSession({ subjectId: 1, chapterId: "ch1", lessonId: "l1" });
    expect(result).toEqual({ chatSessionId: "session-1" });
    expect(getOrCreateChatSession).toHaveBeenCalledWith(1, "ch1", "l1");
  });

  it("surfaces an error when the lesson isn't available (invalid session / ownership failure)", async () => {
    getOrCreateChatSession.mockResolvedValue(null);
    const result = await createChatSession({ subjectId: 1, chapterId: "ch1", lessonId: "l1" });
    expect(result).toEqual({ error: "This lesson isn't available." });
  });
});

describe("getChatSessions", () => {
  it("requires an authenticated user", async () => {
    await getChatSessions();
    expect(requireUser).toHaveBeenCalled();
  });

  it("returns whatever the DAL resolves", async () => {
    expect(await getChatSessions()).toEqual([{ id: "session-1" }]);
  });
});

describe("getChatHistory", () => {
  it("rejects a malformed session id without calling the DAL", async () => {
    const result = await getChatHistory({ sessionId: "" });
    expect(result).toEqual({ error: "Invalid request." });
    expect(getChatMessages).not.toHaveBeenCalled();
  });

  it("returns messages for a valid session id", async () => {
    const result = await getChatHistory({ sessionId: "session-1" });
    expect(result).toEqual({ messages: [{ id: "msg-1" }] });
    expect(getChatMessages).toHaveBeenCalledWith("session-1");
  });
});

describe("deleteChatSession (action)", () => {
  it("rejects a malformed session id without calling the DAL", async () => {
    const result = await deleteChatSessionAction({ sessionId: "" });
    expect(result).toEqual({ error: "Invalid request." });
    expect(deleteChatSession).not.toHaveBeenCalled();
  });

  it("returns an error when the session isn't found/owned", async () => {
    deleteChatSession.mockResolvedValue(false);
    const result = await deleteChatSessionAction({ sessionId: "session-x" });
    expect(result).toEqual({ error: "Chat session not found." });
  });

  it("returns success on deletion", async () => {
    const result = await deleteChatSessionAction({ sessionId: "session-1" });
    expect(result).toEqual({ success: true });
    expect(deleteChatSession).toHaveBeenCalledWith("session-1");
  });
});
