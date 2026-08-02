import { z } from "zod";

/**
 * The CMS's structured lesson content format: a JSON array of typed blocks,
 * authored via a form-based block editor (no WYSIWYG/rich-text dependency).
 * Stored in Lesson.contentBlocks; rendered by BlockContentRenderer.
 */

export const headingBlockSchema = z.object({
  type: z.literal("heading"),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  text: z.string().min(1).max(300),
});

export const paragraphBlockSchema = z.object({
  type: z.literal("paragraph"),
  text: z.string().min(1).max(5000),
});

export const codeBlockSchema = z.object({
  type: z.literal("code"),
  language: z.string().min(1).max(50),
  code: z.string().min(1).max(20000),
});

export const tableBlockSchema = z.object({
  type: z.literal("table"),
  headers: z.array(z.string().min(1).max(200)).min(1).max(20),
  rows: z
    .array(z.array(z.string().max(500)))
    .min(1)
    .max(200),
});

export const imageBlockSchema = z.object({
  type: z.literal("image"),
  mediaId: z.string().min(1),
  url: z.string().min(1),
  alt: z.string().min(1).max(300),
  caption: z.string().max(500).optional(),
});

export const videoBlockSchema = z.object({
  type: z.literal("video"),
  mediaId: z.string().min(1),
  url: z.string().min(1),
  caption: z.string().max(500).optional(),
});

export const formulaBlockSchema = z.object({
  type: z.literal("formula"),
  latex: z.string().min(1).max(2000),
  caption: z.string().max(500).optional(),
});

export const contentBlockSchema = z
  .discriminatedUnion("type", [
    headingBlockSchema,
    paragraphBlockSchema,
    codeBlockSchema,
    tableBlockSchema,
    imageBlockSchema,
    videoBlockSchema,
    formulaBlockSchema,
  ])
  .superRefine((block, ctx) => {
    if (block.type === "table" && block.rows.some((row) => row.length !== block.headers.length)) {
      ctx.addIssue({
        code: "custom",
        message: "Every table row must have the same number of cells as there are headers",
        path: ["rows"],
      });
    }
  });

export const lessonContentSchema = z.array(contentBlockSchema).min(1).max(200);

export type ContentBlock = z.infer<typeof contentBlockSchema>;
export type HeadingBlock = z.infer<typeof headingBlockSchema>;
export type ParagraphBlock = z.infer<typeof paragraphBlockSchema>;
export type CodeBlock = z.infer<typeof codeBlockSchema>;
export type TableBlock = z.infer<typeof tableBlockSchema>;
export type ImageBlock = z.infer<typeof imageBlockSchema>;
export type VideoBlock = z.infer<typeof videoBlockSchema>;
export type FormulaBlock = z.infer<typeof formulaBlockSchema>;
