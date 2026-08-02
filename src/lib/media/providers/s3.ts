import type { MediaStorageProvider, UploadMediaInput, UploadMediaResult } from "../types";

/**
 * Structural placeholder only — satisfies the MediaStorageProvider contract
 * so getMediaProvider() and the admin media upload flow never need to change
 * once this becomes real. No AWS SDK call is wired up yet; only reachable via
 * an explicit MEDIA_PROVIDER=s3, never a default. Same pattern as
 * src/lib/ai/providers/openai.ts.
 */
export class S3MediaProvider implements MediaStorageProvider {
  readonly name = "s3" as const;

  async upload(input: UploadMediaInput): Promise<UploadMediaResult> {
    void input;
    throw new Error("S3 storage is not configured yet.");
  }

  async delete(key: string): Promise<void> {
    void key;
    throw new Error("S3 storage is not configured yet.");
  }
}
