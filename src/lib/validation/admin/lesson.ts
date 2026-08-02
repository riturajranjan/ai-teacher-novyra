import { z } from "zod";

import { lessonContentSchema } from "./content-blocks";

export const lessonIdParamSchema = z.string().min(1);

const lessonInputSchema = z.object({
  chapterId: z.string().min(1),
  title: z.string().min(1).max(200),
  summary: z.string().min(1).max(1000),
  content: z.string().min(1).max(20000),
  contentBlocks: lessonContentSchema.optional().nullable(),
  analogy: z.string().max(2000).optional().nullable(),
  formula: z.string().max(500).optional().nullable(),
  aiTeacherIntro: z.string().max(2000).optional().nullable(),
  order: z.coerce.number().int().min(0),
  estimatedMinutes: z.coerce.number().int().positive().optional().nullable(),
  lessonType: z.enum(["CONCEPT", "PRACTICE", "REVISION"]).default("CONCEPT"),
  isPreview: z.coerce.boolean().default(false),
});

/** Lesson.id is a natural key ("cbse-physics-ch1-l1") chosen once at creation, never edited afterward. */
export const createLessonSchema = lessonInputSchema.extend({
  id: z.string().min(1).max(150),
});

export const updateLessonSchema = lessonInputSchema;
