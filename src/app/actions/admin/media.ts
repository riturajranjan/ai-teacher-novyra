"use server";

import { revalidatePath } from "next/cache";
import type { MediaProvider } from "@prisma/client";

import { requireAdmin } from "@/lib/rbac";
import { uploadMediaSchema } from "@/lib/validation/admin/media";
import { getMediaProvider } from "@/lib/media/media-provider";
import type { MediaProviderName } from "@/lib/media/types";
import { createMediaRecord, deleteMediaRecord, getMediaById } from "@/lib/admin/mediaDal";
import type { AdminActionState } from "./board";

const PROVIDER_ENUM: Record<MediaProviderName, MediaProvider> = { local: "LOCAL", s3: "S3", cloudinary: "CLOUDINARY" };

export type UploadMediaActionState =
  { success: true; media: { id: string; url: string; mimeType: string } } | { error: string };

export async function uploadMediaAction(formData: FormData): Promise<UploadMediaActionState> {
  const admin = await requireAdmin();

  const file = formData.get("file");
  if (!(file instanceof File)) return { error: "No file provided." };

  const parsed = uploadMediaSchema.safeParse({ filename: file.name, mimeType: file.type, size: file.size });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid file" };

  const provider = getMediaProvider();
  const buffer = Buffer.from(await file.arrayBuffer());

  let uploaded;
  try {
    uploaded = await provider.upload({ buffer, filename: parsed.data.filename, mimeType: parsed.data.mimeType });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Upload failed." };
  }

  const media = await createMediaRecord({
    provider: PROVIDER_ENUM[provider.name],
    key: uploaded.key,
    url: uploaded.url,
    mimeType: parsed.data.mimeType,
    size: parsed.data.size,
    width: uploaded.width ?? null,
    height: uploaded.height ?? null,
    uploadedById: admin.id,
  });

  revalidatePath("/admin/media");
  return { success: true, media: { id: media.id, url: media.url, mimeType: media.mimeType } };
}

export async function deleteMediaAction(id: string): Promise<AdminActionState> {
  await requireAdmin();

  const media = await getMediaById(id);
  if (!media) return { error: "Media not found." };

  const providerName = media.provider.toLowerCase() as MediaProviderName;
  await getMediaProvider(providerName)
    .delete(media.key)
    .catch(() => {});

  await deleteMediaRecord(id);

  revalidatePath("/admin/media");
  return { success: true };
}
