import "server-only";
import { cache } from "react";
import type { z } from "zod";

import { prisma } from "@/lib/prisma";
import type { createBoardSchema, updateBoardSchema } from "@/lib/validation/admin/board";

export const listBoards = cache(async () => {
  return prisma.board.findMany({ orderBy: { id: "asc" } });
});

export const getBoardById = cache(async (id: string) => {
  return prisma.board.findUnique({ where: { id } });
});

export async function createBoard(input: z.infer<typeof createBoardSchema>, updatedById: string) {
  return prisma.board.create({ data: { ...input, updatedById } });
}

/** Bumps version and stamps updatedById on every write — the CMS's audit trail. Returns null if the board doesn't exist. */
export async function updateBoard(id: string, input: z.infer<typeof updateBoardSchema>, updatedById: string) {
  const existing = await prisma.board.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.board.update({
    where: { id },
    data: { ...input, version: existing.version + 1, updatedById },
  });
}

export type DeleteResult = { ok: true } | { ok: false; reason: string };

/** Blocks deletion while classes/subjects/chapters are still linked, rather than silently cascading through onboarding history and content. */
export async function deleteBoard(id: string): Promise<DeleteResult> {
  const [classCount, subjectCount, chapterCount] = await Promise.all([
    prisma.boardClass.count({ where: { boardId: id } }),
    prisma.boardClassSubject.count({ where: { boardId: id } }),
    prisma.chapter.count({ where: { boardId: id, deletedAt: null } }),
  ]);
  if (classCount > 0 || subjectCount > 0 || chapterCount > 0) {
    return { ok: false, reason: "Remove this board's class/subject links and board-scoped chapters first." };
  }

  await prisma.board.delete({ where: { id } });
  return { ok: true };
}
