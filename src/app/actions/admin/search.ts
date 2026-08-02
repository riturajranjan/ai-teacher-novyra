"use server";

import { requireAdmin } from "@/lib/rbac";
import { searchQuerySchema } from "@/lib/validation/admin/search";
import { searchContent, type SearchResultItem } from "@/lib/admin/searchDal";

export type SearchActionState = { results: SearchResultItem[] } | { error: string };

export async function searchContentAction(input: unknown): Promise<SearchActionState> {
  await requireAdmin();

  const parsed = searchQuerySchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid query" };

  const results = await searchContent(parsed.data.query);
  return { results };
}
