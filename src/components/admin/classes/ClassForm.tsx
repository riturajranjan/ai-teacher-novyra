"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Checkbox } from "@/components/admin/Field";
import { createClassAction, updateClassAction } from "@/app/actions/admin/class";

interface ClassFormProps {
  mode: "create" | "edit";
  initial?: {
    id: number;
    title: string;
    subtitle: string;
    chapterCount: number;
    subjectCount: number;
    streamCount: number | null;
    personalized: boolean;
  };
}

export default function ClassForm({ mode, initial }: ClassFormProps) {
  const router = useRouter();
  const [values, setValues] = useState({
    id: initial?.id?.toString() ?? "",
    title: initial?.title ?? "",
    subtitle: initial?.subtitle ?? "",
    chapterCount: initial?.chapterCount?.toString() ?? "0",
    subjectCount: initial?.subjectCount?.toString() ?? "0",
    streamCount: initial?.streamCount?.toString() ?? "",
    personalized: initial?.personalized ?? false,
  });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const payload = {
      title: values.title,
      subtitle: values.subtitle,
      chapterCount: Number(values.chapterCount),
      subjectCount: Number(values.subjectCount),
      streamCount: values.streamCount ? Number(values.streamCount) : null,
      personalized: values.personalized,
    };

    startTransition(async () => {
      const result =
        mode === "create"
          ? await createClassAction({ ...payload, id: Number(values.id) })
          : await updateClassAction(initial!.id, payload);

      if (result?.error) {
        setError(result.error);
        return;
      }
      router.push("/admin/classes");
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
      {mode === "create" && (
        <Field label="ID" hint="e.g. 11 for Class 11. Can't be changed later.">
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
      <Field label="Subtitle">
        <Input value={values.subtitle} onChange={(e) => setValues({ ...values, subtitle: e.target.value })} required />
      </Field>
      <Field label="Chapter count">
        <Input
          type="number"
          value={values.chapterCount}
          onChange={(e) => setValues({ ...values, chapterCount: e.target.value })}
          required
        />
      </Field>
      <Field label="Subject count">
        <Input
          type="number"
          value={values.subjectCount}
          onChange={(e) => setValues({ ...values, subjectCount: e.target.value })}
          required
        />
      </Field>
      <Field label="Stream count" hint="Optional">
        <Input
          type="number"
          value={values.streamCount}
          onChange={(e) => setValues({ ...values, streamCount: e.target.value })}
        />
      </Field>
      <label className="flex items-center gap-2 text-sm font-medium">
        <Checkbox
          checked={values.personalized}
          onChange={(e) => setValues({ ...values, personalized: e.target.checked })}
        />
        Personalized
      </label>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : mode === "create" ? "Create class" : "Save changes"}
      </Button>
    </form>
  );
}
