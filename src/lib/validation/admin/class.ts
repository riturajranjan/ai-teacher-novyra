import { z } from "zod";

export const classIdParamSchema = z.coerce.number().int().positive();

const classInputSchema = z.object({
  title: z.string().min(1).max(100),
  subtitle: z.string().min(1).max(200),
  chapterCount: z.coerce.number().int().min(0),
  subjectCount: z.coerce.number().int().min(0),
  streamCount: z.coerce.number().int().min(0).optional().nullable(),
  personalized: z.coerce.boolean().default(false),
});

/** SchoolClass.id is a natural key (5..12) chosen once at creation, never edited afterward. */
export const createClassSchema = classInputSchema.extend({
  id: z.coerce.number().int().positive(),
});

export const updateClassSchema = classInputSchema;
