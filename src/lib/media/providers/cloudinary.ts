import type { MediaStorageProvider, UploadMediaInput, UploadMediaResult } from "../types";

/**
 * Structural placeholder only — satisfies the MediaStorageProvider contract
 * so getMediaProvider() and the admin media upload flow never need to change
 * once this becomes real. No Cloudinary SDK call is wired up yet; only
 * reachable via an explicit MEDIA_PROVIDER=cloudinary, never a default.
 * Same pattern as src/lib/ai/providers/gemini.ts.
 */
export class CloudinaryMediaProvider implements MediaStorageProvider {
  readonly name = "cloudinary" as const;

  async upload(input: UploadMediaInput): Promise<UploadMediaResult> {
    void input;
    throw new Error("Cloudinary storage is not configured yet.");
  }

  async delete(key: string): Promise<void> {
    void key;
    throw new Error("Cloudinary storage is not configured yet.");
  }
}
