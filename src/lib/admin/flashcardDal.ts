import "server-only";
import { cache } from "react";
import type { ContentStatus } from "@prisma/client";
import type { z } from "zod";

import { prisma } from "@/lib/prisma";
import type { createFlashcardSchema, updateFlashcardSchema } from "@/lib/validation/admin/flashcard";

export const listFlashcards = cache(async (lessonId: string) => {
  return prisma.flashcard.findMany({ where: { lessonId }, orderBy: { order: "asc" } });
});

export const getFlashcardById = cache(async (id: string) => {
  return prisma.flashcard.findUnique({ where: { id } });
});

export async function createFlashcard(input: z.infer<typeof createFlashcardSchema>, updatedById: string) {
  return prisma.flashcard.create({ data: { ...input, updatedById } });
}

export async function updateFlashcard(id: string, input: z.infer<typeof updateFlashcardSchema>, updatedById: string) {
  const existing = await prisma.flashcard.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.flashcard.update({
    where: { id },
    data: { ...input, version: existing.version + 1, updatedById },
  });
}

export async function setFlashcardStatus(id: string, status: ContentStatus, updatedById: string) {
  const existing = await prisma.flashcard.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.flashcard.update({
    where: { id },
    data: { status, version: existing.version + 1, updatedById },
  });
}

/** No table references Flashcard.id (reviews are recorded as untargeted Activity rows), so deletion is always safe. */
export async function deleteFlashcard(id: string) {
  await prisma.flashcard.delete({ where: { id } });
}
