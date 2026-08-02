"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/rbac";
import { createFlashcardSchema, updateFlashcardSchema } from "@/lib/validation/admin/flashcard";
import { publishStatusSchema } from "@/lib/validation/admin/common";
import { createFlashcard, updateFlashcard, deleteFlashcard, setFlashcardStatus } from "@/lib/admin/flashcardDal";
import type { AdminActionState } from "./board";

function revalidateFlashcardPaths(lessonId: string) {
  revalidatePath("/admin/lessons");
  revalidatePath(`/admin/lessons/${lessonId}/edit`);
}

export async function createFlashcardAction(input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = createFlashcardSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    await createFlashcard(parsed.data, admin.id);
  } catch {
    return { error: "A flashcard with that order already exists for this lesson." };
  }

  revalidateFlashcardPaths(parsed.data.lessonId);
  return { success: true };
}

export async function updateFlashcardAction(id: string, input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = updateFlashcardSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await updateFlashcard(id, parsed.data, admin.id);
  if (!result) return { error: "Flashcard not found." };

  revalidateFlashcardPaths(parsed.data.lessonId);
  return { success: true };
}

export async function setFlashcardStatusAction(
  id: string,
  lessonId: string,
  input: unknown,
): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = publishStatusSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await setFlashcardStatus(id, parsed.data.status, admin.id);
  if (!result) return { error: "Flashcard not found." };

  revalidateFlashcardPaths(lessonId);
  return { success: true };
}

export async function deleteFlashcardAction(id: string, lessonId: string): Promise<AdminActionState> {
  await requireAdmin();

  await deleteFlashcard(id);

  revalidateFlashcardPaths(lessonId);
  return { success: true };
}
