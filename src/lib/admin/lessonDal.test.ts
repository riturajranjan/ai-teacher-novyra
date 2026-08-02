import { describe, it, expect, vi, beforeEach } from "vitest";
import { Prisma } from "@prisma/client";

import type { ContentBlock } from "@/lib/validation/admin/content-blocks";

const prismaMock = {
  lessonCompletion: { count: vi.fn() },
  note: { count: vi.fn() },
  quiz: { count: vi.fn() },
  flashcard: { count: vi.fn() },
  lesson: { delete: vi.fn(), create: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
};
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { deleteLesson, createLesson, updateLesson } = await import("./lessonDal");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("deleteLesson", () => {
  it("blocks deletion once a student has completed the lesson", async () => {
    prismaMock.lessonCompletion.count.mockResolvedValue(1);
    prismaMock.note.count.mockResolvedValue(0);

    const result = await deleteLesson("l1");

    expect(result).toEqual({
      ok: false,
      reason: "Students have completions or notes on this lesson; it can't be deleted.",
    });
    expect(prismaMock.lesson.delete).not.toHaveBeenCalled();
  });

  it("blocks deletion while quizzes or flashcards still exist, even with no student progress", async () => {
    prismaMock.lessonCompletion.count.mockResolvedValue(0);
    prismaMock.note.count.mockResolvedValue(0);
    prismaMock.quiz.count.mockResolvedValue(1);
    prismaMock.flashcard.count.mockResolvedValue(0);

    const result = await deleteLesson("l1");

    expect(result).toEqual({ ok: false, reason: "Delete this lesson's quizzes and flashcards first." });
  });

  it("deletes a lesson with no dependents", async () => {
    prismaMock.lessonCompletion.count.mockResolvedValue(0);
    prismaMock.note.count.mockResolvedValue(0);
    prismaMock.quiz.count.mockResolvedValue(0);
    prismaMock.flashcard.count.mockResolvedValue(0);

    const result = await deleteLesson("l1");

    expect(result).toEqual({ ok: true });
    expect(prismaMock.lesson.delete).toHaveBeenCalledWith({ where: { id: "l1" } });
  });
});

describe("createLesson / updateLesson Json handling", () => {
  const baseInput = {
    chapterId: "ch1",
    title: "Title",
    summary: "Summary",
    content: "Plain text",
    order: 0,
    lessonType: "CONCEPT" as const,
    isPreview: false,
  };

  it("stores Prisma.JsonNull (not a plain null, which Prisma rejects for Json columns) when contentBlocks is absent", async () => {
    await createLesson({ ...baseInput, id: "l1" }, "admin-1");

    const data = prismaMock.lesson.create.mock.calls[0][0].data;
    expect(data.contentBlocks).toBe(Prisma.JsonNull);
  });

  it("passes a real array straight through on update", async () => {
    prismaMock.lesson.findUnique.mockResolvedValue({ version: 1 });
    const blocks: ContentBlock[] = [{ type: "paragraph", text: "hi" }];

    await updateLesson("l1", { ...baseInput, contentBlocks: blocks }, "admin-1");

    const data = prismaMock.lesson.update.mock.calls[0][0].data;
    expect(data.contentBlocks).toBe(blocks);
    expect(data.version).toBe(2);
  });
});
