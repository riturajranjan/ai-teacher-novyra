"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Flashcard, LessonType } from "@prisma/client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Field, Select, Textarea, Checkbox } from "@/components/admin/Field";
import BlockEditor, { type MediaLibraryItem } from "@/components/admin/lesson/BlockEditor";
import FlashcardsManager from "@/components/admin/lesson/FlashcardsManager";
import { createLessonAction, updateLessonAction } from "@/app/actions/admin/lesson";
import type { ContentBlock } from "@/lib/validation/admin/content-blocks";

interface LessonFormProps {
  mode: "create" | "edit";
  chapters: { id: string; title: string }[];
  mediaLibrary: MediaLibraryItem[];
  initial?: {
    id: string;
    chapterId: string;
    title: string;
    summary: string;
    content: string;
    contentBlocks: unknown;
    analogy: string | null;
    formula: string | null;
    aiTeacherIntro: string | null;
    order: number;
    estimatedMinutes: number | null;
    lessonType: LessonType;
    isPreview: boolean;
    flashcards: Flashcard[];
  };
}

export default function LessonForm({ mode, chapters, mediaLibrary, initial }: LessonFormProps) {
  const router = useRouter();
  const [values, setValues] = useState({
    id: initial?.id ?? "",
    chapterId: initial?.chapterId ?? chapters[0]?.id ?? "",
    title: initial?.title ?? "",
    summary: initial?.summary ?? "",
    content: initial?.content ?? "",
    analogy: initial?.analogy ?? "",
    formula: initial?.formula ?? "",
    aiTeacherIntro: initial?.aiTeacherIntro ?? "",
    order: initial?.order?.toString() ?? "0",
    estimatedMinutes: initial?.estimatedMinutes?.toString() ?? "",
    lessonType: initial?.lessonType ?? ("CONCEPT" as LessonType),
    isPreview: initial?.isPreview ?? false,
  });
  const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>(
    Array.isArray(initial?.contentBlocks) ? (initial.contentBlocks as ContentBlock[]) : [],
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const payload = {
      chapterId: values.chapterId,
      title: values.title,
      summary: values.summary,
      content: values.content,
      contentBlocks: contentBlocks.length > 0 ? contentBlocks : null,
      analogy: values.analogy || null,
      formula: values.formula || null,
      aiTeacherIntro: values.aiTeacherIntro || null,
      order: Number(values.order),
      estimatedMinutes: values.estimatedMinutes ? Number(values.estimatedMinutes) : null,
      lessonType: values.lessonType,
      isPreview: values.isPreview,
    };

    startTransition(async () => {
      const result =
        mode === "create"
          ? await createLessonAction({ ...payload, id: values.id })
          : await updateLessonAction(initial!.id, payload);

      if (result?.error) {
        setError(result.error);
        return;
      }
      router.push("/admin/lessons");
      router.refresh();
    });
  };

  const lessonFields = (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-4">
      {mode === "create" && (
        <Field label="ID" hint="e.g. cbse-physics-ch1-l1. Can't be changed later.">
          <Input value={values.id} onChange={(e) => setValues({ ...values, id: e.target.value })} required />
        </Field>
      )}
      <Field label="Chapter">
        <Select value={values.chapterId} onChange={(e) => setValues({ ...values, chapterId: e.target.value })} required>
          {chapters.map((chapter) => (
            <option key={chapter.id} value={chapter.id}>
              {chapter.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Title">
        <Input value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} required />
      </Field>
      <Field label="Summary">
        <Textarea
          rows={2}
          value={values.summary}
          onChange={(e) => setValues({ ...values, summary: e.target.value })}
          required
        />
      </Field>
      <Field label="Content (legacy plain text)" hint="Rendered only when no content blocks are set below">
        <Textarea
          rows={4}
          value={values.content}
          onChange={(e) => setValues({ ...values, content: e.target.value })}
          required
        />
      </Field>
      <Field label="Content blocks" hint="Structured content — rendered instead of the legacy text above when present">
        <BlockEditor value={contentBlocks} onChange={setContentBlocks} mediaLibrary={mediaLibrary} />
      </Field>
      <Field label="Analogy" hint="Optional">
        <Textarea rows={2} value={values.analogy} onChange={(e) => setValues({ ...values, analogy: e.target.value })} />
      </Field>
      <Field label="Formula" hint="Optional">
        <Input value={values.formula} onChange={(e) => setValues({ ...values, formula: e.target.value })} />
      </Field>
      <Field label="AI Teacher intro" hint="Optional">
        <Textarea
          rows={2}
          value={values.aiTeacherIntro}
          onChange={(e) => setValues({ ...values, aiTeacherIntro: e.target.value })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Order">
          <Input
            type="number"
            value={values.order}
            onChange={(e) => setValues({ ...values, order: e.target.value })}
            required
          />
        </Field>
        <Field label="Estimated minutes" hint="Optional">
          <Input
            type="number"
            value={values.estimatedMinutes}
            onChange={(e) => setValues({ ...values, estimatedMinutes: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Lesson type">
        <Select
          value={values.lessonType}
          onChange={(e) => setValues({ ...values, lessonType: e.target.value as LessonType })}
        >
          <option value="CONCEPT">Concept</option>
          <option value="PRACTICE">Practice</option>
          <option value="REVISION">Revision</option>
        </Select>
      </Field>
      <label className="flex items-center gap-2 text-sm font-medium">
        <Checkbox checked={values.isPreview} onChange={(e) => setValues({ ...values, isPreview: e.target.checked })} />
        Available as a free preview
      </label>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : mode === "create" ? "Create lesson" : "Save changes"}
      </Button>
    </form>
  );

  if (mode === "create") return lessonFields;

  return (
    <Tabs defaultValue="content">
      <TabsList>
        <TabsTrigger value="content">Lesson</TabsTrigger>
        <TabsTrigger value="flashcards">Flashcards ({initial!.flashcards.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="content">{lessonFields}</TabsContent>
      <TabsContent value="flashcards">
        <FlashcardsManager lessonId={initial!.id} initial={initial!.flashcards} />
      </TabsContent>
    </Tabs>
  );
}
