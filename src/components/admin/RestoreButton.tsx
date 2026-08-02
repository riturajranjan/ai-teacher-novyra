"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";

type RestoreAction = () => Promise<{ error?: string; success?: boolean } | undefined>;

/** Reverses a soft delete. Shared by every admin list page's trash section. */
export default function RestoreButton({ action }: { action: RestoreAction }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleRestore = () => {
    if (isPending) return;
    setError(null);

    startTransition(async () => {
      const result = await action();
      if (result?.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <Button type="button" variant="outline" size="sm" onClick={handleRestore} disabled={isPending}>
        <Undo2 className="size-3.5" /> {isPending ? "Restoring…" : "Restore"}
      </Button>
      {error && <p className="text-xs text-destructive max-w-[200px] text-right">{error}</p>}
    </div>
  );
}
