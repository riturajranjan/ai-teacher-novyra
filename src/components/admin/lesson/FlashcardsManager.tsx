"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Flashcard } from "@prisma/client";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/admin/Field";
import PublishToggle from "@/components/admin/PublishToggle";
import {
  createFlashcardAction,
  updateFlashcardAction,
  deleteFlashcardAction,
  setFlashcardStatusAction,
} from "@/app/actions/admin/flashcard";

export default function FlashcardsManager({ lessonId, initial }: { lessonId: string; initial: Flashcard[] }) {
  const router = useRouter();
  const [flashcards, setFlashcards] = useState(initial);
  const [draft, setDraft] = useState({ front: "", back: "" });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const refresh = () => router.refresh();

  const handleAdd = () => {
    setError(null);
    const order = flashcards.length > 0 ? Math.max(...flashcards.map((card) => card.order)) + 1 : 0;

    startTransition(async () => {
      const result = await createFlashcardAction({ lessonId, order, front: draft.front, back: draft.back });
      if (result?.error) {
        setError(result.error);
        return;
      }
      setDraft({ front: "", back: "" });
      refresh();
    });
  };

  const handleUpdate = (card: Flashcard) => {
    setError(null);
    startTransition(async () => {
      const result = await updateFlashcardAction(card.id, {
        lessonId,
        order: card.order,
        front: card.front,
        back: card.back,
      });
      if (result?.error) setError(result.error);
      else refresh();
    });
  };

  const handleDelete = (id: string) => {
    if (!window.confirm("Delete this flashcard?")) return;
    startTransition(async () => {
      await deleteFlashcardAction(id, lessonId);
      setFlashcards((cards) => cards.filter((card) => card.id !== id));
      refresh();
    });
  };

  return (
    <div className="space-y-4">
      {flashcards.map((card, index) => (
        <div key={card.id} className="space-y-2 rounded-lg border border-border p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-muted-foreground">Card {index + 1}</span>
            <div className="flex items-center gap-2">
              <PublishToggle status={card.status} action={setFlashcardStatusAction.bind(null, card.id, lessonId)} />
              <Button type="button" variant="destructive" size="icon-sm" onClick={() => handleDelete(card.id)}>
                <Trash2 />
              </Button>
            </div>
          </div>
          <Textarea
            rows={2}
            value={card.front}
            onChange={(e) =>
              setFlashcards((cards) => cards.map((c) => (c.id === card.id ? { ...c, front: e.target.value } : c)))
            }
            placeholder="Front"
          />
          <Textarea
            rows={2}
            value={card.back}
            onChange={(e) =>
              setFlashcards((cards) => cards.map((c) => (c.id === card.id ? { ...c, back: e.target.value } : c)))
            }
            placeholder="Back"
          />
          <Button type="button" size="sm" variant="outline" disabled={isPending} onClick={() => handleUpdate(card)}>
            Save
          </Button>
        </div>
      ))}

      <div className="space-y-2 rounded-lg border border-dashed border-border p-3">
        <span className="text-xs font-bold uppercase text-muted-foreground">New flashcard</span>
        <Input
          value={draft.front}
          onChange={(e) => setDraft({ ...draft, front: e.target.value })}
          placeholder="Front"
        />
        <Input value={draft.back} onChange={(e) => setDraft({ ...draft, back: e.target.value })} placeholder="Back" />
        <Button type="button" size="sm" disabled={isPending || !draft.front || !draft.back} onClick={handleAdd}>
          Add flashcard
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
