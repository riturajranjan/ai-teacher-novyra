"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Select, Textarea } from "@/components/admin/Field";
import { createChapterAction, updateChapterAction } from "@/app/actions/admin/chapter";

interface ChapterFormProps {
  mode: "create" | "edit";
  subjects: { id: number; title: string }[];
  boards: { id: string; title: string }[];
  initial?: {
    id: string;
    subjectId: number;
    boardId: string | null;
    title: string;
    description: string;
    order: number;
  };
}

export default function ChapterForm({ mode, subjects, boards, initial }: ChapterFormProps) {
  const router = useRouter();
  const [values, setValues] = useState({
    id: initial?.id ?? "",
    subjectId: initial?.subjectId?.toString() ?? subjects[0]?.id.toString() ?? "",
    boardId: initial?.boardId ?? "",
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    order: initial?.order?.toString() ?? "0",
  });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const payload = {
      subjectId: Number(values.subjectId),
      boardId: values.boardId || null,
      title: values.title,
      description: values.description,
      order: Number(values.order),
    };

    startTransition(async () => {
      const result =
        mode === "create"
          ? await createChapterAction({ ...payload, id: values.id })
          : await updateChapterAction(initial!.id, payload);

      if (result?.error) {
        setError(result.error);
        return;
      }
      router.push("/admin/chapters");
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
      {mode === "create" && (
        <Field label="ID" hint="e.g. cbse-physics-ch1. Can't be changed later.">
          <Input value={values.id} onChange={(e) => setValues({ ...values, id: e.target.value })} required />
        </Field>
      )}
      <Field label="Subject">
        <Select value={values.subjectId} onChange={(e) => setValues({ ...values, subjectId: e.target.value })} required>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Board" hint="Leave blank to make this chapter visible to every board">
        <Select value={values.boardId} onChange={(e) => setValues({ ...values, boardId: e.target.value })}>
          <option value="">All boards</option>
          {boards.map((board) => (
            <option key={board.id} value={board.id}>
              {board.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Title">
        <Input value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} required />
      </Field>
      <Field label="Description">
        <Textarea
          rows={3}
          value={values.description}
          onChange={(e) => setValues({ ...values, description: e.target.value })}
          required
        />
      </Field>
      <Field label="Order" hint="Position within the subject (and board, if set)">
        <Input
          type="number"
          value={values.order}
          onChange={(e) => setValues({ ...values, order: e.target.value })}
          required
        />
      </Field>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : mode === "create" ? "Create chapter" : "Save changes"}
      </Button>
    </form>
  );
}
