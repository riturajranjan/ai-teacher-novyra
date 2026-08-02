import { z } from "zod";

export const chapterIdParamSchema = z.string().min(1);

const chapterInputSchema = z.object({
  subjectId: z.coerce.number().int().positive(),
  boardId: z.string().min(1).optional().nullable(),
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(2000),
  order: z.coerce.number().int().min(0),
});

/** Chapter.id is a natural key ("cbse-physics-ch1") chosen once at creation, never edited afterward. */
export const createChapterSchema = chapterInputSchema.extend({
  id: z.string().min(1).max(150),
});

export const updateChapterSchema = chapterInputSchema;
