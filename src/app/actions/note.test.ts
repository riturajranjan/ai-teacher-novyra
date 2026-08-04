import { describe, it, expect, vi, beforeEach } from "vitest";

const mockUser = { id: "user-1", name: "Test User", email: "test@example.com" };

const requireUser = vi.fn(async () => mockUser);
const getOnboardingProfile = vi.fn();

vi.mock("@/lib/dal", () => ({ requireUser, getOnboardingProfile }));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

const prismaMock = {
  lesson: { findFirst: vi.fn() },
  note: { findUnique: vi.fn(), upsert: vi.fn(), delete: vi.fn(), update: vi.fn(), findMany: vi.fn() },
  activity: { create: vi.fn() },
  $transaction: vi.fn(async (callback: (tx: unknown) => unknown) => callback(prismaMock)),
};

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { saveNote, deleteNote, toggleNotePinned, getNotesForUser } = await import("./note");

const baseProfile = { subjects: [{ subject: { id: 1, title: "Physics" } }] };

const baseLesson = { id: "lesson-1", chapterId: "chapter-1", chapter: { subjectId: 1 } };

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue(mockUser);
  getOnboardingProfile.mockResolvedValue(baseProfile);
  prismaMock.$transaction.mockImplementation(async (callback: (tx: unknown) => unknown) => callback(prismaMock));
  prismaMock.lesson.findFirst.mockResolvedValue(baseLesson);
  prismaMock.note.findUnique.mockResolvedValue(null);
});

describe("saveNote", () => {
  it("rejects a lessonId outside the user's selected subjects", async () => {
    prismaMock.lesson.findFirst.mockResolvedValue(null);

    const result = await saveNote({ lessonId: "lesson-1", content: "hello" });

    expect(result?.error).toBeTruthy();
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("rejects empty content before touching the database", async () => {
    const result = await saveNote({ lessonId: "lesson-1", content: "   " });

    expect(result?.error).toBeTruthy();
    expect(prismaMock.lesson.findFirst).not.toHaveBeenCalled();
  });

  it("fires NOTE_CREATED and upserts on first save", async () => {
    const result = await saveNote({ lessonId: "lesson-1", content: "F = ma" });

    expect(result).toBeUndefined();
    expect(prismaMock.note.upsert).toHaveBeenCalledWith({
      where: { userId_lessonId: { userId: "user-1", lessonId: "lesson-1" } },
      create: { userId: "user-1", lessonId: "lesson-1", content: "F = ma" },
      update: { content: "F = ma" },
    });
    expect(prismaMock.activity.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        type: "NOTE_CREATED",
        subjectId: 1,
        chapterId: "chapter-1",
        lessonId: "lesson-1",
        title: "Created a note",
        xp: 5,
      },
    });
  });

  it("does not re-fire NOTE_CREATED when editing an existing note", async () => {
    prismaMock.note.findUnique.mockResolvedValue({ id: "note-1", content: "old" });

    await saveNote({ lessonId: "lesson-1", content: "new content" });

    expect(prismaMock.note.upsert).toHaveBeenCalled();
    expect(prismaMock.activity.create).not.toHaveBeenCalled();
  });
});

describe("deleteNote", () => {
  it("errors when the user has no note for this lesson rather than deleting nothing silently", async () => {
    prismaMock.note.findUnique.mockResolvedValue(null);

    const result = await deleteNote({ lessonId: "lesson-1" });

    expect(result?.error).toBeTruthy();
    expect(prismaMock.note.delete).not.toHaveBeenCalled();
  });

  it("deletes by the note's own id, scoped through the [userId, lessonId] lookup — never a client-supplied note id", async () => {
    prismaMock.note.findUnique.mockResolvedValue({
      id: "note-1",
      lesson: { chapterId: "chapter-1", chapter: { subjectId: 1 } },
    });

    const result = await deleteNote({ lessonId: "lesson-1" });

    expect(result).toBeUndefined();
    expect(prismaMock.note.delete).toHaveBeenCalledWith({ where: { id: "note-1" } });
    expect(revalidatePath).toHaveBeenCalledWith("/smart-notes");
  });
});

describe("toggleNotePinned", () => {
  it("errors when the user has no note for this lesson", async () => {
    prismaMock.note.findUnique.mockResolvedValue(null);

    const result = await toggleNotePinned({ lessonId: "lesson-1" });

    expect("error" in result && result.error).toBeTruthy();
    expect(prismaMock.note.update).not.toHaveBeenCalled();
  });

  it("flips isPinned from false to true", async () => {
    prismaMock.note.findUnique.mockResolvedValue({ id: "note-1", isPinned: false });
    prismaMock.note.update.mockResolvedValue({ id: "note-1", isPinned: true });

    const result = await toggleNotePinned({ lessonId: "lesson-1" });

    expect(result).toEqual({ isPinned: true });
    expect(prismaMock.note.update).toHaveBeenCalledWith({ where: { id: "note-1" }, data: { isPinned: true } });
  });

  it("flips isPinned from true to false", async () => {
    prismaMock.note.findUnique.mockResolvedValue({ id: "note-1", isPinned: true });
    prismaMock.note.update.mockResolvedValue({ id: "note-1", isPinned: false });

    const result = await toggleNotePinned({ lessonId: "lesson-1" });

    expect(result).toEqual({ isPinned: false });
    expect(prismaMock.note.update).toHaveBeenCalledWith({ where: { id: "note-1" }, data: { isPinned: false } });
  });
});

describe("getNotesForUser", () => {
  it("returns an empty array honestly when the user has never written a note — never a fabricated list", async () => {
    prismaMock.note.findMany.mockResolvedValue([]);

    const result = await getNotesForUser();

    expect(result).toEqual([]);
  });

  it("maps real Note rows joined through lesson/chapter/subject, scoped to the current user, most recently edited first", async () => {
    const updatedAt = new Date("2026-01-02T00:00:00Z");
    const createdAt = new Date("2026-01-01T00:00:00Z");
    prismaMock.note.findMany.mockResolvedValue([
      {
        id: "note-1",
        content: "F = ma",
        isPinned: true,
        createdAt,
        updatedAt,
        lesson: {
          id: "lesson-1",
          title: "Newton's Second Law",
          chapter: { id: "chapter-1", title: "Motion", subject: { id: 1, title: "Physics" } },
        },
      },
    ]);

    const result = await getNotesForUser();

    expect(prismaMock.note.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user-1" }, orderBy: { updatedAt: "desc" } }),
    );
    expect(result).toEqual([
      {
        id: "note-1",
        content: "F = ma",
        isPinned: true,
        createdAt,
        updatedAt,
        lessonId: "lesson-1",
        lessonTitle: "Newton's Second Law",
        chapterId: "chapter-1",
        chapterTitle: "Motion",
        subjectId: 1,
        subjectTitle: "Physics",
      },
    ]);
  });
});
