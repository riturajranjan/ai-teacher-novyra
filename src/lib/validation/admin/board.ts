import { z } from "zod";

export const boardIdParamSchema = z.string().min(1);

const boardInputSchema = z.object({
  title: z.string().min(1).max(100),
  subtitle: z.string().min(1).max(200),
  badge: z.string().max(50).optional().nullable(),
  icon: z.string().min(1).max(100),
  features: z.array(z.string().min(1).max(100)).max(20).default([]),
});

/** Board.id is a natural key ("cbse", "bseb") chosen once at creation, never edited afterward. */
export const createBoardSchema = boardInputSchema.extend({
  id: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only"),
});

export const updateBoardSchema = boardInputSchema;
