import { z } from "zod";

export const quizIdParamSchema = z.string().min(1);

/** `id` present -> update that existing row; absent -> create a new one. Same shape both directions since a quiz is always fully replaced/edited as one unit. */
export const questionOptionInputSchema = z.object({
  id: z.string().min(1).optional(),
  order: z.coerce.number().int().min(0),
  text: z.string().min(1).max(500),
  isCorrect: z.coerce.boolean().default(false),
});

export const questionInputSchema = z
  .object({
    id: z.string().min(1).optional(),
    order: z.coerce.number().int().min(0),
    prompt: z.string().min(1).max(1000),
    explanation: z.string().max(2000).optional().nullable(),
    aiHint: z.string().max(1000).optional().nullable(),
    topic: z.string().max(100).optional().nullable(),
    marks: z.coerce.number().int().positive().default(1),
    timeLimitSeconds: z.coerce.number().int().positive().optional().nullable(),
    options: z.array(questionOptionInputSchema).min(2).max(8),
  })
  .superRefine((question, ctx) => {
    if (!question.options.some((option) => option.isCorrect)) {
      ctx.addIssue({ code: "custom", message: "Each question needs at least one correct option", path: ["options"] });
    }
  });

const quizInputSchema = z.object({
  lessonId: z.string().min(1),
  title: z.string().min(1).max(200),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  timeLimitSeconds: z.coerce.number().int().positive().optional().nullable(),
  questions: z.array(questionInputSchema).min(1).max(50),
});

export const createQuizSchema = quizInputSchema;
export const updateQuizSchema = quizInputSchema;
