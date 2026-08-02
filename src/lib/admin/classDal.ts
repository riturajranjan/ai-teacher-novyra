import "server-only";
import { cache } from "react";
import type { z } from "zod";

import { prisma } from "@/lib/prisma";
import type { createClassSchema, updateClassSchema } from "@/lib/validation/admin/class";
import type { DeleteResult } from "./boardDal";

export const listClasses = cache(async () => {
  return prisma.schoolClass.findMany({ orderBy: { id: "asc" } });
});

export const getClassById = cache(async (id: number) => {
  return prisma.schoolClass.findUnique({ where: { id } });
});

export async function createClass(input: z.infer<typeof createClassSchema>, updatedById: string) {
  return prisma.schoolClass.create({ data: { ...input, updatedById } });
}

export async function updateClass(id: number, input: z.infer<typeof updateClassSchema>, updatedById: string) {
  const existing = await prisma.schoolClass.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.schoolClass.update({
    where: { id },
    data: { ...input, version: existing.version + 1, updatedById },
  });
}

export async function deleteClass(id: number): Promise<DeleteResult> {
  const [boardCount, subjectCount] = await Promise.all([
    prisma.boardClass.count({ where: { classId: id } }),
    prisma.boardClassSubject.count({ where: { classId: id } }),
  ]);
  if (boardCount > 0 || subjectCount > 0) {
    return { ok: false, reason: "Remove this class's board/subject links first." };
  }

  await prisma.schoolClass.delete({ where: { id } });
  return { ok: true };
}
