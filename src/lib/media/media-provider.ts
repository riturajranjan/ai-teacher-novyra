import "server-only";

import type { MediaProviderName, MediaStorageProvider } from "./types";
import { LocalMediaProvider } from "./providers/local";
import { S3MediaProvider } from "./providers/s3";
import { CloudinaryMediaProvider } from "./providers/cloudinary";

/**
 * The one place that knows which concrete storage provider is active —
 * mirrors src/lib/ai/providers/provider.ts. Defaults to Local regardless of
 * environment; S3/Cloudinary must be requested explicitly via
 * MEDIA_PROVIDER, since neither has a real implementation yet.
 */
export function getMediaProvider(preferred?: MediaProviderName): MediaStorageProvider {
  const name = preferred ?? inferProviderFromEnv();

  switch (name) {
    case "s3":
      return new S3MediaProvider();
    case "cloudinary":
      return new CloudinaryMediaProvider();
    default:
      return new LocalMediaProvider();
  }
}

function inferProviderFromEnv(): MediaProviderName {
  const configured = process.env.MEDIA_PROVIDER;
  if (configured === "s3" || configured === "cloudinary") return configured;
  return "local";
}
