import "server-only";
import { cache } from "react";
import type { z } from "zod";

import { prisma } from "@/lib/prisma";
import type { createSubjectSchema, updateSubjectSchema } from "@/lib/validation/admin/subject";
import type { DeleteResult } from "./boardDal";

export const listSubjects = cache(async () => {
  return prisma.subject.findMany({ orderBy: { id: "asc" } });
});

export const getSubjectById = cache(async (id: number) => {
  return prisma.subject.findUnique({ where: { id } });
});

export async function createSubject(input: z.infer<typeof createSubjectSchema>, updatedById: string) {
  return prisma.subject.create({ data: { ...input, updatedById } });
}

export async function updateSubject(id: number, input: z.infer<typeof updateSubjectSchema>, updatedById: string) {
  const existing = await prisma.subject.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.subject.update({
    where: { id },
    data: { ...input, version: existing.version + 1, updatedById },
  });
}

/** Cascade-deletes Chapter/Lesson/Quiz/etc if allowed to proceed unchecked -- blocked while any chapter still exists so that destruction is always explicit, chapter by chapter. */
export async function deleteSubject(id: number): Promise<DeleteResult> {
  const chapterCount = await prisma.chapter.count({ where: { subjectId: id, deletedAt: null } });
  if (chapterCount > 0) {
    return { ok: false, reason: `Delete this subject's ${chapterCount} chapter(s) first.` };
  }

  const [boardClassLinks, onboardingSelections] = await Promise.all([
    prisma.boardClassSubject.count({ where: { subjectId: id } }),
    prisma.userSubject.count({ where: { subjectId: id } }),
  ]);
  if (onboardingSelections > 0) {
    return {
      ok: false,
      reason: "Students have this subject selected in their onboarding profile; it can't be deleted.",
    };
  }
  if (boardClassLinks > 0) {
    await prisma.boardClassSubject.deleteMany({ where: { subjectId: id } });
  }

  await prisma.subject.delete({ where: { id } });
  return { ok: true };
}
