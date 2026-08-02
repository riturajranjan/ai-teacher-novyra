import "server-only";
import { cache } from "react";
import { Prisma, type ContentStatus } from "@prisma/client";
import type { z } from "zod";

import { prisma } from "@/lib/prisma";
import type { createLessonSchema, updateLessonSchema } from "@/lib/validation/admin/lesson";
import type { DeleteResult } from "./boardDal";

/** Prisma's Json columns need the Prisma.JsonNull sentinel to store SQL NULL; a plain `null` is only valid for non-Json fields. */
function toJsonInput(value: unknown) {
  return value === null || value === undefined ? Prisma.JsonNull : (value as Prisma.InputJsonValue);
}

export const listLessons = cache(async (chapterId?: string) => {
  return prisma.lesson.findMany({
    where: chapterId ? { chapterId } : undefined,
    orderBy: [{ chapterId: "asc" }, { order: "asc" }],
    include: { chapter: { select: { title: true } } },
  });
});

export const getLessonById = cache(async (id: string) => {
  return prisma.lesson.findUnique({
    where: { id },
    include: { flashcards: { orderBy: { order: "asc" } } },
  });
});

export async function createLesson(input: z.infer<typeof createLessonSchema>, updatedById: string) {
  return prisma.lesson.create({ data: { ...input, contentBlocks: toJsonInput(input.contentBlocks), updatedById } });
}

export async function updateLesson(id: string, input: z.infer<typeof updateLessonSchema>, updatedById: string) {
  const existing = await prisma.lesson.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.lesson.update({
    where: { id },
    data: { ...input, contentBlocks: toJsonInput(input.contentBlocks), version: existing.version + 1, updatedById },
  });
}

export async function setLessonStatus(id: string, status: ContentStatus, updatedById: string) {
  const existing = await prisma.lesson.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.lesson.update({
    where: { id },
    data: { status, version: existing.version + 1, updatedById },
  });
}

/** Blocked once any student has completed/noted/attempted-a-quiz-on this lesson -- deleting it would silently destroy that real progress. */
export async function deleteLesson(id: string): Promise<DeleteResult> {
  const [completionCount, noteCount, quizCount, flashcardCount] = await Promise.all([
    prisma.lessonCompletion.count({ where: { lessonId: id } }),
    prisma.note.count({ where: { lessonId: id } }),
    prisma.quiz.count({ where: { lessonId: id } }),
    prisma.flashcard.count({ where: { lessonId: id } }),
  ]);
  if (completionCount > 0 || noteCount > 0) {
    return { ok: false, reason: "Students have completions or notes on this lesson; it can't be deleted." };
  }
  if (quizCount > 0 || flashcardCount > 0) {
    return { ok: false, reason: "Delete this lesson's quizzes and flashcards first." };
  }

  await prisma.lesson.delete({ where: { id } });
  return { ok: true };
}
