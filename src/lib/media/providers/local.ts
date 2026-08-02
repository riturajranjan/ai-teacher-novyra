import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import type { MediaStorageProvider, UploadMediaInput, UploadMediaResult } from "../types";

/**
 * Kept outside `public/` so a file is only reachable through our own GET
 * route (src/app/api/media/[...path]/route.ts), not directly static-served
 * by Next -- matches the "abstract media storage" intent even for the local
 * provider (swapping to S3/Cloudinary later never changes how a lesson
 * embeds a media URL, since it's always this same /api/media/<key> shape...
 * except this provider's key IS the servable path; a cloud provider would
 * return its own CDN url instead).
 */
const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

function sanitizeFilename(filename: string): string {
  const base = path.basename(filename).replace(/[^a-zA-Z0-9.\-_]/g, "_");
  return base.length > 0 ? base : "upload";
}

export class LocalMediaProvider implements MediaStorageProvider {
  readonly name = "local" as const;

  async upload({ buffer, filename }: UploadMediaInput): Promise<UploadMediaResult> {
    await mkdir(UPLOAD_DIR, { recursive: true });
    const key = `${randomUUID()}-${sanitizeFilename(filename)}`;
    await writeFile(path.join(UPLOAD_DIR, key), buffer);
    return { key, url: `/api/media/${key}` };
  }

  async delete(key: string): Promise<void> {
    await unlink(path.join(UPLOAD_DIR, key)).catch(() => {});
  }
}

export { UPLOAD_DIR };
