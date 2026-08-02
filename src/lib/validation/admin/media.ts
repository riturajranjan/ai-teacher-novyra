import { z } from "zod";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB

export const ALLOWED_MEDIA_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
] as const;

export const uploadMediaSchema = z.object({
  filename: z.string().min(1).max(255),
  mimeType: z.enum(ALLOWED_MEDIA_MIME_TYPES),
  size: z
    .number()
    .int()
    .positive()
    .max(MAX_UPLOAD_BYTES, `File must be ${MAX_UPLOAD_BYTES / (1024 * 1024)}MB or smaller`),
});
