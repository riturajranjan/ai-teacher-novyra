"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchContentAction } from "@/app/actions/admin/search";
import type { SearchResultItem } from "@/lib/admin/searchDal";

const TYPE_LABEL: Record<SearchResultItem["type"], string> = {
  subject: "Subject",
  chapter: "Chapter",
  lesson: "Lesson",
  quiz: "Quiz",
};

export default function AdminSearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResultItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await searchContentAction({ query });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setResults(result.results);
    });
  };

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-xl font-bold">Search content</h1>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search subjects, chapters, lessons, quizzes…"
        />
        <Button type="submit" disabled={isPending || query.trim().length === 0}>
          {isPending ? "Searching…" : "Search"}
        </Button>
      </form>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {results && (
        <div className="divide-y divide-border rounded-xl border border-border">
          {results.map((result) => (
            <Link
              key={`${result.type}-${result.id}`}
              href={result.href}
              className="flex items-center justify-between px-4 py-3 hover:bg-muted"
            >
              <span>{result.title}</span>
              <span className="text-xs uppercase text-muted-foreground">{TYPE_LABEL[result.type]}</span>
            </Link>
          ))}
          {results.length === 0 && <p className="px-4 py-8 text-center text-muted-foreground">No matches.</p>}
        </div>
      )}
    </div>
  );
}
