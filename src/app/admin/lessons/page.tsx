import Link from "next/link";

import { listLessons } from "@/lib/admin/lessonDal";
import { deleteLessonAction, setLessonStatusAction } from "@/app/actions/admin/lesson";
import { Button } from "@/components/ui/button";
import DeleteButton from "@/components/admin/DeleteButton";
import PublishToggle from "@/components/admin/PublishToggle";
import StatusBadge from "@/components/admin/StatusBadge";

export default async function AdminLessonsPage() {
  const lessons = await listLessons();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Lessons</h1>
        <Button render={<Link href="/admin/lessons/new" />}>New lesson</Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-2">Title</th>
              <th className="px-4 py-2">Chapter</th>
              <th className="px-4 py-2">Order</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {lessons.map((lesson) => (
              <tr key={lesson.id} className="border-t border-border">
                <td className="px-4 py-2">{lesson.title}</td>
                <td className="px-4 py-2">{lesson.chapter.title}</td>
                <td className="px-4 py-2">{lesson.order}</td>
                <td className="px-4 py-2">
                  <StatusBadge status={lesson.status} />
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center justify-end gap-2">
                    <PublishToggle status={lesson.status} action={setLessonStatusAction.bind(null, lesson.id)} />
                    <Button variant="outline" size="sm" render={<Link href={`/admin/lessons/${lesson.id}/edit`} />}>
                      Edit
                    </Button>
                    <DeleteButton
                      action={deleteLessonAction.bind(null, lesson.id)}
                      confirmMessage={`Delete lesson "${lesson.title}"? This can't be undone.`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {lessons.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No lessons yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
