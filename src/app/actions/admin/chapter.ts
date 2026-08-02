"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/rbac";
import { createChapterSchema, updateChapterSchema } from "@/lib/validation/admin/chapter";
import { publishStatusSchema } from "@/lib/validation/admin/common";
import { createChapter, updateChapter, deleteChapter, restoreChapter, setChapterStatus } from "@/lib/admin/chapterDal";
import type { AdminActionState } from "./board";

function revalidateChapterPaths(id: string) {
  revalidatePath("/admin/chapters");
  revalidatePath(`/admin/chapters/${id}/edit`);
}

export async function createChapterAction(input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = createChapterSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    await createChapter(parsed.data, admin.id);
  } catch {
    return {
      error: "A chapter with that id already exists, or the order clashes with another chapter in this subject.",
    };
  }

  revalidatePath("/admin/chapters");
  return { success: true };
}

export async function updateChapterAction(id: string, input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = updateChapterSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await updateChapter(id, parsed.data, admin.id);
  if (!result) return { error: "Chapter not found." };

  revalidateChapterPaths(id);
  return { success: true };
}

export async function setChapterStatusAction(id: string, input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = publishStatusSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await setChapterStatus(id, parsed.data.status, admin.id);
  if (!result) return { error: "Chapter not found." };

  revalidateChapterPaths(id);
  return { success: true };
}

export async function deleteChapterAction(id: string): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const result = await deleteChapter(id, admin.id);
  if (!result) return { error: "Chapter not found." };

  revalidatePath("/admin/chapters");
  return { success: true };
}

export async function restoreChapterAction(id: string): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const result = await restoreChapter(id, admin.id);
  if (!result) return { error: "Chapter not found." };

  revalidatePath("/admin/chapters");
  return { success: true };
}
