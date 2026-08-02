"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { QuizDifficulty } from "@prisma/client";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Select, Textarea, Checkbox } from "@/components/admin/Field";
import { createQuizAction, updateQuizAction } from "@/app/actions/admin/quiz";

interface OptionDraft {
  id?: string;
  text: string;
  isCorrect: boolean;
}

interface QuestionDraft {
  id?: string;
  prompt: string;
  explanation: string;
  aiHint: string;
  topic: string;
  marks: string;
  timeLimitSeconds: string;
  options: OptionDraft[];
}

interface QuizFormProps {
  mode: "create" | "edit";
  lessons: { id: string; title: string }[];
  initial?: {
    id: string;
    lessonId: string;
    title: string;
    difficulty: QuizDifficulty;
    timeLimitSeconds: number | null;
    questions: {
      id: string;
      prompt: string;
      explanation: string | null;
      aiHint: string | null;
      topic: string | null;
      marks: number;
      timeLimitSeconds: number | null;
      options: { id: string; text: string; isCorrect: boolean }[];
    }[];
  };
}

function newOption(): OptionDraft {
  return { text: "", isCorrect: false };
}

function newQuestion(): QuestionDraft {
  return {
    prompt: "",
    explanation: "",
    aiHint: "",
    topic: "",
    marks: "1",
    timeLimitSeconds: "",
    options: [newOption(), newOption()],
  };
}

export default function QuizForm({ mode, lessons, initial }: QuizFormProps) {
  const router = useRouter();
  const [lessonId, setLessonId] = useState(initial?.lessonId ?? lessons[0]?.id ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [difficulty, setDifficulty] = useState<QuizDifficulty>(initial?.difficulty ?? "MEDIUM");
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(initial?.timeLimitSeconds?.toString() ?? "");
  const [questions, setQuestions] = useState<QuestionDraft[]>(
    initial?.questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      explanation: question.explanation ?? "",
      aiHint: question.aiHint ?? "",
      topic: question.topic ?? "",
      marks: question.marks.toString(),
      timeLimitSeconds: question.timeLimitSeconds?.toString() ?? "",
      options: question.options.map((option) => ({ id: option.id, text: option.text, isCorrect: option.isCorrect })),
    })) ?? [newQuestion()],
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const updateQuestion = (index: number, patch: Partial<QuestionDraft>) => {
    setQuestions((qs) => qs.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIndex: number, oIndex: number, patch: Partial<OptionDraft>) => {
    setQuestions((qs) =>
      qs.map((q, i) =>
        i === qIndex ? { ...q, options: q.options.map((o, oi) => (oi === oIndex ? { ...o, ...patch } : o)) } : q,
      ),
    );
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const payload = {
      lessonId,
      title,
      difficulty,
      timeLimitSeconds: timeLimitSeconds ? Number(timeLimitSeconds) : null,
      questions: questions.map((question, qIndex) => ({
        id: question.id,
        order: qIndex,
        prompt: question.prompt,
        explanation: question.explanation || null,
        aiHint: question.aiHint || null,
        topic: question.topic || null,
        marks: Number(question.marks),
        timeLimitSeconds: question.timeLimitSeconds ? Number(question.timeLimitSeconds) : null,
        options: question.options.map((option, oIndex) => ({
          id: option.id,
          order: oIndex,
          text: option.text,
          isCorrect: option.isCorrect,
        })),
      })),
    };

    startTransition(async () => {
      const result = mode === "create" ? await createQuizAction(payload) : await updateQuizAction(initial!.id, payload);

      if (result?.error) {
        setError(result.error);
        return;
      }
      router.push("/admin/quizzes");
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      <Field label="Lesson">
        <Select value={lessonId} onChange={(e) => setLessonId(e.target.value)} required>
          {lessons.map((lesson) => (
            <option key={lesson.id} value={lesson.id}>
              {lesson.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Title">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Difficulty">
          <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value as QuizDifficulty)}>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </Select>
        </Field>
        <Field label="Time limit (seconds)" hint="Optional — untimed if blank">
          <Input type="number" value={timeLimitSeconds} onChange={(e) => setTimeLimitSeconds(e.target.value)} />
        </Field>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase text-muted-foreground">Questions</h2>
        {questions.map((question, qIndex) => (
          <div key={question.id ?? `new-${qIndex}`} className="space-y-3 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-muted-foreground">Question {qIndex + 1}</span>
              <Button
                type="button"
                variant="destructive"
                size="icon-xs"
                onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qIndex))}
                disabled={questions.length <= 1}
              >
                <Trash2 />
              </Button>
            </div>
            <Textarea
              rows={2}
              value={question.prompt}
              onChange={(e) => updateQuestion(qIndex, { prompt: e.target.value })}
              placeholder="Question prompt"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                value={question.topic}
                onChange={(e) => updateQuestion(qIndex, { topic: e.target.value })}
                placeholder="Topic (optional)"
              />
              <Input
                type="number"
                value={question.marks}
                onChange={(e) => updateQuestion(qIndex, { marks: e.target.value })}
                placeholder="Marks"
                min={1}
              />
            </div>
            <Textarea
              rows={2}
              value={question.explanation}
              onChange={(e) => updateQuestion(qIndex, { explanation: e.target.value })}
              placeholder="Explanation (optional)"
            />
            <Input
              value={question.aiHint}
              onChange={(e) => updateQuestion(qIndex, { aiHint: e.target.value })}
              placeholder="AI hint (optional)"
            />

            <div className="space-y-2">
              <span className="text-xs font-medium text-muted-foreground">Options (check the correct one)</span>
              {question.options.map((option, oIndex) => (
                <div key={option.id ?? `new-${oIndex}`} className="flex items-center gap-2">
                  <Checkbox
                    checked={option.isCorrect}
                    onChange={(e) => updateOption(qIndex, oIndex, { isCorrect: e.target.checked })}
                  />
                  <Input
                    value={option.text}
                    onChange={(e) => updateOption(qIndex, oIndex, { text: e.target.value })}
                    placeholder={`Option ${oIndex + 1}`}
                    required
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => updateQuestion(qIndex, { options: question.options.filter((_, i) => i !== oIndex) })}
                    disabled={question.options.length <= 2}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => updateQuestion(qIndex, { options: [...question.options, newOption()] })}
              >
                <Plus className="size-3.5" /> Add option
              </Button>
            </div>
          </div>
        ))}

        <Button type="button" variant="outline" onClick={() => setQuestions((qs) => [...qs, newQuestion()])}>
          <Plus className="size-3.5" /> Add question
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : mode === "create" ? "Create quiz" : "Save changes"}
      </Button>
    </form>
  );
}
