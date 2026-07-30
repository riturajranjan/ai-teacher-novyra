"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";

import { completeLesson } from "@/app/actions/lesson";

interface LessonCompleteButtonProps {
  lessonId: string;
  isCompleted: boolean;
}

/** Marks LessonCompletion via the existing completeLesson action, then refreshes the server component so completion/lock state stay real after a page reload. */
export default function LessonCompleteButton({ lessonId, isCompleted }: LessonCompleteButtonProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (isCompleted) {
    return (
      <div className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary/10 text-primary font-bold">
        <CheckCircle2 size={18} />
        Completed
      </div>
    );
  }

  const handleComplete = () => {
    if (isPending) return;
    setError(null);

    startTransition(async () => {
      const result = await completeLesson({ lessonId });
      if (result?.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleComplete}
        disabled={isPending}
        className="px-6 py-3 bg-primary text-on-primary font-bold rounded-xl transition-all hover:shadow-[0_0_20px_rgba(192,193,255,0.4)] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
        {isPending ? "Completing…" : "Mark Complete"}
      </button>
      {error && (
        <p className="text-xs text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
