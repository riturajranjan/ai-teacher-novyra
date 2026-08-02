"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/rbac";
import { createBoardSchema, updateBoardSchema } from "@/lib/validation/admin/board";
import { createBoard, updateBoard, deleteBoard } from "@/lib/admin/boardDal";

export type AdminActionState = { error?: string; success?: boolean } | undefined;

export async function createBoardAction(input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = createBoardSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    await createBoard(parsed.data, admin.id);
  } catch {
    return { error: "A board with that id already exists." };
  }

  revalidatePath("/admin/boards");
  return { success: true };
}

export async function updateBoardAction(id: string, input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = updateBoardSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await updateBoard(id, parsed.data, admin.id);
  if (!result) return { error: "Board not found." };

  revalidatePath("/admin/boards");
  revalidatePath(`/admin/boards/${id}/edit`);
  return { success: true };
}

export async function deleteBoardAction(id: string): Promise<AdminActionState> {
  await requireAdmin();

  const result = await deleteBoard(id);
  if (!result.ok) return { error: result.reason };

  revalidatePath("/admin/boards");
  return { success: true };
}
