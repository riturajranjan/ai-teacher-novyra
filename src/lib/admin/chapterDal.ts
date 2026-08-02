import "server-only";
import { cache } from "react";
import type { ContentStatus } from "@prisma/client";
import type { z } from "zod";

import { prisma } from "@/lib/prisma";
import type { createChapterSchema, updateChapterSchema } from "@/lib/validation/admin/chapter";
import type { DeleteResult } from "./boardDal";

export const listChapters = cache(async () => {
  return prisma.chapter.findMany({
    orderBy: [{ subjectId: "asc" }, { order: "asc" }],
    include: { subject: { select: { title: true } }, board: { select: { title: true } } },
  });
});

export const getChapterById = cache(async (id: string) => {
  return prisma.chapter.findUnique({ where: { id } });
});

export async function createChapter(input: z.infer<typeof createChapterSchema>, updatedById: string) {
  return prisma.chapter.create({ data: { ...input, updatedById } });
}

export async function updateChapter(id: string, input: z.infer<typeof updateChapterSchema>, updatedById: string) {
  const existing = await prisma.chapter.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.chapter.update({
    where: { id },
    data: { ...input, version: existing.version + 1, updatedById },
  });
}

export async function setChapterStatus(id: string, status: ContentStatus, updatedById: string) {
  const existing = await prisma.chapter.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.chapter.update({
    where: { id },
    data: { status, version: existing.version + 1, updatedById },
  });
}

export async function deleteChapter(id: string): Promise<DeleteResult> {
  const lessonCount = await prisma.lesson.count({ where: { chapterId: id } });
  if (lessonCount > 0) {
    return { ok: false, reason: `Delete this chapter's ${lessonCount} lesson(s) first.` };
  }

  await prisma.chapter.delete({ where: { id } });
  return { ok: true };
}
