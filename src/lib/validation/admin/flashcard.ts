import { z } from "zod";

export const flashcardIdParamSchema = z.string().min(1);

export const flashcardInputSchema = z.object({
  lessonId: z.string().min(1),
  order: z.coerce.number().int().min(0),
  front: z.string().min(1).max(500),
  back: z.string().min(1).max(1000),
});

export const createFlashcardSchema = flashcardInputSchema;
export const updateFlashcardSchema = flashcardInputSchema;
