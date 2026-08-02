import { listMedia } from "@/lib/admin/mediaDal";
import { deleteMediaAction } from "@/app/actions/admin/media";
import UploadForm from "@/components/admin/media/UploadForm";
import DeleteButton from "@/components/admin/DeleteButton";

export default async function AdminMediaPage() {
  const media = await listMedia();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Media library</h1>
        <UploadForm />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {media.map((item) => (
          <div key={item.id} className="space-y-2 rounded-lg border border-border p-2">
            {item.mimeType.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element -- admin-only tool, arbitrary user-uploaded dimensions
              <img src={item.url} alt="" className="aspect-video w-full rounded object-cover" />
            ) : (
              <video src={item.url} controls className="aspect-video w-full rounded" />
            )}
            <p className="truncate text-xs text-muted-foreground">{item.key}</p>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{(item.size / 1024).toFixed(0)} KB</span>
              <DeleteButton
                action={deleteMediaAction.bind(null, item.id)}
                confirmMessage="Delete this media asset? Any lesson blocks referencing it will show a broken link."
              />
            </div>
          </div>
        ))}
        {media.length === 0 && (
          <p className="col-span-full py-8 text-center text-muted-foreground">No media uploaded yet.</p>
        )}
      </div>
    </div>
  );
}
