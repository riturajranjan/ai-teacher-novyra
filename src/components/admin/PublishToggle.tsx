"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ContentStatus } from "@prisma/client";

import { Button } from "@/components/ui/button";

type SetStatusAction = (input: { status: ContentStatus }) => Promise<{ error?: string; success?: boolean } | undefined>;

/** Flips PLACEHOLDER (draft) <-> PUBLISHED, shared by every status-bearing entity's list/edit page. */
export default function PublishToggle({ status, action }: { status: ContentStatus; action: SetStatusAction }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const nextStatus: ContentStatus = status === "PUBLISHED" ? "PLACEHOLDER" : "PUBLISHED";

  const handleToggle = () => {
    if (isPending) return;
    setError(null);

    startTransition(async () => {
      const result = await action({ status: nextStatus });
      if (result?.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <Button type="button" variant="outline" size="sm" onClick={handleToggle} disabled={isPending}>
        {isPending ? "Saving…" : status === "PUBLISHED" ? "Unpublish" : "Publish"}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
