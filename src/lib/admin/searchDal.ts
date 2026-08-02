import "server-only";

import { prisma } from "@/lib/prisma";

export interface SearchResultItem {
  type: "subject" | "chapter" | "lesson" | "quiz";
  id: string;
  title: string;
  href: string;
}

/**
 * Postgres to_tsquery syntax needs lexemes joined by an explicit operator --
 * a bare "algebra basics" is invalid syntax, not two implicit AND terms.
 * Every non-alphanumeric character (operators, quotes, punctuation) is
 * stripped from each term (this runs through Prisma's parameterized `search`
 * filter, not string-built SQL, so this is about producing a syntactically
 * valid tsquery, not escaping for safety). `:*` makes each term a prefix
 * match, so "phot" finds "photosynthesis".
 */
function toTsQuery(query: string): string {
  const terms = query
    .split(/\s+/)
    .map((term) => term.replace(/[^a-zA-Z0-9]/g, ""))
    .filter(Boolean);
  return terms.map((term) => `${term}:*`).join(" & ");
}

/** Full-text search (Postgres `search` filter, no raw SQL) across the content an admin would want to jump straight to editing. */
export async function searchContent(query: string): Promise<SearchResultItem[]> {
  const tsQuery = toTsQuery(query);
  if (!tsQuery) return [];

  const [subjects, chapters, lessons, quizzes] = await Promise.all([
    prisma.subject.findMany({
      where: { OR: [{ title: { search: tsQuery } }, { description: { search: tsQuery } }] },
      select: { id: true, title: true },
      take: 20,
    }),
    prisma.chapter.findMany({
      where: { deletedAt: null, OR: [{ title: { search: tsQuery } }, { description: { search: tsQuery } }] },
      select: { id: true, title: true },
      take: 20,
    }),
    prisma.lesson.findMany({
      where: {
        OR: [{ title: { search: tsQuery } }, { summary: { search: tsQuery } }, { content: { search: tsQuery } }],
      },
      select: { id: true, title: true },
      take: 20,
    }),
    prisma.quiz.findMany({
      where: { title: { search: tsQuery } },
      select: { id: true, title: true },
      take: 20,
    }),
  ]);

  return [
    ...subjects.map((row) => ({
      type: "subject" as const,
      id: String(row.id),
      title: row.title,
      href: `/admin/subjects/${row.id}/edit`,
    })),
    ...chapters.map((row) => ({
      type: "chapter" as const,
      id: row.id,
      title: row.title,
      href: `/admin/chapters/${row.id}/edit`,
    })),
    ...lessons.map((row) => ({
      type: "lesson" as const,
      id: row.id,
      title: row.title,
      href: `/admin/lessons/${row.id}/edit`,
    })),
    ...quizzes.map((row) => ({
      type: "quiz" as const,
      id: row.id,
      title: row.title,
      href: `/admin/quizzes/${row.id}/edit`,
    })),
  ];
}
