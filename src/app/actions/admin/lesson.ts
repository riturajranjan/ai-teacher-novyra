"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/rbac";
import { createLessonSchema, updateLessonSchema } from "@/lib/validation/admin/lesson";
import { publishStatusSchema } from "@/lib/validation/admin/common";
import { createLesson, updateLesson, deleteLesson, setLessonStatus } from "@/lib/admin/lessonDal";
import type { AdminActionState } from "./board";

function revalidateLessonPaths(id: string) {
  revalidatePath("/admin/lessons");
  revalidatePath(`/admin/lessons/${id}/edit`);
}

export async function createLessonAction(input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = createLessonSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    await createLesson(parsed.data, admin.id);
  } catch {
    return { error: "A lesson with that id already exists, or the order clashes with another lesson in this chapter." };
  }

  revalidatePath("/admin/lessons");
  return { success: true };
}

export async function updateLessonAction(id: string, input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = updateLessonSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await updateLesson(id, parsed.data, admin.id);
  if (!result) return { error: "Lesson not found." };

  revalidateLessonPaths(id);
  // A published lesson's content is visible to students immediately.
  revalidatePath("/subject/[id]/chapter/[chapterId]/lesson/[lessonId]", "page");
  return { success: true };
}

export async function setLessonStatusAction(id: string, input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = publishStatusSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await setLessonStatus(id, parsed.data.status, admin.id);
  if (!result) return { error: "Lesson not found." };

  revalidateLessonPaths(id);
  return { success: true };
}

export async function deleteLessonAction(id: string): Promise<AdminActionState> {
  await requireAdmin();

  const result = await deleteLesson(id);
  if (!result.ok) return { error: result.reason };

  revalidatePath("/admin/lessons");
  return { success: true };
}
