import { z } from "zod";

/** Shared across every status-bearing content entity (Chapter/Lesson/Quiz/Flashcard). */
export const contentStatusSchema = z.enum(["PLACEHOLDER", "PUBLISHED"]);

export const publishStatusSchema = z.object({
  status: contentStatusSchema,
});
