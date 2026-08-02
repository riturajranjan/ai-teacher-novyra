"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Textarea } from "@/components/admin/Field";
import { createSubjectAction, updateSubjectAction } from "@/app/actions/admin/subject";

interface SubjectFormProps {
  mode: "create" | "edit";
  initial?: {
    id: number;
    title: string;
    description: string;
    chapterCount: number;
    level: string;
    badge: string | null;
    icon: string;
  };
}

export default function SubjectForm({ mode, initial }: SubjectFormProps) {
  const router = useRouter();
  const [values, setValues] = useState({
    id: initial?.id?.toString() ?? "",
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    chapterCount: initial?.chapterCount?.toString() ?? "0",
    level: initial?.level ?? "",
    badge: initial?.badge ?? "",
    icon: initial?.icon ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const payload = {
      title: values.title,
      description: values.description,
      chapterCount: Number(values.chapterCount),
      level: values.level,
      badge: values.badge || null,
      icon: values.icon,
    };

    startTransition(async () => {
      const result =
        mode === "create"
          ? await createSubjectAction({ ...payload, id: Number(values.id) })
          : await updateSubjectAction(initial!.id, payload);

      if (result?.error) {
        setError(result.error);
        return;
      }
      router.push("/admin/subjects");
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
      {mode === "create" && (
        <Field label="ID" hint="Numeric id. Can't be changed later.">
          <Input
            type="number"
            value={values.id}
            onChange={(e) => setValues({ ...values, id: e.target.value })}
            required
          />
        </Field>
      )}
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
      <Field label="Chapter count">
        <Input
          type="number"
          value={values.chapterCount}
          onChange={(e) => setValues({ ...values, chapterCount: e.target.value })}
          required
        />
      </Field>
      <Field label="Level">
        <Input
          value={values.level}
          onChange={(e) => setValues({ ...values, level: e.target.value })}
          placeholder="Advanced"
          required
        />
      </Field>
      <Field label="Badge" hint="Optional">
        <Input value={values.badge} onChange={(e) => setValues({ ...values, badge: e.target.value })} />
      </Field>
      <Field label="Icon">
        <Input value={values.icon} onChange={(e) => setValues({ ...values, icon: e.target.value })} required />
      </Field>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : mode === "create" ? "Create subject" : "Save changes"}
      </Button>
    </form>
  );
}
