export type MediaProviderName = "local" | "s3" | "cloudinary";

export interface UploadMediaInput {
  buffer: Buffer;
  filename: string;
  mimeType: string;
}

export interface UploadMediaResult {
  key: string;
  url: string;
  width?: number;
  height?: number;
}

/**
 * Provider-agnostic storage contract. Every concrete provider (Local today;
 * S3/Cloudinary stubbed for later) implements the same MediaStorageProvider
 * interface, so nothing above the providers/ layer branches on which
 * provider is active — same shape as src/lib/ai's AIProvider abstraction.
 */
export interface MediaStorageProvider {
  readonly name: MediaProviderName;
  upload(input: UploadMediaInput): Promise<UploadMediaResult>;
  delete(key: string): Promise<void>;
}
