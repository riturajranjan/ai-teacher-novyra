"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/admin/Field";
import { createBoardAction, updateBoardAction } from "@/app/actions/admin/board";

interface BoardFormProps {
  mode: "create" | "edit";
  initial?: { id: string; title: string; subtitle: string; badge: string | null; icon: string; features: string[] };
}

export default function BoardForm({ mode, initial }: BoardFormProps) {
  const router = useRouter();
  const [values, setValues] = useState({
    id: initial?.id ?? "",
    title: initial?.title ?? "",
    subtitle: initial?.subtitle ?? "",
    badge: initial?.badge ?? "",
    icon: initial?.icon ?? "",
    features: initial?.features.join(", ") ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const payload = {
      title: values.title,
      subtitle: values.subtitle,
      badge: values.badge || null,
      icon: values.icon,
      features: values.features
        .split(",")
        .map((feature) => feature.trim())
        .filter(Boolean),
    };

    startTransition(async () => {
      const result =
        mode === "create"
          ? await createBoardAction({ ...payload, id: values.id })
          : await updateBoardAction(initial!.id, payload);

      if (result?.error) {
        setError(result.error);
        return;
      }
      router.push("/admin/boards");
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
      {mode === "create" && (
        <Field label="ID" hint="Lowercase letters, numbers, hyphens only. Can't be changed later.">
          <Input
            value={values.id}
            onChange={(e) => setValues({ ...values, id: e.target.value })}
            placeholder="cbse"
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
      <Field label="Badge" hint="Optional">
        <Input value={values.badge} onChange={(e) => setValues({ ...values, badge: e.target.value })} />
      </Field>
      <Field label="Icon" hint="Lucide icon component name, e.g. GraduationCap">
        <Input value={values.icon} onChange={(e) => setValues({ ...values, icon: e.target.value })} required />
      </Field>
      <Field label="Features" hint="Comma-separated">
        <Input value={values.features} onChange={(e) => setValues({ ...values, features: e.target.value })} />
      </Field>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : mode === "create" ? "Create board" : "Save changes"}
      </Button>
    </form>
  );
}
