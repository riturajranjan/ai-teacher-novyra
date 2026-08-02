import Link from "next/link";

import { listChapters, listDeletedChapters } from "@/lib/admin/chapterDal";
import { deleteChapterAction, restoreChapterAction, setChapterStatusAction } from "@/app/actions/admin/chapter";
import { Button } from "@/components/ui/button";
import DeleteButton from "@/components/admin/DeleteButton";
import RestoreButton from "@/components/admin/RestoreButton";
import PublishToggle from "@/components/admin/PublishToggle";
import StatusBadge from "@/components/admin/StatusBadge";

export default async function AdminChaptersPage() {
  const [chapters, deletedChapters] = await Promise.all([listChapters(), listDeletedChapters()]);

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Chapters</h1>
          <Button render={<Link href="/admin/chapters/new" />}>New chapter</Button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2">Title</th>
                <th className="px-4 py-2">Subject</th>
                <th className="px-4 py-2">Board</th>
                <th className="px-4 py-2">Order</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {chapters.map((chapter) => (
                <tr key={chapter.id} className="border-t border-border">
                  <td className="px-4 py-2">{chapter.title}</td>
                  <td className="px-4 py-2">{chapter.subject.title}</td>
                  <td className="px-4 py-2">{chapter.board?.title ?? "All boards"}</td>
                  <td className="px-4 py-2">{chapter.order}</td>
                  <td className="px-4 py-2">
                    <StatusBadge status={chapter.status} />
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex items-center justify-end gap-2">
                      <PublishToggle status={chapter.status} action={setChapterStatusAction.bind(null, chapter.id)} />
                      <Button variant="outline" size="sm" render={<Link href={`/admin/chapters/${chapter.id}/edit`} />}>
                        Edit
                      </Button>
                      <DeleteButton
                        action={deleteChapterAction.bind(null, chapter.id)}
                        confirmMessage={`Move chapter "${chapter.title}" to trash? You can restore it later from the trash below.`}
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {chapters.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    No chapters yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {deletedChapters.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-sm font-bold uppercase text-muted-foreground">Trash</h2>
          <div className="overflow-x-auto rounded-xl border border-dashed border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2">Title</th>
                  <th className="px-4 py-2">Subject</th>
                  <th className="px-4 py-2">Deleted</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {deletedChapters.map((chapter) => (
                  <tr key={chapter.id} className="border-t border-border text-muted-foreground">
                    <td className="px-4 py-2">{chapter.title}</td>
                    <td className="px-4 py-2">{chapter.subject.title}</td>
                    <td className="px-4 py-2">{chapter.deletedAt?.toLocaleString()}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center justify-end gap-2">
                        <RestoreButton action={restoreChapterAction.bind(null, chapter.id)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
