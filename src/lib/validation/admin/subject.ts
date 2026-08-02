import { z } from "zod";

export const subjectIdParamSchema = z.coerce.number().int().positive();

const subjectInputSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().min(1).max(1000),
  chapterCount: z.coerce.number().int().min(0),
  level: z.string().min(1).max(50),
  badge: z.string().max(50).optional().nullable(),
  icon: z.string().min(1).max(100),
});

/** Subject.id is a natural key chosen once at creation, never edited afterward. */
export const createSubjectSchema = subjectInputSchema.extend({
  id: z.coerce.number().int().positive(),
});

export const updateSubjectSchema = subjectInputSchema;
