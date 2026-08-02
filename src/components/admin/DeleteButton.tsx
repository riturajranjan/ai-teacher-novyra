"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

type DeleteAction = () => Promise<{ error?: string; success?: boolean } | undefined>;

/** Confirm-then-delete, shared by every admin list page. Refreshes the list on success; surfaces the DAL's blocked-deletion reason (e.g. "delete its lessons first") inline rather than failing silently. */
export default function DeleteButton({ action, confirmMessage }: { action: DeleteAction; confirmMessage: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (isPending) return;
    if (!window.confirm(confirmMessage)) return;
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
      <Button
        type="button"
        variant="destructive"
        size="icon-sm"
        onClick={handleDelete}
        disabled={isPending}
        aria-label="Delete"
      >
        <Trash2 />
      </Button>
      {error && <p className="text-xs text-destructive max-w-[200px] text-right">{error}</p>}
    </div>
  );
}
