import Link from "next/link";

import { listSubjects } from "@/lib/admin/subjectDal";
import { deleteSubjectAction } from "@/app/actions/admin/subject";
import { Button } from "@/components/ui/button";
import DeleteButton from "@/components/admin/DeleteButton";

export default async function AdminSubjectsPage() {
  const subjects = await listSubjects();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Subjects</h1>
        <Button render={<Link href="/admin/subjects/new" />}>New subject</Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-2">ID</th>
              <th className="px-4 py-2">Title</th>
              <th className="px-4 py-2">Level</th>
              <th className="px-4 py-2">Version</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {subjects.map((subject) => (
              <tr key={subject.id} className="border-t border-border">
                <td className="px-4 py-2 font-mono text-xs">{subject.id}</td>
                <td className="px-4 py-2">{subject.title}</td>
                <td className="px-4 py-2">{subject.level}</td>
                <td className="px-4 py-2">v{subject.version}</td>
                <td className="px-4 py-2">
                  <div className="flex items-center justify-end gap-2">
                    <Button variant="outline" size="sm" render={<Link href={`/admin/subjects/${subject.id}/edit`} />}>
                      Edit
                    </Button>
                    <DeleteButton
                      action={deleteSubjectAction.bind(null, subject.id)}
                      confirmMessage={`Delete subject "${subject.title}"? This can't be undone.`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {subjects.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No subjects yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
