import "server-only";
import { cache } from "react";
import type { ContentStatus } from "@prisma/client";
import type { z } from "zod";

import { prisma } from "@/lib/prisma";
import type { createChapterSchema, updateChapterSchema } from "@/lib/validation/admin/chapter";

export const listChapters = cache(async () => {
  return prisma.chapter.findMany({
    where: { deletedAt: null },
    orderBy: [{ subjectId: "asc" }, { order: "asc" }],
    include: { subject: { select: { title: true } }, board: { select: { title: true } } },
  });
});

/** The trash view — chapters awaiting restore, most recently deleted first. */
export const listDeletedChapters = cache(async () => {
  return prisma.chapter.findMany({
    where: { deletedAt: { not: null } },
    orderBy: { deletedAt: "desc" },
    include: { subject: { select: { title: true } }, board: { select: { title: true } } },
  });
});

/** Unfiltered by deletedAt — an admin can open a deleted chapter's edit page to inspect or restore it. */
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

/**
 * Soft delete: sets `deletedAt` rather than removing the row. Never cascades
 * to Lessons (nothing is actually destroyed), so — unlike Board/Subject/Quiz's
 * hard-delete guards — this doesn't need to block on child rows existing.
 * Idempotent: soft-deleting an already-deleted chapter just re-stamps it.
 * Returns null only when the chapter doesn't exist at all.
 */
export async function deleteChapter(id: string, updatedById: string) {
  const existing = await prisma.chapter.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.chapter.update({
    where: { id },
    data: { deletedAt: new Date(), version: existing.version + 1, updatedById },
  });
}

/** Reverses deleteChapter. Returns null if the chapter doesn't exist; a no-op success if it wasn't deleted. */
export async function restoreChapter(id: string, updatedById: string) {
  const existing = await prisma.chapter.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.chapter.update({
    where: { id },
    data: { deletedAt: null, version: existing.version + 1, updatedById },
  });
}
